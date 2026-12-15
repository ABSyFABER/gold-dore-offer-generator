-- Migration 0007: Add trial quantity, monthly quantity, and 12-month varying quantity schedule to Offer

ALTER TABLE "Offer" ADD COLUMN "trialQuantityKg" REAL;
ALTER TABLE "Offer" ADD COLUMN "monthlyQuantityKg" REAL;
ALTER TABLE "Offer" ADD COLUMN "quantitySchedule" TEXT NOT NULL DEFAULT '[]';
