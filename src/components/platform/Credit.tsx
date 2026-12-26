import { pen } from "@/server/saas";
import { Action } from "./Action";
import type { SubscriptionCredit } from "@prisma/client";
import { date } from "./UI";

export function Credit({
  rows,
  shop,
}: {
  rows: SubscriptionCredit[];
  shop?: string;
}) {
  const total = rows.reduce((sum, row) => sum + row.cents, 0);
  return (
    <>
      <div className="btRow">
        <span className="btOver">Saldo prepago</span>
        <strong style={{ fontSize: 24, color: "var(--hi)" }}>
          {pen(total)}
        </strong>
      </div>
      {shop && (
        <Action
          action="credit"
          shop={shop}
          label="Acreditar saldo"
          ask="¿Comprobaste el ingreso y la barbería? Este saldo se podrá gastar de inmediato."
        >
          <label>
            Recarga en soles
            <input
              type="number"
              name="amount"
              required
              min="1"
              max="99999.99"
              step="0.01"
            />
          </label>
          <label>
            Referencia única del ingreso
            <input name="ref" required minLength={4} maxLength={80} />
          </label>
        </Action>
      )}
      {rows.length > 0 && (
        <details>
          <summary>Movimientos · {rows.length}</summary>
          {rows.map((row) => (
            <div key={row.id} className="btLine">
              <div>
                <b>{row.cents > 0 ? "Recarga" : "Suscripción"}</b>
                <p>
                  {date(row.createdAt)} · {row.reference}
                </p>
              </div>
              <strong>{pen(row.cents)}</strong>
            </div>
          ))}
        </details>
      )}
    </>
  );
}
