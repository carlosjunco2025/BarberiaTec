import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import { getSite } from "@/lib/site";
import { portableSite } from "@/lib/site-portability";
import {
  catalogNameConflicts, configurationSchema, duplicateScheduledNames, matchSchedules, sameCatalogNames, type CatalogTransfer,
} from "@/lib/configuration-portability";
import { accessible, lockShop, Rule } from "@/server/saas";

export class ConfigurationExportError extends Error {}

export async function exportConfiguration(barbershopId: string) {
  const [shop, services, products, barbers] = await Promise.all([
    prisma.barbershop.findUniqueOrThrow({ where: { id: barbershopId }, include: { site: true } }),
    prisma.service.findMany({ where: { barbershopId }, orderBy: { name: "asc" } }),
    prisma.product.findMany({ where: { barbershopId }, orderBy: { name: "asc" } }),
    prisma.barber.findMany({ where: { barbershopId }, select: {
      id: true, displayName: true,
      schedules: { orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }] },
    } }),
  ]);
  const duplicates = duplicateScheduledNames(barbers);
  if (duplicates.length) {
    throw new ConfigurationExportError("Los horarios requieren nombres de barbero únicos · " + duplicates.join(", "));
  }
  const notes: string[] = [];
  const site = getSite(shop, shop.site?.published);
  function image(url: string | null, label: string, key: string) {
    if (!url) return null;
    if (url.startsWith("https://")) return url;
    if (/^\/api\/fotos\/[a-z0-9]{20,40}$/.test(url) && !site.media[key] &&
        Object.keys(site.media).length < 500) {
      site.media[key] = [{ image: url, title: label.trim().slice(0, 50) }];
      notes.push("Foto base incluida en el diseño para publicar en destino · " + label);
    } else {
      notes.push("Foto base de catálogo pendiente de reasignar · " + label);
    }
    return null;
  }
  const serviceImages = new Map(services.map((s) => [s.id, image(s.imageUrl, s.name, "service-" + s.id)]));
  const productImages = new Map(products.map((p) => [p.id, image(p.imageUrl, p.name, "product-" + p.id)]));
  const catalog = {
    products: products.map(({ id, name }) => ({ id, name })),
    services: services.map(({ id, name }) => ({ id, name })),
    barbers,
  };
  return configurationSchema.parse({
    format: "trimly-configuration", version: 1,
    design: portableSite(site, catalog),
    catalog: {
      services: services.map((s) => ({
        name: s.name, description: s.description, category: s.category,
        durationMin: s.durationMin, priceCents: Math.round(Number(s.price) * 100),
        visible: s.visible, imageUrl: serviceImages.get(s.id) ?? null,
      })),
      products: products.map((p) => ({
        name: p.name, priceCents: Math.round(Number(p.price) * 100),
        lowStockAlert: p.lowStockAlert, visible: p.visible, imageUrl: productImages.get(p.id) ?? null,
      })),
      schedules: barbers.flatMap((b) => b.schedules.map((s) => ({
        barberName: b.displayName, dayOfWeek: s.dayOfWeek,
        startTime: s.startTime, endTime: s.endTime,
        breakStart: s.breakStart, breakEnd: s.breakEnd,
      }))),
    },
    notes,
  });
}

type CatalogItems = Pick<CatalogTransfer, "services" | "products">;

async function createCatalogItems(tx: Prisma.TransactionClient, barbershopId: string, catalog: CatalogItems) {
  if (catalog.services.length) await tx.service.createMany({ data: catalog.services.map((s) => ({
    barbershopId, name: s.name, description: s.description, category: s.category,
    durationMin: s.durationMin, price: s.priceCents / 100, visible: s.visible, imageUrl: s.imageUrl,
  })) });
  if (catalog.products.length) await tx.product.createMany({ data: catalog.products.map((p) => ({
    barbershopId, name: p.name, price: p.priceCents / 100, lowStockAlert: p.lowStockAlert,
    visible: p.visible, imageUrl: p.imageUrl, stock: 0,
  })) });
}

// Se usa únicamente durante el alta de una barbería recién creada.
export async function createInitialCatalog(tx: Prisma.TransactionClient, shopId: string, catalog: CatalogItems) {
  const conflicts = catalogNameConflicts({ ...catalog, schedules: [] });
  if (conflicts.length) throw new Rule(conflicts.join(" · "));
  await createCatalogItems(tx, shopId, catalog);
}

export async function importCatalog(barbershopId: string, catalog: CatalogTransfer) {
  return prisma.$transaction(async (tx) => {
    await lockShop(tx, barbershopId);
    if (!accessible(await tx.subscription.findUnique({ where: { barbershopId } }))) {
      return { ok: false as const, error: "La suscripción no permite cambios." };
    }
    const conflicts = catalogNameConflicts(catalog);
    if (conflicts.length) return { ok: false as const, error: conflicts.join(" · ") };
    const [services, products, barbers] = await Promise.all([
      tx.service.count({ where: { barbershopId } }),
      tx.product.count({ where: { barbershopId } }),
      tx.barber.findMany({ where: { barbershopId }, select: { id: true, displayName: true } }),
    ]);
    if (services || products) {
      return { ok: false as const, error: "Usa una barbería de destino sin servicios ni productos." };
    }
    const matched = matchSchedules(catalog.schedules, barbers);
    if (matched.errors.length) return { ok: false as const, error: matched.errors.join(" · ") };
    const ids = [...new Set(matched.rows.map((s) => s.barberId))];
    if (ids.length && await tx.workSchedule.count({ where: { barberId: { in: ids } } })) {
      return { ok: false as const, error: "Los barberos de destino ya tienen horarios. Revisa el destino antes de importar." };
    }
    await createCatalogItems(tx, barbershopId, catalog);
    if (matched.rows.length) await tx.workSchedule.createMany({ data: matched.rows });
    const [createdServices, createdProducts] = await Promise.all([
      tx.service.findMany({ where: { barbershopId }, select: { id: true, name: true } }),
      tx.product.findMany({ where: { barbershopId }, select: { id: true, name: true } }),
    ]);
    return { ok: true as const, catalog: { services: createdServices, products: createdProducts, barbers },
      counts: { services: catalog.services.length, products: catalog.products.length, schedules: matched.rows.length } };
  }, { timeout: 30000 });
}

export async function completeCatalog(barbershopId: string, catalog: CatalogTransfer) {
  return prisma.$transaction(async (tx) => {
    await lockShop(tx, barbershopId);
    if (!accessible(await tx.subscription.findUnique({ where: { barbershopId } }))) {
      return { ok: false as const, error: "La suscripción no permite cambios." };
    }
    const conflicts = catalogNameConflicts(catalog);
    if (conflicts.length) return { ok: false as const, error: conflicts.join(" · ") };
    const [services, products, barbers] = await Promise.all([
      tx.service.findMany({ where: { barbershopId }, select: { id: true, name: true } }),
      tx.product.findMany({ where: { barbershopId }, select: { id: true, name: true } }),
      tx.barber.findMany({ where: { barbershopId }, select: { id: true, displayName: true } }),
    ]);
    if (!sameCatalogNames(services, catalog.services) || !sameCatalogNames(products, catalog.products)) {
      return { ok: false as const, error: "Los nombres del catálogo actual no coinciden de forma única con el archivo." };
    }
    const matched = matchSchedules(catalog.schedules, barbers);
    if (matched.errors.length) return { ok: false as const, error: matched.errors.join(" · ") };
    const ids = [...new Set(matched.rows.map((s) => s.barberId))];
    if (ids.length && await tx.workSchedule.count({ where: { barberId: { in: ids } } })) {
      return { ok: false as const, error: "Los barberos de destino ya tienen horarios. No se modificaron." };
    }
    if (matched.rows.length) await tx.workSchedule.createMany({ data: matched.rows });
    return { ok: true as const, catalog: { services, products, barbers },
      counts: { services: 0, products: 0, schedules: matched.rows.length } };
  }, { timeout: 30000 });
}
