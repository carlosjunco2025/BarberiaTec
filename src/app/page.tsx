import { Install } from "@/components/Install";
import { auth } from "@/lib/auth";
import "./launch.css";
import Pitch from "@/components/platform/Pitch";
import { registration } from "@/server/mail";
import Link from "next/link";
import { Brand, Signup } from "@/components/platform/UI";
import { prisma } from "@/lib/prisma";
import { ready, pen } from "@/server/saas";
export const dynamic = "force-dynamic";
export default async function Landing({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string; ref?: string }>;
}) {
  const { plan, ref } = await searchParams;
  const inviter =
    typeof ref === "string" && ref.length <= 48
      ? await prisma.barbershop.findFirst({
          where: {
            slug: ref,
            subscription: { suspended: false, endsAt: { gt: new Date() } },
          },
          select: { name: true, slug: true },
        })
      : null;
  const plans = (await ready())
    ? await prisma.commercialPlan.findMany({
        where: { active: true },
        orderBy: { cents: "asc" },
      })
    : [];
  const signup = registration();
  const selected = plans.find((p) => p.id === plan);
  const signed = selected && signup ? await auth() : null;
  return (
    <div className="bt launch">
      <header>
        <Brand />
        <nav>
          <Link href={(inviter ? "/?ref=" + inviter.slug : "/") + "#planes"}>
            Planes
          </Link>
          <Link href="/legal">Condiciones y privacidad</Link>
          <Link className="btSoft" href="/login">
            Iniciar sesión →
          </Link>
        </nav>
      </header>
      <main>
        {inviter && (
          <p className="invited">
            Te invita {inviter.name} · Registraremos esta recomendación al crear
            tu cuenta.{" "}
            <Link href={selected ? "/?plan=" + selected.id : "/"}>
              Continuar sin invitación
            </Link>
          </p>
        )}
        {selected && signup ? (
          <>
            <span className="btOver">14 días sin tarjeta</span>
            <h1>Abre tu barbería</h1>
            {signed?.user ? (
              <section className="btCard">
                <p>
                  Ya tienes una sesión abierta. Para registrar otra barbería,
                  cierra sesión o abre este enlace en una ventana privada.
                </p>
                <Link href="/admin" className="btSoft">
                  Volver al panel
                </Link>
              </section>
            ) : (
              <section className="btCard">
                <p>
                  Elige tu dirección pública. Por ejemplo, corte-norte creará la
                  página /corte-norte. Después del registro, inicia sesión y
                  configura tus servicios, barberos y horarios.
                </p>
                <Signup
                  referral={inviter?.slug}
                  plans={plans}
                  initial={selected.id}
                  signup
                />
              </section>
            )}
          </>
        ) : (
          <>
            <Pitch signup={signup} />
            {plans.length > 0 ? (
              <>
                <div className="btGrid">
                  {plans.map((p) => (
                    <section className="btCard btPlan" key={p.id}>
                      <h2>{p.name}</h2>
                      <div>
                        <strong className="btMetric">
                          {pen(p.cents)} <small>/ mes</small>
                        </strong>
                        <span className="btBadge">
                          Hasta {p.seats} barberos activos
                        </span>
                      </div>
                      <ul>
                        <li>Web de reservas y agenda</li>
                        <li>Inventario, caja y comisiones</li>
                        <li>Informes y cuentas de equipo</li>
                      </ul>
                      {signup ? (
                        <Link
                          className="btButton"
                          href={
                            "/?plan=" +
                            p.id +
                            (inviter ? "&ref=" + inviter.slug : "")
                          }
                        >
                          Probar 14 días →
                        </Link>
                      ) : (
                        <small>Alta por invitación</small>
                      )}
                    </section>
                  ))}
                </div>
                <p>
                  Precios en soles por barbería. Sin cargos bancarios
                  automáticos. La prueba termina a los 14 días, salvo que
                  confirmes una renovación.
                </p>
              </>
            ) : (
              <Link className="btButton" href="/login">
                Entrar a mi negocio
              </Link>
            )}
          </>
        )}
        <Install />
        <section className="btCard" aria-label="Preguntas frecuentes">
          <h2>Antes de empezar</h2>
          <details>
            <summary>¿Qué necesito para recibir reservas?</summary>
            <p>
              Registra el local, publica un servicio y asigna un horario a un
              barbero activo. Comparte la dirección pública del local con tus
              clientes.
            </p>
          </details>
          <details>
            <summary>¿Qué ocurre al terminar la prueba?</summary>
            <p>
              No se carga ninguna tarjeta automáticamente. Si no renuevas, se
              pausan las reservas y el panel operativo. El propietario conserva
              acceso a Mi suscripción.
            </p>
          </details>
          <details>
            <summary>¿Puedo cambiar de plan o cancelar?</summary>
            <p>
              Sí. Solicita una orden desde Mi suscripción o cancela al
              vencimiento. Para pasar a un plan menor debes respetar su límite
              de barberos activos.
            </p>
          </details>
          {process.env.BT_CONTACT && (
            <p>Atención comercial: {process.env.BT_CONTACT}</p>
          )}
        </section>
      </main>
    </div>
  );
}
