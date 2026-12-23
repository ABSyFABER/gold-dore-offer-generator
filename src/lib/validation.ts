import { z } from "zod";
import {
  CIF_PROCEDURES,
  CONTRACT_TOTAL_MONTHS,
  DESTINATIONS,
  INCOTERMS,
  OFFER_STATUSES,
  ORIGIN_COUNTRIES,
  SWIFT_INSTRUMENTS,
  TRANSACTION_ROLES,
  type QuantitySchedulePhase,
} from "./constants";
import { resolveCountry } from "./countries";

const INCOTERM_CODES = INCOTERMS.map((i) => i.code) as [string, ...string[]];
const CIF_CODES = CIF_PROCEDURES.map((c) => c.code) as [string, ...string[]];
const SWIFT_CODES = SWIFT_INSTRUMENTS.map((s) => s.code) as [string, ...string[]];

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

export const optionalGmailSchema = z
  .union([z.string(), z.null(), z.undefined()])
  .optional()
  .transform((val) => {
    if (val === null || val === undefined) return null;
    const cleaned = sanitizeText(val, 160).toLowerCase();
    return cleaned.length > 0 ? cleaned : null;
  })
  .refine(
    (val) =>
      val === null || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
    {
      message: "Please enter a valid Gmail address.",
    }
  );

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
    buyerEmail: z.string().email("Please enter a valid corporate email").max(160),
    buyerGmail: optionalGmailSchema,
    buyerPhone: z
      .string()
      .min(6, "Phone or WhatsApp number is required")
      .max(40)
      .regex(/^[+\d\s().-]+$/, "Please enter a valid phone number"),
  })
  .superRefine((data, ctx) => {
    const needsDestination = data.incoterm === "CIF";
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

const optionalNonNegativeNumber = z
  .union([z.number(), z.string(), z.null(), z.undefined()])
  .optional()
  .transform((val) => {
    if (val === null || val === undefined || val === "") return 0;
    const num = typeof val === "number" ? val : Number(val);
    return Number.isFinite(num) && num >= 0 ? num : NaN;
  })
  .refine((val) => typeof val === "number" && !Number.isNaN(val) && val <= 1000000, {
    message: "Quantity must be a valid non-negative number.",
  });

const optionalPositiveNullableNumber = z
  .union([z.number(), z.string(), z.null(), z.undefined()])
  .optional()
  .transform((val) => {
    if (val === null || val === undefined || val === "") return null;
    const num = typeof val === "number" ? val : Number(val);
    if (!Number.isFinite(num)) return NaN;
    if (num === 0) return null;
    return num > 0 ? num : NaN;
  })
  .refine(
    (val) =>
      val === null ||
      (typeof val === "number" && !Number.isNaN(val) && val <= 1000000),
    {
      message: "Quantity must be a valid positive number.",
    }
  );

export const quantitySchedulePhaseSchema = z.object({
  quantityKg: z
    .union([z.number(), z.string()])
    .transform((v) => (typeof v === "number" ? v : Number(v)))
    .refine((v) => Number.isFinite(v) && v > 0 && v <= 1000000, {
      message: "Each schedule phase must have a positive monthly quantity (kg).",
    }),
  months: z
    .union([z.number(), z.string()])
    .transform((v) => (typeof v === "number" ? v : Number(v)))
    .refine(
      (v) =>
        Number.isFinite(v) &&
        Number.isInteger(v) &&
        v >= 1 &&
        v <= CONTRACT_TOTAL_MONTHS,
      {
        message: "Each schedule phase must have a whole number of months (1–12).",
      }
    ),
});

export const offerFormSchema = z
  .object({
    referenceCode: z
      .string()
      .max(50)
      .optional()
      .nullable()
      .transform((v) => sanitizeText(v, 50))
      .refine((v) => v === "" || /^[A-Za-z0-9_-]{3,50}$/.test(v), {
        message:
          "Reference code must be 3–50 characters (letters, numbers, hyphens, and underscores only).",
      }),
    title: z.string().max(180).optional().nullable().default(""),
    publicationDate: z.string().max(40).optional().nullable().default(""),
    validityText: z.string().max(120).optional().nullable().default(""),
    originCountry: z
      .union([z.enum(ORIGIN_COUNTRIES), z.literal(""), z.null()])
      .optional()
      .transform((v) => v ?? ""),
    destinations: z.array(z.enum(DESTINATIONS)).optional().default([]),
    customDestination: z.string().max(120).optional().nullable(),
    incoterms: z
      .array(z.enum(INCOTERM_CODES as [string, ...string[]]))
      .optional()
      .default([]),
    fcaRefineries: z.array(z.string().max(120)).optional().default([]),
    cifProcedures: z
      .array(z.enum(CIF_CODES as [string, ...string[]]))
      .optional()
      .default([]),
    swiftInstruments: z
      .array(z.enum(SWIFT_CODES as [string, ...string[]]))
      .optional()
      .default([]),
    fobExwPaymentTerms: z.string().max(300).optional().nullable(),
    quantityMinKg: optionalNonNegativeNumber,
    quantityMaxKg: optionalNonNegativeNumber,
    trialQuantityKg: optionalPositiveNullableNumber,
    monthlyQuantityKg: optionalPositiveNullableNumber,
    quantitySchedule: z
      .array(quantitySchedulePhaseSchema)
      .max(12)
      .optional()
      .default([]),
    purityRange: z.string().max(80).optional().nullable().default(""),
    pricingBasis: z.string().max(160).optional().nullable().default(""),
    showPriceToBuyer: z.boolean().optional().default(false),

    // Fields required ONLY when status === "PUBLISHED" (optional for DRAFT / ARCHIVED):
    sellerName: z
      .string()
      .max(180)
      .optional()
      .nullable()
      .transform((v) => sanitizeText(v, 180)),
    sellerContactName: z
      .string()
      .max(120)
      .optional()
      .nullable()
      .transform((v) => sanitizeText(v, 120)),
    sellerPhone: z
      .string()
      .max(60)
      .optional()
      .nullable()
      .transform((v) => sanitizeText(v, 60)),
    sellerEmail: z.string().max(160).optional().nullable(),
    sellerAddress: z.string().max(300).optional().nullable(),
    sellerNotes: z
      .string()
      .max(1000)
      .optional()
      .nullable()
      .transform((v) => sanitizeText(v, 1000)),
    publishSellerName: z.boolean().optional().default(false),

    description: z.string().max(4000).optional().nullable().default(""),
    termsAndConditions: z
      .string()
      .max(5000)
      .optional()
      .nullable()
      .transform((v) => sanitizeText(v, 5000)),
    documentation: z.array(z.string().max(120)).optional().default([]),
    status: z.enum(OFFER_STATUSES).optional().default("DRAFT"),
  })
  .superRefine((data, ctx) => {
    if (
      data.quantityMinKg > 0 &&
      data.quantityMaxKg > 0 &&
      data.quantityMaxKg < data.quantityMinKg
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["quantityMaxKg"],
        message: "Maximum quantity must be greater than or equal to minimum quantity.",
      });
    }

    if (data.quantitySchedule.length > 0) {
      const trialMonths = data.trialQuantityKg && data.trialQuantityKg > 0 ? 1 : 0;
      const phaseMonths = data.quantitySchedule.reduce((s, p) => s + p.months, 0);
      const totalMonths = trialMonths + phaseMonths;
      if (totalMonths > CONTRACT_TOTAL_MONTHS) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["quantitySchedule"],
          message: `Total delivery schedule months (${totalMonths}) cannot exceed ${CONTRACT_TOTAL_MONTHS} months${trialMonths ? " (including Month 1 Trial)" : ""}.`,
        });
      }
    }

    if (data.status === "PUBLISHED") {
      for (const issue of getPublishValidationIssues(data)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [issue.path],
          message: issue.message,
        });
      }
    }
  });

export function getPublishValidationIssues(offer: {
  sellerName?: string | null;
  sellerContactName?: string | null;
  sellerPhone?: string | null;
  sellerNotes?: string | null;
  termsAndConditions?: string | null;
  trialQuantityKg?: number | null;
  quantitySchedule?: QuantitySchedulePhase[] | null;
}): Array<{ path: string; message: string }> {
  const issues: Array<{ path: string; message: string }> = [];
  if (sanitizeText(offer.sellerName, 180).length < 2) {
    issues.push({
      path: "sellerName",
      message: "Seller Entity / Company Name is required to publish.",
    });
  }
  if (sanitizeText(offer.sellerContactName, 120).length < 2) {
    issues.push({
      path: "sellerContactName",
      message: "Seller Contact Person is required to publish.",
    });
  }
  if (sanitizeText(offer.sellerPhone, 60).length < 4) {
    issues.push({
      path: "sellerPhone",
      message: "Seller Phone / WhatsApp is required to publish.",
    });
  }
  if (sanitizeText(offer.sellerNotes, 1000).length < 3) {
    issues.push({
      path: "sellerNotes",
      message: "Taskforce Link is required to publish.",
    });
  }
  if (sanitizeText(offer.termsAndConditions, 5000).length < 5) {
    issues.push({
      path: "termsAndConditions",
      message: "Commercial Terms & Transaction Procedures is required to publish.",
    });
  }
  const phases = offer.quantitySchedule ?? [];
  if (phases.length > 0) {
    const trialMonths = offer.trialQuantityKg && offer.trialQuantityKg > 0 ? 1 : 0;
    const phaseMonths = phases.reduce((s, p) => s + p.months, 0);
    const totalMonths = trialMonths + phaseMonths;
    if (totalMonths !== CONTRACT_TOTAL_MONTHS) {
      issues.push({
        path: "quantitySchedule",
        message: `12-Month Delivery Schedule must total exactly ${CONTRACT_TOTAL_MONTHS} months${trialMonths ? " (Month 1 Trial + 11 months across phases)" : ""} — currently ${totalMonths} months.`,
      });
    }
  }
  return issues;
}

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

export const sellerFormSchema = z.object({
  sellerName: z
    .string()
    .transform((v) => sanitizeText(v, 180))
    .refine((v) => v.length >= 2, {
      message: "Seller Entity / Company Name is required.",
    }),
  sellerContactName: z
    .string()
    .transform((v) => sanitizeText(v, 120))
    .refine((v) => v.length >= 2, {
      message: "Seller Contact Person is required.",
    }),
  sellerPhone: z
    .string()
    .transform((v) => sanitizeText(v, 60))
    .refine((v) => v.length >= 4, {
      message: "Seller Phone / WhatsApp is required.",
    }),
  sellerEmail: z.string().max(160).optional().nullable(),
  sellerAddress: z.string().max(300).optional().nullable(),
  publishSellerName: z.boolean().optional().default(false),
});

export type SellerFormInput = z.infer<typeof sellerFormSchema>;

const optionalPositiveKg = z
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
      message: "Quantity must be a positive number up to 100,000 kg.",
    }
  );

export const offerAlertPreferenceSchema = z
  .object({
    label: z
      .string()
      .max(120)
      .optional()
      .nullable()
      .transform((v) => sanitizeText(v ?? "", 120)),
    incoterms: z
      .array(z.enum(INCOTERM_CODES as [string, ...string[]]))
      .optional()
      .default([]),
    originCountries: z.array(z.enum(ORIGIN_COUNTRIES)).optional().default([]),
    destinations: z.array(z.enum(DESTINATIONS)).optional().default([]),
    cifProcedures: z
      .array(z.enum(CIF_CODES as [string, ...string[]]))
      .optional()
      .default([]),
    fcaRefineries: z
      .array(z.string().max(150))
      .optional()
      .default([])
      .transform((arr) => sanitizeStringArray(arr, 150)),
    minQuantityKg: optionalPositiveKg,
    maxQuantityKg: optionalPositiveKg,
    isActive: z.boolean().optional().default(true),
  })
  .superRefine((data, ctx) => {
    if (
      data.minQuantityKg !== null &&
      data.maxQuantityKg !== null &&
      data.minQuantityKg > data.maxQuantityKg
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["maxQuantityKg"],
        message: "Maximum quantity must be greater than or equal to minimum quantity.",
      });
    }
  });

export type OfferAlertPreferenceInput = z.infer<typeof offerAlertPreferenceSchema>;

const userCountryLocationSchema = z
  .string()
  .transform((v) => sanitizeText(v, 160))
  .superRefine((v, ctx) => {
    if (!resolveCountry(v)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Please select the country you are located in.",
      });
    }
  })
  .transform((v) => resolveCountry(v)?.name ?? v);

const userCitySchema = z
  .string()
  .transform((v) => sanitizeText(v, 120))
  .refine((v) => v.length >= 2, {
    message: "Please select or enter the city you are located in.",
  });

export const userRegistrationSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid corporate email address.")
    .max(160),
  gmailAddress: optionalGmailSchema,
  transactionRole: z.enum(TRANSACTION_ROLES).optional().default("Buyer"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters long.")
    .max(128, "Password must be 128 characters or fewer."),
  name: z
    .string()
    .transform((v) => sanitizeText(v, 120))
    .refine((v) => v.length >= 2, {
      message: "Please enter your full name.",
    }),
  company: z
    .string()
    .max(160)
    .optional()
    .nullable()
    .transform((v) => sanitizeOptionalText(v, 160)),
  location: userCountryLocationSchema,
  city: userCitySchema,
  whatsappNumber: z
    .string()
    .transform((v) => sanitizeText(v, 40))
    .refine((v) => v.length >= 6 && /^[+\d\s().-]+$/.test(v), {
      message: "Please enter a valid WhatsApp number (including country code).",
    }),
  leadId: z.string().max(80).optional().nullable(),
  notifyOnUnmatchedRequirements: z.boolean().optional().default(true),
  newsletterOptIn: z.boolean().optional().default(false),
  initialAlert: offerAlertPreferenceSchema.optional().nullable(),
});

export type UserRegistrationInput = z.infer<typeof userRegistrationSchema>;

export const userLoginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address.")
    .max(160),
  password: z.string().min(1, "Password is required.").max(128),
});

export type UserLoginInput = z.infer<typeof userLoginSchema>;

export const userProfileUpdateSchema = z.object({
  name: z
    .string()
    .transform((v) => sanitizeText(v, 120))
    .refine((v) => v.length >= 2, {
      message: "Please enter your full name.",
    }),
  gmailAddress: optionalGmailSchema,
  transactionRole: z.enum(TRANSACTION_ROLES).optional(),
  company: z
    .string()
    .max(160)
    .optional()
    .nullable()
    .transform((v) => sanitizeOptionalText(v, 160)),
  location: userCountryLocationSchema,
  city: userCitySchema,
  whatsappNumber: z
    .string()
    .transform((v) => sanitizeText(v, 40))
    .refine((v) => v.length >= 6 && /^[+\d\s().-]+$/.test(v), {
      message: "Please enter a valid WhatsApp number.",
    }),
  notifyOnUnmatchedRequirements: z.boolean().optional(),
  newsletterOptIn: z.boolean().optional(),
});

export type UserProfileUpdateInput = z.infer<typeof userProfileUpdateSchema>;

