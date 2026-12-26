import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";
import { z } from "zod";

const schema = z.object({
  barberId: z.string().min(1),
  dayOfWeek: z.number().int().min(0).max(6),
  startTime: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/),
  endTime: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/),
  breakStart: z
    .string()
    .regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/)
    .nullable()
    .optional(),
  breakEnd: z
    .string()
    .regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/)
    .nullable()
    .optional(),
});

export async function GET(req: Request) {
  const authz = await requireAdmin();
  if (!authz)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!authz.barbershopId)
    return NextResponse.json({ error: "No barbershop" }, { status: 400 });
  const url = new URL(req.url);
  const barberId = url.searchParams.get("barberId");
  if (!barberId)
    return NextResponse.json({ error: "barberId required" }, { status: 400 });
  const barber = await prisma.barber.findFirst({
    where: { id: barberId, barbershopId: authz.barbershopId },
  });
  if (!barber)
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  const schedules = await prisma.workSchedule.findMany({
    where: { barberId },
    orderBy: { dayOfWeek: "asc" },
  });
  return NextResponse.json(schedules);
}

export async function POST(req: Request) {
  const authz = await requireAdmin();
  if (!authz)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!authz.barbershopId)
    return NextResponse.json({ error: "No barbershop" }, { status: 400 });
  if (authz.role === "RECEPTION")
    return NextResponse.json(
      { error: "Se requiere propietario" },
      { status: 403 },
    );
  const json = await req.json().catch(() => null);
  const parsed = schema.safeParse(json);
  if (!parsed.success)
    return NextResponse.json(
      { error: "Datos inválidos", details: parsed.error.flatten() },
      { status: 400 },
    );
  const barber = await prisma.barber.findFirst({
    where: { id: parsed.data.barberId, barbershopId: authz.barbershopId },
  });
  if (!barber)
    return NextResponse.json({ error: "Barber not found" }, { status: 404 });
  const { startTime, endTime, breakStart, breakEnd } = parsed.data;
  if (
    startTime >= endTime ||
    !!breakStart !== !!breakEnd ||
    (breakStart &&
      breakEnd &&
      (breakStart < startTime || breakEnd > endTime || breakStart >= breakEnd))
  )
    return NextResponse.json(
      { error: "Revisa el turno y su descanso" },
      { status: 400 },
    );
  const s = await prisma.$transaction(async (tx) => {
    const { barberId, dayOfWeek } = parsed.data;
    await tx.$queryRaw`SELECT id FROM "Barber" WHERE id = ${barberId} FOR UPDATE`;
    const clash = await tx.workSchedule.findFirst({
      where: {
        barberId,
        dayOfWeek,
        startTime: { lt: endTime },
        endTime: { gt: startTime },
      },
    });
    if (clash) return null;
    return tx.workSchedule.create({
      data: {
        barberId: parsed.data.barberId,
        dayOfWeek: parsed.data.dayOfWeek,
        startTime: parsed.data.startTime,
        endTime: parsed.data.endTime,
        breakStart: parsed.data.breakStart ?? null,
        breakEnd: parsed.data.breakEnd ?? null,
      },
    });
  });
  if (!s)
    return NextResponse.json(
      { error: "El turno coincide con otro existente." },
      { status: 409 },
    );
  return NextResponse.json(s, { status: 201 });
}
