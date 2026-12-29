-- Ejecutar cada instrucción fuera de una transacción en una base existente.
CREATE INDEX CONCURRENTLY IF NOT EXISTS "Barber_barbershopId_active_idx" ON "Barber" ("barbershopId", "active");
CREATE INDEX CONCURRENTLY IF NOT EXISTS "Service_barbershopId_visible_idx" ON "Service" ("barbershopId", "visible");
