import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";
import { z } from "zod";

const schema = z.object({
  barberId: z.string().min(1),
  dayOfWeek: z.number().int().min(0).max(6),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  breakStart: z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
  breakEnd: z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
});

export async function GET(req: Request) {
  const authz = await requireAdmin();
  if (!authz) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!authz.barbershopId) return NextResponse.json({ error: "No barbershop" }, { status: 400 });
  const url = new URL(req.url);
  const barberId = url.searchParams.get("barberId");
  if (!barberId) return NextResponse.json({ error: "barberId required" }, { status: 400 });
  const barber = await prisma.barber.findFirst({ where: { id: barberId, barbershopId: authz.barbershopId } });
  if (!barber) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const schedules = await prisma.workSchedule.findMany({ where: { barberId }, orderBy: { dayOfWeek: "asc" } });
  return NextResponse.json(schedules);
}

export async function POST(req: Request) {
  const authz = await requireAdmin();
  if (!authz) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!authz.barbershopId) return NextResponse.json({ error: "No barbershop" }, { status: 400 });
  const json = await req.json().catch(() => null);
  const parsed = schema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "Datos inválidos", details: parsed.error.flatten() }, { status: 400 });
  const barber = await prisma.barber.findFirst({ where: { id: parsed.data.barberId, barbershopId: authz.barbershopId } });
  if (!barber) return NextResponse.json({ error: "Barber not found" }, { status: 404 });
  const s = await prisma.workSchedule.create({
    data: {
      barberId: parsed.data.barberId,
      dayOfWeek: parsed.data.dayOfWeek,
      startTime: parsed.data.startTime,
      endTime: parsed.data.endTime,
      breakStart: parsed.data.breakStart ?? null,
      breakEnd: parsed.data.breakEnd ?? null,
    },
  });
  return NextResponse.json(s, { status: 201 });
}
