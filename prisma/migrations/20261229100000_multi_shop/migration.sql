-- CreateTable
CREATE TABLE "Shop" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "logoUrl" TEXT NOT NULL DEFAULT '',
    "brandColor" TEXT NOT NULL DEFAULT '#1d4ed8',
    "ownerName" TEXT NOT NULL DEFAULT '',
    "ownerPhone" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'TRIAL',
    "accessUntil" DATETIME,
    "lastPaidAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shopId" TEXT NOT NULL DEFAULT 'default',
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "username" TEXT,
    "pinHash" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'CLIENT',
    "preferredHaircutId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "User_preferredHaircutId_fkey" FOREIGN KEY ("preferredHaircutId") REFERENCES "Haircut" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_User" ("createdAt", "id", "name", "phone", "pinHash", "preferredHaircutId", "role", "updatedAt", "username") SELECT "createdAt", "id", "name", "phone", "pinHash", "preferredHaircutId", "role", "updatedAt", "username" FROM "User";
DROP TABLE "User";
ALTER TABLE "new_User" RENAME TO "User";
CREATE UNIQUE INDEX "User_shopId_phone_key" ON "User"("shopId", "phone");
CREATE UNIQUE INDEX "User_shopId_username_key" ON "User"("shopId", "username");
CREATE TABLE "new_Service" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shopId" TEXT NOT NULL DEFAULT 'default',
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "priceCents" INTEGER NOT NULL,
    "durationMin" INTEGER NOT NULL DEFAULT 60,
    "description" TEXT NOT NULL,
    "icon" TEXT NOT NULL DEFAULT '',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL
);
INSERT INTO "new_Service" ("active", "description", "durationMin", "icon", "id", "name", "priceCents", "slug", "sortOrder") SELECT "active", "description", "durationMin", "icon", "id", "name", "priceCents", "slug", "sortOrder" FROM "Service";
DROP TABLE "Service";
ALTER TABLE "new_Service" RENAME TO "Service";
CREATE UNIQUE INDEX "Service_shopId_slug_key" ON "Service"("shopId", "slug");
CREATE TABLE "new_Appointment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shopId" TEXT NOT NULL DEFAULT 'default',
    "userId" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "date" DATETIME NOT NULL,
    "startMin" INTEGER NOT NULL,
    "endMin" INTEGER NOT NULL,
    "priceCents" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "note" TEXT,
    "cancelReason" TEXT,
    "cancelNoticeSeenAt" DATETIME,
    "slotKey" TEXT,
    "subscriptionId" TEXT,
    "reminderDaySentAt" DATETIME,
    "reminderSoonSentAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Appointment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Appointment_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Appointment_subscriptionId_fkey" FOREIGN KEY ("subscriptionId") REFERENCES "Subscription" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Appointment" ("cancelNoticeSeenAt", "cancelReason", "createdAt", "date", "endMin", "id", "note", "priceCents", "reminderDaySentAt", "reminderSoonSentAt", "serviceId", "slotKey", "startMin", "status", "subscriptionId", "updatedAt", "userId") SELECT "cancelNoticeSeenAt", "cancelReason", "createdAt", "date", "endMin", "id", "note", "priceCents", "reminderDaySentAt", "reminderSoonSentAt", "serviceId", "slotKey", "startMin", "status", "subscriptionId", "updatedAt", "userId" FROM "Appointment";
DROP TABLE "Appointment";
ALTER TABLE "new_Appointment" RENAME TO "Appointment";
CREATE INDEX "Appointment_date_startMin_idx" ON "Appointment"("date", "startMin");
CREATE INDEX "Appointment_userId_date_idx" ON "Appointment"("userId", "date");
CREATE INDEX "Appointment_status_date_idx" ON "Appointment"("status", "date");
CREATE INDEX "Appointment_shopId_date_idx" ON "Appointment"("shopId", "date");
CREATE UNIQUE INDEX "Appointment_shopId_slotKey_key" ON "Appointment"("shopId", "slotKey");
CREATE TABLE "new_Haircut" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shopId" TEXT NOT NULL DEFAULT 'default',
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "hairType" TEXT NOT NULL,
    "size" TEXT NOT NULL,
    "imageUrl" TEXT NOT NULL,
    "fallbackUrl" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "tags" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Haircut" ("active", "createdAt", "description", "fallbackUrl", "hairType", "id", "imageUrl", "name", "size", "slug", "sortOrder", "tags", "updatedAt") SELECT "active", "createdAt", "description", "fallbackUrl", "hairType", "id", "imageUrl", "name", "size", "slug", "sortOrder", "tags", "updatedAt" FROM "Haircut";
DROP TABLE "Haircut";
ALTER TABLE "new_Haircut" RENAME TO "Haircut";
CREATE UNIQUE INDEX "Haircut_shopId_slug_key" ON "Haircut"("shopId", "slug");
CREATE TABLE "new_Setting" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "shopId" TEXT NOT NULL DEFAULT 'default',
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
INSERT INTO "new_Setting" ("addressCity", "addressDistrict", "addressNumber", "addressState", "addressStreet", "addressZip", "cancelCutoffMin", "closeMin", "closedWeekdays", "featureCatalog", "featureHome", "featureProfile", "featureRequests", "featureServices", "featureShop", "id", "instagramUrl", "loyaltyCountPlan", "loyaltyEnabled", "loyaltyExpiryDays", "loyaltyGoal", "loyaltyReward", "loyaltyServiceIds", "openMin", "pixKey", "plansEnabled", "remindersEnabled", "shopWhatsapp", "slotMin", "systemMode") SELECT "addressCity", "addressDistrict", "addressNumber", "addressState", "addressStreet", "addressZip", "cancelCutoffMin", "closeMin", "closedWeekdays", "featureCatalog", "featureHome", "featureProfile", "featureRequests", "featureServices", "featureShop", "id", "instagramUrl", "loyaltyCountPlan", "loyaltyEnabled", "loyaltyExpiryDays", "loyaltyGoal", "loyaltyReward", "loyaltyServiceIds", "openMin", "pixKey", "plansEnabled", "remindersEnabled", "shopWhatsapp", "slotMin", "systemMode" FROM "Setting";
DROP TABLE "Setting";
ALTER TABLE "new_Setting" RENAME TO "Setting";
CREATE UNIQUE INDEX "Setting_shopId_key" ON "Setting"("shopId");
CREATE TABLE "new_Expense" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shopId" TEXT NOT NULL DEFAULT 'default',
    "description" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'Outros',
    "amountCents" INTEGER NOT NULL,
    "date" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "new_Expense" ("amountCents", "category", "createdAt", "date", "description", "id") SELECT "amountCents", "category", "createdAt", "date", "description", "id" FROM "Expense";
DROP TABLE "Expense";
ALTER TABLE "new_Expense" RENAME TO "Expense";
CREATE INDEX "Expense_date_idx" ON "Expense"("date");
CREATE INDEX "Expense_shopId_idx" ON "Expense"("shopId");
CREATE TABLE "new_ShopOrder" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shopId" TEXT NOT NULL DEFAULT 'default',
    "userId" TEXT NOT NULL,
    "productId" TEXT,
    "productName" TEXT NOT NULL,
    "priceCents" INTEGER NOT NULL,
    "paymentMethod" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "paidAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ShopOrder_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_ShopOrder" ("createdAt", "id", "paidAt", "paymentMethod", "priceCents", "productId", "productName", "status", "updatedAt", "userId") SELECT "createdAt", "id", "paidAt", "paymentMethod", "priceCents", "productId", "productName", "status", "updatedAt", "userId" FROM "ShopOrder";
DROP TABLE "ShopOrder";
ALTER TABLE "new_ShopOrder" RENAME TO "ShopOrder";
CREATE INDEX "ShopOrder_status_createdAt_idx" ON "ShopOrder"("status", "createdAt");
CREATE INDEX "ShopOrder_shopId_idx" ON "ShopOrder"("shopId");
CREATE TABLE "new_Plan" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shopId" TEXT NOT NULL DEFAULT 'default',
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "priceCents" INTEGER NOT NULL,
    "durationDays" INTEGER NOT NULL,
    "usesLimit" INTEGER NOT NULL DEFAULT 0,
    "serviceIds" TEXT NOT NULL DEFAULT '',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Plan" ("active", "createdAt", "description", "durationDays", "id", "name", "priceCents", "serviceIds", "updatedAt", "usesLimit") SELECT "active", "createdAt", "description", "durationDays", "id", "name", "priceCents", "serviceIds", "updatedAt", "usesLimit" FROM "Plan";
DROP TABLE "Plan";
ALTER TABLE "new_Plan" RENAME TO "Plan";
CREATE INDEX "Plan_shopId_idx" ON "Plan"("shopId");
CREATE TABLE "new_Subscription" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shopId" TEXT NOT NULL DEFAULT 'default',
    "userId" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "planName" TEXT NOT NULL,
    "priceCents" INTEGER NOT NULL,
    "durationDays" INTEGER NOT NULL,
    "usesLimit" INTEGER NOT NULL,
    "serviceIds" TEXT NOT NULL,
    "paymentMethod" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "paidAt" DATETIME,
    "startsAt" DATETIME,
    "endsAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Subscription_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Subscription_planId_fkey" FOREIGN KEY ("planId") REFERENCES "Plan" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Subscription" ("createdAt", "durationDays", "endsAt", "id", "paidAt", "paymentMethod", "planId", "planName", "priceCents", "serviceIds", "startsAt", "status", "updatedAt", "userId", "usesLimit") SELECT "createdAt", "durationDays", "endsAt", "id", "paidAt", "paymentMethod", "planId", "planName", "priceCents", "serviceIds", "startsAt", "status", "updatedAt", "userId", "usesLimit" FROM "Subscription";
DROP TABLE "Subscription";
ALTER TABLE "new_Subscription" RENAME TO "Subscription";
CREATE INDEX "Subscription_userId_status_idx" ON "Subscription"("userId", "status");
CREATE INDEX "Subscription_shopId_idx" ON "Subscription"("shopId");
CREATE TABLE "new_LoyaltyRedemption" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shopId" TEXT NOT NULL DEFAULT 'default',
    "userId" TEXT NOT NULL,
    "reward" TEXT NOT NULL,
    "lastVisitAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LoyaltyRedemption_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_LoyaltyRedemption" ("createdAt", "id", "lastVisitAt", "reward", "userId") SELECT "createdAt", "id", "lastVisitAt", "reward", "userId" FROM "LoyaltyRedemption";
DROP TABLE "LoyaltyRedemption";
ALTER TABLE "new_LoyaltyRedemption" RENAME TO "LoyaltyRedemption";
CREATE INDEX "LoyaltyRedemption_userId_createdAt_idx" ON "LoyaltyRedemption"("userId", "createdAt");
CREATE INDEX "LoyaltyRedemption_shopId_idx" ON "LoyaltyRedemption"("shopId");
CREATE TABLE "new_PushSubscription" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shopId" TEXT NOT NULL DEFAULT 'default',
    "userId" TEXT NOT NULL,
    "endpoint" TEXT NOT NULL,
    "p256dh" TEXT NOT NULL,
    "auth" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PushSubscription_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_PushSubscription" ("auth", "createdAt", "endpoint", "id", "p256dh", "userId") SELECT "auth", "createdAt", "endpoint", "id", "p256dh", "userId" FROM "PushSubscription";
DROP TABLE "PushSubscription";
ALTER TABLE "new_PushSubscription" RENAME TO "PushSubscription";
CREATE UNIQUE INDEX "PushSubscription_shopId_endpoint_key" ON "PushSubscription"("shopId", "endpoint");
CREATE TABLE "new_MediaFile" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shopId" TEXT NOT NULL DEFAULT 'default',
    "mimeType" TEXT NOT NULL,
    "bytes" BLOB NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "new_MediaFile" ("bytes", "createdAt", "id", "mimeType") SELECT "bytes", "createdAt", "id", "mimeType" FROM "MediaFile";
DROP TABLE "MediaFile";
ALTER TABLE "new_MediaFile" RENAME TO "MediaFile";
CREATE INDEX "MediaFile_shopId_idx" ON "MediaFile"("shopId");
CREATE TABLE "new_Product" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shopId" TEXT NOT NULL DEFAULT 'default',
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "priceCents" INTEGER NOT NULL,
    "stock" INTEGER NOT NULL,
    "imageUrl" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Product" ("active", "createdAt", "description", "id", "imageUrl", "name", "priceCents", "stock", "updatedAt") SELECT "active", "createdAt", "description", "id", "imageUrl", "name", "priceCents", "stock", "updatedAt" FROM "Product";
DROP TABLE "Product";
ALTER TABLE "new_Product" RENAME TO "Product";
CREATE INDEX "Product_shopId_idx" ON "Product"("shopId");
CREATE TABLE "new_Notification" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shopId" TEXT NOT NULL DEFAULT 'default',
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "href" TEXT NOT NULL,
    "readAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Notification" ("body", "createdAt", "href", "id", "readAt", "title", "userId") SELECT "body", "createdAt", "href", "id", "readAt", "title", "userId" FROM "Notification";
DROP TABLE "Notification";
ALTER TABLE "new_Notification" RENAME TO "Notification";
CREATE INDEX "Notification_userId_createdAt_idx" ON "Notification"("userId", "createdAt");
CREATE INDEX "Notification_shopId_idx" ON "Notification"("shopId");
CREATE TABLE "new_DayOff" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shopId" TEXT NOT NULL DEFAULT 'default',
    "date" DATETIME NOT NULL,
    "reason" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "new_DayOff" ("createdAt", "date", "id", "reason") SELECT "createdAt", "date", "id", "reason" FROM "DayOff";
DROP TABLE "DayOff";
ALTER TABLE "new_DayOff" RENAME TO "DayOff";
CREATE UNIQUE INDEX "DayOff_shopId_date_key" ON "DayOff"("shopId", "date");
CREATE TABLE "new_BlockedSlot" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shopId" TEXT NOT NULL DEFAULT 'default',
    "date" DATETIME NOT NULL,
    "startMin" INTEGER NOT NULL,
    "reason" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "new_BlockedSlot" ("createdAt", "date", "id", "reason", "startMin") SELECT "createdAt", "date", "id", "reason", "startMin" FROM "BlockedSlot";
DROP TABLE "BlockedSlot";
ALTER TABLE "new_BlockedSlot" RENAME TO "BlockedSlot";
CREATE UNIQUE INDEX "BlockedSlot_shopId_date_startMin_key" ON "BlockedSlot"("shopId", "date", "startMin");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "Shop_slug_key" ON "Shop"("slug");

