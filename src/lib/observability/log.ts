export type EventFields = Record<string, string | number | boolean | null | undefined>;
type Listener = (event: string, fields: EventFields) => void;
// Shared by all route bundles of one server.
const runtime = globalThis as typeof globalThis & { __interviewXOnEvent?: Listener };

/** Lets the metrics count events. Only one listener is kept. */
export function onEvent(listener: Listener) { runtime.__interviewXOnEvent = listener; }

/** One JSON line per event, so that a log service can search and count them. Never pass personal data or answers. */
export function logEvent(event: string, fields: EventFields, level: "info" | "warn" | "error" = "info") {
  console[level](JSON.stringify({ event, at: new Date().toISOString(), ...fields }));
  runtime.__interviewXOnEvent?.(event, fields);
}
