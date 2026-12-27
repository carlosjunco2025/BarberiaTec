export const dayMs = 86400000;
export function depositAmount(
  policy: { audience: string; fixed: boolean; amount: number },
  price: number,
  visits: number,
  misses: number,
) {
  const applies =
    policy.audience === "all" ||
    (policy.audience === "new" && !visits) ||
    (policy.audience === "missed" && misses > 0) ||
    (policy.audience === "risk" && (!visits || misses > 0));
  if (!applies || price <= 0) return 0;
  return Math.min(
    price,
    policy.fixed
      ? policy.amount
      : Math.max(1, Math.round((price * policy.amount) / 100)),
  );
}
export function cancellationState(
  state: string,
  start: Date,
  freeHours: number,
  now: Date,
  byShop = false,
) {
  if (state === "waiting") return "cancelled";
  if (state !== "paid") return state;
  return byShop || +start - +now >= freeHours * 3600000
    ? "refunded"
    : "retained";
}
export function visitCycle(visits: Date[], days: number, adaptive: boolean) {
  const gaps = visits
    .slice(1)
    .map((v, i) => Math.round((+visits[i] - +v) / dayMs))
    .filter((n) => n >= 4 && n <= 90)
    .sort((a, b) => a - b);
  return adaptive && gaps.length >= 2
    ? gaps[Math.floor(gaps.length / 2)]
    : days;
}
export const depositLabels: Record<string, string> = {
  waiting: "Adelanto pendiente",
  paid: "Adelanto confirmado",
  expired: "Plazo vencido",
  cancelled: "Adelanto cancelado",
  refunded: "Adelanto devuelto",
  retained: "Adelanto retenido",
  used: "Aplicado al ticket",
};
export const defaultText =
  "Hola, {nombre}. Hace {dias} días que nos visitaste en {local}. ¿Repetimos tu servicio de {servicio} con {barbero}?";
export function contactHours(now: Date) {
  const hour = (now.getUTCHours() + 19) % 24;
  return hour >= 9 && hour < 20;
}
