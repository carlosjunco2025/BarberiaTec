BEGIN;
-- AlterTable
ALTER TABLE "Barber" ADD COLUMN     "productPercent" DECIMAL(5,2) NOT NULL DEFAULT 0,
ADD COLUMN     "serviceRates" JSONB;

-- AlterTable
ALTER TABLE "Appointment" ADD COLUMN     "arrivedAt" TIMESTAMP(3),
ADD COLUMN     "finishedAt" TIMESTAMP(3),
ADD COLUMN     "startedAt" TIMESTAMP(3),
ADD COLUMN     "ticket" JSONB;

-- CreateTable
CREATE TABLE "RepeatBooking" (
    "hash" TEXT NOT NULL,
    "barbershopId" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "barberId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "whatsapp" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RepeatBooking_pkey" PRIMARY KEY ("hash")
);

-- CreateIndex
CREATE INDEX "RepeatBooking_expiresAt_idx" ON "RepeatBooking"("expiresAt");
COMMIT;
