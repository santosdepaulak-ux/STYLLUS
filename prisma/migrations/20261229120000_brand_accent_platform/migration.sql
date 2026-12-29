-- CreateTable
CREATE TABLE "PlatformPayment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shopId" TEXT NOT NULL,
    "shopName" TEXT NOT NULL,
    "amountCents" INTEGER NOT NULL,
    "days" INTEGER NOT NULL DEFAULT 30,
    "paidAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "PlatformSetting" (
    "id" TEXT NOT NULL PRIMARY KEY DEFAULT 'main',
    "defaultFeeCents" INTEGER NOT NULL DEFAULT 0,
    "monthlyCostCents" INTEGER NOT NULL DEFAULT 0,
    "trialDays" INTEGER NOT NULL DEFAULT 7,
    "signupsOpen" BOOLEAN NOT NULL DEFAULT true,
    "announcement" TEXT NOT NULL DEFAULT ''
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Shop" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "logoUrl" TEXT NOT NULL DEFAULT '',
    "brandColor" TEXT NOT NULL DEFAULT '#1d4ed8',
    "accentColor" TEXT NOT NULL DEFAULT '#dc2626',
    "monthlyFeeCents" INTEGER,
    "notes" TEXT NOT NULL DEFAULT '',
    "ownerName" TEXT NOT NULL DEFAULT '',
    "ownerPhone" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'TRIAL',
    "accessUntil" DATETIME,
    "lastPaidAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Shop" ("accessUntil", "brandColor", "createdAt", "id", "lastPaidAt", "logoUrl", "name", "ownerName", "ownerPhone", "slug", "status", "updatedAt") SELECT "accessUntil", "brandColor", "createdAt", "id", "lastPaidAt", "logoUrl", "name", "ownerName", "ownerPhone", "slug", "status", "updatedAt" FROM "Shop";
DROP TABLE "Shop";
ALTER TABLE "new_Shop" RENAME TO "Shop";
CREATE UNIQUE INDEX "Shop_slug_key" ON "Shop"("slug");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "PlatformPayment_shopId_paidAt_idx" ON "PlatformPayment"("shopId", "paidAt");

-- CreateIndex
CREATE INDEX "PlatformPayment_paidAt_idx" ON "PlatformPayment"("paidAt");

