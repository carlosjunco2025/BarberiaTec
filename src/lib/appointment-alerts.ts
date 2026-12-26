import { limaDay, noticeKey, type Notice } from "./notices";
type Appointment = {
  id: string;
  status: string;
  startAt: Date;
  endAt: Date;
  createdAt: Date;
  updatedAt: Date;
  customer: { name: string; whatsapp: string };
  service: { name: string };
  barber: { displayName: string };
};
export const hour = 3600000;
export function slotLabel(date: Date) {
  return date.toLocaleString("es-PE", {
    timeZone: "America/Lima",
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}
export function prepareMessage(number: string, message: string) {
  const digits = number.replace(/\D/g, "").replace(/^(9\d{8})$/, "51$1");
  return /^[1-9]\d{7,14}$/.test(digits)
    ? "https://wa.me/" + digits + "?text=" + encodeURIComponent(message)
    : undefined;
}
export function taskFor(
  a: Appointment,
  now: Date,
  mode: string,
  shop: string,
): Notice | null {
  if (!["CONFIRMED", "PENDING"].includes(a.status)) return null;
  const remaining = a.startAt.getTime() - now.getTime();
  const ended = now.getTime() - a.endAt.getTime();
  const slot = slotLabel(a.startAt);
  const base = {
    read: false,
    href: "/admin/agenda?date=" + limaDay(a.startAt),
    detail: a.service.name + " · " + slot + " · " + a.barber.displayName,
  };
  if (ended >= 0 && ended < 24 * hour) {
    return {
      ...base,
      kind: "review",
      title: "Revisar asistencia · " + a.customer.name,
      time: a.endAt.toISOString(),
      key: noticeKey("review", a.id, a.endAt),
    };
  }
  if (remaining <= 0 || remaining > 24 * hour) return null;
  if (a.status === "PENDING")
    return {
      ...base,
      kind: "pending",
      title: "Por confirmar · " + a.customer.name,
      time: new Date(
        Math.max(a.createdAt.getTime(), a.startAt.getTime() - 24 * hour),
      ).toISOString(),
      key: noticeKey("pending", a.id, a.startAt),
    };
  const hours =
    remaining <= 2 * hour && ["both", "soon"].includes(mode)
      ? 2
      : ["both", "day"].includes(mode)
        ? 24
        : 0;
  if (!hours) return null;
  const due = new Date(a.startAt.getTime() - hours * hour);
  return {
    ...base,
    kind: "reminder",
    key: noticeKey("reminder", a.id, due),
    time: new Date(
      Math.max(due.getTime(), a.updatedAt.getTime()),
    ).toISOString(),
    title:
      (hours === 2 ? "En menos de 2 h" : "Próximas 24 h") +
      " · " +
      a.customer.name,
    whatsapp: prepareMessage(
      a.customer.whatsapp,
      "Hola, " +
        a.customer.name +
        ". Te recordamos tu cita en " +
        shop +
        " para " +
        a.service.name +
        " con " +
        a.barber.displayName +
        " el " +
        slot +
        " (hora de Lima). ¿Nos confirmas tu asistencia?",
    ),
  };
}
export function calendarText(
  a: { id: string; startAt: string; endAt: string; status: string },
  service: string,
  shop: string,
  now = new Date(),
) {
  const clean = (s: string) =>
    s
      .replace(/\\/g, "\\\\")
      .replace(/[,;]/g, (c) => "\\" + c)
      .replace(/\r\n|\r|\n/g, "\\n");
  const stamp = (d: Date) =>
    d
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}/, "");
  const start = new Date(a.startAt);
  const summary = clean(service + " · " + shop);
  const alarms = [24, 2]
    .filter((h) => start.getTime() - h * hour > now.getTime())
    .flatMap((h) => [
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      "TRIGGER:-PT" + h + "H",
      "DESCRIPTION:" + summary,
      "END:VALARM",
    ]);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//BarberiaTec//Reserva//ES",
    "BEGIN:VEVENT",
    "UID:" + a.id + "@barberia",
    "DTSTAMP:" + stamp(now),
    "DTSTART:" + stamp(start),
    "DTEND:" + stamp(new Date(a.endAt)),
    "SUMMARY:" + summary,
    "STATUS:" + (a.status === "CONFIRMED" ? "CONFIRMED" : "TENTATIVE"),
    "DESCRIPTION:" +
      clean(
        a.status === "CONFIRMED"
          ? "Cita confirmada"
          : "Pendiente de confirmación. Consulta Mi cita antes de acudir.",
      ),
    ...alarms,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
