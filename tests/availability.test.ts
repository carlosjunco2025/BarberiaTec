import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock prisma
const db = vi.hoisted(() => ({
    workSchedule: { findMany: vi.fn() },
    timeBlock: { findMany: vi.fn() },
    appointment: { findMany: vi.fn() },
}));
vi.mock("@/lib/prisma", () => ({ prisma: db }));

import { getAvailableSlots } from "@/server/availability";
import { formatTime } from "@/lib/public-booking";

describe("getAvailableSlots", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("excludes break time", async () => {
    db.workSchedule.findMany.mockResolvedValue([
      { startTime: "09:00", endTime: "12:00", breakStart: "10:00", breakEnd: "10:30", dayOfWeek: 1 },
    ]);
    db.timeBlock.findMany.mockResolvedValue([]);
    db.appointment.findMany.mockResolvedValue([]);

    const slots = await getAvailableSlots({
      barbershopId: "b1",
      barberId: "bar1",
      dateStr: "2099-01-06", // a future Monday
      serviceDurationMin: 30,
    });
    // 09:00-09:30 ok, 09:30-10:00 ok, 10:00 would overlap break => skipped, 10:30-11:00 ok etc.
    const starts = slots.map((s) => formatTime(s.start));
    expect(starts).toContain("10:30");
    expect(starts).not.toContain("10:00");
  });

  it("blocks by time block (vacation)", async () => {
    db.workSchedule.findMany.mockResolvedValue([
      { startTime: "09:00", endTime: "11:00", breakStart: null, breakEnd: null, dayOfWeek: 1 },
    ]);
    db.timeBlock.findMany.mockResolvedValue([
      { startAt: new Date("2099-01-06T09:30:00-05:00"), endAt: new Date("2099-01-06T10:00:00-05:00") },
    ]);
    db.appointment.findMany.mockResolvedValue([]);

    const slots = await getAvailableSlots({
      barbershopId: "b1",
      barberId: "bar1",
      dateStr: "2099-01-06",
      serviceDurationMin: 30,
    });
    const starts = slots.map((s) => formatTime(s.start));
    expect(starts).toContain("10:30");
    expect(starts).not.toContain("09:30");
  });

  it("does not fit long service before break", async () => {
    db.workSchedule.findMany.mockResolvedValue([
      { startTime: "09:00", endTime: "12:00", breakStart: "10:00", breakEnd: "10:30", dayOfWeek: 1 },
    ]);
    db.timeBlock.findMany.mockResolvedValue([]);
    db.appointment.findMany.mockResolvedValue([]);

    // service 60 min: from 09:30 would end 10:30, overlaps break (break 10:00-10:30) => should be excluded
    const slots = await getAvailableSlots({
      barbershopId: "b1",
      barberId: "bar1",
      dateStr: "2099-01-06",
      serviceDurationMin: 60,
    });
    const starts = slots.map((s) => formatTime(s.start));
    expect(starts).toContain("10:30");
    expect(starts).not.toContain("09:30"); // 09:30-10:30 overlaps break
  });

  it("prevents appointment clash", async () => {
    db.workSchedule.findMany.mockResolvedValue([
      { startTime: "09:00", endTime: "11:00", breakStart: null, breakEnd: null, dayOfWeek: 1 },
    ]);
    db.timeBlock.findMany.mockResolvedValue([]);
    db.appointment.findMany.mockResolvedValue([
      { startAt: new Date("2099-01-06T09:00:00-05:00"), endAt: new Date("2099-01-06T09:30:00-05:00") },
    ]);

    const slots = await getAvailableSlots({
      barbershopId: "b1",
      barberId: "bar1",
      dateStr: "2099-01-06",
      serviceDurationMin: 30,
    });
    const starts = slots.map((s) => formatTime(s.start));
    expect(starts).toContain("10:30");
    expect(starts).not.toContain("09:00");
  });

  it("limits appointments to the shift and excludes duplicate slots", async () => {
    const shift = { startTime: "09:00", endTime: "10:00", breakStart: null, breakEnd: null };
    db.workSchedule.findMany.mockResolvedValue([shift, shift]);
    db.timeBlock.findMany.mockResolvedValue([]);
    db.appointment.findMany.mockResolvedValue([]);
    const args = { barbershopId: "b1", barberId: "bar1", dateStr: "2099-01-06", serviceDurationMin: 45 };
    const slots = await getAvailableSlots(args);
    expect(slots[0].start).toBe("2099-01-06T14:00:00.000Z");
    expect(slots.map(s => formatTime(s.start))).toEqual(["09:00"]);
    expect(await getAvailableSlots({ ...args, dateStr: "2000-01-01" })).toEqual([]);
    db.workSchedule.findMany.mockResolvedValue([]);
    expect(await getAvailableSlots(args)).toEqual([]);
  });
});
