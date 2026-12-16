import type { NextRequest } from "next/server";
import { ADMIN_SESSION_COOKIE, SESSION_MAX_AGE_SECONDS, verifySessionToken } from "@/lib/auth";

export const ADMIN_BACKEND_TOKEN_COOKIE = "protees_admin_token";

export function getBackendBaseUrl(): string {
  const raw = process.env.PROTEES_API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
  return raw.replace(/\/+$/, "");
}

export function isSecureRequest(request: NextRequest): boolean {
  return (
    request.nextUrl.protocol === "https:" ||
    request.headers.get("x-forwarded-proto") === "https"
  );
}

export function adminCookieOptions(isHttps: boolean, maxAge = SESSION_MAX_AGE_SECONDS) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isHttps,
    path: "/",
    maxAge,
  };
}

export async function getAuthenticatedAdminCookies(request: NextRequest) {
  const sessionToken = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  const session = await verifySessionToken(sessionToken);
  const backendToken = request.cookies.get(ADMIN_BACKEND_TOKEN_COOKIE)?.value;
  if (!session || !backendToken) return null;
  return { session, backendToken };
}

export function extractBackendErrorMessage(payload: unknown, fallback = "Request failed"): string {
  if (typeof payload === "string" && payload.trim()) return payload.trim();
  if (payload && typeof payload === "object") {
    const p = payload as Record<string, unknown>;
    if (typeof p.message === "string" && p.message.trim()) return p.message.trim();
    if (typeof p.error === "string" && p.error.trim()) return p.error.trim();
    if (p.error && typeof p.error === "object") {
      const errObj = p.error as Record<string, unknown>;
      if (typeof errObj.message === "string" && errObj.message.trim()) return errObj.message.trim();
    }
    if (p.validationErrors && typeof p.validationErrors === "object") {
      const firstVal = Object.values(p.validationErrors as Record<string, unknown>).find(
        (v): v is string => typeof v === "string" && v.trim().length > 0,
      );
      if (firstVal) return firstVal;
    }
  }
  return fallback;
}
