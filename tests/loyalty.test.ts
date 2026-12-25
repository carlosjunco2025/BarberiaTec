import { it, expect, describe } from "vitest";
import { eligible, rank, state, quote, inactive } from "../src/lib/loyalty";
const p = {
  id: "p",
  name: "Corte",
  code: "CLUB",
  active: true,
  starts: "2026-12-01",
  ends: "2026-12-31",
  percent: 10,
  points: 50,
  limit: 2,
  minimum: 3000,
  uses: 1,
};
const day = "2026-12-25";
describe("Fidelización", () => {
  it("suma puntos por soles completos del importe neto", () =>
    expect(quote(3500, 2, p)).toEqual({
      discount: 350,
      net: 3150,
      earned: 62,
      spent: 50,
    }));
  it("redondea descuentos al céntimo y permite pausar la acumulación", () =>
    expect(quote(3005, 0, p)).toEqual({
      discount: 301,
      net: 2704,
      earned: 0,
      spent: 50,
    }));
  it("no descuenta si no hay un beneficio", () =>
    expect(quote(3599, 1)).toEqual({
      discount: 0,
      net: 3599,
      earned: 35,
      spent: 0,
    }));
  it("exige saldo, compra mínima y primer uso", () => {
    expect(eligible(p, day, 3000, 50, false)).toBe(true);
    expect(eligible(p, day, 2999, 50, false)).toBe(false);
    expect(eligible(p, day, 3000, 49, false)).toBe(false);
    expect(eligible(p, day, 3000, 50, true)).toBe(false);
  });
  it("incluye los días de inicio y fin", () => {
    expect(state(p, p.starts)).toBe("Activa");
    expect(state(p, p.ends)).toBe("Activa");
    expect(state(p, "2027-01-01")).toBe("Vencida");
    expect(state(p, "2026-11-30")).toBe("Programada");
  });
  it("aplica cupos y pausas", () => {
    expect(state({ ...p, uses: 2 }, day)).toBe("Agotada");
    expect(state({ ...p, active: false }, day)).toBe("Pausada");
    expect(state({ ...p, limit: 0 }, day)).toBe("Activa");
  });
  it("sube de nivel al alcanzar 5 y 10 visitas", () =>
    expect([0, 4, 5, 9, 10].map(rank)).toEqual([
      "BRONCE",
      "BRONCE",
      "PLATA",
      "PLATA",
      "ORO",
    ]));
  it("excluye a clientes con citas futuras y sin visitas previas", () => {
    const now = new Date("2026-12-31"),
      last = new Date("2026-12-01");
    expect(inactive(last, now, 30, false)).toBe(true);
    expect(inactive(last, now, 30, true)).toBe(false);
    expect(inactive(last, now, 60, false)).toBe(false);
    expect(inactive(undefined, now, 30, false)).toBe(false);
  });
});
