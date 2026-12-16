import { NextRequest, NextResponse } from "next/server";
import { ADMIN_SESSION_COOKIE } from "@/lib/auth";
import {
  ADMIN_BACKEND_TOKEN_COOKIE,
  adminCookieOptions,
  isSecureRequest,
} from "@/lib/backend-api";

export async function POST(request: NextRequest) {
  const isHttps = isSecureRequest(request);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_SESSION_COOKIE, "", adminCookieOptions(isHttps, 0));
  res.cookies.set(ADMIN_BACKEND_TOKEN_COOKIE, "", adminCookieOptions(isHttps, 0));
  return res;
}
