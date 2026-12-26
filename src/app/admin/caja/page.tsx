import { cashLabel } from "@/lib/cash-label";
import { loopback } from "@/server/guard";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import {
  context,
  Field,
  money,
  Stat,
  selected,
  day,
  type Query,
} from "../common";
import { Edit, Method } from "../controls";
import { totals } from "@/server/till";
import { addDays, format } from "date-fns";

export default async function Cash({ searchParams }: Query) {
  const { barbershopId, owner } = await context();
  const date = selected((await searchParams).date),
    start = new Date(date + "T00:00:00");
  const entries = await prisma.cashEntry.findMany({
    where: { barbershopId, date: { gte: start, lt: addDays(start, 1) } },
    orderBy: { date: "desc" },
  });
  const closed = await prisma.cashClosing.findFirst({
    where: { barbershopId, date: new Date(date + "T00:00:00Z") },
  });
  const { income, expenses, methods } = totals(entries);
  return (
    <>
      <h1>
        Caja{" "}
        <span className="count-chip">
          {closed ? "Cerrada" : date === day() ? "Abierta" : "Sin cierre"}
        </span>
      </h1>
      {owner && loopback() && (
        <Link className="gold" href="/admin/pagos-prueba">
          Probar pagos con Yape ↗
        </Link>
      )}
      <form className="fields">
        <Field title="Fecha" k="date" type="date" v={date} />
        <button className="gold">Consultar</button>
      </form>
      <div className="stats">
        <Stat title="Ingresos" value={money(income)} />
        <Stat title="Egresos" value={money(expenses)} />
        <Stat title="Saldo" value={money(income.minus(expenses))} />
        <Stat title="Efectivo esperado" value={money(methods.EFECTIVO)} />
      </div>
      <div className="box">
        <h2>Saldo por medio de pago</h2>
        <div className="tenders">
          {Object.entries(methods).map(([m, v]) => (
            <span key={m}>
              {" "}
              <small>{m}</small>
              <strong>{money(v)}</strong>
              <i
                style={{
                  width:
                    (Math.abs(Number(v)) * 100) /
                      Math.max(
                        1,
                        ...Object.values(methods).map((n) =>
                          Math.abs(Number(n)),
                        ),
                      ) +
                    "%",
                }}
              />
            </span>
          ))}
        </div>
      </div>
      {closed ? (
        <section className="box">
          <h2>Caja cerrada</h2>Contado {money(closed.countedCash)} · Diferencia{" "}
          {money(closed.difference)}
          <p>{closed.notes}</p>
        </section>
      ) : date === day() ? (
        <>
          <details>
            <summary>Nuevo movimiento</summary>
            <Edit action="cash" label="Registrar movimiento">
              <label>
                Tipo
                <select name="type">
                  <option>INGRESO</option>
                  <option>EGRESO</option>
                </select>
              </label>
              <Field k="concept" title="Concepto" />
              <Field
                k="amount"
                title="Importe"
                type="number"
                min={0.01}
                step="0.01"
              />
              <Method />
            </Edit>
          </details>
          {owner && (
            <details>
              <summary>Cierre del día</summary>
              <p className="sub">
                El cierre bloquea nuevos movimientos y cobros hasta mañana.
              </p>
              <Edit
                action="close"
                label="Cerrar caja"
                ask="¿Cerrar la caja de hoy? No se podrá volver a cobrar hoy."
              >
                <Field
                  title="Efectivo contado"
                  k="countedCash"
                  type="number"
                  min={0}
                  step="0.01"
                />
                <Field title="Observaciones" k="notes" optional />
              </Edit>
            </details>
          )}
        </>
      ) : (
        <p className="sub">Sin cierre para esta fecha.</p>
      )}
      <section className="box">
        <h2>Movimientos</h2>
        {!entries.length && <small>Sin movimientos.</small>}
        {entries.map((e) => (
          <div className="line" key={e.id}>
            <span title={cashLabel(e.concept)}>
              {cashLabel(e.concept)}
            </span>
            <small>
              {format(e.date, "HH:mm")} · {e.method}
            </small>
            <b className={e.type === "INGRESO" ? "income" : "expense"}>
              {e.type === "INGRESO" ? "+" : "−"} {money(e.amount)}
            </b>
          </div>
        ))}
      </section>
    </>
  );
}
