BEGIN;
-- CreateTable
CREATE TABLE "Prospect" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "stage" TEXT NOT NULL DEFAULT 'contact',
    "cents" INTEGER NOT NULL,
    "nextAt" TIMESTAMP(3),
    "reason" TEXT,
    "notes" TEXT NOT NULL DEFAULT '',
    "demo" TEXT,
    "token" TEXT,
    "expires" TIMESTAMP(3),
    "shopId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Prospect_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AccountFactor" (
    "userId" TEXT NOT NULL,
    "encrypted" TEXT NOT NULL,
    "recovery" TEXT[],
    "lastStep" INTEGER NOT NULL,

    CONSTRAINT "AccountFactor_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "DeviceAccess" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires" TIMESTAMP(3) NOT NULL,
    "revoked" BOOLEAN NOT NULL DEFAULT false,
    "alert" TEXT,

    CONSTRAINT "DeviceAccess_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Prospect_token_key" ON "Prospect"("token");

-- CreateIndex
CREATE UNIQUE INDEX "Prospect_shopId_key" ON "Prospect"("shopId");

-- CreateIndex
CREATE INDEX "Prospect_stage_nextAt_idx" ON "Prospect"("stage", "nextAt");

-- CreateIndex
CREATE INDEX "DeviceAccess_userId_createdAt_idx" ON "DeviceAccess"("userId", "createdAt");

-- AddForeignKey
ALTER TABLE "Prospect" ADD CONSTRAINT "Prospect_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Barbershop"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AccountFactor" ADD CONSTRAINT "AccountFactor_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeviceAccess" ADD CONSTRAINT "DeviceAccess_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

COMMIT;
