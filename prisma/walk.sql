BEGIN;
CREATE TABLE "WalkInDesk" (
 "barbershopId" TEXT PRIMARY KEY REFERENCES "Barbershop"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "code" TEXT NOT NULL UNIQUE, "open" BOOLEAN NOT NULL DEFAULT false
);
CREATE TABLE "WalkIn" (
 "id" TEXT PRIMARY KEY,
 "barbershopId" TEXT NOT NULL REFERENCES "Barbershop"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "day" TEXT NOT NULL, "number" INTEGER NOT NULL, "token" TEXT NOT NULL, "service" TEXT NOT NULL, "duration" INTEGER NOT NULL,
 "state" TEXT NOT NULL DEFAULT 'waiting',
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
 UNIQUE("barbershopId","day","number")
);
CREATE INDEX "WalkIn_barbershopId_day_token_idx" ON "WalkIn"("barbershopId","day","token");
COMMIT;
