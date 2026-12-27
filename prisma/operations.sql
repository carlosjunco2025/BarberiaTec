BEGIN;
-- AlterTable
ALTER TABLE "WalkInDesk" ADD COLUMN     "chairs" INTEGER NOT NULL DEFAULT 1;

-- AlterTable
ALTER TABLE "WalkIn" ADD COLUMN     "serviceId" TEXT;

-- CreateTable
CREATE TABLE "Supply" (
    "id" TEXT NOT NULL,
    "barbershopId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    "stock" INTEGER NOT NULL,
    "minimum" INTEGER NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Supply_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupplyDose" (
    "supplyId" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,

    CONSTRAINT "SupplyDose_pkey" PRIMARY KEY ("supplyId","serviceId")
);

-- CreateTable
CREATE TABLE "SupplyMove" (
    "id" TEXT NOT NULL,
    "supplyId" TEXT NOT NULL,
    "delta" INTEGER NOT NULL,
    "balance" INTEGER NOT NULL,
    "missing" INTEGER NOT NULL DEFAULT 0,
    "reason" TEXT NOT NULL,
    "actor" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SupplyMove_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Supply_barbershopId_name_key" ON "Supply"("barbershopId", "name");

-- CreateIndex
CREATE INDEX "SupplyDose_serviceId_idx" ON "SupplyDose"("serviceId");

-- CreateIndex
CREATE INDEX "SupplyMove_supplyId_createdAt_idx" ON "SupplyMove"("supplyId", "createdAt");

-- AddForeignKey
ALTER TABLE "Supply" ADD CONSTRAINT "Supply_barbershopId_fkey" FOREIGN KEY ("barbershopId") REFERENCES "Barbershop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplyDose" ADD CONSTRAINT "SupplyDose_supplyId_fkey" FOREIGN KEY ("supplyId") REFERENCES "Supply"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplyDose" ADD CONSTRAINT "SupplyDose_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplyMove" ADD CONSTRAINT "SupplyMove_supplyId_fkey" FOREIGN KEY ("supplyId") REFERENCES "Supply"("id") ON DELETE CASCADE ON UPDATE CASCADE;
COMMIT;
