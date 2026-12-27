CREATE TABLE "BookingPolicy" (
  "barbershopId" TEXT PRIMARY KEY REFERENCES "Barbershop"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "autoConfirm" BOOLEAN NOT NULL DEFAULT false,
  "reminders" TEXT NOT NULL DEFAULT 'both'
);
