import { NextRequest, NextResponse } from "next/server";
import { SITE_URL } from "@/lib/constants";
import { getUserAccountById, updateUserVerificationToken } from "@/lib/db";
import { sendUserEmailVerification } from "@/lib/notifications";
import {
  generateEmailVerificationToken,
  getAuthenticatedUserId,
} from "@/lib/userAuth";

export async function POST(request: NextRequest) {
  try {
    const userId = await getAuthenticatedUserId();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await getUserAccountById(userId);
    if (!user) {
      return NextResponse.json({ error: "Account not found" }, { status: 404 });
    }

    if (user.emailVerifiedAt) {
      return NextResponse.json({ ok: true, alreadyVerified: true });
    }

    const { token, tokenHash, expiresAt } = generateEmailVerificationToken();
    await updateUserVerificationToken(user.id, tokenHash, expiresAt);

    const origin = request.nextUrl?.origin || SITE_URL;
    const verificationUrl = `${origin}/api/account/verify?token=${encodeURIComponent(token)}`;
    const emailResult = await sendUserEmailVerification({
      userId: user.id,
      recipientName: user.name,
      recipientEmail: user.email,
      verificationUrl,
    });

    if (emailResult.status !== "sent") {
      return NextResponse.json(
        {
          error:
            "We could not deliver the confirmation email right now. Please try again shortly.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({ ok: true, verificationEmailSent: true });
  } catch (err) {
    console.error("POST /api/account/resend-verification error:", err);
    return NextResponse.json(
      { error: "Failed to resend verification email." },
      { status: 500 }
    );
  }
}
