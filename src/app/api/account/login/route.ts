import { NextRequest, NextResponse } from "next/server";
import {
  getUserAccountByEmail,
  linkLeadsToUserAccount,
  toPublicUserAccount,
} from "@/lib/db";
import {
  USER_SESSION_COOKIE,
  createUserSessionToken,
  getUserSessionCookieOptions,
  verifyUserPassword,
} from "@/lib/userAuth";
import { userLoginSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = userLoginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Please enter a valid email and password.",
          issues: parsed.error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        },
        { status: 400 }
      );
    }

    const user = await getUserAccountByEmail(parsed.data.email);
    if (!user || !verifyUserPassword(parsed.data.password, user.passwordHash)) {
      return NextResponse.json(
        { error: "Invalid email address or password." },
        { status: 401 }
      );
    }

    await linkLeadsToUserAccount(user.id, user.email, null);

    const sessionToken = createUserSessionToken(user.id);
    const response = NextResponse.json({
      user: toPublicUserAccount(user),
    });
    response.cookies.set(
      USER_SESSION_COOKIE,
      sessionToken,
      getUserSessionCookieOptions()
    );
    return response;
  } catch (err) {
    console.error("POST /api/account/login error:", err);
    return NextResponse.json(
      { error: "Unable to sign in right now. Please try again." },
      { status: 500 }
    );
  }
}
