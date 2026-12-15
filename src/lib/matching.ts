import { MATCH_THRESHOLD, parseCustomCifProcedure } from "./constants";

export interface MatchableOffer {
  id: string;
  referenceCode: string;
  title: string;
  publicationDate: Date | string;
  originCountry: string;
  destinations: string[];
  customDestination?: string | null;
  incoterms: string[];
  fcaRefineries: string[];
  cifProcedures: string[];
  fobExwPaymentTerms?: string | null;
  quantityMinKg: number;
  quantityMaxKg: number;
  status: string;
}

export interface BuyerRequirement {
  destination?: string | null;
  customDestination?: string | null;
  originCountry: string;
  incoterm: string;
  fcaRefinery?: string | null;
  cifProcedure?: string | null;
  customCifProcedure?: string | null;
  fobExwPaymentPref?: string | null;
  quantityKg?: number | null;
  priceBasisNote?: string | null;
  purityExpectation?: string | null;
  timeline?: string | null;
  remarks?: string | null;
}

export interface ScoreBreakdown {
  originScore: number;
  originMax: number;
  destinationScore: number;
  destinationMax: number;
  destinationApplicable: boolean;
  incotermScore: number;
  incotermMax: number;
  procedureScore: number;
  procedureMax: number;
  baseScore: number; // max 100
  quantityBonus: number; // tiebreaker bonus (0 or 3), total capped at 100
  inQuantityRange: boolean;
  matchedIncoterm: string | null;
  score: number; // 0..100
  isMatch: boolean; // score >= 75
  reasons: string[];
}

export interface OfferMatchResult<T extends MatchableOffer = MatchableOffer> {
  offer: T;
  breakdown: ScoreBreakdown;
}

export interface EvaluationSummary<T extends MatchableOffer = MatchableOffer> {
  isMatched: boolean;
  bestScore: number;
  bestMatch: OfferMatchResult<T> | null;
  qualifiedMatches: OfferMatchResult<T>[];
  alternatives: OfferMatchResult<T>[];
  allScores: OfferMatchResult<T>[];
}

const QUANTITY_TIEBREAKER_BONUS = 3;

const PARTIAL_INCOTERM_SCORES: Record<string, Record<string, number>> = {
  FCA: { EXW: 15, FOB: 10, CIF: 5 },
  EXW: { FCA: 15, FOB: 10, CIF: 0 },
  FOB: { CIF: 15, FCA: 10, EXW: 10 },
  CIF: { FOB: 10, FCA: 5, EXW: 0 },
};

function normalize(value: string | null | undefined): string {
  return (value ?? "").trim().toLowerCase().replace(/\s+/g, " ");
}

function tokenize(value: string | null | undefined): string[] {
  return normalize(value)
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((token) => token.length >= 2);
}

function scoreOrigin(
  buyerOrigin: string,
  offerOrigin: string,
  maxPoints: number
): { score: number; matched: boolean; reason: string } {
  if (normalize(buyerOrigin) === normalize(offerOrigin)) {
    return {
      score: maxPoints,
      matched: true,
      reason: `Exact origin country match (${offerOrigin})`,
    };
  }
  return {
    score: 0,
    matched: false,
    reason: `Origin differs (offer: ${offerOrigin})`,
  };
}

function scoreDestination(
  buyerDest: string,
  buyerCustomDest: string | null | undefined,
  offerDests: string[],
  offerCustomDest: string | null | undefined,
  maxPoints: number
): { score: number; matched: boolean; reason: string } {
  const normalizedOfferDests = offerDests.map(normalize);
  const normBuyerDest = normalize(buyerDest);

  if (!normBuyerDest) {
    return { score: 0, matched: false, reason: "No destination specified" };
  }

  if (normBuyerDest !== "other") {
    if (normalizedOfferDests.includes(normBuyerDest)) {
      return {
        score: maxPoints,
        matched: true,
        reason: `Approved delivery destination (${buyerDest})`,
      };
    }
    return {
      score: 0,
      matched: false,
      reason: `Destination ${buyerDest} not listed on offer`,
    };
  }

  // Buyer selected "Other"
  const normBuyerCustom = normalize(buyerCustomDest);
  const normOfferCustom = normalize(offerCustomDest);

  if (normalizedOfferDests.includes("other")) {
    if (!normOfferCustom || !normBuyerCustom) {
      return {
        score: maxPoints,
        matched: true,
        reason: "Offer supports custom destinations",
      };
    }
    if (
      normOfferCustom.includes(normBuyerCustom) ||
      normBuyerCustom.includes(normOfferCustom)
    ) {
      return {
        score: maxPoints,
        matched: true,
        reason: `Custom destination match (${buyerCustomDest})`,
      };
    }
    return {
      score: 0,
      matched: false,
      reason: `Custom destination "${buyerCustomDest}" differs from offer (${offerCustomDest})`,
    };
  }

  if (normBuyerCustom && normOfferCustom && normOfferCustom.includes(normBuyerCustom)) {
    return {
      score: maxPoints,
      matched: true,
      reason: `Custom destination match (${buyerCustomDest})`,
    };
  }

  return {
    score: 0,
    matched: false,
    reason: "Custom destination not listed on offer",
  };
}

function scoreIncoterm(
  buyerIncoterm: string,
  offerIncoterms: string[],
  maxPoints: number
): { score: number; matchedIncoterm: string | null; exact: boolean; reason: string } {
  const normBuyer = buyerIncoterm.trim().toUpperCase();
  const normalizedOfferTerms = offerIncoterms.map((t) => t.trim().toUpperCase());

  if (normalizedOfferTerms.includes(normBuyer)) {
    return {
      score: maxPoints,
      matchedIncoterm: normBuyer,
      exact: true,
      reason: `Exact incoterm match (${normBuyer})`,
    };
  }

  let bestPartial = 0;
  let closestTerm: string | null = null;
  const fallbackMap = PARTIAL_INCOTERM_SCORES[normBuyer] ?? {};

  for (const term of normalizedOfferTerms) {
    const partial = fallbackMap[term] ?? 0;
    if (partial > bestPartial) {
      bestPartial = partial;
      closestTerm = term;
    }
  }

  if (bestPartial > 0 && closestTerm) {
    return {
      score: bestPartial,
      matchedIncoterm: closestTerm,
      exact: false,
      reason: `Partial incoterm compatibility (requested ${normBuyer}, offer supports ${closestTerm})`,
    };
  }

  return {
    score: 0,
    matchedIncoterm: null,
    exact: false,
    reason: `Incoterm ${normBuyer} not supported by offer`,
  };
}

function scoreProcedure(
  req: BuyerRequirement,
  offer: MatchableOffer,
  exactIncotermMatch: boolean,
  maxPoints: number
): { score: number; matched: boolean; reason: string } {
  if (!exactIncotermMatch) {
    return {
      score: 0,
      matched: false,
      reason: "Procedure detail requires matching incoterm",
    };
  }

  const term = req.incoterm.trim().toUpperCase();

  if (term === "FCA") {
    const requestedRefinery = normalize(req.fcaRefinery);
    if (!requestedRefinery) {
      return { score: 0, matched: false, reason: "No FCA refinery specified" };
    }

    const offerRefs = offer.fcaRefineries.map(normalize).filter(Boolean);
    if (offerRefs.length === 0) {
      return {
        score: 0,
        matched: false,
        reason: "Offer lists no accepted FCA refineries",
      };
    }

    const exactOrSubMatch = offerRefs.some(
      (r) =>
        r === requestedRefinery ||
        r.includes(requestedRefinery) ||
        requestedRefinery.includes(r)
    );
    if (exactOrSubMatch) {
      return {
        score: maxPoints,
        matched: true,
        reason: `Accepted FCA refinery match (${req.fcaRefinery})`,
      };
    }

    const allowsFlexible = offerRefs.some(
      (r) => r.includes("any") || r.includes("flexible") || r.includes("buyer choice")
    );
    if (allowsFlexible) {
      return {
        score: Math.max(0, maxPoints - 5),
        matched: true,
        reason: "Offer allows flexible refinery selection",
      };
    }

    return {
      score: 0,
      matched: false,
      reason: `Refinery "${req.fcaRefinery}" is not listed among offer's accepted refineries`,
    };
  }

  if (term === "CIF") {
    const rawProc = (req.cifProcedure ?? "").trim();
    const requestedProc = rawProc.toUpperCase();
    if (!requestedProc) {
      return { score: 0, matched: false, reason: "No CIF procedure specified" };
    }

    const offerProcs = offer.cifProcedures.map((p) => p.trim().toUpperCase());
    const customDetail =
      parseCustomCifProcedure(rawProc) ??
      (requestedProc === "CUSTOM" ? (req.customCifProcedure ?? "").trim() : null);

    if (customDetail !== null) {
      const label =
        customDetail || req.customCifProcedure?.trim() || "custom structure";
      if (offerProcs.includes("CUSTOM")) {
        return {
          score: maxPoints,
          matched: true,
          reason: `Offer supports custom / financier CIF procedures (${label})`,
        };
      }
      return {
        score: 0,
        matched: false,
        reason: `Custom CIF procedure requested (${label}) — custom financier procedures available upon request during consultation`,
      };
    }

    if (offerProcs.includes(requestedProc)) {
      return {
        score: maxPoints,
        matched: true,
        reason: `Supported CIF procedure match (${requestedProc})`,
      };
    }

    return {
      score: 0,
      matched: false,
      reason: `CIF procedure ${requestedProc} not supported on offer`,
    };
  }

  // FOB or EXW — payment terms act as a ranking bonus (15 pts max) and do not block an origin match
  const buyerPref = normalize(req.fobExwPaymentPref);
  const offerTerms = normalize(offer.fobExwPaymentTerms);
  const partialTermsScore = Math.round(maxPoints / 2);

  if (
    !buyerPref ||
    buyerPref.startsWith("standard") ||
    buyerPref.includes("compatible with offer")
  ) {
    return {
      score: maxPoints,
      matched: true,
      reason: offer.fobExwPaymentTerms
        ? `Compatible with offer payment terms (${offer.fobExwPaymentTerms})`
        : `Compatible with standard ${term} payment terms`,
    };
  }

  if (!offerTerms) {
    return {
      score: partialTermsScore,
      matched: true,
      reason: `Offer ${term} payment terms confirmed during consultation`,
    };
  }

  const paymentKeywords = [
    "tt",
    "mt103",
    "wire",
    "cash",
    "usdt",
    "escrow",
    "assay",
    "refinery",
    "bank",
    "trust",
    "instant",
    "t1",
    "transit",
  ];
  const buyerTokens = new Set(tokenize(buyerPref));
  const offerTokens = new Set(tokenize(offerTerms));
  const sharedKeyword = paymentKeywords.some(
    (kw) => buyerTokens.has(kw) && offerTokens.has(kw)
  );

  if (sharedKeyword) {
    return {
      score: maxPoints,
      matched: true,
      reason: `Payment terms compatible (${offer.fobExwPaymentTerms})`,
    };
  }

  return {
    score: partialTermsScore,
    matched: false,
    reason: `Offer payment terms differ slightly (${offer.fobExwPaymentTerms})`,
  };
}

/**
 * Scores a single offer against a buyer's requirement using exact per-incoterm rules:
 * - FOB: Origin 45 + Incoterm 40 + Terms 15 = 100 pts (Match when FOB + Origin match, >= 85%)
 * - EXW: Origin 45 + Incoterm 40 + Terms 15 = 100 pts (Match when EXW + Origin match, >= 85%)
 * - FCA: Origin 35 + Incoterm 35 + Refinery 30 = 100 pts (Match when FCA + Origin + Refinery match, >= 95%)
 * - CIF: Origin 15 + Destination 30 + Incoterm 25 + Procedure 30 = 100 pts (Match when CIF + Destination + Procedure match, >= 85%)
 * - Quantity within [min, max]: +3 tiebreaker bonus, total score capped at 100
 */
export function scoreOffer(
  req: BuyerRequirement,
  offer: MatchableOffer
): ScoreBreakdown {
  const normTerm = req.incoterm.trim().toUpperCase();
  const isCif = normTerm === "CIF";
  const isFca = normTerm === "FCA";

  const originMax = isCif ? 15 : isFca ? 35 : 45;
  const destinationMax = isCif ? 30 : 0;
  const incotermMax = isCif ? 25 : isFca ? 35 : 40;
  const procedureMax = isCif ? 30 : isFca ? 30 : 15;

  const origin = scoreOrigin(req.originCountry, offer.originCountry, originMax);
  const dest = isCif
    ? scoreDestination(
        req.destination ?? "",
        req.customDestination,
        offer.destinations,
        offer.customDestination,
        destinationMax
      )
    : {
        score: 0,
        matched: false,
        reason:
          normTerm === "FOB"
            ? "Destination market not applicable for FOB (incl. T1 Transfer in Transit Markets)"
            : `Destination market not applicable for local ${normTerm} settlement`,
      };
  const incoterm = scoreIncoterm(req.incoterm, offer.incoterms, incotermMax);
  const procedure = scoreProcedure(req, offer, incoterm.exact, procedureMax);

  const baseScore = origin.score + dest.score + incoterm.score + procedure.score;

  const qty = req.quantityKg;
  const inQuantityRange =
    typeof qty === "number" &&
    Number.isFinite(qty) &&
    qty > 0 &&
    offer.quantityMinKg > 0 &&
    offer.quantityMaxKg > 0 &&
    qty >= offer.quantityMinKg &&
    qty <= offer.quantityMaxKg;

  const quantityBonus = inQuantityRange ? QUANTITY_TIEBREAKER_BONUS : 0;
  const score = Math.min(100, baseScore + quantityBonus);

  const meetsIncotermRule = isCif
    ? incoterm.exact && dest.matched && procedure.matched
    : isFca
      ? incoterm.exact && origin.matched && procedure.matched
      : incoterm.exact && origin.matched;

  const isMatch = meetsIncotermRule && score >= MATCH_THRESHOLD;

  const reasons = [origin.reason, dest.reason, incoterm.reason, procedure.reason];
  if (inQuantityRange) {
    reasons.push(
      `Requested quantity (${qty} kg) fits within offer range (${offer.quantityMinKg}–${offer.quantityMaxKg} kg)`
    );
  }

  return {
    originScore: origin.score,
    originMax,
    destinationScore: dest.score,
    destinationMax,
    destinationApplicable: isCif,
    incotermScore: incoterm.score,
    incotermMax,
    procedureScore: procedure.score,
    procedureMax,
    baseScore,
    quantityBonus,
    inQuantityRange,
    matchedIncoterm: incoterm.matchedIncoterm,
    score,
    isMatch,
    reasons,
  };
}

/**
 * Evaluates all published offers against a buyer requirement, returning the best match,
 * top 1–3 qualified alternatives (>= 75%), and full score list.
 */
export function evaluateBuyerRequirements<T extends MatchableOffer>(
  req: BuyerRequirement,
  offers: T[]
): EvaluationSummary<T> {
  const publishedOffers = offers.filter((o) => o.status === "PUBLISHED");

  const scored: OfferMatchResult<T>[] = publishedOffers
    .map((offer) => ({
      offer,
      breakdown: scoreOffer(req, offer),
    }))
    .sort((a, b) => {
      if (b.breakdown.score !== a.breakdown.score) {
        return b.breakdown.score - a.breakdown.score;
      }
      if (a.breakdown.inQuantityRange !== b.breakdown.inQuantityRange) {
        return a.breakdown.inQuantityRange ? -1 : 1;
      }
      if (b.breakdown.baseScore !== a.breakdown.baseScore) {
        return b.breakdown.baseScore - a.breakdown.baseScore;
      }
      const dateA = new Date(a.offer.publicationDate).getTime();
      const dateB = new Date(b.offer.publicationDate).getTime();
      return dateB - dateA;
    });

  const qualifiedMatches = scored.filter((item) => item.breakdown.isMatch);
  const bestMatch = scored[0] ?? null;
  const bestScore = bestMatch ? bestMatch.breakdown.score : 0;
  const isMatched = bestScore >= MATCH_THRESHOLD;
  const alternatives = qualifiedMatches.slice(1, 4);

  return {
    isMatched,
    bestScore,
    bestMatch: isMatched ? bestMatch : null,
    qualifiedMatches,
    alternatives,
    allScores: scored,
  };
}
