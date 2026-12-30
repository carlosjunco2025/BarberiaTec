"use client";

import { useState, useSyncExternalStore } from "react";
import { QRCodeSVG } from "qrcode.react";

const subscribe = () => () => {};
const origin = () => window.location.origin;
const serverOrigin = () => "";

export default function DomainPublication({ slug, publishedAt }: { slug: string; publishedAt: string | null }) {
  const base = useSyncExternalStore(subscribe, origin, serverOrigin);
  const path = "/" + encodeURIComponent(slug);
  const url = base + path;
  const [message, setMessage] = useState("");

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
      <h2>Dominio propio</h2>
      <p>La conexión de dominios propios aún no está disponible en esta instalación.</p>
    </section>
  );
}
