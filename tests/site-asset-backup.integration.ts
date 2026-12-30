import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdtemp, readdir, realpath, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { PrismaClient } from "@prisma/client";
import { prisma } from "../src/lib/prisma";
import { stageSiteAssets, commitSiteAssets } from "../src/server/site-assets";
import { assetStore, readAssetBytes } from "../src/server/site-asset-store.mjs";

const execute = promisify(execFile);
async function main() {
  const source = new URL(process.env.DATABASE_URL || "http://invalid");
  const destination = new URL(process.env.RESTORE_DATABASE_URL || "http://invalid");
  const storage = new URL(process.env.SITE_ASSET_S3_ENDPOINT || "http://invalid");
  const local = (host: string) => ["127.0.0.1", "localhost", "[::1]"].includes(host);
  if (process.env.TRIMLY_PREVIEW_DB !== "on" || !local(source.hostname) ||
      !local(destination.hostname) || !local(storage.hostname) ||
      source.pathname !== "/trimly_check" || destination.pathname !== "/trimly_restore" ||
      !process.env.SITE_ASSET_S3_BUCKET) {
    throw Error("Se requieren dos bases desechables y almacenamiento S3 locales.");
  }
  const folder = await mkdtemp(join(tmpdir(), "trimly-preview-"));
  const restored = new PrismaClient({ datasourceUrl: process.env.RESTORE_DATABASE_URL });
  let objectKey: string | null = null;
  try {
    assert.equal(await prisma.barbershop.count(), 0);
    assert.equal(await restored.barbershop.count(), 0);
    const shop = await prisma.barbershop.create({ data: { name: "Prueba de respaldo", slug: "backup-preview-" + randomUUID() } });
    const bytes = Buffer.from("imagen temporal para respaldo");
    const [upload] = await stageSiteAssets([{ id: randomUUID(), barbershopId: shop.id, webp: bytes.toString("base64") }], "s3");
    objectKey = upload.storageKey;
    await prisma.$transaction((tx) => commitSiteAssets(tx, [upload]));
    const env = { ...process.env, BACKUP_DIR: folder, BACKUP_KEY: randomBytes(32).toString("base64") };
    await execute(process.execPath, ["scripts/backup.mjs"], { env, timeout: 120000 });
    const files = (await readdir(folder)).filter((file) => file.endsWith(".btbackup"));
    assert.equal(files.length, 1);
    await execute(process.execPath, ["scripts/backup.mjs", "--restore", join(folder, files[0])], { env, timeout: 120000 });
    const row = await restored.siteAsset.findUniqueOrThrow({ where: { id: upload.id } });
    assert.equal(row.storageProvider, "database");
    assert.equal(row.storageKey, null);
    assert.deepEqual(await readAssetBytes(row), bytes);
    console.log("Respaldo y restauración con imágenes S3 locales verificados.");
  } finally {
    try { if (objectKey) await assetStore("s3").remove(objectKey); }
    finally {
      await prisma.$disconnect();
      await restored.$disconnect();
      const actual = await realpath(folder);
      if (dirname(actual) === await realpath(tmpdir()) && actual.startsWith(join(await realpath(tmpdir()), "trimly-preview-")))
        await rm(actual, { recursive: true, force: true });
    }
  }
}
main().catch(() => { console.error("No se completó la prueba de respaldo local."); process.exitCode = 1; });
