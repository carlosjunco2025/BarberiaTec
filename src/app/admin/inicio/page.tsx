import Opinion from "./Opinion";
import { progress25, prompts25, checkDays } from "@/lib/trimly";
import Import from "./Import";
import { levelFor } from "@/lib/site";
import { buildDates, limaBounds } from "@/lib/public-booking";
import { calculateSlots } from "@/server/availability";
import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Setup, Share } from "./wizard";
import "./start.css";

export default async function Start() {
  const user = await requireAdmin();
  if (user?.role !== "OWNER") redirect("/admin");
  const shop = await prisma.barbershop.findUniqueOrThrow({
    where: { id: user.barbershopId },
    include: {
      activation: true,
      pilotRun: true,
      site: { select: { version: true } },
      subscription: { select: { plan: { select: { name: true } } } },
      services: {
        where: { visible: true },
        orderBy: { durationMin: "asc" },
        take: 1,
        select: { durationMin: true, name: true },
      },
      barbers: {
        where: { active: true },
        select: {
          id: true,
          displayName: true,
          schedules: { orderBy: { startTime: "asc" } },
        },
      },
      invitations: {
        select: {
          shop: {
            select: {
              subscription: {
                select: {
                  orders: {
                    where: { state: "PAID" },
                    take: 1,
                    select: { id: true },
                  },
                },
              },
            },
          },
        },
      },
    },
  });
  const pilot =
    shop.pilotRun && !shop.pilotRun.closed
      ? progress25(shop.pilotRun.started, shop.pilotRun.ends, new Date())
      : null;
  const hasService = shop.services.length > 0;
  const scheduled = shop.barbers.some((b) => b.schedules.length);
  const ready = hasService && scheduled;
  let turn = "";
  if (ready) {
    const staff = shop.barbers.filter((b) => b.schedules.length);
    const days = buildDates().slice(0, 7);
    const now = new Date();
    const range = {
      barberId: { in: staff.map((b) => b.id) },
      startAt: { lt: limaBounds(days[6].value).lt },
      endAt: { gt: limaBounds(days[0].value).gte },
    };
    const select = { barberId: true, startAt: true, endAt: true };
    const [blocks, appointments] = await Promise.all([
      prisma.timeBlock.findMany({ where: range, select }),
      prisma.appointment.findMany({
        where: {
          ...range,
          barbershopId: shop.id,
          status: { not: "CANCELLED" },
          NOT: {
            deposit: { is: { state: "waiting", expiresAt: { lte: now } } },
          },
        },
        select,
      }),
    ]);
    for (const date of days) {
      const weekday = new Date(date.value).getUTCDay();
      const slots = staff.map((b) =>
        calculateSlots({
          dateStr: date.value,
          serviceDurationMin: shop.services[0].durationMin,
          now,
          schedules: b.schedules.filter((s) => s.dayOfWeek === weekday),
          blocks: blocks.filter((s) => s.barberId === b.id),
          appts: appointments.filter((s) => s.barberId === b.id),
        }),
      );
      const first = slots
        .flatMap((group, i) =>
          group.map((s) => ({ name: staff[i].displayName, start: s.start })),
        )
        .sort((a, b) => a.start.localeCompare(b.start))[0];
      if (first) {
        turn =
          shop.services[0].name +
          " con " +
          first.name +
          " · " +
          new Date(first.start).toLocaleString("es-PE", {
            timeZone: "America/Lima",
            weekday: "long",
            day: "numeric",
            month: "short",
            hour: "2-digit",
            minute: "2-digit",
          });
        break;
      }
    }
  }
  const branded = !!shop.activation?.brandAt || (!shop.activation && ready);
  const action = !branded
    ? "brand"
    : !hasService
      ? "service"
      : !scheduled
        ? "schedule"
        : "share";
  const steps = [
    ["Marca", branded],
    ["Servicio", hasService],
    ["Equipo y horario", scheduled],
    ["Disponibilidad", !!turn],
  ] as const;
  const origin =
    process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_APP_URL || "";
  const rewards = await prisma.reward.findMany({
    where: { inviter: shop.id },
    orderBy: { createdAt: "desc" },
  });
  const paid = shop.invitations.filter(
    (i) => i.shop.subscription?.orders.length,
  ).length;
  return (
    <div className="startBT">
      {pilot && (
        <Opinion
          day={pilot.day}
          task={
            pilot.expired
              ? "Revisa los resultados de la prueba"
              : !ready
                ? "Configura tus servicios y horarios"
                : !turn
                  ? "Revisa los próximos horarios disponibles"
                  : prompts25[Math.max(1, checkDays.indexOf(pilot.due))]
          }
        />
      )}
      <span>APERTURA / {shop.name}</span>
      <h1>{ready ? "Tu enlace de reservas" : "Prepara tu primera reserva"}</h1>
      <p>
        {steps.filter((s) => s[1]).length} de 4 pasos ·{" "}
        {turn
          ? "Agenda disponible"
          : "Configuración guiada · objetivo de 5 minutos"}
      </p>
      <progress
        aria-label="Progreso de apertura"
        max={4}
        value={steps.filter((s) => s[1]).length}
      />
      <ol>
        {steps.map(([title, done], i) => (
          <li key={title} data-done={done}>
            {done ? "✓" : "0" + (i + 1)} · {title}
          </li>
        ))}
      </ol>
      {action !== "share" && (
        <Setup
          key={action}
          action={action}
          shop={{
            slug: shop.slug,
            level: shop.site ? null : levelFor(shop.subscription?.plan.name),
            name: shop.name,
            address: shop.address ?? "",
            whatsapp: shop.whatsapp ?? "",
            primaryColor: shop.primaryColor,
            version: shop.updatedAt.toISOString(),
          }}
          team={shop.barbers.map(({ id, displayName }) => ({
            id,
            displayName,
          }))}
        />
      )}
      {ready && (
        <div className="turn22">
          <span>{turn ? "PRIMER TURNO LIBRE · LIMA" : "REVISA TU AGENDA"}</span>
          <h2>
            {turn || "Sin turnos disponibles durante los próximos 7 días."}
          </h2>
          <Link href="/admin/horarios">Editar horarios ↗</Link>
        </div>
      )}
      {turn && <Share origin={origin} slug={shop.slug} name={shop.name} />}
      <Import />
      <div className="startLinks">
        <Link href="/admin/diseno">Logo y diseño web ↗</Link>
        <Link href="/admin/catalogo">Catálogo ↗</Link>
        <Link href="/admin/barberos">Barberos ↗</Link>
        <Link href="/admin/cola">QR para llegadas sin cita ↗</Link>
        <Link href="/admin/horarios">Horarios ↗</Link>
      </div>
      <section className="startCard">
        <div>
          <span>RECOMENDACIONES</span>
          <h2>Invita a otra barbería</h2>
          <p>
            Comparte tu enlace. Contamos una recomendación cuando otra barbería
            crea su cuenta y una conversión al verificar su primer pago. Por
            cada primera cuota verificada puedes recibir 15 días adicionales,
            hasta diez recomendaciones válidas. Se excluyen autorreferidos,
            invitaciones recíprocas y teléfonos coincidentes.
          </p>
          <Share origin={origin} slug={shop.slug} name={shop.name} invite />
          <details>
            <summary>Historial · {rewards.length * 15} días concedidos</summary>
            {rewards.map((r) => (
              <p key={r.invited}>
                {r.createdAt.toLocaleDateString("es-PE", {
                  timeZone: "America/Lima",
                })}{" "}
                · +{r.days} días
              </p>
            ))}
          </details>
        </div>
        <div className="startStats">
          <strong>{shop.invitations.length}</strong> Registros{" "}
          <strong>{paid}</strong> Primeros pagos
        </div>
      </section>
    </div>
  );
}
