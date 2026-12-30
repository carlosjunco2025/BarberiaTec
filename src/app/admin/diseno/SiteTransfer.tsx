"use client";

import { useState } from "react";
import type { Site } from "@/lib/site";
import {
  embedSiteImages,
  parsePortableSite,
  portableSite,
  prepareSiteImport,
  type TransferCatalog,
} from "@/lib/site-portability";

async function loadImage(path: string): Promise<string> {
  const response = await fetch(path);
  if (!response.ok) throw new Error("No se pudo leer una imagen del diseño.");
  const blob = await response.blob();
  if (blob.type !== "image/webp") throw new Error("Una imagen no está en formato WebP.");
  return await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string"
      ? resolve(reader.result)
      : reject(new Error("No se pudo leer la imagen."));
    reader.onerror = () => reject(new Error("No se pudo leer la imagen."));
    reader.readAsDataURL(blob);
  });
}

export default function SiteTransfer({
  site,
  catalog,
  disabled,
  onApply,
}: {
  site: Site;
  catalog: TransferCatalog;
  disabled: boolean;
  onApply: (site: Site) => void;
}) {
  const [preview, setPreview] = useState<ReturnType<typeof prepareSiteImport> | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const tooLarge = preview
    ? new TextEncoder().encode(JSON.stringify({ action: "draft", version: 0, site: preview.site })).length > 8 * 1024 * 1024
    : false;

  async function download() {
    setBusy(true);
    setMessage("");
    try {
      const embedded = await embedSiteImages(site, loadImage);
      const bundle = portableSite(embedded, catalog);
      const url = URL.createObjectURL(new Blob([JSON.stringify(bundle)], { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = "trimly-diseno.json";
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage("Diseño exportado. Los enlaces de imágenes externas se conservan.");
    } catch {
      setMessage("No se pudo exportar. Revisa las imágenes del diseño e inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  }

  async function read(file: File) {
    setPreview(null);
    setMessage("");
    if (file.size > 80 * 1024 * 1024) {
      setMessage("El archivo supera el límite de 80 MiB.");
      return;
    }
    setBusy(true);
    try {
      const bundle = parsePortableSite(JSON.parse(await file.text()));
      setPreview(prepareSiteImport(bundle, catalog));
    } catch {
      setMessage("El archivo no es un diseño Trimly compatible.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="box">
      <summary>Transferir diseño visual</summary>
      <p>Exporta el diseño actual o revisa un archivo antes de aplicarlo al editor. La publicación requiere guardar y publicar después.</p>
      <button type="button" disabled={disabled || busy} onClick={() => void download()}>
        Exportar diseño
      </button>
      <label>
        Importar diseño
        <input type="file" accept=".json,application/json" disabled={disabled || busy}
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void read(file);
          }} />
      </label>
      {message && <p role="status">{message}</p>}
      {preview && (
        <div>
          <p>Vista previa del archivo · {preview.site.theme} · {preview.site.title} {preview.site.highlight}</p>
          {preview.warnings.length > 0 && (
            <p>No se encontraron coincidencias únicas para estas imágenes de catálogo y se omitirán: {preview.warnings.join(", ")}.</p>
          )}
          {tooLarge && <p role="alert">El diseño supera los 8 MiB admitidos por guardado. Reduce las imágenes antes de exportarlo de nuevo.</p>}
          <button type="button" disabled={disabled || busy || tooLarge} onClick={() => {
            onApply(preview.site);
            setPreview(null);
            setMessage("Diseño cargado en el editor. Revisa los cambios antes de guardar.");
          }}>Aplicar al editor</button>
          <button type="button" onClick={() => setPreview(null)}>Cancelar</button>
        </div>
      )}
    </details>
  );
}
