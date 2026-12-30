import { context } from "../common";
import { prisma } from "@/lib/prisma";
import DomainPublication from "./DomainPublication";

export default async function DomainPage() {
  const { barbershopId } = await context(true);
  const shop = await prisma.barbershop.findUniqueOrThrow({
    where: { id: barbershopId },
    select: { slug: true, site: { select: { publishedAt: true, maintenanceMode: true } } },
  });
  return <DomainPublication slug={shop.slug} publishedAt={shop.site?.publishedAt?.toISOString() ?? null}
    maintenanceMode={shop.site?.maintenanceMode ?? false} />;
}
