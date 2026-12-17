import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { env as cfEnv } from "cloudflare:workers";

export const USER_SESSION_COOKIE = "faber_user_session";
const USER_SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days
const EMAIL_VERIFICATION_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours

function readEnvVar(name: string): string | undefined {
  const workerEnv = cfEnv as unknown as Record<string, unknown> | undefined;
  const fromWorker = workerEnv?.[name];
  if (typeof fromWorker === "string" && fromWorker.length > 0) {
    return fromWorker;
  }
  const fromProcess = process.env[name];
  if (typeof fromProcess === "string" && fromProcess.length > 0) {
    return fromProcess;
  }
  return undefined;
}

function getSessionSecret(): string {
  return (
    readEnvVar("SESSION_SECRET") ||
    "absy-faber-taskforce-dev-fallback-secret-change-me"
  );
}

export function hashUserPassword(password: string): string {
  return bcrypt.hashSync(password, 10);
}

export function verifyUserPassword(password: string, hash: string): boolean {
  if (!password || !hash) return false;
  try {
    return bcrypt.compareSync(password, hash);
  } catch {
    return false;
  }
}

export function hashVerificationToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function generateEmailVerificationToken(): {
  token: string;
  tokenHash: string;
  expiresAt: string;
} {
  const token = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashVerificationToken(token);
  const expiresAt = new Date(Date.now() + EMAIL_VERIFICATION_TTL_MS).toISOString();
  return { token, tokenHash, expiresAt };
}

interface UserSessionPayload {
  role: "buyer";
  sub: string;
  iat: number;
  exp: number;
}

export function createUserSessionToken(userId: string): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: UserSessionPayload = {
    role: "buyer",
    sub: userId,
    iat: now,
    exp: now + USER_SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto
    .createHmac("sha256", getSessionSecret())
    .update(`user:${encoded}`)
    .digest("base64url");
  return `${encoded}.${signature}`;
}

export function verifyUserSessionToken(
  token: string | undefined | null
): { userId: string } | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [encoded, providedSig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(`user:${encoded}`)
    .digest("base64url");

  const sigBufA = Buffer.from(providedSig);
  const sigBufB = Buffer.from(expectedSig);
  if (sigBufA.length !== sigBufB.length) return null;
  if (!crypto.timingSafeEqual(sigBufA, sigBufB)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as UserSessionPayload;
    if (parsed.role !== "buyer") return null;
    if (typeof parsed.sub !== "string" || !parsed.sub) return null;
    if (typeof parsed.exp !== "number") return null;
    if (parsed.exp <= Math.floor(Date.now() / 1000)) return null;
    return { userId: parsed.sub };
  } catch {
    return null;
  }
}

export async function getAuthenticatedUserId(): Promise<string | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(USER_SESSION_COOKIE)?.value;
  const verified = verifyUserSessionToken(token);
  return verified ? verified.userId : null;
}

export function getUserSessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: USER_SESSION_TTL_SECONDS,
  };
}
