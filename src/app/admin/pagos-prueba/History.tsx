"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { TestPayment } from "@prisma/client";
import {
  providers,
  codes,
  labels,
  sol,
  summary,
  amounts,
  type Provider,
} from "@/lib/test-payments";
type Row = Omit<TestPayment, "createdAt" | "updatedAt"> & {
  createdAt: string;
  events: { detail: string; createdAt: string }[];
};
const date = (d: string) =>
  new Intl.DateTimeFormat("es-PE", {
    dateStyle: "short",
    timeStyle: "medium",
    timeZone: "America/Lima",
  }).format(new Date(d));
function Entry({ row }: { row: Row }) {
  const router = useRouter();
  const [msg, set] = useState(""),
    [busy, wait] = useState(false);
  const { net, difference, retained, fee } = amounts(row);
  async function send(action: string, amount?: string) {
    if (busy) return;
    wait(true);
    set("");
    try {
      const r = await fetch("/api/admin/pagos-prueba", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          id: row.id,
          revision: row.revision,
          action,
          amount,
        }),
      });
      const data = await r.json();
      set(data.message ?? data.error);
      router.refresh();
    } catch {
      set("Comprueba el historial antes de repetir.");
    } finally {
      wait(false);
    }
  }
  return (
    <details className="testEntry">
      <summary>
        <span>
          {row.item} · {sol(row.cents)}
          <br />
          <small>
            {providers[row.provider as Provider].name} · {date(row.createdAt)} ·{" "}
            {row.mode}
          </small>
        </span>
        <b>
          {row.refunded
            ? retained
              ? "Reembolso parcial"
              : "Reembolsado"
            : labels[row.status]}
          {row.status === "completed"
            ? " · " +
              (difference === null
                ? "Por conciliar"
                : difference
                  ? "Diferencia " + sol(difference)
                  : "Conciliado")
            : ""}{" "}
          ▾
        </b>
      </summary>
      <p>
        {row.reference ?? row.attempt} · {row.externalId} · Duplicados
        bloqueados {row.duplicates}
      </p>
      {row.status === "completed" && (
        <>
          <p>
            Comisión {row.bps / 100} % · {sol(fee)} / Reembolsado{" "}
            {sol(row.refunded)} / Neto esperado {sol(net)}
          </p>
          {row.reported !== null && (
            <p>Liquidación registrada {sol(row.reported)}</p>
          )}
          <div className="testForms">
            {["match", "refund"].map((action) =>
              action === "refund" && !retained ? null : (
                <form
                  key={action + row.revision}
                  onSubmit={(e) => {
                    e.preventDefault();
                    const amount = String(
                      new FormData(e.currentTarget).get("amount"),
                    );
                    if (
                      action === "refund" &&
                      !confirm("¿Simular un reembolso de S/ " + amount + "?")
                    )
                      return;
                    void send(action, amount);
                  }}
                >
                  <label>
                    {action === "match"
                      ? "Neto del extracto simulado (S/)"
                      : "Devolución simulada (S/)"}
                    <input
                      name="amount"
                      type="number"
                      required
                      step="0.01"
                      min={action === "match" ? 0 : 0.01}
                      max={action === "refund" ? retained / 100 : 999999.99}
                      defaultValue={
                        action === "refund"
                          ? (retained / 100).toFixed(2)
                          : undefined
                      }
                    />
                  </label>
                  <button className="gold" disabled={busy}>
                    {action === "refund" ? "Simular reembolso" : "Conciliar"}
                  </button>
                </form>
              ),
            )}
          </div>
        </>
      )}
      <button disabled={busy} onClick={() => send("duplicate")}>
        Simular duplicado
      </button>
      {row.mode === "local" && row.status === "pending" && (
        <button disabled={busy} onClick={() => send("expire")}>
          Vencer QR
        </button>
      )}
      <p role="status">{msg}</p>
      {row.events.map((e, i) => (
        <p key={i}>
          {date(e.createdAt)} · {e.detail}
        </p>
      ))}
    </details>
  );
}
export default function History({ rows }: { rows: Row[] }) {
  const [query, search] = useState(""),
    [provider, choose] = useState(""),
    [state, filter] = useState("");
  const list = rows.filter(
    (r) =>
      (!provider || provider === r.provider) &&
      (!state ||
        state === r.status ||
        (state === "review" &&
          r.status === "completed" &&
          amounts(r).difference !== 0)) &&
      [r.reference, r.item, r.externalId, r.attempt]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const t = summary(list);
  return (
    <section className="peruLab">
      <small>REGISTRO DE PRUEBAS · PEN</small>
      <h2>Historial y conciliación</h2>
      <div className="testForms">
        <input
          aria-label="Buscar operaciones"
          placeholder="Servicio o referencia"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        <select
          aria-label="Pasarela"
          value={provider}
          onChange={(e) => choose(e.target.value)}
        >
          <option value="">Todas las pasarelas</option>
          {codes.map((c) => (
            <option key={c} value={c}>
              {providers[c].name}
            </option>
          ))}
        </select>
        <select
          aria-label="Estado"
          value={state}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">Todos los estados</option>
          <option value="review">Por conciliar o con diferencia</option>
          {Object.entries(labels).map(([k, l]) => (
            <option key={k} value={k}>
              {l}
            </option>
          ))}
        </select>
      </div>
      <div className="testTotals">
        {[
          ["Aprobado", t.gross],
          ["Reembolsado", t.refunds],
          ["Comisiones", t.fees],
          ["Neto", t.net],
        ].map(([k, v]) => (
          <div key={k}>
            <small>{k}</small>
            <strong>{sol(Number(v))}</strong>
          </div>
        ))}
      </div>
      <p>
        {t.matched} conciliados · {t.pending} por conciliar · {t.conflicts} con
        diferencia. Abre una operación para comparar el depósito simulado con el
        neto esperado.
      </p>
      {!list.length && <p>Aún no hay operaciones para esta selección.</p>}
      {list.map((r) => (
        <Entry key={r.id} row={r} />
      ))}
    </section>
  );
}
