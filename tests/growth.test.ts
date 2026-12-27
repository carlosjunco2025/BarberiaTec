import { expect, it } from "vitest";
import { funnel, percent, fits } from "../src/lib/growth";
const now = new Date("2030-03-01T12:00:00Z");
const trial = {
  trial: true,
  suspended: false,
  cancelAtEnd: false,
  orders: [],
  endsAt: new Date(+now + 86400000),
};
const paid = { ...trial, trial: false, orders: [{ paidAt: now }] };
it("distingue prueba vencida de cliente perdido", () => {
  expect(funnel({ ...trial, endsAt: now }, now)).toMatchObject({
    abandoned: true,
    lost: false,
  });
  expect(funnel({ ...paid, endsAt: now }, now)).toMatchObject({
    abandoned: false,
    lost: true,
    retained: false,
  });
});
it("cuenta cuentas activas y respeta suspensiones", () => {
  expect(funnel(paid, now)).toMatchObject({
    converted: true,
    retained: true,
    atRisk: true,
  });
  expect(funnel({ ...paid, suspended: true }, now)).toMatchObject({
    retained: false,
    lost: false,
  });
});
it("distingue ausencia de base de cero conversiones", () => {
  expect(percent(0, 0)).toBe("—");
  expect(percent(0, 2)).toBe("0 %");
  expect(percent(1, 3)).toBe("33.3 %");
});
it("exige turnos aptos para completar el servicio", () => {
  expect(fits("09:00", "09:30", 30)).toBe(true);
  expect(fits("09:00", "09:29", 30)).toBe(false);
  expect(fits("12:00", "09:30", 30)).toBe(false);
});
