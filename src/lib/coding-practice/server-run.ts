import "server-only";
import { executeTestCases, getSupportedCodingLanguages } from "@/lib/coding/judge0";
import type { CodingCaseResult, CodingLanguageKey } from "@/lib/coding/types";
import { harnessFor, ownLines, type Shape } from "./native-runners";
import type { CaseOutput, Json } from "./types";

type Outcome = { outputs: CaseOutput[]; compileError?: string } | { unavailable: string };
const DOWN = "The code server for this language is not answering. JavaScript, TypeScript and Python run in your browser and still work.";

/** Runs a solution on Judge0, for languages that cannot run in the browser. */
export async function runOnServer(problem: Shape, key: string, code: string, cases: Json[][]): Promise<Outcome> {
  const harness = harnessFor(problem, key as CodingLanguageKey);
  if (!harness) return { unavailable: "This problem is not available in that language." };
  const language = await getSupportedCodingLanguages().then((list) => list.find((item) => item.key === key), () => null);
  if (!language) return { unavailable: DOWN };
  const run = (list: Json[][]): Promise<CodingCaseResult[]> => executeTestCases(language, code, harness, list.map((args) => ({ input: JSON.stringify(args), expectedOutput: "" })), 3, true, 4);
  // One case first: compile errors and server failures then cost a single request.
  const results = await run(cases.slice(0, 1));
  const failed = () => results.some((item) => /provider|harness/i.test(item.status));
  const unavailable = () => ({ unavailable: results.find((item) => /busy/i.test(item.error || ""))?.error || DOWN });
  if (failed()) return unavailable();
  if (/compilation/i.test(results[0].status)) return { outputs: [], compileError: ownLines(results[0].error || "The code did not compile.", harness, code) };
  if (cases.length > 1) results.push(...await run(cases.slice(1)));
  if (failed()) return unavailable();
  return { outputs: results.map((item): CaseOutput => {
    if (!/accepted|wrong answer/i.test(item.status)) return { error: ownLines(item.error || item.status, harness, code), timedOut: /time limit/i.test(item.status), ms: item.runtimeMs };
    try { return { value: JSON.parse(item.actualOutput || "") as Json, ms: item.runtimeMs }; }
    catch { return { error: `The program printed something other than its result: ${(item.actualOutput || "").slice(0, 200)}`, ms: item.runtimeMs }; }
  }) };
}
