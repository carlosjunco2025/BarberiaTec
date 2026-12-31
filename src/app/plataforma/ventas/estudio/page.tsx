import Link from "next/link";
import { checkOperator } from "@/server/pilot";
import { prisma } from "@/lib/prisma";
import { Header, Signup } from "@/components/platform/UI";
import { levelFor } from "@/lib/site";
import { compatible } from "@/lib/demo-site";
import { sample } from "@/lib/pilot";
import Studio from "../Studio";
import "@/components/platform/pilot.css";
import "../../../[slug]/atelier.css";
import "@/components/public/collections.css";
import "./studio.css";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  await checkOperator();
  const { id } = await searchParams;
  const contacts = id
    ? []
    : await prisma.prospect.findMany({
        where: { shopId: null, stage: { notIn: ["lost", "won"] } },
        select: { name: true, id: true },
        orderBy: { name: "asc" },
      });
  const lead =
    typeof id === "string"
      ? await prisma.prospect.findUnique({
          where: { id },
          select: {
            name: true,
            id: true,
            shopId: true,
            token: true,
            expires: true,
            demo: true,
            updatedAt: true,
          },
        })
      : null;
  const cfg = lead?.demo ? sample.parse(JSON.parse(lead.demo)) : null;
  const plans = await prisma.commercialPlan.findMany({
    where: { active: true },
    orderBy: { cents: "asc" },
  });
  const active = !!(
    cfg &&
    lead?.token &&
    lead.expires &&
    lead.expires > new Date() &&
    !lead.shopId
  );
  const valid = cfg
    ? plans.filter((p) => compatible(p.seats, levelFor(p.name), cfg))
    : [];
  return (
    <div className="bt">
      <Header central />
      <main className="pilot studio27">
        <Link href="/plataforma/ventas">← Ventas</Link>
        <h1>Estudio de demos</h1>
        {lead?.shopId ? (
          <section className="pane">
            <h2>Cuenta creada · {lead.name}</h2>
            <p>
              El enlace ya no admite altas. Configura el equipo y los horarios
              con el propietario.
            </p>
            <Link className="cta" href="/plataforma/pilotos">
              Ir a pilotos
            </Link>
          </section>
        ) : !lead ? (
          <>
            <p>
              Elige un contacto para diseñar su página. Si aún no está en
              Ventas, usa Nuevo contacto.
            </p>
            <div className="list27">
              {contacts.map((c) => (
                <a
                  className="pane"
                  key={c.id}
                  href={"?id=" + encodeURIComponent(c.id)}
                >
                  {c.name} ↗
                </a>
              ))}
            </div>
          </>
        ) : (
          <Studio
            key={lead.id + lead.updatedAt.toISOString()}
            name={lead.name}
            id={lead.id}
            version={lead.updatedAt.toISOString()}
            initial={cfg}
            plans={plans.map((p) => ({
              name: p.name,
              seats: p.seats,
              level: levelFor(p.name),
            }))}
            token={active ? lead.token : null}
            expires={
              active
                ? lead.expires?.toLocaleDateString("es-PE", {
                    timeZone: "America/Lima",
                  })
                : undefined
            }
          >
            {active && lead.token && (
              <details className="pane activate27">
                <summary>Convertir en cuenta real</summary>
                <p>
                  Se aplicarán los servicios, el diseño y la dirección del
                  enlace vigente. La prueba dura 14 días y no genera un cobro.
                  El titular debe elegir su propia contraseña.
                </p>
                {valid.length ? (
                  <Signup
                    demo={{ name: lead.name, token: lead.token }}
                    plans={valid}
                  />
                ) : (
                  <p>
                    Ajusta plantilla o tamaño del equipo y genera otro enlace.
                  </p>
                )}
              </details>
            )}
          </Studio>
        )}
      </main>
    </div>
  );
}
