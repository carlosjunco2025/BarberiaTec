-- Aplicar antes de desplegar la versión que consulta publishedRevision.
-- Las publicaciones existentes comienzan en 0.
ALTER TABLE "SiteEdition"
  ADD COLUMN IF NOT EXISTS "publishedRevision" INTEGER NOT NULL DEFAULT 0;
