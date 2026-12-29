import { prisma as db } from "@/lib/prisma";
import {
  fold,
  interpret,
  range,
  type Answer,
  type Topic,
} from "@/lib/assistant";
import { dayInLima, forecast } from "@/lib/walk";
import { getAvailableSlotsForBarbers } from "./availability";
import { totals } from "./till";
const money = (n: unknown) => "S/ " + Number(n).toFixed(2);
const clock = (iso: string) =>
  new Date(iso).toLocaleTimeString("es-PE", {
    timeZone: "America/Lima",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
const help = (note: string): Answer => ({
  topic: null,
  title: "Consulta local",
  value: "¿Lo intentamos de otra forma?",
  note,
  rows: [],
  links: [],
  suggestions: [
    "Resumen de hoy",
    "Horarios libres mañana",
    "Clientes inactivos 21 días",
  ],
});
export async function answer(
  barbershopId: string,
  text: string,
  last?: Topic,
): Promise<Answer> {
  const now = new Date(),
    topic = interpret(text, last),
    q = fold(text),
    scope = { barbershopId };
  if (!topic)
    return help(
      "Solo puedo consultar caja, agenda, disponibilidad, equipo, turnos, clientes inactivos e inventario. No puedo realizar cambios.",
    );
  const result = (
    title: string,
    value: string,
    note: string,
    rows: Answer["rows"],
    links: Answer["links"],
    suggestions: string[],
  ): Answer => ({ topic, title, value, note, rows, links, suggestions });
  if (topic === "stock") {
    const [products, supplies] = await db.$transaction([
      db.product.findMany({
        where: { ...scope, stock: { lte: db.product.fields.lowStockAlert } },
        select: { name: true, stock: true, lowStockAlert: true },
        orderBy: { stock: "asc" },
      }),
      db.supply.findMany({
        where: { ...scope, stock: { lte: db.supply.fields.minimum } },
        select: { name: true, stock: true, unit: true, minimum: true },
        orderBy: { stock: "asc" },
      }),
    ]);
    const rows: Answer["rows"] = [
      ...supplies.map(
        (s) =>
          [
            s.name + " · insumo",
            s.stock + " " + s.unit + " / mín. " + s.minimum,
          ] as [string, string],
      ),
      ...products.map(
        (p) =>
          [p.name + " · venta", p.stock + " uds / mín. " + p.lowStockAlert] as [
            string,
            string,
          ],
      ),
    ];
    return result(
      "Inventario actual",
      rows.length ? rows.length + " por reponer" : "Stock en orden",
      supplies.length +
        " insumos y " +
        products.length +
        " productos en el mínimo o por debajo." +
        (rows.length > 10 ? " Se muestran los primeros 10." : ""),
      rows.slice(0, 10),
      [
        ["Insumos", "/admin/inventario?tipo=insumos"],
        ["Productos", "/admin/inventario"],
      ],
      ["Resumen de hoy", "Ventas de esta semana"],
    );
  }
  if (topic === "queue") {
    const day = dayInLima(now);
    const [desk, rows] = await db.$transaction([
      db.walkInDesk.findUnique({
        where: scope,
        select: { chairs: true, open: true },
      }),
      db.walkIn.findMany({
        where: { ...scope, day },
        select: {
          number: true,
          id: true,
          state: true,
          updatedAt: true,
          duration: true,
        },
      }),
    ]);
    const { next } = forecast(rows, desk?.chairs ?? 1);
    return result(
      "Turnos sin cita",
      rows.filter((r) => r.state === "waiting").length + " en espera",
      desk?.open
        ? "Espera estimada para un nuevo turno: " + next + " min."
        : "La cola está cerrada a nuevos turnos.",
      [
        ["Sillas asignadas", String(desk?.chairs ?? 1)],
        [
          "En atención",
          String(rows.filter((r) => r.state === "called").length),
        ],
        [
          "Atendidos hoy",
          String(rows.filter((r) => r.state === "done").length),
        ],
      ],
      [["Abrir recepción", "/admin/cola"]],
      ["Agenda de hoy", "Horarios libres hoy"],
    );
  }
  if (topic === "inactive") {
    const days = Number(q.match(/\b(\d+) dias?\b/)?.[1] ?? 21);
    if (
      !Number.isInteger(days) ||
      days < 1 ||
      days > 365 ||
      /\b(meses|semanas|mes|semana)\b/.test(q)
    )
      return help("Indica un plazo de 1 a 365 días sin volver.");
    const cutoff = new Date(+now - days * 86400000);
    const group = await db.appointment.groupBy({
      by: ["customerId"],
      where: {
        ...scope,
        status: "COMPLETED",
        customer: {
          ...scope,
          appointments: {
            none: {
              ...scope,
              status: { in: ["PENDING", "CONFIRMED"] },
              endAt: { gt: now },
            },
          },
        },
      },
      _max: { startAt: true },
      having: { startAt: { _max: { lte: cutoff } } },
      orderBy: { _max: { startAt: "asc" } },
    });
    const people = await db.customer.findMany({
      where: {
        ...scope,
        id: { in: group.slice(0, 8).map((g) => g.customerId) },
      },
      select: { id: true, name: true },
    });
    return result(
      "Retorno de clientes",
      group.length + " sin volver",
      "Al menos " +
        days +
        " días desde la última cita completada y sin próxima cita. Hasta 8 casos, los más antiguos primero. Revisa el consentimiento antes de contactar.",
      group
        .slice(0, 8)
        .map((g) => [
          people.find((p) => p.id === g.customerId)?.name ?? "Cliente",
          Math.floor((+now - Number(g._max.startAt)) / 86400000) + " días",
        ]),
      [["Ver seguimiento", "/admin/seguimiento"]],
      ["Inactivos 15 días", "Inactivos 30 días"],
    );
  }
  const period = range(text, now);
  if (!period)
    return help(
      "Indica hoy, ayer, esta semana, este mes, los últimos 7 días o una fecha como 15/01/2027.",
    );
  const { filter, start, label } = period;
  const agenda = "/admin/agenda?date=" + start;
  const links: Answer["links"] = [["Abrir agenda", agenda]];
  if (topic === "slots") {
    const mins = Number(q.match(/\b(\d+) min/)?.[1] ?? 30);
    if (
      mins < 1 ||
      mins > 480 ||
      +filter.lt - +filter.gte !== 86400000 ||
      start < dayInLima(now)
    )
      return help(
        "Elige un solo día desde hoy y una duración de 1 a 480 minutos.",
      );
    const [staff, services] = await Promise.all([
      db.barber.findMany({
        where: { ...scope, active: true },
        select: { id: true, displayName: true },
        orderBy: { displayName: "asc" },
      }),
      db.service.findMany({
        where: { ...scope, visible: true },
        select: { name: true, durationMin: true },
      }),
    ]);
    const matches = (name: string) =>
      (" " + q + " ").includes(" " + fold(name) + " ");
    const service = services
      .filter((s) => matches(s.name))
      .sort((a, b) => b.name.length - a.name.length)[0];
    const duration = q.match(/\d+ min/) ? mins : (service?.durationMin ?? mins);
    const named = staff.filter(
      (b) => matches(b.displayName) || matches(b.displayName.split(" ")[0]),
    );
    if (!named.length && /\bcon [a-z]/.test(q))
      return help(
        "No identifiqué al barbero. Prueba con su nombre tal como figura en el panel.",
      );
    const list = named.length ? named : staff;
    const available = await getAvailableSlotsForBarbers({
      barbershopId, barberIds: list.map((b) => b.id), dateStr: start, serviceDurationMin: duration,
    });
    const rows: Answer["rows"] = [];
    let free = 0;
    for (const b of list) {
      const slots = available.get(b.id) ?? [];
      if (slots.length) free++;
      rows.push([
        b.displayName,
        slots.length
          ? slots
              .slice(0, 3)
              .map((s) => clock(s.start))
              .join(" · ")
          : "Sin horarios",
      ]);
    }
    return result(
      "Disponibilidad · " + label,
      free
        ? "Desde las " +
            rows.flatMap((r) => r[1].match(/\d\d:\d\d/g) ?? []).sort()[0]
        : "Sin horarios libres",
      "Primeras opciones para " +
        duration +
        " min por barbero. Confirma en Agenda antes de reservar.",
      rows,
      links,
      ["Horarios libres mañana", "Agenda de hoy"],
    );
  }
  const appointments = { ...scope, startAt: filter };
  if (topic === "team") {
    if (/vend|factur|ingres|venta/.test(q)) {
      const visits = await db.appointment.findMany({
        where: { ...appointments, status: "COMPLETED", barber: scope },
        select: {
          barberId: true,
          barber: { select: { displayName: true } },
          ticket: true,
          priceFinal: true,
        },
      });
      const sums = new Map<string, { name: string; cents: number }>();
      for (const v of visits) {
        const row = sums.get(v.barberId) ?? {
          name: v.barber.displayName,
          cents: 0,
        };
        row.cents +=
          (v.ticket as { total?: number } | null)?.total ??
          Math.round(Number(v.priceFinal) * 100);
        sums.set(v.barberId, row);
      }
      const ordered = [...sums.values()].sort((a, b) => b.cents - a.cents);
      return result(
        "Ventas por barbero · " + label,
        ordered[0]?.name ?? "Sin ventas",
        "Total de tickets de citas completadas por fecha de atención, incluyendo productos. Excluye ventas sin cita.",
        ordered.map((r) => [r.name, money(r.cents / 100)]),
        [["Ver informes", "/admin/informes?month=" + start.slice(0, 7)]],
        ["Comisiones este mes", "Rendimiento esta semana"],
      );
    }
    const group = await db.appointment.groupBy({
      by: ["barberId"],
      where: { ...appointments, status: "COMPLETED", barber: scope },
      _sum: { commissionAmt: true },
      _count: { _all: true },
      orderBy: { _count: { barberId: "desc" } },
    });
    const staff = await db.barber.findMany({
      where: scope,
      select: { id: true, displayName: true },
    });
    const commissions = q.includes("comision");
    return result(
      "Equipo · " + label,
      commissions
        ? money(group.reduce((a, g) => a + Number(g._sum.commissionAmt), 0)) +
            " en comisiones"
        : group.reduce((a, g) => a + g._count._all, 0) + " atenciones",
      "Citas completadas por fecha de atención. Ordenadas por cantidad, con su comisión registrada.",
      group.map((g) => [
        staff.find((b) => b.id === g.barberId)?.displayName ?? "Barbero",
        g._count._all +
          (g._count._all === 1 ? " cita · " : " citas · ") +
          money(g._sum.commissionAmt),
      ]),
      [["Comisiones del mes", "/admin/comisiones?month=" + start.slice(0, 7)]],
      ["Rendimiento esta semana", "Comisiones este mes"],
    );
  }
  const counts = async () =>
    db.appointment.groupBy({
      by: ["status"],
      where: appointments,
      _count: { _all: true },
    });
  if (topic === "agenda") {
    const groups = await counts();
    const n = (s: string) =>
      groups.find((g) => g.status === s)?._count._all ?? 0;
    return result(
      "Agenda · " + label,
      n("CONFIRMED") + n("PENDING") + " por atender",
      "Citas registradas según su estado actual.",
      [
        ["Confirmadas", "" + n("CONFIRMED")],
        ["Pendientes", "" + n("PENDING")],
        ["Completadas", "" + n("COMPLETED")],
        ["Canceladas", "" + n("CANCELLED")],
        ["Inasistencias", "" + n("NO_SHOW")],
      ],
      links,
      ["Horarios libres hoy", "Agenda de mañana"],
    );
  }
  const method = (["YAPE", "PLIN", "EFECTIVO", "TARJETA"] as const).find((m) =>
    q.split(" ").includes(m.toLowerCase()),
  );
  const cash = await db.cashEntry.findMany({
    where: { ...scope, date: filter, method },
    select: { type: true, method: true, amount: true },
  });
  const { income, expenses, methods } = totals(cash),
    net = income.minus(expenses);
  const rows: Answer["rows"] = [
    ["Ingresos", money(income)],
    ["Egresos", money(expenses)],
    ["Flujo neto", money(net)],
  ];
  if (topic === "summary") {
    const groups = await counts();
    for (const [status, name] of [
      ["COMPLETED", "Atenciones"],
      ["CONFIRMED", "Confirmadas"],
      ["PENDING", "Por confirmar"],
    ])
      rows.push([
        name,
        String(groups.find((g) => g.status === status)?._count._all ?? 0),
      ]);
  } else
    for (const [method, v] of Object.entries(methods))
      if (v) rows.push([method + " · neto", money(v)]);
  const expense = /gast|egreso/.test(q),
    flow = /flujo|neto|saldo/.test(q);
  return result(
    (topic === "summary" ? "Resumen" : "Caja") +
      (method ? " · " + method : "") +
      " · " +
      label,
    flow
      ? money(net) + " de flujo neto"
      : money(expense ? expenses : income) +
          (expense ? " en egresos" : " en ingresos"),
    cash.length
      ? "Movimientos registrados en caja. El flujo neto es la diferencia entre ingresos y egresos."
      : "Sin movimientos de caja en este periodo.",
    rows,
    [
      ["Ver caja", "/admin/caja?date=" + start],
      ...(topic === "summary" ? links : []),
    ],
    ["¿Y ayer?", "¿Y esta semana?", "Rendimiento del equipo"],
  );
}
