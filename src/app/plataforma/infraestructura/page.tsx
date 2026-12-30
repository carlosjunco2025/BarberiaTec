import Link from "next/link";
import { checkOperator } from "@/server/pilot";
import { Header, date } from "@/components/platform/UI";
import {
  infrastructureSummary, publicationActivity, shopMetrics, SHOP_PAGE_SIZE,
} from "@/server/infrastructure-metrics";
import { publicationEventLabel } from "@/server/publication-events";
import { formatSiteStorage, siteStorageLevel } from "@/lib/site-storage";
import Pulse from "../lanzamiento/Pulse";
import "@/components/platform/pilot.css";

export default async function Infrastructure({ searchParams }: {
  searchParams: Promise<{ page?: string }>;
}) {
  await checkOperator();
  const requested = (await searchParams).page;
  const page = requested && /^\d+$/.test(requested)
    ? Math.max(1, Math.min(100000, Number(requested))) : 1;
  const [data, shops, events] = await Promise.all([
    infrastructureSummary().catch(() => null),
    shopMetrics(page).catch(() => null),
    publicationActivity().catch(() => null),
  ]);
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
                ["Imágenes en base de datos", formatSiteStorage(data.bytes)],
                ["Barberías cerca del límite", data.near],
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
          <h2>Publicación y almacenamiento por barbería</h2>
          <p>El aviso aparece al llegar al 80 % del límite de 64 MiB de imágenes del diseño.</p>
          {shops === null ? (
            <p role="alert">No se pudieron consultar las barberías. <Link href={"/plataforma/infraestructura?page=" + page}>Reintentar</Link></p>
          ) : shops.length === 0 ? <p>No hay barberías en esta página.</p> : (
            <ul className="infra-list">
              {shops.map((shop) => {
                const bytes = Number(shop.bytes);
                const level = siteStorageLevel(bytes);
                return (
                  <li key={shop.id}>
                    <strong>{shop.name}</strong>
                    <span>{shop.published ? "Publicación registrada" : "Sin publicación registrada"}</span>
                    <span>{shop.publishedAt ? date(shop.publishedAt) : "Sin fecha registrada"}</span>
                    <span>{formatSiteStorage(bytes)}{level === "near" ? " · Cerca del límite" : level === "limit" ? " · Límite alcanzado" : ""}</span>
                    {shop.publishedRevision !== null && <span>Revisión {shop.publishedRevision}</span>}
                  </li>
                );
              })}
            </ul>
          )}
          <nav aria-label="Páginas de barberías" className="row">
            {page > 1 && <Link href={"/plataforma/infraestructura?page=" + (page - 1)}>Anterior</Link>}
            <span>Página {page}</span>
            {data && page * SHOP_PAGE_SIZE < data.shops && <Link href={"/plataforma/infraestructura?page=" + (page + 1)}>Siguiente</Link>}
          </nav>
        </section>
        <section className="pane">
          <h2>Actividad de publicación</h2>
          {events === null ? (
            <p role="alert">No se pudo consultar la actividad. <Link href="/plataforma/infraestructura">Reintentar</Link></p>
          ) : events.length === 0 ? (
            <p>Las nuevas publicaciones y sus incidencias aparecerán aquí cuando se registren.</p>
          ) : (
            <ul className="infra-list">
              {events.map((event) => (
                <li key={event.id}>
                  <strong>{event.shopName}</strong>
                  <span>{publicationEventLabel(event.detail)}</span>
                  <time dateTime={event.createdAt.toISOString()}>{date(event.createdAt)}</time>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="pane">
          <h2>Integraciones pendientes</h2>
          <p>Los dominios personalizados y certificados aún no tienen seguimiento conectado. No hay métricas disponibles para ellos.</p>
          <p>Las cifras de imágenes representan el texto guardado en PostgreSQL, sin incluir índices ni otros datos.</p>
        </section>
      </main>
    </div>
  );
}
