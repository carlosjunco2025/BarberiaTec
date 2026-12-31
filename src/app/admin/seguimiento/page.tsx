import { getAvailableSlots } from "@/server/availability";
import { prepareMessage } from "@/lib/appointment-alerts";
import { limaDay } from "@/lib/notices";
import Link from "next/link";
import { context, Stat } from "../common";
import { prisma } from "@/lib/prisma";
import { Control } from "./Controls";
import { demo, expire, refreshQueue } from "@/server/retention";
import { contactHours, defaultText, depositLabels } from "@/lib/retention";
import { price } from "@/lib/loyalty";
import "./return.css";
export default async function Follow() {
  const { barbershopId } = await context(true);
  await expire(barbershopId);
  const eligible = await refreshQueue(barbershopId);
  const where = { barbershopId };
  const [policy, jobs, deposits, sent, booked, waiting] = await Promise.all([
    prisma.shopAutomation.findUnique({ where }),
    prisma.recoveryJob.findMany({
      where: { ...where, state: "ready" },
      orderBy: { scheduledAt: "asc" },
    }),
    prisma.appointmentDeposit.findMany({
      where: { appointment: where },
      include: {
        appointment: {
          select: {
            barberId: true,
            serviceId: true,
            customer: { select: { name: true } },
            service: {
              select: { name: true, durationMin: true, visible: true },
            },
            barber: { select: { active: true } },
            barbershop: { select: { slug: true } },
            startAt: true,
          },
        },
      },
      take: 15,
      orderBy: { createdAt: "desc" },
    }),
    prisma.recoveryJob.count({ where: { ...where, sentAt: { not: null } } }),
    prisma.recoveryJob.findMany({
      where: { ...where, state: "booked" },
      select: { bookedId: true },
    }),
    prisma.waitlistEntry.findMany({
      where: {
        ...where,
        customer: {
          ...where,
          marketing: { isNot: null },
          appointments: {
            none: {
              ...where,
              status: { in: ["PENDING", "CONFIRMED"] },
              endAt: { gt: new Date() },
            },
          },
        },
      },
      include: {
        customer: { select: { name: true, whatsapp: true, marketing: true } },
      },
      orderBy: { createdAt: "asc" },
    }),
  ]);
  const returns = await prisma.appointment.count({
    where: {
      ...where,
      id: { in: booked.flatMap((j) => (j.bookedId ? [j.bookedId] : [])) },
      status: { in: ["CONFIRMED", "COMPLETED"] },
    },
  });
  const recent = deposits.filter(
    (d) => d.state === "expired" && d.appointment.startAt > new Date(),
  );
  const offers = await Promise.all(
    recent.map(async ({ appointment: a, appointmentId }) => {
      if (
        !a.barber.active ||
        !a.service.visible ||
        !contactHours(new Date()) ||
        !process.env.NEXT_PUBLIC_APP_URL
      )
        return null;
      const day = limaDay(a.startAt);
      const match = waiting.find(
        (w) =>
          (!w.preferredDate ||
            w.preferredDate.toISOString().slice(0, 10) === day) &&
          (!w.barberId || w.barberId === a.barberId) &&
          w.customer.marketing?.whatsapp === w.customer.whatsapp,
      );
      if (!match) return null;
      const slots = await getAvailableSlots({
        barbershopId,
        barberId: a.barberId,
        dateStr: day,
        serviceDurationMin: a.service.durationMin,
      });
      if (!slots.some((s) => s.start === a.startAt.toISOString())) return null;
      const link = new URL(
        "/" + a.barbershop.slug + "/reservar",
        process.env.NEXT_PUBLIC_APP_URL,
      );
      link.search = new URLSearchParams({
        serviceId: a.serviceId,
        barberId: a.barberId,
        date: day,
      }).toString();
      const time = a.startAt.toLocaleString("es-PE", {
        timeZone: "America/Lima",
      });
      const href = prepareMessage(
        match.customer.whatsapp,
        "Hola, " +
          match.customer.name +
          ". Se liberó un horario para " +
          a.service.name +
          " el " +
          time +
          ". Puedes consultar la disponibilidad aquí " +
          link.href,
      );
      return href ? (
        <article key={appointmentId}>
          <strong>
            {match.customer.name} · {time}
          </strong>
          <p>Lista de espera · {a.service.name}</p>
          <a className="outline" href={href} target="_blank" rel="noreferrer">
            Ofrecer horario por WhatsApp
          </a>
        </article>
      ) : null;
    }),
  );
  return (
    <div className="returnPage">
      <header className="page-heading">
        <div>
          <small>Agenda y fidelización</small>
          <h1>Adelantos y retorno</h1>
        </div>
        <Link className="outline" href="/admin/seguimiento#cola">
          Ver cola de WhatsApp
        </Link>
      </header>
      <div className="stats">
        <Stat title="Por contactar" value={jobs.length} />
        <Stat title="Envíos registrados" value={sent} />
        <Stat title="Reservas confirmadas tras el aviso" value={returns} />
      </div>
      <div className={demo() ? "returnGrid" : "returnGrid limited"}>
        <section className="box">
          <small>01 · SIMULADOR LOCAL</small>
          <h2>Proteger horarios</h2>
          <p className="sub">
            Solo reservas web. Sin cargos ni transferencias. El adelanto de
            prueba reduce el saldo del ticket y no entra en caja.
          </p>
          {demo() ? (
            <Control action="deposit" label="Guardar adelantos">
              <div className="returnFields">
                <label>
                  Solicitar adelanto a
                  <select
                    name="audience"
                    defaultValue={policy?.audience ?? "off"}
                  >
                    <option value="off">Desactivado</option>
                    <option value="all">Todos los clientes</option>
                    <option value="new">Sin visitas completadas</option>
                    <option value="missed">Con ausencias previas</option>
                    <option value="risk">Nuevos o con ausencias</option>
                  </select>
                </label>
                <label>
                  Tipo
                  <select
                    name="mode"
                    defaultValue={policy?.fixed ? "fixed" : "percent"}
                  >
                    <option value="percent">Porcentaje (%)</option>
                    <option value="fixed">Importe fijo (S/)</option>
                  </select>
                </label>
                <label>
                  Valor
                  <input
                    required
                    name="amount"
                    type="number"
                    step=".01"
                    min=".01"
                    defaultValue={
                      policy?.fixed
                        ? policy.amount / 100
                        : (policy?.amount ?? 30)
                    }
                  />
                </label>
                <label>
                  Plazo en minutos
                  <input
                    required
                    type="number"
                    name="minutes"
                    min="1"
                    max="60"
                    defaultValue={policy?.minutes ?? 15}
                  />
                </label>
                <label>
                  Cancelación libre (h)
                  <input
                    required
                    type="number"
                    name="freeHours"
                    min="0"
                    max="168"
                    defaultValue={policy?.freeHours ?? 4}
                  />
                </label>
              </div>
            </Control>
          ) : (
            <p className="localOnly">El simulador de adelantos solo está disponible en desarrollo local.</p>
          )}
        </section>
        <section className="box">
          <small>02 · WHATSAPP ASISTIDO</small>
          <h2>Recuperar clientes</h2>
          <p className="sub">
            Solo con permiso y sin próxima cita. Se prepara un aviso por visita.
            Tú decides cuándo enviarlo.
          </p>
          <Control action="recovery" label="Guardar seguimiento">
            <div className="returnFields">
              <label>
                Detección
                <select
                  name="recovery"
                  defaultValue={policy?.recovery ? "on" : "off"}
                >
                  <option value="off">Desactivada</option>
                  <option value="on">Automática</option>
                </select>
              </label>
              <label>
                Frecuencia
                <select
                  name="adaptive"
                  defaultValue={policy?.adaptive === false ? "off" : "on"}
                >
                  <option value="on">Según visitas previas</option>
                  <option value="off">Intervalo fijo</option>
                </select>
              </label>
              <label>
                Días sin volver
                <input
                  required
                  type="number"
                  min="7"
                  max="120"
                  name="days"
                  defaultValue={policy?.days ?? 18}
                />
              </label>
              <label>
                Pausa entre avisos (días)
                <input
                  required
                  type="number"
                  min="7"
                  max="120"
                  name="cooldown"
                  defaultValue={policy?.cooldown ?? 14}
                />
              </label>
              <label>
                Mensaje con enlace de reserva automático
                <textarea
                  rows={4}
                  maxLength={360}
                  name="message"
                  defaultValue={policy?.message || defaultText}
                />
              </label>
            </div>
            <small>
              Con tres visitas usamos la frecuencia habitual si está activada.
              En los demás casos usamos el intervalo fijo.
            </small>
          </Control>
        </section>
      </div>
      <section className="box" id="cola">
        <h2>Cola de WhatsApp</h2>
        <p className="sub">
          De 9 a 20 h de Lima. El enlace abre el servicio y el barbero habitual.
          Registramos reservas web posteriores durante 14 días.
          {demo()&&" Prueba local. Los enlaces de reserva solo abren en este ordenador."}
        </p>
        <Link href="/admin/fidelizacion?tab=socios" className="underline">
          Gestionar permisos y bajas
        </Link>
        {!jobs.length && <p className="sub mt-4">Sin contactos pendientes.</p>}
        {jobs.map((j) => {
          const c = eligible.find((e) => e.lastVisitId === j.lastVisitId);
          return c ? (
            <article key={j.id}>
              <strong>
                {c.name} · {c.days} días sin volver
              </strong>
              <p>
                {c.service} · {c.barber}
              </p>
              {contactHours(new Date()) ? (
                <Control action="prepare" id={j.id} label="Preparar WhatsApp" />
              ) : (
                <small>Fuera del horario de contacto.</small>
              )}
            </article>
          ) : null;
        })}
      </section>
      <section className="box">
        <h2>Últimos adelantos de prueba</h2>
        {!deposits.length && (
          <p className="sub">Todavía no hay simulaciones.</p>
        )}
        {deposits.map((d) => (
          <article key={d.appointmentId}>
            <strong>
              {d.appointment.customer.name} · {price(d.cents)}
            </strong>
            <p>
              {depositLabels[d.state]} · {d.appointment.service.name} ·{" "}
              {d.appointment.startAt.toLocaleString("es-PE", {
                timeZone: "America/Lima",
              })}
            </p>
          </article>
        ))}
        {offers}
        {recent.length > 0 && (
          <p>
            {recent.length} horarios liberados por vencimiento ·{" "}
            {waiting.length} personas en espera
          </p>
        )}
      </section>
    </div>
  );
}
