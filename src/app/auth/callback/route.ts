import { NextResponse } from "next/server";
import { createClient, isServerSupabaseConfigured } from "@/lib/supabase/server";
import { shouldOfferPassword } from "@/lib/supabase/password-offer";
import { safeNextPath } from "@/lib/safe-next-path";

function loginErrorRedirect(origin: string, error: string) {
  const url = new URL("/login", origin);
  url.searchParams.set("error", error);
  return NextResponse.redirect(url);
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"));

  // Password emails return here too, and need their own explanation.
  const isPasswordLink = next === "/set-password?from=email";

  if (searchParams.has("error") || searchParams.has("error_code")) {
    const error = isPasswordLink ? "password_link_error" : searchParams.get("error") === "access_denied" || searchParams.get("error_code") === "user_cancelled"
      ? "oauth_cancelled"
      : "oauth_error";
    return loginErrorRedirect(origin, error);
  }

  if (!isServerSupabaseConfigured()) {
    return loginErrorRedirect(origin, "supabase_not_configured");
  }

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error && data.session && data.user) {
      // The Supabase Auth user is the profile source of truth. Do not make
      // successful OAuth depend on optional public.users/profile mirror tables.
      if (!next.startsWith("/set-password") && shouldOfferPassword(data.user)) {
        const offer = new URL("/set-password", origin);
        offer.searchParams.set("next", next);
        return NextResponse.redirect(offer);
      }
      return NextResponse.redirect(new URL(next, origin));
    }

    console.error("[auth/callback] Code exchange failed:", error?.name, error?.status, error?.message);
    if (error?.name === "AuthRetryableFetchError") {
      return loginErrorRedirect(origin, "auth_network_error");
    }
  }

  return loginErrorRedirect(origin, isPasswordLink ? "password_link_error" : "auth_code_error");
}
