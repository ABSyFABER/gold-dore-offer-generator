import {
  DEFAULT_BOOKING_URL,
  DEFAULT_NOTIFICATION_EMAIL,
  DEFAULT_NOTIFICATION_FROM_EMAIL,
  MATCH_THRESHOLD,
  getCifProcedureLabel,
} from "./constants";

export const RESEND_API_URL = "https://api.resend.com/emails";
const EMAIL_SEND_TIMEOUT_MS = 8000;

export interface UnmatchedLeadNotificationInput {
  leadId: string;
  createdAt?: string;
  transactionRole: string;
  buyerName: string;
  buyerCompany: string;
  buyerEmail: string;
  buyerGmail?: string | null;
  buyerPhone: string;
  incoterm: string;
  originCountry: string;
  destination: string | null;
  customDestination: string | null;
  fcaRefinery: string | null;
  cifProcedure: string | null;
  fobExwPaymentPref: string | null;
  quantityKg: number | null;
  priceBasisNote: string | null;
  purityExpectation: string | null;
  timeline: string | null;
  remarks: string | null;
  bestScore: number;
  closestOfferRef?: string | null;
  bookingUrl?: string;
  adminUrl?: string | null;
}

export interface TailoredOfferNotificationInput {
  quoteRequestId: string;
  referenceCode: string;
  leadId: string;
  createdAt?: string;
  transactionRole: string;
  buyerName: string;
  buyerCompany: string;
  buyerEmail: string;
  buyerGmail?: string | null;
  buyerPhone: string;
  incoterm: string;
  originCountry: string;
  destination: string | null;
  customDestination: string | null;
  bestMatchScore: number;
  targetQuantityKg: number | null;
  targetPricing: string | null;
  deliveryTimeline: string | null;
  preferredTerms: string;
  adminUrl?: string | null;
}

export interface RenderedEmailMessage {
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
}

export interface EmailSendConfig {
  apiKey?: string | null;
  to?: string | null;
  from?: string | null;
  fetchImpl?: typeof fetch;
}

export type EmailSendResult =
  | { status: "sent"; id: string | null; to: string }
  | { status: "skipped"; reason: string }
  | { status: "failed"; error: string; httpStatus?: number };

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatDestinationDisplay(
  incoterm: string,
  destination: string | null,
  customDestination: string | null
): string {
  const upperTerm = incoterm.trim().toUpperCase();
  if (upperTerm === "FOB") return "N/A (FOB / T1 Transit)";
  if (upperTerm === "FCA" || upperTerm === "EXW") {
    return "N/A (Origin / Local Settlement)";
  }
  if (!destination || destination === "N/A") return "Not specified";
  if (destination === "Other" && customDestination) {
    return `Other (${customDestination})`;
  }
  return destination;
}

function formatProcedureDisplay(input: {
  incoterm: string;
  fcaRefinery: string | null;
  cifProcedure: string | null;
  fobExwPaymentPref: string | null;
}): { label: string; value: string } {
  const upperTerm = input.incoterm.trim().toUpperCase();
  if (upperTerm === "FCA") {
    return {
      label: "FCA Refinery",
      value: input.fcaRefinery || "Not specified",
    };
  }
  if (upperTerm === "CIF") {
    return {
      label: "CIF Procedure",
      value: input.cifProcedure
        ? getCifProcedureLabel(input.cifProcedure)
        : "Not specified",
    };
  }
  return {
    label: `${upperTerm} Payment Preference`,
    value: input.fobExwPaymentPref || "Standard",
  };
}

function renderHtmlRows(rows: Array<[string, string]>): string {
  return rows
    .map(
      ([label, value]) => `
        <tr>
          <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;color:#4b5563;font-size:13px;font-weight:600;width:38%;vertical-align:top;">
            ${escapeHtml(label)}
          </td>
          <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;color:#111827;font-size:13px;vertical-align:top;white-space:pre-wrap;">
            ${escapeHtml(value)}
          </td>
        </tr>`
    )
    .join("");
}

function renderTextRows(rows: Array<[string, string]>): string {
  return rows.map(([label, value]) => `${label}: ${value}`).join("\n");
}

function buildBrandedEmailHtml(params: {
  eyebrow: string;
  heading: string;
  intro: string;
  sections: Array<{ title: string; rows: Array<[string, string]> }>;
  ctaUrl?: string | null;
  ctaLabel?: string;
  footerNote: string;
}): string {
  const sectionHtml = params.sections
    .map(
      (section) => `
        <h2 style="margin:22px 0 8px;font-size:13px;letter-spacing:0.08em;text-transform:uppercase;color:#9a7b32;font-family:Arial,Helvetica,sans-serif;">
          ${escapeHtml(section.title)}
        </h2>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;border:1px solid #e5e7eb;border-radius:6px;overflow:hidden;">
          ${renderHtmlRows(section.rows)}
        </table>`
    )
    .join("");

  const ctaHtml =
    params.ctaUrl && params.ctaLabel
      ? `<div style="margin:24px 0 8px;">
          <a href="${escapeHtml(params.ctaUrl)}" style="display:inline-block;background-color:#0A192F;color:#E6C888;text-decoration:none;font-weight:700;font-size:13px;padding:12px 20px;border-radius:6px;border:1px solid #C5A059;">
            ${escapeHtml(params.ctaLabel)}
          </a>
        </div>`
      : "";

  return `<!DOCTYPE html>
<html lang="en">
  <body style="margin:0;padding:24px 12px;background-color:#f3f4f6;font-family:Arial,Helvetica,sans-serif;color:#111827;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;margin:0 auto;background-color:#ffffff;border-radius:10px;overflow:hidden;border:1px solid #d1d5db;">
      <tr>
        <td style="background-color:#0A192F;padding:22px 26px;border-bottom:3px solid #C5A059;">
          <p style="margin:0;font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#E6C888;font-weight:700;">
            ${escapeHtml(params.eyebrow)}
          </p>
          <h1 style="margin:8px 0 0;font-size:21px;line-height:1.3;color:#F5EDD8;font-family:Georgia,'Times New Roman',serif;">
            ${escapeHtml(params.heading)}
          </h1>
        </td>
      </tr>
      <tr>
        <td style="padding:24px 26px;">
          <p style="margin:0 0 12px;font-size:14px;line-height:1.55;color:#374151;">
            ${escapeHtml(params.intro)}
          </p>
          ${sectionHtml}
          ${ctaHtml}
          <p style="margin:24px 0 0;padding-top:14px;border-top:1px solid #e5e7eb;font-size:12px;line-height:1.5;color:#6b7280;">
            ${escapeHtml(params.footerNote)}
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export function buildUnmatchedLeadEmail(
  input: UnmatchedLeadNotificationInput
): RenderedEmailMessage {
  const destinationDisplay = formatDestinationDisplay(
    input.incoterm,
    input.destination,
    input.customDestination
  );
  const procedure = formatProcedureDisplay(input);
  const timestamp = input.createdAt || new Date().toISOString();
  const bookingUrl = input.bookingUrl || DEFAULT_BOOKING_URL;

  const subject = `[Unmatched Lead] ${input.buyerCompany} — ${input.originCountry} (${input.incoterm}) | ${input.bestScore}% Fit`;

  const contactRows: Array<[string, string]> = [
    ["Lead ID", input.leadId],
    ["Submitted (UTC)", timestamp],
    ["Role", input.transactionRole],
    ["Full Name", input.buyerName],
    ["Company / Entity", input.buyerCompany],
    ["Corporate Email", input.buyerEmail],
    ...(input.buyerGmail ? [["Gmail Address", input.buyerGmail] as [string, string]] : []),
    ["Phone / WhatsApp", input.buyerPhone],
  ];

  const requirementRows: Array<[string, string]> = [
    ["Incoterm", input.incoterm],
    ["Origin Market", input.originCountry],
    ["Destination Market", destinationDisplay],
    [procedure.label, procedure.value],
    [
      "Target Quantity",
      input.quantityKg !== null ? `${input.quantityKg.toLocaleString("en-US")} kg` : "Not specified",
    ],
    ["Pricing Basis Note", input.priceBasisNote || "Not specified"],
    ["Purity Expectation", input.purityExpectation || "Not specified"],
    ["Delivery Timeline", input.timeline || "Not specified"],
    ["Remarks", input.remarks || "None"],
  ];

  const evaluationRows: Array<[string, string]> = [
    [
      "Best Current Fit",
      `${input.bestScore}% (Qualification threshold: ${MATCH_THRESHOLD}%)`,
    ],
    [
      "Closest Published Offer",
      input.closestOfferRef || "None published or 0% overlap",
    ],
    ["Booking Link Shown", bookingUrl],
  ];

  const intro =
    "A buyer submitted Gold Doré purchase requirements on the Gold Offer Generator with no qualifying match (< 75%). They have been prompted to book a consultation call with your desk.";

  const footerNote =
    "Reply directly to this email to reach the buyer, or review the full unmatched lead record in the Admin Dashboard.";

  const html = buildBrandedEmailHtml({
    eyebrow: "A-B-Sy FABER Consulting · Unmatched Lead Alert",
    heading: "Unmatched Buyer Requirement — Call Prompted",
    intro,
    sections: [
      { title: "Buyer Contact Details", rows: contactRows },
      { title: "Submitted Trade Requirements", rows: requirementRows },
      { title: "Matching Summary", rows: evaluationRows },
    ],
    ctaUrl: input.adminUrl || null,
    ctaLabel: input.adminUrl ? "Open Admin Dashboard" : undefined,
    footerNote,
  });

  const text = [
    "UNMATCHED BUYER REQUIREMENT — CALL PROMPTED",
    "============================================",
    "",
    intro,
    "",
    "BUYER CONTACT DETAILS",
    renderTextRows(contactRows),
    "",
    "SUBMITTED TRADE REQUIREMENTS",
    renderTextRows(requirementRows),
    "",
    "MATCHING SUMMARY",
    renderTextRows(evaluationRows),
    ...(input.adminUrl ? ["", `Admin Dashboard: ${input.adminUrl}`] : []),
    "",
    footerNote,
  ].join("\n");

  return {
    subject,
    html,
    text,
    replyTo: input.buyerEmail,
  };
}

export function buildTailoredOfferEmail(
  input: TailoredOfferNotificationInput
): RenderedEmailMessage {
  const destinationDisplay = formatDestinationDisplay(
    input.incoterm,
    input.destination,
    input.customDestination
  );
  const timestamp = input.createdAt || new Date().toISOString();

  const subject = `[Tailored Offer Request ${input.referenceCode}] ${input.buyerCompany} — ${input.originCountry} (${input.incoterm})`;

  const contactRows: Array<[string, string]> = [
    ["Request Reference", input.referenceCode],
    ["Lead ID", input.leadId],
    ["Submitted (UTC)", timestamp],
    ["Role", input.transactionRole],
    ["Full Name", input.buyerName],
    ["Company / Entity", input.buyerCompany],
    ["Corporate Email", input.buyerEmail],
    ...(input.buyerGmail ? [["Gmail Address", input.buyerGmail] as [string, string]] : []),
    ["Phone / WhatsApp", input.buyerPhone],
  ];

  const tailoredRows: Array<[string, string]> = [
    ["Original Incoterm", input.incoterm],
    ["Original Origin Market", input.originCountry],
    ["Original Destination", destinationDisplay],
    ["Original Best Fit Score", `${input.bestMatchScore}%`],
    [
      "Target Quantity",
      input.targetQuantityKg !== null
        ? `${input.targetQuantityKg.toLocaleString("en-US")} kg`
        : "Not specified",
    ],
    ["Target Price / Discount", input.targetPricing || "Not specified"],
    ["Target Delivery Timeline", input.deliveryTimeline || "Not specified"],
    ["Tailored Preferences & Terms", input.preferredTerms],
  ];

  const intro =
    "An unmatched buyer submitted additional bespoke sourcing preferences via the Request a Tailored Offer form.";
  const footerNote =
    "Reply directly to this email to contact the buyer, or view the request inside the Admin Dashboard.";

  const html = buildBrandedEmailHtml({
    eyebrow: "A-B-Sy FABER Consulting · Tailored Offer Request",
    heading: `Tailored Offer Requested (${input.referenceCode})`,
    intro,
    sections: [
      { title: "Buyer Contact Details", rows: contactRows },
      { title: "Tailored Sourcing Specifications", rows: tailoredRows },
    ],
    ctaUrl: input.adminUrl || null,
    ctaLabel: input.adminUrl ? "Open Admin Dashboard" : undefined,
    footerNote,
  });

  const text = [
    `TAILORED OFFER REQUEST (${input.referenceCode})`,
    "================================================",
    "",
    intro,
    "",
    "BUYER CONTACT DETAILS",
    renderTextRows(contactRows),
    "",
    "TAILORED SOURCING SPECIFICATIONS",
    renderTextRows(tailoredRows),
    ...(input.adminUrl ? ["", `Admin Dashboard: ${input.adminUrl}`] : []),
    "",
    footerNote,
  ].join("\n");

  return {
    subject,
    html,
    text,
    replyTo: input.buyerEmail,
  };
}

export async function sendResendEmail(
  message: RenderedEmailMessage,
  config: EmailSendConfig
): Promise<EmailSendResult> {
  const apiKey = config.apiKey?.trim();
  if (!apiKey) {
    return {
      status: "skipped",
      reason: "RESEND_API_KEY is not configured.",
    };
  }

  const to = config.to?.trim() || DEFAULT_NOTIFICATION_EMAIL;
  const from = config.from?.trim() || DEFAULT_NOTIFICATION_FROM_EMAIL;
  const fetchFn = config.fetchImpl ?? fetch;

  const body: Record<string, unknown> = {
    from,
    to: [to],
    subject: message.subject,
    html: message.html,
    text: message.text,
  };
  if (message.replyTo) {
    body.reply_to = message.replyTo;
  }

  try {
    const response = await fetchFn(RESEND_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal:
        typeof AbortSignal !== "undefined" && "timeout" in AbortSignal
          ? AbortSignal.timeout(EMAIL_SEND_TIMEOUT_MS)
          : undefined,
    });

    if (!response.ok) {
      let detail = response.statusText || "Resend API error";
      try {
        const textBody = await response.text();
        if (textBody) detail = textBody.slice(0, 500);
      } catch {
        // Ignore secondary body parsing errors
      }
      return {
        status: "failed",
        error: detail,
        httpStatus: response.status,
      };
    }

    let messageId: string | null = null;
    try {
      const json = (await response.json()) as { id?: unknown };
      if (typeof json?.id === "string") {
        messageId = json.id;
      }
    } catch {
      // Response succeeded even if JSON body is empty
    }

    return { status: "sent", id: messageId, to };
  } catch (err) {
    return {
      status: "failed",
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export async function sendUnmatchedLeadNotification(
  input: UnmatchedLeadNotificationInput,
  config: EmailSendConfig
): Promise<EmailSendResult> {
  const message = buildUnmatchedLeadEmail(input);
  return sendResendEmail(message, config);
}

export async function sendTailoredOfferNotification(
  input: TailoredOfferNotificationInput,
  config: EmailSendConfig
): Promise<EmailSendResult> {
  const message = buildTailoredOfferEmail(input);
  return sendResendEmail(message, config);
}

export interface AccountVerificationEmailInput {
  recipientName: string;
  recipientEmail: string;
  verificationUrl: string;
}

export function buildAccountVerificationEmail(
  input: AccountVerificationEmailInput
): RenderedEmailMessage {
  const subject = "Confirm your Gold Offer Generator account";
  const intro = `Hello ${input.recipientName}, thank you for creating an account with the Gold Doré Offer Generator (A-B-Sy FABER Consulting). Please confirm your email address to activate automatic notifications whenever new published offers match your unmatched requirements or saved alert preferences.`;
  const footerNote =
    "This confirmation link expires in 24 hours. If you did not create this account, you can safely ignore this email.";

  const rows: Array<[string, string]> = [
    ["Account Email", input.recipientEmail],
    ["Confirmation Link", input.verificationUrl],
  ];

  const html = buildBrandedEmailHtml({
    eyebrow: "A-B-Sy FABER Consulting · Account Confirmation",
    heading: "Confirm Your Email Address",
    intro,
    sections: [{ title: "Account Verification Details", rows }],
    ctaUrl: input.verificationUrl,
    ctaLabel: "Confirm Email Address",
    footerNote,
  });

  const text = [
    "CONFIRM YOUR EMAIL ADDRESS — GOLD DORÉ OFFER GENERATOR",
    "======================================================",
    "",
    intro,
    "",
    `Confirm your email: ${input.verificationUrl}`,
    "",
    footerNote,
  ].join("\n");

  return {
    subject,
    html,
    text,
    replyTo: DEFAULT_NOTIFICATION_EMAIL,
  };
}

export async function sendAccountVerificationEmail(
  input: AccountVerificationEmailInput,
  config: EmailSendConfig
): Promise<EmailSendResult> {
  const message = buildAccountVerificationEmail(input);
  return sendResendEmail(message, {
    ...config,
    to: input.recipientEmail,
  });
}

export interface MatchingOfferAlertEmailInput {
  recipientName: string;
  recipientEmail: string;
  offerReferenceCode: string;
  offerOriginCountry: string;
  offerDestinations: string[];
  offerCustomDestination?: string | null;
  offerIncoterms: string[];
  offerQuantityMinKg: number;
  offerQuantityMaxKg: number;
  offerPurityRange: string;
  offerPricingBasis?: string | null;
  offerShowPriceToBuyer: boolean;
  offerValidityText: string;
  matchSummaryLines: string[];
  offerPdfUrl: string;
  accountUrl?: string | null;
  bookingUrl?: string;
}

export function buildMatchingOfferAlertEmail(
  input: MatchingOfferAlertEmailInput
): RenderedEmailMessage {
  const bookingUrl = input.bookingUrl || DEFAULT_BOOKING_URL;
  const destinationsText =
    input.offerDestinations.length > 0
      ? input.offerDestinations
          .map((d) =>
            d === "Other" && input.offerCustomDestination
              ? `Other (${input.offerCustomDestination})`
              : d
          )
          .join(", ")
      : "N/A (Origin / Local Settlement)";

  const quantityText =
    input.offerQuantityMinKg > 0 && input.offerQuantityMaxKg > 0
      ? `${input.offerQuantityMinKg.toLocaleString("en-US")} kg – ${input.offerQuantityMaxKg.toLocaleString("en-US")} kg`
      : input.offerQuantityMinKg > 0
        ? `Min ${input.offerQuantityMinKg.toLocaleString("en-US")} kg`
        : input.offerQuantityMaxKg > 0
          ? `Up to ${input.offerQuantityMaxKg.toLocaleString("en-US")} kg`
          : "On request";

  const pricingText =
    input.offerShowPriceToBuyer && input.offerPricingBasis
      ? input.offerPricingBasis
      : "Confidential — disclosed upon consultation";

  const subject = `[New Gold Doré Offer] ${input.offerOriginCountry} (${input.offerIncoterms.join("/")}) — ${input.offerReferenceCode}`;

  const intro = `Hello ${input.recipientName}, a newly published Gold Doré consignment on the Gold Offer Generator matches your criteria. You can download the confidential offer PDF immediately or book a private consultation call with our desk.`;

  const matchRows: Array<[string, string]> = input.matchSummaryLines.map(
    (line, idx) => [`Match #${idx + 1}`, line]
  );

  const offerRows: Array<[string, string]> = [
    ["Reference Code", input.offerReferenceCode],
    ["Origin Country", input.offerOriginCountry || "Disclosed upon consultation"],
    ["Approved Destinations", destinationsText],
    [
      "Supported Incoterms",
      input.offerIncoterms.length > 0
        ? input.offerIncoterms.join(" / ")
        : "Confirmed upon consultation",
    ],
    ["Quantity Range", quantityText],
    ["Fineness / Purity", input.offerPurityRange || "Upon assay"],
    ["Pricing Basis", pricingText],
    ["Offer Validity", input.offerValidityText],
    ["Book Consultation Call", bookingUrl],
    ...(input.accountUrl
      ? ([["Manage Your Offer Alerts", input.accountUrl]] as Array<[string, string]>)
      : []),
  ];

  const footerNote =
    "Seller identity remains strictly protected until scheduled consultation. Reply to this email or book a call to proceed.";

  const html = buildBrandedEmailHtml({
    eyebrow: "A-B-Sy FABER Consulting · New Matching Offer",
    heading: `${input.offerOriginCountry} Gold Doré — ${input.offerReferenceCode}`,
    intro,
    sections: [
      ...(matchRows.length > 0
        ? [{ title: "Why This Offer Matched", rows: matchRows }]
        : []),
      { title: "Offer Overview", rows: offerRows },
    ],
    ctaUrl: input.offerPdfUrl,
    ctaLabel: `Download Offer PDF (${input.offerReferenceCode})`,
    footerNote,
  });

  const text = [
    `NEW MATCHING GOLD DORÉ OFFER — ${input.offerReferenceCode}`,
    "=========================================================",
    "",
    intro,
    "",
    ...(matchRows.length > 0
      ? ["WHY THIS OFFER MATCHED", renderTextRows(matchRows), ""]
      : []),
    "OFFER OVERVIEW",
    renderTextRows(offerRows),
    "",
    `Download Offer PDF: ${input.offerPdfUrl}`,
    `Book Consultation Call: ${bookingUrl}`,
    ...(input.accountUrl ? [`Manage Alerts: ${input.accountUrl}`] : []),
    "",
    footerNote,
  ].join("\n");

  return {
    subject,
    html,
    text,
    replyTo: DEFAULT_NOTIFICATION_EMAIL,
  };
}

export async function sendMatchingOfferAlertEmail(
  input: MatchingOfferAlertEmailInput,
  config: EmailSendConfig
): Promise<EmailSendResult> {
  const message = buildMatchingOfferAlertEmail(input);
  return sendResendEmail(message, {
    ...config,
    to: input.recipientEmail,
  });
}

