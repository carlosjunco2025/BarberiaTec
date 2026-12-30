import { publicAccess } from "@/server/saas";
import { notFound } from "next/navigation";
import { ProductDetail } from "@/components/public/ProductDetail";
import { prisma } from "@/lib/prisma";
import PublicationMaintenance from "@/components/public/PublicationMaintenance";
import { publicMaintenance } from "@/server/publication-mode";

export default async function ProductoDetallePage({
  params,
}: {
  params: Promise<{ slug: string; id: string }>;
}) {
  const { slug, id } = await params;
  if (!(await publicAccess(slug))) notFound();
  const paused = await publicMaintenance(slug);
  if (paused) return <PublicationMaintenance name={paused} slug={slug} />;
  const shop = await prisma.barbershop.findUnique({
    where: { slug },
    select: { id: true, name: true, whatsapp: true },
  });
  if (!shop) notFound();
  const product = await prisma.product.findFirst({
    where: { id, barbershopId: shop.id, visible: true },
  });
  if (!product) notFound();
  const related = await prisma.product.findMany({
    where: {
      barbershopId: shop.id,
      visible: true,
      stock: { gt: 0 },
      id: { not: product.id },
    },
    orderBy: { createdAt: "desc" },
    take: 4,
  });

  return (
    <ProductDetail
      slug={slug}
      shopName={shop.name}
      shopWhatsapp={shop.whatsapp}
      product={{
        id: product.id,
        name: product.name,
        imageUrl: product.imageUrl,
        price: Number(product.price),
        stock: product.stock,
        lowStockAlert: product.lowStockAlert,
      }}
      related={related.map((item) => ({
        id: item.id,
        name: item.name,
        imageUrl: item.imageUrl,
        price: Number(item.price),
        stock: item.stock,
        lowStockAlert: item.lowStockAlert,
      }))}
    />
  );
}
