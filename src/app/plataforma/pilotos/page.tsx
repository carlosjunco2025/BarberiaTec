import { Header } from "@/components/platform/UI";
import { checkOperator } from "@/server/pilot";
import { prisma } from "@/lib/prisma";
import { progress25, checkDays, prompts25 } from "@/lib/trimly";
import Link from "next/link";
import Actions from "./Actions";
import Pulse from "../lanzamiento/Pulse";
import "@/components/platform/pilot.css";
import "./pilots.css";
export default async function Page() {
  await checkOperator();
  const now = new Date();
  const [runs, options, size, archive] = await Promise.all([
    prisma.pilotRun.findMany({
      where: { closed: null },
      orderBy: { ends: "asc" },
      include: {
        shop: {
          select: {
            name: true,
            slug: true,
            services: {
              where: { visible: true },
              take: 1,
              select: { id: true },
            },
            barbers: {
              where: { active: true, schedules: { some: {} } },
              take: 1,
              select: { id: true },
            },
            supportCases: {
              where: { subject: { startsWith: "Piloto ·" } },
              orderBy: { createdAt: "desc" },
              take: 5,
              select: { subject: true, message: true, id: true, closed: true },
            },
            subscription: {
              select: {
                suspended: true,
                orders: {
                  where: { state: "PAID" },
                  select: { id: true },
                  take: 1,
                },
              },
            },
          },
        },
      },
    }),
    prisma.barbershop.findMany({
      where: {
        pilotRun: null,
        subscription: {
          is: { trial: true, suspended: false, endsAt: { gt: now } },
        },
      },
      select: { id: true, name: true, slug: true },
      orderBy: { name: "asc" },
    }),
    prisma.$queryRaw<
      { bytes: bigint }[]
    >`SELECT pg_database_size(current_database()) as bytes`,
    prisma.pilotRun.findMany({
      where: { closed: { not: null } },
      orderBy: { closed: "desc" },
      take: 10,
      include: { shop: { select: { name: true } } },
    }),
  ]);
  const data = await Promise.all(
    runs.map(async (r) => {
      const { day, due, expired } = progress25(r.started, r.ends, now);
      const a = await prisma.appointment.groupBy({
        by: ["status"],
        where: {
          barbershopId: r.shopId,
          createdAt: { gte: r.started, lt: r.ends },
          status: { notIn: ["CANCELLED", "NO_SHOW"] },
        },
        _count: true,
      });
      const bookings = a.reduce((t, x) => t + x._count, 0),
        done = a.find((x) => x.status === "COMPLETED")?._count || 0;
      const ready = !!(r.shop.services.length && r.shop.barbers.length);
      return {
        ...r,
        day,
        due,
        expired,
        ready,
        bookings,
        done,
        paid: !!r.shop.subscription?.orders.length,
      };
    }),
  );
  const mb = Math.ceil(Number(size[0].bytes) / 1048576),
    cap = Number(process.env.BT_DB_BUDGET_MB) || 500;
  return (
    <div className="bt">
      <Header central />
      <main className="pilot trim25">
        <div className="row">
          <div>
            <small>TRIMLY &nbsp; / &nbsp; PROGRAMA PILOTO</small>
            <h1>Primeras barberías</h1>
          </div>
          <Link className="cta quiet" href="/plataforma/ventas">
            Ir a ventas ↗
          </Link>
        </div>
        <section className="orbit25">
          <div>
            <small>PLAZAS EN SEGUIMIENTO</small>
            <h2>
              {runs.length} <span>/ 5</span>
            </h2>
            <div className="seats25">
              {[0, 1, 2, 3, 4].map((i) => (
                <i key={i} data-full={i < runs.length} />
              ))}
            </div>
          </div>
          <div className="list25">
            {[
              ["Con horario y servicio", data.filter((x) => x.ready).length],
              ["Con reservas", data.filter((x) => x.bookings).length],
              ["Con pago verificado", data.filter((x) => x.paid).length],
            ].map(([title, n]) => (
              <div key={title}>
                {title}
                <b>{n}</b>
              </div>
            ))}
          </div>
        </section>
        <section className="pane">
          <h2>Incorporar barbería</h2>
          <p>
            El seguimiento usa los días restantes de la prueba de 14 días. No
            altera el plan ni genera cobros.
          </p>
          {runs.length >= 5 ? (
            <p>
              Grupo completo. Archiva un seguimiento finalizado para liberar una
              plaza.
            </p>
          ) : options.length ? (
            <Actions
              choices={options.map((o) => ({
                id: o.id,
                name: o.name + " · /" + o.slug,
              }))}
            />
          ) : (
            <Link href="/plataforma">Crear una barbería en prueba ↗</Link>
          )}
        </section>
        <h2>Seguimiento de 14 días</h2>
        {!runs.length && (
          <p>
            Incorpora el primer local para organizar los contactos de los días
            1, 3, 7, 12 y 14.
          </p>
        )}
        {data.map((r) => (
          <article key={r.shopId} className="pane">
            <div className="row">
              <h2>{r.shop.name}</h2>
              <small>
                {r.shop.subscription?.suspended
                  ? "Suspendida"
                  : r.paid
                    ? "Pago verificado"
                    : r.expired
                      ? "Prueba finalizada"
                      : "Día " + r.day + " de 14"}
              </small>
            </div>
            <div className="seats25">
              {Array.from({ length: 14 }, (_, i) => (
                <i key={i} data-full={i < r.day} />
              ))}
            </div>
            <p>
              {r.bookings} reservas · {r.done} atendidas · Fin de prueba
              original{" "}
              {r.ends.toLocaleDateString("es-PE", { timeZone: "America/Lima" })}
            </p>
            <strong>
              {r.expired
                ? "Revisar resultados y continuidad"
                : !r.ready
                  ? "Ayudar a configurar servicios y horarios"
                  : r.due === 1
                    ? r.bookings
                      ? "Acompañar la primera atención"
                      : "Comprobar el enlace de reservas"
                    : prompts25[checkDays.indexOf(r.due)]}
            </strong>
            <Actions id={r.shopId} due={r.review < r.due ? r.due : 0} />
            {r.shop.supportCases.map((c) => (
              <details key={c.id}>
                <summary>
                  {c.subject} · {c.closed ? "Resuelto" : "Ver comentario"}
                </summary>
                <p>{c.message}</p>
              </details>
            ))}
            <div className="row">
              <Link href={"/" + r.shop.slug}>Revisar web ↗</Link>
              {r.shop.supportCases.length > 0 && (
                <Link href="/plataforma/crecimiento#soporte25">
                  Atender opiniones ↗
                </Link>
              )}
            </div>
          </article>
        ))}
        <section className="pane">
          <h2>Estado del servicio</h2>
          <Pulse />
          <p>
            {mb} de {cap} MB en PostgreSQL ·{" "}
            {mb >= cap * 0.8 ? "Alerta de capacidad" : "Dentro del presupuesto"}
          </p>
          <Link href="/plataforma/lanzamiento">
            Revisar HTTPS, respaldos y errores ↗
          </Link>
        </section>
        {archive.length > 0 && (
          <details>
            <summary>Últimos seguimientos archivados</summary>
            {archive.map((r) => (
              <p key={r.shopId}>
                {r.shop.name} ·{" "}
                {r.closed?.toLocaleDateString("es-PE", {
                  timeZone: "America/Lima",
                })}
              </p>
            ))}
          </details>
        )}
      </main>
    </div>
  );
}
