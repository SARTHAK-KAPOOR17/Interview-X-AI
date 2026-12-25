export type ValueType = "int" | "double" | "bool" | "string" | "int[]" | "bool[]" | "double[]" | "string[]" | "int[][]" | "string[][]" | "list" | "tree";
export type Level = "Easy" | "Medium" | "Hard";
export type Json = null | boolean | number | string | Json[];
export type Case = [args: Json[], expected: Json];

/** Cases the panel starts with, and the most a person can run at once. */
export const VISIBLE_CASES = 8;
export const MAX_CASES = 12;

/** What the page needs to show and run a problem. */
export interface PublicProblem {
  slug: string; title: string; level: Level; topics: string[]; statement: string; hint: string; time: string; space: string;
  name: string; params: Array<{ name: string; type: ValueType }>; result: ValueType;
  /** Order does not matter: "outer" for the list itself, "deep" for the lists inside it too. */
  any?: "outer" | "deep";
  constraints: string[]; why?: string; examples: Case[];
  /** More cases with answers for the Test cases panel, taken from the tests. */
  samples: Case[];
  /** Reference solution in JavaScript. Left out during a timed test. */
  solution?: string;
}
export interface BankProblem extends Omit<PublicProblem, "samples"> { tests: Case[]; solution: string }

/** One program result, before it is compared with the expected answer. */
export interface CaseOutput { value?: Json; error?: string; timedOut?: boolean; logs?: string; ms: number | null }
export type SubmissionStatus = "accepted" | "wrong_answer" | "compile_error" | "runtime_error" | "time_limit" | "memory_limit" | "provider_error";
export interface SubmitResult {
  status: SubmissionStatus; passed: number; total: number; runtimeMs: number | null; saved: boolean; note?: string;
  failure?: { index: number; args: Json[]; expected: Json; actual?: Json; error?: string };
}
export interface TimedTest {
  id: string; status: "in_progress" | "completed" | "expired"; minutes: number; startsAt: string; deadlineAt: string; completedAt: string | null;
  slugs: string[]; results: Record<string, { status: string; passed: number; total: number }>;
}
