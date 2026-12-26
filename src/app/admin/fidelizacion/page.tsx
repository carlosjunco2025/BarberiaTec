import Link from "next/link";
import {
  Gift,
  TicketPercent,
  Users,
  History,
  Send,
  ArrowUpRight,
} from "lucide-react";
import { context, Field, Stat, money } from "../common";
import { Edit } from "../controls";
import { prisma } from "@/lib/prisma";
import { limaDay } from "@/lib/notices";
import { prepareMessage } from "@/lib/appointment-alerts";
import { inactive, price, state } from "@/lib/loyalty";
import "./club.css";

const tabs = [
  ["beneficios", "Beneficios", Gift],
  ["socios", "Clientes", Users],
  ["campanas", "Campañas", Send],
  ["actividad", "Movimientos", History],
] as const;
export default async function Club({
  searchParams,
}: {
  searchParams: Promise<{
    tab?: string;
    q?: string;
    days?: string;
    offer?: string;
  }>;
}) {
  const { barbershopId } = await context(true);
  const params = await searchParams;
  const tab = tabs.find(([k]) => k === params.tab)?.[0] ?? "beneficios";
  const text =
    typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const days = [30, 60, 90].includes(Number(params.days))
    ? Number(params.days)
    : 30;
  const now = new Date(),
    today = limaDay(now),
    where = { barbershopId };
  const [shop, offers, cards, stats, clients, entries] = await Promise.all([
    prisma.barbershop.findUniqueOrThrow({
      where: { id: barbershopId },
      select: { name: true, rewards: true },
    }),
    prisma.promotion.findMany({
      where,
      include: { _count: { select: { entries: true, contacts: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.loyaltyCard.aggregate({
      where: { customer: where },
      _sum: { points: true },
      _count: true,
    }),
    prisma.loyaltyEntry.aggregate({
      where: { ...where, promotionId: { not: null } },
      _count: true,
      _sum: { discount: true },
    }),
    tab === "socios" || tab === "campanas"
      ? prisma.customer.findMany({
          where: {
            ...where,
            ...(tab === "socios" && text
              ? {
                  OR: [
                    { name: { contains: text, mode: "insensitive" as const } },
                    { whatsapp: { contains: text } },
                  ],
                }
              : {}),
            ...(tab === "campanas" ? { marketing: { isNot: null } } : {}),
          },
          select: {
            id: true,
            whatsapp: true,
            name: true,
            loyalty: true,
            marketing: true,
            contacts: { select: { promotionId: true, createdAt: true } },
            loyaltyEntries: {
              where: { ...where, promotionId: { not: null } },
              select: { promotionId: true },
            },
            appointments: {
              where: { ...where, status: "COMPLETED" },
              select: { startAt: true },
              orderBy: { startAt: "desc" },
              take: 1,
            },
            _count: {
              select: {
                appointments: {
                  where: {
                    ...where,
                    status: { in: ["PENDING", "CONFIRMED"] },
                    endAt: { gt: now },
                  },
                },
              },
            },
          },
          orderBy: { name: "asc" },
        })
      : [],
    tab === "actividad"
      ? prisma.loyaltyEntry.findMany({
          where,
          include: {
            customer: { select: { name: true } },
            promotion: { select: { code: true } },
            appointment: { select: { priceFinal: true } },
          },
          orderBy: { createdAt: "desc" },
          take: 100,
        })
      : [],
  ]);
  const rate = shop.rewards?.rate ?? 1;
  const list = offers.map((p) => ({
    ...p,
    status: state({ ...p, uses: p._count.entries }, today),
  }));
  const active = list.filter((p) => p.status === "Activa");
  const offer = active.find((p) => p.id === params.offer) ?? active[0];
  const candidates = clients.filter(
    (c) =>
      offer &&
      c.marketing?.whatsapp === c.whatsapp &&
      inactive(
        c.appointments[0]?.startAt,
        now,
        days,
        c._count.appointments > 0,
      ) &&
      !c.loyaltyEntries.some((e) => e.promotionId === offer.id) &&
      (c.loyalty?.points ?? 0) >= offer.points,
  );
  const contacted = candidates.filter((c) =>
    c.contacts.some((e) => e.promotionId === offer?.id),
  ).length;
  return (
    <div className="club">
      <div className="club-head">
        <div>
          <h1>Fidelización</h1>
          <Link className="outline" href="/admin/seguimiento">
            Recuperar clientes
          </Link>
          <p>Beneficios de {shop.name} · Hora de Lima</p>
        </div>
        <Link href="/admin/agenda">
          Ir a la agenda <ArrowUpRight size={15} />
        </Link>
      </div>
      <div className="stats">
        <Stat title="Puntos disponibles" value={cards._sum.points ?? 0} />
        <Stat title="Beneficios activos" value={active.length} />
        <Stat title="Canjes y descuentos" value={stats._count} />
        <Stat
          title="Ahorro de clientes"
          value={money(stats._sum.discount ?? 0)}
        />
      </div>
      <nav aria-label="Fidelización">
        {tabs.map(([k, label, Icon]) => (
          <Link
            key={k}
            aria-current={tab === k ? "page" : undefined}
            href={"/admin/fidelizacion?tab=" + k}
          >
            <Icon size={17} />
            {label}
          </Link>
        ))}
      </nav>
      {tab === "beneficios" && (
        <>
          <section className="box">
            <h2>Acumulación de puntos</h2>
            <p>
              Se suman al cobrar sobre soles completos, después de descuentos.
              Escribe 0 para pausar la acumulación sin borrar saldos.
            </p>
            <Edit action="rewardRate" label="Guardar regla">
              <Field
                title="Puntos por S/ 1"
                type="number"
                k="rate"
                v={rate}
                min={0}
                max={10}
              />
            </Edit>
            <div className="club-levels">
              <span>Bronce · 0 a 4 visitas</span>
              <span>Plata · 5 a 9 visitas</span>
              <span>Oro · 10 o más visitas</span>
            </div>
          </section>
          <details className="club-create">
            <summary>
              <TicketPercent size={18} />
              Crear promoción o recompensa
            </summary>
            <p>
              Con 0 puntos es un descuento directo. Con puntos es una
              recompensa. Se aplica al cobrar un servicio, una vez por cliente y
              sin combinar beneficios.
            </p>
            <Edit action="offer" label="Crear beneficio">
              <Field title="Nombre" k="name" />
              <label>
                Código
                <input
                  name="code"
                  placeholder="VUELVE15"
                  required
                  pattern="[a-zA-Z0-9_\-]{3,24}"
                  maxLength={24}
                />
              </label>
              <Field
                title="Descuento (%)"
                type="number"
                min={1}
                max={99}
                k="percent"
                v={10}
              />
              <Field
                title="Costo en puntos"
                k="points"
                type="number"
                min={0}
                max={1000000}
                v={0}
              />
              <Field
                title="Compra mínima (S/)"
                k="minimum"
                type="number"
                step="0.01"
                min={0}
                v={0}
              />
              <Field
                title="Cupo total (0 sin límite)"
                k="limit"
                type="number"
                min={0}
                max={1000000}
                v={0}
              />
              <Field title="Desde" k="starts" type="date" v={today} />
              <Field
                title="Hasta inclusive"
                k="ends"
                type="date"
                v={limaDay(new Date(+now + 30 * 86400000))}
              />
              <label>
                Texto de campaña opcional
                <textarea
                  name="message"
                  maxLength={350}
                  placeholder="Nos encantaría volver a verte."
                />
              </label>
            </Edit>
          </details>
          {!list.length && (
            <section className="box">
              <h2>Tu primer beneficio</h2>
              <p>
                Por ejemplo, ofrece 10% de descuento a cambio de 100 puntos.
                Define el importe mínimo y la vigencia antes de activarlo.
              </p>
            </section>
          )}
          {list.map((p) => (
            <section className="box club-item" key={p.id}>
              <div className="club-cut">
                {p.percent}%
                <small>{p.points ? p.points + " pts" : "Directo"}</small>
              </div>
              <div>
                <h2>{p.name}</h2>
                <b>
                  {p.code} · {p.status}
                </b>
                <p>
                  {p.starts} al {p.ends} · Mínimo {price(p.minimum)} ·{" "}
                  {p._count.entries} usos{p.limit ? " de " + p.limit : ""} ·{" "}
                  {p._count.contacts} contactos
                </p>
              </div>
              <div>
                <Edit
                  action="toggleOffer"
                  label={p.active ? "Pausar" : "Reactivar"}
                  id={p.id}
                >
                  <input
                    type="hidden"
                    name="active"
                    value={String(!p.active)}
                  />
                </Edit>
                {p.status === "Activa" && (
                  <Link href={"/admin/fidelizacion?tab=campanas&offer=" + p.id}>
                    Ver campaña →
                  </Link>
                )}
              </div>
            </section>
          ))}
        </>
      )}
      {tab === "socios" && (
        <section className="box">
          <h2>Tarjetas de clientes</h2>
          <p>
            Registra el permiso comercial solo si el cliente lo ha dado para su
            WhatsApp. Puedes retirarlo en cualquier momento.
          </p>
          <form className="fields">
            <input type="hidden" name="tab" value="socios" />
            <Field k="q" title="Nombre o WhatsApp" optional v={text} />
            <button className="gold">Buscar</button>
          </form>
          {!clients.length && <p>Sin coincidencias.</p>}
          {clients.map((c) => {
            const granted = c.marketing?.whatsapp === c.whatsapp;
            return (
              <div key={c.id} className="club-line">
                <div>
                  <h3>{c.name}</h3>
                  <p>
                    {c.whatsapp} · {c.loyalty?.visits ?? 0} visitas ·{" "}
                    {c.loyalty?.level ?? "BRONCE"}
                  </p>
                  <small>
                    {granted
                      ? "Permiso desde " + limaDay(c.marketing!.grantedAt)
                      : "Sin permiso comercial"}
                  </small>
                </div>
                <strong>{c.loyalty?.points ?? 0} pts</strong>
                <Edit
                  action="permission"
                  id={c.id}
                  label={granted ? "Retirar permiso" : "Registrar permiso"}
                  ask={
                    granted
                      ? "¿Retirar permiso para campañas?"
                      : "¿Confirmas que el cliente autorizó recibir promociones por WhatsApp?"
                  }
                >
                  <input
                    type="hidden"
                    name="allow"
                    value={granted ? "no" : "yes"}
                  />
                  <input type="hidden" name="number" value={c.whatsapp} />
                </Edit>
              </div>
            );
          })}
        </section>
      )}
      {tab === "campanas" && (
        <section className="box">
          <h2>Recuperar clientes</h2>
          <p>
            Solo contactos autorizados con una visita completada, sin citas
            próximas y que todavía no usaron el beneficio. Cada mensaje se
            revisa y se envía manualmente.
          </p>
          {!offer ? (
            <p>Primero crea o activa un beneficio en la pestaña Beneficios.</p>
          ) : (
            <>
              <form className="fields">
                <input type="hidden" name="tab" value="campanas" />
                <label>
                  Beneficio
                  <select name="offer" defaultValue={offer.id}>
                    {active.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.code} · {p.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Sin volver desde
                  <select name="days" defaultValue={days}>
                    {[30, 60, 90].map((n) => (
                      <option key={n} value={n}>
                        {n} días
                      </option>
                    ))}
                  </select>
                </label>
                <button className="gold">Filtrar</button>
              </form>
              <p>
                {candidates.length - contacted} pendientes · {contacted}{" "}
                marcados como contactados
              </p>
              {!candidates.length && (
                <p>
                  No hay clientes que cumplan los requisitos. Revisa los
                  permisos en Clientes.
                </p>
              )}
              {candidates.map((c) => {
                const log = c.contacts.find((r) => r.promotionId === offer.id);
                const message =
                  "Hola, " +
                  c.name +
                  ". Somos " +
                  shop.name +
                  ". " +
                  (offer.message || "¡Nos gustaría volver a verte!") +
                  " " +
                  offer.name +
                  " · " +
                  offer.percent +
                  "% de descuento con " +
                  offer.code +
                  (offer.points ? " por " + offer.points + " puntos" : "") +
                  ". Mínimo " +
                  price(offer.minimum) +
                  ". Válido una vez hasta " +
                  offer.ends +
                  (offer.limit ? " o hasta agotar cupos" : "") +
                  ". Responde BAJA para dejar de recibir promociones.";
                const href = prepareMessage(c.whatsapp, message);
                return (
                  <div className="club-line" key={c.id}>
                    <div>
                      <h3>{c.name}</h3>
                      <p>
                        Última visita · {limaDay(c.appointments[0].startAt)}
                      </p>
                    </div>
                    {log ? (
                      <strong>Contactado · {limaDay(log.createdAt)}</strong>
                    ) : href ? (
                      <>
                        <a href={href} target="_blank" rel="noreferrer">
                          Preparar WhatsApp ↗
                        </a>
                        <Edit
                          id={c.id}
                          action="contact"
                          label="Marcar contactado"
                          ask="¿Ya enviaste el mensaje?"
                        >
                          <input
                            type="hidden"
                            name="promotionId"
                            value={offer.id}
                          />
                        </Edit>
                      </>
                    ) : (
                      <small>Revisa el número</small>
                    )}
                  </div>
                );
              })}
            </>
          )}
        </section>
      )}
      {tab === "actividad" && (
        <section className="box">
          <h2>Últimos 100 cobros del programa</h2>
          {!entries.length && (
            <p>Los movimientos aparecerán al cobrar nuevas citas.</p>
          )}
          {entries.map((e) => (
            <div className="club-line" key={e.appointmentId}>
              <div>
                <h3>{e.customer.name}</h3>
                <p>
                  {limaDay(e.createdAt)} · {e.promotion?.code ?? "Acumulación"}{" "}
                  · De {money(e.gross)} a {money(e.appointment.priceFinal)}
                </p>
              </div>
              <span>
                +{e.earned} / −{e.spent} pts
              </span>
              <strong>Saldo {e.balance} pts</strong>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
