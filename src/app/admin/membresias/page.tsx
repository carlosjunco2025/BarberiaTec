import { context, Stat } from "../common";
import { prisma } from "@/lib/prisma";
import { price } from "@/lib/loyalty";
import { balance } from "@/lib/memberships";
import { Form, Sell, Card } from "./Forms";
import "./members.css";
const date = (d: Date) =>
  d.toLocaleDateString("es-PE", { timeZone: "America/Lima" });
export default async function Memberships() {
  const { barbershopId } = await context(true),
    where = { barbershopId },
    now = new Date();
  const [plans, services, passes, customers, requests, consents] =
    await Promise.all([
      prisma.memberPlan.findMany({ where, orderBy: { cents: "asc" } }),
      prisma.service.findMany({ where, select: { name: true, id: true } }),
      prisma.memberPass.findMany({
        where: { customer: where, plan: where },
        include: {
          plan: true,
          customer: { select: { name: true } },
          payments: true,
          uses: true,
        },
        orderBy: { endsAt: "desc" },
      }),
      prisma.customer.findMany({
        where,
        select: { id: true, name: true, whatsapp: true },
        orderBy: { name: "asc" },
      }),
      prisma.leaveRequest.findMany({
        where: { barber: where, state: "pending" },
        include: { barber: { select: { displayName: true } } },
      }),
      prisma.photoPermission.findMany({
        where: { customer: where },
        include: {
          customer: { select: { name: true } },
          _count: { select: { photos: true } },
        },
      }),
    ]);
  const active = passes.filter((p) => p.endsAt > now),
    live = plans.filter((p) => p.active);
  const people = customers
    .filter((c) => !active.some((p) => p.customerId === c.id))
    .map((c) => ({ id: c.id, name: c.name + " · " + c.whatsapp.slice(-4) }));
  return (
    <div className="members">
      <header className="page-heading">
        <div>
          <small>Clientes y equipo</small>
          <h1>Membresías</h1>
        </div>
        <a href="#equipo" className="outline">
          Permisos del equipo · {requests.length}
        </a>
      </header>
      <div className="stats">
        <Stat title="Membresías vigentes" value={active.length} />
        <Stat
          title="Vencen en 7 días"
          value={active.filter((p) => +p.endsAt - +now <= 604800000).length}
        />
        <Stat
          title="Servicios canjeados"
          value={passes.reduce((n, p) => n + p.uses.length, 0)}
        />
      </div>
      <div className="memberGrid">
        <section className="box">
          <h2>Planes mensuales</h2>
          <p className="sub">
            Los usos se comparten entre los servicios seleccionados. El saldo se
            reinicia cada mes.
          </p>
          <details open={!plans.length}>
            <summary>Crear plan</summary>
            <Form action="plan" label="Crear plan">
              <label>
                Nombre
                <input
                  name="name"
                  required
                  minLength={2}
                  maxLength={60}
                  placeholder="Club Clásico"
                />
              </label>
              <label>
                Precio mensual en soles
                <input
                  name="price"
                  required
                  min=".01"
                  step=".01"
                  type="number"
                  placeholder="69"
                />
              </label>
              <label>
                Usos al mes · 0 para ilimitados
                <input
                  name="allowance"
                  required
                  type="number"
                  min="0"
                  max="99"
                  defaultValue="2"
                />
              </label>
              <fieldset>
                <legend>Servicios incluidos</legend>
                {services.map((s) => (
                  <label key={s.id}>
                    <input type="checkbox" name="services" value={s.id} />
                    {s.name}
                  </label>
                ))}
              </fieldset>
            </Form>
          </details>
          {plans.map((p) => (
            <details key={p.id}>
              <summary>
                {p.name} · {price(p.cents)} · {p.active ? "Activo" : "Pausado"}
              </summary>
              <p>
                {p.allowance || "Ilimitados"} usos ·{" "}
                {services
                  .filter((s) => p.services.includes(s.id))
                  .map((s) => s.name)
                  .join(", ")}
              </p>
              <Form
                action="toggle"
                data={{ id: p.id, active: !p.active }}
                label={p.active ? "Pausar nuevas ventas" : "Reactivar"}
              />
            </details>
          ))}
        </section>
        <section className="box">
          <h2>Activar membresía</h2>
          <p className="sub">
            Registra solo pagos recibidos. Cada mes pagado activa un nuevo ciclo
            automáticamente. Al vencer el prepago no hay cargos.
          </p>
          <Sell plans={live} customers={people} />
        </section>
      </div>
      <section className="box">
        <h2>Socios e historial</h2>
        {!passes.length && <p>Las altas y renovaciones aparecerán aquí.</p>}
        {passes.map((p) => {
          const status = balance(p, now);
          return (
            <details key={p.id}>
              <summary>
                {p.customer.name} ·{" "}
                {p.endsAt > now ? status.label : p.plan.name + " · Vencida"} ·
                Hasta {date(p.endsAt)}
              </summary>
              {p.endsAt > now && <Card id={p.id} />}
              {p.endsAt > now && (
                <p>
                  {status.used} usos en este ciclo · Cierre{" "}
                  {date(new Date(status.until))}
                </p>
              )}
              {p.payments.map((x) => (
                <p key={x.id}>
                  {date(x.createdAt)} · {x.months} mes(es) · {price(x.amount)} ·{" "}
                  {x.method}
                </p>
              ))}
              {p.uses.map((x) => (
                <p key={x.appointmentId}>
                  {date(x.createdAt)} · Canje {price(x.covered)}
                </p>
              ))}
              {p.endsAt > now && p.plan.active && (
                <Sell
                  key={p.endsAt.toISOString()}
                  previous={p.endsAt.toISOString()}
                  customerId={p.customerId}
                  customers={[{ id: p.customerId, name: p.customer.name }]}
                  plans={[p.plan]}
                />
              )}
            </details>
          );
        })}
      </section>
      <section className="box" id="equipo">
        <h2>Solicitudes de descanso</h2>
        {!requests.length && <p>Sin solicitudes pendientes.</p>}
        {requests.map((r) => (
          <article key={r.id}>
            <strong>
              {r.barber.displayName} · {r.startAt.toLocaleString("es-PE")} –{" "}
              {r.endAt.toLocaleTimeString("es-PE")}
            </strong>
            <p>{r.note}</p>
            <Form
              action="leave"
              data={{ id: r.id, approve: true }}
              label="Aprobar y bloquear horario"
              ask="¿Bloquear este horario en la agenda?"
            />
            <Form
              action="leave"
              data={{ id: r.id, approve: false }}
              label="Rechazar"
              ask="¿Rechazar la solicitud?"
            />
          </article>
        ))}
      </section>
      <section className="box">
        <h2>Consentimiento de fotografías</h2>
        <p>
          Retirar el permiso elimina las fotos privadas de todas las fichas del
          cliente.
        </p>
        {consents.map((p) => (
          <article key={p.customerId}>
            {p.customer.name} · {p._count.photos} fotos · {date(p.grantedAt)}
            <Form
              action="revoke"
              data={{ id: p.customerId }}
              label="Retirar permiso"
              ask="¿Eliminar todas las fotos de este cliente y retirar el permiso?"
            />
          </article>
        ))}
      </section>
    </div>
  );
}
