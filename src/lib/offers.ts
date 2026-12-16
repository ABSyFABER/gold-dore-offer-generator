import {
  safeJsonParseArray,
  safeJsonParseQuantitySchedule,
  type QuantitySchedulePhase,
} from "./constants";
import type { MatchableOffer } from "./matching";

export interface OfferRow {
  id: string;
  referenceCode: string;
  title: string;
  publicationDate: string | Date;
  validityText: string;
  originCountry: string;
  destinations: string;
  customDestination: string | null;
  incoterms: string;
  fcaRefineries: string;
  cifProcedures: string;
  swiftInstruments?: string;
  fobExwPaymentTerms: string | null;
  quantityMinKg: number;
  quantityMaxKg: number;
  trialQuantityKg?: number | null;
  monthlyQuantityKg?: number | null;
  quantitySchedule?: string;
  purityRange: string;
  pricingBasis: string;
  showPriceToBuyer: number | boolean;
  sellerName: string;
  sellerContactName: string | null;
  sellerPhone: string | null;
  sellerEmail: string | null;
  sellerAddress: string | null;
  sellerNotes: string | null;
  publishSellerName: number | boolean;
  description: string;
  termsAndConditions: string;
  documentation: string;
  procedurePdfFilename?: string | null;
  status: string;
  createdAt: string | Date;
  updatedAt: string | Date;
  matchCount?: number;
  leadCount?: number;
}

export interface AdminOfferDTO extends MatchableOffer {
  swiftInstruments: string[];
  validityText: string;
  quantityMinKg: number;
  quantityMaxKg: number;
  trialQuantityKg: number | null;
  monthlyQuantityKg: number | null;
  quantitySchedule: QuantitySchedulePhase[];
  purityRange: string;
  pricingBasis: string;
  showPriceToBuyer: boolean;
  sellerName: string;
  sellerContactName: string | null;
  sellerPhone: string | null;
  sellerEmail: string | null;
  sellerAddress: string | null;
  sellerNotes: string | null;
  publishSellerName: boolean;
  description: string;
  termsAndConditions: string;
  documentation: string[];
  procedurePdfFilename: string | null;
  createdAt: string;
  updatedAt: string;
  matchCount?: number;
  leadCount?: number;
}

/**
 * Buyer-safe offer representation.
 * Strictly strips confidential seller details and masks pricing unless showPriceToBuyer is true.
 */
export interface PublicOfferDTO {
  id: string;
  referenceCode: string;
  publicationDate: string;
  validityText: string;
  originCountry: string;
  destinations: string[];
  customDestination: string | null;
  incoterms: string[];
  fcaRefineries: string[];
  cifProcedures: string[];
  swiftInstruments: string[];
  fobExwPaymentTerms: string | null;
  quantityMinKg: number;
  quantityMaxKg: number;
  trialQuantityKg: number | null;
  monthlyQuantityKg: number | null;
  quantitySchedule: QuantitySchedulePhase[];
  purityRange: string;
  pricingBasis: string | null;
  showPriceToBuyer: boolean;
  whitelistedSellerName: string | null;
  description: string;
  termsAndConditions: string;
  documentation: string[];
  procedurePdfFilename: string | null;
  taskforceLink: string | null;
}

/**
 * Normalizes an offer's Gold Processing Taskforce Channel link for buyer-facing PDFs.
 * Only exposes valid web URLs (http(s):// or WhatsApp/Telegram channel URLs);
 * legacy non-URL internal notes are never exposed to buyers.
 */
export function normalizePublicTaskforceLink(
  value: string | null | undefined
): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (/^https?:\/\/\S+$/i.test(trimmed)) {
    return trimmed;
  }
  if (
    /^(?:www\.)?(?:whatsapp\.com|chat\.whatsapp\.com|wa\.me|t\.me)\/\S+$/i.test(
      trimmed
    )
  ) {
    return `https://${trimmed}`;
  }
  return null;
}

function toIso(val: string | Date): string {
  return typeof val === "string" ? val : val.toISOString();
}

function toOptionalPositiveNumber(val: unknown): number | null {
  if (val === null || val === undefined || val === "") return null;
  const num = Number(val);
  return Number.isFinite(num) && num > 0 ? num : null;
}

export function hydrateOffer(offer: OfferRow): AdminOfferDTO {
  return {
    id: offer.id,
    referenceCode: offer.referenceCode,
    title: offer.title,
    publicationDate: toIso(offer.publicationDate),
    validityText: offer.validityText,
    originCountry: offer.originCountry,
    destinations: safeJsonParseArray(offer.destinations),
    customDestination: offer.customDestination,
    incoterms: safeJsonParseArray(offer.incoterms),
    fcaRefineries: safeJsonParseArray(offer.fcaRefineries),
    cifProcedures: safeJsonParseArray(offer.cifProcedures),
    swiftInstruments: safeJsonParseArray(offer.swiftInstruments),
    fobExwPaymentTerms: offer.fobExwPaymentTerms,
    quantityMinKg: Number(offer.quantityMinKg),
    quantityMaxKg: Number(offer.quantityMaxKg),
    trialQuantityKg: toOptionalPositiveNumber(offer.trialQuantityKg),
    monthlyQuantityKg: toOptionalPositiveNumber(offer.monthlyQuantityKg),
    quantitySchedule: safeJsonParseQuantitySchedule(offer.quantitySchedule),
    purityRange: offer.purityRange,
    pricingBasis: offer.pricingBasis,
    showPriceToBuyer: Boolean(offer.showPriceToBuyer),
    sellerName: offer.sellerName,
    sellerContactName: offer.sellerContactName,
    sellerPhone: offer.sellerPhone,
    sellerEmail: offer.sellerEmail,
    sellerAddress: offer.sellerAddress,
    sellerNotes: offer.sellerNotes,
    publishSellerName: Boolean(offer.publishSellerName),
    description: offer.description,
    termsAndConditions: offer.termsAndConditions,
    documentation: safeJsonParseArray(offer.documentation),
    procedurePdfFilename: offer.procedurePdfFilename
      ? String(offer.procedurePdfFilename)
      : null,
    status: offer.status,
    createdAt: toIso(offer.createdAt),
    updatedAt: toIso(offer.updatedAt),
    ...(typeof offer.matchCount === "number" ? { matchCount: offer.matchCount } : {}),
    ...(typeof offer.leadCount === "number" ? { leadCount: offer.leadCount } : {}),
  };
}

export function toPublicOffer(offer: OfferRow | AdminOfferDTO): PublicOfferDTO {
  const hydrated =
    Array.isArray((offer as AdminOfferDTO).destinations)
      ? (offer as AdminOfferDTO)
      : hydrateOffer(offer as OfferRow);

  return {
    id: hydrated.id,
    referenceCode: hydrated.referenceCode,
    publicationDate:
      typeof hydrated.publicationDate === "string"
        ? hydrated.publicationDate
        : hydrated.publicationDate.toISOString(),
    validityText: hydrated.validityText,
    originCountry: hydrated.originCountry,
    destinations: hydrated.destinations,
    customDestination: hydrated.customDestination ?? null,
    incoterms: hydrated.incoterms,
    fcaRefineries: hydrated.fcaRefineries,
    cifProcedures: hydrated.cifProcedures,
    swiftInstruments: hydrated.swiftInstruments ?? [],
    fobExwPaymentTerms: hydrated.fobExwPaymentTerms ?? null,
    quantityMinKg: hydrated.quantityMinKg,
    quantityMaxKg: hydrated.quantityMaxKg,
    trialQuantityKg: hydrated.trialQuantityKg ?? null,
    monthlyQuantityKg: hydrated.monthlyQuantityKg ?? null,
    quantitySchedule: hydrated.quantitySchedule ?? [],
    purityRange: hydrated.purityRange,
    pricingBasis: hydrated.showPriceToBuyer ? hydrated.pricingBasis : null,
    showPriceToBuyer: hydrated.showPriceToBuyer,
    whitelistedSellerName: hydrated.publishSellerName ? hydrated.sellerName : null,
    description: hydrated.description,
    termsAndConditions: hydrated.termsAndConditions,
    documentation: hydrated.documentation,
    procedurePdfFilename: hydrated.procedurePdfFilename ?? null,
    taskforceLink: normalizePublicTaskforceLink(hydrated.sellerNotes),
  };
}
