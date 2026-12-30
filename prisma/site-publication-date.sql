-- Fecha de las nuevas publicaciones. Las anteriores quedan sin fecha registrada.
ALTER TABLE "SiteEdition"
  ADD COLUMN IF NOT EXISTS "publishedAt" TIMESTAMP(3);
