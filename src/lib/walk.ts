export const dayInLima = (now = new Date()) =>
  new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Lima",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
export const ticketLabels: Record<string, string> = {
  waiting: "En espera",
  called: "Pasa a recepción",
  done: "Atendido",
  left: "Retirado",
};
export function transition(state: string, action: string) {
  if (action === "call" && state === "waiting") return "called";
  if (action === "finish" && state === "called") return "done";
  if (action === "leave" && ["waiting", "called"].includes(state))
    return "left";
  return null;
}
export type Ticket = {
  number: number;
  service: string;
  state: string;
  duration: number;
  id: string;
};

export function forecast(
  rows: {
    id: string;
    state: string;
    duration: number;
    updatedAt: Date;
    number: number;
  }[],
  chairs: number,
  now = Date.now(),
) {
  const called = rows.filter((r) => r.state === "called");
  const lanes = called.map((r) =>
    Math.max(
      1,
      r.duration - Math.floor(Math.max(0, now - r.updatedAt.getTime()) / 60000),
    ),
  );
  while (lanes.length < chairs) lanes.push(0);
  const waits = new Map<string, number>();
  for (const r of rows
    .filter((r) => r.state === "waiting")
    .sort((a, b) => a.number - b.number)) {
    const i = lanes.indexOf(Math.min(...lanes));
    waits.set(r.id, lanes[i]);
    lanes[i] += r.duration;
  }
  return { waits, next: Math.min(...lanes) };
}
