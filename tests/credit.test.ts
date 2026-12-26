import { it, expect } from "vitest";
import { eligible } from "../src/server/saas";
const now = new Date("2032-05-02T15:00Z");
const s = {
  barbershopId: "local",
  planId: "base",
  trial: true,
  autoCents: 3900,
  cents: 3900,
  seats: 3,
  cancelAtEnd: false,
  suspended: false,
  endsAt: new Date(+now + 86400000),
  createdAt: now,
};
const b = {
  id: "order",
  barbershopId: "local",
  planId: "base",
  planName: "Base",
  cents: 3900,
  seats: 3,
  createdAt: now,
  state: "OPEN" as const,
  receipt: null,
  paidAt: null,
  reference: null,
};
it("autoriza desde las últimas 24 horas y permite reintentar vencida", () => {
  expect(eligible(s, b, new Date(+now - 1))).toBe(false);
  expect(eligible(s, b, now)).toBe(true);
  expect(eligible(s, b, new Date(+now + 100000000))).toBe(true);
});
it("bloquea cambios de local, precio, plazas o plan", () => {
  for (const patch of [
    { barbershopId: "otro" },
    { planId: "otro" },
    { cents: 3901 },
    { seats: 2 },
  ])
    expect(eligible(s, { ...b, ...patch }, now)).toBe(false);
});
it("respeta bajas, suspensiones y retirada de autorización", () => {
  for (const patch of [
    { suspended: true },
    { cancelAtEnd: true },
    { autoCents: null },
  ])
    expect(eligible({ ...s, ...patch }, b, now)).toBe(false);
});
it("no interfiere con pagos comunicados, anulados o procesados", () => {
  for (const state of ["PAID", "VOID", "REVIEW"] as const)
    expect(eligible(s, { ...b, state }, now)).toBe(false);
});
