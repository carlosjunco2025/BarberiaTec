import { consume } from "@/server/consume";
import { z } from "zod";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";
import { version } from "@/server/access";
import { quota } from "@/server/guard";
import { accessible, Rule, lockShop } from "@/server/saas";
import { dayInLima, transition, forecast } from "@/lib/walk";

const id = z.string().min(1).max(80);
const publicFields = { slug: id, token: z.string().uuid() };
const schema = z.union([
  z
    .object({
      action: z.literal("capacity"),
      chairs: z.number().int().min(1).max(30),
    })
    .strict(),
  z
    .object({
      ...publicFields,
      action: z.literal("join"),
      code: z.string().uuid(),
      service: id,
    })
    .strict(),
  z.object({ ...publicFields, action: z.literal("status") }).strict(),
  z.object({ ...publicFields, action: z.literal("leave"), id }).strict(),
  z.object({ action: z.enum(["open", "close", "rotate"]) }).strict(),
  z.object({ action: z.enum(["call", "finish", "leave"]), id }).strict(),
]);
const fail = (error: string, status = 400) =>
  Response.json({ error }, { status });
const fields = {
  id: true,
  service: true,
  duration: true,
  number: true,
  state: true,
};
export async function POST(req: Request) {
  if (
    !req.headers.get("content-type")?.startsWith("application/json") ||
    req.headers.get("origin") !==
      new URL(process.env.NEXTAUTH_URL || req.url).origin
  )
    return fail("Origen no válido.", 403);
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Revisa el QR o la selección.");
  const d = parsed.data;
  const account = "slug" in d ? null : await requireAdmin();
  const barbershopId =
    "slug" in d
      ? (
          await prisma.barbershop.findUnique({
            where: { slug: d.slug },
            select: { id: true },
          })
        )?.id
      : account?.barbershopId;
  if (!barbershopId) return fail("Sin acceso.", 403);
  const token = "token" in d ? version(d.token) : null;
  const scope = { barbershopId, day: dayInLima() };
  if (token && !(await quota("walk:" + barbershopId + token, 30, 60)))
    return fail("Espera un minuto.", 429);
  try {
    if (d.action === "status") {
      const shop = await prisma.barbershop.findUniqueOrThrow({
        where: { id: barbershopId },
        select: {
          walkInDesk: { select: { open: true, chairs: true } },
          subscription: true,
        },
      });
      if (!accessible(shop.subscription))
        return fail("Local no disponible.", 403);
      const ticket = await prisma.walkIn.findFirst({
        where: { ...scope, token: token! },
        select: fields,
        orderBy: { number: "desc" },
      });
      const rows = await prisma.walkIn.findMany({
        where: { ...scope, state: { in: ["waiting", "called"] } },
        select: {
          id: true,
          state: true,
          number: true,
          duration: true,
          updatedAt: true,
        },
      });
      const { waits, next } = forecast(rows, shop.walkInDesk?.chairs ?? 1);
      const ahead =
        ticket?.state === "waiting"
          ? rows.filter(
              (r) => r.state === "waiting" && r.number < ticket.number,
            ).length
          : 0;
      return Response.json(
        {
          ticket,
          ahead,
          eta: ticket?.state === "waiting" ? waits.get(ticket.id) : next,
          open: !!shop.walkInDesk?.open,
        },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    }
    if (d.action === "join" && !(await quota("join:" + barbershopId, 120, 60)))
      return fail("Demasiadas solicitudes. Consulta en recepción.", 429);
    const result = await prisma.$transaction(async (tx) => {
      await lockShop(tx, barbershopId);
      const where = { barbershopId };
      const sub = await tx.subscription.findUnique({ where });
      if (!accessible(sub)) throw new Rule("Local no disponible.");
      const desk = await tx.walkInDesk.findUnique({ where });
      if (d.action === "capacity") {
        if (!account || account.role !== "OWNER")
          throw new Rule("Solo el propietario puede ajustar las sillas.");
        if (
          (await tx.walkIn.count({ where: { ...scope, state: "called" } })) >
          d.chairs
        )
          throw new Rule(
            "Termina los turnos activos antes de reducir las sillas.",
          );
        await tx.walkInDesk.upsert({
          where,
          create: { barbershopId, chairs: d.chairs },
          update: { chairs: d.chairs },
        });
        return null;
      }
      if (d.action === "join") {
        if (!desk?.open || desk.code !== d.code)
          throw new Rule(
            "La cola está cerrada o el QR ha cambiado. Consulta en recepción.",
          );
        const current = await tx.walkIn.findFirst({
          where: {
            ...scope,
            token: token!,
            state: { in: ["waiting", "called"] },
          },
          select: fields,
        });
        if (current) return current;
        if (
          (await tx.walkIn.count({ where: { ...scope, token: token! } })) >=
            5 ||
          (await tx.walkIn.count({ where: { ...scope, state: "waiting" } })) >=
            50
        )
          throw new Rule("Límite de turnos alcanzado. Consulta en recepción.");
        const service = await tx.service.findFirst({
          where: { barbershopId, id: d.service, visible: true },
        });
        if (!service) throw new Rule("Servicio no disponible.");
        const last = await tx.walkIn.aggregate({
          where: scope,
          _max: { number: true },
        });
        return tx.walkIn.create({
          data: {
            ...scope,
            number: (last._max.number ?? 0) + 1,
            token: token!,
            service: service.name,
            serviceId: service.id,
            duration: service.durationMin,
          },
          select: fields,
        });
      }
      if ("id" in d) {
        const row = await tx.walkIn.findFirst({
          where: { ...scope, id: d.id, ...(token ? { token } : {}) },
        });
        const state = row && transition(row.state, d.action);
        if (!state) throw new Rule("Turno no disponible. Actualiza la cola.");
        if (
          d.action === "call" &&
          (await tx.walkIn.count({
            where: { ...scope, state: "waiting", number: { lt: row.number } },
          }))
        )
          throw new Rule("Llama primero al siguiente turno.");
        if (
          d.action === "call" &&
          (await tx.walkIn.count({ where: { ...scope, state: "called" } })) >=
            (desk?.chairs ?? 1)
        )
          throw new Rule("Todas las sillas están ocupadas.");
        if (d.action === "finish" && row.serviceId)
          await consume(
            tx,
            barbershopId,
            row.serviceId,
            "Turno #" + row.number,
            account!.session.user!.id!,
          );
        return tx.walkIn.update({
          where: { id: row.id },
          data: { state },
          select: fields,
        });
      }
      if (!account || account.role !== "OWNER")
        throw new Rule("Solo el propietario gestiona el acceso.");
      const open = d.action === "rotate" ? !!desk?.open : d.action === "open";
      await tx.walkIn.deleteMany({
        where: { barbershopId, day: { lt: scope.day } },
      });
      await tx.walkInDesk.upsert({
        where,
        create: { barbershopId, open },
        update: {
          open,
          ...(d.action === "rotate" ? { code: randomUUID() } : {}),
        },
      });
      return null;
    });
    return Response.json({ ok: true, ticket: result });
  } catch (e) {
    return e instanceof Rule
      ? fail(e.message, 409)
      : fail("No se pudo actualizar la cola.", 500);
  }
}
