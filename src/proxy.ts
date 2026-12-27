import { refusal } from "@/lib/security/request-guard";
import { readerId } from "@/lib/supabase/reader";
import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

export async function proxy(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith("/api/")) {
    const refused = refusal(request.method, request.nextUrl.pathname, request.headers);
    return refused ? NextResponse.json({ error: refused.error }, { status: refused.status, headers: { "Cache-Control": "no-store" } }) : NextResponse.next();
  }
  let response = NextResponse.next({ request });

  const { url: supabaseUrl, key: supabaseKey, configured: isConfigured } = getSupabasePublicConfig();
  if (!isConfigured) return response;

  const pathname = request.nextUrl.pathname;
  const isProtectedRoute =
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/reports") ||
    pathname.startsWith("/setup") ||
    pathname.startsWith("/resume-analysis") ||
    pathname.startsWith("/interview") ||
    pathname.startsWith("/assessment") ||
    pathname.startsWith("/roadmap");

  // Public pages do not need a remote auth lookup. Keep Supabase latency off
  // the landing page and let the login form handle its own session state.
  if (!isProtectedRoute) return response;

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookieOptions: { secure: request.headers.get("x-forwarded-proto")?.split(",")[0].trim() === "https" },
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  try {
    if (!await readerId(supabase)) {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      url.searchParams.set("next", pathname);
      return NextResponse.redirect(url);
    }
  } catch {
    // The proxy is only an optimistic redirect check. Route handlers and
    // server-side data access still enforce authorization if Supabase is down.
  }

  return response;
}

export const config = {
  matcher: [
    "/api/:path*",
    "/dashboard/:path*",
    "/reports/:path*",
    "/setup/:path*",
    "/resume-analysis/:path*",
    "/interview/:path*",
    "/assessment/:path*",
    "/roadmap/:path*",
  ],
};
