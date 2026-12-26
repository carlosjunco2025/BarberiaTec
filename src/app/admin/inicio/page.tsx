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
      services: { where: { visible: true }, select: { durationMin: true } },
      barbers: {
        where: { active: true },
        select: {
          id: true,
          displayName: true,
          _count: { select: { schedules: true } },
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
  const hasService = shop.services.length > 0;
  const scheduled = shop.barbers.some((b) => b._count.schedules);
  const ready = hasService && scheduled;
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
    ["Reservas", ready],
  ] as const;
  const origin =
    process.env.NEXT_PUBLIC_APP_URL || process.env.NEXTAUTH_URL || "";
  const paid = shop.invitations.filter(
    (i) => i.shop.subscription?.orders.length,
  ).length;
  return (
    <div className="startBT">
      <span>APERTURA / {shop.name}</span>
      <h1>{ready ? "Tu enlace de reservas" : "Prepara tu primera reserva"}</h1>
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
            name: shop.name,
            address: shop.address ?? "",
            whatsapp: shop.whatsapp ?? "",
            primaryColor: shop.primaryColor,
            version: shop.updatedAt.toISOString(),
          }}
          team={shop.barbers}
        />
      )}
      {ready && <Share origin={origin} slug={shop.slug} name={shop.name} />}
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
            crea su cuenta y una conversión al verificar su primer pago. No se
            aplican descuentos ni cargos.
          </p>
          <Share origin={origin} slug={shop.slug} name={shop.name} invite />
        </div>
        <div className="startStats">
          <strong>{shop.invitations.length}</strong> Registros{" "}
          <strong>{paid}</strong> Primeros pagos
        </div>
      </section>
    </div>
  );
}
