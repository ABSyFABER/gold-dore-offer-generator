-- Migration 0010: Newsletter opt-in for procedures and partnerships updates

ALTER TABLE "UserAccount" ADD COLUMN "newsletterOptIn" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "UserAccount" ADD COLUMN "newsletterOptInAt" TEXT;

CREATE INDEX IF NOT EXISTS "UserAccount_newsletterOptIn_idx" ON "UserAccount"("newsletterOptIn");
