import type { Prisma } from "@prisma/client";
import { usage } from "@/lib/operations";
// Invocar solo tras bloquear la barbería y validar el cambio de estado.
export async function consume(
  tx: Prisma.TransactionClient,
  barbershopId: string,
  serviceId: string,
  reason: string,
  actor: string,
) {
  const doses = await tx.supplyDose.findMany({
    where: { serviceId, supply: { barbershopId }, service: { barbershopId } },
    include: { supply: true },
  });
  for (const { supply, amount } of doses) {
    const entry = usage(supply.stock, amount);
    await tx.supply.update({
      where: { id: supply.id },
      data: {
        stock: entry.balance,
        version: { increment: 1 },
        moves: { create: { ...entry, actor, reason } },
      },
    });
  }
}
