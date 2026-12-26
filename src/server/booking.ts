import { enabled } from "./saas";
import type { Prisma } from "@prisma/client";
import { format } from "date-fns";
import { getAvailableSlots } from "./availability";

// Both booking channels lock the same barber before reading the day's appointments.
export async function assertBookable(
  tx: Prisma.TransactionClient,
  barbershopId: string,
  barberId: string,
  start: Date,
  serviceDurationMin: number,
) {
  if (!(await enabled(barbershopId, tx))) throw new Error("CONFLICT");
  const rows = await tx.$queryRaw<{ id: string }[]>`
    SELECT id FROM "Barber"
    WHERE id = ${barberId} AND "barbershopId" = ${barbershopId} AND active
    FOR UPDATE
  `;
  if (!rows.length) throw new Error("CONFLICT");
  const slots = await getAvailableSlots(
    {
      barbershopId,
      barberId,
      dateStr: format(start, "yyyy-MM-dd"),
      serviceDurationMin,
    },
    tx,
  );
  if (!slots.some((slot) => slot.start === start.toISOString()))
    throw new Error("CONFLICT");
}
