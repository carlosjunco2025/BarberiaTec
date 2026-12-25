import { quota } from "@/server/guard";
import { publicAccess } from "@/server/saas";
import { assertBookable } from "@/server/booking";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const bodySchema = z.object({
  barberId: z.string().min(1),
  serviceId: z.string().min(1),
  startAt: z.string().datetime(),
  customerName: z.string().trim().min(2).max(100),
  customerWhatsapp: z.string().regex(/^\+?[0-9]{6,15}$/),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  if (!(await publicAccess(slug)))
    return NextResponse.json({ error: "Local no disponible" }, { status: 404 });
  const shop = await prisma.barbershop.findUnique({ where: { slug } });
  if (!shop) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const json = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success)
    return NextResponse.json(
      { error: "Datos inválidos", details: parsed.error.flatten() },
      { status: 400 },
    );

  const { barberId, serviceId, startAt, customerName, customerWhatsapp } =
    parsed.data;
  if (
    !(await quota(
      "booking:" + shop.id + ":" + customerWhatsapp.replace(/\D/g, ""),
      20,
      600,
    ))
  )
    return NextResponse.json(
      { error: "Espera antes de reintentar." },
      { status: 429 },
    );
  const service = await prisma.service.findFirst({
    where: { id: serviceId, barbershopId: shop.id, visible: true },
  });
  if (!service)
    return NextResponse.json(
      { error: "Servicio no encontrado" },
      { status: 404 },
    );
  const barber = await prisma.barber.findFirst({
    where: { id: barberId, barbershopId: shop.id, active: true },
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
      await assertBookable(tx, shop.id, barberId, start, service.durationMin);
      let customer = await tx.customer.findFirst({
        where: { barbershopId: shop.id, whatsapp: customerWhatsapp },
      });
      if (!customer) {
        customer = await tx.customer.create({
          data: {
            barbershopId: shop.id,
            name: customerName,
            whatsapp: customerWhatsapp,
          },
        });
        await tx.loyaltyCard.create({ data: { customerId: customer.id } });
      }
      const policy=await tx.bookingPolicy.findUnique({where:{barbershopId:shop.id}});
      const appt = await tx.appointment.create({
        data: {
          barbershopId: shop.id,
          customerId: customer.id,
          barberId,
          serviceId,
          startAt: start,
          endAt: end,
          status: policy?.autoConfirm ? "CONFIRMED":"PENDING",
          origin: "ONLINE",
          priceFinal: service.price,
          commissionAmt: 0,
        },
      });
      return appt;
    });
    const { id, publicToken, startAt: bookedAt, endAt, status } = result;
    return NextResponse.json(
      { id, publicToken, startAt: bookedAt, endAt, status },
      { status: 201 },
    );
  } catch (e) {
    if (e instanceof Error && e.message === "CONFLICT") {
      return NextResponse.json(
        { error: "Horario ocupado o fuera de disponibilidad" },
        { status: 409 },
      );
    }
    console.error("No se pudo registrar la cita pública");
    return NextResponse.json({ error: "Error al crear cita" }, { status: 500 });
  }
}
