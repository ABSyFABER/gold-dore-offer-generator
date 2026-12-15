-- Add Seller table for reusable Admin Seller Portfolios

CREATE TABLE IF NOT EXISTS "Seller" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "sellerName" TEXT NOT NULL,
  "sellerContactName" TEXT NOT NULL,
  "sellerPhone" TEXT NOT NULL,
  "sellerEmail" TEXT,
  "sellerAddress" TEXT,
  "sellerNotes" TEXT,
  "publishSellerName" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  "updatedAt" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS "Seller_sellerName_idx" ON "Seller"("sellerName");
