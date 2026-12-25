import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

export function createAdminClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || supabaseUrl.includes("your-project-id") || supabaseUrl.includes("mock.supabase.co")) {
    throw new Error("Supabase URL is missing. Set NEXT_PUBLIC_SUPABASE_URL in the server environment.");
  }
  if (!serviceRoleKey || serviceRoleKey.startsWith("your_") || serviceRoleKey.startsWith("mock-")) {
    throw new Error("Supabase server credentials are missing. Set SUPABASE_SECRET_KEY (or legacy SUPABASE_SERVICE_ROLE_KEY) in the server environment.");
  }

  return createSupabaseClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
