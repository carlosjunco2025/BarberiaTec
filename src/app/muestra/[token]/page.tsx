import { prisma } from "@/lib/prisma";
import { sample } from "@/lib/pilot";
import { getSite, layoutFor, levelFor, templates } from "@/lib/site";
import { Cover } from "@/components/public/Cover";
import { PublicImage } from "@/components/public/PublicImage";
import { Signup } from "@/components/platform/UI";
import { registration } from "@/server/mail";
import Try from "./Try";
import "../../[slug]/atelier.css";
import "@/components/public/collections.css";
import "@/components/platform/pilot.css";
import { notFound } from "next/navigation";
export const dynamic = "force-dynamic";
export const metadata = {
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
};
export default async function Page({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  if (!/^[0-9a-f]{48}$/.test(token)) notFound();
  const lead = await prisma.prospect.findFirst({
    where: { token, expires: { gt: new Date() }, shopId: null },
    select: { demo: true, name: true },
  });
  if (!lead?.demo) notFound();
  const cfg = sample.parse(JSON.parse(lead.demo)),
    name = lead.name;
  const site = {
    ...getSite({
      primaryColor: cfg.color,
      logoUrl: cfg.logo,
      address: null,
      mapsUrl: null,
      instagram: null,
      facebook: null,
    }),
    theme: cfg.theme,
    order: layoutFor(cfg.theme),
  };
  const plans = (
    await prisma.commercialPlan.findMany({
      where: { active: true, seats: { gte: cfg.staff } },
      orderBy: { cents: "asc" },
    })
  ).filter((p) => levelFor(p.name) >= templates[cfg.theme].level);
  return (
    <div style={{ background: "#0b0f14", color: "white" }}>
      <div
        className="pilot demoHeader"
        style={{ padding: "14px 5%", justifyContent: "space-between" }}
      >
        <div className="row">
          {cfg.logo && (
            <PublicImage src={cfg.logo} className="w-12 h-12" alt="Logo" />
          )}
          <strong>{name}</strong>
        </div>
        <small>
          DEMO · {cfg.staff} {cfg.staff === 1 ? "barbero" : "barberos"}
        </small>
        <a className="cta" href="#alta">
          Activar mi barbería ↓
        </a>
      </div>
      <div
        className="public-site atelier"
        data-theme={cfg.theme}
        style={
          {
            "--shop-color": cfg.color,
            background: "var(--public-bg)",
            color: "var(--public-cream)",
          } as React.CSSProperties
        }
      >
        <Cover
          preview
          site={site}
          shop={{ name, slug: "muestra", address: null }}
          services={cfg.services.map((s, i) => ({ ...s, id: String(i) }))}
        />
      </div>
      <div className="bt" style={{ minHeight: "auto", paddingTop: 20 }}>
        <main>
          <Try services={cfg.services} staff={cfg.staff} />
          <section id="alta" className="btCard">
            <h2>Conserva este diseño y tus servicios</h2>
            <p>
              Prueba de 14 días. Crea las cuentas de tu equipo y sus horarios
              tras el registro. Solo se muestran planes compatibles.
            </p>
            {registration() && plans.length ? (
              <Signup signup plans={plans} demo={{ name, token }} />
            ) : (
              <p>Contacta con el equipo para preparar tu alta.</p>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}
