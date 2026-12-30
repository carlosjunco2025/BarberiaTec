"use client";

import { useState } from "react";
import Link from "next/link";
import { configurationSchema, type Configuration } from "@/lib/configuration-portability";
import { downloadTransfer, loadTransferImage } from "@/lib/download-transfer";
import { embedSiteImages, portableSite, prepareSiteImport, type PortableSite } from "@/lib/site-portability";
import { z } from "zod";

const catalogResponse = z.object({
  ok: z.literal(true),
  catalog: z.object({
    services: z.array(z.object({ id: z.string(), name: z.string() })),
    products: z.array(z.object({ id: z.string(), name: z.string() })),
    barbers: z.array(z.object({ id: z.string(), displayName: z.string() })),
  }),
  counts: z.object({ services: z.number(), products: z.number(), schedules: z.number() }),
});

const days = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const currency = new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" });

function PreviewList({ title, items }: { title: string; items: string[] }) {
  const [all, setAll] = useState(false);
  return (
    <details>
      <summary>{title} · {items.length}</summary>
      {items.length === 0 ? <p>Sin elementos.</p> : (
        <ul>{items.slice(0, all ? items.length : 10).map((item, index) => <li key={index}>{item}</li>)}</ul>
      )}
      {items.length > 10 && (
        <button type="button" onClick={() => setAll(!all)}>{all ? "Mostrar menos" : "Mostrar todos"}</button>
      )}
    </details>
  );
}

export default function Portability() {
  const [bundle, setBundle] = useState<Configuration | null>(null);
  const [design, setDesign] = useState<PortableSite | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function exportFile() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/portabilidad", { cache: "no-store" });
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        setMessage(result?.error || "No se pudo exportar la configuración.");
        return;
      }
      const data = configurationSchema.parse(await response.json());
      data.design.site = await embedSiteImages(data.design.site, loadTransferImage);
      if (new TextEncoder().encode(JSON.stringify(data)).byteLength > 80 * 1024 * 1024) {
        setMessage("La configuración supera 80 MiB. Reduce las imágenes antes de exportar.");
        return;
      }
      downloadTransfer(data, "trimly-configuracion.json");
      setMessage(data.notes.length ? "Archivo exportado. " + data.notes.join(" · ") : "Archivo exportado.");
    } catch {
      setMessage("No se pudo exportar la configuración. Revisa la conexión y las imágenes.");
    } finally { setBusy(false); }
  }

  async function read(file: File) {
    setBundle(null);
    setDesign(null);
    setDone(false);
    setMessage("");
    if (file.size > 80 * 1024 * 1024) {
      setMessage("El archivo supera los 80 MiB.");
      return;
    }
    setBusy(true);
    try {
      setBundle(configurationSchema.parse(JSON.parse(await file.text())));
    } catch {
      setMessage("El archivo no es una configuración Trimly compatible.");
    } finally { setBusy(false); }
  }

  async function apply(complete = false) {
    if (!bundle || done || !confirm(complete
      ? "¿Añadir horarios al catálogo existente y preparar el diseño? Los precios actuales se conservarán."
      : "¿Crear estos servicios, productos y horarios en esta barbería?")) return;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/portabilidad", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(complete ? { mode: "complete", catalog: bundle.catalog } : bundle.catalog),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setMessage(data?.error || "No se pudo importar la configuración.");
        return;
      }
      const result = catalogResponse.parse(data);
      setDone(true);
      const prepared = prepareSiteImport(bundle.design, result.catalog);
      setDesign(portableSite(prepared.site, result.catalog));
      setMessage(
        `Creados ${result.counts.services} servicios, ${result.counts.products} productos y ${result.counts.schedules} horarios.` +
        (prepared.warnings.length ? " Fotos sin coincidencia · " + prepared.warnings.join(", ") : ""),
      );
    } catch {
      setMessage("No se pudo completar la importación. Comprueba el catálogo antes de repetir.");
    } finally { setBusy(false); }
  }

  return (
    <section className="box">
      <h1>Portabilidad de barbería</h1>
      <p>Exporta el diseño publicado, servicios, productos y horarios. No se incluyen clientes, cuentas ni movimientos financieros.</p>
      <button type="button" disabled={busy} onClick={() => void exportFile()}>Exportar configuración</button>
      <h2>Importar configuración</h2>
      <p>Crea primero la barbería y sus barberos. Si el catálogo ya se creó durante el alta, puedes completar los horarios sin modificar los precios.</p>
      <label>
        Archivo de configuración
        <input type="file" accept=".json,application/json" disabled={busy} onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void read(file);
        }} />
      </label>
      {bundle && (
        <div>
          <h3>Vista previa</h3>
          <p>{bundle.catalog.services.length} servicios · {bundle.catalog.products.length} productos · {bundle.catalog.schedules.length} horarios</p>
          <p>Diseño · {bundle.design.site.theme} · {bundle.design.site.title}</p>
          <PreviewList title="Servicios" items={bundle.catalog.services.map((s) =>
            `${s.name} · ${s.durationMin} min · ${currency.format(s.priceCents / 100)}${s.visible ? "" : " · oculto"}`)} />
          <PreviewList title="Productos" items={bundle.catalog.products.map((p) =>
            `${p.name} · ${currency.format(p.priceCents / 100)}${p.visible ? "" : " · oculto"}`)} />
          <PreviewList title="Horarios" items={bundle.catalog.schedules.map((s) =>
            `${s.barberName} · ${days[s.dayOfWeek]} · ${s.startTime}–${s.endTime}` +
            (s.breakStart && s.breakEnd ? ` · descanso ${s.breakStart}–${s.breakEnd}` : ""))} />
          {bundle.notes.map((note, i) => <p key={i}>{note}</p>)}
          <button type="button" disabled={busy || done} onClick={() => void apply()}>Crear catálogo y horarios</button>
          <button type="button" disabled={busy || done} onClick={() => void apply(true)}>Completar catálogo existente</button>
        </div>
      )}
      {message && <p role="status">{message}</p>}
      {design && (
        <div>
          <button type="button" onClick={() => downloadTransfer(design, "trimly-diseno.json")}>
            Descargar diseño preparado
          </button>
          <p>Abre <Link href="/admin/diseno">Diseño web</Link>, importa el diseño preparado y revisa el borrador antes de publicar.</p>
        </div>
      )}
    </section>
  );
}
