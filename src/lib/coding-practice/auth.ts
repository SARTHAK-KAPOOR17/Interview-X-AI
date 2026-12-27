import "server-only";
import { createClient } from "@/lib/supabase/server";
import { readerId } from "@/lib/supabase/reader";
import { createAdminClient } from "@/lib/supabase/admin";
import { CodingRequestError } from "@/lib/coding/session-auth";

/** For requests that only read, the sign-in is checked here. Everything else asks Supabase. */
export async function requirePracticeReader() {
  const id = await readerId(await createClient());
  if (!id) throw new CodingRequestError("Sign in to use Coding Practice.", 401);
  return { user: { id }, admin: createAdminClient() };
}

export async function requirePracticeUser() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) throw new CodingRequestError("Sign in to use Coding Practice.", 401);
  return { user, admin: createAdminClient() };
}

export function safeSlug(value: unknown): value is string {
  return typeof value === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && value.length <= 100;
}
