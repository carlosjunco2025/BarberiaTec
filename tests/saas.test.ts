import { it, expect } from "vitest";
import { accessible, nextPeriod, status } from "../src/server/saas";
const now = new Date("2030-01-10T12:00:00Z");
const s = {
  suspended: false,
  cancelAtEnd: false,
  endsAt: new Date("2030-01-20T12:00:00Z"),
  trial: false,
  cents: 5000,
};
it("aplica bajas en la fecha exacta y suspensiones de inmediato", () => {
  expect(accessible({ ...s, cancelAtEnd: true }, now)).toBe(true);
  expect(accessible(s, s.endsAt)).toBe(false);
  expect(accessible({ ...s, suspended: true }, now)).toBe(false);
  expect(status({ ...s, cancelAtEnd: true }, s.endsAt)).toBe("Cancelada");
});
it("renueva un mes y convierte el tiempo ya pagado al cambiar precio", () => {
  expect(nextPeriod(s, 5000, now).toISOString()).toBe(
    "2030-02-20T12:00:00.000Z",
  );
  expect(nextPeriod(s, 10000, now).toISOString()).toBe(
    "2030-02-15T12:00:00.000Z",
  );
  expect(nextPeriod({ ...s, trial: true }, 10000, now).toISOString()).toBe(
    "2030-02-20T12:00:00.000Z",
  );
});
