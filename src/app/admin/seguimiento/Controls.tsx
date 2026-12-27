"use client";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
export function Control({
  action,
  id,
  children,
  label,
}: {
  action: string;
  id?: string;
  children?: ReactNode;
  label: string;
}) {
  const [busy, set] = useState(false),
    [info, say] = useState(""),
    [link, show] = useState("");
  const router = useRouter();
  async function run(body: object) {
    if (busy) return;
    set(true);
    say("");
    try {
      const r = await fetch("/api/admin/seguimiento", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await r.json();
      if (!r.ok) {
        show("");
        say(data.error);
        return;
      }
      if (data.href) show(data.href);
      else {
        show("");
        say("Guardado");
        router.refresh();
      }
    } catch {
      say("Revisa la conexión y actualiza el panel.");
    } finally {
      set(false);
    }
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run({
          action,
          id,
          ...Object.fromEntries(new FormData(e.currentTarget)),
        });
      }}
    >
      {children}
      <div className="returnActions">
        {!link ? (
          <button className="gold" disabled={busy}>
            {busy ? "Procesando…" : label}
          </button>
        ) : (
          <>
            <a className="gold" href={link} target="_blank" rel="noreferrer">
              Abrir WhatsApp
            </a>
            <button
              className="outline"
              type="button"
              disabled={busy}
              onClick={() => {
                if (confirm("¿Ya enviaste el mensaje por WhatsApp?"))
                  run({ action: "sent", id });
              }}
            >
              Ya lo envié
            </button>
            <button type="button" className="outline" onClick={() => show("")}>
              Cerrar
            </button>
          </>
        )}
      </div>
      {link && (
        <p className="sub">
          {new URL(link).searchParams
            .get("text")
            ?.replace(/https?:\/\/\S+/g, "[Enlace de reserva]")}
        </p>
      )}
      <small role="status">{info}</small>
    </form>
  );
}
