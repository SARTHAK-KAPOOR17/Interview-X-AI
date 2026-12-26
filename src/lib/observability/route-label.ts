const PLACEHOLDERS: Array<[RegExp, string]> = [
  [/^\/_next\/.*/, "/_next/*"],
  [/^\/(pyodide|mediapipe|avatar|coding)\/.*/, "/$1/*"],
  [/^\/api\/interview\/session\/(?!start$|end$|answer$|interrupt$|next-question$|transcript$|turn$)[^/]+$/, "/api/interview/session/[id]"],
  [/^\/api\/interview\/[^/]+\/status$/, "/api/interview/[id]/status"],
  [/^\/api\/coding-practice\/problem\/[^/]+$/, "/api/coding-practice/problem/[slug]"],
  [/^\/api\/tavus\/conversations\/[^/]+\/end$/, "/api/tavus/conversations/[id]/end"],
  [/^\/(api\/)?reports\/[^/]+$/, "/$1reports/[id]"],
  [/^\/coding-practice\/(?!assessments$|problems$|progress$|submissions$)[^/]+$/, "/coding-practice/[slug]"],
];
const MAX_ROUTES = 150;
const seen = new Set<string>();

/**
 * The name a request is counted under. Visitors choose the address, and every new name costs memory
 * here and in Prometheus, so ids are replaced, unknown pages share one name, and the list has an end.
 */
export function routeLabel(url: string, status: number): string {
  if (status === 404) return "not found";
  // Signed-out visitors are redirected from any address below a protected page, even one that does not exist.
  if (status >= 300 && status < 400 && status !== 304) return "redirect";
  let path = url.split("?")[0].replace(/(.)\/+$/, "$1");
  for (const [pattern, name] of PLACEHOLDERS) if (pattern.test(path)) { path = path.replace(pattern, name); break; }
  if (!seen.has(path)) {
    if (seen.size >= MAX_ROUTES) return "other";
    seen.add(path);
  }
  return path;
}
