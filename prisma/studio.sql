-- CreateTable
CREATE TABLE "SiteEdition" (
    "barbershopId" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 0,
    "published" TEXT,
    "draft" TEXT,

    CONSTRAINT "SiteEdition_pkey" PRIMARY KEY ("barbershopId")
);

-- CreateTable
CREATE TABLE "SiteAsset" (
    "id" TEXT NOT NULL,
    "barbershopId" TEXT NOT NULL,
    "published" BOOLEAN NOT NULL DEFAULT false,
    "webp" TEXT NOT NULL,

    CONSTRAINT "SiteAsset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NoticeRead" (
    "barbershopId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "event" TEXT NOT NULL,

    CONSTRAINT "NoticeRead_pkey" PRIMARY KEY ("barbershopId","userId","event")
);

-- CreateIndex
CREATE INDEX "SiteAsset_barbershopId_idx" ON "SiteAsset"("barbershopId");

-- AddForeignKey
ALTER TABLE "SiteEdition" ADD CONSTRAINT "SiteEdition_barbershopId_fkey" FOREIGN KEY ("barbershopId") REFERENCES "Barbershop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SiteAsset" ADD CONSTRAINT "SiteAsset_barbershopId_fkey" FOREIGN KEY ("barbershopId") REFERENCES "Barbershop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NoticeRead" ADD CONSTRAINT "NoticeRead_barbershopId_fkey" FOREIGN KEY ("barbershopId") REFERENCES "Barbershop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NoticeRead" ADD CONSTRAINT "NoticeRead_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
