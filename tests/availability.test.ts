import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock prisma
vi.mock("@/lib/prisma", () => ({
  prisma: {
    workSchedule: { findMany: vi.fn() },
    timeBlock: { findMany: vi.fn() },
    appointment: { findMany: vi.fn() },
  },
}));

import { getAvailableSlots } from "@/server/availability";
import { prisma } from "@/lib/prisma";

describe("getAvailableSlots", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("excludes break time", async () => {
    (prisma.workSchedule.findMany as any).mockResolvedValue([
      { startTime: "09:00", endTime: "12:00", breakStart: "10:00", breakEnd: "10:30", dayOfWeek: 1 },
    ]);
    (prisma.timeBlock.findMany as any).mockResolvedValue([]);
    (prisma.appointment.findMany as any).mockResolvedValue([]);

    const slots = await getAvailableSlots({
      barbershopId: "b1",
      barberId: "bar1",
      dateStr: "2099-01-06", // a future Monday
      serviceDurationMin: 30,
    });
    // 09:00-09:30 ok, 09:30-10:00 ok, 10:00 would overlap break => skipped, 10:30-11:00 ok etc.
    const starts = slots.map((s) => new Date(s.start).toISOString().slice(11, 16));
    expect(starts).not.toContain("10:00");
  });

  it("blocks by time block (vacation)", async () => {
    (prisma.workSchedule.findMany as any).mockResolvedValue([
      { startTime: "09:00", endTime: "11:00", breakStart: null, breakEnd: null, dayOfWeek: 1 },
    ]);
    (prisma.timeBlock.findMany as any).mockResolvedValue([
      { startAt: new Date("2099-01-06T09:30:00"), endAt: new Date("2099-01-06T10:00:00") },
    ]);
    (prisma.appointment.findMany as any).mockResolvedValue([]);

    const slots = await getAvailableSlots({
      barbershopId: "b1",
      barberId: "bar1",
      dateStr: "2099-01-06",
      serviceDurationMin: 30,
    });
    const starts = slots.map((s) => new Date(s.start).toISOString().slice(11, 16));
    expect(starts).not.toContain("09:30");
  });

  it("does not fit long service before break", async () => {
    (prisma.workSchedule.findMany as any).mockResolvedValue([
      { startTime: "09:00", endTime: "12:00", breakStart: "10:00", breakEnd: "10:30", dayOfWeek: 1 },
    ]);
    (prisma.timeBlock.findMany as any).mockResolvedValue([]);
    (prisma.appointment.findMany as any).mockResolvedValue([]);

    // service 60 min: from 09:30 would end 10:30, overlaps break (break 10:00-10:30) => should be excluded
    const slots = await getAvailableSlots({
      barbershopId: "b1",
      barberId: "bar1",
      dateStr: "2099-01-06",
      serviceDurationMin: 60,
    });
    const starts = slots.map((s) => new Date(s.start).toISOString().slice(11, 16));
    expect(starts).not.toContain("09:30"); // 09:30-10:30 overlaps break
  });

  it("prevents appointment clash", async () => {
    (prisma.workSchedule.findMany as any).mockResolvedValue([
      { startTime: "09:00", endTime: "11:00", breakStart: null, breakEnd: null, dayOfWeek: 1 },
    ]);
    (prisma.timeBlock.findMany as any).mockResolvedValue([]);
    (prisma.appointment.findMany as any).mockResolvedValue([
      { startAt: new Date("2099-01-06T09:00:00"), endAt: new Date("2099-01-06T09:30:00") },
    ]);

    const slots = await getAvailableSlots({
      barbershopId: "b1",
      barberId: "bar1",
      dateStr: "2099-01-06",
      serviceDurationMin: 30,
    });
    const starts = slots.map((s) => new Date(s.start).toISOString().slice(11, 16));
    expect(starts).not.toContain("09:00");
  });
});
