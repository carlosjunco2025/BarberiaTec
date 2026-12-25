import type { Prisma } from "@prisma/client";
import { state, eligible, type Offer } from "@/lib/loyalty";
import { limaDay } from "@/lib/notices";
export async function catalog(
  tx: Prisma.TransactionClient,
  barbershopId: string,
  now: Date,
) {
  const day = limaDay(now);
  const [policy, offers] = await Promise.all([
    tx.rewardsPolicy.findUnique({ where: { barbershopId } }),
    tx.promotion.findMany({
      where: {
        barbershopId,
        active: true,
        starts: { lte: day },
        ends: { gte: day },
      },
      include: { _count: { select: { entries: true } } },
      orderBy: { code: "asc" },
    }),
  ]);
  const active: Offer[] = offers
    .map(
      ({
        id,
        name,
        code,
        starts,
        ends,
        points,
        minimum,
        percent,
        limit,
        active,
        _count,
      }) => ({
        id,
        name,
        code,
        starts,
        ends,
        points,
        minimum,
        percent,
        limit,
        active,
        uses: _count.entries,
      }),
    )
    .filter((p) => state(p, day) === "Activa");
  return { rate: policy?.rate ?? 1, active, day };
}
export function choices(
  catalogue: Awaited<ReturnType<typeof catalog>>,
  balance: number,
  gross: number,
  used: Set<string | null>,
) {
  const { active, rate, day } = catalogue;
  return {
    balance,
    rate,
    options: active.filter((p) =>
      eligible(p, day, gross, balance, used.has(p.id)),
    ),
  };
}
