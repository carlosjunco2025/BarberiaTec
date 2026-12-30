import { demo, lockShop } from "@/server/retention";
import { depositAmount } from "@/lib/retention";
import { randomBytes, createHash } from "node:crypto";
import { cookies } from "next/headers";
const digest = (v: string) => createHash("sha256").update(v).digest("hex");
const key = (slug: string) => "bt_repeat_" + digest(slug).slice(0, 16);
const life = 30 * 86400;
type Params = { params: Promise<{ slug: string }> };
export async function GET(_: Request, { params }: Params) {
  const { slug } = await params;
  const token = (await cookies()).get(key(slug))?.value;
  const headers = { "Cache-Control": "private, no-store" };
  if (!token || !(await publicAccess(slug)))
    return NextResponse.json(null, { headers });
  const shop = await prisma.barbershop.findUnique({
    where: { slug },
    select: { id: true },
  });
  const record =
    shop &&
    (await prisma.repeatBooking.findFirst({
      where: {
        hash: digest(token),
        barbershopId: shop.id,
        expiresAt: { gt: new Date() },
      },
      select: { name: true, whatsapp: true, barberId: true, serviceId: true },
    }));
  return NextResponse.json(record, { headers });
}
export async function DELETE(_: Request, { params }: Params) {
  const { slug } = await params;
  const jar = await cookies();
  const token = jar.get(key(slug))?.value;
  if (token && (await publicAccess(slug))) {
    const shop = await prisma.barbershop.findUnique({
      where: { slug },
      select: { id: true },
    });
    if (shop)
      await prisma.repeatBooking.deleteMany({
        where: { hash: digest(token), barbershopId: shop.id },
      });
  }
  jar.delete(key(slug));
  return new Response(null, { status: 204 });
}
import { quota, readJson } from "@/server/guard";
import { publicAccess } from "@/server/saas";
import { assertBookable } from "@/server/booking";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { assertOnlineBookingOpen, PublicationPaused } from "@/server/publication-mode";

const bodySchema = z.object({
  remember: z.boolean().optional(),
  accepted: z.string().max(120).optional(),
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

  const json = await readJson(req);
  if (!json.ok)
    return NextResponse.json(
      { error: json.status === 413 ? "Cuerpo demasiado grande" : "Datos inválidos" },
      { status: json.status },
    );
  const parsed = bodySchema.safeParse(json.value);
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
    const old = (await cookies()).get(key(slug))?.value;
    const token = parsed.data.remember ? randomBytes(32).toString("hex") : null;
    const result = await prisma.$transaction(async (tx) => {
      await lockShop(tx, shop.id);
      await assertOnlineBookingOpen(tx, shop.id);
      await assertBookable(tx, shop.id, barberId, start, service.durationMin);
      let customer = await tx.customer.findFirst({
        where: { barbershopId: shop.id, whatsapp: customerWhatsapp },
      });
      const rule = demo()
        ? await tx.shopAutomation.findUnique({
            where: { barbershopId: shop.id },
          })
        : null;
      let cents = 0;
      if (rule && rule.audience !== "off") {
        const history = customer
          ? await tx.appointment.findMany({
              where: {
                customerId: customer.id,
                barbershopId: shop.id,
                status: { in: ["COMPLETED", "NO_SHOW"] },
              },
              select: { status: true },
            })
          : [];
        cents = depositAmount(
          rule,
          service.price.times(100).toNumber(),
          history.filter((a) => a.status === "COMPLETED").length,
          history.filter((a) => a.status === "NO_SHOW").length,
        );
        const offer = [rule.updatedAt.toISOString(), service.id, cents].join(
          "/",
        );
        if (cents && parsed.data.accepted !== offer)
          return {
            offer,
            cents,
            minutes: rule.minutes,
            freeHours: rule.freeHours,
          };
      }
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
      const policy = await tx.bookingPolicy.findUnique({
        where: { barbershopId: shop.id },
      });
      const appt = await tx.appointment.create({
        data: {
          barbershopId: shop.id,
          customerId: customer.id,
          barberId,
          serviceId,
          startAt: start,
          endAt: end,
          deposit:
            cents && rule
              ? {
                  create: {
                    cents,
                    freeHours: rule.freeHours,
                    expiresAt: new Date(
                      Math.min(+start, Date.now() + rule.minutes * 60000),
                    ),
                  },
                }
              : undefined,
          status: !cents && policy?.autoConfirm ? "CONFIRMED" : "PENDING",
          origin: "ONLINE",
          priceFinal: service.price,
          commissionAmt: 0,
        },
      });
      await tx.repeatBooking.deleteMany({
        where: {
          OR: [
            { expiresAt: { lte: new Date() } },
            ...(old ? [{ hash: digest(old) }] : []),
          ],
        },
      });
      if (token)
        await tx.repeatBooking.create({
          data: {
            hash: digest(token),
            barbershopId: shop.id,
            barberId,
            serviceId,
            name: customerName,
            whatsapp: customerWhatsapp,
            expiresAt: new Date(Date.now() + life * 1000),
          },
        });
      await tx.recoveryJob.deleteMany({where:{barbershopId:shop.id,customerId:customer.id,state:"ready"}})
      const follow = await tx.recoveryJob.findFirst({
        where: {
          barbershopId: shop.id,
          customerId: customer.id,
          state: "sent",
          sentAt: { gte: new Date(Date.now() - 14 * 86400000) },
        },
        orderBy: { sentAt: "desc" },
      });
      if (follow)
        await tx.recoveryJob.update({
          where: { id: follow.id },
          data: { state: "booked", bookedId: appt.id },
        });
      return { ...appt, depositRequired: cents > 0 };
    });
    if ("offer" in result) return NextResponse.json(result, { status: 428 });
    const { id, publicToken, startAt: bookedAt, endAt, status } = result;
    const response = NextResponse.json(
      {
        id,
        publicToken,
        startAt: bookedAt,
        endAt,
        status,
        depositRequired: result.depositRequired,
      },
      { status: 201 },
    );
    if (token || old)
      response.cookies.set(key(slug), token ?? "", {
        httpOnly: true,
        sameSite: "lax",
        secure:
          new URL(req.url).protocol === "https:" ||
          process.env.NODE_ENV === "production",
        path: "/",
        maxAge: token ? life : 0,
      });
    return response;
  } catch (e) {
    if (e instanceof PublicationPaused)
      return NextResponse.json({ error: "Reservas en mantenimiento" }, { status: 409 });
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
