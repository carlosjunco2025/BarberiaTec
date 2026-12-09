import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";

export default async function ProductosPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const shop = await prisma.barbershop.findUnique({ where: { slug } });
  if (!shop) notFound();
  const products = await prisma.product.findMany({ where: { barbershopId: shop.id, visible: true } });
  return (
    <div className="min-h-screen max-w-6xl mx-auto px-4 py-8">
      <Link href={`/${slug}`} className="text-[var(--accent)] text-sm hover:underline">← Volver</Link>
      <h1 className="text-3xl font-display mt-4 mb-6">Productos</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {products.map((p) => (
          <div key={p.id} className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-5">
            <h2 className="font-display text-xl">{p.name}</h2>
            <p className="mt-2 font-semibold">S/ {Number(p.price).toFixed(2)}</p>
            {p.stock <= p.lowStockAlert && <p className="text-yellow-400 text-xs mt-2">Stock bajo</p>}
          </div>
        ))}
      </div>
    </div>
  );
}
