import { it, expect, describe } from "vitest";
import {
  taskFor,
  hour,
  calendarText,
  prepareMessage,
} from "../src/lib/appointment-alerts";
const now = new Date("2026-12-24T17:00:00Z");
function appointment(h: number, status = "CONFIRMED") {
  return {
    id: "a",
    status,
    startAt: new Date(+now + h * hour),
    endAt: new Date(+now + (h + 1) * hour),
    createdAt: new Date(+now - 48 * hour),
    updatedAt: new Date(+now - 30 * hour),
    customer: { name: "Cliente", whatsapp: "999 999 999" },
    barber: { displayName: "Equipo" },
    service: { name: "Corte" },
  };
}
const task = (h: number, status = "CONFIRMED", mode = "both") =>
  taskFor(appointment(h, status), now, mode, "Prueba");
describe("Automatización", () => {
  it("solo genera una tarea dentro de cada ventana", () => {
    expect(task(25)).toBeNull();
    expect(task(24)?.kind).toBe("reminder");
    expect(task(2)?.kind).toBe("reminder");
    expect(task(0)).toBeNull();
    const a = appointment(24);
    expect(taskFor(a, now, "both", "Demo")?.key).not.toBe(
      taskFor(a, new Date(+now + 22 * hour), "both", "Demo")?.key,
    );
  });
  it("respeta la configuración de cada barbería", () => {
    expect(task(3, "CONFIRMED", "soon")).toBeNull();
    expect(task(1, "CONFIRMED", "off")).toBeNull();
    expect(task(4, "CONFIRMED", "day")?.whatsapp).toContain(
      "wa.me/51999999999",
    );
  });
  it("pide revisión sin escribir al cliente pendiente", () => {
    expect(task(1, "PENDING")?.kind).toBe("pending");
    expect(task(1, "PENDING")?.whatsapp).toBeUndefined();
    expect(task(-1)?.kind).toBe("review");
    expect(task(-25)).toBeNull();
  });
  it("excluye estados cerrados", () => {
    for (const s of ["COMPLETED", "CANCELLED", "NO_SHOW"])
      expect(task(1, s)).toBeNull();
  });
  it("omite números ficticios y codifica texto", () => {
    expect(prepareMessage("000000000", "x")).toBeUndefined();
    expect(prepareMessage("+51 999999999", "a & b")).toContain("a%20%26%20b");
  });
  it("crea alarmas futuras y diferencia el estado pendiente", () => {
    const calendar = (hours: number) => {
      const a = appointment(hours, "PENDING");
      return calendarText(
        {
          ...a,
          startAt: a.startAt.toISOString(),
          endAt: a.endAt.toISOString(),
        },
        "Corte\r\nOtro",
        "Demo",
        now,
      );
    };
    expect(calendar(30)).toContain("TRIGGER:-PT24H");
    expect(calendar(6)).toContain("TRIGGER:-PT2H");
    expect(calendar(6)).not.toContain("TRIGGER:-PT24H");
    expect(calendar(1)).not.toContain("VALARM");
    expect(calendar(30)).toContain("STATUS:TENTATIVE");
    expect(calendar(30)).not.toContain("\r\nOtro");
  });
});
