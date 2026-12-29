import { deal, rate } from "@/server/founders";
import Wallet from "@/components/platform/Wallet";
import { ArrowLeft, FlaskConical } from "lucide-react";
import { loopback } from "@/server/guard";
import { Credit } from "@/components/platform/Credit";
import { Navigation } from "../admin/controls";
import "../admin/panel.css";
import "../admin/studio.css";
import "../admin/mobile.css";
import { gateway } from "@/server/payment";
import { Checkout } from "@/components/platform/Checkout";
import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { nextPeriod, ready, pen, status, accessible } from "@/server/saas";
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
          credits: { orderBy: { createdAt: "desc" } },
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
  const total = s.credits.reduce((n, r) => n + r.cents, 0);
  const open = s.orders.find((o) => o.state === "OPEN");
  const promo = await deal(prisma, id);
  const founder = await prisma.founder.findUnique({ where: { shopId: id } });
  const quote = open
    ? await prisma.quote.findUnique({ where: { orderId: open.id } })
    : null;
  const current = rate(s.plan.cents, promo);
  const price = open?.cents ?? current;
  const now = new Date();
  const pending = s.orders.find((o) => o.state === "REVIEW");
  return (
    <div className={accessible(s) ? "desk" : ""}>
      {accessible(s) && (
        <Navigation shop={s.barbershop.name} slug={s.barbershop.slug} owner />
      )}
      <div className="bt subscription-studio">
        {!accessible(s) && <Header />}
        <main>
          <div className="subHead">
            <div>
              <span className="btOver">{s.barbershop.name}</span>
              <h1>Mi suscripción</h1>
              {founder && (
                <p className="btOver">
                  Fundador · Beneficio hasta {date(founder.until)}
                </p>
              )}
              {promo && (
                <p>
                  Tarifa promocional sujeta a confirmación en la orden. La
                  autorización automática se detiene si cambia el importe.
                </p>
              )}
              {quote && (
                <p>
                  Orden promocional válida hasta{" "}
                  {quote.until.toLocaleString("es-PE", {
                    timeZone: "America/Lima",
                  })}{" "}
                  (Lima). Si caducó, solicita una nueva antes de pagar.
                </p>
              )}
              {open &&
                !pay &&
                !s.autoCents &&
                !s.suspended &&
                !s.cancelAtEnd &&
                (!quote || quote.until > now) && (
                  <Wallet order={open.id} cents={open.cents} />
                )}
            </div>
            <div className="subLinks">
              {accessible(s) && (
                <Link className="return-panel" href="/admin">
                  <ArrowLeft size={17} /> Volver al panel
                </Link>
              )}
              {accessible(s) && loopback() && (
                <Link className="btSoft" href="/admin/pagos-prueba">
                  <FlaskConical size={17} /> Probar Yape
                </Link>
              )}
            </div>
          </div>
          <section className="btCard balancePanel">
            <div className="balanceAmount">
              <Credit rows={s.credits} />
              <p>
                Recarga con administración e indica la referencia. Este saldo
                solo cubre la suscripción de tu barbería.
              </p>
            </div>
            <div className="renewPanel">
              <h2>
                {s.autoCents ? "Renovación automática" : "Renovación manual"}
              </h2>

              {s.autoCents ? (
                <>
                  <p>
                    Autorizaste {pen(s.autoCents)} al mes. El primer intento se
                    hace desde {date(new Date(s.endsAt.getTime() - 86400000))},
                    hasta 24 horas antes del vencimiento. Si falta saldo,
                    volveremos a intentarlo mientras siga activa la
                    autorización, incluso tras vencer.
                  </p>
                  {price !== s.autoCents ||
                  (open?.seats ?? s.plan.seats) !== s.seats ||
                  (!open && !s.plan.active) ? (
                    <b>
                      Revisa las condiciones. Desactiva el pago automático para
                      elegir otro plan o tarifa.
                    </b>
                  ) : total < price ? (
                    <b>Faltan {pen(price - total)} para renovar.</b>
                  ) : (
                    <b>Saldo suficiente para la siguiente renovación.</b>
                  )}
                  <Action
                    action="disable"
                    shop={id}
                    label="Desactivar pago automático"
                    secondary
                  />
                </>
              ) : (
                !s.suspended &&
                !s.cancelAtEnd &&
                !pending &&
                s.plan.active &&
                s.seats === s.plan.seats &&
                (!open ||
                  (!pay &&
                    open.planId === s.planId &&
                    price === current &&
                    open.seats === s.seats)) && (
                  <>
                    <p>
                      Al activar la renovación automática, usaremos el saldo
                      desde 24 horas antes de vencer. Si falta saldo,
                      reintentaremos al recargar, incluso después del
                      vencimiento. Puedes retirar el permiso en cualquier
                      momento.
                    </p>
                    <Action
                      action="authorize"
                      shop={id}
                      label={"Automatizar por " + pen(current) + "/mes"}
                      ask={
                        "¿Autorizar el uso mensual de " +
                        pen(current) +
                        " del saldo prepago para " +
                        s.plan.name +
                        "? No se cargará ninguna tarjeta ni billetera externa."
                      }
                    >
                      <input type="hidden" name="plan" value={s.planId} />
                      <input type="hidden" name="cents" value={current} />
                      <input type="hidden" name="seats" value={s.plan.seats} />
                    </Action>
                  </>
                )
              )}
            </div>
          </section>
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
                {!s.autoCents && !s.cancelAtEnd && !pending && (
                  <>
                    <h2>Renovar o cambiar de plan</h2>
                    <p>
                      La orden sustituye a la anterior sin pagar. El plan cambia
                      tras la verificación. Se añade un mes y se conserva la
                      prueba restante o el valor proporcional del tiempo pagado.
                    </p>
                    <details>
                      <summary>Comparar vencimientos si pagas ahora</summary>
                      {plans.map((p) => {
                        let end;
                        try {
                          end = date(nextPeriod(s, p.cents, now));
                        } catch {
                          end = "Consultar con administración";
                        }
                        return (
                          <div className="btLine" key={p.id}>
                            <b>
                              {p.name} · {pen(p.cents)}
                            </b>
                            <small>
                              {p.seats} plazas · {end}
                            </small>
                          </div>
                        );
                      })}
                    </details>
                    <Action action="request" shop={id} label="Solicitar orden">
                      <PlanSelect
                        plans={plans.map((p) => ({
                          ...p,
                          cents: rate(p.cents, promo),
                        }))}
                        initial={s.planId}
                      />
                    </Action>
                  </>
                )}
              </>
            )}
          </section>
          <h2>Órdenes de pago</h2>
          <p>
            {s.autoCents
              ? "Desactiva el pago automático antes de pagar por otro medio."
              : process.env.SAAS_PAYMENT_INSTRUCTIONS ||
                "Solicita los datos de pago al administrador. Tras pagar, comunica únicamente la referencia de la operación."}
          </p>
          {!s.orders.length && <p>No hay órdenes todavía.</p>}
          {s.orders.map((o) => (
            <section key={o.id}>
              {pay && !s.autoCents && !s.suspended && o.state === "OPEN" && (
                <Checkout id={o.id} live={pay.live} />
              )}
              <Order bill={o} automatic={!!s.autoCents} />
              {o.state === "OPEN" &&
                !s.suspended &&
                (!pay || s.autoCents !== null) &&
                total >= o.cents && (
                  <Action
                    shop={id}
                    action="spend"
                    order={o.id}
                    ask={
                      "¿Descontar " +
                      pen(o.cents) +
                      " del saldo ahora para " +
                      o.planName +
                      "?"
                    }
                    label={"Pagar ahora con saldo · " + pen(o.cents)}
                  />
                )}
            </section>
          ))}
        </main>
      </div>
    </div>
  );
}
