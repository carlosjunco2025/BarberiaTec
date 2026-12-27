"use client";
import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { Bell, X, CalendarClock } from "lucide-react";
import Link from "next/link";
export default function Personal({
  events,
  today,
  day,
  ownerKey,
}: {
  events: { title: string; detail: string; date: string; time: string }[];
  today: string;
  day: string;
  ownerKey: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    router = useRouter();
  const [msg, say] = useState(""),
    [busy, set] = useState(false),
    [read, mark] = useState("");
  const k = "bt-alert-" + ownerKey;
  const snapshot=events.map(e=>e.time+e.title.split(" · ")[0]).join("|")
  function seen() {
    try {
      const value = snapshot;
      sessionStorage.setItem(k, value);
      mark(value);
    } catch {}
  }
  return (
    <>
      <button
        className="bpBell"
        aria-label="Avisos y descansos"
        onClick={() => {
          dialog.current?.showModal();
          seen();
        }}
        ref={(node) => {
          if (node && !read)
            try {
              const time = sessionStorage.getItem(k);
              if (time) mark(time);
            } catch {}
        }}
      >
        <Bell size={19} />
        {events.length>0&&read!==snapshot && <i />}
      </button>
      <dialog ref={dialog} className="cutDialog" aria-label="Mis avisos">
        <div className="cutHead">
          <h2>Mis avisos</h2>
          <button
            aria-label="Cerrar avisos"
            onClick={() => dialog.current?.close()}
          >
            <X size={18} />
          </button>
        </div>
        <details className="bpLeave">
          <summary>
            <CalendarClock size={18} />
            Solicitar descanso
          </summary>
          <form
            className="cutFields"
            onSubmit={async (e) => {
              e.preventDefault();
              if (busy) return;
              const f = e.currentTarget;
              set(true);
              try {
                const r = await fetch("/api/barbero/descanso", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(Object.fromEntries(new FormData(f))),
                });
                if (!r.ok) {
                  say(
                    "Elige un horario futuro sin citas ni otras solicitudes.",
                  );
                  return;
                }
                f.reset();
                say("Solicitud enviada a gerencia.");
                router.refresh();
              } catch {
                say("Comprueba tu conexión.");
              } finally {
                set(false);
              }
            }}
          >
            <label>
              Día
              <input
                type="date"
                name="date"
                min={today}
                defaultValue={day > today ? day : today}
                required
              />
            </label>
            <label>
              Desde
              <input type="time" name="from" required />
            </label>
            <label>
              Hasta
              <input type="time" name="to" required />
            </label>
            <label>
              Motivo
              <input name="note" required maxLength={120} minLength={2} />
            </label>
            <button className="bpPrimary" disabled={busy}>
              Enviar solicitud
            </button>
          </form>
          <p role="status">{msg}</p>
        </details>
        {events.map((e, i) => (
          <Link
            className="bpEvent"
            key={i}
            href={"/barbero?date=" + e.date}
            onClick={() => dialog.current?.close()}
          >
            <strong>{e.title}</strong>
            <p>{e.detail}</p>
          </Link>
        ))}
        {!events.length && <p>No hay novedades.</p>}
      </dialog>
    </>
  );
}
