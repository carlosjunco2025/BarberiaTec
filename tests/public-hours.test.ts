import { limaBounds } from "../src/lib/public-booking";
import { it, expect, vi } from "vitest";
vi.mock("@/lib/prisma", () => ({ prisma: {} }));
import { describeHours } from "../src/lib/public-hours";
const shift = {
  dayOfWeek: 1,
  startTime: "09:00",
  endTime: "18:00",
  breakStart: "13:00",
  breakEnd: "14:00",
};
const lunch = new Date("2026-12-28T18:00:00Z");
it("excluye descansos y conserva el horario partido", () => {
  const r = describeHours([shift], lunch);
  expect(r.todayLabel).toBe("Cerrado ahora · abre a las 14:00");
  expect(r.weekly[1].hours).toBe("09:00 – 13:00 · 14:00 – 18:00");
  expect(describeHours([shift], new Date(+lunch + 3600000)).todayLabel).toBe(
    "Abierto hasta 18:00",
  );
});
it("si otro barbero cubre la pausa mantiene el local abierto", () => {
  const r = describeHours(
    [
      shift,
      {
        ...shift,
        startTime: "12:00",
        endTime: "15:00",
        breakStart: null,
        breakEnd: null,
      },
    ],
    lunch,
  );
  expect(r.todayLabel).toBe("Abierto hasta 18:00");
  expect(r.weekly[1].hours).toBe("09:00 – 18:00");
});
it("distingue día cerrado de horario sin publicar", () => {
  expect(describeHours([shift], new Date(+lunch + 86400000)).todayLabel).toBe(
    "Cerrado hoy",
  );
  expect(describeHours([], lunch).weekly[1].hours).toBe("Sin publicar");
});
it("el cierre de caja usa el mismo límite que la agenda", () => {
  const day = limaBounds("2026-12-31");
  expect(day.gte.toISOString()).toBe("2026-12-31T05:00:00.000Z");
  expect(day.lt).toEqual(limaBounds("2027-01-01").gte);
});
