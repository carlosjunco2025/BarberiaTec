import { publicAccess } from "@/server/saas";
import { notFound } from "next/navigation";
import { ProductCatalog } from "@/components/public/ProductCatalog";
import { prisma } from "@/lib/prisma";
import PublicationMaintenance from "@/components/public/PublicationMaintenance";
import { publicMaintenance } from "@/server/publication-mode";

export default async function ProductosPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ cart?: string }>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  if (!(await publicAccess(slug))) notFound();
  const paused = await publicMaintenance(slug);
  if (paused) return <PublicationMaintenance name={paused} slug={slug} />;
  const shop = await prisma.barbershop.findUnique({
    where: { slug },
    select: { id: true, name: true, whatsapp: true, phone: true },
  });
  if (!shop) notFound();
  const products = await prisma.product.findMany({
    where: { barbershopId: shop.id, visible: true },
    orderBy: [{ createdAt: "desc" }, { name: "asc" }],
  });
  return (
    <ProductCatalog
      key={query.cart === "1" ? "cart-open" : "catalog"}
      slug={slug}
      shopName={shop.name}
      shopWhatsapp={shop.whatsapp}
      shopPhone={shop.phone}
      initialCartOpen={query.cart === "1"}
      products={products.map((product) => ({
        id: product.id,
        name: product.name,
        imageUrl: product.imageUrl,
        price: Number(product.price),
        stock: product.stock,
        lowStockAlert: product.lowStockAlert,
      }))}
    />
  );
}
