import { Edit } from "../controls";
import type { Ticket } from "@/lib/ticket";
import { prisma } from "@/lib/prisma";
import { context, Field, money, Stat, day, type Query } from "../common";
import { addMonths, format } from "date-fns";
import { Prisma } from "@prisma/client";
export default async function Commissions({ searchParams }: Query) {
  const { barbershopId } = await context(true);
  const m = (await searchParams).month || "";
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(m) ? m : day().slice(0, 7);
  const start = new Date(month + "-01T00:00:00");
  const rows = await prisma.barber.findMany({
    where: { barbershopId },
    include: {
      appointments: {
        where: {
          barbershopId,
          status: "COMPLETED",
          startAt: { gte: start, lt: addMonths(start, 1) },
        },
        orderBy: { startAt: "desc" },
        include: { service: true, customer: { select: { name: true } } },
      },
    },
  });
  const services = await prisma.service.findMany({
    where: { barbershopId },
    orderBy: { name: "asc" },
  });
  const all = rows.flatMap((b) => b.appointments);
  const sum = (items: typeof all, key: "commissionAmt" | "priceFinal") =>
    items.reduce(
      (v, a) =>
        v.plus(
          key === "priceFinal" && a.ticket
            ? (a.ticket as Ticket).items
                .filter((i) => i.kind === "service")
                .reduce((s, i) => s + i.amount, 0) / 100
            : a[key],
        ),
      new Prisma.Decimal(0),
    );
  return (
    <>
      <h1>Comisiones</h1>
      <form className="fields">
        <Field title="Mes del servicio" k="month" type="month" v={month} />
        <button className="gold">Consultar</button>
      </form>
      <div className="stats">
        <Stat
          title="Comisiones generadas"
          value={money(sum(all, "commissionAmt"))}
        />
        <Stat title="Servicios completados" value={all.length} />
        <Stat
          title="Ventas de servicios"
          value={money(sum(all, "priceFinal"))}
        />
      </div>
      <p className="sub mb-4">
        Se conserva la comisión calculada al cobrar. El informe no realiza
        pagos.
      </p>
      <p className="sub mb-4">
        Abre cada perfil para ver los servicios y la comisión de cada cita.
      </p>
      <details>
        <summary>Configurar porcentajes por barbero</summary>
        <p className="sub">
          El porcentaje especial sustituye al de servicios para el corte
          elegido. Déjalo vacío para volver a la tarifa general. Se aplica a
          nuevos tickets de agenda.
        </p>
        {rows.map((b) => {
          const rates = (b.serviceRates ?? {}) as Record<string, number>;
          return (
            <section className="box" key={b.id}>
              <h2>{b.displayName}</h2>
              <Edit action="rates" id={b.id} label="Guardar tarifas">
                <label>
                  Servicios %
                  <input
                    required
                    name="base"
                    type="number"
                    min="0"
                    max="100"
                    step=".01"
                    defaultValue={b.commissionPercent}
                  />
                </label>
                <label>
                  Productos %
                  <input
                    required
                    name="productPercent"
                    type="number"
                    min="0"
                    max="100"
                    step=".01"
                    defaultValue={Number(b.productPercent)}
                  />
                </label>
                <label>
                  Excepción
                  <select name="serviceId">
                    <option value="">Sin cambios</option>
                    {services.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}{" "}
                        {rates[s.id] != null ? " · " + rates[s.id] + "%" : ""}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Especial %
                  <input
                    name="special"
                    type="number"
                    min="0"
                    max="100"
                    step=".01"
                    placeholder="General"
                  />
                </label>
              </Edit>
            </section>
          );
        })}
      </details>
      {rows.map((b) => (
        <details key={b.id}>
          <summary>
            <span aria-hidden="true" className="initial">
              {b.displayName
                .trim()
                .split(/\s+/)
                .slice(0, 2)
                .map((n) => n[0])
                .join("")}
            </span>
            <b>{b.displayName}</b>
            <small>
              {b.appointments.length} servicios · Ventas{" "}
              {money(sum(b.appointments, "priceFinal"))}
            </small>
            <span className="badge COMPLETED">
              {money(sum(b.appointments, "commissionAmt"))}
            </span>
          </summary>
          {b.appointments.map((a) => (
            <div className="line" key={a.id}>
              {format(a.startAt, "dd/MM HH:mm")} · {a.customer.name} ·{" "}
              {a.service.name}
              <small>
                {a.ticket
                  ? (a.ticket as Ticket).items.map((i, k) => (
                      <span className="block" key={k}>
                        {i.quantity} × {i.name} · {money(i.amount / 100)} ×{" "}
                        {i.rate}% = {money(i.commission / 100)}
                      </span>
                    ))
                  : money(a.priceFinal)}{" "}
                · Comisión {money(a.commissionAmt)}
              </small>
            </div>
          ))}
        </details>
      ))}
    </>
  );
}
