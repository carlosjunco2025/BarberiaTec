import { prisma } from "@/lib/prisma";
import { SITE_STORAGE_WARNING } from "@/lib/site-storage";

export const SHOP_PAGE_SIZE = 50;

export async function infrastructureSummary() {
  const [shops, published, latest, storage] = await Promise.all([
    prisma.barbershop.count(),
    prisma.siteEdition.count({ where: { published: { not: null } } }),
    prisma.siteEdition.aggregate({ _max: { publishedAt: true } }),
    prisma.$queryRaw<{ bytes: bigint; near: bigint }[]> `
      SELECT COALESCE(SUM(usage.bytes), 0)::bigint AS bytes,
        COUNT(*) FILTER (WHERE usage.bytes >= ${SITE_STORAGE_WARNING})::bigint AS near
      FROM (
        SELECT "barbershopId", SUM(COALESCE("encodedBytes", length("webp"))) AS bytes
        FROM "SiteAsset" GROUP BY "barbershopId"
      ) usage
    `,
  ]);
  return {
    shops, published, latest: latest._max.publishedAt,
    bytes: Number(storage[0]?.bytes ?? 0), near: Number(storage[0]?.near ?? 0),
  };
}

type ShopMetric = {
  id: string; name: string; slug: string; published: boolean;
  publishedAt: Date | null; publishedRevision: number | null; bytes: bigint;
};

export function shopMetrics(page: number) {
  return prisma.$queryRaw<ShopMetric[]>`
    WITH selected AS (
      SELECT id, name, slug FROM "Barbershop"
      ORDER BY name, id LIMIT ${SHOP_PAGE_SIZE} OFFSET ${(page - 1) * SHOP_PAGE_SIZE}
    )
    SELECT b.id, b.name, b.slug, (s.published IS NOT NULL) AS published,
      s."publishedAt", s."publishedRevision",
      COALESCE((
        SELECT SUM(COALESCE(a."encodedBytes", length(a.webp))) FROM "SiteAsset" a WHERE a."barbershopId" = b.id
      ), 0)::bigint AS bytes
    FROM selected b LEFT JOIN "SiteEdition" s ON s."barbershopId" = b.id
    ORDER BY b.name, b.id
  `;
}

export async function publicationActivity() {
  const events = await prisma.platformEvent.findMany({
    where: { detail: { startsWith: "site.publication." } },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 20,
    select: { id: true, shopId: true, detail: true, createdAt: true },
  });
  const ids = [...new Set(events.flatMap((event) => event.shopId ? [event.shopId] : []))];
  const shops = await prisma.barbershop.findMany({
    where: { id: { in: ids } }, select: { id: true, name: true },
  });
  const names = new Map(shops.map((shop) => [shop.id, shop.name]));
  return events.map((event) => ({
    ...event, shopName: event.shopId ? names.get(event.shopId) ?? "Barbería eliminada" : "Sin barbería",
  }));
}
