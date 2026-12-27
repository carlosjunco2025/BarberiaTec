CREATE TABLE "BarberGoal" (
  "barberId" TEXT NOT NULL REFERENCES "Barber"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "month" TEXT NOT NULL,
  "services" INTEGER NOT NULL,
  "salesCents" INTEGER NOT NULL,
  "commissionCents" INTEGER NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  PRIMARY KEY ("barberId","month")
);
