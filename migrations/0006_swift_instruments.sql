-- Migration 0006: Add acceptable SWIFT message transfer instruments per Offer
-- Applies when CIF procedure SBLC_DLC_BLOCKED_FUNDS (SBLC / DLC / Blocked Funds / Admin Hold) is selected.

ALTER TABLE "Offer" ADD COLUMN "swiftInstruments" TEXT NOT NULL DEFAULT '[]';
