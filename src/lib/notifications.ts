import { env as cfEnv } from "cloudflare:workers";
import {
  DEFAULT_BOOKING_URL,
  DEFAULT_NOTIFICATION_EMAIL,
  DEFAULT_NOTIFICATION_FROM_EMAIL,
  SITE_URL,
} from "./constants";
import { evaluateOfferForSubscriber } from "./alerts";
import {
  listVerifiedSubscribersForOffer,
  recordOfferNotificationLog,
} from "./db";
import {
  sendAccountVerificationEmail,
  sendMatchingOfferAlertEmail,
  sendTailoredOfferNotification,
  sendUnmatchedLeadNotification,
  type EmailSendConfig,
  type EmailSendResult,
  type TailoredOfferNotificationInput,
  type UnmatchedLeadNotificationInput,
} from "./email";
import { toPublicOffer, type AdminOfferDTO } from "./offers";

function readEnvVar(name: string): string | undefined {
  const workerEnv = cfEnv as unknown as Record<string, unknown> | undefined;
  const fromWorker = workerEnv?.[name];
  if (typeof fromWorker === "string" && fromWorker.trim().length > 0) {
    return fromWorker.trim();
  }
  const fromProcess = process.env[name];
  if (typeof fromProcess === "string" && fromProcess.trim().length > 0) {
    return fromProcess.trim();
  }
  return undefined;
}

export function getNotificationEmailConfig(): EmailSendConfig {
  return {
    apiKey: readEnvVar("RESEND_API_KEY"),
    to: readEnvVar("NOTIFICATION_EMAIL_TO") || DEFAULT_NOTIFICATION_EMAIL,
    from:
      readEnvVar("NOTIFICATION_EMAIL_FROM") || DEFAULT_NOTIFICATION_FROM_EMAIL,
  };
}

export async function notifyUnmatchedLead(
  input: UnmatchedLeadNotificationInput
): Promise<EmailSendResult> {
  const result = await sendUnmatchedLeadNotification(
    input,
    getNotificationEmailConfig()
  );

  if (result.status === "sent") {
    console.info(
      JSON.stringify({
        event: "unmatched_lead_email_sent",
        leadId: input.leadId,
        to: result.to,
        resendMessageId: result.id,
      })
    );
  } else if (result.status === "skipped") {
    console.warn(
      JSON.stringify({
        event: "unmatched_lead_email_skipped",
        leadId: input.leadId,
        reason: result.reason,
      })
    );
  } else {
    console.error(
      JSON.stringify({
        event: "unmatched_lead_email_failed",
        leadId: input.leadId,
        httpStatus: result.httpStatus ?? null,
        error: result.error,
      })
    );
  }

  return result;
}

export async function notifyTailoredOfferRequest(
  input: TailoredOfferNotificationInput
): Promise<EmailSendResult> {
  const result = await sendTailoredOfferNotification(
    input,
    getNotificationEmailConfig()
  );

  if (result.status === "sent") {
    console.info(
      JSON.stringify({
        event: "tailored_offer_email_sent",
        quoteRequestId: input.quoteRequestId,
        referenceCode: input.referenceCode,
        leadId: input.leadId,
        to: result.to,
        resendMessageId: result.id,
      })
    );
  } else if (result.status === "skipped") {
    console.warn(
      JSON.stringify({
        event: "tailored_offer_email_skipped",
        quoteRequestId: input.quoteRequestId,
        referenceCode: input.referenceCode,
        leadId: input.leadId,
        reason: result.reason,
      })
    );
  } else {
    console.error(
      JSON.stringify({
        event: "tailored_offer_email_failed",
        quoteRequestId: input.quoteRequestId,
        referenceCode: input.referenceCode,
        leadId: input.leadId,
        httpStatus: result.httpStatus ?? null,
        error: result.error,
      })
    );
  }

  return result;
}

export async function sendUserEmailVerification(input: {
  userId: string;
  recipientName: string;
  recipientEmail: string;
  verificationUrl: string;
}): Promise<EmailSendResult> {
  const result = await sendAccountVerificationEmail(
    {
      recipientName: input.recipientName,
      recipientEmail: input.recipientEmail,
      verificationUrl: input.verificationUrl,
    },
    getNotificationEmailConfig()
  );

  if (result.status === "sent") {
    console.info(
      JSON.stringify({
        event: "user_verification_email_sent",
        userId: input.userId,
        to: result.to,
        resendMessageId: result.id,
      })
    );
  } else if (result.status === "skipped") {
    console.warn(
      JSON.stringify({
        event: "user_verification_email_skipped",
        userId: input.userId,
        reason: result.reason,
      })
    );
  } else {
    console.error(
      JSON.stringify({
        event: "user_verification_email_failed",
        userId: input.userId,
        httpStatus: result.httpStatus ?? null,
        error: result.error,
      })
    );
  }

  return result;
}

export async function notifySubscribersForPublishedOffer(
  offer: AdminOfferDTO,
  originUrl: string | null
): Promise<{ matchedCount: number; sentCount: number; failedCount: number }> {
  if (offer.status !== "PUBLISHED") {
    return { matchedCount: 0, sentCount: 0, failedCount: 0 };
  }

  try {
    const subscribers = await listVerifiedSubscribersForOffer(offer.id);
    if (subscribers.length === 0) {
      return { matchedCount: 0, sentCount: 0, failedCount: 0 };
    }

    const publicOffer = toPublicOffer(offer);
    const emailConfig = getNotificationEmailConfig();
    const baseUrl = (originUrl || SITE_URL).replace(/\/$/, "");

    let matchedCount = 0;
    let sentCount = 0;
    let failedCount = 0;

    for (const subscriber of subscribers) {
      const evaluation = evaluateOfferForSubscriber(offer, subscriber);
      if (!evaluation.matched || !evaluation.matchSource) continue;

      matchedCount += 1;

      const summaryLines: string[] = [];
      for (const lead of evaluation.matchedLeads) {
        summaryLines.push(
          `Your unmatched ${lead.incoterm} requirement (${lead.originCountry}${
            lead.destination && lead.destination !== "N/A"
              ? ` → ${lead.destination}`
              : ""
          }) now matches at ${lead.score}% fit`
        );
      }
      for (const alert of evaluation.matchedAlerts) {
        summaryLines.push(
          `Saved alert "${alert.label}" (${alert.reasons.join("; ")})`
        );
      }

      const pdfPath = evaluation.primaryLeadId
        ? `/api/offers/${offer.id}/pdf?leadId=${encodeURIComponent(
            evaluation.primaryLeadId
          )}`
        : `/api/offers/${offer.id}/pdf`;
      const offerPdfUrl = baseUrl ? `${baseUrl}${pdfPath}` : pdfPath;
      const accountUrl = baseUrl ? `${baseUrl}/account` : null;

      const sendResult = await sendMatchingOfferAlertEmail(
        {
          recipientName: subscriber.name,
          recipientEmail: subscriber.email,
          offerReferenceCode: publicOffer.referenceCode,
          offerOriginCountry: publicOffer.originCountry,
          offerDestinations: publicOffer.destinations,
          offerCustomDestination: publicOffer.customDestination,
          offerIncoterms: publicOffer.incoterms,
          offerQuantityMinKg: publicOffer.quantityMinKg,
          offerQuantityMaxKg: publicOffer.quantityMaxKg,
          offerPurityRange: publicOffer.purityRange,
          offerPricingBasis: publicOffer.pricingBasis,
          offerShowPriceToBuyer: publicOffer.showPriceToBuyer,
          offerValidityText: publicOffer.validityText,
          matchSummaryLines: summaryLines,
          offerPdfUrl,
          accountUrl,
          bookingUrl: DEFAULT_BOOKING_URL,
        },
        emailConfig
      );

      if (sendResult.status === "sent") {
        sentCount += 1;
        await recordOfferNotificationLog({
          userAccountId: subscriber.userId,
          offerId: offer.id,
          matchSource: evaluation.matchSource,
          matchedDetails: summaryLines,
          emailStatus: "SENT",
          resendMessageId: sendResult.id,
        });
        console.info(
          JSON.stringify({
            event: "offer_match_alert_sent",
            offerId: offer.id,
            offerRef: offer.referenceCode,
            userId: subscriber.userId,
            matchSource: evaluation.matchSource,
            resendMessageId: sendResult.id,
          })
        );
      } else if (sendResult.status === "skipped") {
        console.warn(
          JSON.stringify({
            event: "offer_match_alert_skipped",
            offerId: offer.id,
            userId: subscriber.userId,
            reason: sendResult.reason,
          })
        );
      } else {
        failedCount += 1;
        console.error(
          JSON.stringify({
            event: "offer_match_alert_failed",
            offerId: offer.id,
            userId: subscriber.userId,
            httpStatus: sendResult.httpStatus ?? null,
            error: sendResult.error,
          })
        );
      }
    }

    return { matchedCount, sentCount, failedCount };
  } catch (err) {
    console.error("notifySubscribersForPublishedOffer error:", err);
    return { matchedCount: 0, sentCount: 0, failedCount: 0 };
  }
}

