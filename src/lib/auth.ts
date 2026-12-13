import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { env as cfEnv } from "cloudflare:workers";

export const ADMIN_SESSION_COOKIE = "faber_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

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

function getConfiguredAdminPassword(): string {
  return readEnvVar("ADMIN_PASSWORD") || "faber-gold-admin-2026";
}

/**
 * Verifies an admin password against ADMIN_PASSWORD env/secret.
 * Supports both bcrypt hashes ($2a$/$2b$/$2y$) and plaintext passwords.
 */
export function verifyAdminPassword(candidate: string): boolean {
  if (!candidate || typeof candidate !== "string") return false;
  const configured = getConfiguredAdminPassword();

  if (/^\$2[aby]\$\d{2}\$/.test(configured)) {
    try {
      return bcrypt.compareSync(candidate, configured);
    } catch {
      return false;
    }
  }

  const hashA = crypto.createHash("sha256").update(candidate).digest();
  const hashB = crypto.createHash("sha256").update(configured).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

interface SessionPayload {
  role: "admin";
  iat: number;
  exp: number;
}

export function createSessionToken(): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: SessionPayload = {
    role: "admin",
    iat: now,
    exp: now + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${signature}`;
}

export function verifySessionToken(token: string | undefined | null): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;

  const [encoded, providedSig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");

  const sigBufA = Buffer.from(providedSig);
  const sigBufB = Buffer.from(expectedSig);
  if (sigBufA.length !== sigBufB.length) return false;
  if (!crypto.timingSafeEqual(sigBufA, sigBufB)) return false;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as SessionPayload;
    if (parsed.role !== "admin") return false;
    if (typeof parsed.exp !== "number") return false;
    return parsed.exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  return verifySessionToken(token);
}

export function getSessionCookieOptions() {
  const cookieSecure = readEnvVar("COOKIE_SECURE");
  const isProdHttps =
    cookieSecure === "true" ||
    (cookieSecure !== "false" && process.env.NODE_ENV === "production");
  return {
    name: ADMIN_SESSION_COOKIE,
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
    secure: isProdHttps,
  };
}
