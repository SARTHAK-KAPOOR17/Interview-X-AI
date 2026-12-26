/** Only allow redirects to pages of this site. */
export function safeNextPath(value: string | null) {
  if (!value?.startsWith("/")) return "/dashboard";
  // Read the address as a browser would. Browsers drop tabs and treat "\" as "/", so "/<tab>/example.com" leaves the site.
  const site = "http://site.invalid";
  const url = URL.canParse(value, site) ? new URL(value, site) : null;
  const path = url ? url.pathname + url.search + url.hash : "";
  return url?.origin === site && !path.startsWith("//") ? path : "/dashboard";
}
