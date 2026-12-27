import { expect, it } from "vitest";
import { forecast } from "../src/lib/walk";
import { usage } from "../src/lib/operations";
const row = (number: number, state = "waiting", duration = 30) => ({
  id: String(number),
  number,
  state,
  duration,
  updatedAt: new Date(0),
});
it("asigna cada turno en orden a la primera silla disponible", () => {
  const result = forecast(
    [row(1, "called"), row(3), row(2, "waiting", 15), row(4)],
    2,
    10 * 60000,
  );
  expect([...result.waits]).toEqual([
    ["2", 0],
    ["3", 15],
    ["4", 20],
  ]);
  expect(result.next).toBe(45);
});
it("una silla ocupada sigue ocupada al pasar la duración prevista", () => {
  expect(forecast([row(1, "called")], 1, 40 * 60000).next).toBe(1);
});
it("el retiro y el cierre liberan capacidad", () => {
  expect(forecast([row(1, "left"), row(2, "done")], 1).next).toBe(0);
});
it("no adelanta el tiempo con relojes desfasados", () => {
  expect(forecast([row(1, "called")], 1, -60000).next).toBe(30);
});
it("registra el faltante sin inventar existencias", () => {
  expect(usage(3, 5)).toEqual({ delta: -3, balance: 0, missing: 2 });
  expect(usage(10, 5)).toEqual({ delta: -5, balance: 5, missing: 0 });
});
