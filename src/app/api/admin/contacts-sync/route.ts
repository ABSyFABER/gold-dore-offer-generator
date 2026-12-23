import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { buildNewsletterContactPayload } from "@/lib/contactsSync";
import { listNewsletterOptInUsers } from "@/lib/db";
import {
  getGoogleContactsSyncConfig,
  syncAllNewsletterUsersToGoogleContacts,
} from "@/lib/notifications";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const cfg = getGoogleContactsSyncConfig();
    const users = await listNewsletterOptInUsers();
    return NextResponse.json({
      configured: Boolean(cfg.webhookUrl),
      count: users.length,
      contacts: users.map(buildNewsletterContactPayload),
    });
  } catch (err) {
    console.error("GET /api/admin/contacts-sync error:", err);
    return NextResponse.json(
      { error: "Failed to load newsletter contacts sync status." },
      { status: 500 }
    );
  }
}

export async function POST() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const summary = await syncAllNewsletterUsersToGoogleContacts();
    return NextResponse.json(summary);
  } catch (err) {
    console.error("POST /api/admin/contacts-sync error:", err);
    return NextResponse.json(
      { error: "Failed to sync newsletter contacts to Google." },
      { status: 500 }
    );
  }
}
