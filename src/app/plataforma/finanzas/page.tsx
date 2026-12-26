import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { loopback } from "@/server/guard";
import { providers, codes, sol, summary, forecast } from "@/lib/test-payments";
import { Action } from "@/components/platform/Action";
import { Header } from "@/components/platform/UI";
export default async function Finance() {
  const a = await auth();
  if (!loopback() || !a?.user?.id) notFound();
  const user = await prisma.user.findUnique({
    where: { id: a.user.id },
    select: { role: true, barbershopId: true },
  });
  if (user?.role !== "SUPER_ADMIN" || user.barbershopId) notFound();
  const now = new Date();
  const shops = await prisma.barbershop.findMany({
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      slug: true,
      subscription: true,
      testPolicy: true,
      testPayments: {
        select: {
          status: true,
          cents: true,
          refunded: true,
          bps: true,
          reported: true,
          serviceId: true,
          duplicates: true,
        },
      },
    },
  });
  const active = shops.flatMap(({ subscription: s }) =>
    s && !s.suspended && !s.cancelAtEnd && !s.trial && s.endsAt > now
      ? [s.cents]
      : [],
  );
  const rows = shops.flatMap((s) => s.testPayments);
  const total = summary(rows.filter((r) => r.serviceId));
  const plans = summary(rows.filter((r) => !r.serviceId));
  return (
    <div className="bt">
      <Header central />
      <main>
        <span className="btOver">Administración central</span>
        <h1>Finanzas y pasarelas</h1>
        <h2>Ingresos recurrentes · {active.length} planes activos de pago</h2>
        <div className="btGrid metrics">
          {[1, 3, 6, 12].map((m) => (
            <div key={m} className="btCard">
              <small>
                {m === 1 ? "Mensuales (MRR)" : m + " meses acumulados"}
              </small>
              <strong className="btMetric">
                {sol(forecast(active, m).projected)}
              </strong>
            </div>
          ))}
        </div>
        <p>
          Proyección a precio y cartera constantes. Excluye pruebas gratuitas,
          bajas programadas, suspensiones y planes vencidos. Los importes
          proyectados no garantizan cobros.
        </p>
        <h2 style={{ marginTop: 32 }}>Simulación · todas las barberías</h2>
        <div className="btGrid metrics">
          {[
            ["Servicios aprobados", total.gross],
            ["Devoluciones de servicios", total.refunds],
            ["Comisiones de plataforma", total.fees],
            ["Neto para barberías", total.net],
          ].map(([k, v]) => (
            <div key={k} className="btCard">
              <small>{k}</small>
              <strong className="btMetric">{sol(Number(v))}</strong>
            </div>
          ))}
        </div>
        <p>
          Planes simulados netos · {sol(plans.net)}. Los movimientos de prueba
          se excluyen del ingreso recurrente y de la caja.
        </p>
        <h2 style={{ marginTop: 32 }}>Pasarelas por barbería</h2>
        <p>
          Activa los métodos disponibles en el laboratorio. La comisión de
          prueba solo afecta a nuevos servicios simulados y se recalcula sobre
          el importe restante tras cada devolución. Desmarcar todos pausa las
          nuevas operaciones y las consultas al proveedor.
        </p>
        {shops.map((s) => {
          const t = summary(s.testPayments);
          return (
            <details key={s.id}>
              <summary>
                {s.name} · /{s.slug} · {(s.testPolicy?.bps ?? 0) / 100} % ·{" "}
                {s.testPayments.length} operaciones
              </summary>
              <p>
                {t.matched} conciliadas · {t.pending} pendientes · {t.conflicts}{" "}
                con diferencia ·{" "}
                {s.testPayments.reduce((n, r) => n + r.duplicates, 0)}{" "}
                duplicados bloqueados · {sol(t.fees)} en comisiones
              </p>
              <Action
                action="labPolicy"
                shop={s.id}
                id={s.id}
                label="Guardar pasarelas"
              >
                {codes.map((k) => (
                  <label key={k}>
                    <input
                      type="checkbox"
                      name={k}
                      defaultChecked={(s.testPolicy?.enabled ?? codes).includes(
                        k,
                      )}
                      style={{ width: "auto" }}
                    />{" "}
                    {providers[k].name}
                  </label>
                ))}
                <label>
                  Comisión de servicios (%)
                  <input
                    name="rate"
                    type="number"
                    required
                    min="0"
                    max="100"
                    step="0.01"
                    defaultValue={(s.testPolicy?.bps ?? 0) / 100}
                  />
                </label>
              </Action>
            </details>
          );
        })}
      </main>
    </div>
  );
}
