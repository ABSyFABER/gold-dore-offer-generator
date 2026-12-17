import { NextRequest, NextResponse } from "next/server";
import { verifyUserAccountByTokenHash } from "@/lib/db";
import {
  USER_SESSION_COOKIE,
  createUserSessionToken,
  getUserSessionCookieOptions,
  hashVerificationToken,
} from "@/lib/userAuth";

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token")?.trim();
  const origin = request.nextUrl.origin;

  if (!token || token.length < 16) {
    return NextResponse.redirect(`${origin}/account?verifyError=invalid`);
  }

  try {
    const tokenHash = hashVerificationToken(token);
    const result = await verifyUserAccountByTokenHash(tokenHash);

    if (result.status === "expired") {
      return NextResponse.redirect(`${origin}/account?verifyError=expired`);
    }
    if (result.status === "invalid") {
      return NextResponse.redirect(`${origin}/account?verifyError=invalid`);
    }

    const sessionToken = createUserSessionToken(result.user.id);
    const response = NextResponse.redirect(`${origin}/account?verified=1`);
    response.cookies.set(
      USER_SESSION_COOKIE,
      sessionToken,
      getUserSessionCookieOptions()
    );
    return response;
  } catch (err) {
    console.error("GET /api/account/verify error:", err);
    return NextResponse.redirect(`${origin}/account?verifyError=invalid`);
  }
}
