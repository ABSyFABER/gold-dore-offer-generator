-- Add QuoteRequest table for buyer formal quote requests (on matched offers)
-- and tailored offer requests (when no offer reaches the 75% match threshold).

CREATE TABLE IF NOT EXISTS "QuoteRequest" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "leadId" TEXT NOT NULL,
  "offerId" TEXT,
  "requestType" TEXT NOT NULL,
  "preferredTerms" TEXT NOT NULL,
  "targetQuantityKg" REAL,
  "targetPricing" TEXT,
  "deliveryTimeline" TEXT,
  "status" TEXT NOT NULL DEFAULT 'NEW',
  "createdAt" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE CASCADE,
  FOREIGN KEY ("offerId") REFERENCES "Offer"("id") ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS "QuoteRequest_leadId_idx" ON "QuoteRequest"("leadId");
CREATE INDEX IF NOT EXISTS "QuoteRequest_type_idx" ON "QuoteRequest"("requestType");
CREATE INDEX IF NOT EXISTS "QuoteRequest_createdAt_idx" ON "QuoteRequest"("createdAt");
