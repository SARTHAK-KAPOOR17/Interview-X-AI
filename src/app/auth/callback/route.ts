import { NextResponse } from "next/server";
import { createClient, isServerSupabaseConfigured } from "@/lib/supabase/server";
import { shouldOfferPassword } from "@/lib/supabase/password-offer";
import { safeNextPath } from "@/lib/safe-next-path";

/** Names only the path, because behind Nginx or in a container the server does not know its public address. */
function redirectTo(path: string) {
  return new NextResponse(null, { status: 307, headers: { Location: path } });
}

function loginErrorRedirect(error: string) {
  return redirectTo(`/login?error=${error}`);
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"));

  // Password emails return here too, and need their own explanation.
  const isPasswordLink = next === "/set-password?from=email";
  const isSignupLink = searchParams.get("flow") === "signup";

  if (searchParams.has("error") || searchParams.has("error_code")) {
    const error = isPasswordLink ? "password_link_error" : isSignupLink ? "signup_link_error" : searchParams.get("error") === "access_denied" || searchParams.get("error_code") === "user_cancelled"
      ? "oauth_cancelled"
      : "oauth_error";
    return loginErrorRedirect(error);
  }

  if (!isServerSupabaseConfigured()) {
    return loginErrorRedirect("supabase_not_configured");
  }

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error && data.session && data.user) {
      // The Supabase Auth user is the profile source of truth. Do not make
      // successful OAuth depend on optional public.users/profile mirror tables.
      if (!next.startsWith("/set-password") && shouldOfferPassword(data.user)) {
        return redirectTo(`/set-password?${new URLSearchParams({ next })}`);
      }
      return redirectTo(next);
    }

    // An old, used or invented link is the visitor's to repeat. Anything else is ours to look at.
    const isBadLink = Boolean(error?.status && error.status >= 400 && error.status < 500 && error.status !== 429);
    console[isBadLink ? "info" : "error"]("[auth/callback] Code exchange failed:", error?.name, error?.status, error?.message);
    if (error?.name === "AuthRetryableFetchError") {
      return loginErrorRedirect("auth_network_error");
    }
  }

  // Supabase confirms the address before it sends people here. Only the browser that signed up can also sign in.
  return loginErrorRedirect(isPasswordLink ? "password_link_error" : isSignupLink && code ? "signup_other_browser" : "auth_code_error");
}
