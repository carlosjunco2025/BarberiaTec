import { prisma } from "@/lib/prisma";
import { currentBarber } from "@/server/barber";
import { lockShop } from "@/server/retention";
import { z } from "zod";
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
export async function POST(req: Request) {
  const b = await currentBarber();
  if (!b?.enabled) return new Response(null, { status: 403 });
  const parsed = z
    .object({
      date: z.iso.date(),
      from: time,
      to: time,
      note: z.string().trim().min(2).max(120),
    })
    .safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 400 });
  const { date, from, to, note } = parsed.data;
  const startAt = new Date(date + "T" + from + ":00-05:00"),
    endAt = new Date(date + "T" + to + ":00-05:00");
  if (
    startAt <= new Date() ||
    endAt <= startAt ||
    +startAt > Date.now() + 366 * 86400000
  )
    return new Response(null, { status: 400 });
  const ok = await prisma.$transaction(async (tx) => {
    await lockShop(tx, b.barbershopId);
    const overlap = {
      barberId: b.id,
      startAt: { lt: endAt },
      endAt: { gt: startAt },
    };
    if (
      (await tx.leaveRequest.count({
        where: { ...overlap, state: "pending" },
      })) ||
      (await tx.timeBlock.count({ where: overlap })) ||
      (await tx.appointment.count({
        where: {
          ...overlap,
          barbershopId: b.barbershopId,
          status: { in: ["PENDING", "CONFIRMED"] },
        },
      }))
    )
      return false;
    await tx.leaveRequest.create({
      data: { barberId: b.id, startAt, endAt, note },
    });
    return true;
  });
  return Response.json({ ok }, { status: ok ? 200 : 409 });
}
