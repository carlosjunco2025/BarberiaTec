import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAvailableSlots } from "@/server/availability";

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const shop = await prisma.barbershop.findUnique({ where: { slug } });
  if (!shop) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const url = new URL(req.url);
  const barberId = url.searchParams.get("barberId");
  const date = url.searchParams.get("date");
  const serviceId = url.searchParams.get("serviceId");
  if (!barberId || !date || !serviceId) {
    return NextResponse.json({ error: "Missing barberId, date, or serviceId" }, { status: 400 });
  }
  const service = await prisma.service.findFirst({ where: { id: serviceId, barbershopId: shop.id } });
  if (!service) return NextResponse.json({ error: "Service not found" }, { status: 404 });

  const slots = await getAvailableSlots({
    barbershopId: shop.id,
    barberId,
    dateStr: date,
    serviceDurationMin: service.durationMin,
  });
  return NextResponse.json(slots);
}
