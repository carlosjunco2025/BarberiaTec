"use client";
import { useRef, useState } from "react";
import { contacts, csvRows, excelRows } from "@/lib/customer-sheet";
import "@/components/platform/cases.css";
export default function Import() {
  const [rows, set] = useState<ReturnType<typeof contacts>>([]),
    [msg, say] = useState(""),
    [busy, wait] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  return (
    <details className="desk22">
      <summary>Importar clientes · Excel o CSV</summary>
      <p>
        Primera hoja, hasta 500 filas y 500 KB. Usa valores sin fórmulas en las
        columnas nombre y whatsapp. Se omiten teléfonos repetidos. La
        importación no da permiso para campañas.
      </p>
      <a
        download="clientes.csv"
        href="data:text/csv;charset=utf-8,nombre%3Bwhatsapp%0A"
      >
        Descargar plantilla CSV ↓
      </a>
      <label>
        Archivo de clientes
        <input
          ref={file}
          type="file"
          accept=".csv,.xlsx"
          disabled={busy}
          onChange={async (e) => {
            const f = e.target.files?.[0];
            set([]);
            say("");
            if (!f) return;
            if (!/\.(csv|xlsx)$/i.test(f.name) || f.size > 500000)
              return say("Elige CSV o XLSX de hasta 500 KB.");
            wait(true);
            try {
              let raw;
              try {
                raw = /xlsx$/i.test(f.name)
                  ? await excelRows(new Uint8Array(await f.arrayBuffer()))
                  : csvRows(await f.text());
              } catch {
                return say(
                  "Revisa el formato, tamaño y las fórmulas del archivo.",
                );
              }
              set(contacts(raw));
            } catch (e) {
              say((e as Error).message);
            } finally {
              wait(false);
            }
          }}
        />
      </label>
      {rows.length > 0 && (
        <>
          <h2>Vista previa · {rows.length} filas</h2>
          <div style={{ maxHeight: 225, overflow: "auto" }}>
            {rows.map((r, i) => (
              <p key={i}>
                {r.name} · {r.whatsapp}
              </p>
            ))}
          </div>
          <button
            disabled={busy}
            onClick={async () => {
              wait(true);
              say("");
              try {
                const res = await fetch("/api/admin/import", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(rows),
                });
                if (!res.ok)
                  return say(
                    "No se pudo importar. Revisa el archivo o inténtalo más tarde.",
                  );
                const d = await res.json();
                say("Importados: " + d.added + " · Repetidos: " + d.skipped);
                set([]);
                if (file.current) file.current.value = "";
              } catch {
                say("Comprueba tu conexión.");
              } finally {
                wait(false);
              }
            }}
          >
            Confirmar importación
          </button>
        </>
      )}
      <span role="status">{busy ? "Procesando…" : msg}</span>
    </details>
  );
}
