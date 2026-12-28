import { prisma } from "@/lib/prisma";
import { localDateKey } from "@/lib/public-booking";
import { z } from "zod";
const receipt = z.object({
  items: z.array(z.object({ kind: z.string(), quantity: z.number() })),
});
export async function valueReport(barbershopId: string) {
  const shop = await prisma.barbershop.findUniqueOrThrow({
    where: { id: barbershopId },
    select: {
      name: true,
      subscription: {
        select: {
          trial: true,
          endsAt: true,
          createdAt: true,
          cents: true,
          plan: { select: { name: true } },
        },
      },
    },
  });
  const sub = shop.subscription,
    now = new Date(),
    end = sub?.trial && sub.endsAt < now ? sub.endsAt : now;
  const start = sub?.trial ? sub.createdAt : new Date(+end - 30 * 86400000);
  const range = { gte: start, lte: end };
  const [orders, visits, movements] = await prisma.$transaction([
    prisma.appointment.findMany({
      where: { barbershopId, createdAt: range, status: { not: "CANCELLED" } },
      select: { startAt: true, origin: true },
    }),
    prisma.appointment.findMany({
      where: {
        barbershopId,
        status: "COMPLETED",
        OR: [{ finishedAt: range }, { finishedAt: null, startAt: range }],
      },
      select: { customerId: true, ticket: true },
    }),
    prisma.cashEntry.findMany({
      where: { barbershopId, type: "INGRESO", date: range },
      select: { amount: true, concept: true },
    }),
  ]);
  const clients = new Map<string, number>(),
    hours = Array<number>(24).fill(0);
  let units = 0,
    cents = 0;
  for (const v of visits) {
    clients.set(v.customerId, (clients.get(v.customerId) || 0) + 1);
    const t = receipt.safeParse(v.ticket);
    if (t.success)
      for (const item of t.data.items)
        if (item.kind === "product") units += item.quantity;
  }
  for (const m of movements) {
    cents += Math.round(Number(m.amount) * 100);
    units += Number(m.concept.match(/^Venta · (\d+) × /)?.[1] || 0);
  }
  const hour = new Intl.DateTimeFormat("es-PE", {
    timeZone: "America/Lima",
    hour: "2-digit",
    hourCycle: "h23",
  });
  for (const a of orders) hours[+hour.format(a.startAt)]++;
  const top = hours
    .map((n, h) => ({ n, h: String(h).padStart(2, "0") + ":00" }))
    .filter((x) => x.n)
    .sort((a, b) => b.n - a.n)
    .slice(0, 5);
  const money = (n: number) => "S/ " + (n / 100).toFixed(2);
  const metrics = [
    ["Reservas recibidas", String(orders.length)],
    [
      "Reservas web",
      String(orders.filter((a) => a.origin === "ONLINE").length),
    ],
    ["Atenciones", String(visits.length)],
    [
      "Clientes recurrentes",
      String([...clients.values()].filter((n) => n > 1).length),
    ],
    ["Productos vendidos", String(units)],
    ["Ingresos en caja", money(cents)],
  ];
  return {
    name: shop.name,
    period:
      (sub?.trial ? "Prueba" : "Últimos 30 días") +
      " · " +
      localDateKey(start) +
      " / " +
      localDateKey(end),
    metrics,
    top,
    fee: sub
      ? sub.plan.name + " · " + money(sub.cents) + " al mes"
      : "Sin plan",
    ratio: sub?.cents
      ? (cents / sub.cents).toFixed(2) + " veces la cuota mensual"
      : "Sin cuota calculable",
  };
}
