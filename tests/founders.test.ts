import { it, expect } from "vitest";
import { rate } from "../src/server/founders";
it("respeta los precios regulares y aplica una rebaja por tramo en céntimos", () => {
  expect([4900, 7900, 9900].map((n) => rate(n, { discount: 2000 }))).toEqual([
    2900, 4900, 6900,
  ]);
  expect(rate(4900, null)).toBe(4900);
  expect(rate(1000, { discount: 2000 })).toBe(1000);
});
