import { describe, it, expect } from "vitest";
import { sample, signals, link } from "../src/lib/pilot";
import { valuePdf } from "../src/lib/value-pdf";
describe("piloto comercial", () => {
  it("valida los servicios y las plantillas", () => {
    const config = {
      staff: 2,
      theme: "urban",
      logo: "",
      color: "#11aa88",
      services: [{ name: "Corte", price: 29.9, durationMin: 30 }],
    };
    expect(sample.safeParse(config).success).toBe(true);
    for (const change of [
      { staff: 0 },
      { services: [] },
      { theme: "otro" },
      { color: "red" },
    ])
      expect(sample.safeParse({ ...config, ...change }).success).toBe(false);
  });
  it("avisa de agenda vacía, inactividad y vencimiento", () => {
    expect(
      signals({ team: 0, total: 0, done: 0, days: 3, idle: 6, hours: false }),
    ).toHaveLength(4);
    expect(
      signals({ team: 1, total: 4, done: 3, days: 5, idle: 1, hours: true }),
    ).toEqual(["Lista para renovar"]);
    expect(link("912345678", "a & b")).toBe(
      "https://wa.me/51912345678?text=a%20%26%20b",
    );
  });
  it("genera un PDF con referencias válidas", () => {
    const pdf = valuePdf({
      name: "Corte & Barba (Lima)",
      period: "Prueba",
      metrics: [],
      top: [],
      fee: "Plan",
      ratio: "Una vez",
    });
    expect(pdf.startsWith("%PDF-1.4")).toBe(true);
    expect(
      pdf.slice(Number(pdf.split("startxref\n")[1].split("\n")[0])),
    ).toMatch(/^xref/);
  });
});
