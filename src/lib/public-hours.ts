import { prisma } from "@/lib/prisma";

const days = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const weekdayIndexes: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

function peruTimeParts(now: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "America/Lima",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  return {
    hour: Number(parts.find((part) => part.type === "hour")?.value ?? 0),
    minute: Number(parts.find((part) => part.type === "minute")?.value ?? 0),
  };
}

export async function getPublicHours(barbershopId: string) {
  const schedules = await prisma.workSchedule.findMany({
    where: { barber: { is: { barbershopId, active: true } } },
    select: { dayOfWeek: true, startTime: true, endTime: true },
    orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
  });
  const byDay = new Map<number, { open: string; close: string }>();

  for (const schedule of schedules) {
    const existing = byDay.get(schedule.dayOfWeek);
    if (!existing) byDay.set(schedule.dayOfWeek, { open: schedule.startTime, close: schedule.endTime });
    else {
      existing.open = schedule.startTime < existing.open ? schedule.startTime : existing.open;
      existing.close = schedule.endTime > existing.close ? schedule.endTime : existing.close;
    }
  }

  const shortDay = new Intl.DateTimeFormat("en-US", { timeZone: "America/Lima", weekday: "short" }).format(new Date());
  const todayIndex = weekdayIndexes[shortDay];
  const { hour, minute } = peruTimeParts(new Date());
  const nowMinutes = hour * 60 + minute;
  const todaySchedules = schedules.filter((schedule) => schedule.dayOfWeek === todayIndex);
  const activeSchedules = todaySchedules.filter((schedule) => {
    const start = Number(schedule.startTime.slice(0, 2)) * 60 + Number(schedule.startTime.slice(3, 5));
    const end = Number(schedule.endTime.slice(0, 2)) * 60 + Number(schedule.endTime.slice(3, 5));
    return nowMinutes >= start && nowMinutes < end;
  });
  const nextSchedule = todaySchedules
    .filter((schedule) => (Number(schedule.startTime.slice(0, 2)) * 60 + Number(schedule.startTime.slice(3, 5))) > nowMinutes)
    .sort((a, b) => a.startTime.localeCompare(b.startTime))[0];

  let todayLabel = "Horario no publicado";
  if (activeSchedules.length) {
    const close = activeSchedules.map((schedule) => schedule.endTime).sort().at(-1);
    todayLabel = `Abierto hasta ${close}`;
  } else if (nextSchedule) todayLabel = `Cerrado ahora · abre a las ${nextSchedule.startTime}`;
  else if (todaySchedules.length) todayLabel = "Cerrado por hoy";

  return {
    todayLabel,
    weekly: days.map((day, index) => {
      const hours = byDay.get(index);
      return { day, hours: hours ? `${hours.open} – ${hours.close}` : "Cerrado" };
    }),
  };
}
