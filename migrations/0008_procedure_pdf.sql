-- Migration 0008: Support uploading a Procedure PDF per Offer (chunked in D1 to safely store up to 5 MB)

ALTER TABLE "Offer" ADD COLUMN "procedurePdfFilename" TEXT;

CREATE TABLE IF NOT EXISTS "OfferProcedurePdf" (
  "offerId" TEXT NOT NULL PRIMARY KEY,
  "filename" TEXT NOT NULL,
  "contentType" TEXT NOT NULL DEFAULT 'application/pdf',
  "sizeBytes" INTEGER NOT NULL,
  "updatedAt" TEXT NOT NULL DEFAULT (datetime('now')),
  CONSTRAINT "OfferProcedurePdf_offerId_fkey"
    FOREIGN KEY ("offerId") REFERENCES "Offer" ("id")
    ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "OfferProcedurePdfChunk" (
  "offerId" TEXT NOT NULL,
  "chunkIndex" INTEGER NOT NULL,
  "data" TEXT NOT NULL,
  PRIMARY KEY ("offerId", "chunkIndex"),
  CONSTRAINT "OfferProcedurePdfChunk_offerId_fkey"
    FOREIGN KEY ("offerId") REFERENCES "Offer" ("id")
    ON DELETE CASCADE ON UPDATE CASCADE
);
