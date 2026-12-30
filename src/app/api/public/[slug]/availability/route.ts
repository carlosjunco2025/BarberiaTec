import { publicAccess } from "@/server/saas";
import { z } from "zod";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAvailableSlots } from "@/server/availability";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  if (!(await publicAccess(slug)))
    return NextResponse.json({ error: "Local no disponible" }, { status: 404 });
  const shop = await prisma.barbershop.findUnique({
    where: { slug }, select: { id: true, site: { select: { maintenanceMode: true } } },
  });
  if (!shop) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (shop.site?.maintenanceMode)
    return NextResponse.json({ error: "Reservas en mantenimiento" }, { status: 409 });

  const url = new URL(req.url);
  const barberId = url.searchParams.get("barberId");
  const date = url.searchParams.get("date");
  const serviceId = url.searchParams.get("serviceId");
  if (
    !barberId ||
    !z.iso.date().safeParse(date).success ||
    !date ||
    !serviceId
  ) {
    return NextResponse.json(
      { error: "Missing barberId, date, or serviceId" },
      { status: 400 },
    );
  }
  const barber = await prisma.barber.findFirst({
    where: { id: barberId, barbershopId: shop.id, active: true },
    select: { id: true },
  });
  if (!barber)
    return NextResponse.json(
      { error: "Barbero no disponible" },
      { status: 404 },
    );
  const service = await prisma.service.findFirst({
    where: { id: serviceId, barbershopId: shop.id, visible: true },
  });
  if (!service)
    return NextResponse.json({ error: "Service not found" }, { status: 404 });

  const slots = await getAvailableSlots({
    barbershopId: shop.id,
    barberId,
    dateStr: date,
    serviceDurationMin: service.durationMin,
  });
  return NextResponse.json(slots);
}
