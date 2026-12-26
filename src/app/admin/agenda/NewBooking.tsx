"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CalendarPlus,
  CalendarDays,
  X,
  Clock3,
  Scissors,
  UserRound,
  Sun,
  Sunset,
  ChevronLeft,
  ChevronRight,
  Phone,
} from "lucide-react";
import { addDays, format } from "date-fns";
const zone = "America/Lima";
export const limaDate = (d = new Date()) =>
  d.toLocaleDateString("sv-SE", { timeZone: zone });
export const limaTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("es-PE", {
    timeZone: zone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
type Team = { id: string; displayName: string; active: boolean };
type Service = { id: string; name: string; price: string; durationMin: number };
type Slot = { start: string; end: string };
const money = (s: Service) => "S/ " + Number(s.price).toFixed(2);
const days = (date: string, n: number) =>
  addDays(new Date(date + "T12:00:00"), n);
const shift = (date: string, n: number) => format(days(date, n), "yyyy-MM-dd");
const short = (date: string) =>
  days(date, 0).toLocaleDateString("es-PE", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
async function list<T>(url: string, signal: AbortSignal): Promise<T[]> {
  const r = await fetch("/api/admin/" + url, { signal, cache: "no-store" });
  if (!r.ok) throw Error();
  const rows = await r.json();
  if (!Array.isArray(rows)) throw Error();
  return rows;
}
export default function NewBooking({
  day,
  done,
}: {
  day: string;
  done: (date: string, message: string) => void;
}) {
  const modal = useRef<HTMLDialogElement>(null),
    body = useRef<HTMLDivElement>(null);
  const [open, show] = useState(false),
    [step, go] = useState(0),
    [date, setDate] = useState(""),
    [first, setFirst] = useState("");
  const [team, setTeam] = useState<Team[]>([]),
    [services, setServices] = useState<Service[]>([]);
  const [barberId, barber] = useState(""),
    [serviceId, service] = useState(""),
    [startAt, time] = useState("");
  const [customerName, name] = useState(""),
    [customerWhatsapp, phone] = useState("");
  const [loading, load] = useState(true),
    [failure, fail] = useState(false),
    [retry, refresh] = useState(0);
  const [saving, save] = useState(false),
    [error, warn] = useState("");
  const [result, setResult] = useState<{ key: string; slots?: Slot[] }>();
  const person = team.find((b) => b.id === barberId),
    cut = services.find((s) => s.id === serviceId);
  const key =
    new URLSearchParams({ barberId, serviceId, date }).toString() +
    "&v=" +
    retry;
  const ready = result?.key === key,
    slots = ready ? result.slots : undefined;
  const selected = slots?.find((s) => s.start === startAt);
  const today = limaDate();
  useEffect(() => {
    function hash() {
      if (location.hash === "#nueva") show(true);
    }
    hash();
    window.addEventListener("hashchange", hash);
    return () => window.removeEventListener("hashchange", hash);
  }, []);
  useEffect(() => {
    if (!open) return;
    modal.current?.showModal();
    const c = new AbortController();
    Promise.all([
      list<Team>("barbers", c.signal),
      list<Service>("services", c.signal),
    ])
      .then(([staff, menu]) => {
        if (c.signal.aborted) return;
        const active = staff.filter((b) => b.active);
        setTeam(active);
        setServices(menu);
        if (active.length === 1) barber(active[0].id);
        if (menu.length === 1) service(menu[0].id);
        load(false);
      })
      .catch(() => {
        if (!c.signal.aborted) {
          load(false);
          fail(true);
        }
      });
    return () => c.abort();
  }, [open, retry]);
  useEffect(() => {
    if (!open || !date || !person || !cut) return;
    const c = new AbortController();
    list<Slot>("availability?" + key, c.signal)
      .then((slots) => {
        if (!c.signal.aborted) setResult({ key, slots });
      })
      .catch(() => {
        if (!c.signal.aborted) setResult({ key });
      });
    return () => c.abort();
  }, [key, open, date, person, cut]);
  useEffect(() => {
    if (open) {
      body.current?.scrollTo(0, 0);
      body.current?.focus({ preventScroll: true });
    }
  }, [step, open]);
  function choose(d: string) {
    setDate(d);
    time("");
    warn("");
  }
  function pageDays(n: number) {
    const d = shift(first, n) < today ? today : shift(first, n);
    setFirst(d);
    choose(d);
  }
  function move(n: number) {
    warn("");
    if (n === 1 && !date) {
      const d = day < today ? today : day;
      choose(d);
      setFirst(d);
    }
    go(n);
  }
  function close() {
    modal.current?.close();
    show(false);
    if (location.hash === "#nueva")
      history.replaceState(
        history.state,
        "",
        location.pathname + location.search,
      );
    go(0);
    load(true);
    fail(false);
    warn("");
    setDate("");
    time("");
    setResult(undefined);
    barber("");
    service("");
    name("");
    phone("");
  }
  async function create() {
    if (saving || !selected || !person || !cut) return;
    const number = customerWhatsapp.replace(/[\s().-]/g, "");
    if (customerName.trim().length < 2 || !/^\+?[1-9]\d{5,14}$/.test(number)) {
      warn("Escribe el nombre y un número de WhatsApp de 6 a 15 dígitos.");
      return;
    }
    save(true);
    warn("");
    try {
      const r = await fetch("/api/admin/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          barberId,
          serviceId,
          startAt,
          customerName: customerName.trim(),
          customerWhatsapp: number,
        }),
      });
      if (r.status === 409) {
        time("");
        refresh((v) => v + 1);
        go(1);
        warn("Ese horario ya no está disponible. Elige otra hora.");
        return;
      }
      if (!r.ok) {
        warn(
          r.status === 401
            ? "Inicia sesión de nuevo."
            : "No se pudo crear la cita. Revisa los datos.",
        );
        return;
      }
      done(
        date,
        "Cita confirmada · " +
          customerName.trim() +
          " · " +
          short(date) +
          " · " +
          limaTime(startAt),
      );
      close();
    } catch {
      warn(
        "Comprueba la agenda antes de volver a intentar. Se perdió la conexión.",
      );
    } finally {
      save(false);
    }
  }
  const retryBtn = (
    <button
      type="button"
      onClick={() => {
        fail(false);
        refresh((v) => v + 1);
      }}
    >
      Reintentar
    </button>
  );
  return (
    <>
      <button className="gold" onClick={() => show(true)}>
        <CalendarPlus size={18} />
        Nueva cita
      </button>
      <dialog
        ref={modal}
        className="newVisit"
        aria-labelledby="visitTitle"
        onCancel={(e) => {
          e.preventDefault();
          if (!saving) close();
        }}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (step === 2) void create();
            else if (person && cut && (step === 0 || selected)) move(step + 1);
          }}
        >
          <header>
            <div>
              <small>AGENDA / RESERVAS</small>
              <h2 id="visitTitle">Nueva cita</h2>
            </div>
            <button
              type="button"
              aria-label="Cerrar"
              disabled={saving}
              onClick={close}
            >
              <X />
            </button>
          </header>
          <div
            className="visitSteps"
            role="group"
            aria-label="Pasos de nueva cita"
          >
            {["Servicio", "Horario", "Cliente"].map((title, i) => (
              <button
                key={title}
                type="button"
                aria-current={step === i ? "step" : undefined}
                disabled={saving || i > step}
                onClick={() => move(i)}
              >
                <b>{i < step ? <Check size={15} /> : "0" + (i + 1)}</b>
                {title}
              </button>
            ))}
          </div>
          <div className="visitContent" key={step} ref={body} tabIndex={-1}>
            {step === 0 &&
              (loading ? (
                <p role="status">Cargando equipo y servicios…</p>
              ) : failure ? (
                <p role="alert">No se pudo cargar el catálogo. {retryBtn}</p>
              ) : (
                <div className="visitGrid">
                  <section>
                    <h3>
                      <UserRound />
                      Barbero
                    </h3>
                    {team.map((b, i) => (
                      <button
                        className="visitOption"
                        key={b.id}
                        type="button"
                        aria-pressed={person === b}
                        onClick={() => {
                          barber(b.id);
                          time("");
                        }}
                      >
                        <span className={"monogram tone" + (i % 3)}>
                          {b.displayName
                            .split(/\s+/)
                            .slice(0, 2)
                            .map((w) => w[0])
                            .join("")
                            .toUpperCase()}
                        </span>
                        <strong>{b.displayName}</strong>
                        <i />
                      </button>
                    ))}
                    {!team.length && (
                      <p>No hay barberos activos. Revisa el equipo.</p>
                    )}
                  </section>
                  <section>
                    <h3>
                      <Scissors />
                      Servicio
                    </h3>
                    {services.map((s) => (
                      <button
                        className="visitOption"
                        key={s.id}
                        type="button"
                        aria-pressed={cut === s}
                        onClick={() => {
                          service(s.id);
                          time("");
                        }}
                      >
                        <strong>
                          {s.name}
                          <small>
                            <Clock3 size={13} />
                            {s.durationMin} min
                          </small>
                        </strong>
                        <span>{money(s)}</span>
                        <i />
                      </button>
                    ))}
                    {!services.length && (
                      <p>Agrega un servicio al catálogo para continuar.</p>
                    )}
                  </section>
                </div>
              ))}
            {step !== 0 && person && cut && (
              <div className="visitSummary">
                <strong>
                  {person.displayName} · {cut.name}
                </strong>
                <span>
                  {cut.durationMin} min · {money(cut)}
                </span>
              </div>
            )}
            {step === 1 && first && (
              <>
                <div className="visitMonth">
                  <button
                    type="button"
                    aria-label="Días anteriores"
                    disabled={first <= today}
                    onClick={() => pageDays(-5)}
                  >
                    <ChevronLeft />
                  </button>
                  <label>
                    <CalendarDays size={18} />
                    {days(first, 0).toLocaleDateString("es-PE", {
                      month: "long",
                      year: "numeric",
                    })}
                    <input
                      aria-label="Elegir fecha"
                      onClick={(e) => {
                        try {
                          e.currentTarget.showPicker?.();
                        } catch {
                          /* El selector nativo sigue disponible */
                        }
                      }}
                      type="date"
                      min={today}
                      value={date}
                      onChange={(e) => {
                        const d = e.target.value;
                        if (d && d >= today && d.length === 10) {
                          choose(d);
                          setFirst(d);
                        }
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    aria-label="Días siguientes"
                    onClick={() => pageDays(5)}
                  >
                    <ChevronRight />
                  </button>
                </div>
                <div className="visitDays">
                  {Array.from({ length: 5 }, (_, i) => {
                    const d = shift(first, i);
                    return (
                      <button
                        key={d}
                        type="button"
                        aria-label={short(d)}
                        aria-pressed={d === date}
                        onClick={() => choose(d)}
                      >
                        {d === today
                          ? "Hoy"
                          : days(d, 0).toLocaleDateString("es-PE", {
                              weekday: "short",
                            })}
                        <strong>{d.slice(-2)}</strong>
                      </button>
                    );
                  })}
                </div>
                <h3>
                  <Clock3 />
                  Horas libres · {short(date)}
                  <small>Lima</small>
                </h3>
                {!ready ? (
                  <p role="status">Consultando horarios…</p>
                ) : !slots ? (
                  <p role="alert">No se cargaron las horas. {retryBtn}</p>
                ) : !slots.length ? (
                  <p>
                    No quedan horas para este día.{" "}
                    <button
                      type="button"
                      onClick={() => {
                        const d = shift(date, 1);
                        choose(d);
                        setFirst(d);
                      }}
                    >
                      Ver día siguiente →
                    </button>
                  </p>
                ) : (
                  [0, 1].map((part) => {
                    const items = slots.filter((s) =>
                      Number(limaTime(s.start).slice(0, 2)) >= 12
                        ? part === 1
                        : part === 0,
                    );
                    return (
                      items.length > 0 && (
                        <div key={part}>
                          <small>
                            {part ? <Sunset size={16} /> : <Sun size={16} />}
                            {part ? "Tarde" : "Mañana"}
                          </small>
                          <div className="visitHours">
                            {items.map((s) => (
                              <button
                                type="button"
                                key={s.start}
                                aria-pressed={s.start === startAt}
                                onClick={() => {
                                  time(s.start);
                                  warn("");
                                }}
                              >
                                {limaTime(s.start)}
                              </button>
                            ))}
                          </div>
                        </div>
                      )
                    );
                  })
                )}
              </>
            )}
            {step === 2 && selected && (
              <>
                <div className="visitWhen">
                  <CalendarDays />
                  {short(date)} · {limaTime(startAt)} – {limaTime(selected.end)}
                </div>
                <div className="visitGrid">
                  <label>
                    <UserRound />
                    Nombre del cliente
                    <input
                      required
                      minLength={2}
                      maxLength={100}
                      autoComplete="off"
                      placeholder="Nombre y apellido"
                      value={customerName}
                      onChange={(e) => name(e.target.value)}
                    />
                  </label>
                  <label>
                    <Phone />
                    WhatsApp
                    <input
                      type="tel"
                      autoComplete="off"
                      required
                      maxLength={32}
                      placeholder="+51 900 000 000"
                      value={customerWhatsapp}
                      onChange={(e) => phone(e.target.value)}
                    />
                  </label>
                </div>
              </>
            )}
          </div>
          {error && (
            <p role="alert" className="visitError">
              {error}
            </p>
          )}
          <footer>
            {step > 0 ? (
              <button
                type="button"
                onClick={() => move(step - 1)}
                disabled={saving}
              >
                <ArrowLeft size={17} />
                Atrás
              </button>
            ) : (
              <span>{cut ? money(cut) : "Elige un servicio"}</span>
            )}
            <button
              type="submit"
              disabled={
                saving ||
                loading ||
                failure ||
                !person ||
                !cut ||
                (step > 0 && !selected)
              }
            >
              {saving
                ? "Guardando…"
                : step === 2
                  ? "Crear cita"
                  : step === 1
                    ? "Continuar"
                    : "Ver horarios"}
              {step === 2 ? <Check size={18} /> : <ArrowRight size={18} />}
            </button>
          </footer>
        </form>
      </dialog>
    </>
  );
}
