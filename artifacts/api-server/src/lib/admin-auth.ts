import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { Request, Response } from "express";

const cookieName = "pennywise_admin_session";
const sessionLifetimeMs = 8 * 60 * 60 * 1000;
const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/api/admin",
};

export function getAdminPassword(): string | null {
  const password = process.env.ADMIN_PASSWORD;
  return password && password.length > 0 ? password : null;
}

export function verifyAdminPassword(candidate: string, configuredPassword: string): boolean {
  const candidateDigest = createHash("sha256").update(candidate).digest();
  const configuredDigest = createHash("sha256").update(configuredPassword).digest();
  return timingSafeEqual(candidateDigest, configuredDigest);
}

function signPayload(payload: string, password: string): string {
  const signingKey = createHash("sha256")
    .update("pennywise-admin-session-v1:")
    .update(password)
    .digest();
  return createHmac("sha256", signingKey).update(payload).digest("base64url");
}

export function createAdminSession(password: string): string {
  const expiresAt = Date.now() + sessionLifetimeMs;
  const payload = `${expiresAt}.${randomBytes(24).toString("base64url")}`;
  return `${payload}.${signPayload(payload, password)}`;
}

export function isAdminAuthenticated(req: Request): boolean {
  const password = getAdminPassword();
  if (!password) return false;

  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return false;

  const cookie = cookieHeader
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${cookieName}=`))
    ?.slice(cookieName.length + 1);

  if (!cookie || cookie.length > 512) return false;
  const [expiresAtText, nonce, providedSignature, extra] = cookie.split(".");
  if (!expiresAtText || !nonce || !providedSignature || extra !== undefined) return false;

  const expiresAt = Number(expiresAtText);
  if (!Number.isSafeInteger(expiresAt) || expiresAt <= Date.now()) return false;

  const payload = `${expiresAtText}.${nonce}`;
  const expected = Buffer.from(signPayload(payload, password), "base64url");
  const provided = Buffer.from(providedSignature, "base64url");
  return provided.length === expected.length && timingSafeEqual(provided, expected);
}

export function setAdminSessionCookie(res: Response, session: string): void {
  res.cookie(cookieName, session, {
    ...cookieOptions,
    maxAge: sessionLifetimeMs,
  });
}

export function clearAdminSessionCookie(res: Response): void {
  res.clearCookie(cookieName, cookieOptions);
}
