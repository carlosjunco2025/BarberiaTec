import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { context, money, Stat } from "./common";
import { format, startOfDay, addDays, subDays } from "date-fns";
import { totals } from "@/server/till";

export default async function Home() {
  const { barbershopId, owner } = await context();
  const today = startOfDay(new Date()),
    end = addDays(today, 1),
    week = subDays(today, 6);
  const [list, cash, clients, team, services, shifts, shop] = await Promise.all(
    [
      prisma.appointment.findMany({
        where: { barbershopId, startAt: { gte: week, lt: end } },
        include: { customer: true, service: true, barber: true },
        orderBy: { startAt: "asc" },
      }),
      prisma.cashEntry.findMany({
        where: { barbershopId, date: { gte: today, lt: end } },
      }),
      prisma.customer.count({ where: { barbershopId } }),
      prisma.barber.count({ where: { barbershopId, active: true } }),
      prisma.service.count({ where: { barbershopId, visible: true } }),
      prisma.workSchedule.count({
        where: { barber: { barbershopId, active: true } },
      }),
      prisma.barbershop.findUniqueOrThrow({
        where: { id: barbershopId },
        select: { slug: true },
      }),
    ],
  );
  const current = list.filter(
    (a) => a.startAt >= today && a.status !== "CANCELLED",
  );
  const open = current.filter((a) =>
    ["PENDING", "CONFIRMED"].includes(a.status),
  );
  const { income, expenses } = totals(cash);
  const days = Array.from({ length: 7 }, (_, i) => addDays(week, i));
  const counts = days.map(
    (d) =>
      list.filter(
        (a) =>
          a.startAt >= d &&
          a.startAt < addDays(d, 1) &&
          a.status === "COMPLETED",
      ).length,
  );
  return (
    <>
      <small>
        {format(today, "dd / MM / yyyy")} · {team} barberos activos
      </small>
      <h1>Resumen del día</h1>
      {owner && (!services || !team || !shifts) && (
        <section className="box">
          <h2>Prepara tu primera reserva</h2>
          <p className="sub">
            Completa los tres pasos antes de compartir /{shop.slug}.
          </p>
          <div className="actions">
            {[
              [services, "catalogo", "Publicar un servicio"],
              [team, "barberos", "Registrar un barbero"],
              [shifts, "horarios", "Asignar un horario"],
            ].map(([n, path, title]) => (
              <Link
                className={n ? "outline" : "gold"}
                key={path}
                href={"/admin/" + path}
              >
                {n ? "✓ " : ""}
                {title}
              </Link>
            ))}
          </div>
        </section>
      )}
      <div className="stats">
        <Stat title="Ingresos" value={money(income)} />
        <Stat title="Saldo del día" value={money(income.minus(expenses))} />
        <Stat title="Citas sin cancelar" value={current.length} />
        <Stat title="Clientes registrados" value={clients} />
      </div>
      <div className="split">
        <section className="box">
          <h2>Servicios completados</h2>
          <small>Últimos siete días</small>
          <div className="bars">
            {days.map((d, i) => (
              <div key={i}>
                {counts[i]}
                <i
                  style={{
                    height: Math.max(
                      3,
                      (115 * counts[i]) / Math.max(1, ...counts),
                    ),
                  }}
                />
                <small>{format(d, "dd/MM")}</small>
              </div>
            ))}
          </div>
        </section>
        <section className="box">
          <h2>Por atender hoy</h2>
          {open.slice(0, 6).map((a) => (
            <div className="line" key={a.id}>
              <b>
                {format(a.startAt, "HH:mm")} · {a.customer.name}
              </b>
              <small>
                {a.service.name} · {a.barber.displayName}
              </small>
            </div>
          ))}
          {!open.length && <p className="sub">No quedan citas por atender.</p>}
          <Link className="inline-block mt-4 gold" href="/admin/agenda">
            Abrir agenda →
          </Link>
        </section>
      </div>
    </>
  );
}
