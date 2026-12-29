"use client";
import { useState } from "react";
import { Install } from "@/components/Install";
export default function Opinion({ day, task }: { day: number; task: string }) {
  const [status, say] = useState("");
  return (
    <section
      style={{
        padding: "1.1rem",
        border: "1px solid #63e1cc66",
        marginBottom: 20,
        background: "#0e222b",
        borderRadius: 8,
      }}
    >
      <small>TRIMLY · PILOTO · DÍA {day} / 14</small>
      <h2>{task}</h2>
      <Install />
      <details>
        <summary style={{ paddingBlock: 14, cursor: "pointer" }}>
          Compartir opinión o informar de un error
        </summary>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget,
              data = new FormData(form);
            say("Enviando…");
            try {
              const r = await fetch("/api/admin/pilots", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  action: "feedback",
                  kind: data.get("kind"),
                  score: Number(data.get("score")),
                  message: data.get("message"),
                }),
              });
              if (!r.ok) {
                say((await r.json()).error);
                return;
              }
              form.reset();
              say("Gracias. Tu comentario llegó a soporte.");
            } catch {
              say("Revisa tu conexión.");
            }
          }}
        >
          <label>
            Tipo
            <select name="kind">
              <option>Experiencia</option>
              <option>Idea</option>
              <option>Error</option>
            </select>
          </label>
          <label>
            Valoración de Trimly
            <select name="score" required defaultValue="">
              <option value="" disabled>
                Elige del 1 al 5
              </option>
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} / 5
                </option>
              ))}
            </select>
          </label>
          <label>
            Comentario · Omite datos personales y claves
            <textarea
              name="message"
              required
              minLength={5}
              maxLength={700}
              style={{
                display: "block",
                width: "100%",
                background: "#081321",
                padding: 12,
                color: "white",
              }}
            />
          </label>
          <button disabled={status === "Enviando…"}>Enviar a soporte</button>
          <p role="status">{status}</p>
        </form>
      </details>
    </section>
  );
}
