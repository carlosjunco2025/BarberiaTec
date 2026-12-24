import Link from "next/link";
import { Brand, Signup } from "@/components/platform/UI";
import { prisma } from "@/lib/prisma";
import { ready, pen } from "@/server/saas";
export const dynamic = "force-dynamic";
export default async function Landing({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string }>;
}) {
  const plan = (await searchParams).plan;
  const plans = (await ready())
    ? await prisma.commercialPlan.findMany({
        where: { active: true },
        orderBy: { cents: "asc" },
      })
    : [];
  const signup = process.env.SAAS_SIGNUP !== "off";
  const selected = plans.find((p) => p.id === plan);
  return (
    <div className="bt">
      <header>
        <Brand />
        <nav>
          <Link href="/">Planes</Link>
          <Link className="btSoft" href="/login">
            Iniciar sesión →
          </Link>
        </nav>
      </header>
      <main>
        {selected && signup ? (
          <>
            <span className="btOver">14 días sin tarjeta</span>
            <h1>Abre tu barbería</h1>
            <section className="btCard">
              <p>
                Elige tu dirección pública. Por ejemplo, corte-norte creará la
                página /corte-norte. Después del registro, inicia sesión y
                configura tus servicios, barberos y horarios.
              </p>
              <Signup plans={plans} initial={selected.id} signup />
            </section>
          </>
        ) : (
          <>
            <section className="hero">
              <span className="btOver">
                BarberiaTec · Gestión para barberías
              </span>
              <h1>Tu agenda, tu equipo y tu caja en un solo lugar.</h1>
              <p>
                Recibe reservas desde tu propia página, organiza turnos y revisa
                las ventas de cada día. Elige el plan según los barberos que
                atienden en tu local.
              </p>
            </section>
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
                        <Link className="btButton" href={"/?plan=" + p.id}>
                          Probar 14 días →
                        </Link>
                      ) : (
                        <small>Alta por invitación</small>
                      )}
                    </section>
                  ))}
                </div>
                <p>
                  Precios en soles por barbería. Sin cobros automáticos. La
                  prueba termina a los 14 días, salvo que confirmes una
                  renovación.
                </p>
              </>
            ) : (
              <Link className="btButton" href="/login">
                Entrar a mi negocio
              </Link>
            )}
          </>
        )}
      </main>
    </div>
  );
}
