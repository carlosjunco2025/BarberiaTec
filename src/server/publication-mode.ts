import { cache } from "react";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { lockShop } from "@/server/saas";
import { recordPublicationEvent } from "@/server/publication-events";

export const publicMaintenance = cache(async (slug: string) => {
  const shop = await prisma.barbershop.findUnique({
    where: { slug }, select: { name: true, site: { select: { maintenanceMode: true } } },
  });
  return shop?.site?.maintenanceMode ? shop.name : null;
});

export class PublicationPaused extends Error {}

export async function assertOnlineBookingOpen(tx: Prisma.TransactionClient, shopId: string) {
  const site = await tx.siteEdition.findUnique({
    where: { barbershopId: shopId }, select: { maintenanceMode: true },
  });
  if (site?.maintenanceMode) throw new PublicationPaused("Reservas en mantenimiento");
}

export async function setMaintenanceMode(shopId: string, maintenanceMode: boolean) {
  return prisma.$transaction(async (tx) => {
    await lockShop(tx, shopId);
    const current = await tx.siteEdition.findUnique({
      where: { barbershopId: shopId }, select: { maintenanceMode: true, publishedRevision: true },
    });
    if ((current?.maintenanceMode ?? false) === maintenanceMode) return { maintenanceMode };
    const revision = (current?.publishedRevision ?? 0) + 1;
    await tx.siteEdition.upsert({
      where: { barbershopId: shopId },
      create: { barbershopId: shopId, maintenanceMode, publishedRevision: revision },
      update: { maintenanceMode, publishedRevision: { increment: 1 } },
    });
    await recordPublicationEvent(tx, shopId, maintenanceMode ? "paused" : "resumed", revision);
    return { maintenanceMode };
  });
}
