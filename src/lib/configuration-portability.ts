import { z } from "zod";
import { portableSchema } from "./site-portability";

const name = z.string().trim().min(1).max(100);
const cents = z.number().int().min(0).max(9_999_999_999);
const image = z.url({ protocol: /^https$/ }).max(2048).nullable();
const time = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/);
const schedule = z.object({
  barberName: name,
  dayOfWeek: z.number().int().min(0).max(6),
  startTime: time,
  endTime: time,
  breakStart: time.nullable(),
  breakEnd: time.nullable(),
}).refine((s) =>
  s.startTime < s.endTime &&
  ((!s.breakStart && !s.breakEnd) ||
    (!!s.breakStart && !!s.breakEnd && s.breakStart >= s.startTime &&
      s.breakEnd <= s.endTime && s.breakStart < s.breakEnd)),
  "Revisa las horas y descansos.");

export const catalogTransferSchema = z.object({
  services: z.array(z.object({
    name, description: z.string().max(1000).nullable(),
    category: z.enum(["CORTE", "PEINADO", "BARBA", "COMBO", "COLOR", "NINOS"]),
    durationMin: z.number().int().min(5).max(1440),
    priceCents: cents, visible: z.boolean(), imageUrl: image,
  })).max(500),
  products: z.array(z.object({
    name, priceCents: cents, lowStockAlert: z.number().int().min(0).max(1_000_000),
    visible: z.boolean(), imageUrl: image,
  })).max(500),
  schedules: z.array(schedule).max(2000),
});
export const initialCatalogSchema = catalogTransferSchema.pick({ services: true, products: true });
export const configurationSchema = z.object({
  format: z.literal("trimly-configuration"),
  version: z.literal(1),
  catalog: catalogTransferSchema,
  design: portableSchema,
  notes: z.array(z.string().max(300)).max(1100).default([]),
});
export type CatalogTransfer = z.infer<typeof catalogTransferSchema>;
export type Configuration = z.infer<typeof configurationSchema>;
export const foldName = (value: string) => value.trim().normalize("NFC").toLocaleLowerCase("es-PE");

export function sameCatalogNames(current: { name: string }[], incoming: { name: string }[]) {
  const names = new Set(current.map((item) => foldName(item.name)));
  const other = new Set(incoming.map((item) => foldName(item.name)));
  return names.size === current.length && other.size === incoming.length &&
    names.size === other.size && [...names].every((name) => other.has(name));
}

export function duplicateScheduledNames(barbers: { displayName: string; schedules: unknown[] }[]) {
  const counts = new Map<string, number>();
  for (const barber of barbers) {
    const key = foldName(barber.displayName);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...new Set(barbers
    .filter((barber) => barber.schedules.length && (counts.get(foldName(barber.displayName)) ?? 0) > 1)
    .map((barber) => barber.displayName))];
}

export function matchSchedules(
  schedules: CatalogTransfer["schedules"],
  barbers: { id: string; displayName: string }[],
) {
  const rows: { barberId: string; dayOfWeek: number; startTime: string; endTime: string;
    breakStart: string | null; breakEnd: string | null }[] = [];
  const errors: string[] = [];
  for (const { barberName, ...shift } of schedules) {
    const matches = barbers.filter((b) => foldName(b.displayName) === foldName(barberName));
    if (matches.length !== 1) {
      errors.push("Barbero sin coincidencia única · " + barberName);
      continue;
    }
    const barberId = matches[0].id;
    if (rows.some((r) => r.barberId === barberId && r.dayOfWeek === shift.dayOfWeek &&
      r.startTime < shift.endTime && r.endTime > shift.startTime)) {
      errors.push("Horarios superpuestos · " + barberName);
      continue;
    }
    rows.push({ barberId, ...shift });
  }
  return { rows, errors: [...new Set(errors)] };
}

export function catalogNameConflicts(catalog: CatalogTransfer) {
  const errors: string[] = [];
  for (const [kind, items] of [["Servicio", catalog.services], ["Producto", catalog.products]] as const) {
    const seen = new Set<string>();
    for (const item of items) {
      const key = foldName(item.name);
      if (seen.has(key)) errors.push(kind + " repetido · " + item.name);
      seen.add(key);
    }
  }
  return errors;
}
