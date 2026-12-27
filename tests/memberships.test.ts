import { describe, it, expect } from "vitest";
import { anniversary, eligible, balance } from "../src/lib/memberships";
import { buildTicket } from "../src/lib/ticket";
const startsAt = new Date("2028-02-01T02:15:00Z");
const pass = {
  id: "member",
  startsAt,
  endsAt: anniversary(startsAt, 3),
  plan: { name: "Clásico", services: ["cut"], allowance: 2 },
  uses: [{ cycle: 0 }, { cycle: 0 }],
};
describe("Membresías de clientes", () => {
  it("respeta el día original de Lima y febrero bisiesto", () => {
    expect(anniversary(startsAt, 1).toISOString()).toBe(
      "2028-03-01T02:15:00.000Z",
    );
    expect(anniversary(startsAt, 2).toISOString()).toBe(
      "2028-04-01T02:15:00.000Z",
    );
  });
  it("renueva usos solo dentro de los meses pagados", () => {
    const next = anniversary(startsAt, 1);
    expect(eligible(pass, "cut", new Date(+next - 1))).toBeNull();
    expect(eligible(pass, "cut", next)?.used).toBe(0);
    expect(eligible(pass, "cut", pass.endsAt)).toBeNull();
    expect(eligible(pass, "other", next)).toBeNull();
    expect(balance(pass, new Date(+startsAt - 1)).available).toBe(false);
  });
  it("acepta usos ilimitados sin reiniciar el historial", () => {
    const b = eligible(
      { ...pass, plan: { ...pass.plan, allowance: 0 } },
      "cut",
      startsAt,
    );
    expect(b?.available).toBe(true);
    expect(b?.used).toBe(2);
  });
  it("excluye los productos del canje y mantiene la comisión", () => {
    const lines = [
      {
        id: "1",
        name: "Corte",
        kind: "service" as const,
        quantity: 1,
        unit: 4000,
        rate: 40,
      },
      {
        id: "2",
        name: "Cera",
        kind: "product" as const,
        quantity: 1,
        unit: 3000,
        rate: 10,
      },
    ];
    const t = buildTicket(lines, "YAPE", undefined, 0, 1200, 2800);
    expect(t.due).toBe(3000);
    expect(t.commission).toBe(1900);
    expect(() =>
      buildTicket(lines, "YAPE", undefined, 0, 1200, 4000),
    ).toThrow();
    expect(
      buildTicket(lines.slice(0, 1), "YAPE", undefined, 0, 0, 4000).payments,
    ).toEqual([]);
  });
});
