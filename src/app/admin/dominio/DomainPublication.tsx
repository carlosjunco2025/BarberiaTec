"use client";

import { useState, useSyncExternalStore } from "react";
import { QRCodeSVG } from "qrcode.react";

const subscribe = () => () => {};
const origin = () => window.location.origin;
const serverOrigin = () => "";

export default function DomainPublication({ slug, publishedAt, maintenanceMode }: {
  slug: string; publishedAt: string | null; maintenanceMode: boolean;
}) {
  const base = useSyncExternalStore(subscribe, origin, serverOrigin);
  const path = "/" + encodeURIComponent(slug);
  const url = base + path;
  const [message, setMessage] = useState("");
  const [paused, setPaused] = useState(maintenanceMode);
  const [saving, setSaving] = useState(false);

  async function changeMode() {
    if (!confirm(paused ? "¿Reactivar la página y las reservas en línea?" :
      "¿Poner la página en mantenimiento y pausar nuevas reservas en línea?")) return;
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/publicacion", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ maintenanceMode: !paused }),
      });
      const result = await response.json();
      if (!response.ok || typeof result.maintenanceMode !== "boolean") throw Error();
      setPaused(result.maintenanceMode);
      setMessage(result.maintenanceMode ? "Mantenimiento activado." : "Página reactivada.");
    } catch {
      setMessage("No se pudo confirmar el cambio. Recarga para consultar el estado actual.");
    } finally { setSaving(false); }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.origin + path);
      setMessage("Enlace copiado.");
    } catch {
      setMessage("No se pudo copiar automáticamente. Selecciona el enlace y cópialo.");
    }
  }

  return (
    <section className="box">
      <h1>Dominio y publicación</h1>
      <p>Esta es la dirección pública de tu barbería en Trimly.</p>
      <label>
        Dirección pública
        <input readOnly value={url} onFocus={(event) => event.currentTarget.select()} />
      </label>
      <div>
        <button type="button" onClick={() => void copy()}>Copiar enlace</button>{" "}
        <a href={path} target="_blank" rel="noreferrer">Abrir página pública</a>
      </div>
      {message && <p role="status">{message}</p>}
      {base && <QRCodeSVG value={url} size={160} title="Código QR de la página pública" />}
      <p>Última publicación registrada{" "}
        {publishedAt
          ? <time dateTime={publishedAt}>{new Date(publishedAt).toLocaleString("es-PE", { timeZone: "America/Lima" })}</time>
          : "sin fecha registrada"}.
      </p>
      <h2>Estado de la página</h2>
      <p>{paused ? "En mantenimiento" : "Activa"}. Las citas existentes siguen disponibles.</p>
      <button type="button" disabled={saving} onClick={() => void changeMode()}>
        {paused ? "Reactivar página" : "Activar mantenimiento"}
      </button>
      <h2>Dominio propio</h2>
      <p>La conexión de dominios propios aún no está disponible en esta instalación.</p>
    </section>
  );
}
