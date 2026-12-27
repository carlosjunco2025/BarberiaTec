import type { PaymentMethod } from "@prisma/client";
export type Line = {
  id: string;
  kind: "service" | "product";
  name: string;
  quantity: number;
  unit: number;
  rate: number;
};
export class TicketError extends Error {}
export function buildTicket(
  lines: Line[],
  method: PaymentMethod,
  second?: PaymentMethod,
  part = 0,
  deposit = 0,
  membership = 0,
) {
  const items = lines.map((line) => {
    const amount = line.quantity * line.unit;
    if (
      !Number.isSafeInteger(amount) ||
      amount < 0 ||
      amount > 9999999999 ||
      line.rate < 0 ||
      line.rate > 100
    )
      throw new TicketError("Revisa los importes del ticket.");
    return {
      ...line,
      amount,
      commission: Math.round((amount * Math.round(line.rate * 100)) / 10000),
    };
  });
  const total = items.reduce((sum, i) => sum + i.amount, 0);
  if (!Number.isSafeInteger(deposit) || deposit < 0 || deposit > total)
    throw new TicketError("El adelanto supera el total. Revisa el descuento.");
  if (
    !Number.isSafeInteger(membership) ||
    membership < 0 ||
    membership > Math.max(0, (items[0]?.amount ?? 0) - deposit)
  )
    throw new TicketError("Cobertura de membresía inválida.");
  const due = total - deposit - membership;
  if (total > 9999999999)
    throw new TicketError("El importe supera el límite de caja.");
  if (
    second
      ? second === method || part <= 0 || part >= due || !Number.isInteger(part)
      : part !== 0
  )
    throw new TicketError(
      "Elige dos medios distintos e indica un importe parcial válido.",
    );
  const payments = due ? [{ method, amount: due - part }] : [];
  if (second) payments.push({ method: second, amount: part });
  return {
    items,
    total,
    payments,
    deposit,
    membership,
    due,
    commission: items.reduce((sum, i) => sum + i.commission, 0),
  };
}
export type Ticket = ReturnType<typeof buildTicket>;
