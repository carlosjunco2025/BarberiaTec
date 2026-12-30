import { validPassword } from "@/lib/password-policy.mjs";
import { deal, rate } from "@/server/founders";
import { sample } from "@/lib/pilot";
import { getSite, layoutFor, levelFor, planIssue } from "@/lib/site";
import { codes } from "@/lib/test-payments";
import { loopback } from "@/server/guard";
import { gateway } from "@/server/payment";
import { initialCatalogSchema } from "@/lib/configuration-portability";
import { createInitialCatalog } from "@/server/configuration-transfer";
import { z } from "zod";
import { addDays } from "date-fns";
import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { quota } from "@/server/guard";
import { mailOn, registration, verified } from "@/server/mail";
import {
  spend,
  checkSeats,
  event,
  lockShop,
  settle,
  offer,
  pen,
  ready,
  Rule,
} from "@/server/saas";

const id = z.string().min(1).max(100);
const name = z.string().trim().min(2).max(80);
const ref = z.string().trim().min(4).max(80).toUpperCase();
const reserved = [
  "muestra",
  "blog",
  "vista-previa",
  "legal",
  "privacidad",
  "terminos",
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
    demo: z
      .string()
      .regex(/^[a-f0-9]{48}$/)
      .optional(),
    proof: z.string().max(4096).optional(),
    terms: z.string().optional(),
    seller: z.string().max(64).optional(),
    source: z.string().max(60).optional(),
    referral: z
      .string()
      .max(48)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
      .optional(),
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
      .max(72)
      .refine((v) => validPassword(v)),
    plan: id,
    initialCatalog: z.string().max(1024 * 1024).optional(),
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
  z.object({
    action: z.literal("credit"),
    ...shop,
    amount: z
      .string()
      .regex(/^\d{1,5}(\.\d{1,2})?$/)
      .transform((v) => Math.round(Number(v) * 100))
      .refine((n) => n >= 100),
    ref,
  }),
  z.object({
    action: z.literal("authorize"),
    ...shop,
    plan: id,
    cents: z.coerce.number().int().positive(),
    seats: z.coerce.number().int().positive(),
  }),
  z.object({ action: z.literal("disable"), ...shop }),
  z.object({ action: z.literal("spend"), ...order }),
  z.object({
    action: z.literal("labPolicy"),
    ...shop,
    rate: z
      .string()
      .regex(/^\d{1,3}(\.\d{1,2})?$/)
      .transform((v) => Math.round(Number(v) * 100))
      .refine((v) => v <= 10000),
    ...Object.fromEntries(codes.map((k) => [k, z.literal("on").optional()])),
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
      "Revisa los campos. Usa una dirección sin espacios ni palabras reservadas, y una contraseña de al menos 12 caracteres con una mayúscula y un número.",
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
      if (account || !registration()) return fail("Alta no disponible.", 403);
      if (d.terms !== "v1")
        return fail(
          "Acepta las condiciones comerciales y revisa el aviso de privacidad.",
        );
      if (mailOn() && !(await verified(d.email, d.proof)))
        return fail("Verifica tu correo con un código válido.", 403);
      if (!(await quota("signup:" + d.email, 6, 900)))
        return fail("Espera unos minutos antes de volver a intentarlo.", 429);
    } else if (
      !owner ||
      ![
        "authorize",
        "disable",
        "spend",
        "request",
        "reference",
        "cancel",
        "continue",
      ].includes(d.action)
    )
      return fail("Sin permiso.", 403);
  }
  try {
    let initialCatalog: ReturnType<typeof initialCatalogSchema.parse> | null = null;
    if (d.action === "create" && d.initialCatalog) {
      if (d.demo) return fail("Elige una demostración o un archivo de configuración.");
      let value: unknown;
      try { value = JSON.parse(d.initialCatalog); }
      catch { return fail("El catálogo inicial no es válido."); }
      const parsedCatalog = initialCatalogSchema.safeParse(value);
      if (!parsedCatalog.success) return fail("El catálogo inicial no es compatible.");
      initialCatalog = parsedCatalog.data;
    }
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
          if (d.demo) {
            const lead = await tx.prospect.findUnique({
              where: { token: d.demo },
            });
            if (
              !lead?.demo ||
              !lead.expires ||
              lead.expires <= new Date() ||
              lead.shopId
            )
              throw new Rule("Esta demostración ya no está disponible.");
            const cfg = sample.parse(JSON.parse(lead.demo));
            const site = {
              ...getSite({
                ...store,
                primaryColor: cfg.color,
                logoUrl: cfg.logo,
              }),
              theme: cfg.theme,
              order: layoutFor(cfg.theme),
            };
            if (planIssue(site, levelFor(plan.name)) || plan.seats < cfg.staff)
              throw new Rule(
                "Elige un plan compatible con la plantilla y el tamaño del equipo.",
              );
            const claim = await tx.prospect.updateMany({
              where: {
                token: d.demo,
                shopId: null,
                expires: { gt: new Date() },
              },
              data: {
                shopId,
                token: null,
                demo: null,
                expires: null,
                stage: "trial",
                notes:
                  "Alta desde la demo · " +
                  new Date().toISOString() +
                  "\n" +
                  lead.notes,
              },
            });
            if (!claim.count) throw new Rule("Esta demostración ya se activó.");
            await tx.barbershop.update({
              where: { id: shopId },
              data: { primaryColor: cfg.color, logoUrl: cfg.logo || null },
            });
            await tx.siteEdition.create({
              data: {
                barbershopId: shopId,
                version: 1,
                published: JSON.stringify(site),
              },
            });
            await tx.service.createMany({
              data: cfg.services.map((s) => ({
                ...s,
                barbershopId: shopId,
                category: "CORTE" as const,
              })),
            });
          }
          if (initialCatalog) await createInitialCatalog(tx, shopId, initialCatalog);
          const seller = d.seller
            ? await tx.user.findFirst({
                where: {
                  id: d.seller,
                  role: "SUPER_ADMIN",
                  barbershopId: null,
                },
                select: { id: true },
              })
            : null;
          const lead = d.demo
            ? await tx.prospect.findUnique({
                where: { shopId },
                select: { id: true },
              })
            : null;
          const contact = lead
            ? await tx.outreach.findUnique({ where: { prospectId: lead.id } })
            : null;
          await tx.attribution.create({
            data: {
              shopId,
              seller: contact?.seller || seller?.id || "",
              source: lead
                ? "Demo"
                : d.referral
                  ? "Referido"
                  : d.source || "Web",
            },
          });
          const inviter =
            !central && d.referral
              ? await tx.barbershop.findFirst({
                  where: {
                    slug: d.referral,
                    id: { not: shopId },
                    subscription: {
                      suspended: false,
                      endsAt: { gt: new Date() },
                    },
                  },
                  select: { id: true },
                })
              : null;
          await tx.activation.create({
            data: {
              barbershopId: shopId,
              referredBy: inviter?.id,
              brandAt: d.demo ? new Date() : null,
              channel: central ? "central" : inviter ? "referral" : "web",
            },
          });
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
          "Alta en " +
            plan.name +
            " · 14 días de prueba" +
            (!central ? " · Condiciones v1 aceptadas" : ""),
          shopId,
        );
        return;
      }
      const barbershopId = d.shop;
      await lockShop(tx, barbershopId);
      const where = { barbershopId };
      if (d.action === "labPolicy") {
        if (!central || !loopback()) throw new Rule("Solo central local.");
        const enabled = codes.filter((k) => k in d);
        const data = { enabled, bps: d.rate };
        await tx.testPolicy.upsert({
          where,
          create: { ...where, ...data },
          update: data,
        });
        await event(
          tx,
          actor,
          "Pruebas · " +
            (enabled.join(", ") || "Pausadas") +
            " · " +
            d.rate / 100 +
            " %",
          barbershopId,
        );
        return;
      }
      const sub = await tx.subscription.findUniqueOrThrow({ where });
      if (d.action === "credit" || d.action === "settle") {
        if (/^(BT|MP)-/.test(d.ref)) throw new Rule("Referencia reservada.");
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(724633)`;
        if (
          (await tx.subscriptionCredit.findUnique({
            where: { reference: d.ref },
          })) ||
          (await tx.billingOrder.findUnique({ where: { receipt: d.ref } }))
        )
          throw new Rule("Ingreso ya registrado.");
        if (d.action === "credit") {
          await tx.subscriptionCredit.create({
            data: { barbershopId, cents: d.amount, reference: d.ref },
          });
          await event(
            tx,
            actor,
            "Recarga verificada · " + pen(d.amount) + " · " + d.ref,
            barbershopId,
          );
          return;
        }
      }
      if (d.action === "disable" || d.action === "authorize") {
        if (!owner)
          throw new Rule(
            "Solo el propietario puede autorizar el uso del saldo.",
          );
        const autoCents = d.action === "authorize" ? d.cents : null;
        if (d.action === "authorize") {
          const plan = await tx.commercialPlan.findUniqueOrThrow({
            where: { id: sub.planId },
          });
          if (
            sub.suspended ||
            sub.cancelAtEnd ||
            !plan.active ||
            plan.id !== d.plan ||
            rate(plan.cents, await deal(tx, barbershopId)) !== d.cents ||
            plan.seats !== d.seats ||
            sub.seats !== plan.seats
          )
            throw new Rule("Revisa las condiciones actuales del plan.");
          const open = await tx.billingOrder.findFirst({
            where: { ...where, state: { in: ["OPEN", "REVIEW"] } },
          });
          if (
            open &&
            (open.state !== "OPEN" ||
              open.planId !== d.plan ||
              open.cents !== d.cents ||
              open.seats !== d.seats ||
              gateway())
          )
            throw new Rule(
              "Resuelve la orden pendiente antes de autorizar el saldo.",
            );
        }
        await tx.subscription.update({ where, data: { autoCents } });
        await event(
          tx,
          actor,
          autoCents
            ? "Saldo autorizado al mes · " + pen(autoCents)
            : "Autorización de saldo retirada",
          barbershopId,
        );
        return;
      }
      if (d.action === "suspend" || d.action === "resume") {
        const suspended = d.action === "suspend";
        await tx.subscription.update({
          where,
          data: { suspended, autoCents: null },
        });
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
        await tx.subscription.update({
          where,
          data: { cancelAtEnd, ...(cancelAtEnd ? { autoCents: null } : {}) },
        });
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
      if (
        sub.autoCents &&
        ["request", "reference", "settle"].includes(d.action)
      )
        throw new Rule("Desactiva primero el pago automático con saldo.");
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
      if (d.action === "spend") {
        if (!owner) throw new Rule("Solo el propietario puede usar el saldo.");
        if (!sub.autoCents && gateway())
          throw new Rule(
            "La orden está disponible en la pasarela. Evita pagar por dos vías.",
          );
        await spend(tx, sub, bill, actor);
        return;
      }
      if (d.action === "reference") {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(724674)`;
        if (bill.state !== "OPEN")
          throw new Rule("El pago ya está en revisión.");
        if (
          await tx.quote.count({
            where: { orderId: bill.id, until: { lte: new Date() } },
          })
        )
          throw new Rule("La oferta caducó.");
        if (
          await tx.billingOrder.count({
            where: {
              OR: [{ receipt: d.ref }, { reference: d.ref, state: "REVIEW" }],
            },
          })
        )
          throw new Rule("Referencia ya registrada.");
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
      await settle(tx, sub, bill, d.ref, actor);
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
