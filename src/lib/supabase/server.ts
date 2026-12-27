import { createServerClient } from "@supabase/ssr";
import { cookies, headers } from "next/headers";
import { getSupabasePublicConfig, isSupabaseConfigured } from "@/lib/supabase/config";

export const isServerSupabaseConfigured = isSupabaseConfigured;

export async function createClient() {
  const cookieStore = await cookies();
  // SSR session clients use the public key so Supabase Auth and RLS operate
  // as the signed-in user. Secret keys are reserved for server admin clients.
  const { url, key } = getSupabasePublicConfig();

  // Behind Nginx or a host, only this header knows how the visitor connected.
  const secure = (await headers()).get("x-forwarded-proto")?.split(",")[0].trim() === "https";
  return createServerClient(url, key, {
    cookieOptions: { secure },
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // The `setAll` method was called from a Server Component.
          // This can be ignored if you have middleware refreshing user sessions.
        }
      },
    },
  });
}
