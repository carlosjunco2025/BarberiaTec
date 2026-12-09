import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";

export default async function BarbershopHome({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const shop = await prisma.barbershop.findUnique({
    where: { slug },
    include: {
      services: { where: { visible: true }, take: 4 },
      barbers: { where: { active: true }, take: 4 },
      reviews: { take: 3, orderBy: { createdAt: "desc" } },
    },
  });
  if (!shop) notFound();

  return (
    <div className="min-h-screen">
      <header className="border-b border-[var(--border)] px-4 py-4 flex items-center justify-between max-w-6xl mx-auto">
        <h1 className="text-2xl font-display text-[var(--accent)]">{shop.name}</h1>
        <nav className="flex gap-4 text-sm">
          <Link href={`/${slug}/servicios`} className="hover:text-[var(--accent)]">Servicios</Link>
          <Link href={`/${slug}/reservar`} className="hover:text-[var(--accent)]">Reservar</Link>
          <Link href={`/${slug}/contacto`} className="hover:text-[var(--accent)]">Contacto</Link>
        </nav>
      </header>
      <section className="max-w-6xl mx-auto px-4 py-12">
        <div className="rounded-2xl bg-[var(--surface)] p-8 md:p-12 border border-[var(--border)]">
          <p className="text-[var(--accent)] uppercase tracking-widest text-sm mb-2">Barbería Premium</p>
          <h2 className="text-4xl md:text-5xl font-display mb-4">Estilo que habla por ti</h2>
          <p className="text-[var(--muted)] max-w-xl mb-6">{shop.address ?? "Tu barbería de confianza"}</p>
          <Link href={`/${slug}/reservar`} className="inline-block bg-[var(--accent)] text-black px-6 py-3 rounded-lg font-semibold hover:opacity-90 transition">
            Reservar ahora
          </Link>
        </div>
      </section>
      <section className="max-w-6xl mx-auto px-4 py-8">
        <h3 className="text-2xl font-display mb-6">Servicios destacados</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {shop.services.map((s) => (
            <div key={s.id} className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-4">
              <p className="text-[var(--accent)] text-xs uppercase">{s.category}</p>
              <h4 className="font-display text-lg mt-1">{s.name}</h4>
              <p className="text-[var(--muted)] text-sm mt-2">{s.durationMin} min</p>
              <p className="mt-3 font-semibold">S/ {Number(s.price).toFixed(2)}</p>
            </div>
          ))}
        </div>
        <div className="mt-6">
          <Link href={`/${slug}/servicios`} className="text-[var(--accent)] hover:underline">Ver todos los servicios →</Link>
        </div>
      </section>
      <section className="max-w-6xl mx-auto px-4 py-8">
        <h3 className="text-2xl font-display mb-6">Nuestro equipo</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {shop.barbers.map((b) => (
            <div key={b.id} className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-4">
              <div className="w-16 h-16 rounded-full bg-[var(--border)] mb-3" />
              <h4 className="font-semibold">{b.displayName}</h4>
              <p className="text-[var(--muted)] text-sm">{b.specialty ?? "Barbero"}</p>
            </div>
          ))}
        </div>
      </section>
      <footer className="border-t border-[var(--border)] mt-12 py-8 px-4 text-center text-[var(--muted)] text-sm">
        <p>{shop.address}</p>
        <p className="mt-2">© {new Date().getFullYear()} {shop.name}</p>
      </footer>
    </div>
  );
}
