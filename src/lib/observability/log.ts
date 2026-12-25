/** One JSON line per event, so that a log service can search and count them. Never pass personal data or answers. */
export function logEvent(event: string, fields: Record<string, string | number | boolean | null | undefined>, level: "info" | "warn" | "error" = "info") {
  console[level](JSON.stringify({ event, at: new Date().toISOString(), ...fields }));
}
