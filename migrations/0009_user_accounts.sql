-- Migration 0009: Buyer User Accounts, Email Verification, Offer Alert Preferences, and Notification Logs

CREATE TABLE IF NOT EXISTS "UserAccount" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "email" TEXT NOT NULL UNIQUE,
  "passwordHash" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "company" TEXT,
  "location" TEXT NOT NULL,
  "whatsappNumber" TEXT NOT NULL,
  "emailVerifiedAt" TEXT,
  "verificationTokenHash" TEXT,
  "verificationTokenExpiresAt" TEXT,
  "notifyOnUnmatchedRequirements" INTEGER NOT NULL DEFAULT 1,
  "createdAt" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  "updatedAt" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS "UserAccount_email_idx" ON "UserAccount"("email");
CREATE INDEX IF NOT EXISTS "UserAccount_verificationTokenHash_idx" ON "UserAccount"("verificationTokenHash");

ALTER TABLE "Lead" ADD COLUMN "userAccountId" TEXT;
CREATE INDEX IF NOT EXISTS "Lead_userAccountId_idx" ON "Lead"("userAccountId");
CREATE INDEX IF NOT EXISTS "Lead_buyerEmail_idx" ON "Lead"("buyerEmail");

CREATE TABLE IF NOT EXISTS "OfferAlertPreference" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "userAccountId" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "incoterms" TEXT NOT NULL DEFAULT '[]',
  "originCountries" TEXT NOT NULL DEFAULT '[]',
  "destinations" TEXT NOT NULL DEFAULT '[]',
  "cifProcedures" TEXT NOT NULL DEFAULT '[]',
  "fcaRefineries" TEXT NOT NULL DEFAULT '[]',
  "minQuantityKg" REAL,
  "maxQuantityKg" REAL,
  "isActive" INTEGER NOT NULL DEFAULT 1,
  "createdAt" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  "updatedAt" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY ("userAccountId") REFERENCES "UserAccount"("id") ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS "OfferAlertPreference_userAccountId_idx" ON "OfferAlertPreference"("userAccountId");

CREATE TABLE IF NOT EXISTS "OfferNotificationLog" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "userAccountId" TEXT NOT NULL,
  "offerId" TEXT NOT NULL,
  "matchSource" TEXT NOT NULL,
  "matchedDetails" TEXT NOT NULL,
  "emailStatus" TEXT NOT NULL,
  "resendMessageId" TEXT,
  "createdAt" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY ("userAccountId") REFERENCES "UserAccount"("id") ON DELETE CASCADE,
  FOREIGN KEY ("offerId") REFERENCES "Offer"("id") ON DELETE CASCADE,
  UNIQUE ("userAccountId", "offerId")
);

CREATE INDEX IF NOT EXISTS "OfferNotificationLog_userAccountId_idx" ON "OfferNotificationLog"("userAccountId");
CREATE INDEX IF NOT EXISTS "OfferNotificationLog_offerId_idx" ON "OfferNotificationLog"("offerId");
