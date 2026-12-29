export const checkDays = [1, 3, 7, 12, 14];
export function progress25(start: Date, end: Date, now: Date) {
  const day = Math.min(
    14,
    Math.max(1, 1 + Math.floor((+now - +start) / 86400000)),
  );
  const due = checkDays.filter((n) => n <= day).at(-1) ?? 1;
  return { day, due, expired: now >= end };
}
export const prompts25 = [
  "Configura tu primer servicio y horario",
  "Comparte tu enlace y recibe una reserva",
  "Completa una cita y revisa la caja",
  "Cuéntanos qué mejorarías",
  "Revisa tu informe y decide si continúas",
];
