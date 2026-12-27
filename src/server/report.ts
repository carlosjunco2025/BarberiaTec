import { cashLabel } from "@/lib/cash-label";
import { prisma } from "@/lib/prisma";
import { format, addMonths } from "date-fns";
import { totals } from "./till";
export function reportMonth(m?: string) {
  return m && /^20\d\d-(0[1-9]|1[0-2])$/.test(m)
    ? m
    : format(new Date(), "yyyy-MM");
}
export async function report(barbershopId: string, month: string) {
  const gte = new Date(month + "-01T00:00:00"),
    lt = addMonths(gte, 1);
  const [shop, cash, appointments, stock] = await prisma.$transaction(
    [
      prisma.barbershop.findUniqueOrThrow({
        where: { id: barbershopId },
        select: { name: true },
      }),
      prisma.cashEntry.findMany({
        where: { barbershopId, date: { gte, lt } },
        orderBy: { date: "asc" },
      }),
      prisma.appointment.findMany({
        where: { barbershopId, startAt: { gte, lt } },
        include: {
          barber: { select: { displayName: true } },
          service: { select: { name: true } },
        },
        orderBy: { startAt: "asc" },
      }),
      prisma.product.findMany({
        where: { barbershopId },
        orderBy: { name: "asc" },
      }),
    ],
    { isolationLevel: "RepeatableRead" },
  );
  const { income, expenses } = totals(cash);
  const completed = appointments.filter((a) => a.status === "COMPLETED");
  const summary = [
    ["Ingresos", Number(income)],
    ["Egresos", Number(expenses)],
    ["Saldo", Number(income.minus(expenses))],
    ["Servicios completados", completed.length],
    [
      "Comisiones (S/)",
      completed.reduce((n, a) => n + a.commissionAmt.times(100).toNumber(), 0) /
        100,
    ],
  ];
  const date = (d: Date) => format(d, "dd/MM/yyyy HH:mm");
  const states = {
    CONFIRMED: "Confirmada",
    PENDING: "Pendiente",
    NO_SHOW: "No asistió",
    CANCELLED: "Cancelada",
    COMPLETED: "Completada",
  };
  return {
    name: shop.name,
    month,
    sheets: [
      {
        title: "Resumen",
        rows: [["Barbería", shop.name], ["Periodo", month], ...summary],
      },
      {
        title: "Caja",
        rows: [
          ["Fecha", "Concepto", "Tipo", "Medio", "Importe S/"],
          ...cash.map((e) => [
            date(e.date),
            cashLabel(e.concept),
            e.type,
            e.method,
            Number(e.amount),
          ]),
        ],
      },
      {
        title: "Citas",
        rows: [
          [
            "Inicio",
            "Servicio",
            "Barbero",
            "Estado",
            "Total ticket S/",
            "Cubierto por membresía S/",
            "Comisión S/",
          ],
          ...appointments.map((a) => [
            date(a.startAt),
            a.service.name,
            a.barber.displayName,
            states[a.status],
            a.ticket
              ? (a.ticket as { total: number }).total / 100
              : Number(a.priceFinal),
            (a.ticket as { membership?: number } | null)?.membership
              ? (a.ticket as { membership: number }).membership / 100
              : 0,
            Number(a.commissionAmt),
          ]),
        ],
      },
      {
        title: "Detalle de tickets",
        rows: [
          [
            "Inicio",
            "Barbero",
            "Tipo",
            "Artículo",
            "Cantidad",
            "Importe S/",
            "Tarifa %",
            "Comisión S/",
          ],
          ...completed.flatMap((a) =>
            a.ticket
              ? (a.ticket as import("@/lib/ticket").Ticket).items.map((i) => [
                  date(a.startAt),
                  a.barber.displayName,
                  i.kind === "product" ? "Producto" : "Servicio",
                  i.name,
                  i.quantity,
                  i.amount / 100,
                  i.rate,
                  i.commission / 100,
                ])
              : [],
          ),
        ],
      },
      {
        title: "Inventario actual",
        rows: [
          ["Producto", "Unidades", "Alerta", "Precio S/", "Publicado"],
          ...stock.map((p) => [
            p.name,
            p.stock,
            p.lowStockAlert,
            Number(p.price),
            p.visible ? "Sí" : "No",
          ]),
        ],
      },
    ],
  };
}
