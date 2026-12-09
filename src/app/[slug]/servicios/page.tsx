import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";

export default async function ServiciosPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const shop = await prisma.barbershop.findUnique({ where: { slug } });
  if (!shop) notFound();
  const services = await prisma.service.findMany({ where: { barbershopId: shop.id, visible: true }, orderBy: { category: "asc" } });

  return (
    <div className="min-h-screen max-w-6xl mx-auto px-4 py-8">
      <Link href={`/${slug}`} className="text-[var(--accent)] text-sm hover:underline">← Volver</Link>
      <h1 className="text-3xl font-display mt-4 mb-6">Servicios</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {services.map((s) => (
          <div key={s.id} className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-5">
            <p className="text-[var(--accent)] text-xs uppercase">{s.category}</p>
            <h2 className="font-display text-xl mt-1">{s.name}</h2>
            <p className="text-[var(--muted)] text-sm mt-2">{s.description ?? ""}</p>
            <div className="flex justify-between items-center mt-4">
              <span className="text-sm text-[var(--muted)]">{s.durationMin} min</span>
              <span className="font-semibold">S/ {Number(s.price).toFixed(2)}</span>
            </div>
            <Link href={`/${slug}/reservar?serviceId=${s.id}`} className="mt-4 block text-center bg-[var(--accent)] text-black py-2 rounded-lg font-medium hover:opacity-90">
              Reservar
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
