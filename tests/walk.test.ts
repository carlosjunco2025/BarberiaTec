import { it, expect } from "vitest";
import { transition, dayInLima } from "../src/lib/walk";
it("cambia el día en la medianoche de Lima", () => {
  expect(dayInLima(new Date("2030-01-01T04:59:59Z"))).toBe("2029-12-31");
  expect(dayInLima(new Date("2030-01-01T05:00:00Z"))).toBe("2030-01-01");
});
it("requiere llamado y admite retiro", () => {
  expect(transition("waiting", "finish")).toBeNull();
  expect(transition("waiting", "call")).toBe("called");
  expect(transition("called", "finish")).toBe("done");
  for (const s of ["waiting", "called"])
    expect(transition(s, "leave")).toBe("left");
});
it("no reabre turnos finalizados", () => {
  for (const s of ["left", "done"])
    for (const a of ["call", "finish", "leave"])
      expect(transition(s, a)).toBeNull();
});
