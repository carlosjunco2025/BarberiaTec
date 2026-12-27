import { expect, it } from "vitest";
import { cashLabel } from "../src/lib/cash-label";
it("oculta la referencia de la cita y conserva conceptos manuales", () => {
  expect(cashLabel("Corte · c" + "a".repeat(24))).toBe("Corte");
  expect(cashLabel("Venta · cera mate")).toBe("Venta · cera mate");
});
