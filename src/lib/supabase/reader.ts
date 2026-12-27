import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Who is signed in, for pages and requests that only read. The signature of the sign-in is checked on this server,
 * which saves a trip to Supabase each time. A sign-in that was ended elsewhere can still read until it runs out,
 * so everything that saves, starts or deletes must ask Supabase with auth.getUser() instead.
 */
export async function readerId(supabase: SupabaseClient): Promise<string | null> {
  const { data, error } = await supabase.auth.getClaims();
  return error || !data || data.claims.role !== "authenticated" ? null : data.claims.sub;
}
