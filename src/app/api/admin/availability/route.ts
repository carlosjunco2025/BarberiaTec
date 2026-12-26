import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { getAvailableSlots } from "@/server/availability";
import { z } from "zod";
export async function GET(req: Request) {
  const auth = await requireAdmin();
  if (!auth) return new Response(null, { status: 401 });
  const query = z
    .object({
      date: z.iso.date(),
      serviceId: z.string().min(1),
      barberId: z.string().min(1),
    })
    .safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!query.success) return new Response(null, { status: 400 });
  const { date, serviceId, barberId } = query.data;
  const { barbershopId } = auth;
  const [barber, service] = await Promise.all([
    prisma.barber.findFirst({
      where: { id: barberId, barbershopId, active: true },
      select: { id: true },
    }),
    prisma.service.findFirst({
      where: { id: serviceId, barbershopId },
      select: { durationMin: true },
    }),
  ]);
  if (!barber || !service) return new Response(null, { status: 404 });
  const slots = await getAvailableSlots({
    barbershopId,
    barberId,
    dateStr: date,
    serviceDurationMin: service.durationMin,
  });
  return Response.json(
    slots.sort((a, b) => a.start.localeCompare(b.start)),
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
