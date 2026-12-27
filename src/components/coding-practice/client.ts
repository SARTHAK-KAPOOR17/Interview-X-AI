import type { Json, Level, ValueType } from "@/lib/coding-practice/types";

export class ApiError extends Error { constructor(message: string, readonly status: number) { super(message); } }
export async function api<T>(path: string, options: { method?: string; body?: unknown; signal?: AbortSignal; cached?: boolean } = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/coding-practice/${path}`, { signal: options.signal, cache: options.cached ? "default" : "no-store", method: options.method || (options.body === undefined ? "GET" : "POST"), ...(options.body === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(options.body) }) });
  } catch (cause) { if (options.signal?.aborted) throw cause; throw new ApiError("Could not reach the server. Check your connection and retry.", 0); }
  const value = await response.json().catch(() => null);
  if (!response.ok || !value) throw new ApiError(value?.error || `The request failed (${response.status}). Retry in a moment.`, response.status);
  return value as T;
}
export const messageOf = (cause: unknown) => cause instanceof Error ? cause.message : "Something went wrong. Retry in a moment.";

export const LEVEL_TEXT: Record<Level, string> = { Easy: "text-good", Medium: "text-warn", Hard: "text-bad" };
export const LEVEL_HEX: Record<Level, string> = { Easy: "var(--color-good)", Medium: "var(--color-warn)", Hard: "var(--color-bad)" };
export const STATUS_LABEL: Record<string, string> = { accepted: "Accepted", wrong_answer: "Wrong answer", compile_error: "Does not compile", runtime_error: "Runtime error", time_limit: "Too slow", memory_limit: "Too much memory", provider_error: "Not checked" };
export const clock = (seconds: number) => { const s = Math.max(0, Math.floor(seconds)); const rest = `${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; return s >= 3600 ? `${Math.floor(s / 3600)}:${rest}` : rest; };

export const show = (value: Json | undefined) => value === undefined ? "nothing" : JSON.stringify(value).replace(/,(?=[^\s])/g, ", ");
/** Checks a custom value against its parameter type. Returns null when it does not fit. */
export function parseValue(text: string, type: ValueType): { value: Json } | null {
  let value: Json;
  try { value = JSON.parse(text) as Json; } catch { return null; }
  const fits = (v: Json, t: string): boolean => t.endsWith("[]") ? Array.isArray(v) && v.every((x) => fits(x, t.slice(0, -2))) : t === "list" ? fits(v, "int[]") : t === "tree" ? Array.isArray(v) && v.every((x) => x === null || Number.isInteger(x)) : t === "int" ? Number.isInteger(v) : t === "double" ? typeof v === "number" : t === "bool" ? typeof v === "boolean" : typeof v === "string";
  return fits(value, type) ? { value } : null;
}
