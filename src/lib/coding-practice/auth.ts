import "server-only";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { CodingRequestError } from "@/lib/coding/session-auth";

export async function requirePracticeUser() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) throw new CodingRequestError("Sign in to use Coding Practice.", 401);
  return { user, admin: createAdminClient() };
}

export function safeSlug(value: unknown): value is string {
  return typeof value === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && value.length <= 100;
}
