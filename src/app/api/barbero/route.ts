import { assertBookable } from "@/server/booking";
import { prisma } from "@/lib/prisma";
import { currentBarber } from "@/server/barber";
import { enabled } from "@/server/saas";
import { operation } from "@/lib/barber-stats";
import { limaDay } from "@/lib/notices";
export async function POST(req: Request) {
  const b = await currentBarber();
  if (!b?.enabled) return new Response(null, { status: 403 });
  const parsed = operation.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return Response.json(
      { error: "Revisa los importes y el mes." },
      { status: 400 },
    );
  const input = parsed.data;
  const { id: barberId, barbershopId, userId } = b;
  const ok = await prisma.$transaction(async (tx) => {
    // Compartir el bloqueo de gerencia evita confirmar durante un cobro o cancelación.
    await tx.$queryRaw`SELECT id FROM "Barbershop" WHERE id = ${barbershopId} FOR UPDATE`;
    if (
      !(await enabled(barbershopId, tx)) ||
      !(await tx.barber.findFirst({
        where: {
          id: barberId,
          barbershopId,
          userId,
          active: true,
          user: { role: "BARBER", barbershopId },
        },
      }))
    )
      return false;
    const now = new Date();
    if (input.action === "visit" || input.action === "move") {
      const where = {
        id: input.id,
        barbershopId,
        barberId,
        status: "CONFIRMED" as const,
        service: { barbershopId },
        customer: { barbershopId },
      };
      const a = await tx.appointment.findFirst({
        where,
        include: { service: true },
      });
      if (!a || a.finishedAt) return false;
      if (input.action === "move") {
        const startAt = new Date(input.startAt);
        if (
          a.arrivedAt ||
          a.startAt <= now ||
          a.startAt.toISOString() !== input.previous ||
          startAt <= now
        )
          return false;
        try {
          await assertBookable(
            tx,
            barbershopId,
            barberId,
            startAt,
            a.service.durationMin,
          );
        } catch (e) {
          if (e instanceof Error && e.message === "CONFLICT") return false;
          throw e;
        }
        await tx.appointment.update({
          where,
          data: {
            startAt,
            endAt: new Date(+startAt + a.service.durationMin * 60000),
          },
        });
        return true;
      }
      if (limaDay(now) !== limaDay(a.startAt)) return false;
      const next = !a.arrivedAt ? "arrive" : !a.startedAt ? "start" : "finish";
      if (input.step !== next) return false;
      await tx.appointment.update({
        where,
        data:
          next === "arrive"
            ? { arrivedAt: now }
            : next === "start"
              ? { startedAt: now }
              : { finishedAt: now },
      });
      return true;
    }
    if (input.action === "confirm") {
      const result = await tx.appointment.updateMany({
        where: {
          id: input.id,
          barbershopId,
          barberId,
          status: "PENDING",
          deposit: null,
          startAt: { gt: now },
        },
        data: { status: "CONFIRMED" },
      });
      return result.count === 1;
    }
    const { month, services, salesCents, commissionCents } = input;
    if (month < limaDay(now).slice(0, 7)) return false;
    const where = { barberId_month: { barberId, month } };
    const values = { services, salesCents, commissionCents };
    if (!services && !salesCents && !commissionCents)
      await tx.barberGoal.deleteMany({ where: { barberId, month } });
    else
      await tx.barberGoal.upsert({
        where,
        create: { barberId, month, ...values },
        update: values,
      });
    return true;
  });
  return ok
    ? Response.json({ ok: true })
    : Response.json(
        {
          error: "La cita o el mes ya no admiten cambios. Actualiza el panel.",
        },
        { status: 409 },
      );
}
