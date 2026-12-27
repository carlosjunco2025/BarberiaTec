import { expect, it } from "vitest";
import {
  depositAmount,
  cancellationState,
  visitCycle,
  contactHours,
  dayMs,
} from "../src/lib/retention";
import { buildTicket } from "../src/lib/ticket";
const policy = { audience: "risk", fixed: false, amount: 30 };
const start = new Date("2027-01-03T15:00:00Z");
it("protege altas y ausencias sin cobrar a los habituales", () => {
  expect(depositAmount(policy, 4000, 0, 0)).toBe(1200);
  expect(depositAmount(policy, 4000, 1, 0)).toBe(0);
  expect(depositAmount(policy, 4000, 3, 1)).toBe(1200);
  expect(depositAmount({ ...policy, audience: "off" }, 4000, 0, 1)).toBe(0);
});
it("limita el adelanto fijo al precio y redondea en céntimos", () => {
  expect(
    depositAmount({ ...policy, fixed: true, amount: 6000 }, 4000, 0, 0),
  ).toBe(4000);
  expect(depositAmount(policy, 1005, 0, 1)).toBe(302);
});
it("devuelve en el límite exacto y retiene después, salvo cancelación de la barbería", () => {
  const t = +start - 14400000;
  expect(cancellationState("paid", start, 4, new Date(t))).toBe("refunded");
  expect(cancellationState("paid", start, 4, new Date(t + 1))).toBe("retained");
  expect(cancellationState("paid", start, 4, new Date(t + 1), true)).toBe(
    "refunded",
  );
  expect(cancellationState("waiting", start, 4, start)).toBe("cancelled");
});
it("aplica el adelanto una vez sin descontarlo de la comisión", () => {
  const lines = [
    {
      id: "1",
      name: "Corte",
      kind: "service" as const,
      quantity: 1,
      unit: 4000,
      rate: 40,
    },
  ];
  const t = buildTicket(lines, "YAPE", "PLIN", 800, 1200);
  expect(t.payments.map((p) => p.amount)).toEqual([2000, 800]);
  expect(t.commission).toBe(1600);
  expect(buildTicket(lines, "YAPE", undefined, 0, 4000).payments).toEqual([]);
  expect(() => buildTicket(lines, "YAPE", undefined, 0, 4001)).toThrow();
});
it("adapta el retorno con historial y permite intervalos fijos", () => {
  const visits = [0, 16, 32, 52].map((n) => new Date(+start - n * dayMs));
  expect(visitCycle(visits, 21, true)).toBe(16);
  expect(visitCycle(visits, 21, false)).toBe(21);
  expect(visitCycle(visits.slice(0, 2), 21, true)).toBe(21);
});
it("respeta el horario de contacto de Lima", () => {
  expect(contactHours(new Date("2027-01-01T13:59Z"))).toBe(false);
  expect(contactHours(new Date("2027-01-01T14:00Z"))).toBe(true);
  expect(contactHours(new Date("2027-01-02T01:00Z"))).toBe(false);
});
