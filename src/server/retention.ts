import { Prisma } from "@prisma/client";
import { contactHours, dayMs, visitCycle, defaultText } from "../lib/retention";
import { prepareMessage } from "../lib/appointment-alerts";
import { prisma } from "../lib/prisma";
export const demo = () =>
  process.env.BT_DEPOSIT_DEMO === "1" && process.env.NODE_ENV !== "production";
export async function lockShop(tx: Prisma.TransactionClient, id: string) {
  await tx.$queryRaw`SELECT id FROM "Barbershop" WHERE id=${id} FOR UPDATE`;
}
export async function expire(shopId?: string) {
  const now = new Date();
  const expired = await prisma.appointmentDeposit.findMany({
    where: {
      state: "waiting",
      expiresAt: { lte: now },
      appointment: { barbershopId: shopId },
    },
    select: { appointmentId: true },
  });
  if (!expired.length) return;
  await prisma.$transaction(async (tx) => {
    const ids = expired.map((r) => r.appointmentId);
    await tx.appointmentDeposit.updateMany({
      where: {
        appointmentId: { in: ids },
        state: "waiting",
        expiresAt: { lte: now },
      },
      data: { state: "expired", resolvedAt: now },
    });
    await tx.appointment.updateMany({
      where: {
        id: { in: ids },
        status: "PENDING",
        deposit: { state: "expired" },
      },
      data: { status: "CANCELLED" },
    });
  });
}
type DB = Prisma.TransactionClient;
export async function candidates(
  db: DB,
  barbershopId: string,
  now: Date,
  only?: string,
) {
  const policy = await db.shopAutomation.findUnique({
    where: { barbershopId },
  });
  if (!policy?.recovery) return [];
  const scope = { barbershopId };
  const clients = await db.customer.findMany({
    where: {
      ...scope,
      id: only,
      marketing: { isNot: null },
      appointments: {
        none: {
          ...scope,
          status: { in: ["PENDING", "CONFIRMED"] },
          endAt: { gt: now },
        },
      },
    },
    select: {
      id: true,
      name: true,
      whatsapp: true,
      marketing: true,
      contacts: { orderBy: { createdAt: "desc" }, take: 1 },
      recoveryJobs: {
        where: { sentAt: { not: null } },
        orderBy: { sentAt: "desc" },
        take: 1,
      },
      appointments: {
        where: {
          ...scope,
          status: "COMPLETED",
          startAt: { lte: now },
          barber: scope,
          service: scope,
        },
        orderBy: { startAt: "desc" },
        take: 8,
        select: {
          id: true,
          startAt: true,
          service: { select: { id: true, name: true, visible: true } },
          barber: { select: { id: true, displayName: true, active: true } },
        },
      },
    },
  });
  return clients.flatMap((c) => {
    const last = c.appointments[0];
    if (
      !last ||
      c.marketing?.whatsapp !== c.whatsapp ||
      !prepareMessage(c.whatsapp, "")
    )
      return [];
    const lastSend = Math.max(
      +(c.contacts[0]?.createdAt ?? 0),
      +(c.recoveryJobs[0]?.sentAt ?? 0),
    );
    if (
      +now - lastSend < policy.cooldown * dayMs ||
      c.recoveryJobs[0]?.lastVisitId === last.id
    )
      return [];
    const cycle = visitCycle(
      c.appointments.map((a) => a.startAt),
      policy.days,
      policy.adaptive,
    );
    const scheduledAt = new Date(+last.startAt + cycle * dayMs);
    if (scheduledAt > now) return [];
    const active = c.appointments.filter(
      (a) => a.barber.active && a.service.visible,
    );
    const preferred = active
      .map((a) => ({
        ...a,
        count: active.filter((b) => b.barber.id === a.barber.id).length,
      }))
      .sort((a, b) => b.count - a.count)[0];
    if (!preferred) return [];
    return [
      {
        customerId: c.id,
        lastVisitId: last.id,
        barberId: preferred.barber.id,
        serviceId: preferred.service.id,
        scheduledAt,
        days: Math.floor((+now - +last.startAt) / dayMs),
        name: c.name,
        number: c.whatsapp,
        barber: preferred.barber.displayName,
        service: preferred.service.name,
        template: policy.message || defaultText,
      },
    ];
  });
}
export async function refreshQueue(barbershopId: string) {
  const now = new Date();
  return prisma.$transaction(async (tx) => {
    await lockShop(tx, barbershopId);
    const eligible = await candidates(tx, barbershopId, now);
    await tx.recoveryJob.deleteMany({
      where: {
        barbershopId,
        state: "ready",
        lastVisitId: { notIn: eligible.map((c) => c.lastVisitId) },
      },
    });
    const byVisit = new Map(eligible.map((c) => [c.lastVisitId, c]));
    const changes: { id: string; barberId: string; serviceId: string; scheduledAt: Date }[] = [];
    for (const j of await tx.recoveryJob.findMany({
      where: { barbershopId, state: "ready" },
      select: { id: true, lastVisitId: true, barberId: true, serviceId: true, scheduledAt: true },
    })) {
      const c = byVisit.get(j.lastVisitId);
      if (
        c &&
        (j.barberId !== c.barberId ||
          j.serviceId !== c.serviceId ||
          +j.scheduledAt !== +c.scheduledAt)
      )
        changes.push({ id: j.id, barberId: c.barberId, serviceId: c.serviceId, scheduledAt: c.scheduledAt });
    }
    for (let i = 0; i < changes.length; i += 200) {
      const values = changes.slice(i, i + 200).map((c) =>
        Prisma.sql`(${c.id}::text, ${c.barberId}::text, ${c.serviceId}::text, ${c.scheduledAt}::timestamp)`);
      await tx.$executeRaw`UPDATE "RecoveryJob" AS j SET "barberId" = v.barber_id,
        "serviceId" = v.service_id, "scheduledAt" = v.scheduled_at, "preparedAt" = NULL
        FROM (VALUES ${Prisma.join(values)}) AS v(id, barber_id, service_id, scheduled_at)
        WHERE j.id = v.id AND j."barbershopId" = ${barbershopId} AND j.state = 'ready'`;
    }
    if (eligible.length)
      await tx.recoveryJob.createMany({
        data: eligible.map(
          ({ customerId, lastVisitId, barberId, serviceId, scheduledAt }) => ({
            barbershopId,
            customerId,
            lastVisitId,
            barberId,
            serviceId,
            scheduledAt,
          }),
        ),
        skipDuplicates: true,
      });
    return eligible;
  });
}
export async function contact(
  barbershopId: string,
  id: string,
  send: boolean,
  origin: string,
) {
  return prisma.$transaction(async (tx) => {
    await lockShop(tx, barbershopId);
    const now = new Date();
    const job = await tx.recoveryJob.findFirst({
      where: { id, barbershopId, state: "ready" },
      include: { shop: { select: { slug: true, name: true } } },
    });
    if (!job || !contactHours(now)) return null;
    const [c] = await candidates(tx, barbershopId, now, job.customerId);
    if (
      !c ||
      c.lastVisitId !== job.lastVisitId ||
      c.barberId !== job.barberId ||
      c.serviceId !== job.serviceId
    )
      return null;
    if (send) {
      if (!job.preparedAt || +now - +job.preparedAt > 30 * 60000) return null;
      await tx.recoveryJob.update({
        where: { id },
        data: { sentAt: now, state: "sent" },
      });
      return { ok: true };
    }
    const values: Record<string, string> = {
      nombre: c.name.split(" ")[0],
      local: job.shop.name,
      dias: String(c.days),
      barbero: c.barber,
      servicio: c.service,
    };
    const link = new URL("/" + job.shop.slug + "/reservar", origin);
    link.search = new URLSearchParams({
      serviceId: c.serviceId,
      barberId: c.barberId,
    }).toString();
    const body =
      c.template.replace(
        /\{(nombre|local|dias|barbero|servicio)\}/g,
        (_, k) => values[k],
      ) +
      "\n" +
      link.href +
      "\nSi prefieres no recibir avisos, responde BAJA.";
    await tx.recoveryJob.update({ where: { id }, data: { preparedAt: now } });
    return { href: prepareMessage(c.number, body) };
  });
}
