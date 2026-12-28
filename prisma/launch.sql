BEGIN;
CREATE TABLE IF NOT EXISTS "SupportCase" (
"id" TEXT PRIMARY KEY, "shopId" TEXT REFERENCES "Barbershop"("id") ON DELETE CASCADE ON UPDATE CASCADE,
"subject" TEXT NOT NULL, "message" TEXT NOT NULL, "image" TEXT, "reply" TEXT, "closed" BOOLEAN NOT NULL DEFAULT false,
"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL);
CREATE INDEX IF NOT EXISTS "SupportCase_shopId_updatedAt_idx" ON "SupportCase"("shopId","updatedAt");
CREATE INDEX IF NOT EXISTS "SupportCase_closed_updatedAt_idx" ON "SupportCase"("closed","updatedAt");
CREATE TABLE IF NOT EXISTS "LaunchDay" ("day" TEXT PRIMARY KEY, "visits" INTEGER NOT NULL DEFAULT 0, "demos" INTEGER NOT NULL DEFAULT 0,"errors" INTEGER NOT NULL DEFAULT 0);
COMMIT;
