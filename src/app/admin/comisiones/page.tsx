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
  const all = rows.flatMap((b) => b.appointments);
  const sum = (items: typeof all, key: "commissionAmt" | "priceFinal") =>
    items.reduce((v, a) => v.plus(a[key]), new Prisma.Decimal(0));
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
                {money(a.priceFinal)} · Comisión {money(a.commissionAmt)}
              </small>
            </div>
          ))}
        </details>
      ))}
    </>
  );
}
