import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";

export default async function MiCitaPage({ params }: { params: Promise<{ slug: string; token: string }> }) {
  const { slug, token } = await params;
  const shop = await prisma.barbershop.findUnique({ where: { slug } });
  if (!shop) notFound();
  const appt = await prisma.appointment.findUnique({
    where: { publicToken: token },
    include: { service: true, barber: true, customer: true },
  });
  if (!appt || appt.barbershopId !== shop.id) notFound();

  return (
    <div className="min-h-screen max-w-xl mx-auto px-4 py-8">
      <Link href={`/${slug}`} className="text-[var(--accent)] text-sm hover:underline">← Volver</Link>
      <h1 className="text-3xl font-display mt-4 mb-6">Mi cita</h1>
      <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-6 space-y-2">
        <p><span className="text-[var(--muted)]">Servicio:</span> {appt.service.name}</p>
        <p><span className="text-[var(--muted)]">Barbero:</span> {appt.barber.displayName}</p>
        <p><span className="text-[var(--muted)]">Fecha:</span> {new Date(appt.startAt).toLocaleString("es-PE")}</p>
        <p><span className="text-[var(--muted)]">Estado:</span> {appt.status}</p>
        <p><span className="text-[var(--muted)]">Precio:</span> S/ {Number(appt.priceFinal).toFixed(2)}</p>
      </div>
      <p className="text-[var(--muted)] text-sm mt-4">Para cancelar o reprogramar, contacta a la barbería por WhatsApp.</p>
    </div>
  );
}
