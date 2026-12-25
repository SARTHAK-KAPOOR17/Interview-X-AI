import type { NextRequest } from "next/server";
import { CodingRequestError } from "@/lib/coding/session-auth";
import { handle, isUuid, refuse, reply } from "@/lib/coding-practice/api";
import { requirePracticeUser } from "@/lib/coding-practice/auth";
import { getProblem } from "@/lib/coding-practice/bank";
import { sameAnswer, statusOf } from "@/lib/coding-practice/compare";
import { practiceDatabaseError } from "@/lib/coding-practice/database-errors";
import { runOnServer } from "@/lib/coding-practice/server-run";
import { isBrowserLanguage } from "@/lib/coding-practice/starters";
import { addressOf, limited } from "@/lib/resilience/rate-limit";
import { unpackSlugs } from "@/lib/coding-practice/timed-rules";
import { isOver, TEST_FIELDS, TEST_TABLE, type TestRow } from "@/lib/coding-practice/timed-tests";
import type { CaseOutput, SubmissionStatus, SubmitResult } from "@/lib/coding-practice/types";

const TABLE = "coding_practice_submissions";
function readOutput(value: unknown): CaseOutput {
  const item = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  return { value: item.value as CaseOutput["value"], timedOut: item.timedOut === true, ms: typeof item.ms === "number" && Number.isFinite(item.ms) ? Math.max(0, item.ms) : null, ...(typeof item.error === "string" ? { error: item.error.slice(0, 2000) } : {}) };
}

/**
 * Checks a solution. For browser languages the page sends what the program returned for each case,
 * examples first and then the hidden ones, and the answers are compared here. The result is saved when somebody is signed in.
 */
export async function POST(request: NextRequest) {
  return handle("check the solution", async () => {
    if (Number(request.headers.get("content-length") || 0) > 2_000_000) return refuse("The program returned too much data.", 413);
    const body = await request.json() as Record<string, unknown>;
    const { slug, language, code, requestId, assessmentId } = body;
    if (typeof slug !== "string" || typeof language !== "string" || typeof code !== "string" || !code.trim() || code.length > 20_000) return refuse("Send a problem, a language and code of up to 20 KB.");
    if (!isUuid(requestId) || (assessmentId !== undefined && !isUuid(assessmentId))) return refuse("The submission is missing its ID. Reload the page and submit again.");
    const problem = await getProblem(slug);
    if (!problem) return refuse("Problem not found.", 404);
    const inBrowser = isBrowserLanguage(language);
    const account = await requirePracticeUser().catch((error: unknown) => { if (error instanceof CodingRequestError && error.status === 401 && inBrowser && !assessmentId) return null; throw error; });
    if (account && assessmentId) {
      const { data, error } = await account.admin.from(TEST_TABLE).select(TEST_FIELDS).eq("assessment_id", assessmentId).eq("user_id", account.user.id).maybeSingle();
      if (error) return practiceDatabaseError("coding-practice/submit", TEST_TABLE, "check the test", error);
      // Ten seconds of grace, so that a submission sent just before the end still counts.
      if (!data || data.status === "completed" || isOver(data as TestRow, 10_000) || !unpackSlugs(data.problem_slugs).includes(slug)) return refuse("This test is over, so the solution was not counted.", 409);
    }

    const tooMany = await limited("practice-submit", account?.user.id || addressOf(request), "You are submitting very often.");
    if (tooMany) return tooMany;

    const cases = [...problem.examples, ...problem.tests];
    let outputs: CaseOutput[]; let compileError = "";
    if (inBrowser) {
      if (typeof body.fatal === "string") { outputs = []; compileError = body.fatal.slice(0, 2000); }
      else if (Array.isArray(body.outputs) && body.outputs.length && body.outputs.length <= cases.length) outputs = body.outputs.map(readOutput);
      else return refuse("The program did not return any results. Run it again.");
    } else {
      const outcome = await runOnServer(problem, language, code, cases.map(([args]) => args));
      if ("unavailable" in outcome) return refuse(outcome.unavailable, 503);
      outputs = outcome.outputs; compileError = outcome.compileError || "";
    }
    const checked = cases.map(([args, expected], index) => {
      const output = outputs[index];
      return { index, args, expected, output, passed: Boolean(output && !output.error && output.value !== undefined && sameAnswer(problem, expected, output.value)) };
    });
    const firstBad = checked.find((item) => !item.passed);
    const status: SubmissionStatus = compileError ? "compile_error" : statusOf(checked.filter((item) => item.output).map((item) => ({ ...item.output, passed: item.passed })));
    // A run that stopped early without a failure is incomplete and must never count as solved.
    if (status === "accepted" && firstBad) return refuse("Some test results are missing. Submit again.");
    const passed = checked.filter((item) => item.passed).length;
    const times = outputs.map((output) => output.ms).filter((ms): ms is number => ms !== null);
    const runtimeMs = times.length ? Math.round(times.reduce((a, b) => a + b, 0)) : null;
    const result: SubmitResult = {
      status, passed, total: cases.length, runtimeMs, saved: false,
      ...(compileError ? { failure: { index: 0, args: cases[0][0], expected: cases[0][1], error: compileError } } : firstBad ? { failure: { index: firstBad.index, args: firstBad.args, expected: firstBad.expected, actual: firstBad.output?.value, error: firstBad.output?.error } } : {}),
    };
    if (!account) return reply({ ...result, note: "Sign in to save your progress." });

    const examples = checked.slice(0, problem.examples.length), hidden = checked.slice(problem.examples.length);
    const count = (list: typeof checked) => list.filter((item) => item.passed).length;
    const summary = (item: (typeof checked)[number]) => ({ index: item.index + 1, passed: item.passed, runtimeMs: item.output?.ms == null ? null : Math.round(item.output.ms) });
    const { error } = await account.admin.from(TABLE).insert({
      request_id: requestId, user_id: account.user.id, problem_slug: slug, language, submitted_code: code, submission_status: status,
      public_tests_passed: count(examples), public_tests_total: examples.length, hidden_tests_passed: count(hidden), hidden_tests_total: hidden.length,
      runtime_ms: runtimeMs, memory_kb: null, public_test_results: examples.map(summary), hidden_result_summary: hidden.map(summary), assessment_id: assessmentId ?? null,
    });
    // 23505: the same request arrived twice and is already saved.
    if (error && error.code !== "23505") { console.error("[coding-practice] save failed", { code: error.code, message: error.message }); return reply({ ...result, note: "Your solution was checked, but it could not be saved. Submit again to save it." }); }
    return reply({ ...result, saved: true });
  });
}
