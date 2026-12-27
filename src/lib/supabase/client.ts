import { createBrowserClient } from "@supabase/ssr";
import { getSupabasePublicConfig, isSupabaseConfigured } from "@/lib/supabase/config";

export function createClient() {
  const { url, key } = getSupabasePublicConfig();
  return createBrowserClient(url, key, { cookieOptions: { secure: typeof location !== "undefined" && location.protocol === "https:" } });
}

export { isSupabaseConfigured };
