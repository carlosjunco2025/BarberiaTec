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
