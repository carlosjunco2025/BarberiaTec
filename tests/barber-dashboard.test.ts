import { describe, it, expect } from "vitest";
import {
  operation,
  safeDay,
  weekOf,
  monthBounds,
  summary,
  type Entry,
} from "../src/lib/barber-stats";
describe("Panel individual", () => {
  const row: Entry = {
    day: "2026-12-24",
    status: "COMPLETED",
    customerId: "1",
    service: "Corte",
    sales: 3510,
    commission: 1404,
  };
  it("suma exclusivamente servicios cerrados con la comisión histórica", () => {
    const total = summary([
      row,
      { ...row, commission: 1200 },
      ...(["PENDING", "CONFIRMED", "CANCELLED", "NO_SHOW"] as const).map(
        (status) => ({ ...row, status }),
      ),
    ]);
    expect(total).toMatchObject({
      sales: 7020,
      commission: 2604,
      clients: 1,
      services: 2,
      ticket: 3510,
      attendance: 67,
      missed: 1,
      cancelled: 1,
    });
    expect(total.top).toEqual([["Corte", 2]]);
  });
  it("no inventa asistencia sin registros", () => {
    expect(summary([]).attendance).toBeNull();
  });
  it("agrupa de lunes a domingo aunque cambie el año", () => {
    const week = weekOf("2027-01-01");
    expect(week[0]).toBe("2026-12-28");
    expect(week[6]).toBe("2027-01-03");
  });
  it("respeta el corte mensual de Lima y los años bisiestos", () => {
    expect(monthBounds("2028-02").end.toISOString()).toBe(
      "2028-03-01T05:00:00.000Z",
    );
    expect(safeDay("2026-02-29", new Date("2026-12-25T01:00Z"))).toBe(
      "2026-12-24",
    );
  });
  const goals = {
    action: "goals",
    month: "2027-01",
    services: "10",
    salesCents: "500,55",
    commissionCents: "200.25",
  };
  it("conserva los céntimos", () =>
    expect(operation.parse(goals)).toMatchObject({
      salesCents: 50055,
      commissionCents: 20025,
    }));
  it("rechaza importes inválidos, meses inexistentes y cambios de identidad", () => {
    for (const patch of [
      { month: "2027-13" },
      { barberId: "otro" },
      { services: "-1" },
      { salesCents: "1.999" },
      { commissionCents: "NaN" },
    ])
      expect(operation.safeParse({ ...goals, ...patch }).success).toBe(false);
  });
  it("no admite operaciones de caja", () =>
    expect(
      operation.safeParse({ action: "confirm", id: "a", status: "COMPLETED" })
        .success,
    ).toBe(false));
});
