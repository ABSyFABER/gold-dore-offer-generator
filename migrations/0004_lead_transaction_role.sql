-- Add transactionRole column to Lead table (Buyer, Mandate, or Facilitator)
ALTER TABLE "Lead" ADD COLUMN "transactionRole" TEXT NOT NULL DEFAULT 'Buyer';
