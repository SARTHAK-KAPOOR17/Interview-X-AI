/**
 * What the pages have loaded from the server. Pages that need the same data share one request,
 * a page that is opened again shows what is known at once, and old data is renewed in the background.
 */
export class RequestError extends Error {
  readonly status: number;
  readonly code: string;
  constructor(message: string, status: number, code = "") { super(message); this.status = status; this.code = code; }
}
export interface Entry { value?: unknown; error?: Error; at: number; busy: boolean }

const FRESH_MS = 20_000;
export const EMPTY: Entry = { at: 0, busy: false };
const entries = new Map<string, Entry>(), flights = new Map<string, Promise<void>>(), listeners = new Set<() => void>();
let owner: string | null | undefined, generation = 0;

const put = (path: string, entry: Entry) => { entries.set(path, entry); listeners.forEach((tell) => tell()); };
export const peek = (path: string) => entries.get(path) || EMPTY;
export const subscribe = (tell: () => void) => { listeners.add(tell); return () => { listeners.delete(tell); }; };

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Reads JSON. A short outage is tried again twice, each time later and never at the same moment as everybody else. */
export async function getJson(path: string, headers?: Record<string, string>, pause = 400): Promise<unknown> {
  for (let attempt = 0; ; attempt++) {
    let response: Response | null = null;
    try { response = await fetch(path, { cache: "no-store", credentials: "same-origin", headers }); } catch { /* No connection. */ }
    const body = response ? await response.json().catch(() => null) as { error?: unknown; code?: unknown } | null : null;
    if (response?.ok && body) return body;
    const code = typeof body?.code === "string" ? body.code : "";
    const passing = !response || [502, 503, 504].includes(response.status) && !code.endsWith("not_configured");
    if (!passing || attempt === 2) throw new RequestError(!response ? "Could not reach the server. Check your connection and try again." : typeof body?.error === "string" ? body.error : `The request failed (${response.status}). Try again in a moment.`, response?.status || 0, code);
    await wait(pause * 2 ** attempt * (0.5 + Math.random()));
  }
}

/** Loads a path unless it is on its way already or was loaded a moment ago. */
export function load(path: string, options: { force?: boolean; get?: (path: string) => Promise<unknown> } = {}): Promise<void> {
  const flying = flights.get(path);
  if (flying) return flying;
  const known = peek(path);
  if (!options.force && known.value !== undefined && Date.now() - known.at < FRESH_MS) return Promise.resolve();
  const mine = generation;
  put(path, { ...known, busy: true });
  const flight = (options.get || getJson)(path).then(
    (value): Entry => ({ value, at: Date.now(), busy: false }),
    // What is already on the screen is better than an error page.
    (cause: unknown): Entry => ({ value: cause instanceof RequestError && cause.status === 401 ? undefined : known.value, error: cause instanceof Error ? cause : new Error("Something went wrong. Try again in a moment."), at: 0, busy: false }),
  ).then((entry) => { if (mine === generation) { flights.delete(path); put(path, entry); } });
  flights.set(path, flight);
  return flight;
}

/** Something changed on the server: data under this path is loaded again the next time it is needed. */
export function expire(start: string) {
  for (const [path, entry] of entries) if (path.startsWith(start)) entries.set(path, { ...entry, at: 0 });
}

/** Another person signed in, or nobody is signed in any more: nothing of the last person may stay. */
export function belongsTo(person: string | null) {
  if (owner === person) return;
  const first = owner === undefined;
  owner = person;
  if (first) return;
  generation++; entries.clear(); flights.clear();
  listeners.forEach((tell) => tell());
}
