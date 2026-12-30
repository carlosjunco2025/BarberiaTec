import Link from "next/link";
import { checkOperator } from "@/server/pilot";
import { Header, date } from "@/components/platform/UI";
import { prisma } from "@/lib/prisma";
import Pulse from "../lanzamiento/Pulse";
import "@/components/platform/pilot.css";

async function summary() {
  const [shops, published, latest, storage] = await Promise.all([
    prisma.barbershop.count(),
    prisma.siteEdition.count({ where: { published: { not: null } } }),
    prisma.siteEdition.aggregate({ _max: { publishedAt: true } }),
    prisma.$queryRaw<{ bytes: bigint }[]>`
      SELECT COALESCE(SUM(length("webp")), 0)::bigint AS bytes FROM "SiteAsset"
    `,
  ]);
  return {
    shops,
    published,
    latest: latest._max.publishedAt,
    bytes: Number(storage[0]?.bytes ?? 0),
  };
}

export default async function Infrastructure() {
  await checkOperator();
  const data = await summary().catch(() => null);
  return (
    <div className="bt">
      <Header central />
      <main className="pilot">
        <h1>Infraestructura</h1>
        <Pulse />
        {data ? (
          <>
            <div className="stats">
              {[
                ["Barberías registradas", data.shops],
                ["Páginas publicadas", data.published],
                ["Imágenes en base de datos", (data.bytes / 1048576).toFixed(2) + " MiB"],
              ].map(([label, value]) => (
                <div className="stat" key={label}>
                  <p>{label}</p>
                  <strong>{value}</strong>
                </div>
              ))}
            </div>
            <p>Última publicación registrada · {data.latest ? date(data.latest) : "Sin fecha registrada"}</p>
          </>
        ) : (
          <p role="alert">No se pudieron consultar las métricas. <Link href="/plataforma/infraestructura">Reintentar</Link></p>
        )}
        <section className="pane">
          <h2>Integraciones pendientes</h2>
          <p>Los dominios personalizados y certificados aún no tienen seguimiento conectado. No hay métricas disponibles para ellos.</p>
          <p>Las cifras de imágenes representan el contenido textual guardado en PostgreSQL, sin incluir índices ni otros datos.</p>
        </section>
      </main>
    </div>
  );
}
