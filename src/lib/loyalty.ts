export type Offer = {
  id: string;
  code: string;
  name: string;
  starts: string;
  ends: string;
  active: boolean;
  points: number;
  percent: number;
  minimum: number;
  limit: number;
  uses: number;
};
export function rank(visits: number): "BRONCE" | "PLATA" | "ORO" {
  return visits >= 10 ? "ORO" : visits >= 5 ? "PLATA" : "BRONCE";
}
export function state(p: Offer, day: string) {
  if (!p.active) return "Pausada";
  if (p.starts > day) return "Programada";
  if (p.ends < day) return "Vencida";
  if (p.limit && p.uses >= p.limit) return "Agotada";
  return "Activa";
}
export function eligible(
  p: Offer,
  day: string,
  gross: number,
  balance: number,
  used: boolean,
) {
  return (
    state(p, day) === "Activa" &&
    !used &&
    p.minimum <= gross &&
    p.points <= balance &&
    Math.round((gross * p.percent) / 100) > 0 &&
    Math.round((gross * p.percent) / 100) < gross
  );
}
export function quote(
  gross: number,
  rate: number,
  offer?: Pick<Offer, "points" | "percent">,
) {
  const discount = offer ? Math.round((gross * offer.percent) / 100) : 0;
  const net = gross - discount;
  return {
    discount,
    net,
    earned: Math.floor(net / 100) * rate,
    spent: offer?.points ?? 0,
  };
}
export const price = (cents: number) => "S/ " + (cents / 100).toFixed(2);
export function inactive(
  last: Date | undefined,
  now: Date,
  days: number,
  upcoming: boolean,
) {
  return (
    !!last && !upcoming && now.getTime() - last.getTime() >= days * 86400000
  );
}
export type Checkout = { rate: number; balance: number; options: Offer[] };
