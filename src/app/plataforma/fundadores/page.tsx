import { checkOperator } from "@/server/pilot";
import { prisma } from "@/lib/prisma";
import { Header } from "@/components/platform/UI";
import { campaign, rate } from "@/server/founders";
import { pen } from "@/server/saas";
import { localDateKey } from "@/lib/public-booking";
import { subDays } from "date-fns";
import Link from "next/link";
import Manage from "./Manage";
import "@/components/platform/pilot.css";
import "./fund.css";
export default async function Page() {
  await checkOperator();
  const now = new Date(),
    since = subDays(now, 30);
  const [
    { c, paid, live },
    history,
    plans,
    shops,
    people,
    posts,
    founders,
    links,
    prospects,
    rewards,
    dbSize,
  ] = await Promise.all([
    campaign(prisma),
    prisma.campaign.findMany({ orderBy: { createdAt: "desc" }, take: 20 }),
    prisma.commercialPlan.findMany({
      where: { active: true },
      orderBy: { cents: "asc" },
    }),
    prisma.subscription.findMany({
      include: {
        orders: {
          where: { state: "PAID" },
          orderBy: { paidAt: "asc" },
          select: { paidAt: true, cents: true },
        },
        barbershop: {
          select: { name: true, activation: { select: { channel: true } } },
        },
      },
    }),
    prisma.user.findMany({
      where: { role: "SUPER_ADMIN", barbershopId: null },
      select: { id: true, name: true },
    }),
    prisma.story.findMany({ orderBy: { updatedAt: "desc" } }),
    prisma.founder.findMany(),
    prisma.attribution.findMany(),
    prisma.prospect.findMany({
      select: { createdAt: true, id: true, stage: true },
    }),
    prisma.reward.count(),
    prisma.$queryRaw<
      { bytes: bigint }[]
    >`SELECT pg_database_size(current_database()) as bytes`,
  ]);
  const limit = c?.limit ?? 50,
    goal = c?.goal ?? 10;
  const converted = shops.filter((s) => s.orders.length),
    active = converted.filter(
      (s) => !s.suspended && !s.trial && s.endsAt > now,
    ),
    mrr = active.reduce((n, s) => n + s.cents, 0);
  const cohort = converted.filter((s) => s.orders[0].paidAt! <= since),
    lost = cohort.filter((s) => s.endsAt > since && s.endsAt <= now);
  const newPaid = converted.filter((s) => s.orders[0].paidAt! > since);
  const closed = shops.filter(
    (s) =>
      s.createdAt <= since &&
      s.endsAt > since &&
      s.orders[0]?.paidAt &&
      s.orders[0].paidAt <= since,
  );
  const overdue = converted.filter(
    (s) => s.endsAt <= now && !s.cancelAtEnd && !s.suspended,
  );
  const cash = converted
    .flatMap((s) => s.orders)
    .reduce((n, o) => n + o.cents, 0);
  const today = localDateKey(now),
    total = prospects.filter((p) => localDateKey(p.createdAt) === today).length;
  const recent = prospects.filter(
    (p) => p.createdAt >= subDays(new Date(today + "T00:00:00-05:00"), 6),
  ).length;
  const pct = (n: number, d: number) =>
    d ? ((100 * n) / d).toFixed(1) + " %" : "—";
  const byId = new Map(links.map((l) => [l.shopId, l]));
  const size = Math.ceil(Number(dbSize[0].bytes) / 1048576),
    cap = Number(process.env.BT_DB_BUDGET_MB) || 500;
  const metrics = [
    ["MRR", pen(mrr), "Cuotas de pago vigentes"],
    ["ARR", pen(mrr * 12), "Proyección a 12 meses"],
    [
      "Conversión",
      pct(converted.length, shops.length),
      "Con pago sobre todas las altas",
    ],
    [
      "CAC · 30 días",
      newPaid.length && c ? pen(Math.round(c.cost / newPaid.length)) : "—",
      "Gasto declarado / nuevas altas de pago",
    ],
    [
      "Bajas · 30 días",
      pct(lost.length, closed.length),
      "Vencidas entre pagadas al comienzo",
    ],
    [
      "LTV observado",
      converted.length ? pen(Math.round(cash / converted.length)) : "—",
      "Ingreso acumulado por cliente de pago",
    ],
    [
      "Morosidad",
      String(overdue.length),
      "Vencidas sin baja programada ni suspensión",
    ],
    ["Referidos", String(rewards), "Bonificaciones concedidas"],
  ];
  return (
    <div className="bt">
      <Header central />
      <main className="pilot founding">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <div>
            <span className="tag">Central / Programa comercial</span>
            <h1>Fundadores</h1>
          </div>
          <Link href="/plataforma/ventas" className="cta quiet">
            Abrir ventas ↗
          </Link>
        </div>
        <section className="track24">
          <div>
            <small>
              {live ? "INSCRIPCIONES ABIERTAS" : "CAMPAÑA INACTIVA O COMPLETA"}
            </small>
            <h2>
              {paid} <span>de {limit} barberías</span>
            </h2>
            <p>
              Solo cuentan primeros pagos verificados. Las órdenes pendientes
              pueden reservar plazas temporalmente.
            </p>
            <div className="segments">
              {Array.from({ length: limit }, (_, i) => (
                <i key={i} data-paid={i < paid} />
              ))}
            </div>
          </div>
          <div>
            {plans.map((p) => (
              <div className="line" key={p.id}>
                <b>{p.name}</b>
                <s>{pen(p.cents)}</s>
                <strong>{pen(rate(p.cents, c || { discount: 2000 }))}</strong>
              </div>
            ))}
            <p>
              {live ? "Precio mensual por 12 meses" : "Vista previa de tarifas"}
            </p>
          </div>
        </section>
        <div className="duo">
          {[
            ["Hoy", total, goal],
            ["Últimos siete días", recent, goal * 5],
          ].map(([k, v, g]) => (
            <div className="pane" key={k}>
              <small>CONTACTOS · {k}</small>
              <h2>
                {v} / {g}
              </h2>
              <progress max={g} value={v} />
            </div>
          ))}
        </div>
        <Manage
          settings={{
            enabled: c?.enabled ?? false,
            goal,
            limit,
            cost: (c?.cost || 0) / 100,
            discount: (c?.discount ?? 2000) / 100,
            ends: c
              ? localDateKey(c.ends)
              : localDateKey(new Date(+now + 90 * 86400000)),
          }}
          posts={posts.map(({ updatedAt, ...p }) => ({
            ...p,
            stamp: updatedAt.toISOString(),
          }))}
        />
        <h2>Rentabilidad comercial</h2>
        <div className="stats">
          {metrics.map(([k, v, n]) => (
            <section className="stat" key={k}>
              <small>{k}</small>
              <strong>{v}</strong>
              <p>{n}</p>
            </section>
          ))}
        </div>
        <p>
          Ingresos brutos, sin gastos operativos. Las bajas son una aproximación
          con vencimientos actuales. El guion indica una base insuficiente.
        </p>
        <section className="pane">
          <h2>Resultados por vendedor</h2>
          {[...people, { id: "", name: "Sin asignar" }].map((p) => {
            const rows = shops.filter(
              (s) => (byId.get(s.barbershopId)?.seller || "") === p.id,
            );
            return (
              <div className="line" key={p.id}>
                <strong>{p.name}</strong>
                <span>
                  {rows.length} altas ·{" "}
                  {rows.filter((s) => s.orders.length).length} con pago
                </span>
                <small>
                  {pen(
                    rows.reduce(
                      (sum, s) =>
                        sum + s.orders.reduce((a, b) => a + b.cents, 0),
                      0,
                    ),
                  )}{" "}
                  cobrados
                </small>
              </div>
            );
          })}
          <details>
            <summary>Origen, estado y beneficios</summary>
            {shops.map((s) => (
              <div key={s.barbershopId} className="line">
                <b>{s.barbershop.name}</b>
                <span>
                  {byId.get(s.barbershopId)?.source ||
                    s.barbershop.activation?.channel ||
                    "Anterior"}
                </span>
                <small>
                  {founders.some((f) => f.shopId === s.barbershopId)
                    ? "Fundador · "
                    : ""}
                  {overdue.includes(s)
                    ? "Vencida"
                    : s.trial
                      ? "Prueba"
                      : s.endsAt > now
                        ? "Vigente"
                        : "Sin renovar"}
                </small>
              </div>
            ))}
          </details>
        </section>
        <section className="pane">
          <h2>Capacidad de la base</h2>
          <p>
            {size} MB de {cap} MB de presupuesto configurado para PostgreSQL.
            Incluye todos los esquemas locales.
          </p>
          <progress value={size} max={cap} />
          {size >= cap * 0.8 && (
            <strong role="alert">
              Superas el 80 % del presupuesto. Revisa almacenamiento y copias
              antes de admitir más datos.
            </strong>
          )}
        </section>
        <details className="pane">
          <summary>Historial de tarifas y campaña</summary>
          {history.map((h) => (
            <p key={h.id}>
              {h.createdAt.toLocaleString("es-PE", {
                timeZone: "America/Lima",
              })}{" "}
              · {h.actor} · {h.enabled ? "Activa" : "Pausada"} · Descuento{" "}
              {pen(h.discount)} · {h.limit} plazas
            </p>
          ))}
          {!history.length && <p>Sin cambios registrados.</p>}
        </details>
      </main>
    </div>
  );
}
