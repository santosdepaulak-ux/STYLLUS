-- AlterTable
ALTER TABLE "Appointment" ADD COLUMN "cancelReason" TEXT;
ALTER TABLE "Appointment" ADD COLUMN "cancelNoticeSeenAt" DATETIME;
