import { prisma } from "@/lib/prisma";
import { dayInLima } from "./walk";
import { formatTime } from "./public-booking";
const days = [
  "Domingo",
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
];
type Shift = {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  breakStart: string | null;
  breakEnd: string | null;
};
type Interval = { start: string; end: string };
export function describeHours(schedules: Shift[], now = new Date()) {
  const calendar = days.map((day, index) => {
    const intervals: Interval[] = [];
    for (const s of schedules) {
      if (s.dayOfWeek !== index) continue;
      if (s.breakStart && s.breakEnd) {
        intervals.push(
          { start: s.startTime, end: s.breakStart },
          { start: s.breakEnd, end: s.endTime },
        );
      } else intervals.push({ start: s.startTime, end: s.endTime });
    }
    const merged: Interval[] = [];
    for (const part of intervals.sort((a, b) =>
      a.start.localeCompare(b.start),
    )) {
      if (part.start >= part.end) continue;
      const prior = merged.at(-1);
      if (!prior || part.start > prior.end) merged.push(part);
      else if (part.end > prior.end) prior.end = part.end;
    }
    return { day, merged };
  });
  const today = calendar[new Date(dayInLima(now)).getUTCDay()].merged;
  const time = formatTime(now.toISOString());
  const next = today.find((p) => p.end > time);
  const todayLabel = next
    ? next.start > time
      ? "Cerrado ahora · abre a las " + next.start
      : "Abierto hasta " + next.end
    : today.length
      ? "Cerrado por hoy"
      : schedules.length
        ? "Cerrado hoy"
        : "Horario no publicado";
  return {
    todayLabel,
    weekly: calendar.map(({ day, merged }) => ({
      day,
      hours:
        merged.map((p) => p.start + " – " + p.end).join(" · ") ||
        (schedules.length ? "Cerrado" : "Sin publicar"),
    })),
  };
}
export async function getPublicHours(barbershopId: string) {
  return describeHours(
    await prisma.workSchedule.findMany({
      where: { barber: { is: { barbershopId, active: true } } },
      select: {
        dayOfWeek: true,
        startTime: true,
        endTime: true,
        breakStart: true,
        breakEnd: true,
      },
    }),
  );
}
