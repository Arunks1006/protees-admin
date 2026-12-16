export const ADMIN_SESSION_COOKIE = "protees_admin_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface AdminSessionPayload {
  email: string;
  name: string;
  exp: number;
}

const DEFAULT_EMAIL = "admin@protees.in";
const DEFAULT_PASSWORD = "protees@admin";
const DEFAULT_SECRET = "protees-admin-dev-secret-change-in-env";

function getAdminEmail() {
  return (process.env.ADMIN_EMAIL || DEFAULT_EMAIL).trim().toLowerCase();
}

function getAdminPassword() {
  return process.env.ADMIN_PASSWORD || DEFAULT_PASSWORD;
}

function getAuthSecret() {
  return process.env.ADMIN_AUTH_SECRET || DEFAULT_SECRET;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlToBytes(str: string): Uint8Array | null {
  try {
    const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (str.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

async function getHmacKey() {
  const raw = new TextEncoder().encode(getAuthSecret());
  return crypto.subtle.importKey("raw", raw, { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export function getDefaultAdminAccount() {
  return {
    email: getAdminEmail(),
    password: getAdminPassword(),
    name: "Protees Admin",
    hasEnvOverride: Boolean(process.env.ADMIN_EMAIL || process.env.ADMIN_PASSWORD),
  };
}

export function verifyCredentials(email: string, password: string): boolean {
  const normalizedEmail = email.trim().toLowerCase();
  return normalizedEmail === getAdminEmail() && password === getAdminPassword();
}

export async function createSessionToken(email: string, name = "Protees Admin"): Promise<string> {
  const payload: AdminSessionPayload = {
    email: email.trim().toLowerCase(),
    name: name.trim() || "Protees Admin",
    exp: Date.now() + SESSION_MAX_AGE_SECONDS * 1000,
  };
  const encodedPayload = bytesToBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const key = await getHmacKey();
  const sigBuffer = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(encodedPayload));
  const encodedSig = bytesToBase64Url(new Uint8Array(sigBuffer));
  return `${encodedPayload}.${encodedSig}`;
}

export async function verifySessionToken(token: string | undefined): Promise<AdminSessionPayload | null> {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [encodedPayload, encodedSig] = parts;
  const sigBytes = base64UrlToBytes(encodedSig);
  const payloadBytes = base64UrlToBytes(encodedPayload);
  if (!sigBytes || !payloadBytes) return null;

  try {
    const key = await getHmacKey();
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      sigBytes.buffer as ArrayBuffer,
      new TextEncoder().encode(encodedPayload),
    );
    if (!valid) return null;

    const parsed = JSON.parse(new TextDecoder().decode(payloadBytes)) as Partial<AdminSessionPayload>;
    if (!parsed.email || typeof parsed.exp !== "number" || parsed.exp <= Date.now()) {
      return null;
    }
    return {
      email: parsed.email,
      name: parsed.name || "Protees Admin",
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

export function sanitizeRedirectPath(nextPath: string | null | undefined): string {
  if (!nextPath || !nextPath.startsWith("/") || nextPath.startsWith("//") || nextPath.startsWith("/login")) {
    return "/";
  }
  return nextPath;
}
