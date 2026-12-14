import { z } from "zod";
import {
  CIF_PROCEDURES,
  DESTINATIONS,
  INCOTERMS,
  OFFER_STATUSES,
  ORIGIN_COUNTRIES,
  TRANSACTION_ROLES,
} from "./constants";

const INCOTERM_CODES = INCOTERMS.map((i) => i.code) as [string, ...string[]];
const CIF_CODES = CIF_PROCEDURES.map((c) => c.code) as [string, ...string[]];

/**
 * Sanitizes free-text input by stripping HTML tags, control characters,
 * and excessive whitespace while preserving readable punctuation.
 */
export function sanitizeText(input: string | null | undefined, maxLength = 2000): string {
  if (!input) return "";
  return input
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/\r\n/g, "\n")
    .trim()
    .slice(0, maxLength);
}

export function sanitizeOptionalText(
  input: string | null | undefined,
  maxLength = 500
): string | null {
  const cleaned = sanitizeText(input, maxLength);
  return cleaned.length > 0 ? cleaned : null;
}

export function sanitizeStringArray(values: string[] | undefined, maxLength = 150): string[] {
  if (!Array.isArray(values)) return [];
  const deduped = new Set<string>();
  for (const val of values) {
    const cleaned = sanitizeText(val, maxLength);
    if (cleaned) deduped.add(cleaned);
  }
  return Array.from(deduped);
}

export const buyerSubmissionSchema = z
  .object({
    destination: z
      .union([z.enum(DESTINATIONS), z.literal(""), z.null()])
      .optional()
      .transform((v) => (v === "" || v === undefined ? null : v)),
    customDestination: z.string().max(120).optional().nullable(),
    originCountry: z.enum(ORIGIN_COUNTRIES),
    incoterm: z.enum(INCOTERM_CODES as [string, ...string[]]),
    fcaRefinery: z.string().max(150).optional().nullable(),
    cifProcedure: z.enum(CIF_CODES as [string, ...string[]]).optional().nullable(),
    customCifProcedure: z.string().max(300).optional().nullable(),
    fobExwPaymentPref: z.string().max(300).optional().nullable(),

    quantityKg: z
      .union([z.number(), z.string(), z.null(), z.undefined()])
      .optional()
      .transform((val) => {
        if (val === null || val === undefined || val === "") return null;
        const num = typeof val === "number" ? val : Number(val);
        return Number.isFinite(num) && num > 0 ? num : NaN;
      })
      .refine((val) => val === null || (typeof val === "number" && !Number.isNaN(val) && val <= 100000), {
        message: "Quantity must be a positive number up to 100,000 kg.",
      }),
    priceBasisNote: z.string().max(200).optional().nullable(),
    purityExpectation: z.string().max(100).optional().nullable(),
    timeline: z.string().max(150).optional().nullable(),
    remarks: z.string().max(1500).optional().nullable(),

    transactionRole: z.enum(TRANSACTION_ROLES).default("Buyer"),
    buyerName: z.string().min(2, "Full name is required").max(120),
    buyerCompany: z.string().min(2, "Company name is required").max(160),
    buyerEmail: z.string().email("Please enter a valid business email").max(160),
    buyerPhone: z
      .string()
      .min(6, "Phone or WhatsApp number is required")
      .max(40)
      .regex(/^[+\d\s().-]+$/, "Please enter a valid phone number"),
  })
  .superRefine((data, ctx) => {
    const needsDestination = data.incoterm === "CIF" || data.incoterm === "FOB";
    if (needsDestination && !data.destination) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["destination"],
        message: "Please select your destination market.",
      });
    }
    if (
      needsDestination &&
      data.destination === "Other" &&
      !sanitizeText(data.customDestination, 120)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["customDestination"],
        message: "Please specify your destination market.",
      });
    }
    if (data.incoterm === "FCA" && !sanitizeText(data.fcaRefinery, 150)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["fcaRefinery"],
        message: "Please select or specify your refinery of choice for FCA.",
      });
    }
    if (data.incoterm === "CIF" && !data.cifProcedure) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["cifProcedure"],
        message: "Please select a CIF financial procedure.",
      });
    }
    if (
      data.incoterm === "CIF" &&
      data.cifProcedure === "CUSTOM" &&
      sanitizeText(data.customCifProcedure, 300).length < 3
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["customCifProcedure"],
        message: "Please enter your custom procedure preference.",
      });
    }
  });

export type BuyerSubmissionInput = z.infer<typeof buyerSubmissionSchema>;

export const offerFormSchema = z
  .object({
    referenceCode: z
      .string()
      .min(3, "Reference code is required")
      .max(50)
      .regex(/^[A-Za-z0-9_-]+$/, "Reference code may only contain letters, numbers, hyphens, and underscores"),
    title: z.string().min(3, "Internal title is required").max(180),
    publicationDate: z.string().min(4, "Publication date is required"),
    validityText: z.string().min(2, "Validity period is required").max(120),
    originCountry: z.enum(ORIGIN_COUNTRIES),
    destinations: z.array(z.enum(DESTINATIONS)).min(1, "Select at least one destination"),
    customDestination: z.string().max(120).optional().nullable(),
    incoterms: z.array(z.enum(INCOTERM_CODES as [string, ...string[]])).min(1, "Select at least one incoterm"),
    fcaRefineries: z.array(z.string().max(120)).optional().default([]),
    cifProcedures: z.array(z.enum(CIF_CODES as [string, ...string[]])).optional().default([]),
    fobExwPaymentTerms: z.string().max(300).optional().nullable(),
    quantityMinKg: z.coerce.number().positive("Minimum quantity must be positive"),
    quantityMaxKg: z.coerce.number().positive("Maximum quantity must be positive"),
    purityRange: z.string().min(2, "Fineness / purity range is required").max(80),
    pricingBasis: z.string().min(2, "Pricing basis is required").max(160),
    showPriceToBuyer: z.boolean().default(false),

    sellerName: z.string().min(2, "Seller identity / entity name is required (kept confidential)").max(180),
    sellerContactName: z.string().max(120).optional().nullable(),
    sellerPhone: z.string().max(60).optional().nullable(),
    sellerEmail: z.string().max(160).optional().nullable(),
    sellerAddress: z.string().max(300).optional().nullable(),
    sellerNotes: z.string().max(1000).optional().nullable(),
    publishSellerName: z.boolean().default(false),

    description: z.string().min(10, "Offer description is required").max(4000),
    termsAndConditions: z.string().min(10, "Terms and procedures text is required").max(5000),
    documentation: z.array(z.string().max(120)).optional().default([]),
    status: z.enum(OFFER_STATUSES).default("DRAFT"),
  })
  .superRefine((data, ctx) => {
    if (data.quantityMaxKg < data.quantityMinKg) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["quantityMaxKg"],
        message: "Maximum quantity must be greater than or equal to minimum quantity.",
      });
    }
    if (data.incoterms.includes("FCA") && data.fcaRefineries.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["fcaRefineries"],
        message: "Specify at least one accepted refinery when FCA is enabled.",
      });
    }
    if (data.incoterms.includes("CIF") && data.cifProcedures.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["cifProcedures"],
        message: "Select at least one CIF procedure when CIF is enabled.",
      });
    }
  });

export type OfferFormInput = z.infer<typeof offerFormSchema>;

export const quoteRequestSchema = z.object({
  leadId: z.string().min(4, "Missing lead reference").max(80),
  offerId: z.string().max(80).optional().nullable(),
  requestType: z.enum(["QUOTE", "TAILORED_OFFER"]),
  preferredTerms: z
    .string()
    .transform((v) => sanitizeText(v, 2000))
    .refine((v) => v.length >= 5, {
      message: "Please enter at least a brief description of your preferences (5+ characters).",
    }),
  targetQuantityKg: z
    .union([z.number(), z.string(), z.null(), z.undefined()])
    .optional()
    .transform((val) => {
      if (val === null || val === undefined || val === "") return null;
      const num = typeof val === "number" ? val : Number(val);
      return Number.isFinite(num) && num > 0 ? num : NaN;
    })
    .refine(
      (val) =>
        val === null ||
        (typeof val === "number" && !Number.isNaN(val) && val <= 100000),
      {
        message: "Target quantity must be a positive number up to 100,000 kg.",
      }
    ),
  targetPricing: z.string().max(200).optional().nullable(),
  deliveryTimeline: z.string().max(150).optional().nullable(),
});

export type QuoteRequestInput = z.infer<typeof quoteRequestSchema>;
