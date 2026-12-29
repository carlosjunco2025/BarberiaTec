"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
export default function Actions({
  choices,
  id,
  due,
}: {
  choices?: { id: string; name: string }[];
  id?: string;
  due?: number;
}) {
  const router = useRouter(),
    [busy, set] = useState(false),
    [msg, say] = useState("");
  async function submit(action: string, key?: string) {
    if (!key || busy) return;
    if (
      action === "close" &&
      !confirm(
        "¿Archivar este seguimiento y liberar la plaza? Se conservan la cuenta, las opiniones y la suscripción. No podrás volver a inscribir esta prueba.",
      )
    )
      return;
    set(true);
    say("");
    try {
      const res = await fetch("/api/admin/pilots", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, id: key }),
      });
      if (!res.ok) {
        say((await res.json()).error);
        return;
      }
      router.refresh();
    } catch {
      say("Revisa tu conexión.");
    } finally {
      set(false);
    }
  }
  return (
    <div>
      {choices ? (
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            void submit(
              "join",
              String(new FormData(e.currentTarget).get("shop")),
            );
          }}
        >
          <select
            name="shop"
            aria-label="Barbería en prueba"
            required
            defaultValue=""
          >
            <option value="" disabled>
              Selecciona una prueba activa
            </option>
            {choices.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <button disabled={busy}>Incorporar al piloto</button>
        </form>
      ) : (
        <div className="row">
          {due ? (
            <button disabled={busy} onClick={() => submit("review", id)}>
              Registrar contacto · Día {due}
            </button>
          ) : (
            <span>✓ Seguimiento al día</span>
          )}
          <button
            disabled={busy}
            className="quiet"
            onClick={() => submit("close", id)}
          >
            Archivar
          </button>
        </div>
      )}
      <span role="status">{msg}</span>
    </div>
  );
}
