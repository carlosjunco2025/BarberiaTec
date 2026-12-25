import { describe, it, expect } from "vitest";
import { codeFromInput, buildDates, formatTime, normalizeSearch, uniqueTimes } from "@/lib/public-booking";
describe("Reservas públicas", () => {
  it("mantiene la fecha de Lima al cambiar el año en UTC", () => {
    const days = buildDates(Date.parse("2027-01-01T03:30:00Z"));
    expect(days).toHaveLength(14);
    expect(days[0].value).toBe("2026-12-31");
    expect(days[1].value).toBe("2027-01-01");
    expect(formatTime("2027-01-01T14:00:00Z")).toBe("09:00");
  });
  it("ordena horas y conserva el primer profesional por turno", () => {
    const a = { start: "2027-01-01T15:00:00Z", id: 1 },
      b = { start: "2027-01-01T14:00:00Z", id: 2 };
    expect(uniqueTimes([[a], [b, { ...a, id: 3 }]])).toEqual([b, a]);
    expect(uniqueTimes([])).toEqual([]);
  });
  it("encuentra servicios aunque se omitan las tildes", () => {
    expect(normalizeSearch(" Clásico ")).toBe("clasico");
  });
  it("acepta un código o su enlace privado del mismo local", () => {
    const origin = "https://example.test",
      code = "abc1234567890",
      url = origin + "/uno/mi-cita/" + code;
    expect(codeFromInput(" " + code, origin, "uno")).toBe(code);
    expect(codeFromInput(url + "?ref=1", origin, "uno")).toBe(code);
    expect(codeFromInput(url, origin, "dos")).toBeNull();
    expect(codeFromInput(url, "https://other.test", "uno")).toBeNull();
    expect(codeFromInput("../admin", origin, "uno")).toBeNull();
  });
});
