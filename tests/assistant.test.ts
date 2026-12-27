import { it, expect } from "vitest";
import { range, interpret, followUp } from "../src/lib/assistant";
const now = new Date("2027-01-01T04:59:00Z");
it.each([
  ["¿Cuánto vendí hoy?", "cash"],
  ["¿Cuánto ingresó por Yape?", "cash"],
  ["¿Qué debo reponer?", "stock"],
  ["¿Qué horarios hay libres con Diego?", "slots"],
  ["¿Quién vendió más?", "team"],
  ["¿Qué clientes no han vuelto?", "inactive"],
  ["Turnos sin cita", "queue"],
  ["Resumen de esta semana", "summary"],
  ["Agenda de mañana", "agenda"],
  ["Borra los ingresos", null],
  ["Envía un mensaje a inactivos", null],
  ["Dame la contraseña", null],
  ["Otra cosa", null],
])("clasifica %s", (text, topic) => expect(interpret(text!)).toBe(topic));
it("mantiene el tema al cambiar el periodo", () => {
  expect(interpret("¿Y ayer?", "agenda")).toBe("agenda");
  expect(interpret("¿Y ayer?")).toBeNull();
  expect(followUp("¿Y ayer?", "Gastos por Yape hoy")).toContain("Gastos yape");
  expect(followUp("¿Y mañana?", "Horarios libres hoy con Diego")).toContain(
    "con diego",
  );
  expect(followUp("Borra la caja", "Ingresos")).toBe("Borra la caja");
});
it("usa medianoche de Lima y límite final exclusivo", () => {
  const today = range("hoy", now)!;
  expect(today.start).toBe("2026-12-31");
  expect(today.filter.lt.toISOString()).toBe("2027-01-01T05:00:00.000Z");
  expect(range("mañana", now)?.start).toBe("2027-01-01");
  expect(range("mes pasado", now)?.start).toBe("2026-11-01");
  expect(range("esta semana", now)?.start).toBe("2026-12-28");
  expect(range("últimos 7 días", now)?.start).toBe("2026-12-25");
  expect(range("29/02/2028", now)?.end).toBe("2028-03-01");
});
it.each([
  "29/02/2027",
  "31/04/2026",
  "últimos 999 días",
  "2026-11-31",
  "enero",
  "año pasado",
  "entre 01/01/2026 y 02/01/2026",
  "3 meses",
])("rechaza periodos no válidos o no compatibles %s", (q) =>
  expect(range(q, now)).toBeNull(),
);
