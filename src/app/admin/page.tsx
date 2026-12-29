import { Trend } from "./trend";
import {
  Sparkles,
  CalendarPlus,
  Wallet,
  ArrowUpRight,
  CalendarDays,
  ChartNoAxesCombined,
} from "lucide-react";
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
        where: { barbershopId, date: { gte: week, lt: end } },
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
  const { income, expenses } = totals(cash.filter((c) => c.date >= today));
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
      <header className="page-heading">
        <div>
          <small>
            {today.toLocaleDateString("es-PE", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}{" "}
            · {team} barberos activos
          </small>
          <h1>Resumen del día</h1>
        </div>
        <Link className="gold" href="/admin/agenda#nueva">
          <CalendarPlus size={17} /> Nueva cita
        </Link>
      </header>
      {owner && (!services || !team || !shifts) && (
        <section className="box firstBooking">
          <div className="firstBookingHead">
            <div>
              <h2>Prepara tu primera reserva</h2>
              <p className="sub">
                Completa los tres pasos antes de compartir /{shop.slug}.
              </p>
            </div>
            <Link href="/admin/inicio" className="gold">
              Continuar con el asistente →
            </Link>
          </div>
          <div className="actions">
            {[
              [services, "catalogo", "Publicar un servicio"],
              [team, "barberos", "Registrar un barbero"],
              [shifts, "horarios", "Asignar un horario"],
            ].map(([n, path, title]) => (
              <Link
                className="outline"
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
        <Stat title="Por atender hoy" value={open.length} />
        <Stat title="Clientes registrados" value={clients} />
      </div>
      <div className="shortcuts">
        {(
          [
            ["/admin/agenda", "Ver agenda", CalendarDays],
            ["/admin/caja", "Revisar caja", Wallet],
            ...(owner
              ? [
                  [
                    "/admin/asistente",
                    "Consultar asistente",
                    Sparkles,
                  ] as const,
                  [
                    "/admin/informes",
                    "Informe mensual",
                    ChartNoAxesCombined,
                  ] as const,
                ]
              : []),
          ] as const
        ).map(([href, label, Icon]) => (
          <Link key={String(href)} href={String(href)}>
            <Icon size={18} />
            {String(label)}
            <ArrowUpRight size={15} />
          </Link>
        ))}
      </div>
      <div className="split summary-grid">
        <Trend
          days={days.map((d) => format(d, "dd/MM"))}
          counts={counts}
          revenue={days.map((d) =>
            Number(
              totals(cash.filter((c) => c.date >= d && c.date < addDays(d, 1)))
                .income,
            ),
          )}
        />
        <section className="box">
          <h2>
            Agenda de hoy <span className="count-chip">{current.length}</span>
          </h2>
          <small>
            {open.filter((a) => a.status === "PENDING").length} por confirmar ·{" "}
            {open.filter((a) => a.status === "CONFIRMED").length} confirmadas
          </small>
          {open.slice(0, 6).map((a) => (
            <div className="line" key={a.id}>
              <b>
                <time>{format(a.startAt, "HH:mm")}</time> {a.customer.name}
              </b>
              <small>
                {a.service.name} · {a.barber.displayName}
              </small>
            </div>
          ))}
          {!open.length && <p className="sub">No quedan citas por atender.</p>}
          {current
            .filter((a) => a.status === "COMPLETED")
            .slice(-5)
            .reverse()
            .map((a) => (
              <div className="line" key={a.id}>
                <span>
                  <time>{format(a.startAt, "HH:mm")}</time> {a.customer.name}
                </span>
                <span className="badge COMPLETED">
                  Cobrado ·{" "}
                  {money(
                    a.ticket
                      ? (a.ticket as { total: number }).total / 100
                      : a.priceFinal,
                  )}
                </span>
              </div>
            ))}
          <Link className="inline-block mt-4 outline" href="/admin/agenda">
            Abrir agenda →
          </Link>
        </section>
      </div>
    </>
  );
}
