import { NextRequest, NextResponse } from "next/server";
import {
  buildNewsletterContactPayload,
  verifyContactsSyncBearerToken,
} from "@/lib/contactsSync";
import {
  listNewsletterOptInUsers,
  recordUserContactsSyncResult,
} from "@/lib/db";
import { getGoogleContactsSyncConfig } from "@/lib/notifications";

/**
 * Secured pull/acknowledge endpoint for the Contacts Cleanup Google Sheet Apps Script.
 * - GET: returns all newsletter opt-in users formatted for Google Contacts & Sheet sync.
 * - POST: allows Apps Script to report back synced resourceNames after a scheduled pull.
 */
export async function GET(request: NextRequest) {
  const { webhookSecret } = getGoogleContactsSyncConfig();
  const isAuthorized = verifyContactsSyncBearerToken(
    request.headers.get("authorization"),
    request.nextUrl.searchParams.get("secret"),
    webhookSecret ?? ""
  );

  if (!isAuthorized) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const users = await listNewsletterOptInUsers();
    const contacts = users.map(buildNewsletterContactPayload);
    return NextResponse.json({
      ok: true,
      count: contacts.length,
      generatedAt: new Date().toISOString(),
      contacts,
    });
  } catch (err) {
    console.error("GET /api/integrations/newsletter-contacts error:", err);
    return NextResponse.json(
      { error: "Unable to load newsletter contacts." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const { webhookSecret } = getGoogleContactsSyncConfig();
  const isAuthorized = verifyContactsSyncBearerToken(
    request.headers.get("authorization"),
    request.nextUrl.searchParams.get("secret"),
    webhookSecret ?? ""
  );

  if (!isAuthorized) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      results?: Array<{
        userId?: string;
        status?: string;
        resourceName?: string | null;
        error?: string | null;
      }>;
    };

    const items = Array.isArray(body?.results) ? body.results : [];
    let updated = 0;

    for (const item of items) {
      if (!item?.userId || typeof item.userId !== "string") continue;
      const isOk = item.status === "SYNCED" || item.status === "ok";
      await recordUserContactsSyncResult(item.userId, {
        status: isOk ? "SYNCED" : "FAILED",
        resourceName: item.resourceName ?? null,
        error: isOk ? null : (item.error ?? "Sync reported failure"),
      });
      updated += 1;
    }

    return NextResponse.json({ ok: true, updated });
  } catch (err) {
    console.error("POST /api/integrations/newsletter-contacts error:", err);
    return NextResponse.json(
      { error: "Unable to record contact sync results." },
      { status: 500 }
    );
  }
}
