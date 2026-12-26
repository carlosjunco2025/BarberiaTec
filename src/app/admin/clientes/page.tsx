import { prisma } from "@/lib/prisma";
import { context, Field, money, type Query } from "../common";
import { Edit } from "../controls";
import type { Customer } from "@prisma/client";
import { format } from "date-fns";

function CustomerForm({ item: c }: { item?: Customer }) {
  return (
    <Edit
      action="customer"
      id={c?.id}
      label={c ? "Guardar cliente" : "Crear cliente"}
    >
      <Field title="Nombre" k="name" v={c?.name} />
      <Field title="WhatsApp" k="whatsapp" type="tel" v={c?.whatsapp} />
      <Field title="Preferencias" k="preferences" optional v={c?.preferences} />
      <Field title="Notas" k="notes" optional v={c?.notes} />
    </Edit>
  );
}
export default async function Customers({ searchParams }: Query) {
  const { barbershopId } = await context();
  const q = (await searchParams).q?.trim() || "";
  const customers = await prisma.customer.findMany({
    where: {
      barbershopId,
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { whatsapp: { contains: q } },
      ],
    },
    include: {
      loyalty: true,
      marketing: true,
      appointments: {
        orderBy: { startAt: "desc" },
        include: {
          service: true,
          barber: true,
          loyaltyEntry: { include: { promotion: true } },
        },
      },
    },
    orderBy: { name: "asc" },
  });
  return (
    <>
      <h1>
        Clientes <span className="count-chip">{customers.length}</span>
      </h1>
      <form className="fields">
        <Field k="q" title="Buscar por nombre o WhatsApp" v={q} optional />
        <button className="gold">Buscar</button>
      </form>
      <details>
        <summary>Nuevo cliente</summary>
        <CustomerForm />
      </details>
      {!customers.length && <small>Sin coincidencias.</small>}
      {customers.map((c) => {
        const paid = c.appointments.filter((a) => a.status === "COMPLETED");
        return (
          <details key={c.id}>
            <summary>
              <span aria-hidden="true" className="initial">
                {c.name
                  .trim()
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((n) => n[0])
                  .join("")}
              </span>
              <b>{c.name}</b>
              <small>
                {c.whatsapp} · {paid.length} visitas ·{" "}
                {money(
                  paid.reduce(
                    (n, a) =>
                      n +
                      (a.ticket
                        ? (a.ticket as { total: number }).total / 100
                        : Number(a.priceFinal)),
                    0,
                  ),
                )}
              </small>
            </summary>
            <p className="sub">
              {c.loyalty?.level ?? "BRONCE"} · {c.loyalty?.points ?? 0} puntos ·{" "}
              {c.marketing?.whatsapp === c.whatsapp
                ? "Promociones autorizadas"
                : "Sin autorización comercial"}
            </p>
            <CustomerForm item={c} />
            <h2>Historial de citas</h2>
            {c.appointments.map((a) => (
              <div className="line" key={a.id}>
                {format(a.startAt, "dd/MM/yy HH:mm")} · {a.service.name} ·{" "}
                {a.barber.displayName}
                {a.loyaltyEntry && (
                  <small>
                    {a.loyaltyEntry.promotion?.code} +{a.loyaltyEntry.earned} /
                    −{a.loyaltyEntry.spent} pts · Saldo {a.loyaltyEntry.balance}
                  </small>
                )}
                <small>
                  <span className={"badge " + a.status}>
                    {
                      {
                        PENDING: "Pendiente",
                        CONFIRMED: "Confirmada",
                        COMPLETED: "Cobrada",
                        CANCELLED: "Cancelada",
                        NO_SHOW: "No asistió",
                      }[a.status]
                    }
                  </span>{" "}
                  ·{" "}
                  {money(
                    a.ticket
                      ? (a.ticket as { total: number }).total / 100
                      : a.priceFinal,
                  )}
                </small>
              </div>
            ))}
          </details>
        );
      })}
    </>
  );
}
