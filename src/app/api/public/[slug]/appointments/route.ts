import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const bodySchema = z.object({
  barberId: z.string().min(1),
  serviceId: z.string().min(1),
  startAt: z.string().datetime(),
  customerName: z.string().min(2),
  customerWhatsapp: z.string().min(6),
});

export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const shop = await prisma.barbershop.findUnique({ where: { slug } });
  if (!shop) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const json = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "Datos inválidos", details: parsed.error.flatten() }, { status: 400 });

  const { barberId, serviceId, startAt, customerName, customerWhatsapp } = parsed.data;
  const service = await prisma.service.findFirst({ where: { id: serviceId, barbershopId: shop.id, visible: true } });
  if (!service) return NextResponse.json({ error: "Servicio no encontrado" }, { status: 404 });
  const barber = await prisma.barber.findFirst({ where: { id: barberId, barbershopId: shop.id, active: true } });
  if (!barber) return NextResponse.json({ error: "Barbero no encontrado" }, { status: 404 });

  const start = new Date(startAt);
  const end = new Date(start.getTime() + service.durationMin * 60000);

  try {
    const result = await prisma.$transaction(async (tx) => {
      // final conflict check
      const conflict = await tx.appointment.findFirst({
        where: {
          barberId,
          barbershopId: shop.id,
          status: { notIn: ["CANCELLED"] },
          startAt: { lt: end },
          endAt: { gt: start },
        },
      });
      if (conflict) {
        throw new Error("CONFLICT");
      }
      // find or create customer
      let customer = await tx.customer.findFirst({ where: { barbershopId: shop.id, whatsapp: customerWhatsapp } });
      if (!customer) {
        customer = await tx.customer.create({
          data: { barbershopId: shop.id, name: customerName, whatsapp: customerWhatsapp },
        });
        await tx.loyaltyCard.create({ data: { customerId: customer.id } });
      } else {
        await tx.customer.update({ where: { id: customer.id }, data: { name: customerName } });
      }
      const appt = await tx.appointment.create({
        data: {
          barbershopId: shop.id,
          customerId: customer.id,
          barberId,
          serviceId,
          startAt: start,
          endAt: end,
          status: "PENDING",
          origin: "ONLINE",
          priceFinal: service.price,
          commissionAmt: 0,
        },
      });
      return appt;
    });
    return NextResponse.json(result, { status: 201 });
  } catch (e: any) {
    if (e.message === "CONFLICT") {
      return NextResponse.json({ error: "El horario ya fue tomado" }, { status: 409 });
    }
    console.error(e);
    return NextResponse.json({ error: "Error al crear cita" }, { status: 500 });
  }
}
