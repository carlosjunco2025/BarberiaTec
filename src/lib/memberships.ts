// Monthly anniversary in Lima, preserving the original day after shorter months.
export function anniversary(start: Date, n: number) {
  const d = new Date(+start - 18000000),
    day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + n);
  const last = new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0),
  ).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return new Date(+d + 18000000);
}
export type Pass = {
  id: string;
  startsAt: Date;
  endsAt: Date;
  plan: { name: string; allowance: number; services: string[] };
  uses: { cycle: number }[];
};
export function balance(pass: Pass, at: Date) {
  const a = new Date(+pass.startsAt - 18000000),
    b = new Date(+at - 18000000);
  let cycle =
    (b.getUTCFullYear() - a.getUTCFullYear()) * 12 +
    b.getUTCMonth() -
    a.getUTCMonth();
  if (anniversary(pass.startsAt, cycle) > at) cycle--;
  const used = pass.uses.filter((u) => u.cycle === cycle).length;
  const { name, allowance } = pass.plan;
  const available =
    at >= pass.startsAt && at < pass.endsAt && (!allowance || used < allowance);
  return {
    id: pass.id,
    cycle,
    name,
    used,
    allowance,
    available,
    until: anniversary(pass.startsAt, cycle + 1).toISOString(),
    label:
      name +
      " · " +
      (allowance
        ? Math.max(0, allowance - used) + " de " + allowance + " disponibles"
        : "Ilimitado"),
  };
}
export function eligible(pass: Pass | undefined, serviceId: string, at: Date) {
  if (!pass?.plan.services.includes(serviceId)) return null;
  const b = balance(pass, at);
  return b.available ? b : null;
}
export type Benefit = ReturnType<typeof eligible>;
