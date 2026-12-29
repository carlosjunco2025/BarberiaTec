import Inbox from "@/components/platform/Inbox";
import { localDateKey } from "@/lib/public-booking";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Header, date } from "@/components/platform/UI";
import { funnel, percent } from "@/lib/growth";
import { status } from "@/server/saas";
import { redirect } from "next/navigation";
import Link from "next/link";
export default async function Growth({
  searchParams,
}: {
  searchParams: Promise<{ casos?: string }>;
}) {
  const a = await auth();
  if (!a?.user?.id) redirect("/login");
  const user = await prisma.user.findUnique({
    where: { id: a.user.id },
    select: { role: true, barbershopId: true },
  });
  if (user?.role !== "SUPER_ADMIN" || user.barbershopId) redirect("/login");
  const now = new Date();
  const shops = await prisma.subscription.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      cents: true,
      trial: true,
      endsAt: true,
      cancelAtEnd: true,
      suspended: true,
      createdAt: true,
      orders: {
        where: { state: "PAID" },
        select: { paidAt: true },
        orderBy: { paidAt: "asc" },
        take: 1,
      },
      barbershop: {
        select: {
          name: true,
          slug: true,
          appointments: {
            where: { status: { not: "CANCELLED" } },
            orderBy: { createdAt: "desc" },
            take: 1,
            select: { createdAt: true },
          },
          activation: {
            select: {
              channel: true,
              readyAt: true,
              inviter: { select: { name: true } },
            },
          },
          _count: {
            select: {
              services: { where: { visible: true } },
              barbers: { where: { active: true, schedules: { some: {} } } },
              appointments: {
                where: { origin: "ONLINE", status: { not: "CANCELLED" } },
              },
            },
          },
        },
      },
    },
  });
  const items = shops.map((s) => ({
    s,
    shop: s.barbershop,
    ready: !!(s.barbershop._count.services && s.barbershop._count.barbers),
    ...funnel(s, now),
  }));
  const paid = items.filter((r) => r.converted),
    retained = paid.filter((r) => r.retained),
    lost = paid.filter((r) => r.lost);
  const referred = items.filter(
    (r) => r.shop.activation?.channel === "referral",
  );
  const abandoned = items.filter((r) => r.abandoned);
  const durations = items.flatMap(({ shop, s }) =>
    shop.activation?.readyAt &&
    ["web", "referral"].includes(shop.activation.channel)
      ? [shop.activation.readyAt.getTime() - s.createdAt.getTime()]
      : [],
  );
  const since = new Date(
    localDateKey(new Date(now.getTime() - 29 * 86400000)) + "T00:00:00-05:00",
  );
  const signals = await prisma.launchDay.aggregate({
    where: { day: { gte: localDateKey(since) } },
    _sum: { visits: true, demos: true, errors: true },
  });
  const inactive = items.filter(
    ({ s, shop }) =>
      (shop.appointments[0]?.createdAt || s.createdAt).getTime() <
        now.getTime() - 14 * 86400000 &&
      s.endsAt > now &&
      !s.suspended,
  );
  const stats = [
    [
      "Visitas · 30 días",
      signals._sum.visits || 0,
      "Portada · una por pestaña y día, no personas únicas",
    ],
    [
      "Demos · 30 días",
      signals._sum.demos || 0,
      "Pestañas con interacción por día",
    ],
    [
      "Errores · 30 días",
      signals._sum.errors || 0,
      "Pestañas con errores de ejecución por día · sin datos personales",
    ],
    [
      "Ingreso mensual estimado",
      "S/ " +
        (retained.reduce((sum, r) => sum + r.s.cents, 0) / 100).toFixed(2),
      "Cuotas vigentes con pago verificado, sin pruebas",
    ],
    [
      "Sin nuevas citas · 14 días",
      inactive.length,
      "Locales vigentes · sin contar cancelaciones",
    ],
    [
      "Registro web · 30 días",
      items.filter(
        (r) =>
          r.s.createdAt >= since &&
          ["web", "referral"].includes(r.shop.activation?.channel || ""),
      ).length,
      "Altas directas e invitaciones",
    ],
    [
      "Asistente completado",
      items.filter((r) => r.shop.activation?.readyAt).length,
      "Aperturas completadas desde el panel",
    ],
    [
      "Activación en 5 min",
      percent(durations.filter((d) => d <= 300000).length, durations.length),
      "Altas web completadas dentro del objetivo de apertura",
    ],
    [
      "Activación en 15 min",
      percent(durations.filter((d) => d <= 900000).length, durations.length),
      "Entre " + durations.length + " altas web que completaron el asistente",
    ],
    [
      "Conversión por invitación",
      percent(referred.filter((r) => r.converted).length, referred.length),
      "Primer pago sobre registros referidos",
    ],
    ["Barberías con suscripción", items.length, "Incluye altas existentes"],
    [
      "Agenda configurada",
      items.filter((r) => r.ready).length,
      "Servicio visible y barbero con horario",
    ],
    [
      "Reservas web",
      items.filter((r) => r.shop._count.appointments).length,
      "Locales con al menos una cita online no cancelada",
    ],
    [
      "Conversión a pago",
      percent(paid.length, items.length),
      paid.length + " con pago de suscripción verificado",
    ],
    [
      "Retención actual",
      percent(retained.length, paid.length),
      retained.length + " con acceso de pago vigente",
    ],
    [
      "Abandono tras pago",
      percent(lost.length, paid.length),
      lost.length + " vencidas entre quienes pagaron",
    ],
    ["Pruebas sin conversión", abandoned.length, "Vencidas sin primer pago"],
    [
      "Referidos",
      referred.length,
      referred.filter((r) => r.converted).length + " con primer pago",
    ],
  ] as const;
  return (
    <div className="bt">
      <Header central />
      <main>
        <span className="btOver">CENTRAL / CAPTACIÓN Y ACTIVACIÓN</span>
        <h1>Crecimiento</h1>
        <a href="#bandeja" className="btSoft">
          Ventas y soporte ↓
        </a>
        {inactive.length > 0 && (
          <details>
            <summary>Revisar inactividad</summary>
            {inactive.map((r) => (
              <p key={r.shop.slug}>
                {r.shop.name} ·{" "}
                {r.shop.appointments[0]
                  ? "Última alta de cita " +
                    date(r.shop.appointments[0].createdAt)
                  : "Sin citas"}
              </p>
            ))}
          </details>
        )}
        <div className="btGrid metrics">
          {stats.map(([title, n, hint]) => (
            <section key={title} className="btCard">
              <small>{title}</small>
              <strong className="btMetric">{n}</strong>
              <p>{hint}</p>
            </section>
          ))}
        </div>
        <p>
          Indicadores acumulados hasta hoy. Conversión incluye pruebas en curso
          en el denominador. Retención y abandono usan solo locales que pagaron
          alguna vez. Una suspensión vigente no cuenta como abandono. El guion
          indica que todavía no hay base de cálculo.
        </p>
        <h2>Seguimiento de barberías</h2>
        <p>
          Revisar indica suspensión, baja programada o vencimiento en las
          próximas 72 horas.
        </p>
        {items.map(({ s, shop, ready, atRisk }) => (
          <section key={shop.slug} className="btLine">
            <div>
              <strong>{shop.name}</strong> · {status(s, now)}{" "}
              {atRisk && <span className="btBadge">Revisar</span>}
              <p>
                {shop.activation?.inviter
                  ? "Invitada por " + shop.activation.inviter.name
                  : shop.activation?.channel === "central"
                    ? "Alta central"
                    : shop.activation?.channel === "web"
                      ? "Web"
                      : "Alta anterior"}{" "}
                · {ready ? "Agenda configurada" : "Falta configurar"} ·{" "}
                {shop._count.appointments}{" "}
                {shop._count.appointments === 1 ? "cita web" : "citas web"}
              </p>
              <p>
                Alta {date(s.createdAt)} · Vence {date(s.endsAt)}
                {s.orders[0]?.paidAt
                  ? " · Primer pago " + date(s.orders[0].paidAt)
                  : ""}
              </p>
            </div>
            <Link
              className="btSoft"
              href={"/plataforma?q=" + encodeURIComponent(shop.slug)}
            >
              Gestionar
            </Link>
          </section>
        ))}
        <div id="soporte25">
          <Inbox page={(await searchParams).casos} />
        </div>
      </main>
    </div>
  );
}
