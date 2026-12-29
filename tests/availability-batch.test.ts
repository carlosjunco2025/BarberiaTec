import { expect, it, vi } from "vitest";
const db = vi.hoisted(() => ({ workSchedule: { findMany: vi.fn() },
  timeBlock: { findMany: vi.fn() }, appointment: { findMany: vi.fn() } }));
vi.mock("@/lib/prisma", () => ({ prisma: db }));
import { getAvailableSlotsForBarbers } from "../src/server/availability";

it("agrupa horarios por barbero en tres consultas", async () => {
  db.workSchedule.findMany.mockResolvedValue(["a", "b"].map((barberId) => ({
    barberId, startTime: "09:00", endTime: "10:00", breakStart: null, breakEnd: null,
  })));
  db.timeBlock.findMany.mockResolvedValue([{ barberId: "a", startAt: new Date("2099-01-06T09:00:00-05:00"),
    endAt: new Date("2099-01-06T09:30:00-05:00") }]);
  db.appointment.findMany.mockResolvedValue([]);
  const slots = await getAvailableSlotsForBarbers({ barbershopId: "shop", barberIds: ["a", "b", "a"],
    dateStr: "2099-01-06", serviceDurationMin: 30 });
  expect(slots.get("a")).toHaveLength(1);
  expect(slots.get("b")).toHaveLength(2);
  expect(db.workSchedule.findMany).toHaveBeenCalledTimes(1);
  expect(db.timeBlock.findMany).toHaveBeenCalledTimes(1);
  expect(db.appointment.findMany).toHaveBeenCalledTimes(1);
});
