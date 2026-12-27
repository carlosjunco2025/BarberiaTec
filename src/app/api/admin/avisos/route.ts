import { taskFor, hour } from "@/lib/appointment-alerts";
import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { limaDay, noticeKey, type Notice } from "@/lib/notices";
import { z } from "zod";
type Admin = NonNullable<Awaited<ReturnType<typeof requireAdmin>>>;
async function feed(auth: Admin) {
  const { barbershopId } = auth;
  const since = new Date(Date.now() - 30 * 86400000);
  const now = new Date();
  const [appointments, products, active, shop] = await Promise.all([
    prisma.appointment.findMany({
      where: {
        barbershopId,
        status: { in: ["PENDING", "CONFIRMED", "CANCELLED"] },
        OR: [
          { createdAt: { gte: since } },
          {
            status: { in: ["CONFIRMED", "CANCELLED"] },
            updatedAt: { gte: since },
          },
        ],
      },
      select: {
        id: true,
        createdAt: true,
        updatedAt: true,
        status: true,
        startAt: true,
        service: { select: { name: true } },
        customer: { select: { name: true } },
      },
      orderBy: { updatedAt: "desc" },
      take: 200,
    }),
    auth.role === "RECEPTION"
      ? []
      : prisma.product.findMany({
          where: {
            barbershopId,
            stock: { lte: prisma.product.fields.lowStockAlert },
          },
          select: {
            id: true,
            name: true,
            updatedAt: true,
            stock: true,
            lowStockAlert: true,
          },
        }),
    prisma.appointment.findMany({
      where: {
        barbershopId,
        status: { in: ["PENDING", "CONFIRMED"] },
        NOT: { deposit: { is: { state: "waiting" } } },
        startAt: { lte: new Date(now.getTime() + 24 * hour) },
        endAt: { gt: new Date(now.getTime() - 24 * hour) },
      },
      select: {
        id: true,
        startAt: true,
        endAt: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        customer: { select: { name: true, whatsapp: true } },
        barber: { select: { displayName: true } },
        service: { select: { name: true } },
      },
    }),
    prisma.barbershop.findUniqueOrThrow({
      where: { id: barbershopId },
      select: { name: true, bookingPolicy: true },
    }),
  ]);
  const entries: Notice[] = [];
  for (const a of active) {
    const task = taskFor(
      a,
      now,
      shop.bookingPolicy?.reminders ?? "both",
      shop.name,
    );
    if (task) entries.push(task);
  }
  for (const a of appointments) {
    const kind =
      a.status === "CANCELLED"
        ? "cancel"
        : a.status === "CONFIRMED"
          ? "confirmed"
          : "booking";
    const event = kind === "booking" ? a.createdAt : a.updatedAt;
    const slot = a.startAt.toLocaleString("es-PE", {
      timeZone: "America/Lima",
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
    entries.push({
      key: noticeKey(kind, a.id, event),
      kind,
      title:
        (kind === "cancel"
          ? "Cita cancelada"
          : kind === "confirmed"
            ? "Cita confirmada"
            : "Reserva registrada") +
        " · " +
        a.customer.name,
      detail: a.service.name + " · " + slot,
      href: "/admin/agenda?date=" + limaDay(a.startAt),
      time: event.toISOString(),
      read: false,
    });
  }
  if (auth.role !== "RECEPTION") {
    const leave = await prisma.leaveRequest.findMany({
      where: { barber: { barbershopId }, state: "pending" },
      select: {
        id: true,
        createdAt: true,
        barber: { select: { displayName: true } },
      },
    });
    for (const l of leave)
      entries.push({
        key: noticeKey("reminder", l.id, l.createdAt),
        kind: "reminder",
        title: "Solicitud de descanso",
        detail: l.barber.displayName,
        href: "/admin/membresias#equipo",
        time: l.createdAt.toISOString(),
        read: false,
      });
    const pending = await prisma.recoveryJob.findMany({
      where: {
        barbershopId,
        state: "ready",
        customer: { marketing: { isNot: null } },
      },
      orderBy: { scheduledAt: "desc" },
      select: { id: true, scheduledAt: true },
    });
    if (pending.length)
      entries.push({
        key: noticeKey("reminder", pending[0].id, pending[0].scheduledAt),
        kind: "reminder",
        title: "Recuperación de clientes",
        detail: pending.length + " contactos por revisar",
        time: pending[0].scheduledAt.toISOString(),
        href: "/admin/seguimiento#cola",
        read: false,
      });
  }
  if (auth.role !== "RECEPTION") {
    const supplies = await prisma.supply.findMany({
      where: { barbershopId, stock: { lte: prisma.supply.fields.minimum } },
    });
    for (const p of supplies)
      entries.push({
        key: noticeKey("stock", p.id, p.updatedAt),
        kind: "stock",
        title: (p.stock ? "Reponer insumo" : "Insumo agotado") + " · " + p.name,
        detail: p.stock + " " + p.unit + " · Mínimo " + p.minimum,
        href: "/admin/inventario?tipo=insumos#insumo-" + p.id,
        time: p.updatedAt.toISOString(),
        read: false,
      });
  }
  for (const p of products)
    entries.push({
      key: noticeKey("stock", p.id, p.updatedAt),
      kind: "stock",
      title: (p.stock ? "Stock bajo" : "Agotado") + " · " + p.name,
      detail: p.stock + " unidades disponibles · Mínimo " + p.lowStockAlert,
      href: "/admin/inventario#producto-" + p.id,
      time: p.updatedAt.toISOString(),
      read: false,
    });
  return entries.sort((a, b) => b.time.localeCompare(a.time));
}
export async function GET() {
  const auth = await requireAdmin();
  if (!auth) return new Response(null, { status: 401 });
  const entries = await feed(auth);
  const read = await prisma.noticeRead.findMany({
    where: {
      barbershopId: auth.barbershopId,
      userId: auth.session.user!.id!,
      event: { in: entries.map((n) => n.key) },
    },
    select: { event: true },
  });
  const seen = new Set(read.map((n) => n.event));
  return Response.json(entries.map((n) => ({ ...n, read: seen.has(n.key) })));
}
export async function POST(req: Request) {
  const auth = await requireAdmin();
  if (!auth) return new Response(null, { status: 401 });
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return new Response(null, { status: 415 });
  const result = z
    .object({
      keys: z.array(z.string().max(140)).min(1).max(1000),
      read: z.boolean(),
    })
    .safeParse(await req.json().catch(() => null));
  if (!result.success) return new Response(null, { status: 400 });
  const { keys, read } = result.data;
  const visible = new Set((await feed(auth)).map((n) => n.key));
  if (keys.some((key) => !visible.has(key)))
    return new Response(null, { status: 409 });
  const base = {
    barbershopId: auth.barbershopId,
    userId: auth.session.user!.id!,
  };
  if (read)
    await prisma.noticeRead.createMany({
      data: keys.map((event) => ({ ...base, event })),
      skipDuplicates: true,
    });
  else
    await prisma.noticeRead.deleteMany({
      where: { ...base, event: { in: keys } },
    });
  return Response.json({ ok: true });
}
