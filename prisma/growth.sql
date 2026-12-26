BEGIN;
CREATE TABLE "Activation" (
 "barbershopId" TEXT PRIMARY KEY REFERENCES "Barbershop"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "referredBy" TEXT REFERENCES "Barbershop"("id") ON DELETE SET NULL ON UPDATE CASCADE,
 "channel" TEXT NOT NULL,
 "brandAt" TIMESTAMP(3),
 "readyAt" TIMESTAMP(3),
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "Activation_referredBy_idx" ON "Activation"("referredBy");
COMMIT;
