import { issueCard } from "@/server/member-card";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";
import { lockShop } from "@/server/retention";
import { enabled } from "@/server/saas";
import { anniversary } from "@/lib/memberships";
import { limaDay } from "@/lib/notices";
import { listMemberships } from "@/server/membership-lists";
import { invalidListQuery, parseListQuery } from "@/server/pagination";

export async function GET(req: Request) {
  const auth = await requireAdmin();
  if (!auth?.barbershopId || auth.role === "RECEPTION") return new Response(null, { status: 403 });
  const query = parseListQuery(new URL(req.url).searchParams);
  if (!query.success) return invalidListQuery();
  return Response.json(await listMemberships(auth.barbershopId, query.data), {
    headers: { "Cache-Control": "private, no-store" },
  });
}
const id = z.string().min(1).max(80);
const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("card"), id }),
  z.object({
    action: z.literal("plan"),
    name: z.string().trim().min(2).max(60),
    price: z
      .string()
      .regex(/^\d{1,5}(\.\d{1,2})?$/)
      .refine((v) => Number(v) > 0),
    services: z.array(id).min(1).max(100),
    allowance: z.coerce.number().int().min(0).max(99),
  }),
  z.object({ action: z.literal("toggle"), id, active: z.boolean() }),
  z.object({
    action: z.literal("pay"),
    planId: id,
    customerId: id,
    months: z.coerce.number().int().min(1).max(12),
    method: z.enum(["EFECTIVO", "PLIN", "YAPE", "TARJETA"]),
    key: z.string().uuid(),
    previous: z.string().max(40),
  }),
  z.object({ action: z.literal("leave"), id, approve: z.boolean() }),
  z.object({ action: z.literal("revoke"), id }),
]);
class Invalid extends Error {}
export async function POST(req: Request) {
  const auth = await requireAdmin();
  if (
    !auth?.barbershopId ||
    auth.role === "RECEPTION" ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return new Response(null, { status: 403 });
  const barbershopId = auth.barbershopId,
    scope = { barbershopId };
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return Response.json(
      { error: "Revisa los importes, el servicio y los datos obligatorios." },
      { status: 400 },
    );
  const d = parsed.data;
  if (d.action === "card") {
    const pass = await prisma.memberPass.findFirst({
      where: {
        id: d.id,
        customer: scope,
        plan: scope,
        endsAt: { gt: new Date() },
      },
      select: { plan: { select: { shop: { select: { slug: true } } } } },
    });
    const token = pass && (await issueCard(d.id, barbershopId));
    return token
      ? Response.json(
          {
            path:
              "/" +
              pass!.plan.shop.slug +
              "/membresias?tarjeta=" +
              encodeURIComponent(token),
          },
          { headers: { "Cache-Control": "no-store" } },
        )
      : Response.json({ error: "Tarjeta no disponible." }, { status: 404 });
  }
  try {
    await prisma.$transaction(async (tx) => {
      await lockShop(tx, barbershopId);
      if (!(await enabled(barbershopId, tx)))
        throw new Invalid("Suscripción inactiva.");
      const now = new Date();
      if (d.action === "revoke") {
        await tx.photoPermission.deleteMany({
          where: { customerId: d.id, customer: scope },
        });
        return;
      }
      if (d.action === "leave") {
        const l = await tx.leaveRequest.findFirstOrThrow({
          where: { id: d.id, barber: scope, state: "pending" },
        });
        if (d.approve) {
          const { barberId, startAt, endAt } = l;
          await tx.$queryRaw`SELECT id FROM "Barber" WHERE id=${barberId} FOR UPDATE`;
          const overlap = {
            barberId,
            startAt: { lt: endAt },
            endAt: { gt: startAt },
          };
          if (
            startAt <= now ||
            (await tx.timeBlock.count({ where: overlap })) ||
            (await tx.appointment.count({
              where: {
                ...overlap,
                ...scope,
                status: { in: ["PENDING", "CONFIRMED"] },
              },
            }))
          )
            throw new Invalid(
              "La hora ya pasó o se cruza con una cita o bloqueo.",
            );
          await tx.timeBlock.create({
            data: { barberId, startAt, endAt, note: l.note },
          });
        }
        await tx.leaveRequest.update({
          where: { id: l.id },
          data: { state: d.approve ? "approved" : "denied" },
        });
        return;
      }
      if (d.action === "plan") {
        if (
          (await tx.service.count({
            where: { ...scope, id: { in: d.services } },
          })) !== d.services.length
        )
          throw new Invalid("Servicios inválidos o repetidos.");
        await tx.memberPlan.create({
          data: {
            ...scope,
            name: d.name,
            cents: Math.round(+d.price * 100),
            services: d.services,
            allowance: d.allowance,
          },
        });
        return;
      }
      if (d.action === "toggle") {
        await tx.memberPlan.update({
          where: { ...scope, id: d.id },
          data: { active: d.active },
        });
        return;
      }
      const customer = await tx.customer.findFirstOrThrow({
        where: { ...scope, id: d.customerId },
      });
      const plan = await tx.memberPlan.findFirstOrThrow({
        where: { ...scope, id: d.planId, active: true },
      });
      if (
        await tx.cashClosing.count({
          where: { ...scope, date: new Date(limaDay(now) + "T00:00:00Z") },
        })
      )
        throw new Invalid("La caja está cerrada.");
      const pass = await tx.memberPass.findFirst({
        where: { customerId: customer.id, endsAt: { gt: now }, plan: scope },
      });
      if (
        (pass?.endsAt.toISOString() ?? "") !== d.previous ||
        (pass && pass.planId !== plan.id)
      )
        throw new Invalid(
          "El cliente ya tiene un periodo vigente. Actualiza la página y usa Ampliar.",
        );
      const months = (pass?.months ?? 0) + d.months;
      const endsAt = anniversary(pass?.startsAt ?? now, months);
      const current = pass
        ? await tx.memberPass.update({
            where: { id: pass.id },
            data: { endsAt, months },
          })
        : await tx.memberPass.create({
            data: {
              customerId: customer.id,
              planId: plan.id,
              startsAt: now,
              endsAt,
              months,
            },
          });
      const amount = plan.cents * d.months;
      await tx.passPayment.create({
        data: {
          id: d.key,
          passId: current.id,
          amount,
          months: d.months,
          method: d.method,
        },
      });
      await tx.cashEntry.create({
        data: {
          ...scope,
          type: "INGRESO",
          method: d.method,
          date: now,
          amount: amount / 100,
          concept:
            "Membresía · " +
            plan.name +
            " · " +
            d.months +
            " mes(es) · " +
            customer.name,
        },
      });
    });
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json(
      {
        error:
          e instanceof Invalid
            ? e.message
            : "Registro duplicado o datos desactualizados. Comprueba el historial antes de repetir.",
      },
      { status: 409 },
    );
  }
}
