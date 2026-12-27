BEGIN;
ALTER TABLE "Subscription" ADD COLUMN "autoCents" INTEGER;
CREATE TABLE "SubscriptionCredit" (
 "id" TEXT PRIMARY KEY,
 "barbershopId" TEXT NOT NULL REFERENCES "Subscription"("barbershopId") ON DELETE RESTRICT ON UPDATE CASCADE,
 "cents" INTEGER NOT NULL,
 "reference" TEXT NOT NULL UNIQUE,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "SubscriptionCredit_barbershopId_createdAt_idx" ON "SubscriptionCredit"("barbershopId","createdAt");
COMMIT;
