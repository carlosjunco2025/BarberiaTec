BEGIN;
-- CreateTable
CREATE TABLE "MemberPlan" (
    "id" TEXT NOT NULL,
    "barbershopId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "services" TEXT[],
    "cents" INTEGER NOT NULL,
    "allowance" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "MemberPlan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MemberPass" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "months" INTEGER NOT NULL,

    CONSTRAINT "MemberPass_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PassPayment" (
    "id" TEXT NOT NULL,
    "passId" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "months" INTEGER NOT NULL,
    "method" "PaymentMethod" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PassPayment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PassUsage" (
    "appointmentId" TEXT NOT NULL,
    "passId" TEXT NOT NULL,
    "cycle" INTEGER NOT NULL,
    "covered" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PassUsage_pkey" PRIMARY KEY ("appointmentId")
);

-- CreateTable
CREATE TABLE "CutRecord" (
    "appointmentId" TEXT NOT NULL,
    "style" TEXT NOT NULL,
    "guard" TEXT NOT NULL,
    "fade" TEXT NOT NULL,
    "top" TEXT NOT NULL,
    "product" TEXT NOT NULL,
    "notes" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CutRecord_pkey" PRIMARY KEY ("appointmentId")
);

-- CreateTable
CREATE TABLE "PhotoPermission" (
    "customerId" TEXT NOT NULL,
    "grantedBy" TEXT NOT NULL,
    "grantedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PhotoPermission_pkey" PRIMARY KEY ("customerId")
);

-- CreateTable
CREATE TABLE "CutPhoto" (
    "id" TEXT NOT NULL,
    "appointmentId" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "angle" TEXT NOT NULL,
    "content" BYTEA NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CutPhoto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LeaveRequest" (
    "id" TEXT NOT NULL,
    "barberId" TEXT NOT NULL,
    "startAt" TIMESTAMP(3) NOT NULL,
    "endAt" TIMESTAMP(3) NOT NULL,
    "note" TEXT NOT NULL,
    "state" TEXT NOT NULL DEFAULT 'pending',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LeaveRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MemberPlan_barbershopId_name_key" ON "MemberPlan"("barbershopId", "name");

-- CreateIndex
CREATE INDEX "MemberPass_customerId_endsAt_idx" ON "MemberPass"("customerId", "endsAt");

-- CreateIndex
CREATE INDEX "PassUsage_passId_cycle_idx" ON "PassUsage"("passId", "cycle");

-- CreateIndex
CREATE UNIQUE INDEX "CutPhoto_appointmentId_angle_key" ON "CutPhoto"("appointmentId", "angle");

-- CreateIndex
CREATE INDEX "LeaveRequest_barberId_state_idx" ON "LeaveRequest"("barberId", "state");

-- AddForeignKey
ALTER TABLE "MemberPlan" ADD CONSTRAINT "MemberPlan_barbershopId_fkey" FOREIGN KEY ("barbershopId") REFERENCES "Barbershop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MemberPass" ADD CONSTRAINT "MemberPass_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MemberPass" ADD CONSTRAINT "MemberPass_planId_fkey" FOREIGN KEY ("planId") REFERENCES "MemberPlan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PassPayment" ADD CONSTRAINT "PassPayment_passId_fkey" FOREIGN KEY ("passId") REFERENCES "MemberPass"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PassUsage" ADD CONSTRAINT "PassUsage_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "Appointment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PassUsage" ADD CONSTRAINT "PassUsage_passId_fkey" FOREIGN KEY ("passId") REFERENCES "MemberPass"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CutRecord" ADD CONSTRAINT "CutRecord_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "Appointment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PhotoPermission" ADD CONSTRAINT "PhotoPermission_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CutPhoto" ADD CONSTRAINT "CutPhoto_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "CutRecord"("appointmentId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CutPhoto" ADD CONSTRAINT "CutPhoto_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "PhotoPermission"("customerId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeaveRequest" ADD CONSTRAINT "LeaveRequest_barberId_fkey" FOREIGN KEY ("barberId") REFERENCES "Barber"("id") ON DELETE CASCADE ON UPDATE CASCADE;

COMMIT;
