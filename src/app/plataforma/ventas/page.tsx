import { checkOperator } from "@/server/pilot";
import { prisma } from "@/lib/prisma";
import { Header } from "@/components/platform/UI";
import { signals, link } from "@/lib/pilot";
import { localDateKey } from "@/lib/public-booking";
import Tools from "./Tools";
import { campaign, rate } from "@/server/founders";
import Board from "./Board";
import "@/components/platform/pilot.css";
import "./sales.css";
export default async function Page() {
  await checkOperator();
  const now = new Date(),
    day = 86400000;
  const [leads, trials, plans] = await Promise.all([
    prisma.prospect.findMany({
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        name: true,
        phone: true,
        stage: true,
        reason: true,
        cents: true,
        notes: true,
        nextAt: true,
        token: true,
        expires: true,
        shopId: true,
        updatedAt: true,
      },
    }),
    prisma.subscription.findMany({
      where: { trial: true, suspended: false },
      orderBy: { endsAt: "asc" },
      select: {
        createdAt: true,
        endsAt: true,
        barbershop: {
          select: {
            name: true,
            phone: true,
            whatsapp: true,
            slug: true,
            lead: { select: { phone: true } },
            barbers: {
              where: { active: true },
              select: { _count: { select: { schedules: true } } },
            },
            _count: {
              select: {
                appointments: { where: { status: { not: "CANCELLED" } } },
              },
            },
            appointments: {
              where: { status: "COMPLETED" },
              take: 3,
              select: { id: true },
            },
            users: {
              where: { role: "OWNER" },
              select: {
                logins: {
                  where: {
                    OR: [
                      { alert: null },
                      { alert: { not: "Intento fallido" } },
                    ],
                  },
                  take: 1,
                  orderBy: { createdAt: "desc" },
                  select: { createdAt: true },
                },
              },
            },
          },
        },
      },
    }),
    prisma.commercialPlan.findMany({
      where: { active: true },
      orderBy: { cents: "asc" },
      select: { name: true, cents: true },
    }),
  ]);
  const [agents, assignments, offer] = await Promise.all([
    prisma.user.findMany({
      where: { role: "SUPER_ADMIN", barbershopId: null },
      select: { id: true, name: true },
    }),
    prisma.outreach.findMany(),
    campaign(prisma),
  ]);
  const meta = new Map(assignments.map((a) => [a.prospectId, a]));
  const origin = (
    process.env.NEXTAUTH_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    ""
  ).replace(/\/$/, "");
  return (
    <div className="bt">
      <Header central />
      <main className="pilot">
        <Board
          fields={leads.map((l) => {
            const a = meta.get(l.id);
            return [
              a?.district,
              a?.source,
              agents.find((p) => p.id === a?.seller)?.name,
            ]
              .filter(Boolean)
              .join(" · ");
          })}
          plans={plans}
          today={localDateKey(now)}
          cards={leads.map((l) => ({
            id: l.id,
            name: l.name,
            phone: l.phone,
            cents: l.cents,
            stage: l.stage,
            notes: l.notes,
            next: l.nextAt?.toISOString().slice(0, 10) || "",
            reason: l.reason || "",
            version: l.updatedAt.toISOString(),
            linked: !!l.shopId,
            url:
              l.token && l.expires && l.expires > now
                ? origin + "/muestra/" + l.token
                : "",
            expires:
              l.expires?.toLocaleDateString("es-PE", {
                timeZone: "America/Lima",
              }) || "",
          }))}
        />
        <Tools
          agents={agents}
          origin={origin}
          plans={plans.map((p) => ({
            ...p,
            offer: rate(p.cents, offer.live ? offer.c : null),
          }))}
          leads={leads.map((l) => {
            const a = meta.get(l.id);
            return {
              id: l.id,
              name: l.name,
              phone: l.phone,
              district: a?.district || "",
              source: a?.source || "",
              seller: a?.seller || "",
              visit: a?.visit
                ? new Date(+a.visit - 5 * 3600000).toISOString().slice(0, 16)
                : "",
              demo:
                l.token && l.expires && l.expires > now
                  ? origin + "/muestra/" + l.token
                  : "",
            };
          })}
        />
        <section id="pruebas" className="pane">
          <span className="tag">
            Seguimiento · {trials.length}{" "}
            {trials.length === 1 ? "local" : "locales"}
          </span>
          <h2>Pruebas de suscripción</h2>
          <p>
            Las sugerencias se recalculan al abrir esta página. Revisa el
            contacto y el permiso del destinatario antes de escribirle.
          </p>
          {trials.map(({ createdAt, endsAt, barbershop: b }) => {
            const days = Math.ceil((+endsAt - +now) / day),
              idle = Math.floor(
                (+now -
                  Math.max(
                    +createdAt,
                    ...b.users.map(
                      (x) => +(x.logins[0]?.createdAt || createdAt),
                    ),
                  )) /
                  day,
              );
            const hours = b.barbers.some((x) => x._count.schedules);
            const flags = signals({
              team: b.barbers.length,
              total: b._count.appointments,
              done: b.appointments.length,
              days,
              idle,
              hours,
            });
            const phone = b.lead?.phone || b.whatsapp || b.phone;
            const msg =
              "Hola, equipo de " +
              b.name +
              ". Soy de BarberiaTec. " +
              (days <= 0
                ? "Terminó su prueba. ¿Revisamos juntos los resultados?"
                : !hours
                  ? "¿Les ayudo a abrir la agenda y configurar su primer horario?"
                  : !b._count.appointments
                    ? "¿Probamos la primera reserva en " +
                      origin +
                      "/" +
                      b.slug +
                      "/reservar?"
                    : days <= 3
                      ? "Su prueba termina pronto. ¿Comparamos los planes para continuar?"
                      : idle >= 5
                        ? "¿Hay algo en lo que podamos ayudarles para retomar la agenda?"
                        : b.appointments.length >= 3
                          ? "Ya tienen varias atenciones. ¿Revisamos los resultados y la renovación?"
                          : "¿Cómo les va con la agenda?");
            return (
              <div key={b.slug} className="line">
                <div>
                  <strong>{b.name}</strong>
                  <p>
                    {b._count.appointments} citas ·{" "}
                    {days > 0 ? days + " días restantes" : "Vencida"} · {idle}{" "}
                    días desde el acceso o alta
                  </p>
                  <small>{flags.join(" · ") || "En curso"}</small>
                </div>
                <details>
                  <summary>Preparar mensaje</summary>
                  <p>{msg}</p>
                  {phone ? (
                    <a
                      className="cta quiet"
                      target="_blank"
                      rel="noreferrer"
                      href={link(phone, msg)}
                    >
                      Abrir WhatsApp ↗
                    </a>
                  ) : (
                    "Falta el teléfono"
                  )}
                </details>
              </div>
            );
          })}
        </section>
      </main>
    </div>
  );
}
