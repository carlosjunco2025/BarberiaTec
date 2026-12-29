import { limaBounds } from "@/lib/public-booking";
import { prisma } from "@/lib/prisma";
import { isBefore } from "date-fns";

export type Slot = { start: string; end: string };

function timeToMinutes(t: string) {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}
function minutesToTime(min: number) {
  const h = Math.floor(min / 60)
    .toString()
    .padStart(2, "0");
  const m = (min % 60).toString().padStart(2, "0");
  return `${h}:${m}`;
}

export async function getAvailableSlots(
  params: {
    barbershopId: string;
    barberId: string;
    dateStr: string; // YYYY-MM-DD
    serviceDurationMin: number;
  },
  db: Pick<
    typeof prisma,
    "workSchedule" | "appointment" | "timeBlock"
  > = prisma,
) {
  const { barbershopId, barberId, dateStr, serviceDurationMin } = params;
  const date = new Date(dateStr + "T00:00:00Z");
  const dayOfWeek = date.getUTCDay(); // 0 Sun
  const now = new Date();

  const schedules = await db.workSchedule.findMany({
    where: { barberId, dayOfWeek, barber: { barbershopId, active: true } },
    orderBy: { startTime: "asc" },
  });
  if (schedules.length === 0) return [];

  // fetch blocks and appointments for the day
  const { gte: dayStart, lt: dayEnd } = limaBounds(dateStr);
  const blocks = await db.timeBlock.findMany({
    select: { startAt: true, endAt: true },
    where: { barberId, startAt: { lt: dayEnd }, endAt: { gt: dayStart } },
  });
  const appts = await db.appointment.findMany({
    select: { startAt: true, endAt: true },
    where: {
      barberId,
      barbershopId,
      status: { notIn: ["CANCELLED"] },
      NOT: { deposit: { is: { state: "waiting", expiresAt: { lte: now } } } },
      startAt: { lt: dayEnd },
      endAt: { gt: dayStart },
    },
  });

  return calculateSlots({
    dateStr,
    serviceDurationMin,
    now,
    schedules,
    blocks,
    appts,
  });
}

type BusyPeriod = { startAt: Date; endAt: Date };

export async function getAvailableSlotsForBarbers(params: {
  barbershopId: string; barberIds: string[]; dateStr: string; serviceDurationMin: number;
}) {
  const { barbershopId, dateStr, serviceDurationMin } = params;
  const barberIds = [...new Set(params.barberIds)];
  const result = new Map<string, Slot[]>();
  if (!barberIds.length) return result;
  const dayOfWeek = new Date(dateStr + "T00:00:00Z").getUTCDay();
  const now = new Date();
  const { gte, lt } = limaBounds(dateStr);
  const [schedules, blocks, appts] = await Promise.all([
    prisma.workSchedule.findMany({
      where: { barberId: { in: barberIds }, dayOfWeek, barber: { barbershopId, active: true } },
      select: { barberId: true, startTime: true, endTime: true, breakStart: true, breakEnd: true },
      orderBy: { startTime: "asc" },
    }),
    prisma.timeBlock.findMany({
      where: { barberId: { in: barberIds }, barber: { barbershopId }, startAt: { lt }, endAt: { gt: gte } },
      select: { barberId: true, startAt: true, endAt: true },
    }),
    prisma.appointment.findMany({
      where: { barbershopId, barberId: { in: barberIds }, status: { notIn: ["CANCELLED"] },
        NOT: { deposit: { is: { state: "waiting", expiresAt: { lte: now } } } },
        startAt: { lt }, endAt: { gt: gte } },
      select: { barberId: true, startAt: true, endAt: true },
    }),
  ]);
  const group = <T extends { barberId: string }>(rows: T[]) => {
    const grouped = new Map<string, T[]>();
    for (const row of rows) {
      const list = grouped.get(row.barberId) ?? [];
      list.push(row);
      grouped.set(row.barberId, list);
    }
    return grouped;
  };
  const scheduleMap = group(schedules), blockMap = group(blocks), appointmentMap = group(appts);
  for (const id of barberIds) result.set(id, calculateSlots({
    dateStr, serviceDurationMin, now, schedules: scheduleMap.get(id) ?? [],
    blocks: blockMap.get(id) ?? [], appts: appointmentMap.get(id) ?? [],
  }));
  return result;
}

export function calculateSlots({
  dateStr,
  serviceDurationMin,
  now,
  schedules,
  blocks,
  appts,
}: {
  dateStr: string;
  serviceDurationMin: number;
  now: Date;
  schedules: {
    startTime: string;
    endTime: string;
    breakStart: string | null;
    breakEnd: string | null;
  }[];
  blocks: BusyPeriod[];
  appts: BusyPeriod[];
}) {
  const slots: Slot[] = [];
  for (const sch of schedules) {
    let cursor = timeToMinutes(sch.startTime);
    const endWork = timeToMinutes(sch.endTime);
    const breakStart = sch.breakStart ? timeToMinutes(sch.breakStart) : null;
    const breakEnd = sch.breakEnd ? timeToMinutes(sch.breakEnd) : null;

    while (cursor + serviceDurationMin <= endWork) {
      const slotStartMin = cursor;
      const slotEndMin = cursor + serviceDurationMin;

      // skip if overlaps break
      if (breakStart !== null && breakEnd !== null) {
        if (slotStartMin < breakEnd && slotEndMin > breakStart) {
          cursor += 30;
          continue;
        }
      }

      const slotStart = new Date(
        dateStr + "T" + minutesToTime(slotStartMin) + ":00-05:00",
      );
      const slotEnd = new Date(
        dateStr + "T" + minutesToTime(slotEndMin) + ":00-05:00",
      );

      // no past slots today
      if (isBefore(slotStart, now)) {
        cursor += 30;
        continue;
      }

      // check overlap with blocks
      const blocked = blocks.some(
        (b) => slotStart < b.endAt && slotEnd > b.startAt,
      );
      if (blocked) {
        cursor += 30;
        continue;
      }
      // check overlap with appointments
      const taken = appts.some(
        (a) => slotStart < a.endAt && slotEnd > a.startAt,
      );
      if (taken) {
        cursor += 30;
        continue;
      }

      slots.push({
        start: slotStart.toISOString(),
        end: slotEnd.toISOString(),
      });
      cursor += 30;
    }
  }
  return Array.from(new Map(slots.map((slot) => [slot.start, slot])).values());
}
