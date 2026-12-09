import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";

export default async function BarberosPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const shop = await prisma.barbershop.findUnique({ where: { slug } });
  if (!shop) notFound();
  const barbers = await prisma.barber.findMany({ where: { barbershopId: shop.id, active: true } });
  return (
    <div className="min-h-screen max-w-6xl mx-auto px-4 py-8">
      <Link href={`/${slug}`} className="text-[var(--accent)] text-sm hover:underline">← Volver</Link>
      <h1 className="text-3xl font-display mt-4 mb-6">Equipo</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {barbers.map((b) => (
          <div key={b.id} className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-5">
            <h2 className="font-display text-xl">{b.displayName}</h2>
            <p className="text-[var(--muted)] text-sm mt-1">{b.specialty ?? "Barbero profesional"}</p>
            <p className="text-sm mt-3">{b.bio ?? "Listo para atenderte."}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
