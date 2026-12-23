-- Migration 0012: Add optional Gmail address, user transaction role, and Google Contacts sync tracking

ALTER TABLE "Lead" ADD COLUMN "buyerGmail" TEXT;

ALTER TABLE "UserAccount" ADD COLUMN "gmailAddress" TEXT;
ALTER TABLE "UserAccount" ADD COLUMN "transactionRole" TEXT NOT NULL DEFAULT 'Buyer';
ALTER TABLE "UserAccount" ADD COLUMN "contactsSyncedAt" TEXT;
ALTER TABLE "UserAccount" ADD COLUMN "contactsSyncStatus" TEXT;
ALTER TABLE "UserAccount" ADD COLUMN "contactsSyncError" TEXT;
ALTER TABLE "UserAccount" ADD COLUMN "googleContactResourceName" TEXT;

-- Backfill existing UserAccount.transactionRole from each user's most recent linked Lead when available
UPDATE "UserAccount"
SET "transactionRole" = COALESCE(
  (
    SELECT l."transactionRole"
    FROM "Lead" l
    WHERE l."userAccountId" = "UserAccount"."id"
       OR LOWER(l."buyerEmail") = LOWER("UserAccount"."email")
    ORDER BY l."createdAt" DESC
    LIMIT 1
  ),
  "transactionRole"
);

-- Backfill existing UserAccount.gmailAddress if their primary email is already a Gmail address
UPDATE "UserAccount"
SET "gmailAddress" = LOWER(TRIM("email"))
WHERE "gmailAddress" IS NULL
  AND (
    LOWER(TRIM("email")) LIKE '%@gmail.com'
    OR LOWER(TRIM("email")) LIKE '%@googlemail.com'
  );
