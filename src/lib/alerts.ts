import {
  getCifProcedureShortLabel,
  type QuantitySchedulePhase,
} from "./constants";
import { scoreOffer, type MatchableOffer } from "./matching";

export interface OfferAlertPreferenceDTO {
  id: string;
  userAccountId: string;
  label: string;
  incoterms: string[];
  originCountries: string[];
  destinations: string[];
  cifProcedures: string[];
  fcaRefineries: string[];
  minQuantityKg: number | null;
  maxQuantityKg: number | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TrackedLeadDTO {
  id: string;
  transactionRole: string;
  buyerName: string;
  buyerCompany: string;
  buyerEmail: string;
  originCountry: string;
  destination: string;
  customDestination: string | null;
  incoterm: string;
  fcaRefinery: string | null;
  cifProcedure: string | null;
  fobExwPaymentPref: string | null;
  quantityKg: number | null;
  bestMatchScore: number;
  isUnmatched: boolean;
  createdAt: string;
}

export interface SubscriberNotificationCandidate {
  userId: string;
  email: string;
  name: string;
  company: string | null;
  location: string;
  whatsappNumber: string;
  notifyOnUnmatchedRequirements: boolean;
  unmatchedLeads: TrackedLeadDTO[];
  alertPreferences: OfferAlertPreferenceDTO[];
}

export interface MatchedUnmatchedLeadSummary {
  leadId: string;
  incoterm: string;
  originCountry: string;
  destination: string;
  score: number;
  reasons: string[];
}

export interface MatchedAlertPreferenceSummary {
  alertId: string;
  label: string;
  reasons: string[];
}

export interface SubscriberOfferMatchResult {
  matched: boolean;
  matchSource: "UNMATCHED_REQUIREMENT" | "ALERT_PREFERENCE" | "BOTH" | null;
  matchedLeads: MatchedUnmatchedLeadSummary[];
  matchedAlerts: MatchedAlertPreferenceSummary[];
  bestLeadScore: number | null;
  primaryLeadId: string | null;
}

export interface AlertMatchOffer extends MatchableOffer {
  trialQuantityKg?: number | null;
  monthlyQuantityKg?: number | null;
  quantitySchedule?: QuantitySchedulePhase[];
}

function normalize(value: string | null | undefined): string {
  return (value ?? "").trim().toLowerCase().replace(/\s+/g, " ");
}

export function buildDefaultAlertLabel(input: {
  incoterms?: string[];
  originCountries?: string[];
  destinations?: string[];
  cifProcedures?: string[];
  fcaRefineries?: string[];
  minQuantityKg?: number | null;
  maxQuantityKg?: number | null;
}): string {
  const parts: string[] = [];
  if (input.incoterms && input.incoterms.length > 0) {
    parts.push(input.incoterms.join("/"));
  }
  if (input.originCountries && input.originCountries.length > 0) {
    parts.push(
      input.originCountries.length <= 2
        ? input.originCountries.join(", ")
        : `${input.originCountries.slice(0, 2).join(", ")} +${input.originCountries.length - 2}`
    );
  }
  if (input.destinations && input.destinations.length > 0) {
    parts.push(`→ ${input.destinations.join(", ")}`);
  }
  if (input.minQuantityKg || input.maxQuantityKg) {
    if (input.minQuantityKg && input.maxQuantityKg) {
      parts.push(`${input.minQuantityKg}–${input.maxQuantityKg} kg`);
    } else if (input.minQuantityKg) {
      parts.push(`≥ ${input.minQuantityKg} kg`);
    } else if (input.maxQuantityKg) {
      parts.push(`≤ ${input.maxQuantityKg} kg`);
    }
  }
  if (parts.length === 0) {
    if (input.cifProcedures && input.cifProcedures.length > 0) {
      return `CIF: ${input.cifProcedures.map(getCifProcedureShortLabel).join(", ")}`.slice(
        0,
        120
      );
    }
    if (input.fcaRefineries && input.fcaRefineries.length > 0) {
      return `FCA: ${input.fcaRefineries.join(", ")}`.slice(0, 120);
    }
    return "All New Published Offers";
  }
  return parts.join(" · ").slice(0, 120);
}

/**
 * Evaluates whether a newly published offer matches a user's saved alert preference.
 * Empty filter arrays act as "Any" (no restriction on that dimension).
 */
export function doesOfferMatchAlertPreference(
  offer: AlertMatchOffer,
  pref: OfferAlertPreferenceDTO
): { matched: boolean; reasons: string[] } {
  if (!pref.isActive) {
    return { matched: false, reasons: [] };
  }

  const reasons: string[] = [];

  // 1. Incoterms filter
  const offerTerms = offer.incoterms.map((t) => t.trim().toUpperCase());
  if (pref.incoterms.length > 0) {
    const wantedTerms = pref.incoterms.map((t) => t.trim().toUpperCase());
    const overlap = wantedTerms.filter((t) => offerTerms.includes(t));
    if (overlap.length === 0) {
      return { matched: false, reasons: [] };
    }
    reasons.push(`Incoterm: ${overlap.join(", ")}`);
  }

  // 2. Origin country filter
  if (pref.originCountries.length > 0) {
    const normOrigin = normalize(offer.originCountry);
    const wantedOrigins = pref.originCountries.map(normalize);
    if (!wantedOrigins.includes(normOrigin)) {
      return { matched: false, reasons: [] };
    }
    reasons.push(`Origin: ${offer.originCountry}`);
  }

  // 3. Destination filter
  if (pref.destinations.length > 0) {
    const offerDests = offer.destinations.map(normalize);
    const wantedDests = pref.destinations.map(normalize);
    const matchedDests = pref.destinations.filter((d) =>
      offerDests.includes(normalize(d))
    );
    if (matchedDests.length === 0) {
      // Allow matching "Other" if offer has customDestination
      const wantsOther = wantedDests.includes("other");
      if (!(wantsOther && offer.customDestination)) {
        return { matched: false, reasons: [] };
      }
      reasons.push(`Destination: Other (${offer.customDestination})`);
    } else {
      reasons.push(`Destination: ${matchedDests.join(", ")}`);
    }
  }

  // 4. CIF Procedure filter
  if (pref.cifProcedures.length > 0) {
    const offerProcs = offer.cifProcedures.map((p) => p.trim().toUpperCase());
    const wantedProcs = pref.cifProcedures.map((p) => p.trim().toUpperCase());
    const matchedProcs = wantedProcs.filter((p) => {
      if (p === "CUSTOM") {
        return offerProcs.some((op) => op === "CUSTOM" || op.startsWith("CUSTOM:"));
      }
      return offerProcs.includes(p);
    });
    if (matchedProcs.length === 0) {
      return { matched: false, reasons: [] };
    }
    reasons.push(
      `CIF Procedure: ${matchedProcs.map(getCifProcedureShortLabel).join(", ")}`
    );
  }

  // 5. FCA Refinery filter
  if (pref.fcaRefineries.length > 0) {
    const offerRefs = offer.fcaRefineries.map(normalize).filter(Boolean);
    const matchedRefs = pref.fcaRefineries.filter((wanted) => {
      const nw = normalize(wanted);
      return offerRefs.some(
        (or) => or === nw || or.includes(nw) || nw.includes(or)
      );
    });
    if (matchedRefs.length === 0) {
      return { matched: false, reasons: [] };
    }
    reasons.push(`FCA Refinery: ${matchedRefs.join(", ")}`);
  }

  // 6. Quantity overlap filter
  const hasMin = pref.minQuantityKg !== null && pref.minQuantityKg > 0;
  const hasMax = pref.maxQuantityKg !== null && pref.maxQuantityKg > 0;
  if (hasMin || hasMax) {
    const offerMin = offer.quantityMinKg > 0 ? offer.quantityMinKg : 0;
    const offerMax =
      offer.quantityMaxKg > 0 ? offer.quantityMaxKg : Number.POSITIVE_INFINITY;
    const prefMin = hasMin ? (pref.minQuantityKg as number) : 0;
    const prefMax = hasMax
      ? (pref.maxQuantityKg as number)
      : Number.POSITIVE_INFINITY;

    const overlaps = offerMax >= prefMin && offerMin <= prefMax;
    if (!overlaps) {
      return { matched: false, reasons: [] };
    }
    if (offer.quantityMinKg > 0 && offer.quantityMaxKg > 0) {
      reasons.push(
        `Quantity range ${offer.quantityMinKg.toLocaleString("en-US")}–${offer.quantityMaxKg.toLocaleString("en-US")} kg overlaps target`
      );
    }
  }

  if (reasons.length === 0) {
    reasons.push("Matches all-offers alert preference");
  }

  return { matched: true, reasons };
}

/**
 * Evaluates a published offer against a verified subscriber's unmatched requirements
 * AND their saved offer alert preferences, producing one consolidated decision.
 */
export function evaluateOfferForSubscriber(
  offer: AlertMatchOffer,
  subscriber: SubscriberNotificationCandidate
): SubscriberOfferMatchResult {
  if (offer.status !== "PUBLISHED") {
    return {
      matched: false,
      matchSource: null,
      matchedLeads: [],
      matchedAlerts: [],
      bestLeadScore: null,
      primaryLeadId: null,
    };
  }

  const matchedLeads: MatchedUnmatchedLeadSummary[] = [];
  if (subscriber.notifyOnUnmatchedRequirements) {
    for (const lead of subscriber.unmatchedLeads) {
      if (!lead.isUnmatched) continue;
      const breakdown = scoreOffer(
        {
          destination: lead.destination === "N/A" ? null : lead.destination,
          customDestination: lead.customDestination,
          originCountry: lead.originCountry,
          incoterm: lead.incoterm,
          fcaRefinery: lead.fcaRefinery,
          cifProcedure: lead.cifProcedure,
          fobExwPaymentPref: lead.fobExwPaymentPref,
          quantityKg: lead.quantityKg,
        },
        offer
      );

      if (breakdown.isMatch) {
        matchedLeads.push({
          leadId: lead.id,
          incoterm: lead.incoterm,
          originCountry: lead.originCountry,
          destination: lead.destination,
          score: breakdown.score,
          reasons: breakdown.reasons,
        });
      }
    }
  }

  matchedLeads.sort((a, b) => b.score - a.score);

  const matchedAlerts: MatchedAlertPreferenceSummary[] = [];
  for (const pref of subscriber.alertPreferences) {
    const evalResult = doesOfferMatchAlertPreference(offer, pref);
    if (evalResult.matched) {
      matchedAlerts.push({
        alertId: pref.id,
        label: pref.label,
        reasons: evalResult.reasons,
      });
    }
  }

  const hasLeads = matchedLeads.length > 0;
  const hasAlerts = matchedAlerts.length > 0;

  if (!hasLeads && !hasAlerts) {
    return {
      matched: false,
      matchSource: null,
      matchedLeads: [],
      matchedAlerts: [],
      bestLeadScore: null,
      primaryLeadId: null,
    };
  }

  const matchSource =
    hasLeads && hasAlerts
      ? "BOTH"
      : hasLeads
        ? "UNMATCHED_REQUIREMENT"
        : "ALERT_PREFERENCE";

  return {
    matched: true,
    matchSource,
    matchedLeads,
    matchedAlerts,
    bestLeadScore: hasLeads ? matchedLeads[0].score : null,
    primaryLeadId: hasLeads ? matchedLeads[0].leadId : null,
  };
}
