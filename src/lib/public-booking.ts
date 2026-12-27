export const zone = "America/Lima";
export const localDateKey = (d: Date) =>
  new Intl.DateTimeFormat("sv-SE", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
export const normalizeSearch = (v: string) =>
  v
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
// En Lima el día comercial empieza a las 05:00 UTC. El límite final es exclusivo.
export function limaBounds(day: string) {
  const gte = new Date(day + "T00:00:00-05:00");
  return { gte, lt: new Date(gte.getTime() + 86400000) };
}
export function buildDates(base = Date.now()) {
  return Array.from({ length: 14 }, (_, i) => {
    const d = new Date(base + i * 86400000);
    return {
      value: localDateKey(d),
      weekday:
        i === 0
          ? "Hoy"
          : i === 1
            ? "Mañana"
            : d.toLocaleDateString("es-PE", { weekday: "short", timeZone: zone }).replace(".", ""),
      day: d.toLocaleDateString("es-PE", { day: "numeric", timeZone: zone }),
      month: d.toLocaleDateString("es-PE", { month: "short", timeZone: zone }).replace(".", ""),
    };
  });
}
const clock = new Intl.DateTimeFormat("es-PE", {
  timeZone: zone,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
export function formatTime(dateString: string) {
  return clock.format(new Date(dateString));
}

export function uniqueTimes<T extends { start: string }>(available: T[][]): T[] {
  const byTime = new Map<string, T>();
  for (const slot of available.flat()) if (!byTime.has(slot.start)) byTime.set(slot.start, slot);
  return [...byTime.values()].sort((a, b) => a.start.localeCompare(b.start));
}
export function codeFromInput(input: string, origin: string, slug: string) {
  const prefix = origin + "/" + slug + "/mi-cita/";
  const value = input.trim();
  const code = value.startsWith(prefix) ? value.slice(prefix.length).split(/[?#]/)[0] : value;
  return /^[a-zA-Z0-9_-]{12,128}$/.test(code) ? code : null;
}
