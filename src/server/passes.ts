import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
export async function activePasses(
  shop: string,
  ids: string[],
  at: Date,
  db: Prisma.TransactionClient = prisma,
) {
  if (!ids.length) return new Map<string, never>();
  const passes = await db.memberPass.findMany({
    where: {
      customerId: { in: ids },
      customer: { barbershopId: shop },
      plan: { barbershopId: shop },
      startsAt: { lte: at },
      endsAt: { gt: at },
    },
    include: { plan: true, uses: { select: { cycle: true } } },
  });
  return new Map(passes.map((p) => [p.customerId, p]));
}
