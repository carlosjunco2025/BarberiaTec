"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { clock } from "@/lib/barber-stats";
const labels = {
  arrive: "Marcar llegada",
  start: "Iniciar servicio",
  finish: "Finalizar y pedir cobro",
  done: "Pendiente de cobro",
};
export default function Visit({
  id,
  previous,
  slug,
  barberId,
  serviceId,
  stage,
  today,
  move,
}: {
  id: string;
  previous: string;
  slug: string;
  barberId: string;
  serviceId: string;
  stage: keyof typeof labels;
  today: boolean;
  move: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, say] = useState("");
  const [slots, set] = useState<string[]>([]);
  async function load(date: string) {
    set([]);
    if (!date) return;
    setBusy(true);
    say("");
    try {
      const r = await fetch(
        "/api/public/" +
          slug +
          "/availability?" +
          new URLSearchParams({ barberId, serviceId, date }),
      );
      if (!r.ok) throw Error();
      const options = (await r.json()).map((s: { start: string }) => s.start);
      set(options);
      if (!options.length) say("Sin horas libres ese día.");
    } catch {
      say("Vuelve a consultar el horario.");
    } finally {
      setBusy(false);
    }
  }
  async function send(startAt?: string) {
    if (
      busy ||
      ((startAt || stage === "finish") &&
        !confirm(
          startAt
            ? "¿Mover la cita a " +
                new Date(startAt).toLocaleString("es-PE", {
                  timeZone: "America/Lima",
                }) +
                " y liberar la hora anterior?"
            : "¿Finalizar el servicio y solicitar el cobro a recepción?",
        ))
    )
      return;
    setBusy(true);
    say("");
    try {
      const r = await fetch("/api/barbero", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          startAt
            ? { action: "move", id, startAt, previous }
            : { action: "visit", id, step: stage },
        ),
      });
      if (!r.ok) throw Error();
      say("Actualizado");
      router.refresh();
    } catch {
      say("No se pudo actualizar. Revisa la agenda.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="btVisit">
      {stage === "done" ? (
        <strong>{labels.done}</strong>
      ) : (
        today && (
          <button disabled={busy} onClick={() => send()}>
            {labels[stage]}
          </button>
        )
      )}
      {move && (
        <details>
          <summary>Reprogramar</summary>
          <input
            type="date"
            aria-label="Nuevo día"
            disabled={busy}
            min={new Date().toLocaleDateString("sv-SE", {
              timeZone: "America/Lima",
            })}
            onChange={(e) => load(e.target.value)}
          />
          <div>
            {slots.map((s) => (
              <button disabled={busy} key={s} onClick={() => send(s)}>
                {clock(new Date(s))}
              </button>
            ))}
          </div>
        </details>
      )}
      <small role="status">{msg}</small>
    </div>
  );
}
