import { NextRequest, NextResponse } from "next/server";
import { ADMIN_SESSION_COOKIE, createSessionToken } from "@/lib/auth";
import {
  ADMIN_BACKEND_TOKEN_COOKIE,
  adminCookieOptions,
  extractBackendErrorMessage,
  getAuthenticatedAdminCookies,
  getBackendBaseUrl,
  isSecureRequest,
} from "@/lib/backend-api";

type BackendMeResponse = {
  success?: boolean;
  message?: string;
  token?: string;
  user?: {
    email: string;
    name: string;
    role: string;
    updatedAt?: string;
  };
};

export async function GET(request: NextRequest) {
  const auth = await getAuthenticatedAdminCookies(request);
  if (!auth) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const upstream = await fetch(`${getBackendBaseUrl()}/auth/me`, {
      headers: { Authorization: `Bearer ${auth.backendToken}` },
      cache: "no-store",
    });
    const payload = (await upstream.json().catch(() => ({}))) as BackendMeResponse;
    if (!upstream.ok || !payload.user || payload.user.role !== "admin") {
      return NextResponse.json(
        { ok: false, error: extractBackendErrorMessage(payload, "Unauthorized") },
        { status: 401 }
      );
    }

    return NextResponse.json({
      ok: true,
      account: {
        email: payload.user.email,
        name: payload.user.name,
        source: "custom" as const,
        updatedAt: payload.user.updatedAt ?? null,
      },
      session: {
        email: auth.session.email,
        name: auth.session.name,
        expiresAt: auth.session.exp,
      },
    });
  } catch {
    return NextResponse.json({ ok: false, error: "Backend unreachable." }, { status: 502 });
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await getAuthenticatedAdminCookies(request);
  if (!auth) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      currentPassword?: string;
      email?: string;
      name?: string;
      newPassword?: string;
    };

    const upstream = await fetch(`${getBackendBaseUrl()}/auth/credentials`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${auth.backendToken}`,
      },
      body: JSON.stringify({
        currentPassword: body.currentPassword ?? "",
        ...(body.email ? { email: body.email } : {}),
        ...(body.name ? { name: body.name } : {}),
        ...(body.newPassword ? { newPassword: body.newPassword } : {}),
      }),
      cache: "no-store",
    });

    const payload = (await upstream.json().catch(() => ({}))) as BackendMeResponse;
    if (!upstream.ok || !payload.user || !payload.token) {
      return NextResponse.json(
        { ok: false, error: extractBackendErrorMessage(payload, "Could not update credentials.") },
        { status: upstream.status || 400 }
      );
    }

    const isHttps = isSecureRequest(request);
    const refreshedSession = await createSessionToken(payload.user.email, payload.user.name);
    const res = NextResponse.json({
      ok: true,
      account: {
        email: payload.user.email,
        name: payload.user.name,
        source: "custom" as const,
        updatedAt: payload.user.updatedAt ?? new Date().toISOString(),
      },
    });

    res.cookies.set(ADMIN_SESSION_COOKIE, refreshedSession, adminCookieOptions(isHttps));
    res.cookies.set(ADMIN_BACKEND_TOKEN_COOKIE, payload.token, adminCookieOptions(isHttps));
    return res;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid credentials payload." }, { status: 400 });
  }
}
