-- Las imágenes existentes permanecen en PostgreSQL.
ALTER TABLE "SiteAsset"
  ADD COLUMN IF NOT EXISTS "storageProvider" TEXT NOT NULL DEFAULT 'database',
  ADD COLUMN IF NOT EXISTS "storageKey" TEXT,
  ADD COLUMN IF NOT EXISTS "encodedBytes" INTEGER;
CREATE UNIQUE INDEX IF NOT EXISTS "SiteAsset_storageProvider_storageKey_key"
  ON "SiteAsset" ("storageProvider", "storageKey");
CREATE TABLE IF NOT EXISTS "SiteAssetCleanup" (
  "objectKey" TEXT PRIMARY KEY,
  "provider" TEXT NOT NULL,
  "nextAttemptAt" TIMESTAMP(3) NOT NULL,
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "SiteAssetCleanup_nextAttemptAt_idx"
  ON "SiteAssetCleanup" ("nextAttemptAt");
