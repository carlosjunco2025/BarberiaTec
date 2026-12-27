BEGIN;
-- CreateTable
CREATE TABLE "TestPolicy" (
    "barbershopId" TEXT NOT NULL,
    "bps" INTEGER NOT NULL DEFAULT 0,
    "enabled" TEXT[],

    CONSTRAINT "TestPolicy_pkey" PRIMARY KEY ("barbershopId")
);

-- CreateTable
CREATE TABLE "TestPayment" (
    "id" TEXT NOT NULL,
    "barbershopId" TEXT NOT NULL,
    "attempt" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "mode" TEXT NOT NULL,
    "item" TEXT NOT NULL,
    "serviceId" TEXT,
    "cents" INTEGER NOT NULL,
    "bps" INTEGER NOT NULL,
    "externalId" TEXT,
    "reference" TEXT,
    "status" TEXT NOT NULL,
    "duplicates" INTEGER NOT NULL DEFAULT 0,
    "refunded" INTEGER NOT NULL DEFAULT 0,
    "reported" INTEGER,
    "revision" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TestPayment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TestEvent" (
    "id" TEXT NOT NULL,
    "paymentId" TEXT NOT NULL,
    "detail" TEXT NOT NULL,
    "actor" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TestEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TestPayment_barbershopId_createdAt_idx" ON "TestPayment"("barbershopId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "TestPayment_barbershopId_attempt_key" ON "TestPayment"("barbershopId", "attempt");

-- CreateIndex
CREATE INDEX "TestEvent_paymentId_idx" ON "TestEvent"("paymentId");

-- AddForeignKey
ALTER TABLE "TestPolicy" ADD CONSTRAINT "TestPolicy_barbershopId_fkey" FOREIGN KEY ("barbershopId") REFERENCES "Barbershop"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TestPayment" ADD CONSTRAINT "TestPayment_barbershopId_fkey" FOREIGN KEY ("barbershopId") REFERENCES "Barbershop"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TestEvent" ADD CONSTRAINT "TestEvent_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "TestPayment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
COMMIT;
