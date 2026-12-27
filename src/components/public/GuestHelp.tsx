"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  ChevronRight,
  MessageCircle,
  MessagesSquare,
  Sparkles,
  X,
} from "lucide-react";
import Link from "next/link";
import { publicReply, type Info, type Reply } from "@/lib/guest-help";
import "./guest-help.css";
const prompts = ["Precios", "Horarios", "Cupos de hoy", "Ubicación", "Mi cita"];
export function GuestHelp({
  shop,
  whatsapp,
}: {
  shop: Info;
  whatsapp: string | null;
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    log = useRef<HTMLDivElement>(null);
  const [history, save] = useState<{ q: string; a: Reply }[]>([]),
    [busy, set] = useState(false),
    [value, write] = useState("");
  const pending = useRef(false);
  useEffect(() => {
    const el = log.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [history, busy]);
  async function ask(text: string, pick?: Reply["choices"][number]) {
    const q = text.trim();
    if (!q || pending.current) return;
    pending.current = true;
    set(true);
    write("");
    let a: Reply;
    try {
      a = await publicReply(shop, q, history.at(-1)?.a, pick);
    } catch {
      a = {
        body: "No pude consultar el catálogo. Inténtalo de nuevo o contacta con la barbería.",
        choices: [{ label: "Contacto", url: "/" + shop.slug + "/contacto" }],
      };
    }
    save((h) => [...h, { q, a }].slice(-8));
    set(false);
    pending.current = false;
  }
  return (
    <>
      <button
        type="button"
        className="guestLauncher"
        aria-haspopup="dialog"
        aria-label="Abrir asistente de la barbería"
        title="¿Necesitas ayuda?"
        onClick={() => dialog.current?.showModal()}
      >
        <MessagesSquare size={24} />
        <span>Ayuda</span>
      </button>
      <dialog
        className="guestHelp"
        aria-label="Asistente de la barbería"
        ref={dialog}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
      >
        <div className="guestFrame">
          <header>
            <Sparkles size={22} />
            <div>
              <strong>{shop.name}</strong>
              <small>Asistente virtual</small>
            </div>
            <button
              type="button"
              aria-label="Cerrar asistente"
              onClick={() => dialog.current?.close()}
            >
              <X size={22} />
            </button>
          </header>
          <div className="guestLog" ref={log} role="log" aria-live="polite">
            <p>
              ¡Hola! ¿En qué te ayudo? Puedo consultar precios, horarios y citas
              disponibles.
            </p>
            {history.map(({ q, a }, i) => (
              <div key={i}>
                <p className="guestQuestion">{q}</p>
                <p>{a.body}</p>
                {i === history.length - 1 &&
                  a.choices.map((c, j) =>
                    c.url ? (
                      <Link
                        className="guestChoice"
                        key={j}
                        href={c.url}
                        onClick={() => dialog.current?.close()}
                      >
                        {c.label}
                        <ChevronRight size={16} />
                      </Link>
                    ) : (
                      <button
                        className="guestChoice"
                        key={j}
                        disabled={busy}
                        onClick={() => ask(c.label, c)}
                      >
                        {c.label}
                        <ChevronRight size={16} />
                      </button>
                    ),
                  )}
              </div>
            ))}
            {busy && <p>Consultando…</p>}
          </div>
          <div className="guestPrompts">
            {prompts.map((t) => (
              <button key={t} disabled={busy} onClick={() => ask(t)}>
                {t}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void ask(value);
            }}
          >
            <input
              aria-label="Tu pregunta"
              value={value}
              maxLength={180}
              onChange={(e) => write(e.target.value)}
              placeholder="Escribe tu pregunta…"
              autoComplete="off"
              disabled={busy}
            />
            <button aria-label="Preguntar" disabled={busy || !value.trim()}>
              <ArrowUp size={21} />
            </button>
          </form>
          <div className="guestFoot">
            {whatsapp ? (
              <a href={whatsapp} target="_blank" rel="noreferrer">
                <MessageCircle size={15} />
                WhatsApp
              </a>
            ) : (
              <Link
                href={"/" + shop.slug + "/contacto"}
                onClick={() => dialog.current?.close()}
              >
                Contacto
              </Link>
            )}
            <button
              disabled={busy || !history.length}
              onClick={() => {
                save([]);
                write("");
              }}
            >
              Limpiar chat
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
