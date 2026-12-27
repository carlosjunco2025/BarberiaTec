import { describe, it, expect } from "vitest";
import { buildTicket, type Line } from "../src/lib/ticket";
const lines: Line[] = [
  {
    id: "cut",
    name: "Corte",
    kind: "service",
    quantity: 1,
    unit: 4000,
    rate: 40,
  },
  {
    id: "wax",
    name: "Cera",
    kind: "product",
    quantity: 1,
    unit: 3000,
    rate: 10,
  },
];
describe("Ticket de agenda", () => {
  it("separa las comisiones y concilia dos medios de pago", () => {
    const ticket = buildTicket(lines, "EFECTIVO", "YAPE", 2000);
    expect(ticket.total).toBe(7000);
    expect(ticket.commission).toBe(1900);
    expect(ticket.payments.map((p) => p.amount)).toEqual([5000, 2000]);
  });
  it("redondea por concepto en céntimos y conserva la tarifa", () => {
    const line = { ...lines[1], unit: 105, rate: 10 };
    const t = buildTicket([line], "PLIN");
    line.rate = 15;
    expect(t.items[0].rate).toBe(10);
    expect(t.commission).toBe(11);
  });
  it("rechaza importes parciales inválidos", () => {
    for (const part of [0, -1, 7000, 7001, 12.5])
      expect(() => buildTicket(lines, "YAPE", "PLIN", part)).toThrow();
    expect(() => buildTicket(lines, "YAPE", "YAPE", 500)).toThrow();
    expect(() => buildTicket(lines, "YAPE", undefined, 20)).toThrow();
  });
  it("limita el importe de caja", () =>
    expect(() =>
      buildTicket(
        [{ ...lines[0], quantity: 999, unit: 9999999999 }],
        "TARJETA",
      ),
    ).toThrow());
});
