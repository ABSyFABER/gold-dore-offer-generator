import { GMAIL_HELPER_TEXT, NEWSLETTER_CONTACT_NOTE } from "./constants";
import { resolveUserGeography } from "./userAnalytics";

export { GMAIL_HELPER_TEXT, NEWSLETTER_CONTACT_NOTE };

const CONTACTS_SYNC_TIMEOUT_MS = 12000;

export type ContactEmailType = "Work" | "Gmail";

export interface ContactEmailEntry {
  value: string;
  type: ContactEmailType;
}

export interface NewsletterContactSource {
  id: string;
  name: string;
  email: string;
  gmailAddress?: string | null;
  company?: string | null;
  location: string;
  city?: string | null;
  whatsappNumber: string;
  transactionRole?: string | null;
  newsletterOptIn: boolean;
  newsletterOptInAt?: string | null;
  googleContactResourceName?: string | null;
}

export interface NewsletterContactPayload {
  userId: string;
  firstName: string;
  lastName: "Gold Buyer" | "Gold Facilitator";
  workEmail: string | null;
  gmailEmail: string | null;
  emails: ContactEmailEntry[];
  whatsapp: string;
  company: string | null;
  country: string;
  city: string;
  role: string;
  notes: string;
  optedInAt: string | null;
  resourceName: string | null;
}

export interface ContactsSyncItemOutcome {
  userId: string;
  status: "SYNCED" | "FAILED";
  action?: "created" | "updated" | "sheet_only";
  resourceName?: string | null;
  error?: string | null;
}

export type ContactsSyncBatchResult =
  | {
      status: "synced";
      syncedCount: number;
      failedCount: number;
      results: ContactsSyncItemOutcome[];
    }
  | {
      status: "skipped";
      reason: string;
    }
  | {
      status: "failed";
      error: string;
      httpStatus?: number;
    };

export interface ContactsSyncConfig {
  webhookUrl?: string | null;
  webhookSecret?: string | null;
  fetchImpl?: typeof fetch;
}

function readProcessEnvVar(name: string): string | undefined {
  if (typeof process === "undefined" || !process.env) return undefined;
  const val = process.env[name];
  return typeof val === "string" && val.trim().length > 0 ? val.trim() : undefined;
}

export function getContactsSyncConfig(): ContactsSyncConfig {
  return {
    webhookUrl: readProcessEnvVar("GOOGLE_CONTACTS_WEBHOOK_URL"),
    webhookSecret: readProcessEnvVar("GOOGLE_CONTACTS_WEBHOOK_SECRET"),
  };
}

export function isGmailAddress(email: string | null | undefined): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return (
    normalized.endsWith("@gmail.com") || normalized.endsWith("@googlemail.com")
  );
}

/**
 * Maps an Offer Generator transaction role to the Google Contacts Last Name value:
 * strictly either "Gold Buyer" or "Gold Facilitator".
 */
export function resolveContactLastName(
  transactionRole: string | null | undefined
): "Gold Buyer" | "Gold Facilitator" {
  const normalized = (transactionRole ?? "").trim().toLowerCase();
  if (
    normalized === "facilitator" ||
    normalized === "gold facilitator" ||
    normalized === "mandate" ||
    normalized.includes("facilitator") ||
    normalized.includes("broker") ||
    normalized.includes("mandate")
  ) {
    return "Gold Facilitator";
  }
  return "Gold Buyer";
}

/**
 * Formats Google Contacts First Name as "<First Name> <Last Name> <Country>",
 * avoiding duplicate country suffixes if the name already ends with the country.
 */
export function formatContactFirstName(
  fullName: string,
  location: string,
  city?: string | null
): string {
  const cleanName = fullName.replace(/\s+/g, " ").trim();
  const geo = resolveUserGeography(location, city);
  const country = geo.isUnclassified
    ? location.replace(/\s+/g, " ").trim()
    : geo.country;

  if (!country) return cleanName;
  if (!cleanName) return country;

  const lowerName = cleanName.toLowerCase();
  const lowerCountry = country.toLowerCase();
  if (
    lowerName === lowerCountry ||
    lowerName.endsWith(` ${lowerCountry}`)
  ) {
    return cleanName;
  }

  return `${cleanName} ${country}`;
}

/**
 * Builds separate labeled email entries:
 * - Corporate email -> description "Work"
 * - Gmail address -> description "Gmail"
 * If a user only provided a Gmail address in the primary email field, it is
 * classified under "Gmail" rather than duplicated as "Work".
 */
export function buildContactEmails(
  primaryEmail: string,
  gmailAddress?: string | null
): {
  workEmail: string | null;
  gmailEmail: string | null;
  emails: ContactEmailEntry[];
} {
  const primary = primaryEmail.trim().toLowerCase();
  const secondaryGmail = (gmailAddress ?? "").trim().toLowerCase() || null;

  let workEmail: string | null = null;
  let gmailEmail: string | null = null;

  if (secondaryGmail) {
    gmailEmail = secondaryGmail;
    if (primary && primary !== secondaryGmail) {
      workEmail = primary;
    }
  } else if (primary) {
    if (isGmailAddress(primary)) {
      gmailEmail = primary;
    } else {
      workEmail = primary;
    }
  }

  const emails: ContactEmailEntry[] = [];
  if (workEmail) {
    emails.push({ value: workEmail, type: "Work" });
  }
  if (gmailEmail) {
    emails.push({ value: gmailEmail, type: "Gmail" });
  }

  return { workEmail, gmailEmail, emails };
}

export function buildNewsletterContactPayload(
  source: NewsletterContactSource
): NewsletterContactPayload {
  const geo = resolveUserGeography(source.location, source.city);
  const country = geo.isUnclassified ? source.location.trim() : geo.country;
  const { workEmail, gmailEmail, emails } = buildContactEmails(
    source.email,
    source.gmailAddress
  );

  return {
    userId: source.id,
    firstName: formatContactFirstName(source.name, source.location, source.city),
    lastName: resolveContactLastName(source.transactionRole),
    workEmail,
    gmailEmail,
    emails,
    whatsapp: source.whatsappNumber.trim(),
    company: source.company?.trim() || null,
    country,
    city: geo.city || source.city?.trim() || "",
    role: source.transactionRole?.trim() || "Buyer",
    notes: NEWSLETTER_CONTACT_NOTE,
    optedInAt: source.newsletterOptInAt ?? null,
    resourceName: source.googleContactResourceName ?? null,
  };
}

export async function pushNewsletterContactsToGoogle(
  contacts: NewsletterContactPayload[],
  config?: ContactsSyncConfig
): Promise<ContactsSyncBatchResult> {
  if (contacts.length === 0) {
    return { status: "synced", syncedCount: 0, failedCount: 0, results: [] };
  }

  const resolved = config ?? getContactsSyncConfig();
  const webhookUrl = resolved.webhookUrl?.trim();
  if (!webhookUrl) {
    return {
      status: "skipped",
      reason: "GOOGLE_CONTACTS_WEBHOOK_URL is not configured.",
    };
  }

  const fetchImpl = resolved.fetchImpl ?? fetch;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), CONTACTS_SYNC_TIMEOUT_MS);

  try {
    const res = await fetchImpl(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(resolved.webhookSecret
          ? { "X-Contacts-Sync-Secret": resolved.webhookSecret }
          : {}),
      },
      redirect: "follow",
      signal: controller.signal,
      body: JSON.stringify({
        action: "upsert_newsletter_contacts",
        source: "gold-dore-offer-generator",
        secret: resolved.webhookSecret ?? "",
        contacts,
      }),
    });

    const rawText = await res.text();
    if (!res.ok) {
      return {
        status: "failed",
        httpStatus: res.status,
        error: `Google Contacts webhook returned HTTP ${res.status}: ${rawText.slice(0, 300)}`,
      };
    }

    let parsed: {
      ok?: boolean;
      error?: string;
      results?: Array<{
        userId?: string;
        status?: string;
        action?: "created" | "updated" | "sheet_only";
        resourceName?: string | null;
        error?: string | null;
      }>;
    } | null = null;

    try {
      parsed = JSON.parse(rawText);
    } catch {
      return {
        status: "failed",
        httpStatus: res.status,
        error: `Google Contacts webhook returned non-JSON response: ${rawText.slice(0, 200)}`,
      };
    }

    if (!parsed || parsed.ok === false) {
      return {
        status: "failed",
        httpStatus: res.status,
        error: parsed?.error || "Google Contacts webhook reported failure.",
      };
    }

    const resultMap = new Map(
      (parsed.results ?? [])
        .filter((r) => typeof r.userId === "string")
        .map((r) => [r.userId as string, r])
    );

    const outcomes: ContactsSyncItemOutcome[] = contacts.map((contact) => {
      const item = resultMap.get(contact.userId);
      if (!item) {
        return {
          userId: contact.userId,
          status: "SYNCED",
          resourceName: contact.resourceName,
        };
      }
      const isOk =
        item.status === "SYNCED" ||
        item.status === "created" ||
        item.status === "updated" ||
        item.status === "ok";
      return {
        userId: contact.userId,
        status: isOk ? "SYNCED" : "FAILED",
        action: item.action,
        resourceName: item.resourceName ?? contact.resourceName ?? null,
        error: item.error ?? null,
      };
    });

    const syncedCount = outcomes.filter((o) => o.status === "SYNCED").length;
    const failedCount = outcomes.length - syncedCount;

    return {
      status: "synced",
      syncedCount,
      failedCount,
      results: outcomes,
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unknown network error";
    return {
      status: "failed",
      error: `Failed to reach Google Contacts webhook: ${message}`,
    };
  } finally {
    clearTimeout(timeout);
  }
}

export function verifyContactsSyncBearerToken(
  authHeader: string | null,
  querySecret: string | null,
  configuredSecret?: string | null
): boolean {
  const expected =
    (configuredSecret !== undefined
      ? configuredSecret
      : readProcessEnvVar("GOOGLE_CONTACTS_WEBHOOK_SECRET"))?.trim() ?? "";
  if (!expected) return false;

  const bearer = authHeader?.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";
  const candidate = bearer || querySecret?.trim() || "";
  if (!candidate || candidate.length !== expected.length) return false;

  let diff = 0;
  for (let i = 0; i < expected.length; i += 1) {
    diff |= expected.charCodeAt(i) ^ candidate.charCodeAt(i);
  }
  return diff === 0;
}
