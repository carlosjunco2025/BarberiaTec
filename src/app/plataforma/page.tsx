import AccessAlert from "@/components/platform/AccessAlert";
import { Credit } from "@/components/platform/Credit";
import { Readiness } from "@/components/platform/Readiness";
import { redirect } from "next/navigation";
import Link from "next/link";
import { startOfMonth, addDays } from "date-fns";
import type { CommercialPlan } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { pen, ready, status } from "@/server/saas";
import {
  Header,
  Signup,
  PlanSelect,
  Order,
  date,
} from "@/components/platform/UI";
import { Action } from "@/components/platform/Action";

function Plan({ p }: { p?: CommercialPlan }) {
  return (
    <Action
      action="plan"
      id={p?.id}
      label={p ? "Guardar plan" : "Publicar plan"}
    >
      <label>
        Nombre
        <input name="name" required minLength={2} defaultValue={p?.name} />
      </label>
      <label>
        Precio al mes (S/)
        <input
          type="number"
          name="price"
          step="0.01"
          min="1"
          required
          defaultValue={p ? p.cents / 100 : undefined}
        />
      </label>
      <label>
        Barberos activos
        <input
          type="number"
          name="seats"
          min="1"
          max="500"
          required
          defaultValue={p?.seats}
        />
      </label>
      <label>
        Disponibilidad
        <select name="active" defaultValue={String(p?.active ?? true)}>
          <option value="true">Publicado</option>
          <option value="false">Retirado</option>
        </select>
      </label>
    </Action>
  );
}
export default async function Central({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; q?: string; state?: string }>;
}) {
  const a = await auth();
  if (a?.user?.role !== "SUPER_ADMIN" || a.user.barbershopId)
    redirect("/login");
  if (!(await ready())) return <main>Falta inicializar la plataforma.</main>;
  const { tab, q = "", state = "" } = await searchParams;
  const now = new Date();
  const [plans, shops, paid, review] = await Promise.all([
    prisma.commercialPlan.findMany({ orderBy: { cents: "asc" } }),
    prisma.barbershop.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        slug: true,
        users: { where: { role: "OWNER" }, select: { email: true } },
        subscription: { include: { plan: true } },
        _count: {
          select: { barbers: { where: { active: true } }, appointments: true },
        },
      },
    }),
    prisma.billingOrder.aggregate({
      _sum: { cents: true },
      where: { state: "PAID", paidAt: { gte: startOfMonth(now) } },
    }),
    prisma.billingOrder.count({ where: { state: "REVIEW" } }),
  ]);
  const credits =
    tab === "cobros"
      ? await prisma.subscriptionCredit.findMany({
          orderBy: { createdAt: "desc" },
        })
      : [];
  const active = plans.filter((p) => p.active);
  const labels = new Map(shops.map((s) => [s.id, s.name]));
  const subscribers = shops.filter(
    (s) =>
      s.subscription &&
      !s.subscription.trial &&
      status(s.subscription, now) === "Activa",
  );
  const trials = shops.filter((s) => status(s.subscription, now) === "Prueba");
  const metrics = [
    ["Barberías", shops.length, trials.length + " en prueba"],
    [
      "Ingreso recurrente mensual",
      pen(subscribers.reduce((n, s) => n + (s.subscription?.cents || 0), 0)),
      subscribers.length === 1
        ? "1 suscripción activa"
        : subscribers.length + " suscripciones activas",
    ],
    [
      "Suscripciones pagadas",
      pen(paid._sum.cents ?? 0),
      "Este mes · incluye saldo aplicado",
    ],
    ["Pagos por revisar", review, "Abrir cobros →"],
  ] as const;
  const matches = shops.filter(
    (s) =>
      (!state || state === status(s.subscription, now)) &&
      [s.name, s.slug, s.users[0]?.email]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  const orders =
    tab === "cobros"
      ? await prisma.billingOrder.findMany({
          where: { barbershopId: { in: matches.map((s) => s.id) } },
          orderBy: [{ state: "asc" }, { createdAt: "desc" }],
        })
      : [];
  const events =
    tab === "historial"
      ? await prisma.platformEvent.findMany({
          orderBy: { createdAt: "desc" },
          take: 150,
        })
      : [];
  return (
    <div className="bt">
      <Header central />
      <main>
        <AccessAlert central id={a.user.id} />
        <span className="btOver">Administración central</span>
        <h1>
          {tab === "planes"
            ? "Planes comerciales"
            : tab === "cobros"
              ? "Cobros y renovaciones"
              : tab === "historial"
                ? "Actividad reciente"
                : "Resumen de la plataforma"}
        </h1>
        {!tab && (
          <div className="btGrid metrics">
            {metrics.map(([k, v, desc], i) => (
              <Link
                href={i > 1 ? "/plataforma?tab=cobros" : "#locales"}
                key={k}
                className="btCard"
              >
                <small>{k}</small>
                <strong className="btMetric">{v}</strong>
                <p>{desc}</p>
              </Link>
            ))}
          </div>
        )}
        {tab === "planes" ? (
          <>
            <p>
              Las tarifas y los límites nuevos se aplican a futuras órdenes. Los
              periodos contratados y las órdenes ya emitidas conservan sus
              condiciones. Los planes retirados no generan nuevas órdenes.
            </p>
            <details>
              <summary>Crear plan</summary>
              <Plan />
            </details>
            {plans.map((p) => (
              <section className="btCard" key={p.id}>
                <h2>{p.name}</h2>
                <p>
                  {shops.filter((s) => s.subscription?.planId === p.id).length}{" "}
                  barberías asociadas
                </p>
                <Plan p={p} />
              </section>
            ))}
          </>
        ) : tab === "historial" ? (
          <section className="btCard">
            <p>Últimos 150 cambios comerciales</p>
            {events.map((e) => (
              <div className="btLine" key={e.id}>
                <div>
                  <b>{e.detail}</b>
                  <p>
                    {e.actor} · {e.shopId ? labels.get(e.shopId) : "Plataforma"}
                  </p>
                </div>
                <small>{date(e.createdAt)}</small>
              </div>
            ))}
          </section>
        ) : (
          <>
            {!tab && (
              <details>
                <summary>Registrar una barbería</summary>
                <Signup plans={active} />
              </details>
            )}
            {!tab && <Readiness />}
            <form id="locales" className="btFields">
              {tab && <input type="hidden" name="tab" value={tab} />}
              <label>
                Buscar
                <input
                  name="q"
                  placeholder="Barbería, dirección o correo"
                  defaultValue={q}
                />
              </label>
              <label>
                Suscripción
                <select name="state" defaultValue={state}>
                  <option value="">Todos los estados</option>
                  {[
                    "Sin migrar",
                    "Prueba",
                    "Activa",
                    "Vencida",
                    "Suspendida",
                    "Baja programada",
                    "Cancelada",
                  ].map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>
              <button className="btSoft">Filtrar</button>
            </form>
            {tab === "cobros" ? (
              <>
                <p>
                  Comprueba cada ingreso por separado antes de confirmarlo.
                  Registrar aquí no mueve dinero ni emite un comprobante fiscal.
                </p>
                <div className="btGrid metrics">
                  {["OPEN", "REVIEW", "PAID"].map((key, i) => {
                    const group = orders.filter((o) => o.state === key);
                    return (
                      <div className="btCard" key={key}>
                        <small>
                          {
                            [
                              "Por cobrar",
                              "En revisión",
                              "Pagadas · histórico",
                            ][i]
                          }
                        </small>
                        <strong className="btMetric">
                          {pen(group.reduce((sum, o) => sum + o.cents, 0))}
                        </strong>
                        <p>{group.length} órdenes</p>
                      </div>
                    );
                  })}
                  <div className="btCard">
                    <small>Renovación automática</small>
                    <strong className="btMetric">
                      {matches.filter((m) => m.subscription?.autoCents).length}
                    </strong>
                    <p>Con saldo autorizado</p>
                  </div>
                </div>
                <h2>Recargas y vencimientos</h2>
                <p>
                  Registra solo anticipos verificados. Para un pago directo
                  confirma la orden más abajo. Cada ingreso se registra una sola
                  vez.
                </p>
                {matches.map((m) => {
                  const s = m.subscription;
                  if (!s) return null;
                  const rows = credits.filter((c) => c.barbershopId === m.id);
                  const balance = rows.reduce((n, c) => n + c.cents, 0);
                  return (
                    <details key={m.id}>
                      <summary>
                        {m.name} · {status(s)} · {date(s.endsAt)} ·{" "}
                        {s.autoCents
                          ? balance < s.autoCents
                            ? "Saldo insuficiente"
                            : "Automática"
                          : "Manual"}
                      </summary>
                      <p>
                        /{m.slug} · {s.plan.name} · {pen(s.cents)} al mes
                      </p>
                      <Credit rows={rows} shop={m.id} />
                    </details>
                  );
                })}
                <h2>Órdenes</h2>
                {!orders.length && (
                  <p>Aún no hay órdenes para esta selección.</p>
                )}
                {orders
                  .sort(
                    (a, b) =>
                      Number(b.state === "REVIEW") -
                      Number(a.state === "REVIEW"),
                  )
                  .map((o) => (
                    <section key={o.id} className="btCard">
                      <h2>{labels.get(o.barbershopId)}</h2>
                      <Order
                        bill={o}
                        automatic={
                          !!matches.find((m) => m.id === o.barbershopId)
                            ?.subscription?.autoCents
                        }
                        central
                      />
                    </section>
                  ))}
              </>
            ) : (
              <>
                <div className="btRow">
                  <h2>Barberías · {matches.length}</h2>
                  <small>
                    {
                      shops.filter(
                        (s) =>
                          s.subscription &&
                          s.subscription.endsAt > now &&
                          s.subscription.endsAt <= addDays(now, 5),
                      ).length
                    }{" "}
                    vencimientos en los próximos cinco días
                  </small>
                </div>
                {matches.map((s) => {
                  const sub = s.subscription;
                  return (
                    <details key={s.id}>
                      <summary className="btRow">
                        <span>
                          {s.name} <small>/{s.slug}</small>
                        </span>
                        <span className="btBadge">{status(sub, now)}</span>
                        <span>{sub?.plan.name ?? "Sin plan"}</span>
                        <small>
                          {sub ? date(sub.endsAt) : "Acceso anterior"}
                        </small>
                      </summary>
                      <p>
                        {s.users[0]?.email} · {s._count.barbers}
                        {sub ? "/" + sub.seats : ""} barberos activos ·{" "}
                        {s._count.appointments} citas
                      </p>
                      <div className="btRow">
                        <Link className="btSoft" href={"/" + s.slug}>
                          Ver sitio
                        </Link>
                        <Link
                          href={
                            "/plataforma?tab=cobros&q=" +
                            encodeURIComponent(s.slug)
                          }
                        >
                          Consultar órdenes →
                        </Link>
                      </div>
                      {!sub ? (
                        <Action
                          action="assign"
                          shop={s.id}
                          label="Iniciar prueba"
                          ask="¿Pasar este local al sistema de suscripción con 14 días de prueba?"
                        >
                          <PlanSelect plans={active} />
                        </Action>
                      ) : (
                        <>
                          <div className="btRow">
                            <Action
                              action={sub.suspended ? "resume" : "suspend"}
                              shop={s.id}
                              label={
                                sub.suspended
                                  ? "Retirar suspensión"
                                  : "Suspender acceso"
                              }
                              secondary
                              ask="¿Cambiar el acceso sin modificar la fecha de vencimiento?"
                            />
                            {!sub.suspended && (
                              <Action
                                action={sub.cancelAtEnd ? "continue" : "cancel"}
                                shop={s.id}
                                label={
                                  sub.cancelAtEnd
                                    ? "Reactivar renovaciones"
                                    : "Baja al vencer"
                                }
                                secondary
                                ask="¿Cambiar la renovación de este local?"
                              />
                            )}
                          </div>
                          {!sub.suspended && !sub.cancelAtEnd && (
                            <Action
                              action="request"
                              shop={s.id}
                              label="Generar orden"
                            >
                              <PlanSelect plans={active} initial={sub.planId} />
                            </Action>
                          )}
                        </>
                      )}
                    </details>
                  );
                })}
              </>
            )}
          </>
        )}
      </main>
    </div>
  );
}
