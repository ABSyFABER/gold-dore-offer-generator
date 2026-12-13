-- Gold Doré Offer Generator — Cloudflare D1 Schema

CREATE TABLE IF NOT EXISTS "Offer" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "referenceCode" TEXT NOT NULL UNIQUE,
  "title" TEXT NOT NULL,
  "publicationDate" TEXT NOT NULL,
  "validityText" TEXT NOT NULL DEFAULT '14 days from date of issue',
  "originCountry" TEXT NOT NULL,
  "destinations" TEXT NOT NULL,
  "customDestination" TEXT,
  "incoterms" TEXT NOT NULL,
  "fcaRefineries" TEXT NOT NULL,
  "cifProcedures" TEXT NOT NULL,
  "fobExwPaymentTerms" TEXT,
  "quantityMinKg" REAL NOT NULL,
  "quantityMaxKg" REAL NOT NULL,
  "purityRange" TEXT NOT NULL,
  "pricingBasis" TEXT NOT NULL,
  "showPriceToBuyer" INTEGER NOT NULL DEFAULT 0,
  "sellerName" TEXT NOT NULL,
  "sellerContactName" TEXT,
  "sellerPhone" TEXT,
  "sellerEmail" TEXT,
  "sellerAddress" TEXT,
  "sellerNotes" TEXT,
  "publishSellerName" INTEGER NOT NULL DEFAULT 0,
  "description" TEXT NOT NULL,
  "termsAndConditions" TEXT NOT NULL,
  "documentation" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'DRAFT',
  "createdAt" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  "updatedAt" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS "Offer_status_idx" ON "Offer"("status");
CREATE INDEX IF NOT EXISTS "Offer_originCountry_idx" ON "Offer"("originCountry");

CREATE TABLE IF NOT EXISTS "Lead" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "buyerName" TEXT NOT NULL,
  "buyerCompany" TEXT NOT NULL,
  "buyerEmail" TEXT NOT NULL,
  "buyerPhone" TEXT NOT NULL,
  "destination" TEXT NOT NULL,
  "customDestination" TEXT,
  "originCountry" TEXT NOT NULL,
  "incoterm" TEXT NOT NULL,
  "fcaRefinery" TEXT,
  "cifProcedure" TEXT,
  "fobExwPaymentPref" TEXT,
  "quantityKg" REAL,
  "priceBasisNote" TEXT,
  "purityExpectation" TEXT,
  "timeline" TEXT,
  "remarks" TEXT,
  "bestMatchScore" INTEGER NOT NULL DEFAULT 0,
  "isUnmatched" INTEGER NOT NULL DEFAULT 0,
  "bestOfferId" TEXT,
  "createdAt" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY ("bestOfferId") REFERENCES "Offer"("id") ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS "Lead_isUnmatched_idx" ON "Lead"("isUnmatched");
CREATE INDEX IF NOT EXISTS "Lead_createdAt_idx" ON "Lead"("createdAt");

CREATE TABLE IF NOT EXISTS "MatchScore" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "leadId" TEXT NOT NULL,
  "offerId" TEXT NOT NULL,
  "score" INTEGER NOT NULL,
  "originScore" INTEGER NOT NULL,
  "destinationScore" INTEGER NOT NULL,
  "incotermScore" INTEGER NOT NULL,
  "procedureScore" INTEGER NOT NULL,
  "quantityBonus" INTEGER NOT NULL DEFAULT 0,
  "isMatch" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE CASCADE,
  FOREIGN KEY ("offerId") REFERENCES "Offer"("id") ON DELETE CASCADE,
  UNIQUE ("leadId", "offerId")
);

CREATE INDEX IF NOT EXISTS "MatchScore_offerId_idx" ON "MatchScore"("offerId");
CREATE INDEX IF NOT EXISTS "MatchScore_score_idx" ON "MatchScore"("score");

CREATE TABLE IF NOT EXISTS "Refinery" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "name" TEXT NOT NULL UNIQUE,
  "country" TEXT NOT NULL,
  "isActive" INTEGER NOT NULL DEFAULT 1,
  "createdAt" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
