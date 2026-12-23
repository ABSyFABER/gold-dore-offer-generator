import { NextRequest, NextResponse } from "next/server";
import {
  getUserAccountById,
  listUserAlertPreferences,
  listUserLeads,
  listUserOfferNotifications,
  toPublicUserAccount,
  updateUserAccountProfile,
} from "@/lib/db";
import { syncNewsletterUserToGoogleContacts } from "@/lib/notifications";
import { getAuthenticatedUserId } from "@/lib/userAuth";
import { userProfileUpdateSchema } from "@/lib/validation";

export async function GET() {
  try {
    const userId = await getAuthenticatedUserId();
    if (!userId) {
      return NextResponse.json({
        authenticated: false,
        user: null,
      });
    }

    const user = await getUserAccountById(userId);
    if (!user) {
      return NextResponse.json({
        authenticated: false,
        user: null,
      });
    }

    const [alerts, leads, notifications] = await Promise.all([
      listUserAlertPreferences(user.id),
      listUserLeads(user.id, user.email),
      listUserOfferNotifications(user.id),
    ]);

    return NextResponse.json({
      authenticated: true,
      user: toPublicUserAccount(user),
      alerts,
      leads,
      notifications,
    });
  } catch (err) {
    console.error("GET /api/account/me error:", err);
    return NextResponse.json(
      { error: "Unable to load account details." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const userId = await getAuthenticatedUserId();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = userProfileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Please check your profile details.",
          issues: parsed.error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        },
        { status: 400 }
      );
    }

    const updated = await updateUserAccountProfile(userId, {
      name: parsed.data.name,
      gmailAddress: parsed.data.gmailAddress,
      transactionRole: parsed.data.transactionRole,
      company: parsed.data.company ?? null,
      location: parsed.data.location,
      city: parsed.data.city,
      whatsappNumber: parsed.data.whatsappNumber,
      notifyOnUnmatchedRequirements: parsed.data.notifyOnUnmatchedRequirements,
      newsletterOptIn: parsed.data.newsletterOptIn,
    });

    if (!updated) {
      return NextResponse.json({ error: "Account not found" }, { status: 404 });
    }

    if (updated.newsletterOptIn) {
      await syncNewsletterUserToGoogleContacts(updated).catch((syncErr) => {
        console.error("Profile update contacts sync error:", syncErr);
      });
    }

    return NextResponse.json({
      user: toPublicUserAccount(updated),
    });
  } catch (err) {
    console.error("PATCH /api/account/me error:", err);
    return NextResponse.json(
      { error: "Unable to update profile." },
      { status: 500 }
    );
  }
}
