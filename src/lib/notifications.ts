import { env as cfEnv } from "cloudflare:workers";
import {
  DEFAULT_NOTIFICATION_EMAIL,
  DEFAULT_NOTIFICATION_FROM_EMAIL,
} from "./constants";
import {
  sendTailoredOfferNotification,
  sendUnmatchedLeadNotification,
  type EmailSendConfig,
  type EmailSendResult,
  type TailoredOfferNotificationInput,
  type UnmatchedLeadNotificationInput,
} from "./email";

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
