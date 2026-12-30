-- Modo de mantenimiento de publicación. Las barberías existentes siguen activas.
ALTER TABLE "SiteEdition"
  ADD COLUMN IF NOT EXISTS "maintenanceMode" BOOLEAN NOT NULL DEFAULT FALSE;
