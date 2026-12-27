import { limaDay } from "./notices";
import { z } from "zod";
export const monthPattern = /^20\d{2}-(0[1-9]|1[0-2])$/;
export function safeDay(value: unknown, now: Date) {
  if (typeof value === "string" && /^20\d\d-\d\d-\d\d$/.test(value)) {
    const d = new Date(value + "T12:00:00Z");
    if (Number.isFinite(+d) && limaDay(d) === value) return value;
  }
  return limaDay(now);
}
export function shift(day: string, delta: number) {
  return new Date(Date.parse(day + "T12:00:00Z") + delta * 86400000)
    .toISOString()
    .slice(0, 10);
}
export function monthBounds(month: string) {
  const start = new Date(month + "-01T00:00:00-05:00");
  const end = new Date(start);
  end.setUTCMonth(start.getUTCMonth() + 1);
  const prev = new Date(start);
  prev.setUTCMonth(start.getUTCMonth() - 1);
  return { start, end, prev };
}
export function weekOf(day: string) {
  const first = shift(day, -((new Date(day + "T12:00Z").getUTCDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => shift(first, i));
}
export const soles = (cents: number) => "S/ " + (cents / 100).toFixed(2);
export const clock = (d: Date) =>
  d.toLocaleTimeString("es-PE", {
    timeZone: "America/Lima",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
export const statuses = {
  PENDING: "Pendiente",
  CONFIRMED: "Confirmada",
  COMPLETED: "Completada",
  NO_SHOW: "No asistió",
  CANCELLED: "Cancelada",
};
export type Entry = {
  status: keyof typeof statuses;
  day: string;
  sales: number;
  commission: number;
  service: string;
  customerId: string;
};
export function summary(entries: Entry[]) {
  const completed = entries.filter((a) => a.status === "COMPLETED");
  const sales = completed.reduce((n, a) => n + a.sales, 0);
  const commission = completed.reduce((n, a) => n + a.commission, 0);
  const missed = entries.filter((a) => a.status === "NO_SHOW").length;
  const cancelled = entries.filter((a) => a.status === "CANCELLED").length;
  const counts = new Map<string, number>();
  const daily = new Map<string, number>();
  for (const a of completed) {
    counts.set(a.service, (counts.get(a.service) ?? 0) + 1);
    daily.set(a.day, (daily.get(a.day) ?? 0) + a.sales);
  }
  return {
    sales,
    commission,
    services: completed.length,
    missed,
    cancelled,
    clients: new Set(completed.map((a) => a.customerId)).size,
    ticket: completed.length ? Math.round(sales / completed.length) : 0,
    attendance:
      completed.length + missed
        ? Math.round((100 * completed.length) / (completed.length + missed))
        : null,
    top: [...counts].sort((a, b) => b[1] - a[1]),
    daily,
  };
}
const cash = z
  .string()
  .trim()
  .regex(/^\d{1,7}([.,]\d{1,2})?$/)
  .transform((v) => Math.round(Number(v.replace(",", ".")) * 100));
export const operation = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("visit"),
    id: z.string().min(1).max(100),
    step: z.enum(["arrive", "start", "finish"]),
  }),
  z.strictObject({
    action: z.literal("move"),
    id: z.string().min(1).max(100),
    startAt: z.iso.datetime(),
    previous: z.iso.datetime(),
  }),
  z.strictObject({
    action: z.literal("confirm"),
    id: z.string().min(1).max(100),
  }),
  z.strictObject({
    action: z.literal("goals"),
    month: z.string().regex(monthPattern),
    services: z
      .string()
      .regex(/^\d{1,4}$/)
      .transform(Number),
    salesCents: cash,
    commissionCents: cash,
  }),
]);
