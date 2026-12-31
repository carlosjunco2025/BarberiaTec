"use client";
import { useRef, useState } from "react";
import { Download, PackageCheck, X } from "lucide-react";
import type { Data } from "./Live";
import type { Site } from "@/lib/site";
import "./export.css";

export function Export({
  data,
  site,
  hours,
  disabled,
  dirty,
}: Data & { site: Site; disabled: boolean; dirty: boolean }) {
  const modal = useRef<HTMLDialogElement>(null);
  const [busy, lock] = useState(false),
    [reviews, include] = useState(false),
    [error, say] = useState(""),
    [file, done] = useState("");
  const services = data.services.length;
  function open() {
    done("");
    say("");
    include(false);
    modal.current?.showModal();
  }
  async function download() {
    if (busy) return;
    say("");
    lock(true);
    try {
      const { proposal, makeZip } = await import("@/lib/showcase");
      const bytes = await makeZip(proposal({ data, hours }, site, reviews));
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([new Uint8Array(bytes)], { type: "application/zip" }),
      );
      a.download = "Trimly-" + data.shop.slug + "-netlify.zip";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      done(a.download);
    } catch (e) {
      say(
        e instanceof Error &&
          !e.message.startsWith("[") &&
          !e.message.includes("fetch")
          ? e.message
          : "Revisa los campos y la conexión con Trimly. No se generó el ZIP.",
      );
    } finally {
      lock(false);
    }
  }
  return (
    <>
      <button
        type="button"
        className="export28"
        disabled={disabled}
        onClick={open}
      >
        <Download size={16} /> Exportar para Netlify
      </button>
      <dialog
        ref={modal}
        className="exportPanel"
        aria-labelledby="exportTitle"
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
      >
        <button
          type="button"
          aria-label="Cerrar exportación"
          disabled={busy}
          className="closeExport"
          onClick={() => modal.current?.close()}
        >
          <X size={18} />
        </button>
        <small>TRIMLY &nbsp; / &nbsp; DISEÑO WEB</small>
        <h2 id="exportTitle">
          {file ? "Tu demo está lista" : "Exportar para Netlify"}
        </h2>
        <strong>{data.shop.name}</strong>
        {file ? (
          <>
            <p>
              <PackageCheck size={24} /> {file}
            </p>
            <ol>
              <li>
                Descomprime el ZIP y abre index.html para revisar la demo.
              </li>
              <li>
                En Netlify, arrastra la carpeta completa a un sitio nuevo. Para
                actualizar, usa Deploys en el sitio de esa misma barbería.
              </li>
              <li>Prueba el enlace en tu celular antes de compartirlo.</li>
            </ol>
            <p>
              La copia es pública y no caduca. Retírala desde Netlify cuando
              termine la propuesta.
            </p>
            <button
              type="button"
              className="export28"
              onClick={() => modal.current?.close()}
            >
              Listo
            </button>
          </>
        ) : (
          <>
            <p>
              {dirty ? "Se incluirán tus cambios sin guardar. " : ""}Descarga
              una copia del diseño actual. Tu web y el borrador guardado no
              cambiarán.
            </p>
            <div className="counts28">
              {[
                [services, "Servicios"],
                [
                  site.hidden.includes("team") ? 0 : data.barbers.length,
                  "Barberos",
                ],
                [
                  site.hidden.includes("products") ? 0 : data.products.length,
                  "Productos",
                ],
              ].map(([n, k]) => (
                <div key={k}>
                  <b>{n}</b>
                  {k}
                </div>
              ))}
            </div>
            <p>
              Incluye fotos, carta y datos públicos visibles del local, con una
              reserva simulada. Excluye fichas de clientes, cuentas, pagos,
              teléfonos, citas y la biblioteca privada.
            </p>
            {!site.hidden.includes("reviews") &&
              !!site.testimonials?.length && (
                <label>
                  <input
                    type="checkbox"
                    checked={reviews}
                    onChange={(e) => include(e.target.checked)}
                  />{" "}
                  Incluir testimonios manuales con autorización
                </label>
              )}
            <p>
              Usa solo contenido autorizado. Mapas, videos y fotos HTTPS
              dependen de internet. La demo será accesible a cualquiera con la
              URL si decides subirla.
            </p>
            {!services && (
              <p>
                Agrega un servicio visible en Catálogo para probar reservas.
              </p>
            )}
            {error && <p role="alert">{error}</p>}
            <button
              className="export28"
              type="button"
              disabled={!services || busy}
              onClick={download}
            >
              <Download size={17} />
              {busy ? "Preparando fotos…" : "Descargar ZIP"}
            </button>
          </>
        )}
      </dialog>
    </>
  );
}
