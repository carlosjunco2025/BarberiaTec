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
      if (!response.ok) throw Error();
      const data = configurationSchema.parse(await response.json());
      data.design.site = await embedSiteImages(data.design.site, loadTransferImage);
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

  async function apply() {
    if (!bundle || done || !confirm("¿Crear estos servicios, productos y horarios en esta barbería?")) return;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/portabilidad", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(bundle.catalog),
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
      <p>Crea primero la barbería de destino y sus barberos. Los horarios se asignan por nombre visible único. El destino debe estar sin servicios ni productos y los barberos coincidentes sin horarios.</p>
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
          {bundle.notes.map((note, i) => <p key={i}>{note}</p>)}
          <button type="button" disabled={busy || done} onClick={() => void apply()}>Crear catálogo y horarios</button>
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
