"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Download, RefreshCw } from "lucide-react";
export function Live() {
  const router = useRouter();
  useEffect(() => {
    const refresh = () => {
      if (!document.hidden && !document.querySelector("dialog[open]"))
        router.refresh();
    };
    const timer = setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [router]);
  return (
    <button
      type="button"
      title="Actualizar ahora"
      onClick={() => router.refresh()}
    >
      <RefreshCw size={15} />
      Actualizar
    </button>
  );
}
type Goals = {
  month: string;
  services: number;
  salesCents: number;
  commissionCents: number;
};
export function Action({ data }: { data: { id: string } | Goals }) {
  const router = useRouter();
  const [pending, setPending] = useState(false),
    [message, say] = useState("");
  const confirmMode = "id" in data;
  return (
    <form
      className={confirmMode ? "bp-confirm" : "bp-goal-form"}
      onChange={() => say("")}
      onSubmit={async (e) => {
        e.preventDefault();
        if (pending) return;
        if (
          confirmMode &&
          !window.confirm("¿Confirmar esta cita en tu agenda?")
        )
          return;
        const body = confirmMode
          ? { action: "confirm", id: data.id }
          : {
              action: "goals",
              month: data.month,
              ...Object.fromEntries(new FormData(e.currentTarget)),
            };
        setPending(true);
        say("");
        try {
          const r = await fetch("/api/barbero", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          });
          if (!r.ok) {
            say(
              (await r.json().catch(() => null))?.error ||
                "No se pudo guardar. Revisa tu sesión.",
            );
            return;
          }
          say(confirmMode ? "Cita confirmada" : "Objetivos guardados");
          router.refresh();
        } catch {
          say("Verifica la conexión y vuelve a intentarlo.");
        } finally {
          setPending(false);
        }
      }}
    >
      {!confirmMode && (
        <>
          <label>
            Servicios
            <input
              type="number"
              min={0}
              max={9999}
              name="services"
              required
              defaultValue={data.services}
            />
          </label>
          <label>
            Ventas (S/)
            <input
              type="number"
              min={0}
              step="0.01"
              max="9999999.99"
              name="salesCents"
              required
              defaultValue={data.salesCents / 100}
            />
          </label>
          <label>
            Comisión (S/)
            <input
              type="number"
              min={0}
              step="0.01"
              max="9999999.99"
              name="commissionCents"
              required
              defaultValue={data.commissionCents / 100}
            />
          </label>
        </>
      )}
      <button className="bp-primary" disabled={pending}>
        <Check size={16} />
        {pending
          ? "Guardando…"
          : confirmMode
            ? "Confirmar cita"
            : "Guardar objetivos"}
      </button>
      {message && <p role="status">{message}</p>}
    </form>
  );
}
export function Export({ month, rows }: { month: string; rows: string[][] }) {
  return (
    <button
      onClick={() => {
        const csv = [
          ["Fecha", "Hora (Lima)", "Servicio", "Venta (S/)", "Comisión (S/)"],
          ...rows,
        ]
          .map((row) =>
            row
              .map((v) => {
                const clean = v
                  .replace(/[\r\n\t]/g, " ")
                  .replace(/^\s*[=+@-]/, "'$&");
                return '"' + clean.replaceAll('"', '""') + '"';
              })
              .join(";"),
          )
          .join("\r\n");
        const url = URL.createObjectURL(
          new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }),
        );
        const link = document.createElement("a");
        link.href = url;
        link.download = "comisiones-" + month + ".csv";
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
      }}
    >
      <Download size={15} />
      Descargar CSV
    </button>
  );
}
