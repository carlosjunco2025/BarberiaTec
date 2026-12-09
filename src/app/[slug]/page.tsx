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
      <header className="border-b border-[var(--border)]">
        <div className="container-page py-5 flex items-center justify-between">
          <h1 className="text-2xl font-display text-[var(--accent)]">{shop.name}</h1>
          <nav className="flex flex-wrap gap-4 text-sm">
            <Link href={`/${slug}/servicios`} className="hover:text-[var(--accent)]">Servicios</Link>
            <Link href={`/${slug}/barberos`} className="hover:text-[var(--accent)]">Barberos</Link>
            <Link href={`/${slug}/productos`} className="hover:text-[var(--accent)]">Productos</Link>
            <Link href={`/${slug}/reservar`} className="hover:text-[var(--accent)]">Reservar</Link>
            <Link href={`/${slug}/contacto`} className="hover:text-[var(--accent)]">Contacto</Link>
          </nav>
        </div>
      </header>

      <section className="container-page py-10 md:py-14">
        <div className="card p-8 md:p-12">
          <div className="grid md:grid-cols-2 gap-8 items-center">
            <div>
              <p className="badge inline-block mb-3">Barbería Premium</p>
              <h2 className="text-4xl md:text-6xl font-display leading-tight mb-4">Estilo que<br/>habla por ti</h2>
              <p className="text-[var(--muted)] max-w-xl mb-6">{shop.address ?? "Tu barbería de confianza. Reserva en segundos y llega con todo listo."}</p>
              <div className="flex flex-wrap gap-3">
                <Link href={`/${slug}/reservar`} className="btn-primary">Reservar ahora</Link>
                <Link href={`/${slug}/servicios`} className="px-4 py-2 rounded-xl border border-[var(--border)] hover:border-[var(--accent)]">Ver servicios</Link>
              </div>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-6">
              <p className="text-sm text-[var(--muted)]">Horarios y atención</p>
              <p className="mt-2 font-display text-2xl">Rápido. Preciso. Premium.</p>
              <div className="mt-4 space-y-2 text-sm">
                <p><span className="text-[var(--muted)]">WhatsApp:</span> {shop.whatsapp ?? "—"}</p>
                <p><span className="text-[var(--muted)]">Teléfono:</span> {shop.phone ?? "—"}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="container-page py-8">
        <div className="flex items-end justify-between gap-4 mb-6">
          <h3 className="text-2xl md:text-3xl font-display">Servicios destacados</h3>
          <Link href={`/${slug}/servicios`} className="text-[var(--accent)] hover:underline text-sm">Ver todos →</Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {shop.services.map((s) => (
            <div key={s.id} className="card p-5 hover:border-[var(--accent)] transition">
              <p className="text-[var(--accent)] text-xs uppercase tracking-wide">{s.category}</p>
              <h4 className="font-display text-xl mt-2">{s.name}</h4>
              <p className="text-[var(--muted)] text-sm mt-2">{s.durationMin} min</p>
              <p className="mt-4 font-semibold">S/ {Number(s.price).toFixed(2)}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container-page py-8">
        <div className="flex items-end justify-between gap-4 mb-6">
          <h3 className="text-2xl md:text-3xl font-display">Nuestro equipo</h3>
          <Link href={`/${slug}/barberos`} className="text-[var(--accent)] hover:underline text-sm">Ver equipo →</Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {shop.barbers.map((b) => (
            <div key={b.id} className="card p-5">
              <div className="w-14 h-14 rounded-full bg-[var(--surface-2)] border border-[var(--border)] mb-3" />
              <h4 className="font-semibold">{b.displayName}</h4>
              <p className="text-[var(--muted)] text-sm">{b.specialty ?? "Barbero profesional"}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-[var(--border)] mt-12 py-10">
        <div className="container-page text-sm text-[var(--muted)]">
          <p>{shop.address}</p>
          <p className="mt-2">© {new Date().getFullYear()} {shop.name}</p>
        </div>
      </footer>
    </div>
  );
}
