import { z } from "zod";
import { addDays } from "date-fns";
import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { allow } from "@/server/access";
import {
  checkSeats,
  event,
  lockShop,
  nextPeriod,
  offer,
  pen,
  ready,
  Rule,
} from "@/server/saas";

const id = z.string().min(1).max(100);
const name = z.string().trim().min(2).max(80);
const ref = z.string().trim().min(4).max(80).toUpperCase();
const reserved = [
  "admin",
  "api",
  "login",
  "cuenta",
  "barbero",
  "plataforma",
  "suscripcion",
  "registro",
  "recuperar",
  "planes",
  "_next",
  "favicon",
  "robots",
  "sitemap",
];
const shop = { shop: id };
const order = { ...shop, order: id };
const schema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create"),
    name,
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
      .min(3)
      .max(48)
      .refine((v) => !reserved.includes(v)),
    owner: name,
    email: z.string().trim().toLowerCase().email().max(200),
    password: z
      .string()
      .min(12)
      .refine((v) => Buffer.byteLength(v) <= 72),
    plan: id,
  }),
  z.object({
    action: z.literal("plan"),
    id: id.optional(),
    name,
    price: z
      .string()
      .regex(/^\d{1,6}(\.\d{1,2})?$/)
      .transform((v) => Math.round(Number(v) * 100))
      .refine((n) => n >= 100),
    seats: z.coerce.number().int().min(1).max(500),
    active: z.enum(["true", "false"]),
  }),
  z.object({ action: z.literal("assign"), ...shop, plan: id }),
  z.object({ action: z.literal("suspend"), ...shop }),
  z.object({ action: z.literal("resume"), ...shop }),
  z.object({ action: z.literal("cancel"), ...shop }),
  z.object({ action: z.literal("continue"), ...shop }),
  z.object({ action: z.literal("request"), ...shop, plan: id }),
  z.object({ action: z.literal("reference"), ...order, ref }),
  z.object({ action: z.literal("void"), ...order }),
  z.object({
    action: z.literal("settle"),
    ...order,
    ref,
    amount: z.string().regex(/^\d{1,6}(\.\d{1,2})?$/),
  }),
]);
const fail = (error: string, status = 400) =>
  Response.json({ error }, { status });
export async function POST(req: Request) {
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return fail("Formato incorrecto", 415);
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return fail(
      "Revisa los campos. Usa una dirección sin espacios ni palabras reservadas, y una contraseña de 12 caracteres como mínimo.",
    );
  const d = parsed.data;
  if (!(await ready())) return fail("Falta inicializar la plataforma.", 503);
  const session = await auth();
  const account = session?.user?.id
    ? await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { email: true, role: true, barbershopId: true },
      })
    : null;
  const central = account?.role === "SUPER_ADMIN" && !account.barbershopId;
  const actor = account?.email ?? "Registro público";
  const owner =
    account?.role === "OWNER" && "shop" in d && account.barbershopId === d.shop;
  if (!central) {
    if (d.action === "create") {
      if (account || process.env.SAAS_SIGNUP === "off")
        return fail("Alta no disponible.", 403);
      if (!allow("signup:all") || !allow("signup:" + d.email))
        return fail("Espera unos minutos antes de volver a intentarlo.", 429);
    } else if (
      !owner ||
      !["request", "reference", "cancel", "continue"].includes(d.action)
    )
      return fail("Sin permiso.", 403);
  }
  try {
    const hash = d.action === "create" ? await bcrypt.hash(d.password, 12) : "";
    await prisma.$transaction(async (tx) => {
      if (d.action === "plan") {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(724632)`;
        const data = {
          name: d.name,
          cents: d.price,
          seats: d.seats,
          active: d.active === "true",
        };
        if (
          !data.active &&
          !(await tx.commercialPlan.count({
            where: { active: true, ...(d.id ? { id: { not: d.id } } : {}) },
          }))
        )
          throw new Rule("Debe quedar un plan disponible.");
        if (d.id) await tx.commercialPlan.update({ where: { id: d.id }, data });
        else await tx.commercialPlan.create({ data });
        await event(
          tx,
          actor,
          "Plan " +
            d.name +
            " · " +
            pen(d.price) +
            " · " +
            d.seats +
            " plazas · " +
            (data.active ? "publicado" : "retirado"),
        );
        return;
      }
      if (d.action === "create" || d.action === "assign") {
        const plan = await tx.commercialPlan.findFirstOrThrow({
          where: { id: d.plan, active: true },
        });
        let shopId: string;
        if (d.action === "create") {
          const store = await tx.barbershop.create({
            data: {
              name: d.name,
              slug: d.slug,
              users: {
                create: {
                  role: "OWNER",
                  name: d.owner,
                  email: d.email,
                  passwordHash: hash,
                },
              },
            },
          });
          shopId = store.id;
        } else {
          shopId = d.shop;
          await lockShop(tx, shopId);
          if (
            await tx.subscription.findUnique({
              where: { barbershopId: shopId },
            })
          )
            throw new Rule("La barbería ya tiene suscripción.");
          await checkSeats(tx, shopId, plan.seats);
        }
        await tx.subscription.create({
          data: {
            barbershopId: shopId,
            planId: plan.id,
            cents: plan.cents,
            seats: plan.seats,
            endsAt: addDays(new Date(), 14),
          },
        });
        await event(
          tx,
          actor,
          "Alta en " + plan.name + " · 14 días de prueba",
          shopId,
        );
        return;
      }
      const barbershopId = d.shop;
      await lockShop(tx, barbershopId);
      const where = { barbershopId };
      const sub = await tx.subscription.findUniqueOrThrow({ where });
      if (d.action === "suspend" || d.action === "resume") {
        const suspended = d.action === "suspend";
        await tx.subscription.update({ where, data: { suspended } });
        await event(
          tx,
          actor,
          suspended ? "Acceso suspendido" : "Suspensión retirada",
          barbershopId,
        );
        return;
      }
      if (sub.suspended && d.action !== "void")
        throw new Rule("La plataforma debe retirar primero la suspensión.");
      if (d.action === "continue" || d.action === "cancel") {
        const cancelAtEnd = d.action === "cancel";
        if (cancelAtEnd) {
          if (
            await tx.billingOrder.count({
              where: { ...where, state: "REVIEW" },
            })
          )
            throw new Rule("Hay un pago en revisión.");
          await tx.billingOrder.updateMany({
            where: { ...where, state: "OPEN" },
            data: { state: "VOID" },
          });
        }
        await tx.subscription.update({ where, data: { cancelAtEnd } });
        await event(
          tx,
          actor,
          cancelAtEnd
            ? "Baja al finalizar el periodo"
            : "Renovaciones reactivadas",
          barbershopId,
        );
        return;
      }
      if (d.action === "request") {
        if (sub.cancelAtEnd)
          throw new Rule("Reactiva primero las renovaciones.");
        await offer(tx, barbershopId, d.plan, actor);
        return;
      }
      const bill = await tx.billingOrder.findFirstOrThrow({
        where: { ...where, id: d.order },
      });
      if (!["OPEN", "REVIEW"].includes(bill.state))
        throw new Rule("Orden ya procesada.");
      if (d.action === "reference") {
        if (bill.state !== "OPEN")
          throw new Rule("El pago ya está en revisión.");
        await tx.billingOrder.update({
          where: { id: bill.id },
          data: { state: "REVIEW", reference: d.ref },
        });
        await event(tx, actor, "Pago comunicado · " + bill.id, barbershopId);
        return;
      }
      if (d.action === "void") {
        await tx.billingOrder.update({
          where: { id: bill.id },
          data: { state: "VOID" },
        });
        await event(tx, actor, "Orden anulada · " + bill.id, barbershopId);
        return;
      }
      if (d.action !== "settle") throw new Rule("Acción inválida");
      if (
        Math.round(Number(d.amount) * 100) !== bill.cents ||
        (bill.reference && d.ref !== bill.reference)
      )
        throw new Rule("El importe o la referencia no coincide con la orden.");
      await checkSeats(tx, barbershopId, bill.seats);
      const paidAt = new Date(),
        endsAt = nextPeriod(sub, bill.cents, paidAt);
      await tx.billingOrder.update({
        where: { id: bill.id },
        data: { state: "PAID", paidAt, receipt: d.ref },
      });
      await tx.subscription.update({
        where,
        data: {
          planId: bill.planId,
          cents: bill.cents,
          seats: bill.seats,
          trial: false,
          cancelAtEnd: false,
          endsAt,
        },
      });
      await event(
        tx,
        actor,
        "Pago verificado · " +
          bill.planName +
          " · " +
          pen(bill.cents) +
          " · " +
          bill.id,
        barbershopId,
      );
    });
    return Response.json({ ok: true });
  } catch (e) {
    if (e instanceof Rule) return fail(e.message, 409);
    if (e instanceof Prisma.PrismaClientKnownRequestError) {
      if (e.code === "P2002")
        return fail(
          "Dirección, correo, plan o referencia ya registrados.",
          409,
        );
      if (e.code === "P2025") return fail("Registro no disponible.", 404);
    }
    return fail("No se completó la operación.", 500);
  }
}
