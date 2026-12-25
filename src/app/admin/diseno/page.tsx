import { context } from "../common";
import { prisma } from "@/lib/prisma";
import { getSite, siteSchema } from "@/lib/site";
import { Editor } from "./Editor";
export default async function Design() {
  const { barbershopId } = await context(true);
  const shop = await prisma.barbershop.findUniqueOrThrow({
    where: { id: barbershopId },
    include: { site: true },
  });
  const draft = shop.site?.draft;
  const site = draft
    ? siteSchema.parse(JSON.parse(draft))
    : getSite(shop, shop.site?.published);
  return (
    <Editor
      initial={site}
      slug={shop.slug}
      name={shop.name}
      version={shop.site?.version ?? 0}
      draft={!!draft}
    />
  );
}
