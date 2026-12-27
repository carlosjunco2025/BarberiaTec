"use client";
import { useState, useRef } from "react";
import Link from "next/link";
import {
  ArrowUp,
  ArrowUpRight,
  Wallet,
  CalendarDays,
  Users,
  PackageOpen,
  History,
  ChartNoAxesColumn,
  Clock3,
  Scissors,
  RotateCcw,
  LoaderCircle,
} from "lucide-react";
import { followUp, type Answer } from "@/lib/assistant";
const prompts = [
  ["Caja", "¿Cuánto ingresó hoy?", Wallet],
  ["Disponibilidad", "¿Qué horarios libres hay mañana?", Clock3],
  ["Retorno", "Clientes inactivos 21 días", History],
  ["Equipo", "Rendimiento del equipo este mes", Users],
  ["Inventario", "¿Qué debo reponer?", PackageOpen],
  ["Agenda", "¿Cómo está la agenda hoy?", CalendarDays],
  ["Sin cita", "¿Cuántos esperan en la cola?", Scissors],
  ["Resumen", "Resumen de esta semana", ChartNoAxesColumn],
] as const;
type Entry = { q: string; query: string; a: Answer; time: string };
export default function Assistant() {
  const [items, update] = useState<Entry[]>([]),
    [question, write] = useState(""),
    [busy, set] = useState(""),
    [error, warn] = useState("");
  const current = items[0],
    input = useRef<HTMLInputElement>(null),
    panel = useRef<HTMLDivElement>(null);
  async function ask(value: string) {
    const q = value.trim();
    if (busy || q.length < 2) return;
    set(q);
    warn("");
    const last = current?.a.topic ?? undefined;
    const query = followUp(q, current?.query).replace(/ +/g, " ").trim();
    try {
      const res = await fetch("/api/admin/asistente", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question: query, last }),
        signal: AbortSignal.timeout(20000),
      });
      const data = await res.json();
      if (!res.ok) {
        warn(data.error || "Vuelve a iniciar sesión.");
        return;
      }
      update((prev) =>
        [
          {
            q,
            query,
            a: data,
            time: new Date().toLocaleTimeString("es-PE", {
              timeZone: "America/Lima",
              hour: "2-digit",
              minute: "2-digit",
              hour12: false,
            }),
          },
          ...prev,
        ].slice(0, 8),
      );
      write("");
      input.current?.blur();
      requestAnimationFrame(() =>
        panel.current?.scrollIntoView({ block: "nearest" }),
      );
    } catch {
      warn("No se pudo conectar. Comprueba tu conexión y vuelve a intentarlo.");
    } finally {
      set("");
    }
  }
  return (
    <div className="localAI">
      <header>
        <h1>Asistente</h1>
        <span>
          <i />
          Local
        </span>
        {current && (
          <button
            disabled={!!busy}
            aria-label="Limpiar conversación"
            title="Limpiar conversación"
            onClick={() => {
              update([]);
              write("");
              warn("");
            }}
          >
            <RotateCcw size={17} />
          </button>
        )}
      </header>
      <div className="aiGrid">
        <div>
          <div className="aiFront">
            <svg
              aria-hidden="true"
              viewBox="0 0 340 160"
              preserveAspectRatio="none"
            >
              {Array.from({ length: 23 }, (_, i) => (
                <path
                  key={i}
                  d={`M0 ${120 + i * 2} C150 ${200 - i * 6} 200 ${-90 + i * 7} 350 ${70 + i * 4}`}
                  stroke="currentColor"
                  strokeWidth=".8"
                  fill="none"
                />
              ))}
            </svg>
            <small>BARBERIATEC / CONSULTAS</small>
            <h2>{current ? "Sigue consultando" : "¿Cómo va tu barbería?"}</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void ask(question);
              }}
            >
              <input
                aria-label="Pregunta al asistente"
                ref={input}
                placeholder="Ej. ¿Cuánto vendimos hoy?"
                value={question}
                onChange={(e) => write(e.target.value)}
                maxLength={200}
                disabled={!!busy}
                autoComplete="off"
              />
              <button
                aria-label="Enviar pregunta"
                disabled={!!busy || question.trim().length < 2}
              >
                {busy ? <LoaderCircle size={21} /> : <ArrowUp size={22} />}
              </button>
            </form>
            <p>Solo lectura · Hora de Lima · Sin API externa</p>
          </div>
          {error && <p role="alert">{error}</p>}
          <div ref={panel} aria-live="polite" aria-busy={!!busy}>
            {busy ? (
              <p>Consultando… {busy}</p>
            ) : (
              current && (
                <article>
                  <div className="aiQuestion">
                    {current.q}
                    <time>{current.time}</time>
                  </div>
                  <small>{current.a.title}</small>
                  <h2>{current.a.value}</h2>
                  <p>{current.a.note}</p>
                  {current.a.rows.map(([key, value], i) => (
                    <div className="aiRow" key={i}>
                      <span>{key}</span>
                      <b>{value}</b>
                    </div>
                  ))}
                  <div className="aiLinks">
                    {current.a.links.map(([title, url]) => (
                      <Link key={url} href={url}>
                        {title}
                        <ArrowUpRight size={16} />
                      </Link>
                    ))}
                  </div>
                </article>
              )
            )}
          </div>
          {current && (
            <div className="aiChips">
              {current.a.suggestions.map((s) => (
                <button disabled={!!busy} key={s} onClick={() => ask(s)}>
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="aiTools">
          <h3>Consultas rápidas</h3>
          <div>
            {prompts.map(([label, q, Icon]) => (
              <button key={label} disabled={!!busy} onClick={() => ask(q)}>
                <Icon size={19} />
                {label}
              </button>
            ))}
          </div>
          <p>
            Pregunta por hoy, ayer, esta semana, este mes o una fecha como
            15/01/2027.
          </p>
          {items.length > 1 && (
            <>
              <h3>Consultas anteriores</h3>
              {items.slice(1).map((e, i) => (
                <button
                  className="aiHistory"
                  disabled={!!busy}
                  key={i}
                  onClick={() => update([e, ...items.filter((t) => t !== e)])}
                >
                  {e.q}
                  <time>{e.time}</time>
                </button>
              ))}
            </>
          )}
        </div>
      </div>
      <p>
        Interpreta preguntas con reglas locales. El historial se borra al salir
        de esta vista.
      </p>
    </div>
  );
}
