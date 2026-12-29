import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const root = (
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.NEXTAUTH_URL ||
    ""
  ).replace(/\/$/, "");
  if (!root.startsWith("https://")) return [];
  const shops = await prisma.barbershop.findMany({
    where: {
      subscription: { suspended: false, endsAt: { gt: new Date() } },
      services: { some: { visible: true } },
      barbers: { some: { active: true, schedules: { some: {} } } },
    },
    select: { slug: true },
  });
  return [
    { url: root + "/" },
    { url: root + "/blog" },
    ...(
      await prisma.story.findMany({
        where: { published: true },
        select: { slug: true, updatedAt: true },
      })
    ).map((p) => ({
      url: root + "/blog/" + p.slug,
      lastModified: p.updatedAt,
    })),
    ...shops.flatMap((s) =>
      ["", "/servicios", "/barberos", "/contacto"].map((path) => ({
        url: root + "/" + s.slug + path,
      })),
    ),
  ];
}
