export const kinds = {
  pending: "Por confirmar",
  reminder: "Recordatorios",
  review: "Por cerrar",
  confirmed: "Confirmadas",
  booking: "Reservas",
  cancel: "Cancelaciones",
  stock: "Stock bajo",
};
export type Notice = {
  key: string;
  kind: keyof typeof kinds;
  title: string;
  detail: string;
  time: string;
  href: string;
  whatsapp?: string;
  read: boolean;
};
export function noticeKey(kind: Notice["kind"], id: string, date: Date) {
  return [kind, id, date.getTime()].join(":");
}
export function limaDay(date: Date) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Lima" }).format(
    date,
  );
}
