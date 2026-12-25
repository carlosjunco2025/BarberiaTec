"use client";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState, useRef } from "react";
import { AppointmentActions } from "../controls";
import { ChevronLeft, ChevronRight, CalendarPlus, Search } from "lucide-react";
import { addDays, format } from "date-fns";
const labels: Record<string, string> = {
  PENDING: "Pendiente",
  CONFIRMED: "Confirmada",
  COMPLETED: "Cobrada",
  CANCELLED: "Cancelada",
  NO_SHOW: "No asistió",
};

type Appt = {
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
type Barber = { active: boolean; id: string; displayName: string };
type Service = { id: string; name: string };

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
      : format(new Date(), "yyyy-MM-dd"),
  );
  const [filter, setFilter] = useState("");
  const [query, setQuery] = useState("");
  const [loaded, setLoaded] = useState("");
  const [failed, setFailed] = useState("");
  const [appts, setAppts] = useState<Appt[]>([]);
  const [barbers, setBarbers] = useState<Barber[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [form, setForm] = useState({
    barberId: "",
    serviceId: "",
    startAt: "",
    customerName: "",
    customerWhatsapp: "",
  });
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
    return () => pending.current?.abort();
  }, [load]);
  useEffect(() => {
    fetch("/api/admin/barbers")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d)) setBarbers(d.filter((b: Barber) => b.active));
      });
    fetch("/api/admin/services")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d)) setServices(d);
      });
  }, []);

  async function createAppt() {
    setMsg("");
    if (
      !form.barberId ||
      !form.serviceId ||
      !form.startAt ||
      !form.customerName ||
      !form.customerWhatsapp
    ) {
      setMsg("Completa todos los campos");
      return;
    }
    const res = await fetch("/api/admin/appointments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        startAt: new Date(form.startAt).toISOString(),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || "Error");
      return;
    }
    setMsg("Cita creada");
    setForm({
      barberId: "",
      serviceId: "",
      startAt: "",
      customerName: "",
      customerWhatsapp: "",
    });
    const bookedDate = form.startAt.slice(0, 10);
    setQuery("");
    setFilter("");
    if (date === bookedDate) load();
    else setDate(bookedDate);
  }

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
        <a className="gold" href="#nueva">
          <CalendarPlus size={17} />
          Nueva cita
        </a>
      </header>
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
          <button onClick={() => setDate(format(new Date(), "yyyy-MM-dd"))}>
            Hoy
          </button>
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
          <div className="mb-6">
            {visible.map((a) => (
              <article className="booking" data-status={a.status} key={a.id}>
                <div className="booking-info" data-state={a.status}>
                  <time dateTime={a.startAt}>
                    {format(new Date(a.startAt), "HH:mm")}
                  </time>
                  <div>
                    <strong>{a.customer.name}</strong>
                    <small>
                      {a.service.name} · {a.barber.displayName}
                    </small>
                  </div>
                  <span className={"badge " + a.status}>
                    {labels[a.status]}
                  </span>
                  <b>S/ {Number(a.priceFinal).toFixed(2)}</b>
                </div>
                {["PENDING", "CONFIRMED"].includes(a.status) &&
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
                            format(
                              new Date(a.startAt),
                              "dd/MM/yyyy 'a las' HH:mm",
                            ) +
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
                <AppointmentActions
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
          </div>
        </>
      )}
      <div id="nueva" className="box space-y-3">
        <h2>Nueva cita</h2>
        {msg && <p className="text-sm text-[var(--accent)]">{msg}</p>}
        <select
          aria-label="Barbero"
          value={form.barberId}
          onChange={(e) => setForm({ ...form, barberId: e.target.value })}
          className="w-full p-2 rounded bg-[var(--bg)] border border-[var(--border)]"
        >
          <option value="">Barbero...</option>
          {barbers.map((b) => (
            <option key={b.id} value={b.id}>
              {b.displayName}
            </option>
          ))}
        </select>
        <select
          aria-label="Servicio"
          value={form.serviceId}
          onChange={(e) => setForm({ ...form, serviceId: e.target.value })}
          className="w-full p-2 rounded bg-[var(--bg)] border border-[var(--border)]"
        >
          <option value="">Servicio...</option>
          {services.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <input
          aria-label="Fecha y hora de la cita"
          type="datetime-local"
          value={form.startAt}
          onChange={(e) => setForm({ ...form, startAt: e.target.value })}
          className="w-full p-2 rounded bg-[var(--bg)] border border-[var(--border)]"
        />
        <input
          aria-label="Nombre del cliente"
          placeholder="Nombre del cliente"
          value={form.customerName}
          onChange={(e) => setForm({ ...form, customerName: e.target.value })}
          className="w-full p-2 rounded bg-[var(--bg)] border border-[var(--border)]"
        />
        <input
          aria-label="WhatsApp"
          placeholder="WhatsApp"
          value={form.customerWhatsapp}
          onChange={(e) =>
            setForm({ ...form, customerWhatsapp: e.target.value })
          }
          className="w-full p-2 rounded bg-[var(--bg)] border border-[var(--border)]"
        />
        <button
          onClick={createAppt}
          className="bg-[var(--accent)] text-black px-4 py-2 rounded-lg font-medium"
        >
          Crear cita
        </button>
      </div>
    </div>
  );
}
