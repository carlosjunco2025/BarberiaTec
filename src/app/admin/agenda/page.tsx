"use client";
import { DaySwipe } from "@/components/DaySwipe";
import { useSearchParams } from "next/navigation";
import { depositLabels } from "@/lib/retention";
import { Suspense, useCallback, useEffect, useState, useRef } from "react";
import { AppointmentActions } from "../controls";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { addDays, format } from "date-fns";
import NewBooking, { limaDate, limaTime } from "./NewBooking";
const labels: Record<string, string> = {
  PENDING: "Pendiente",
  CONFIRMED: "Confirmada",
  COMPLETED: "Cobrada",
  CANCELLED: "Cancelada",
  NO_SHOW: "No asistió",
};

type Appt = {
  deposit: { state: string; cents: number } | null;
  benefit: import("@/lib/memberships").Benefit;
  covered?: number;
  stage: string;
  serviceId: string;
  ticket: import("@/lib/ticket").Ticket | null;
  club: import("@/lib/loyalty").Checkout;
  loyaltyEntry: {
    discount: string;
    earned: number;
    spent: number;
    promotion: { code: string } | null;
  } | null;
  id: string;
  startAt: string;
  status: string;
  priceFinal: string;
  customer: { name: string; whatsapp: string };
  barber: { displayName: string };
  service: { name: string };
};
export default function AgendaPage() {
  return (
    <Suspense fallback={<p>Cargando agenda…</p>}>
      <Daily />
    </Suspense>
  );
}
function Daily() {
  const requested = useSearchParams().get("date");
  return <Agenda key={requested} requested={requested} />;
}
function Agenda({ requested }: { requested: string | null }) {
  const [date, setDate] = useState(
    requested &&
      /^\d{4}-\d{2}-\d{2}$/.test(requested) &&
      !isNaN(Date.parse(requested))
      ? requested
      : limaDate(),
  );
  const [filter, setFilter] = useState("");
  const [query, setQuery] = useState("");
  const [loaded, setLoaded] = useState("");
  const [failed, setFailed] = useState("");
  const [appts, setAppts] = useState<Appt[]>([]);
  const [msg, setMsg] = useState("");

  const pending = useRef<AbortController | null>(null);
  const load = useCallback(() => {
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    fetch(`/api/admin/appointments?date=${date}`, { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((d) => {
        if (!controller.signal.aborted) {
          if (!Array.isArray(d)) throw Error();
          setAppts(d);
          setLoaded(date);
          setFailed("");
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(date);
      });
  }, [date]);
  useEffect(() => {
    load();
    const timer = setInterval(() => {
      if (!document.hidden && !document.querySelector("dialog[open]")) load();
    }, 15000);
    return () => {
      clearInterval(timer);
      pending.current?.abort();
    };
  }, [load]);
  const visible = appts.filter(
    (a) =>
      (!filter || a.status === filter) &&
      [a.customer.name, a.barber.displayName, a.service.name]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const shift = (days: number) =>
    setDate(format(addDays(new Date(date + "T12:00:00"), days), "yyyy-MM-dd"));
  return (
    <div className="agenda-wrap">
      <header className="page-heading">
        <div>
          <small>Reservas y cobros</small>
          <h1>Agenda</h1>
        </div>
        <NewBooking
          day={date}
          done={(bookedDate, message) => {
            setMsg(message);
            setQuery("");
            setFilter("");
            if (date === bookedDate) load();
            else setDate(bookedDate);
          }}
        />
      </header>
      {msg && (
        <button className="bookingResult" onClick={() => setMsg("")}>
          <span role="status">{msg}</span> ×
        </button>
      )}
      <div className="agenda-tools">
        <div className="day-switch">
          <button onClick={() => shift(-1)} aria-label="Día anterior">
            <ChevronLeft size={19} />
          </button>
          <input
            aria-label="Fecha"
            type="date"
            value={date}
            onChange={(e) => {
              if (e.target.value) setDate(e.target.value);
            }}
          />
          <button onClick={() => shift(1)} aria-label="Día siguiente">
            <ChevronRight size={19} />
          </button>
          <button onClick={() => setDate(limaDate())}>Hoy</button>
        </div>
        <label className="find">
          <Search size={17} />
          <input
            aria-label="Buscar en la agenda"
            placeholder="Cliente, servicio o barbero"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <select
          aria-label="Filtrar por estado"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="">Todos los estados</option>
          {Object.entries(labels).map(([key, text]) => (
            <option key={key} value={key}>
              {text}
            </option>
          ))}
        </select>
      </div>
      {failed === date ? (
        <p role="alert">
          No se pudo cargar la agenda.{" "}
          <button className="outline" onClick={load}>
            Reintentar
          </button>
        </p>
      ) : loaded !== date ? (
        <p role="status">Cargando citas…</p>
      ) : (
        <>
          <p className="sub mb-3" aria-live="polite">
            {visible.length} de {appts.length} citas ·{" "}
            {new Date(date + "T12:00:00").toLocaleDateString("es-PE", {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
          </p>
          <DaySwipe className="mb-6" onShift={shift}>
            {visible.map((a) => (
              <article className="booking" data-status={a.status} key={a.id}>
                <div className="booking-info" data-state={a.status}>
                  <time dateTime={a.startAt}>{limaTime(a.startAt)}</time>
                  <div>
                    <strong>{a.customer.name}</strong>
                    <small>
                      {a.service.name} · {a.barber.displayName}
                    </small>
                  </div>
                  <span className={"badge " + a.status}>
                    {labels[a.status]}
                  </span>
                  <b>
                    S/{" "}
                    {(a.ticket
                      ? a.ticket.total / 100
                      : Number(a.priceFinal)
                    ).toFixed(2)}
                  </b>
                </div>
                {a.deposit?.state !== "waiting" &&
                  ["PENDING", "CONFIRMED"].includes(a.status) &&
                  !a.customer.whatsapp.startsWith("000") &&
                  a.customer.whatsapp.replace(/\D/g, "").length >= 7 && (
                    <a
                      className="inline-block mt-2 text-sm underline text-[var(--accent)]"
                      target="_blank"
                      rel="noreferrer"
                      href={
                        "https://wa.me/" +
                        a.customer.whatsapp
                          .replace(/\D/g, "")
                          .replace(/^(9[0-9]{8})$/, "51$1") +
                        "?text=" +
                        encodeURIComponent(
                          "Hola, " +
                            a.customer.name +
                            ". Te escribimos por tu cita de " +
                            a.service.name +
                            " del " +
                            limaDate(new Date(a.startAt))
                              .split("-")
                              .reverse()
                              .join("/") +
                            " a las " +
                            limaTime(a.startAt) +
                            " con " +
                            a.barber.displayName +
                            ". ¿Nos confirmas tu asistencia?",
                        )
                      }
                    >
                      Preparar recordatorio en WhatsApp ↗
                    </a>
                  )}
                {a.loyaltyEntry && (
                  <p className="sub">
                    {a.loyaltyEntry.promotion?.code} · Descuento S/{" "}
                    {Number(a.loyaltyEntry.discount).toFixed(2)} · +
                    {a.loyaltyEntry.earned} pts · −{a.loyaltyEntry.spent} pts
                  </p>
                )}
                {a.status === "CONFIRMED" && a.stage && (
                  <strong className="block mt-3 text-[var(--accent)]">
                    {a.stage}
                  </strong>
                )}
                {a.ticket && (
                  <details>
                    <summary>Ver ticket</summary>
                    {a.ticket.items.map((i, k) => (
                      <div className="line" key={k}>
                        {i.quantity} × {i.name}{" "}
                        <b>S/ {(i.amount / 100).toFixed(2)}</b>
                      </div>
                    ))}
                    {a.ticket.payments.map((p) => (
                      <div className="line" key={p.method}>
                        {p.method} · S/ {(p.amount / 100).toFixed(2)}
                      </div>
                    ))}
                  </details>
                )}
                {a.deposit && (
                  <p className="sub my-2">
                    Prueba · {depositLabels[a.deposit.state]} · S/{" "}
                    {(a.deposit.cents / 100).toFixed(2)}
                  </p>
                )}
                {a.covered && (
                  <p>Canje de membresía · S/ {(a.covered / 100).toFixed(2)}</p>
                )}
                {a.benefit && a.status === "CONFIRMED" && (
                  <p className="sub">{a.benefit.label}</p>
                )}
                <AppointmentActions
                  benefit={a.benefit}
                  deposit={a.deposit}
                  stage={a.stage}
                  serviceId={a.serviceId}
                  title={a.customer.name + " · " + a.service.name}
                  key={a.status}
                  id={a.id}
                  status={a.status}
                  startAt={a.startAt}
                  gross={Math.round(Number(a.priceFinal) * 100)}
                  club={a.club}
                  after={load}
                />
              </article>
            ))}
            {!visible.length && (
              <p className="box">
                {appts.length
                  ? "No hay coincidencias. Cambia los filtros."
                  : "Sin citas para este día."}
              </p>
            )}
          </DaySwipe>
        </>
      )}
    </div>
  );
}
