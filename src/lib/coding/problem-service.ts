import "server-only";
import { createHash } from "node:crypto";
import { createCodingAssessment } from "@/lib/coding/problem-bank";
import { executeTestCases } from "@/lib/coding/judge0";
import type { AuthoritativeInterviewSession } from "@/lib/interview-engine/session-manager";
import type { CodingAssessment, CodingLanguage, CodingProblem } from "./types";

const runnerValidationCache = new Map<string, { valid: boolean; expiresAt: number }>();
const runnerValidationInFlight = new Map<string, Promise<boolean>>();

// These are local template keys only. Their sentinel IDs are never sent to
// Judge0 or to the browser; live IDs always come from /api/coding/languages.
export const TEMPLATE_CODING_LANGUAGES: CodingLanguage[] = [
  { key: "c", label: "C", judge0Id: -1, editorLanguage: "c" },
  { key: "cpp", label: "C++", judge0Id: -1, editorLanguage: "cpp" },
  { key: "java", label: "Java", judge0Id: -1, editorLanguage: "java" },
  { key: "javascript", label: "JavaScript (Node.js)", judge0Id: -1, editorLanguage: "javascript" },
  { key: "python", label: "Python 3", judge0Id: -1, editorLanguage: "python" },
  { key: "typescript", label: "TypeScript", judge0Id: -1, editorLanguage: "typescript" },
];

function isProblem(value: unknown): value is CodingProblem {
  if (!value || typeof value !== "object") return false;
  const problem = value as Partial<CodingProblem>;
  return typeof problem.title === "string" &&
    typeof problem.description === "string" &&
    Array.isArray(problem.publicTests) &&
    Array.isArray(problem.hiddenTests) &&
    !!problem.starterCode && typeof problem.starterCode === "object" &&
    !!problem.executionHarnesses && typeof problem.executionHarnesses === "object";
}

function isAssessment(value: unknown): value is CodingAssessment {
  if (!value || typeof value !== "object") return false;
  const assessment = value as Partial<CodingAssessment>;
  return typeof assessment.assessmentId === "string" &&
    assessment.version === 1 && assessment.totalDurationMinutes === 30 &&
    Array.isArray(assessment.questions) && assessment.questions.length === 2 &&
    assessment.questions.every(isProblem);
}

/**
 * Creates the fixed, local two-question assessment. Do not call Judge0 here:
 * problem loading must not wait for every language and every test case to run.
 * The candidate's selected runner is exercised by the real Run/Submit routes.
 */
export function buildCodingAssessment(
  session: AuthoritativeInterviewSession,
  languages: CodingLanguage[],
  legacyQuestion?: CodingProblem,
  stableAssessmentId?: string,
): CodingAssessment {
  const { assessment } = createCodingAssessment(session, languages);
  if (legacyQuestion) assessment.questions[0] = legacyQuestion;
  if (stableAssessmentId) {
    assessment.assessmentId = stableAssessmentId;
    assessment.questions.forEach((question, index) => {
      const bytes = createHash("sha1").update(`${stableAssessmentId}:coding-question:${index}`).digest().subarray(0, 16);
      bytes[6] = (bytes[6] & 0x0f) | 0x50;
      bytes[8] = (bytes[8] & 0x3f) | 0x80;
      const hex = bytes.toString("hex");
      question.problemId = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
    });
  }

  const supported = new Set(languages
    .filter((language) => assessment.questions.every((question) =>
      typeof question.starterCode[language.key] === "string" &&
      typeof question.executionHarnesses[language.key] === "string" &&
      question.executionHarnesses[language.key]!.split("{{CANDIDATE_CODE}}").length === 2))
    .map((language) => language.key));

  if (!supported.size) throw new Error("Judge0 is available, but no discovered language has runners for both interview questions.");
  for (const question of assessment.questions) {
    for (const key of Object.keys(question.starterCode) as CodingLanguage["key"][]) {
      if (supported.has(key)) continue;
      delete question.starterCode[key];
      delete question.executionHarnesses[key];
    }
  }
  return assessment;
}

/** Verify just the selected language and question with one public smoke case. */
export async function validateSelectedCodingRunner(
  session: AuthoritativeInterviewSession,
  question: CodingProblem,
  language: CodingLanguage,
  questionIndex: 0 | 1,
): Promise<{ valid: boolean; cached: boolean; skipped: boolean }> {
  const { assessment: templates, validationSolutions } = createCodingAssessment(session, [language]);
  const template = templates.questions[questionIndex];
  const solution = validationSolutions[questionIndex][language.key];
  const harness = question.executionHarnesses[language.key];
  const test = question.publicTests[0];
  // Older custom/Gemini problem records may use their own harness. Their runner
  // is checked by actual Run Code execution instead of comparing against a template.
  if (!template || !solution || !harness || !test ||
      question.title !== template.title || harness !== template.executionHarnesses[language.key]) {
    return { valid: true, cached: false, skipped: true };
  }

  const key = createHash("sha256")
    .update([language.judge0Id, question.title, harness, solution, test.input, test.expectedOutput].join("\n"))
    .digest("hex");
  const now = Date.now();
  const cached = runnerValidationCache.get(key);
  if (cached && cached.expiresAt > now) return { valid: cached.valid, cached: true, skipped: false };
  if (cached) runnerValidationCache.delete(key);

  let validation = runnerValidationInFlight.get(key);
  if (!validation) {
    validation = executeTestCases(language, solution, harness, [test], 3, false, 1).then((results) => {
      const result = results[0];
      if (!result || result.status === "Provider Error" || result.status.includes("Provider Timeout")) {
        throw new Error("Judge0 did not complete the selected runner check.");
      }
      const valid = result.status === "Accepted" && result.passed;
      // Cache deterministic compile/wrong-answer outcomes briefly; do not cache
      // service errors. The cache key fingerprints compiler ID, source and harness.
      if (runnerValidationCache.size >= 100) runnerValidationCache.delete(runnerValidationCache.keys().next().value!);
      runnerValidationCache.set(key, { valid, expiresAt: Date.now() + (valid ? 5 * 60_000 : 30_000) });
      return valid;
    }).finally(() => runnerValidationInFlight.delete(key));
    runnerValidationInFlight.set(key, validation);
  }
  return { valid: await validation, cached: false, skipped: false };
}

export function isStoredCodingAssessment(value: unknown): value is CodingAssessment {
  return isAssessment(value);
}

export function problemForCandidate(problem: CodingProblem): Omit<CodingProblem, "hiddenTests" | "executionHarnesses"> {
  const { hiddenTests, executionHarnesses, ...candidateProblem } = problem;
  void hiddenTests;
  void executionHarnesses;
  return candidateProblem;
}
