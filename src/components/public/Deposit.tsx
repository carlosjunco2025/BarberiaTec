"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { depositLabels } from "@/lib/retention";
import { price } from "@/lib/loyalty";
export default function Deposit({
  slug,
  token,
  state,
  cents,
  expires,
  freeHours,
  active,
  start,
}: {
  slug: string;
  token: string;
  state: string;
  cents: number;
  expires: string;
  freeHours: number;
  active: boolean;
  start: string;
}) {
  const router = useRouter();
  const [busy, set] = useState(false);
  const [error, say] = useState("");
  const [left, tick] = useState("");
  useEffect(() => {
    if (state !== "waiting") return;
    const id = setInterval(() => {
      const secs = Math.ceil((Date.parse(expires) - Date.now()) / 1000);
      if (secs <= 0) {
        clearInterval(id);
        router.refresh();
        return;
      }
      tick(Math.floor(secs / 60) + ":" + String(secs % 60).padStart(2, "0"));
    }, 1000);
    return () => clearInterval(id);
  }, [expires, state, router]);
  async function act(action: string) {
    if (
      busy ||
      (action === "cancel" &&
        !confirm("¿Cancelar la cita y liberar el horario?"))
    )
      return;
    set(true);
    say("");
    try {
      const r = await fetch("/api/public/" + slug + "/deposit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, token }),
      });
      if (!r.ok) say("Este turno ya cambió. Revisa su estado.");
      router.refresh();
    } catch {
      say("Revisa tu conexión y vuelve a intentarlo.");
    } finally {
      set(false);
    }
  }
  return (
    <section className="mt-6 border border-[var(--public-accent)] p-5 rounded-md grid gap-3">
      <small className="uppercase tracking-widest">
        Simulación · Sin dinero real
      </small>
      <strong className="text-xl">
        {depositLabels[state]} · {price(cents)}
      </strong>
      {state === "waiting" && (
        <>
          <p>
            Tiempo para completar la prueba <b>{left}</b>. Después se libera tu
            horario.
          </p>
          <button
            className="public-button min-h-12"
            disabled={busy}
            onClick={() => act("pay")}
          >
            Simular adelanto · {price(cents)}
          </button>
        </>
      )}
      {active && (
        <>
          <p>
            Devolución hasta el{" "}
            {new Date(Date.parse(start) - freeHours * 3600000).toLocaleString(
              "es-PE",
              { timeZone: "America/Lima" },
            )}{" "}
            (Lima). Después se retiene el adelanto confirmado.
          </p>
          <button
            className="min-h-11 underline"
            disabled={busy}
            onClick={() => act("cancel")}
          >
            Cancelar mi reserva
          </button>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
