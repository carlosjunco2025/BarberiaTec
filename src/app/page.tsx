import { campaign, rate } from "@/server/founders";
import "./founders.css";
import CaseForm from "@/components/platform/CaseForm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { levelFor } from "@/lib/site";
import { Install } from "@/components/Install";
import { auth } from "@/lib/auth";
import "./launch.css";
import Pitch from "@/components/platform/Pitch";
import { registration } from "@/server/mail";
import Link from "next/link";
import { Brand, Signup } from "@/components/platform/UI";
import { prisma } from "@/lib/prisma";
import Pricing from "@/components/platform/Pricing";
import { ready } from "@/server/saas";
export const dynamic = "force-dynamic";
export default async function Landing({
  searchParams,
}: {
  searchParams: Promise<{
    plan?: string;
    ref?: string;
    seller?: string;
    utm_source?: string;
  }>;
}) {
  // Hostnames are configured only by the operator after DNS and TLS verification.
  if (process.env.BT_SHOP_DOMAINS) {
    const host = (await headers()).get("host")?.split(":")[0].toLowerCase();
    const mapped = process.env.BT_SHOP_DOMAINS.split(",")
      .map((item) => item.trim().split("="))
      .find(([domain]) => domain === host)?.[1];
    if (mapped && /^[a-z0-9-]+$/.test(mapped)) {
      const sub = await prisma.subscription.findFirst({
        where: {
          barbershop: { slug: mapped },
          suspended: false,
          endsAt: { gt: new Date() },
        },
        include: { plan: true },
      });
      if (sub && levelFor(sub.plan.name) === 2) redirect("/" + mapped);
    }
  }
  const { plan, ref, seller, utm_source } = await searchParams;
  const tracking = {
    seller: typeof seller === "string" ? seller.slice(0, 64) : "",
    source: typeof utm_source === "string" ? utm_source.slice(0, 60) : "",
  };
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
  const standard = (await ready())
    ? await prisma.commercialPlan.findMany({
        where: { active: true },
        orderBy: { cents: "asc" },
      })
    : [];
  const { live, c, paid, left } = standard.length
    ? await campaign(prisma)
    : { live: false, c: null, paid: 0, left: 0 };
  const plans = standard.map((p) => ({
    ...p,
    cents: rate(p.cents, live ? c : null),
    standard: p.cents,
  }));
  const preview = process.env.TRIMLY_PREVIEW === "on";
  const signup = !preview && registration();
  const selected = plans.find((p) => p.id === plan);
  const signed = selected && signup ? await auth() : null;
  return (
    <div className="bt launch">
      <header>
        <Brand />
        <nav>
          <Link href={(inviter ? "/?ref=" + inviter.slug : "/") + "#demo"}>
            Demo
          </Link>
          <Link href={(inviter ? "/?ref=" + inviter.slug : "/") + "#disenos"}>
            Dise├▒os
          </Link>
          <Link href={(inviter ? "/?ref=" + inviter.slug : "/") + "#planes"}>
            Planes
          </Link>
          <Link href="/blog">Gu├¡as</Link>
          <Link href="/legal">Condiciones y privacidad</Link>
          <Link className="btSoft" href="/login">
            Iniciar sesi├│n ÔåÆ
          </Link>
        </nav>
      </header>
      <main>
        {live && c && (
          <section className="fund24">
            <div>
              <small>TRIMLY / FUNDADORES</small>
              <h2>Ahorra desde S/ {c.discount / 100} al mes durante un a├▒o</h2>
              <p>
                Primer pago verificado hasta el{" "}
                {c.ends.toLocaleDateString("es-PE", {
                  timeZone: "America/Lima",
                })}
                . La plaza se confirma al pagar. Sujeta a disponibilidad al
                emitir la orden. Sin permanencia.
              </p>
            </div>
            <div>
              <strong>
                {left} de {c.limit}
              </strong>
              <p>plazas sin confirmar ┬À {paid} fundadores</p>
              <progress
                max={c.limit}
                value={paid}
                aria-label="Fundadores confirmados"
              />
            </div>
          </section>
        )}
        {inviter && (
          <p className="invited">
            Te invita {inviter.name} ┬À Registraremos esta recomendaci├│n al crear
            tu cuenta.{" "}
            <Link href={selected ? "/?plan=" + selected.id : "/"}>
              Continuar sin invitaci├│n
            </Link>
          </p>
        )}
        {selected && signup ? (
          <>
            <span className="btOver">14 d├¡as sin tarjeta</span>
            <h1>Abre tu barber├¡a</h1>
            {signed?.user ? (
              <section className="btCard">
                <p>
                  Ya tienes una sesi├│n abierta. Para registrar otra barber├¡a,
                  cierra sesi├│n o abre este enlace en una ventana privada.
                </p>
                <Link href="/admin" className="btSoft">
                  Volver al panel
                </Link>
              </section>
            ) : (
              <section className="btCard">
                <p>
                  Elige tu direcci├│n p├║blica. Por ejemplo, corte-norte crear├í la
                  p├ígina /corte-norte. Despu├®s del registro, inicia sesi├│n y
                  configura tus servicios, barberos y horarios.
                </p>
                <Signup
                  tracking={tracking}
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
            <Pitch
              preview={preview}
              signup={signup}
              plans={plans.map(({ name, cents, seats }) => ({
                name,
                cents,
                seats,
              }))}
            />
            {plans.length > 0 ? (
              <>
                <Pricing
                  tracking={tracking}
                  plans={plans.map(({ id, name, seats, cents, standard }) => ({
                    standard,
                    id,
                    name,
                    seats,
                    cents,
                    level: levelFor(name),
                  }))}
                  signup={signup}
                  referral={inviter?.slug}
                />
                <p>
                  Precios en soles por barber├¡a. Sin cargos bancarios
                  autom├íticos. La prueba termina a los 14 d├¡as, salvo que
                  confirmes una renovaci├│n.
                </p>
              </>
            ) : (
              <Link className="btButton" href="/login">
                Entrar a mi negocio
              </Link>
            )}
          </>
        )}
        {preview ? (
          <section className="btCard" id="contactar">
            <span className="btOver">Trimly ┬À Acceso por invitaci├│n</span>
            <h2>Prueba una reserva</h2>
            <p>
              Explora la agenda con datos de ejemplo. Las altas y los cobros
              est├ín desactivados durante esta demostraci├│n.
            </p>
            <a className="btButton" href="/demo/index.html">
              Abrir simulador
            </a>
          </section>
        ) : (
          <CaseForm sales />
        )}
        <Install />
        <section
          className="btCard"
          id="ventas"
          aria-label="Preguntas frecuentes"
        >
          <h2>Antes de empezar</h2>
          <details>
            <summary>┬┐Qu├® necesito para recibir reservas?</summary>
            <p>
              Registra el local, publica un servicio y asigna un horario a un
              barbero activo. Comparte la direcci├│n p├║blica del local con tus
              clientes.
            </p>
          </details>
          <details>
            <summary>┬┐Qu├® ocurre al terminar la prueba?</summary>
            <p>
              No se carga ninguna tarjeta autom├íticamente. Si no renuevas, se
              pausan las reservas y el panel operativo. El propietario conserva
              acceso a Mi suscripci├│n.
            </p>
          </details>
          <details>
            <summary>┬┐Puedo cambiar de plan o cancelar?</summary>
            <p>
              S├¡. Solicita una orden desde Mi suscripci├│n o cancela al
              vencimiento. Para pasar a un plan menor debes respetar su l├¡mite
              de barberos activos.
            </p>
          </details>
          {process.env.BT_CONTACT && (
            <p>Atenci├│n comercial: {process.env.BT_CONTACT}</p>
          )}
        </section>
      </main>
    </div>
  );
}
