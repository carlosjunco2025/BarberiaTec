import Deposit from "@/components/public/Deposit";
import { expire, demo } from "@/server/retention";
import { CalendarLink } from "@/components/public/CalendarLink";
export const metadata = {
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
};
import { publicAccess } from "@/server/saas";
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  Clock3,
  Scissors,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";

const appointmentStatus: Record<string, { label: string; tone: string }> = {
  PENDING: { label: "Pendiente de confirmación", tone: "pending" },
  CONFIRMED: { label: "Confirmada", tone: "confirmed" },
  COMPLETED: { label: "Completada", tone: "completed" },
  CANCELLED: { label: "Cancelada", tone: "cancelled" },
  NO_SHOW: { label: "No asistió", tone: "cancelled" },
};

export default async function MiCitaPage({
  params,
}: {
  params: Promise<{ slug: string; token: string }>;
}) {
  const { slug, token } = await params;
  if (!(await publicAccess(slug))) notFound();
  const shop = await prisma.barbershop.findUnique({
    where: { slug },
    select: { id: true, name: true, whatsapp: true, phone: true },
  });
  if (!shop) notFound();
  await expire(shop.id);
  const appointment = await prisma.appointment.findUnique({
    where: { publicToken: token },
    include: {
      redemption: { select: { covered: true } },
      deposit: true,
      service: true,
      barber: true,
      loyaltyEntry: { select: { discount: true, earned: true, spent: true } },
    },
  });
  if (!appointment || appointment.barbershopId !== shop.id) notFound();
  const active =
    ["PENDING", "CONFIRMED"].includes(appointment.status) &&
    appointment.startAt > new Date();
  const status = appointmentStatus[appointment.status] ?? {
    label: appointment.status,
    tone: "pending",
  };
  const whatsappNumber = shop.whatsapp?.replace(/\D/g, "");
  const appointmentDate = new Intl.DateTimeFormat("es-PE", {
    timeZone: "America/Lima",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(appointment.startAt);
  const rescheduleMessage = `Hola. Quisiera reprogramar mi cita de ${appointment.service.name} para el ${appointmentDate}.`;
  const cancelMessage = `Hola. Necesito cancelar mi cita de ${appointment.service.name} del ${appointmentDate}.`;

  return (
    <div className="public-container min-h-[65vh] py-8 pb-16">
      <Link href={`/${slug}`} className="public-text-link text-sm">
        <ArrowLeft size={15} /> Inicio
      </Link>
      <div className="mx-auto mt-8 max-w-2xl">
        <p className="text-center text-[10px] font-bold uppercase tracking-[.22em] text-[var(--public-accent)]">
          Tu espacio reservado
        </p>
        <h1 className="mt-2 text-center font-display text-4xl sm:text-5xl">
          El detalle de tu cita.
        </h1>
        <p className="mt-3 text-center text-sm text-[var(--public-muted)]">
          Guarda esta página para consultar o actualizar tu reserva.
        </p>
        {appointment.deposit && demo() && (
          <Deposit
            slug={slug}
            token={token}
            state={appointment.deposit.state}
            cents={appointment.deposit.cents}
            expires={appointment.deposit.expiresAt.toISOString()}
            freeHours={appointment.deposit.freeHours}
            active={active && !appointment.arrivedAt}
            start={appointment.startAt.toISOString()}
          />
        )}
        <article className="public-appointment-ticket mt-7">
          <div className="public-ticket-notch public-ticket-notch-left" />
          <div className="public-ticket-notch public-ticket-notch-right" />
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-dashed border-[var(--public-border)] px-5 pb-5 pt-6 sm:px-8">
            <div>
              <p className="text-[10px] uppercase tracking-[.18em] text-[var(--public-muted)]">
                {shop.name}
              </p>
              <h2 className="mt-2 font-display text-2xl">
                {appointment.service.name}
              </h2>
              <p className="mt-2 text-xs text-[var(--public-muted)]">
                {appointment.service.durationMin} min · Cita online
              </p>
            </div>
            <span
              className={`public-appointment-status public-status-${status.tone}`}
            >
              {status.label}
            </span>
          </div>
          <div className="grid gap-5 px-5 py-5 sm:grid-cols-2 sm:px-8">
            <div className="public-appointment-detail">
              <CalendarDays size={17} />
              <div>
                <small>Fecha y hora</small>
                <p className="mt-1 text-sm capitalize">{appointmentDate}</p>
              </div>
            </div>
            <div className="public-appointment-detail">
              <UserRound size={17} />
              <div>
                <small>Barbero</small>
                <p className="mt-1 text-sm">{appointment.barber.displayName}</p>
              </div>
            </div>
            <div className="public-appointment-detail">
              <Scissors size={17} />
              <div>
                <small>Cliente</small>
                <p className="mt-1 text-sm">Datos reservados</p>
              </div>
            </div>
            <div className="public-appointment-detail">
              <Clock3 size={17} />
              <div>
                <small>
                  {appointment.ticket ? "Total del ticket" : "Total"}
                </small>
                {appointment.redemption && (
                  <p>
                    Canje de membresía · S/{" "}
                    {(appointment.redemption.covered / 100).toFixed(2)}
                  </p>
                )}
                {appointment.ticket &&
                  (
                    appointment.ticket as import("@/lib/ticket").Ticket
                  ).items.map((i, k) => (
                    <small key={k} className="block">
                      {i.quantity} × {i.name} · S/ {(i.amount / 100).toFixed(2)}
                    </small>
                  ))}
                <p className="mt-1 text-sm font-semibold text-[var(--public-accent)]">
                  S/{" "}
                  {(appointment.ticket
                    ? (appointment.ticket as { total: number }).total / 100
                    : Number(appointment.priceFinal)
                  ).toFixed(2)}
                </p>
              </div>
            </div>
          </div>
          <div className="border-t border-dashed border-[var(--public-border)] px-5 py-4 sm:px-8">
            <p className="text-[10px] uppercase tracking-wider text-[var(--public-muted)]">
              Código de reserva
            </p>
            <p className="mt-1 break-all font-mono text-xs text-[var(--public-cream)]">
              {appointment.publicToken}
            </p>
          </div>
          {appointment.loyaltyEntry && (
            <div className="border-t border-[var(--public-border)] p-5">
              <b>Beneficios de esta visita</b>
              <p className="mt-2 text-sm">
                Ahorraste S/ {appointment.loyaltyEntry.discount.toFixed(2)} ·
                Ganaste {appointment.loyaltyEntry.earned} pts · Usaste{" "}
                {appointment.loyaltyEntry.spent} pts
              </p>
            </div>
          )}
        </article>
        {active && (
          <>
            <CalendarLink
              appointment={{
                id: appointment.id,
                startAt: appointment.startAt.toISOString(),
                endAt: appointment.endAt.toISOString(),
                status: appointment.status,
              }}
              shop={shop.name}
              service={appointment.service.name}
            />
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {whatsappNumber ? (
                <>
                  <a
                    className="public-button px-4 py-3 text-sm"
                    href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(rescheduleMessage)}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Reprogramar por WhatsApp <ArrowUpRight size={15} />
                  </a>
                  <a
                    className="public-ghost-button px-4 py-3 text-sm"
                    href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(cancelMessage)}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Solicitar cancelación
                  </a>
                </>
              ) : shop.phone ? (
                <a
                  className="public-button px-4 py-3 text-sm sm:col-span-2"
                  href={`tel:${shop.phone}`}
                >
                  Llamar para reprogramar o cancelar
                </a>
              ) : (
                <p className="text-center text-xs text-[var(--public-muted)] sm:col-span-2">
                  Comunícate con la barbería para gestionar cambios en tu cita.
                </p>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
