import { DaySwipe } from "@/components/DaySwipe";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ChartNoAxesCombined,
  Wallet,
  Target,
  Star,
  Scissors,
  Clock3,
  UserRound,
  TrendingUp,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { currentBarber } from "@/server/barber";
import { limaDay } from "@/lib/notices";
import {
  summary,
  safeDay,
  monthBounds,
  weekOf,
  shift,
  soles,
  clock,
  statuses,
  monthPattern,
} from "@/lib/barber-stats";
import { Exit } from "../cuenta/password";
import Visit from "./Visit";
import { Action, Live, Export } from "./actions";
import "./barber.css";
import "./studio.css";
import Personal from "./Personal";
import Cut from "./Cut";
import { activePasses } from "@/server/passes";
import { eligible } from "@/lib/memberships";
import { ArrowDownRight, BadgeCheck, ScanLine } from "lucide-react";

const tabs = [
  ["agenda", "Agenda", CalendarDays],
  ["ingresos", "Ingresos", Wallet],
  ["estadisticas", "Estadísticas", ChartNoAxesCombined],
  ["objetivos", "Objetivos", Target],
] as const;
const dateLabel = (day: string, options: Intl.DateTimeFormatOptions) =>
  new Date(day + "T12:00Z").toLocaleDateString("es-PE", {
    ...options,
    timeZone: "America/Lima",
  });
export default async function BarberPage({
  searchParams,
}: {
  searchParams: Promise<{
    date?: string;
    tab?: string;
    month?: string;
    state?: string;
  }>;
}) {
  const b = await currentBarber();
  if (!b) redirect("/login");
  if (!b.enabled) redirect("/suscripcion");
  const q = await searchParams,
    now = new Date(),
    today = limaDay(now);
  const tab = tabs.find(([id]) => id === q.tab)?.[0] ?? "agenda";
  const day = safeDay(q.date, now);
  const month =
    tab !== "agenda" &&
    typeof q.month === "string" &&
    monthPattern.test(q.month)
      ? q.month
      : day.slice(0, 7);
  const anchor =
    month === day.slice(0, 7)
      ? day
      : month === today.slice(0, 7)
        ? today
        : month + "-01";
  const monthName = dateLabel(month + "-01", {
    month: "long",
    year: "numeric",
  });
  const { start, end, prev } = monthBounds(month);
  const days = weekOf(anchor),
    from = new Date(day + "T00:00:00-05:00"),
    to = new Date(+from + 86400000);
  const where = { barberId: b.id, barbershopId: b.barbershopId };
  const [raw, goal, shifts, blocks, reviews] = await Promise.all([
    prisma.appointment.findMany({
      where: {
        ...where,
        customer: { barbershopId: b.barbershopId },
        service: { barbershopId: b.barbershopId },
        startAt: {
          gte:
            tab === "estadisticas"
              ? prev
              : tab === "agenda"
                ? new Date(
                    Math.min(+start, Date.parse(days[0] + "T00:00:00-05:00")),
                  )
                : start,
          lt:
            tab !== "agenda"
              ? end
              : new Date(
                  Math.max(
                    +end,
                    Date.parse(shift(days[6], 1) + "T00:00:00-05:00"),
                  ),
                ),
        },
      },
      orderBy: { startAt: "asc" },
      select: {
        id: true,
        startAt: true,
        endAt: true,
        status: true,
        redemption: { select: { covered: true } },
        priceFinal: true,
        deposit: { select: { state: true } },
        commissionAmt: true,
        ticket: true,
        arrivedAt: true,
        startedAt: true,
        finishedAt: true,
        customerId: true,
        serviceId: true,
        service: { select: { name: true } },
        customer: { select: { name: true } },
      },
    }),
    prisma.barberGoal.findUnique({
      where: { barberId_month: { barberId: b.id, month } },
    }),
    tab === "agenda"
      ? prisma.workSchedule.findMany({
          where: {
            barberId: b.id,
            dayOfWeek: new Date(day + "T12:00Z").getUTCDay(),
          },
          orderBy: { startTime: "asc" },
        })
      : [],
    tab === "agenda"
      ? prisma.timeBlock.findMany({
          where: { barberId: b.id, startAt: { lt: to }, endAt: { gt: from } },
          orderBy: { startAt: "asc" },
        })
      : [],
    prisma.review.aggregate({
      where: { ...where, createdAt: { gte: start, lt: end } },
      _count: true,
      _avg: { rating: true },
    }),
  ]);
  const rows = raw.map((a) => ({
    ...a,
    service: a.service.name,
    day: limaDay(a.startAt),
    sales: a.ticket
      ? (a.ticket as { total: number }).total
      : a.priceFinal.times(100).toNumber(),
    commission: a.commissionAmt.times(100).toNumber(),
  }));
  const current = rows.filter((a) => a.day.startsWith(month)),
    paid = current.filter((a) => a.status === "COMPLETED").reverse();
  const total = summary(current),
    prior = summary(rows.filter((a) => a.startAt < start));
  const daily = rows.filter((a) => a.day === day),
    done = summary(daily);
  const active = daily.filter(
    (a) => ["CONFIRMED", "PENDING"].includes(a.status) && a.endAt > now,
  );
  const next =
    daily.find(
      (a) => a.startedAt && !a.finishedAt && a.status === "CONFIRMED",
    ) ??
    active[0] ??
    daily.find((a) => a.status === "CONFIRMED");
  const scheduled = daily.filter(
    (a) => a.status !== "CANCELLED" && a.status !== "NO_SHOW",
  ).length;
  const [passes, changes, leaves] = await Promise.all([
    activePasses(
      b.barbershopId,
      daily.map((a) => a.customerId),
      now,
    ),
    prisma.appointment.findMany({
      where: {
        ...where,
        customer: { barbershopId: b.barbershopId },
        updatedAt: { gte: new Date(+now - 7 * 86400000) },
        status: { in: ["CANCELLED", "PENDING", "CONFIRMED"] },
      },
      orderBy: { updatedAt: "desc" },
      take: 15,
      select: {
        startAt: true,
        status: true,
        updatedAt: true,
        customer: { select: { name: true } },
      },
    }),
    prisma.leaveRequest.findMany({
      where: { barberId: b.id },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);
  const events = [
    ...changes.map((a) => ({
      time: a.updatedAt.toISOString(),
      date: limaDay(a.startAt),
      title: statuses[a.status] + " · " + a.customer.name,
      detail:
        dateLabel(limaDay(a.startAt), { day: "numeric", month: "long" }) +
        " · " +
        clock(a.startAt),
    })),
    ...leaves.map((r) => ({
      time: r.createdAt.toISOString(),
      date: limaDay(r.startAt),
      title:
        "Descanso · " +
        (r.state === "approved"
          ? "Aprobado"
          : r.state === "denied"
            ? "Rechazado"
            : "Pendiente"),
      detail:
        limaDay(r.startAt) + " · " + clock(r.startAt) + " – " + clock(r.endAt),
    })),
  ].sort((a, b) => b.time.localeCompare(a.time));
  const options = [
    ["all", "Todas"],
    ["CONFIRMED", "Confirmadas"],
    ["PENDING", "Pendientes"],
    ["COMPLETED", "Completadas"],
    ["CANCELLED", "Canceladas"],
    ["NO_SHOW", "Ausencias"],
  ];
  const state = options.find(([key]) => key === q.state)?.[0] ?? "all";
  const rank = (a: (typeof daily)[number]) =>
    a.id === next?.id ? 0 : ["PENDING", "CONFIRMED"].includes(a.status) ? 1 : 2;
  const visible = daily
    .filter((a) => state === "all" || state === a.status)
    .sort((a, b) => rank(a) - rank(b));
  const prefs =
    tab === "agenda" && daily.length
      ? await prisma.customer.findMany({
          where: {
            barbershopId: b.barbershopId,
            id: { in: daily.map((a) => a.customerId) },
          },
          select: {
            id: true,
            preferences: true,
            appointments: {
              where: {
                ...where,
                status: "COMPLETED",
                service: { barbershopId: b.barbershopId },
              },
              orderBy: { startAt: "desc" },
              take: 1,
              select: { startAt: true, service: { select: { name: true } } },
            },
          },
        })
      : [];
  const profile = new Map(prefs.map((p) => [p.id, p]));
  const link = (id: string, d = anchor) => "/barbero?tab=" + id + "&date=" + d;
  const targets = [
    { label: "Servicios", value: total.services, target: goal?.services ?? 0 },
    { label: "Ventas", value: total.sales, target: goal?.salesCents ?? 0 },
    {
      label: "Comisión",
      value: total.commission,
      target: goal?.commissionCents ?? 0,
    },
  ];
  const goals = (
    <div className="bp-goals">
      {targets.map(({ label, value, target }, index) => {
        const print = index ? soles : String;
        const progress = target ? Math.floor((100 * value) / target) : 0;
        return (
          <div key={label}>
            <div className="bp-flex">
              <strong>{label}</strong>
              <span>{target ? progress + "%" : "Sin meta"}</span>
            </div>
            <progress
              aria-label={label}
              max={100}
              value={Math.min(progress, 100)}
            />
            <p>
              {print(value)}
              {target ? " de " + print(target) : ""}
            </p>
            {target > 0 && (
              <small>
                {value >= target
                  ? "Meta alcanzada"
                  : (month < today.slice(0, 7) ? "Faltaron " : "Faltan ") +
                    print(target - value)}
              </small>
            )}
          </div>
        );
      })}
    </div>
  );
  const peak = Math.max(1, ...total.daily.values());
  return (
    <div className="bp">
      <header>
        <div className="bp-flex">
          <div className="bp-brand">
            <Scissors size={21} />
            BarberiaTec <span>{b.barbershop.name}</span>
          </div>
          <div className="bp-user">
            <Personal day={day} today={today} events={events} ownerKey={b.id} />
            <Link href="/cuenta">
              <UserRound size={15} />
              Mi cuenta
            </Link>
            <Exit />
          </div>
        </div>
      </header>
      <main>
        <div className="bp-flex bp-heading">
          <div>
            <small>
              <i /> {b.barbershop.name} ·{" "}
              {tab === "agenda"
                ? "MI AGENDA"
                : tabs.find((t) => t[0] === tab)?.[1]}
            </small>
            <h1>{b.displayName}</h1>
          </div>
          <Live />
        </div>
        <nav>
          {tabs.map(([key, label, Icon]) => (
            <Link
              key={key}
              href={link(key)}
              aria-current={key === tab ? "page" : undefined}
            >
              <Icon size={17} />
              {label}
            </Link>
          ))}
        </nav>
        {tab === "agenda" && (
          <div className="shiftFocus">
            <div className="focusText">
              <small>
                <ScanLine size={16} />
                {next
                  ? next.finishedAt
                    ? "EN CAJA"
                    : next.startedAt
                      ? "EN ATENCIÓN"
                      : next.arrivedAt
                        ? "EN EL LOCAL"
                        : next.startAt < now
                          ? "POR ATENDER"
                          : "SIGUIENTE CITA"
                  : "AGENDA DEL DÍA"}
              </small>
              <h2>
                {next
                  ? next.customer.name
                  : scheduled
                    ? "Jornada completada"
                    : "Sin citas pendientes"}
              </h2>
              <p>
                {next ? (
                  <>
                    {clock(next.startAt)} · {next.service} ·{" "}
                    {Math.round((+next.endAt - +next.startAt) / 60000)} min
                  </>
                ) : (
                  dateLabel(day, {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                  })
                )}
              </p>
              {next && (
                <Link
                  href={state === "all" ? "#turno" : link(tab, day) + "#turno"}
                >
                  Ver cita <ArrowDownRight size={16} />
                </Link>
              )}
            </div>
            <div className="focusDial">
              <svg viewBox="0 0 120 120" aria-hidden>
                <circle
                  cx="60"
                  cy="60"
                  r="54"
                  fill="none"
                  stroke="#344759"
                  strokeWidth="5"
                  strokeDasharray="2 5.07"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="45"
                  stroke="#2b434e"
                  strokeWidth="6"
                  fill="none"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="45"
                  stroke="currentColor"
                  strokeWidth="6"
                  strokeLinecap="round"
                  fill="none"
                  pathLength="100"
                  strokeDasharray={
                    (scheduled ? (done.services * 100) / scheduled : 0) + " 100"
                  }
                  transform="rotate(-90 60 60)"
                />
              </svg>
              <div>
                <strong>
                  {done.services}
                  <span>/{scheduled}</span>
                </strong>
                <small>Atendidas</small>
              </div>
            </div>
          </div>
        )}
        <div className="bp-flex bp-period">
          <h2>
            {tab === "agenda"
              ? dateLabel(day, {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                })
              : monthName}
          </h2>
          <details className="bpPicker">
            <summary>
              {tab === "agenda" ? "Cambiar día" : "Cambiar mes"}{" "}
              <CalendarDays size={16} />
            </summary>
            <form key={tab + anchor}>
              <input type="hidden" name="tab" value={tab} />
              <input
                type={tab === "agenda" ? "date" : "month"}
                name={tab === "agenda" ? "date" : "month"}
                aria-label={tab === "agenda" ? "Fecha" : "Mes"}
                defaultValue={tab === "agenda" ? day : month}
                min={tab === "agenda" ? "2000-01-01" : "2000-01"}
                max={tab === "agenda" ? "2099-12-31" : "2099-12"}
              />
              <button>Consultar</button>
              <Link href={link(tab, today)}>
                {tab === "agenda" ? "Hoy" : "Este mes"}
              </Link>
            </form>
          </details>
        </div>
        <div className="bp-metrics">
          {(tab === "agenda"
            ? [
                [
                  "Pendientes",
                  daily.filter((a) =>
                    ["PENDING", "CONFIRMED"].includes(a.status),
                  ).length,
                ],
                ["Ventas", soles(done.sales)],
                ["Mi comisión", soles(done.commission)],
              ]
            : [
                ["Servicios", total.services],
                ["Venta media", soles(total.ticket)],
                ["Ventas", soles(total.sales)],
                ["Mi comisión", soles(total.commission)],
              ]
          ).map(([label, value]) => (
            <div key={label}>
              <small>{label}</small>
              <strong>{value}</strong>
            </div>
          ))}
        </div>
        {tab === "agenda" && (
          <>
            <div className="bp-week">
              <Link
                aria-label="Semana anterior"
                href={link(tab, shift(day, -7))}
              >
                <ChevronLeft />
              </Link>
              {days.map((d) => (
                <Link
                  key={d}
                  href={link(tab, d)}
                  aria-current={d === day ? "date" : undefined}
                  aria-label={
                    d +
                    " · " +
                    rows.filter((a) => a.day === d).length +
                    " citas"
                  }
                >
                  <span>{dateLabel(d, { weekday: "short" }).slice(0, 3)}</span>
                  <b>{d.slice(-2)}</b>
                  <i
                    data-busy={rows.some(
                      (a) => a.day === d && a.status !== "CANCELLED",
                    )}
                  />
                </Link>
              ))}
              <Link
                aria-label="Semana siguiente"
                href={link(tab, shift(day, 7))}
              >
                <ChevronRight />
              </Link>
            </div>
            <DaySwipe
              className="bp-grid"
              previous={link(tab, shift(day, -1))}
              next={link(tab, shift(day, 1))}
            >
              <section>
                <div className="bp-flex">
                  <h2>
                    Turnos <span className="dayCount">{visible.length}</span>
                  </h2>
                  <form>
                    <input type="hidden" name="date" value={day} />
                    <select
                      name="state"
                      defaultValue={state}
                      key={state}
                      aria-label="Estado"
                    >
                      {options.map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                    <button>Filtrar</button>
                  </form>
                </div>
                {!visible.length && (
                  <p className="bp-empty">
                    {daily.length
                      ? "No hay citas con este estado."
                      : "Sin citas en esta fecha."}
                  </p>
                )}
                {visible.map((a) => (
                  <article
                    className="bp-slot"
                    data-current={a.id === next?.id}
                    id={a.id === next?.id ? "turno" : undefined}
                    key={a.id}
                  >
                    <time>
                      {clock(a.startAt)}
                      <small>{clock(a.endAt)}</small>
                    </time>
                    <div>
                      <strong>{a.customer.name}</strong>
                      <p>
                        {a.service} · {soles(a.sales)}
                      </p>
                      {a.redemption ? (
                        <p className="bpPass">
                          <BadgeCheck size={15} />
                          Canje · {soles(a.redemption.covered)}
                        </p>
                      ) : (
                        eligible(
                          passes.get(a.customerId),
                          a.serviceId,
                          now,
                        ) && (
                          <p className="bpPass">
                            <BadgeCheck size={15} />
                            {
                              eligible(
                                passes.get(a.customerId),
                                a.serviceId,
                                now,
                              )?.label
                            }
                          </p>
                        )
                      )}
                      {a.status !== "COMPLETED" &&
                        profile.get(a.customerId)?.appointments.map((last) => (
                          <p
                            className="bp-pref"
                            key={last.startAt.toISOString()}
                          >
                            Último servicio contigo · {last.service.name} ·{" "}
                            {last.startAt.toLocaleDateString("es-PE", {
                              timeZone: "America/Lima",
                            })}
                          </p>
                        ))}
                      {profile.get(a.customerId)?.preferences && (
                        <p className="bp-pref">
                          {profile.get(a.customerId)?.preferences}
                        </p>
                      )}
                    </div>
                    <div>
                      {["CONFIRMED", "COMPLETED"].includes(a.status) && (
                        <Cut
                          id={a.id}
                          name={a.customer.name}
                          service={a.service}
                        />
                      )}
                      <span data-status={a.status}>{statuses[a.status]}</span>
                      {a.deposit?.state === "waiting" && (
                        <small>Espera de adelanto</small>
                      )}
                      {!a.deposit &&
                        a.status === "PENDING" &&
                        a.startAt > now && <Action data={{ id: a.id }} />}
                      {a.status === "CONFIRMED" && (
                        <Visit
                          key={
                            a.id +
                            String(a.startAt) +
                            String(a.arrivedAt) +
                            String(a.startedAt) +
                            String(a.finishedAt)
                          }
                          id={a.id}
                          previous={a.startAt.toISOString()}
                          slug={b.barbershop.slug}
                          barberId={b.id}
                          serviceId={a.serviceId}
                          today={day === limaDay(now)}
                          move={!a.arrivedAt && a.startAt > now}
                          stage={
                            a.finishedAt
                              ? "done"
                              : a.startedAt
                                ? "finish"
                                : a.arrivedAt
                                  ? "start"
                                  : "arrive"
                          }
                        />
                      )}
                      {a.status === "COMPLETED" && (
                        <p>Comisión {soles(a.commission)}</p>
                      )}
                    </div>
                  </article>
                ))}
              </section>
              <aside>
                <section>
                  <h3>
                    <Clock3 size={17} /> Turno del día
                  </h3>
                  {!shifts.length && <p>Sin turno programado</p>}
                  {shifts.map((s) => (
                    <div key={s.id}>
                      <strong>
                        {s.startTime} – {s.endTime}
                      </strong>
                      {s.breakStart && s.breakEnd && (
                        <p>
                          Descanso · {s.breakStart} – {s.breakEnd}
                        </p>
                      )}
                    </div>
                  ))}
                  {blocks.map((t) => (
                    <p key={t.id}>
                      Bloqueo · {clock(t.startAt < from ? from : t.startAt)} –{" "}
                      {t.endAt >= to ? "24:00" : clock(t.endAt)} ·{" "}
                      {t.reason.replaceAll("_", " ").toLowerCase()}
                    </p>
                  ))}
                  <p>Para pedir un descanso abre la campana de avisos.</p>
                </section>
                <section>
                  <h3>
                    <Target size={17} /> Objetivos · {monthName}
                  </h3>
                  {goals}
                  <Link href={link("objetivos")}>Ver objetivos →</Link>
                </section>
              </aside>
            </DaySwipe>
          </>
        )}
        {tab === "ingresos" && (
          <section>
            <div className="bp-flex">
              <h2>Servicios cobrados</h2>
              {paid.length > 0 && (
                <Export
                  month={month}
                  rows={paid.map((a) => [
                    a.day,
                    clock(a.startAt),
                    a.service,
                    (a.sales / 100).toFixed(2),
                    (a.commission / 100).toFixed(2),
                  ])}
                />
              )}
            </div>
            <p>
              Tarifas base · {b.commissionPercent}% en servicios y{" "}
              {Number(b.productPercent)}% en productos del ticket. Cada servicio
              conserva el importe calculado al cobrarlo. Las comisiones
              generadas no acreditan un pago al barbero.
            </p>
            <div className="bp-ledger">
              <small>Fecha</small>
              <small>Servicio</small>
              <small>Venta</small>
              <small>Comisión</small>
            </div>
            {paid.map((a) => (
              <div className="bp-ledger" key={a.id}>
                <Link href={link("agenda", a.day)}>
                  {a.day.slice(-2)}/{a.day.slice(5, 7)}
                  <small>{clock(a.startAt)}</small>
                </Link>
                <div>
                  {a.service}
                  {a.ticket &&
                    (a.ticket as import("@/lib/ticket").Ticket).items.map(
                      (i, k) => (
                        <p key={k}>
                          {i.quantity} × {i.name} · {i.rate}% ·{" "}
                          {soles(i.commission)}
                        </p>
                      ),
                    )}
                  <p>{a.customer.name}</p>
                </div>
                <span>{soles(a.sales)}</span>
                <strong>{soles(a.commission)}</strong>
              </div>
            ))}
            {!paid.length && (
              <p className="bp-empty">No hay servicios cobrados este mes.</p>
            )}
          </section>
        )}
        {tab === "estadisticas" && (
          <div className="bp-grid">
            <section>
              <h2>Ventas por día</h2>
              <p>Selecciona una barra para consultar la agenda de ese día.</p>
              <div className="bp-chart">
                {Array.from(
                  { length: Math.round((+end - +start) / 86400000) },
                  (_, i) => {
                    const d = shift(month + "-01", i),
                      v = total.daily.get(d) ?? 0;
                    return (
                      <Link
                        key={d}
                        href={link("agenda", d)}
                        title={d + " · " + soles(v)}
                        aria-label={d + " · " + soles(v)}
                      >
                        <i style={{ height: Math.max(2, (160 * v) / peak) }} />
                        {i % 5 === 0 && <small>{i + 1}</small>}
                      </Link>
                    );
                  },
                )}
              </div>
              <p>
                Máximo diario · {soles(Math.max(0, ...total.daily.values()))}
              </p>
              <h3>
                <TrendingUp size={17} />
                Comparación con el mes anterior
              </h3>
              {(["services", "sales", "commission"] as const).map((key, i) => (
                <div className="bp-stat" key={key}>
                  <span>{targets[i].label}</span>
                  <span>
                    {i ? soles(prior[key]) : prior[key]} →{" "}
                    <b>{i ? soles(total[key]) : total[key]}</b>
                  </span>
                </div>
              ))}
              <h3>Servicios más realizados</h3>
              {!total.top.length && <p>Sin servicios completados.</p>}
              {total.top.map(([name, n]) => (
                <div key={name} className="bp-stat">
                  <span>{name}</span>
                  <strong>{n}</strong>
                </div>
              ))}
            </section>
            <aside>
              <section>
                <h2>Actividad</h2>
                {[
                  ["Clientes atendidos", total.clients],
                  ["Cancelaciones", total.cancelled],
                  ["Ausencias", total.missed],
                  [
                    "Asistencia",
                    total.attendance === null ? "—" : total.attendance + "%",
                  ],
                ].map(([l, n]) => (
                  <div className="bp-stat" key={l}>
                    <span>{l}</span>
                    <b>{n}</b>
                  </div>
                ))}
                <p>
                  Asistencia sobre servicios completados y ausencias
                  registradas.
                </p>
              </section>
              <section>
                <h3>
                  <Star size={17} />
                  Valoración del mes
                </h3>
                <strong>{reviews._avg.rating?.toFixed(1) ?? "—"} / 5</strong>
                <p>{reviews._count} reseñas recibidas</p>
              </section>
            </aside>
          </div>
        )}
        {tab === "objetivos" && (
          <div className="bp-grid">
            <section>
              <h2>Mis metas mensuales</h2>
              {goals}
            </section>
            <section>
              <h2>Plan personal</h2>
              {month < today.slice(0, 7) ? (
                <p>El mes terminó. Puedes consultar sus resultados.</p>
              ) : (
                <>
                  <p>
                    Escribe 0 para quitar una meta. Solo tú puedes editar tus
                    objetivos.
                  </p>
                  <Action
                    key={month}
                    data={{
                      month,
                      services: goal?.services ?? 0,
                      salesCents: goal?.salesCents ?? 0,
                      commissionCents: goal?.commissionCents ?? 0,
                    }}
                  />
                </>
              )}
            </section>
          </div>
        )}
        <footer>
          Hora de Lima · Actualización cada 30 segundos · Última consulta{" "}
          {clock(now)}
        </footer>
      </main>
    </div>
  );
}
