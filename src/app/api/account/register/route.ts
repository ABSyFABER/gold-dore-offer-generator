import { NextRequest, NextResponse } from "next/server";
import { buildDefaultAlertLabel } from "@/lib/alerts";
import { SITE_URL } from "@/lib/constants";
import {
  createOfferAlertPreference,
  createUserAccount,
  getUserAccountByEmail,
  linkLeadsToUserAccount,
  toPublicUserAccount,
} from "@/lib/db";
import {
  sendUserEmailVerification,
  syncNewsletterUserToGoogleContacts,
} from "@/lib/notifications";
import {
  USER_SESSION_COOKIE,
  createUserSessionToken,
  generateEmailVerificationToken,
  getUserSessionCookieOptions,
  hashUserPassword,
} from "@/lib/userAuth";
import { userRegistrationSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = userRegistrationSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Please check your registration details and try again.",
          issues: parsed.error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const existing = await getUserAccountByEmail(data.email);
    if (existing) {
      return NextResponse.json(
        {
          error:
            "An account with this email address already exists. Please sign in instead.",
        },
        { status: 409 }
      );
    }

    const passwordHash = hashUserPassword(data.password);
    const { token, tokenHash, expiresAt } = generateEmailVerificationToken();

    const user = await createUserAccount({
      email: data.email,
      gmailAddress: data.gmailAddress ?? null,
      transactionRole: data.transactionRole,
      passwordHash,
      name: data.name,
      company: data.company ?? null,
      location: data.location,
      city: data.city,
      whatsappNumber: data.whatsappNumber,
      verificationTokenHash: tokenHash,
      verificationTokenExpiresAt: expiresAt,
      notifyOnUnmatchedRequirements: data.notifyOnUnmatchedRequirements,
      newsletterOptIn: data.newsletterOptIn,
    });

    await linkLeadsToUserAccount(user.id, user.email, data.leadId ?? null);

    if (data.initialAlert) {
      const a = data.initialAlert;
      const resolvedLabel =
        a.label.trim() ||
        buildDefaultAlertLabel({
          incoterms: a.incoterms,
          originCountries: a.originCountries,
          destinations: a.destinations,
          cifProcedures: a.cifProcedures,
          fcaRefineries: a.fcaRefineries,
          minQuantityKg: a.minQuantityKg,
          maxQuantityKg: a.maxQuantityKg,
        });
      await createOfferAlertPreference(user.id, {
        label: resolvedLabel,
        incoterms: a.incoterms,
        originCountries: a.originCountries,
        destinations: a.destinations,
        cifProcedures: a.cifProcedures,
        fcaRefineries: a.fcaRefineries,
        minQuantityKg: a.minQuantityKg,
        maxQuantityKg: a.maxQuantityKg,
        isActive: true,
      });
    }

    const origin = request.nextUrl?.origin || SITE_URL;
    const verificationUrl = `${origin}/api/account/verify?token=${encodeURIComponent(token)}`;
    const [emailResult] = await Promise.all([
      sendUserEmailVerification({
        userId: user.id,
        recipientName: user.name,
        recipientEmail: user.email,
        verificationUrl,
      }),
      user.newsletterOptIn
        ? syncNewsletterUserToGoogleContacts(user).catch((syncErr) => {
            console.error("Registration contacts sync error:", syncErr);
            return null;
          })
        : Promise.resolve(null),
    ]);

    const sessionToken = createUserSessionToken(user.id);
    const response = NextResponse.json(
      {
        user: toPublicUserAccount(user),
        verificationEmailSent: emailResult.status === "sent",
      },
      { status: 201 }
    );
    response.cookies.set(
      USER_SESSION_COOKIE,
      sessionToken,
      getUserSessionCookieOptions()
    );
    return response;
  } catch (err) {
    console.error("POST /api/account/register error:", err);
    return NextResponse.json(
      { error: "Unable to create your account right now. Please try again." },
      { status: 500 }
    );
  }
}
