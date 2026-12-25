"use client";
import { useState } from "react";
import { kinds, type Notice } from "@/lib/notices";
import { useNotices } from "../Notices";
import {
  AlarmClock,
  ClipboardCheck,
  CalendarCheck,
  Clock,
  MessageCircle,
  Ban,
  CalendarPlus,
  PackageOpen,
  RefreshCw,
  ArrowUpRight,
  CheckCheck,
} from "lucide-react";
import "../diseno/editor.css";
const groups = { all: "Todos", unread: "Sin leer", ...kinds };
export default function Center() {
  const { items, error, refresh, desktop, toggle } = useNotices();
  const [filter, select] = useState<keyof typeof groups>("all"),
    [busy, lock] = useState(false),
    [failed, fail] = useState(false);
  const list = items ?? [],
    unread = list.filter((n) => !n.read);
  const visible =
    filter === "all"
      ? list
      : filter === "unread"
        ? unread
        : list.filter((n) => n.kind === filter);
  async function mark(rows: Notice[], read: boolean) {
    lock(true);
    fail(false);
    try {
      for (let i = 0; i < rows.length; i += 150) {
        const r = await fetch("/api/admin/avisos", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            keys: rows.slice(i, i + 150).map((n) => n.key),
            read,
          }),
        });
        if (!r.ok) throw Error();
      }
    } catch {
      fail(true);
    } finally {
      refresh();
      lock(false);
    }
  }
  return (
    <div className="nc">
      <h1>Notificaciones</h1>
      <p>
        Citas próximas, asistencia por revisar y hasta 200 reservas activas o
        canceladas de los últimos 30 días. Actualización cada 30 segundos.
      </p>
      <div className="notice-options">
        <button
          onClick={toggle}
          disabled={desktop === "blocked" || desktop === "unavailable"}
          aria-pressed={desktop === "on"}
        >
          {desktop === "on"
            ? "Desactivar avisos de escritorio"
            : desktop === "blocked"
              ? "Permiso bloqueado"
              : desktop === "unavailable"
                ? "Avisos de escritorio no disponibles"
                : "Activar avisos de escritorio"}
        </button>
        <p>
          Solo con el panel abierto en este navegador. Los mensajes de WhatsApp
          se revisan antes de enviar.
        </p>
      </div>
      <div className="ed-toolbar">
        <strong aria-live="polite">
          {items ? unread.length + " sin leer" : "Consultando avisos…"}
        </strong>
        <div className="ed-row">
          <button onClick={refresh}>
            <RefreshCw size={15} />
            Actualizar
          </button>
          <button
            disabled={busy || !unread.length}
            onClick={() => mark(unread, true)}
          >
            <CheckCheck size={17} />
            Marcar todas como leídas
          </button>
        </div>
      </div>
      <div className="ed-tabs">
        {(Object.keys(groups) as (keyof typeof groups)[])
          .filter(
            (key) =>
              key !== "stock" ||
              key === filter ||
              list.some((item) => item.kind === "stock"),
          )
          .map((key) => (
            <button
              key={key}
              aria-pressed={key === filter}
              onClick={() => select(key)}
            >
              {groups[key]}
            </button>
          ))}
      </div>
      {(error || failed) && (
        <p role="alert">No se pudo actualizar. Vuelve a intentarlo.</p>
      )}
      {items && !visible.length && (
        <div className="box">No hay avisos en esta sección.</div>
      )}
      {visible.map((n) => {
        const Icon = {
          pending: Clock,
          review: ClipboardCheck,
          confirmed: CalendarCheck,
          reminder: AlarmClock,
          stock: PackageOpen,
          cancel: Ban,
          booking: CalendarPlus,
        }[n.kind];
        return (
          <article
            key={n.key}
            className="notice-row"
            data-read={n.read}
            data-kind={n.kind}
          >
            <Icon size={21} />
            <div>
              <small>
                {kinds[n.kind]} ·{" "}
                {new Date(n.time).toLocaleString("es-PE", {
                  timeZone: "America/Lima",
                  day: "numeric",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
                {!n.read && " · Sin leer"}
              </small>
              <h3>{n.title}</h3>
              <p>{n.detail}</p>
            </div>
            <div className="ed-row">
              {n.whatsapp && (
                <a href={n.whatsapp} rel="noreferrer" target="_blank">
                  <MessageCircle size={16} />
                  Preparar WhatsApp
                </a>
              )}
              <button disabled={busy} onClick={() => mark([n], !n.read)}>
                {n.read ? "Marcar sin leer" : "Marcar como leída"}
              </button>
              <a href={n.href}>
                {n.kind === "stock" ? "Inventario" : "Agenda"}{" "}
                <ArrowUpRight size={14} />
              </a>
            </div>
          </article>
        );
      })}
    </div>
  );
}
