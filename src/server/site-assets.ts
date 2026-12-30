import type { Prisma, PrismaClient } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { activeAssetProvider, assetStore, type AssetProvider, type AssetStore } from "./site-asset-store.mjs";

type Upload = { id: string; barbershopId: string; webp: string };
type StoredUpload = Upload & {
  storageProvider: "database" | "s3"; storageKey: string | null; encodedBytes: number | null;
};
const grace = 60 * 60 * 1000;

export async function stageSiteAssets(
  uploads: Upload[], provider?: AssetProvider, resolveStore: (provider: string) => AssetStore = assetStore,
): Promise<StoredUpload[]> {
  if (!uploads.length) return [];
  const selected = provider ?? activeAssetProvider();
  if (selected === "database") {
    return uploads.map((upload) => ({ ...upload, storageProvider: "database", storageKey: null, encodedBytes: null }));
  }
  const store = resolveStore(selected);
  const rows: StoredUpload[] = [];
  for (const upload of uploads) {
    const key = upload.barbershopId + "/" + upload.id + ".webp";
    await prisma.siteAssetCleanup.create({ data: { objectKey: key, provider: selected, nextAttemptAt: new Date(Date.now() + grace) } });
    await store.put(key, Buffer.from(upload.webp, "base64"));
    rows.push({ ...upload, webp: "", storageProvider: selected, storageKey: key, encodedBytes: upload.webp.length });
  }
  return rows;
}

export async function commitSiteAssets(tx: Prisma.TransactionClient, rows: StoredUpload[]) {
  if (!rows.length) return;
  const keys = rows.flatMap((row) => row.storageKey ? [row.storageKey] : []);
  if (keys.length) {
    const pending = await tx.$queryRaw<{ objectKey: string }[]> `
      SELECT "objectKey" FROM "SiteAssetCleanup" WHERE "objectKey" = ANY(${keys}::text[]) FOR UPDATE
    `;
    if (pending.length !== keys.length) throw Error("La carga de imágenes expiró");
  }
  await tx.siteAsset.createMany({ data: rows });
  if (keys.length) await tx.siteAssetCleanup.deleteMany({ where: { objectKey: { in: keys } } });
}

export async function queueRemovedSiteAssets(tx: Prisma.TransactionClient, shopId: string, keep: string[]) {
  const removed = await tx.siteAsset.findMany({
    where: { barbershopId: shopId, id: { notIn: keep }, storageProvider: "s3", storageKey: { not: null } },
    select: { storageKey: true },
  });
  const jobs = removed.flatMap(({ storageKey }) => storageKey
    ? [{ objectKey: storageKey, provider: "s3", nextAttemptAt: new Date() }] : []);
  if (jobs.length) await tx.siteAssetCleanup.createMany({ data: jobs, skipDuplicates: true });
}

export async function cleanupSiteAssets(
  db: PrismaClient = prisma, limit = 50, resolveStore: (provider: string) => AssetStore = assetStore,
) {
  const jobs = await db.siteAssetCleanup.findMany({
    where: { nextAttemptAt: { lte: new Date() } }, orderBy: { nextAttemptAt: "asc" }, take: limit,
  });
  let removed = 0, failed = 0;
  for (const job of jobs) {
    try {
      const processed = await db.$transaction(async (tx) => {
        const locked = await tx.$queryRaw<{ objectKey: string }[]> `
          SELECT "objectKey" FROM "SiteAssetCleanup" WHERE "objectKey" = ${job.objectKey} FOR UPDATE
        `;
        if (!locked.length) return false;
        const current = await tx.siteAssetCleanup.findUnique({ where: { objectKey: job.objectKey } });
        if (!current || current.nextAttemptAt > new Date()) return false;
        const referenced = await tx.siteAsset.findFirst({
          where: { storageProvider: current.provider, storageKey: current.objectKey }, select: { id: true },
        });
        if (!referenced) await resolveStore(current.provider).remove(current.objectKey);
        await tx.siteAssetCleanup.delete({ where: { objectKey: current.objectKey } });
        return true;
      }, { timeout: 60000 });
      if (processed) removed++;
    } catch {
      failed++;
      const delay = Math.min(86400000, 60000 * 2 ** Math.min(job.attempts, 10));
      await db.siteAssetCleanup.updateMany({
        where: { objectKey: job.objectKey }, data: { attempts: { increment: 1 }, nextAttemptAt: new Date(Date.now() + delay) },
      });
    }
  }
  return { processed: removed, failed };
}
