import { limaBounds } from "@/lib/public-booking";
import { activePasses } from "@/server/passes";
import { eligible } from "@/lib/memberships";
import { expire } from "@/server/retention";
import { createCooldown } from "@/server/cooldown";
import { catalog, choices } from "@/server/loyalty";
import { assertBookable } from "@/server/booking";
import type { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";
import { z } from "zod";

const expireForAgenda = createCooldown(expire, 15000);

export async function GET(req: Request) {
  const authz = await requireAdmin();
  if (!authz)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!authz.barbershopId)
    return NextResponse.json({ error: "No barbershop" }, { status: 400 });
  const url = new URL(req.url);
  const date = url.searchParams.get("date"); // YYYY-MM-DD
  const where: Prisma.AppointmentWhereInput = {
    barbershopId: authz.barbershopId,
    customer: { barbershopId: authz.barbershopId },
    service: { barbershopId: authz.barbershopId },
    barber: { barbershopId: authz.barbershopId },
  };
  if (date) {
    if (!z.iso.date().safeParse(date).success)
      return NextResponse.json({ error: "Fecha inválida" }, { status: 400 });
    where.startAt = limaBounds(date);
  }
  await expireForAgenda(authz.barbershopId);
  const appts = await prisma.appointment.findMany({
    where,
    select: {
      id: true,
      startAt: true,
      status: true,
      priceFinal: true,
      deposit: { select: { state: true, cents: true } },
      redemption: { select: { covered: true } },
      ticket: true,
      arrivedAt: true,
      startedAt: true,
      finishedAt: true,
      serviceId: true,
      customerId: true,
      customer: {
        select: {
          name: true,
          whatsapp: true,
          loyalty: { select: { points: true } },
        },
      },
      loyaltyEntry: {
        select: {
          discount: true,
          earned: true,
          spent: true,
          promotion: { select: { code: true } },
        },
      },
      barber: { select: { displayName: true } },
      service: { select: { name: true } },
    },
    orderBy: { startAt: "asc" },
    take: 200,
  });
  const rules = await catalog(prisma, authz.barbershopId, new Date());
  const used = await prisma.loyaltyEntry.findMany({
    where: {
      barbershopId: authz.barbershopId,
      customerId: { in: appts.map((a) => a.customerId) },
      promotionId: { in: rules.active.map((o) => o.id) },
    },
    select: { customerId: true, promotionId: true },
  });
  const now = new Date(),
    passes = await activePasses(
      authz.barbershopId,
      appts.map((a) => a.customerId),
      now,
    );
  return NextResponse.json(
    appts.map((a) => ({
      id: a.id,
      startAt: a.startAt,
      status: a.status,
      priceFinal: a.priceFinal,
      serviceId: a.serviceId,
      deposit: a.deposit,
      benefit: eligible(passes.get(a.customerId), a.serviceId, now),
      covered: a.redemption?.covered,
      stage: a.finishedAt
        ? "Pendiente de cobro"
        : a.startedAt
          ? "En atención"
          : a.arrivedAt
            ? "En el local"
            : "",
      ticket: a.ticket
        ? {
            total: (a.ticket as { total: number }).total,
            payments: (a.ticket as import("@/lib/ticket").Ticket).payments,
            items: (a.ticket as import("@/lib/ticket").Ticket).items.map(
              ({ name, quantity, amount }) => ({ name, quantity, amount }),
            ),
          }
        : null,
      barber: a.barber,
      service: a.service,
      customer: { name: a.customer.name, whatsapp: a.customer.whatsapp },
      loyaltyEntry: a.loyaltyEntry,
      club: choices(
        rules,
        a.customer.loyalty?.points ?? 0,
        a.priceFinal.times(100).toNumber(),
        new Set(
          used
            .filter((u) => u.customerId === a.customerId)
            .map((u) => u.promotionId),
        ),
      ),
    })),
  );
}

const createSchema = z.object({
  barberId: z.string().min(1),
  serviceId: z.string().min(1),
  startAt: z.string().datetime(),
  customerName: z.string().trim().min(2).max(100),
  customerWhatsapp: z
    .string()
    .trim()
    .regex(/^\+?[1-9]\d{5,14}$/),
});

export async function POST(req: Request) {
  const authz = await requireAdmin();
  if (!authz)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!authz.barbershopId)
    return NextResponse.json({ error: "No barbershop" }, { status: 400 });
  const json = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(json);
  if (!parsed.success)
    return NextResponse.json(
      { error: "Datos inválidos", details: parsed.error.flatten() },
      { status: 400 },
    );
  const { barberId, serviceId, startAt, customerName, customerWhatsapp } =
    parsed.data;
  const service = await prisma.service.findFirst({
    where: { id: serviceId, barbershopId: authz.barbershopId },
  });
  if (!service)
    return NextResponse.json(
      { error: "Servicio no encontrado" },
      { status: 404 },
    );
  const barber = await prisma.barber.findFirst({
    where: { id: barberId, barbershopId: authz.barbershopId },
  });
  if (!barber)
    return NextResponse.json(
      { error: "Barbero no encontrado" },
      { status: 404 },
    );
  const start = new Date(startAt);
  const end = new Date(start.getTime() + service.durationMin * 60000);
  try {
    const result = await prisma.$transaction(async (tx) => {
      await assertBookable(
        tx,
        authz.barbershopId!,
        barberId,
        start,
        service.durationMin,
      );
      let customer = await tx.customer.findFirst({
        where: {
          barbershopId: authz.barbershopId!,
          whatsapp: customerWhatsapp,
        },
      });
      if (!customer) {
        customer = await tx.customer.create({
          data: {
            barbershopId: authz.barbershopId!,
            name: customerName,
            whatsapp: customerWhatsapp,
          },
        });
        await tx.loyaltyCard.create({ data: { customerId: customer.id } });
      } else {
        await tx.customer.update({
          where: { id: customer.id },
          data: { name: customerName },
        });
      }
      const appt = await tx.appointment.create({
        data: {
          barbershopId: authz.barbershopId!,
          customerId: customer.id,
          barberId,
          serviceId,
          startAt: start,
          endAt: end,
          status: "CONFIRMED",
          origin: "MANUAL",
          priceFinal: service.price,
          commissionAmt: 0,
        },
        select: {
          id: true,
          startAt: true,
          status: true,
          priceFinal: true,
          customer: { select: { name: true, whatsapp: true } },
          barber: { select: { displayName: true } },
          service: { select: { name: true } },
        },
      });
      await tx.recoveryJob.deleteMany({
        where: {
          barbershopId: authz.barbershopId!,
          customerId: customer.id,
          state: "ready",
        },
      });
      return appt;
    });
    return NextResponse.json(result, { status: 201 });
  } catch (e) {
    if (e instanceof Error && e.message === "CONFLICT")
      return NextResponse.json(
        { error: "Horario ocupado o fuera de disponibilidad" },
        { status: 409 },
      );
    return NextResponse.json({ error: "Error al crear cita" }, { status: 500 });
  }
}
