import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck, ArrowUpRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { publicAccess } from "@/server/saas";
import { readCard } from "@/server/member-card";
import { balance } from "@/lib/memberships";
import { prepareMessage } from "@/lib/appointment-alerts";
import { price } from "@/lib/loyalty";
export const metadata = {
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
};
export default async function Club({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ tarjeta?: string }>;
}) {
  const { slug } = await params,
    { tarjeta } = await searchParams;
  if (!(await publicAccess(slug))) notFound();
  const shop = await prisma.barbershop.findUniqueOrThrow({
    where: { slug },
    select: { id: true, name: true, whatsapp: true },
  });
  const where = { barbershopId: shop.id },
    now = new Date();
  const passId = tarjeta ? await readCard(tarjeta, shop.id) : null;
  const pass = passId
    ? await prisma.memberPass.findFirst({
        where: {
          id: passId,
          customer: where,
          plan: where,
          endsAt: { gt: now },
        },
        include: { plan: true, uses: { select: { cycle: true } } },
      })
    : null;
  const plans = pass
    ? [pass.plan]
    : await prisma.memberPlan.findMany({
        where: { ...where, active: true },
        orderBy: { cents: "asc" },
      });
  const services = await prisma.service.findMany({
    where: { ...where, visible: true },
    select: { id: true, name: true },
  });
  const status = pass && balance(pass, now);
  return (
    <div className="public-container py-12 min-h-[70vh]">
      <small className="uppercase tracking-widest text-[var(--public-accent)]">
        {shop.name}
      </small>
      <h1 className="font-display text-4xl my-4">
        {pass ? "Mi membresía" : "Membresías"}
      </h1>
      {tarjeta && !pass && (
        <p>
          Tu enlace ya no está disponible. Pide una nueva tarjeta en recepción.
        </p>
      )}
      <div
        className="grid gap-5 my-7"
        style={{
          gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,300px),1fr))",
        }}
      >
        {plans.map((p) => {
          const href = prepareMessage(
            shop.whatsapp ?? "",
            "Hola, quiero consultar la membresía " +
              p.name +
              " de " +
              price(p.cents) +
              " al mes.",
          );
          return (
            <section
              className="border border-[var(--public-border)] p-6 rounded-lg max-w-xl"
              key={p.id}
            >
              <BadgeCheck className="text-[var(--public-accent)]" />
              <h2 className="font-display text-3xl my-4">{p.name}</h2>
              <strong className="text-2xl text-[var(--public-accent)]">
                {price(p.cents)} / mes
              </strong>
              <p className="mt-3">
                {p.allowance
                  ? p.allowance + " servicios por mes"
                  : "Servicios ilimitados"}
              </p>
              {pass && status && (
                <div className="my-4">
                  <b>
                    {status.used} usos este mes
                    {status.allowance
                      ? " · " +
                        (status.allowance - status.used) +
                        " disponibles"
                      : ""}
                  </b>
                  {status.allowance > 0 && (
                    <div role="progressbar" aria-label="Servicios usados" aria-valuemin={0} aria-valuemax={status.allowance} aria-valuenow={status.used} className="my-4 h-1.5 bg-[var(--public-border)]"><div style={{width:100*status.used/status.allowance+"%"}} className="h-full bg-[var(--public-accent)]"/></div>
                  )}
                  <p>
                    Cierre del ciclo ·{" "}
                    {new Date(status.until).toLocaleDateString("es-PE", {
                      timeZone: "America/Lima",
                    })}
                  </p>
                  <p>
                    Pagado hasta{" "}
                    {pass.endsAt.toLocaleDateString("es-PE", {
                      timeZone: "America/Lima",
                    })}
                  </p>
                </div>
              )}
              {services
                .filter((s) => p.services.includes(s.id))
                .map((s) => (
                  <p key={s.id} className="my-3">
                    {status?.available ? (
                      <Link
                        className="public-button py-3 px-4"
                        href={"/" + slug + "/reservar?serviceId=" + s.id}
                      >
                        Reservar {s.name} <ArrowUpRight size={16} />
                      </Link>
                    ) : (
                      s.name
                    )}
                  </p>
                ))}
              {!pass &&
                (href ? (
                  <a
                    target="_blank"
                    rel="noreferrer"
                    className="public-button p-3 mt-3"
                    href={href}
                  >
                    Consultar por WhatsApp
                  </a>
                ) : (
                  <p>Activa tu plan en recepción.</p>
                ))}
            </section>
          );
        })}
      </div>
      <p>
        Los usos se renuevan cada mes pagado. Reserva con el número del titular
        y confirma el canje en recepción al terminar el servicio. Los productos
        se cobran aparte.
      </p>
      <Link className="public-text-link mt-6" href={"/" + slug + "/servicios"}>
        Ver servicios
      </Link>
    </div>
  );
}
