import { Navigation } from "../admin/controls";
import "../admin/panel.css";
import "../admin/studio.css";
import { gateway } from "@/server/payment";
import { Checkout } from "@/components/platform/Checkout";
import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ready, pen, status, accessible } from "@/server/saas";
import { Header, PlanSelect, Order, date } from "@/components/platform/UI";
import { Action } from "@/components/platform/Action";

export default async function Subscription() {
  const pay = gateway();
  const a = await auth();
  if (!a?.user) redirect("/login");
  if (a.user.role === "SUPER_ADMIN" && !a.user.barbershopId)
    redirect("/plataforma");
  const id = a.user.barbershopId;
  if (!id || a.user.role !== "OWNER")
    return (
      <div className="bt subscription-studio">
        <Header />
        <main>
          <h1>Acceso al negocio</h1>
          <p>
            Consulta con el propietario de tu barbería para gestionar la
            suscripción.
          </p>
        </main>
      </div>
    );
  const s = (await ready())
    ? await prisma.subscription.findUnique({
        where: { barbershopId: id },
        include: {
          plan: true,
          barbershop: { select: { name: true, slug: true } },
          orders: { orderBy: { createdAt: "desc" } },
        },
      })
    : null;
  if (!s)
    return (
      <div className="bt subscription-studio">
        <Header />
        <main>
          <h1>Cuenta anterior</h1>
          <p>
            Tu barbería mantiene el acceso. La administración central puede
            asignar un plan sin borrar tus datos.
          </p>
        </main>
      </div>
    );
  const plans = await prisma.commercialPlan.findMany({
    where: { active: true },
    orderBy: { cents: "asc" },
  });
  const pending = s.orders.find((o) => o.state === "REVIEW");
  return (
    <div className={accessible(s) ? "desk" : ""}>
      {accessible(s) && (
        <Navigation shop={s.barbershop.name} slug={s.barbershop.slug} owner />
      )}
      <div className="bt subscription-studio">
        {!accessible(s) && <Header />}
        <main>
          <span className="btOver">{s.barbershop.name}</span>
          <h1>Mi suscripción</h1>
          {accessible(s) && (
            <Link className="return-panel" href="/admin">
              ← Volver al panel
            </Link>
          )}
          <section className="btCard current-plan">
            <div className="btRow">
              <h2>
                {s.plan.name} · {pen(s.cents)} / mes
              </h2>
              <span className="btBadge">{status(s)}</span>
            </div>
            <p>
              {s.seats} barberos activos como máximo · Fin del periodo{" "}
              {date(s.endsAt)}
            </p>
            {accessible(s) && (
              <Link className="btSoft mt-4" href={"/" + s.barbershop.slug}>
                Ver página pública
              </Link>
            )}
            {s.suspended ? (
              <p>Contacta con administración para recuperar el acceso.</p>
            ) : (
              <>
                {!pending && (
                  <Action
                    action={s.cancelAtEnd ? "continue" : "cancel"}
                    shop={id}
                    label={
                      s.cancelAtEnd
                        ? "Reactivar renovaciones"
                        : "Cancelar al vencimiento"
                    }
                    ask="¿Cambiar la renovación? Al cancelar se anularán las órdenes sin pago comunicado."
                    secondary
                  />
                )}
                {!s.cancelAtEnd && !pending && (
                  <>
                    <h2>Renovar o cambiar de plan</h2>
                    <p>
                      La orden sustituye a la anterior sin pagar. El plan cambia
                      tras la verificación. Se añade un mes y se conserva la
                      prueba restante o el valor proporcional del tiempo pagado.
                      No hay débitos automáticos.
                    </p>
                    <Action action="request" shop={id} label="Solicitar orden">
                      <PlanSelect plans={plans} initial={s.planId} />
                    </Action>
                  </>
                )}
              </>
            )}
          </section>
          <h2>Órdenes de pago</h2>
          <p>
            {process.env.SAAS_PAYMENT_INSTRUCTIONS ||
              "Solicita los datos de pago al administrador. Tras pagar, comunica únicamente la referencia de la operación."}
          </p>
          {!s.orders.length && <p>No hay órdenes todavía.</p>}
          {s.orders.map((o) => (
            <section key={o.id}>
              {pay && !s.suspended && o.state === "OPEN" && (
                <Checkout id={o.id} live={pay.live} />
              )}
              <Order bill={o} />
            </section>
          ))}
        </main>
      </div>
    </div>
  );
}
