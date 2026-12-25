import type { CaseOutput, Json, SubmissionStatus, ValueType } from "./types";

function same(a: unknown, b: unknown, loose: boolean): boolean {
  if (typeof a === "number" && typeof b === "number") return a === b || (loose && Math.abs(a - b) <= 1e-5 * Math.max(1, Math.abs(a), Math.abs(b)));
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((v, i) => same(v, b[i], loose));
  return a === b;
}
const ordered = (list: unknown[]) => list.map((v) => [JSON.stringify(v), v] as const).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)).map(([, v]) => v);

/** Compares an answer with the expected one, following the order rules of the problem. */
export function sameAnswer(problem: { result: ValueType; any?: "outer" | "deep" }, expected: Json, actual: unknown): boolean {
  if (problem.any && Array.isArray(expected) && Array.isArray(actual)) {
    const clean = (list: unknown[]) => ordered(problem.any === "deep" ? list.map((v) => (Array.isArray(v) ? ordered(v) : v)) : list);
    return same(clean(expected), clean(actual), problem.result === "double");
  }
  return same(expected, actual, problem.result.startsWith("double"));
}

export function statusOf(outputs: Array<CaseOutput & { passed: boolean }>): SubmissionStatus {
  const failed = outputs.find((item) => !item.passed);
  if (!failed) return "accepted";
  return failed.timedOut ? "time_limit" : failed.error ? "runtime_error" : "wrong_answer";
}
