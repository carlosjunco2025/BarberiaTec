import { Prisma, type CashEntry } from "@prisma/client";

export function totals(
  entries: Pick<CashEntry, "method" | "amount" | "type">[],
) {
  let income = new Prisma.Decimal(0);
  let expenses = new Prisma.Decimal(0);
  const methods = { EFECTIVO: 0, TARJETA: 0, YAPE: 0, PLIN: 0 };
  for (const row of entries) {
    const positive = row.type === "INGRESO";
    if (positive) income = income.plus(row.amount);
    else expenses = expenses.plus(row.amount);
    methods[row.method] += row.amount
      .times(positive ? 100 : -100)
      .round()
      .toNumber();
  }
  for (const key of Object.keys(methods) as (keyof typeof methods)[])
    methods[key] /= 100;
  return { income, expenses, methods };
}
