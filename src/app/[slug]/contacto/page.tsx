import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";

export default async function ContactoPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const shop = await prisma.barbershop.findUnique({ where: { slug } });
  if (!shop) notFound();
  return (
    <div className="min-h-screen max-w-2xl mx-auto px-4 py-8">
      <Link href={`/${slug}`} className="text-[var(--accent)] text-sm hover:underline">← Volver</Link>
      <h1 className="text-3xl font-display mt-4 mb-6">Contacto</h1>
      <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-6 space-y-3">
        <p><span className="text-[var(--muted)]">Dirección:</span> {shop.address ?? "-"}</p>
        <p><span className="text-[var(--muted)]">Teléfono:</span> {shop.phone ?? "-"}</p>
        <p><span className="text-[var(--muted)]">WhatsApp:</span> {shop.whatsapp ?? "-"}</p>
        {shop.mapsUrl && <a href={shop.mapsUrl} className="text-[var(--accent)] hover:underline" target="_blank" rel="noreferrer">Ver mapa</a>}
      </div>
    </div>
  );
}
