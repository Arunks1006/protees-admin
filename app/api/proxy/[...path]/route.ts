import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAdminCookies, getBackendBaseUrl } from "@/lib/backend-api";

const ALLOWED_ROOT_SEGMENTS = new Set([
  "products",
  "categories",
  "shades",
  "settings",
  "orders",
  "users",
  "uploads",
]);

async function handleProxy(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const auth = await getAuthenticatedAdminCookies(request);
  if (!auth) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const { path } = await context.params;
  if (!Array.isArray(path) || path.length === 0 || !ALLOWED_ROOT_SEGMENTS.has(path[0])) {
    return NextResponse.json({ success: false, message: "Invalid API path" }, { status: 400 });
  }

  const safePath = path.map((segment) => encodeURIComponent(segment)).join("/");
  const targetUrl = `${getBackendBaseUrl()}/${safePath}${request.nextUrl.search}`;

  const headers = new Headers();
  headers.set("Authorization", `Bearer ${auth.backendToken}`);

  const contentType = request.headers.get("content-type");
  let body: BodyInit | undefined;
  if (request.method !== "GET" && request.method !== "HEAD") {
    if (contentType && contentType.includes("multipart/form-data")) {
      headers.set("Content-Type", contentType);
      body = await request.arrayBuffer();
    } else {
      headers.set("Content-Type", contentType || "application/json");
      body = await request.text();
    }
  }

  try {
    const upstream = await fetch(targetUrl, {
      method: request.method,
      headers,
      body,
      cache: "no-store",
    });

    const upstreamContentType = upstream.headers.get("content-type") || "application/json";
    if (upstreamContentType.includes("application/json")) {
      const json = await upstream.json().catch(() => ({}));
      return NextResponse.json(json, { status: upstream.status });
    }

    const buffer = await upstream.arrayBuffer();
    return new NextResponse(buffer, {
      status: upstream.status,
      headers: { "Content-Type": upstreamContentType },
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "Backend API is unreachable." },
      { status: 502 }
    );
  }
}

export const GET = handleProxy;
export const POST = handleProxy;
export const PATCH = handleProxy;
export const DELETE = handleProxy;
