import { NextRequest, NextResponse } from "next/server";
import { ADMIN_SESSION_COOKIE, createSessionToken } from "@/lib/auth";
import {
  ADMIN_BACKEND_TOKEN_COOKIE,
  adminCookieOptions,
  extractBackendErrorMessage,
  getBackendBaseUrl,
  isSecureRequest,
} from "@/lib/backend-api";

type BackendLoginResponse = {
  success?: boolean;
  message?: string;
  token?: string;
  user?: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
};

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { email?: string; password?: string };
    const email = typeof body.email === "string" ? body.email.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!email || !password) {
      return NextResponse.json({ ok: false, error: "Enter both email and password." }, { status: 400 });
    }

    const upstream = await fetch(`${getBackendBaseUrl()}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
      cache: "no-store",
    });

    const payload = (await upstream.json().catch(() => ({}))) as BackendLoginResponse;
    if (!upstream.ok || !payload.token || !payload.user) {
      return NextResponse.json(
        { ok: false, error: extractBackendErrorMessage(payload, "Invalid email or password.") },
        { status: upstream.status === 200 ? 401 : upstream.status }
      );
    }

    if (payload.user.role !== "admin") {
      return NextResponse.json(
        { ok: false, error: "Only administrator accounts can sign in to this console." },
        { status: 403 }
      );
    }

    const isHttps = isSecureRequest(request);
    const sessionToken = await createSessionToken(payload.user.email, payload.user.name);
    const res = NextResponse.json({
      ok: true,
      user: { email: payload.user.email, name: payload.user.name },
    });

    res.cookies.set(ADMIN_SESSION_COOKIE, sessionToken, adminCookieOptions(isHttps));
    res.cookies.set(ADMIN_BACKEND_TOKEN_COOKIE, payload.token, adminCookieOptions(isHttps));
    return res;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Could not reach Protees backend server." },
      { status: 502 }
    );
  }
}
