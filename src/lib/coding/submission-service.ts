import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { CodingAssessment, CodingLanguage, CodingProblem } from "./types";

export async function loadCodingQuestion(sessionId: string, userId: string, questionIndex: unknown) {
  if (questionIndex !== 0 && questionIndex !== 1) throw new Error("A valid coding question index is required.");
  const { data, error } = await createAdminClient().from("coding_problems")
    .select("problem_id,problem")
    .eq("session_id", sessionId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) {
    console.error("[coding-problem-db] read failed", { table: "coding_problems", code: error.code || "unknown", message: error.message });
    throw new Error("Could not load the coding problem.");
  }
  if (!data?.problem) throw new Error("The coding assessment has not been prepared yet.");
  const record = data.problem as CodingAssessment | CodingProblem;
  const assessment = "questions" in record ? record as CodingAssessment : { assessmentId: data.problem_id as string, version: 1, totalDurationMinutes: 30, questions: [record as CodingProblem, record as CodingProblem] } as CodingAssessment;
  const question = assessment.questions[questionIndex];
  if (!question) throw new Error("The requested coding question does not exist.");
  return { problemId: data.problem_id as string, assessment, question };
}

export function selectLanguage(languages: CodingLanguage[], key: unknown) {
  if (typeof key !== "string") return null;
  return languages.find((language) => language.key === key) || null;
}
