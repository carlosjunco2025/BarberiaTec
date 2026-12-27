"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { ticketLabels, type Ticket } from "@/lib/walk";
import "./walk.css";

async function post(data: object) {
  const response = await fetch("/api/cola", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(10000),
  });
  const body = await response.json();
  if (!response.ok) throw Error(body.error);
  return body;
}
const message = (e: unknown) =>
  e instanceof Error ? e.message : "Comprueba tu conexión.";
const number = (n: number) => "#" + String(n).padStart(2, "0");
export function Desk({
  rows,
  chairs,
  next,
  owner,
  open,
  link,
  services,
}: {
  rows: (Ticket & { eta?: number })[];
  chairs: number;
  next: number;
  owner: boolean;
  open: boolean;
  link: string;
  services: number;
}) {
  const router = useRouter(),
    svg = useRef<SVGSVGElement>(null);
  const [busy, set] = useState(false),
    [msg, show] = useState("");
  useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden) router.refresh();
    }, 15000);
    return () => clearInterval(timer);
  }, [router]);
  async function act(action: string, id?: string, chairs?: number) {
    if (busy) return;
    if (
      action === "rotate" &&
      !confirm("¿Invalidar el QR anterior? Los turnos actuales se conservan.")
    )
      return;
    set(true);
    show("");
    try {
      await post({ action, id, chairs });
      router.refresh();
    } catch (e) {
      show(message(e));
    } finally {
      set(false);
    }
  }
  const waiting = rows.filter((t) => t.state === "waiting"),
    called = rows.filter((t) => t.state === "called");
  function download() {
    if (!svg.current) return;
    const a = document.createElement("a");
    a.href =
      "data:image/svg+xml;charset=utf-8," +
      encodeURIComponent(new XMLSerializer().serializeToString(svg.current));
    a.download = "turnos-sin-cita.svg";
    a.click();
  }
  return (
    <section className="walk">
      <small>RECEPCIÓN / HOY EN LIMA</small>
      <h1>Turnos sin cita</h1>
      <div className="walkGrid">
        <div>
          <article>
            <div className="walkRow">
              <b>{open ? "Cola abierta" : "Cola cerrada"}</b>
              <button disabled={busy} onClick={() => router.refresh()}>
                Actualizar
              </button>
            </div>
            <p>
              {called.length} de {chairs} {chairs === 1 ? "silla" : "sillas"} en
              uso · {waiting.length} en espera ·{" "}
              {rows.filter((t) => t.state === "done").length} atendidos
            </p>
            <button
              className="walkMain"
              disabled={busy || !waiting.length || called.length >= chairs}
              onClick={() => act("call", waiting[0].id)}
            >
              {called.length >= chairs
                ? "Sillas ocupadas"
                : "Llamar siguiente " +
                  (waiting[0] ? number(waiting[0].number) : "")}
            </button>
            <p role="status">{msg}</p>
            {[...called, ...waiting].map((t) => (
              <div key={t.id} className="walkLine">
                <div>
                  <strong>
                    {number(t.number)} · {t.service}
                  </strong>
                  <p>
                    {t.duration} min ·{" "}
                    {t.state === "called"
                      ? "En atención"
                      : t.eta
                        ? "Espera ≈ " + t.eta + " min"
                        : "Listo para llamar"}
                  </p>
                </div>
                <div className="walkRow">
                  {t.state === "called" && (
                    <button disabled={busy} onClick={() => act("finish", t.id)}>
                      Marcar atendido
                    </button>
                  )}
                  <button
                    disabled={busy}
                    onClick={() => {
                      if (confirm("¿Retirar " + number(t.number) + "?"))
                        void act("leave", t.id);
                    }}
                  >
                    Retirar
                  </button>
                </div>
              </div>
            ))}
            {!waiting.length && !called.length && (
              <p>No hay turnos pendientes.</p>
            )}
          </article>
          <p>
            Actualización cada 15 segundos. Al cerrar se detienen las altas. Los
            turnos terminan al cambiar el día en Lima. Comprueba la agenda antes
            de llamar. Registra el cobro en Caja por separado.
          </p>
        </div>
        <article>
          <small>ESPERA PARA UN NUEVO TURNO</small>
          <h2>{next ? "≈ " + next + " min" : "Sin espera estimada"}</h2>
          {owner && (
            <label>
              Sillas para turnos sin cita
              <select
                value={chairs}
                disabled={busy}
                onChange={(e) =>
                  act("capacity", undefined, Number(e.target.value))
                }
              >
                {Array.from({ length: 30 }, (_, i) => (
                  <option key={i}>{i + 1}</option>
                ))}
              </select>
            </label>
          )}
          <h2>QR de recepción</h2>
          {!services && <p>Publica un servicio para poder recibir clientes.</p>}
          {owner && (
            <button
              disabled={busy || (!open && !services)}
              onClick={() => act(open ? "close" : "open")}
            >
              {open ? "Cerrar cola" : "Abrir cola"}
            </button>
          )}
          {!link && !owner && (
            <p>El propietario puede habilitar esta función.</p>
          )}
          {link && (
            <>
              <QRCodeSVG
                title="Turnos sin cita"
                ref={svg}
                value={link}
                size={200}
                marginSize={4}
              />
              <a target="_blank" rel="noreferrer" href={link}>
                Ver como cliente ↗
              </a>
              <p>
                {/^http:\/\/(localhost|127\.0\.0\.1)/.test(link)
                  ? "Este QR solo funciona en este ordenador. "
                  : ""}
                Exponlo solo en recepción. Quien tenga el enlace podrá pedir
                turno.
              </p>
              <div className="walkRow">
                <button onClick={download}>Descargar QR</button>
                {owner && (
                  <button disabled={busy} onClick={() => act("rotate")}>
                    Renovar QR
                  </button>
                )}
              </div>
            </>
          )}
        </article>
      </div>
    </section>
  );
}
type Snapshot = {
  scanned: boolean;
  open: boolean;
  ticket: Ticket | null;
  ahead: number;
  eta: number;
};
export function Guest({
  slug,
  name,
  services,
}: {
  slug: string;
  name: string;
  services: { id: string; label: string }[];
}) {
  const [info, update] = useState<Snapshot | null>(null),
    [msg, show] = useState(""),
    [busy, set] = useState(false);
  const code = useRef(""),
    token = useRef(""),
    running = useRef(false);
  const refresh = useCallback(
    async (action = "status", service?: string, id?: string) => {
      if (running.current) return;
      running.current = true;
      set(action !== "status");
      try {
        const key = "bt-queue-" + slug;
        token.current = localStorage.getItem(key) || crypto.randomUUID();
        localStorage.setItem(key, token.current);
        const base = { slug, token: token.current };
        if (action !== "status")
          await post({
            ...base,
            action,
            id,
            service,
            code: action === "join" ? code.current : undefined,
          });
        update({
          ...(await post({ ...base, action: "status" })),
          scanned: !!code.current,
        });
        show("");
      } catch (e) {
        show(message(e));
      } finally {
        running.current = false;
        set(false);
      }
    },
    [slug],
  );
  useEffect(() => {
    const read = () => {
      code.current = window.location.hash.slice(1);
      void refresh();
    };
    read();
    window.addEventListener("hashchange", read);
    document.addEventListener("visibilitychange", read);
    const timer = setInterval(() => {
      if (!document.hidden) void refresh();
    }, 15000);
    return () => {
      clearInterval(timer);
      window.removeEventListener("hashchange", read);
      document.removeEventListener("visibilitychange", read);
    };
  }, [refresh]);
  const t = info?.ticket,
    active = t && ["waiting", "called"].includes(t.state);
  const [sound, enable] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  const stage =
    t?.state === "called"
      ? "Pasa a recepción"
      : t?.state === "waiting" && info && info.eta <= 5
        ? "Prepárate para tu turno"
        : "";
  useEffect(
    () => () => {
      void audio.current?.close();
    },
    [],
  );
  useEffect(() => {
    const ctx = audio.current;
    if (!stage || !sound || !ctx) return;
    const osc = ctx.createOscillator(),
      gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    gain.gain.value = 0.1;
    osc.frequency.value = 660;
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.15);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.7);
    osc.start();
    osc.stop(ctx.currentTime + 0.7);
  }, [stage, sound, t?.id]);
  return (
    <section className="walk walkGuest">
      <small>{name}</small>
      <h1>Turnos sin cita</h1>
      <article aria-live="polite">
        {!info && !msg && <p>Consultando la cola…</p>}
        {t && (
          <>
            <strong className="walkTicket">{number(t.number)}</strong>
            <h2>{stage || ticketLabels[t.state]}</h2>
            <p>
              {t.service} · {t.duration} min
            </p>
            {t.state === "waiting" && (
              <p>
                <span className="eta">
                  <b>{info.eta ? "≈ " + info.eta + " min" : "En breve"}</b>
                  Espera estimada
                </span>
                {info.ahead
                  ? "Turnos antes del tuyo · " + info.ahead
                  : "Eres el siguiente. Espera el llamado."}
              </p>
            )}
            {active && (
              <>
                <button
                  aria-pressed={sound}
                  disabled={busy}
                  onClick={async () => {
                    if (sound) {
                      enable(false);
                      return;
                    }
                    try {
                      const ctx = (audio.current ??= new AudioContext());
                      await ctx.resume();
                      enable(true);
                    } catch {
                      show("Sonido no disponible en este navegador.");
                    }
                  }}
                >
                  {sound ? "✓ Sonido activado" : "Activar aviso sonoro"}
                </button>
                <p>
                  Deja esta pantalla abierta. Te avisaremos cuando falten unos 5
                  minutos y al llamarte.
                </p>
              </>
            )}
            {active && (
              <button
                disabled={busy}
                onClick={() => {
                  if (confirm("¿Salir de la cola?"))
                    void refresh("leave", undefined, t.id);
                }}
              >
                Salir de la cola
              </button>
            )}
          </>
        )}
        {info &&
          !active &&
          (!info.open ? (
            <p>La cola está cerrada.</p>
          ) : !info.scanned ? (
            <p>Escanea el QR de recepción para pedir turno.</p>
          ) : !services.length ? (
            <p>Sin servicios disponibles.</p>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void refresh(
                  "join",
                  String(new FormData(e.currentTarget).get("service")),
                );
              }}
            >
              <label>
                <span className="eta">
                  <b>{info.eta ? "≈ " + info.eta + " min" : "Sin espera"}</b>
                  Espera estimada
                </span>
                Elige tu servicio
                <select name="service" required>
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </label>
              <button className="walkMain" disabled={busy}>
                Pedir turno
              </button>
            </form>
          ))}
        <p role="status">{msg}</p>
        <button disabled={busy} onClick={() => refresh()}>
          Actualizar
        </button>
      </article>
      <p>
        Conserva este navegador para ver tu número y el llamado. Se actualiza
        cada 15 segundos. El turno es para hoy, sin hora reservada.
      </p>
    </section>
  );
}
