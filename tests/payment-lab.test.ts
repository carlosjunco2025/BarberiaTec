import { expect, it } from "vitest";
import { amounts, summary, forecast } from "../src/lib/test-payments";
const p = {
  status: "completed",
  bps: 250,
  cents: 3500,
  reported: null,
  refunded: 0,
};
it("redondea al céntimo y calcula sobre el saldo tras reembolso", () => {
  expect(amounts(p).fee).toBe(88);
  expect(amounts({ ...p, refunded: 500 }).net).toBe(2925);
  expect(amounts({ ...p, refunded: 3500 }).fee).toBe(0);
});
it("excluye intentos sin aprobación", () => {
  const rows = [
    "pending",
    "expired",
    "declined",
    "failed",
    "processing",
    "cancelled",
  ].map((status) => ({ ...p, status }));
  expect(summary(rows)).toEqual({
    gross: 0,
    net: 0,
    fees: 0,
    refunds: 0,
    pending: 0,
    matched: 0,
    conflicts: 0,
  });
});
it("distingue importes pendientes, conciliados y discrepantes", () => {
  expect(
    summary([p, { ...p, reported: 3412 }, { ...p, reported: 3411 }]),
  ).toMatchObject({ matched: 1, pending: 1, conflicts: 1 });
});
it("proyecta solo los importes mensuales seleccionados", () =>
  expect(forecast([4900, 9900], 12)).toEqual({
    monthly: 14800,
    projected: 177600,
  }));
