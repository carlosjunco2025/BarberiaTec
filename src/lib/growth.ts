export function minutes(time: string) {
  const [hour, min] = time.split(":").map(Number);
  return hour * 60 + min;
}
export function fits(start: string, end: string, duration: number) {
  return minutes(end) - minutes(start) >= duration;
}
export function percent(n: number, base: number) {
  return base ? Math.round((n / base) * 1000) / 10 + " %" : "—";
}
type Account = {
  trial: boolean;
  cancelAtEnd: boolean;
  suspended: boolean;
  endsAt: Date;
  orders: { paidAt: Date | null }[];
};
export function funnel(s: Account, now: Date) {
  const converted = s.orders.some((o) => !!o.paidAt);
  const expired = s.endsAt <= now;
  const retained = converted && !s.trial && !expired && !s.suspended;
  return {
    converted,
    retained,
    lost: converted && expired,
    abandoned: !converted && expired,
    atRisk:
      !expired &&
      (s.cancelAtEnd ||
        s.suspended ||
        s.endsAt.getTime() - now.getTime() <= 3 * 86400000),
  };
}
