BEGIN;
-- CreateTable
CREATE TABLE "ShopAutomation" (
    "barbershopId" TEXT NOT NULL,
    "audience" TEXT NOT NULL DEFAULT 'off',
    "amount" INTEGER NOT NULL DEFAULT 30,
    "fixed" BOOLEAN NOT NULL DEFAULT false,
    "minutes" INTEGER NOT NULL DEFAULT 15,
    "freeHours" INTEGER NOT NULL DEFAULT 4,
    "recovery" BOOLEAN NOT NULL DEFAULT false,
    "days" INTEGER NOT NULL DEFAULT 18,
    "adaptive" BOOLEAN NOT NULL DEFAULT true,
    "cooldown" INTEGER NOT NULL DEFAULT 14,
    "message" TEXT NOT NULL DEFAULT '',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ShopAutomation_pkey" PRIMARY KEY ("barbershopId")
);

-- CreateTable
CREATE TABLE "AppointmentDeposit" (
    "appointmentId" TEXT NOT NULL,
    "cents" INTEGER NOT NULL,
    "freeHours" INTEGER NOT NULL,
    "state" TEXT NOT NULL DEFAULT 'waiting',
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "paidAt" TIMESTAMP(3),
    "resolvedAt" TIMESTAMP(3),

    CONSTRAINT "AppointmentDeposit_pkey" PRIMARY KEY ("appointmentId")
);

-- CreateTable
CREATE TABLE "RecoveryJob" (
    "id" TEXT NOT NULL,
    "barbershopId" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "lastVisitId" TEXT NOT NULL,
    "barberId" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "scheduledAt" TIMESTAMP(3) NOT NULL,
    "state" TEXT NOT NULL DEFAULT 'ready',
    "preparedAt" TIMESTAMP(3),
    "sentAt" TIMESTAMP(3),
    "bookedId" TEXT,

    CONSTRAINT "RecoveryJob_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AppointmentDeposit_state_expiresAt_idx" ON "AppointmentDeposit"("state", "expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "RecoveryJob_bookedId_key" ON "RecoveryJob"("bookedId");

-- CreateIndex
CREATE INDEX "RecoveryJob_barbershopId_state_idx" ON "RecoveryJob"("barbershopId", "state");

-- CreateIndex
CREATE UNIQUE INDEX "RecoveryJob_customerId_lastVisitId_key" ON "RecoveryJob"("customerId", "lastVisitId");

-- AddForeignKey
ALTER TABLE "ShopAutomation" ADD CONSTRAINT "ShopAutomation_barbershopId_fkey" FOREIGN KEY ("barbershopId") REFERENCES "Barbershop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AppointmentDeposit" ADD CONSTRAINT "AppointmentDeposit_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "Appointment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecoveryJob" ADD CONSTRAINT "RecoveryJob_barbershopId_fkey" FOREIGN KEY ("barbershopId") REFERENCES "Barbershop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecoveryJob" ADD CONSTRAINT "RecoveryJob_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

COMMIT;
