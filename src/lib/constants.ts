export const DESTINATIONS = [
  "UAE",
  "EU",
  "Hong Kong",
  "Singapore",
  "USA",
  "Other",
] as const;

export type Destination = (typeof DESTINATIONS)[number];

export const ORIGIN_COUNTRIES = [
  "Uganda",
  "Kenya",
  "Ghana",
  "Sierra Leone",
  "Liberia",
  "Mali",
  "Ivory Coast",
  "Tanzania",
  "Zambia",
  "DR Congo",
] as const;

export type OriginCountry = (typeof ORIGIN_COUNTRIES)[number];

export const INCOTERMS = [
  {
    code: "FOB",
    label: "FOB — Free on Board (incl. T1 Transfer in Transit Markets)",
    shortLabel: "Free on Board / T1 Transfer",
    description:
      "Seller clears gold for export and delivers to the designated international airport or departure hub at origin. Note: FOB can also be a T1 Transfer in Transit Markets.",
  },
  {
    code: "FCA",
    label: "FCA — Cash and Carry after testing at a refinery",
    shortLabel: "Cash & Carry (Refinery Assay)",
    description:
      "Consignment is tested at an approved refinery; buyer inspects assay results and settles payment prior to title transfer.",
  },
  {
    code: "EXW",
    label: "EXW — Test and Pay at the seller's location",
    shortLabel: "Test & Pay (Seller Location)",
    description:
      "Buyer inspects and conducts testing at the seller's licensed facility or local assay office before payment and export.",
  },
  {
    code: "CIF",
    label: "CIF — Cost, Insurance and Freight",
    shortLabel: "Cost, Insurance & Freight",
    description:
      "Seller manages export, air freight, and transit insurance to the buyer's destination airport under an agreed financial procedure.",
  },
] as const;

export type IncotermCode = (typeof INCOTERMS)[number]["code"];

export const CIF_PROCEDURES = [
  {
    code: "SBLC_DLC_BLOCKED_FUNDS",
    label: "SBLC / DLC / Blocked Funds / Admin Hold",
    shortLabel: "SBLC / DLC / Blocked Funds / Admin Hold",
    description:
      "Consignment backed by a Standby Letter of Credit (SBLC), Documentary Letter of Credit (DLC), bank-confirmed Blocked Funds, or Administrative Hold (Admin Hold) SWIFT message transfer.",
  },
  {
    code: "POF",
    label: "POF — Proof of Funds (BCL, or USDT Handshake)",
    shortLabel: "POF (BCL / USDT Handshake)",
    description:
      "Buyer verifies financial capacity via Bank Comfort Letter (BCL) or verified USDT Handshake prior to export dispatch.",
  },
  {
    code: "COLLATERAL",
    label: "Collateral Procedure",
    shortLabel: "Collateral Procedure (Single/Dual Custody)",
    description:
      "Buyer advances export/logistics fees; the advance is secured by collateralized gold of equal value, held in single or dual custody.",
  },
  {
    code: "TEN_NINETY",
    label: "10/90 Procedure",
    shortLabel: "10/90 Procedure",
    description:
      "Seller sells 10% of the consignment via Cash and Carry or Test and Pay and uses that revenue to deliver the remaining 90% DAP to the buyer's destination; buyer pays after final assay at the refinery of their choice.",
  },
  {
    code: "ESCROW",
    label: "Escrow Procedure",
    shortLabel: "Escrow Procedure",
    description:
      "Funds are held with an approved independent third-party escrow agent or bank and released upon verified delivery and final refinery assay.",
  },
  {
    code: "CUSTOM",
    label: "Custom Procedure Preference",
    shortLabel: "Custom / Financier Procedure",
    description:
      "Specify your preferred settlement, banking, or trade-finance procedure. Custom financier procedures are available upon request.",
  },
] as const;

export type CifProcedureCode = (typeof CIF_PROCEDURES)[number]["code"];

export const SWIFT_INSTRUMENTS = [
  { code: "SBLC", label: "SBLC" },
  { code: "DLC", label: "DLC" },
  { code: "BLOCKED_FUNDS", label: "Blocked Funds" },
  { code: "ADMIN_HOLD", label: "Admin Hold" },
] as const;

export type SwiftInstrumentCode = (typeof SWIFT_INSTRUMENTS)[number]["code"];

export const SWIFT_INSTRUMENT_PRESETS = [
  {
    id: "SBLC_ONLY",
    label: "SBLC Only",
    codes: ["SBLC"] as SwiftInstrumentCode[],
  },
  {
    id: "SBLC_DLC",
    label: "SBLC & DLC",
    codes: ["SBLC", "DLC"] as SwiftInstrumentCode[],
  },
  {
    id: "SBLC_DLC_BLOCKED",
    label: "SBLC, DLC & Blocked Funds",
    codes: ["SBLC", "DLC", "BLOCKED_FUNDS"] as SwiftInstrumentCode[],
  },
  {
    id: "ALL",
    label: "All (SBLC, DLC, Blocked Funds & Admin Hold)",
    codes: [
      "SBLC",
      "DLC",
      "BLOCKED_FUNDS",
      "ADMIN_HOLD",
    ] as SwiftInstrumentCode[],
  },
] as const;

export function getSwiftInstrumentLabel(code: string): string {
  const item = SWIFT_INSTRUMENTS.find((s) => s.code === code);
  return item ? item.label : code;
}

export function formatSwiftInstruments(codes: string[] | null | undefined): string {
  if (!codes || codes.length === 0) return "";
  const normalized = codes.map((c) => c.trim().toUpperCase());
  const allCodes = SWIFT_INSTRUMENTS.map((s) => s.code as string);
  if (allCodes.every((c) => normalized.includes(c))) {
    return "All (SBLC, DLC, Blocked Funds & Admin Hold)";
  }
  if (normalized.length === 1 && normalized[0] === "SBLC") {
    return "SBLC Only";
  }
  return normalized.map(getSwiftInstrumentLabel).join(", ");
}

export const CUSTOM_CIF_PROCEDURE_PREFIX = "CUSTOM:";

export const CUSTOM_FINANCIER_NOTE =
  "Custom financier procedures are available upon request.";

export const FOB_T1_NOTE =
  "FOB can also be executed as a T1 Transfer in Transit Markets.";

export const TRANSACTION_ROLES = ["Buyer", "Mandate", "Facilitator"] as const;
export type TransactionRole = (typeof TRANSACTION_ROLES)[number];

export const TRANSACTION_ROLE_OPTIONS = [
  {
    value: "Buyer" as const,
    label: "Buyer",
    subtitle: "Direct Principal / End Buyer",
  },
  {
    value: "Mandate" as const,
    label: "Mandate",
    subtitle: "Authorized Buyer Mandate",
  },
  {
    value: "Facilitator" as const,
    label: "Facilitator",
    subtitle: "Intermediary / Broker",
  },
] as const;

export const FOB_EXW_PAYMENT_OPTIONS = [
  "Standard (Compatible with Offer Terms)",
  "TT / MT103 Wire after Final Assay",
  "Cash / Instant Wire at Refinery",
  "USDT / Escrow Settlement after Assay",
] as const;

export const DOCUMENTATION_OPTIONS = [
  "Certificate of Origin",
  "Export Permit / Ministry Clearance",
  "Independent Assay Report",
  "Customs Declaration & Air Waybill",
  "C17 Transit Declaration (T1)",
  "Ownership Certificate",
  "Mining / Dealer License Reference",
  "Non-Criminal Origin & Tax Clearance",
  "Ownership & Packing List",
] as const;

export const OFFER_STATUSES = ["DRAFT", "PUBLISHED", "ARCHIVED"] as const;
export type OfferStatus = (typeof OFFER_STATUSES)[number];

export const MATCH_THRESHOLD = 75;

export const SITE_URL =
  "https://gold-dore-offer-generator.buildandprotect.workers.dev";

export const FABER_CONSULTING_URL =
  "https://faberconsulting.buildandprotect.workers.dev/";

export const TASKFORCE_WHATSAPP_URL =
  "https://whatsapp.com/channel/0029Vb6W8BeGE56qMc1mJ21k";

export const SHARE_IMAGE_URL = "/logos/gold-offer-generator-og.jpg?v=4";

export const DEFAULT_BOOKING_URL =
  process.env.NEXT_PUBLIC_BOOKING_URL ||
  "https://calendar.app.google/RqKCxg4WwThiYmhk7";

export const DEFAULT_NOTIFICATION_EMAIL = "gold@absyfaberconsulting.de";

export const DEFAULT_NOTIFICATION_FROM_EMAIL =
  "Gold Offer Generator <notifications@absyfaberconsulting.de>";

export const DEFAULT_REFINERIES = [
  { name: "Emirates Gold", country: "UAE" },
  { name: "Kaloti Precious Metals", country: "UAE" },
  { name: "Al Etihad Gold", country: "UAE" },
  { name: "Nadir Metal Rafineri", country: "Turkey / UAE" },
  { name: "Sam Precious Metals", country: "UAE" },
  { name: "Gold Coast Refinery", country: "Ghana" },
  { name: "Sahara Royal Gold Refinery", country: "Ghana" },
  { name: "African Gold Refinery (AGR)", country: "Uganda" },
  { name: "Rand Refinery", country: "South Africa" },
  { name: "Valcambi Suisse", country: "Switzerland (EU/Europe)" },
  { name: "Metalor Technologies", country: "Switzerland / Hong Kong / Singapore" },
  { name: "Argor-Heraeus", country: "Switzerland / EU" },
] as const;

export function getIncotermLabel(code: string): string {
  const item = INCOTERMS.find((i) => i.code === code);
  return item ? item.label : code;
}

export function formatCustomCifProcedure(detail: string): string {
  const cleaned = detail.trim();
  return cleaned ? `${CUSTOM_CIF_PROCEDURE_PREFIX} ${cleaned}` : "CUSTOM";
}

export function parseCustomCifProcedure(
  value: string | null | undefined
): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (trimmed === "CUSTOM") return "";
  if (trimmed.toUpperCase().startsWith(CUSTOM_CIF_PROCEDURE_PREFIX)) {
    return trimmed.slice(CUSTOM_CIF_PROCEDURE_PREFIX.length).trim();
  }
  return null;
}

export function getCifProcedureLabel(code: string): string {
  const customDetail = parseCustomCifProcedure(code);
  if (customDetail !== null) {
    return customDetail
      ? `Custom Procedure: ${customDetail}`
      : "Custom Procedure Preference";
  }
  const item = CIF_PROCEDURES.find((p) => p.code === code);
  return item ? item.label : code;
}

export function getCifProcedureShortLabel(code: string): string {
  const customDetail = parseCustomCifProcedure(code);
  if (customDetail !== null) {
    return customDetail ? `Custom: ${customDetail}` : "Custom / Financier Procedure";
  }
  const item = CIF_PROCEDURES.find((p) => p.code === code);
  return item ? item.shortLabel : code;
}

export function safeJsonParseArray(value: string | string[] | null | undefined): string[] {
  if (!value) return [];
  if (Array.isArray(value)) return value.filter((v): v is string => typeof v === "string");
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed)
      ? parsed.filter((v): v is string => typeof v === "string")
      : [];
  } catch {
    return [];
  }
}

export const CONTRACT_TOTAL_MONTHS = 12;

export interface QuantitySchedulePhase {
  quantityKg: number;
  months: number;
}

export function safeJsonParseQuantitySchedule(
  value: string | QuantitySchedulePhase[] | null | undefined
): QuantitySchedulePhase[] {
  if (!value) return [];
  const raw = Array.isArray(value)
    ? value
    : (() => {
        try {
          const parsed = JSON.parse(value);
          return Array.isArray(parsed) ? parsed : [];
        } catch {
          return [];
        }
      })();

  const result: QuantitySchedulePhase[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const qty = Number(rec.quantityKg);
    const mos = Math.round(Number(rec.months));
    if (Number.isFinite(qty) && qty > 0 && Number.isFinite(mos) && mos >= 1) {
      result.push({ quantityKg: qty, months: mos });
    }
  }
  return result;
}

export interface QuantityScheduleSummary {
  hasTrial: boolean;
  hasMonthly: boolean;
  hasVaryingPhases: boolean;
  hasAnySchedule: boolean;
  trialMonths: number;
  phaseMonths: number;
  totalMonths: number;
  remainingMonths: number;
  totalVolumeKg: number;
  lines: string[];
  compactSummary: string;
}

export function getQuantityScheduleSummary(input: {
  trialQuantityKg?: number | null;
  monthlyQuantityKg?: number | null;
  quantitySchedule?: QuantitySchedulePhase[] | null;
}): QuantityScheduleSummary {
  const trialQty =
    input.trialQuantityKg && input.trialQuantityKg > 0
      ? input.trialQuantityKg
      : null;
  const monthlyQty =
    input.monthlyQuantityKg && input.monthlyQuantityKg > 0
      ? input.monthlyQuantityKg
      : null;
  const phases = (input.quantitySchedule ?? []).filter(
    (p) => p.quantityKg > 0 && p.months >= 1
  );

  const hasTrial = trialQty !== null;
  const hasMonthly = monthlyQty !== null;
  const hasVaryingPhases = phases.length > 0;
  const hasAnySchedule = hasTrial || hasMonthly || hasVaryingPhases;

  const trialMonths = hasTrial ? 1 : 0;
  const phaseMonths = phases.reduce((sum, p) => sum + p.months, 0);

  const lines: string[] = [];
  const parts: string[] = [];
  let totalVolumeKg = 0;
  let monthCursor = 1;

  if (trialQty !== null) {
    const qtyStr = `${trialQty.toLocaleString("en-US")} kg`;
    lines.push(`Month 1 (Trial): ${qtyStr}`);
    parts.push(`Trial ${qtyStr} (Mo 1)`);
    totalVolumeKg += trialQty;
    monthCursor = 2;
  }

  if (hasVaryingPhases) {
    for (const p of phases) {
      const startM = monthCursor;
      const endM = monthCursor + p.months - 1;
      const rangeLabel =
        p.months === 1 ? `Month ${startM}` : `Months ${startM}–${endM}`;
      const qtyStr = `${p.quantityKg.toLocaleString("en-US")} kg/mo`;
      const mosLabel = p.months === 1 ? "1 mo" : `${p.months} mos`;
      lines.push(`${rangeLabel} (${mosLabel}): ${qtyStr}`);
      parts.push(`${qtyStr} × ${mosLabel}`);
      totalVolumeKg += p.quantityKg * p.months;
      monthCursor = endM + 1;
    }
    const totalMonths = trialMonths + phaseMonths;
    return {
      hasTrial,
      hasMonthly,
      hasVaryingPhases,
      hasAnySchedule,
      trialMonths,
      phaseMonths,
      totalMonths,
      remainingMonths: CONTRACT_TOTAL_MONTHS - totalMonths,
      totalVolumeKg,
      lines,
      compactSummary: `${parts.join(" · ")} (${totalMonths} mos, ${totalVolumeKg.toLocaleString("en-US")} kg total)`,
    };
  }

  if (monthlyQty !== null) {
    const remaining = CONTRACT_TOTAL_MONTHS - trialMonths;
    const startM = monthCursor;
    const endM = CONTRACT_TOTAL_MONTHS;
    const qtyStr = `${monthlyQty.toLocaleString("en-US")} kg/mo`;
    lines.push(`Months ${startM}–${endM} (${remaining} mos): ${qtyStr}`);
    parts.push(`${qtyStr} × ${remaining} mos`);
    totalVolumeKg += monthlyQty * remaining;
    return {
      hasTrial,
      hasMonthly,
      hasVaryingPhases: false,
      hasAnySchedule: true,
      trialMonths,
      phaseMonths: remaining,
      totalMonths: CONTRACT_TOTAL_MONTHS,
      remainingMonths: 0,
      totalVolumeKg,
      lines,
      compactSummary: `${parts.join(" · ")} (${CONTRACT_TOTAL_MONTHS} mos, ${totalVolumeKg.toLocaleString("en-US")} kg total)`,
    };
  }

  return {
    hasTrial,
    hasMonthly: false,
    hasVaryingPhases: false,
    hasAnySchedule,
    trialMonths,
    phaseMonths: 0,
    totalMonths: trialMonths,
    remainingMonths: CONTRACT_TOTAL_MONTHS - trialMonths,
    totalVolumeKg,
    lines,
    compactSummary: parts.join(" · "),
  };
}

export const GMAIL_HELPER_TEXT =
  "We use your Gmail address to schedule Google Meets and share Google Sheets and Google Docs.";

export const NEWSLETTER_CONTACT_NOTE = "Send me A-B-Sy newsletter";

