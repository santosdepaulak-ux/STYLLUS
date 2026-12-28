-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Service" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "priceCents" INTEGER NOT NULL,
    "durationMin" INTEGER NOT NULL DEFAULT 60,
    "description" TEXT NOT NULL,
    "icon" TEXT NOT NULL DEFAULT '',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL
);
INSERT INTO "new_Service" ("active", "description", "durationMin", "id", "name", "priceCents", "slug", "sortOrder") SELECT "active", "description", "durationMin", "id", "name", "priceCents", "slug", "sortOrder" FROM "Service";
DROP TABLE "Service";
ALTER TABLE "new_Service" RENAME TO "Service";
CREATE UNIQUE INDEX "Service_slug_key" ON "Service"("slug");
CREATE TABLE "new_Setting" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT DEFAULT 1,
    "openMin" INTEGER NOT NULL DEFAULT 480,
    "closeMin" INTEGER NOT NULL DEFAULT 1260,
    "slotMin" INTEGER NOT NULL DEFAULT 60,
    "closedWeekdays" TEXT NOT NULL DEFAULT '0',
    "cancelCutoffMin" INTEGER NOT NULL DEFAULT 120,
    "systemMode" TEXT NOT NULL DEFAULT 'COMPLEX',
    "featureServices" BOOLEAN NOT NULL DEFAULT true,
    "featureCatalog" BOOLEAN NOT NULL DEFAULT true,
    "featureProfile" BOOLEAN NOT NULL DEFAULT true,
    "featureRequests" BOOLEAN NOT NULL DEFAULT true,
    "featureShop" BOOLEAN NOT NULL DEFAULT false,
    "pixKey" TEXT NOT NULL DEFAULT '',
    "shopWhatsapp" TEXT NOT NULL DEFAULT '',
    "remindersEnabled" BOOLEAN NOT NULL DEFAULT true,
    "loyaltyEnabled" BOOLEAN NOT NULL DEFAULT false,
    "loyaltyGoal" INTEGER NOT NULL DEFAULT 10,
    "loyaltyReward" TEXT NOT NULL DEFAULT '1 corte grátis',
    "loyaltyServiceIds" TEXT NOT NULL DEFAULT '',
    "loyaltyExpiryDays" INTEGER NOT NULL DEFAULT 0,
    "loyaltyCountPlan" BOOLEAN NOT NULL DEFAULT false,
    "plansEnabled" BOOLEAN NOT NULL DEFAULT false,
    "featureHome" BOOLEAN NOT NULL DEFAULT true,
    "instagramUrl" TEXT NOT NULL DEFAULT '',
    "addressStreet" TEXT NOT NULL DEFAULT '',
    "addressNumber" TEXT NOT NULL DEFAULT '',
    "addressDistrict" TEXT NOT NULL DEFAULT '',
    "addressCity" TEXT NOT NULL DEFAULT '',
    "addressState" TEXT NOT NULL DEFAULT '',
    "addressZip" TEXT NOT NULL DEFAULT ''
);
INSERT INTO "new_Setting" ("cancelCutoffMin", "closeMin", "closedWeekdays", "featureCatalog", "featureProfile", "featureRequests", "featureServices", "featureShop", "id", "loyaltyCountPlan", "loyaltyEnabled", "loyaltyExpiryDays", "loyaltyGoal", "loyaltyReward", "loyaltyServiceIds", "openMin", "pixKey", "plansEnabled", "remindersEnabled", "shopWhatsapp", "slotMin", "systemMode") SELECT "cancelCutoffMin", "closeMin", "closedWeekdays", "featureCatalog", "featureProfile", "featureRequests", "featureServices", "featureShop", "id", "loyaltyCountPlan", "loyaltyEnabled", "loyaltyExpiryDays", "loyaltyGoal", "loyaltyReward", "loyaltyServiceIds", "openMin", "pixKey", "plansEnabled", "remindersEnabled", "shopWhatsapp", "slotMin", "systemMode" FROM "Setting";
DROP TABLE "Setting";
ALTER TABLE "new_Setting" RENAME TO "Setting";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

