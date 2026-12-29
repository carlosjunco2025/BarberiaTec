BEGIN;
-- CreateTable
CREATE TABLE "Founder" (
    "shopId" TEXT NOT NULL,
    "owner" TEXT NOT NULL,
    "starts" TIMESTAMP(3) NOT NULL,
    "until" TIMESTAMP(3) NOT NULL,
    "discount" INTEGER NOT NULL,

    CONSTRAINT "Founder_pkey" PRIMARY KEY ("shopId")
);

-- CreateTable
CREATE TABLE "Reward" (
    "invited" TEXT NOT NULL,
    "inviter" TEXT NOT NULL,
    "days" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Reward_pkey" PRIMARY KEY ("invited")
);

-- CreateTable
CREATE TABLE "Campaign" (
    "id" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "discount" INTEGER NOT NULL,
    "limit" INTEGER NOT NULL,
    "ends" TIMESTAMP(3) NOT NULL,
    "cost" INTEGER NOT NULL,
    "goal" INTEGER NOT NULL,
    "actor" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Campaign_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Quote" (
    "orderId" TEXT NOT NULL,
    "shopId" TEXT NOT NULL,
    "discount" INTEGER NOT NULL,
    "standard" INTEGER NOT NULL,
    "until" TIMESTAMP(3) NOT NULL,
    "owner" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Quote_pkey" PRIMARY KEY ("orderId")
);

-- CreateTable
CREATE TABLE "Voucher" (
    "orderId" TEXT NOT NULL,
    "method" TEXT NOT NULL,
    "ref" TEXT NOT NULL,
    "image" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Voucher_pkey" PRIMARY KEY ("orderId")
);

-- CreateTable
CREATE TABLE "Outreach" (
    "prospectId" TEXT NOT NULL,
    "district" TEXT NOT NULL,
    "seller" TEXT NOT NULL,
    "visit" TIMESTAMP(3),
    "source" TEXT NOT NULL,

    CONSTRAINT "Outreach_pkey" PRIMARY KEY ("prospectId")
);

-- CreateTable
CREATE TABLE "Story" (
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "published" BOOLEAN NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Story_pkey" PRIMARY KEY ("slug")
);

-- CreateTable
CREATE TABLE "Attribution" (
    "shopId" TEXT NOT NULL,
    "seller" TEXT NOT NULL,
    "source" TEXT NOT NULL,

    CONSTRAINT "Attribution_pkey" PRIMARY KEY ("shopId")
);

-- CreateIndex
CREATE UNIQUE INDEX "Founder_owner_key" ON "Founder"("owner");

-- CreateIndex
CREATE INDEX "Reward_inviter_idx" ON "Reward"("inviter");

-- CreateIndex
CREATE INDEX "Campaign_createdAt_idx" ON "Campaign"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Voucher_ref_key" ON "Voucher"("ref");

COMMIT;
