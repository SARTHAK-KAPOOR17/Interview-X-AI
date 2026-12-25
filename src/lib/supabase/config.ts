/** Public Supabase settings safe to use in browser and server auth clients. */
export function getSupabasePublicConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  // Supabase publishable keys are the preferred current format. Keep support
  // for projects that still use the legacy anon key environment variable.
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const validUrl = isValidSupabaseUrl(url);
  const validKey = Boolean(key && !key.startsWith("your_") && key !== "mock-anon-key");

  return {
    url: validUrl ? url! : "https://interviewx-ai-mock.supabase.co",
    key: validKey ? key! : "mock-anon-key",
    configured: validUrl && validKey,
  };
}

export function isSupabaseConfigured() {
  return getSupabasePublicConfig().configured;
}

function isValidSupabaseUrl(value: string | undefined): value is string {
  if (!value || value.includes("your-project-id") || value.includes("mock.supabase.co")) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || (url.protocol === "http:" && url.hostname === "localhost");
  } catch {
    return false;
  }
}
