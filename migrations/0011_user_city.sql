-- Migration 0011: Store user city alongside canonical country in UserAccount

ALTER TABLE "UserAccount" ADD COLUMN "city" TEXT NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS "UserAccount_location_idx" ON "UserAccount"("location");
