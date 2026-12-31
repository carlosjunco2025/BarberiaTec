import { homeData } from "@/components/public/ShopHome";
import { getPublicHours } from "@/lib/public-hours";
import { snapshots, levelFor } from "@/lib/site";
import "../../[slug]/atelier.css";
import "@/components/public/collections.css";
import { context } from "../common";
import { prisma } from "@/lib/prisma";
import { getSite, siteSchema } from "@/lib/site";
import { Editor } from "./Editor";
export default async function Design({
  searchParams,
}: {
  searchParams: Promise<{ foto?: string }>;
}) {
  const { foto } = await searchParams;
  const { barbershopId } = await context(true);
  const shop = await prisma.barbershop.findUniqueOrThrow({
    where: { id: barbershopId },
    include: {
      site: true,
      subscription: { select: { plan: { select: { name: true } } } },
    },
  });
  const [products, barbers, services] = await Promise.all([
    prisma.product.findMany({
      where: { barbershopId },
      select: {
        id: true,
        name: true,
        imageUrl: true,
        price: true,
        stock: true,
        lowStockAlert: true,
        visible: true,
      },
      orderBy: { name: "asc" },
    }),
    prisma.barber.findMany({
      where: { barbershopId },
      select: {
        id: true,
        displayName: true,
        photoUrl: true,
        reviews: {
          orderBy: { createdAt: "desc" },
          take: 4,
          select: { id: true, rating: true, customerName: true, comment: true },
        },
      },
      orderBy: { displayName: "asc" },
    }),
    prisma.service.findMany({
      where: { barbershopId },
      select: { id: true, name: true, imageUrl: true },
      orderBy: { name: "asc" },
    }),
  ]);
  const draft = shop.site?.draft;
  const site = draft
    ? siteSchema.parse(JSON.parse(draft))
    : getSite(shop, shop.site?.published);
  return (
    <Editor
      start={typeof foto === "string" ? foto : ""}
      catalog={{
        products: products.map((p) => ({ ...p, price: Number(p.price) })),
        barbers,
        services,
      }}
      initial={site}
      level={levelFor(shop.subscription?.plan.name)}
      previous={snapshots(shop.site?.published)}
      data={await homeData({ slug: shop.slug, preview: site })}
      hours={await getPublicHours(shop.id)}
      slug={shop.slug}
      name={shop.name}
      version={shop.site?.version ?? 0}
      draft={!!draft}
    />
  );
}
