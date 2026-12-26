import { it, expect } from "vitest";
import { Prisma } from "@prisma/client";
import { totals } from "../src/server/till";
it("separates cash from electronic payments without losing cents", () => {
  const { methods, income, expenses } = totals([
    {
      method: "EFECTIVO",
      type: "INGRESO",
      amount: new Prisma.Decimal("10.20"),
    },
    { method: "EFECTIVO", type: "EGRESO", amount: new Prisma.Decimal("0.10") },
    { method: "YAPE", type: "INGRESO", amount: new Prisma.Decimal("2.03") },
  ]);
  expect(methods.EFECTIVO).toBe(10.1);
  expect(income.minus(expenses).toFixed(2)).toBe("12.13");
  expect(totals([]).income.toNumber()).toBe(0);
});
