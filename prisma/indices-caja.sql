-- Ejecutar fuera de una transacción en bases existentes.
CREATE INDEX CONCURRENTLY IF NOT EXISTS "CashEntry_barbershopId_date_idx" ON "CashEntry" ("barbershopId", "date");
