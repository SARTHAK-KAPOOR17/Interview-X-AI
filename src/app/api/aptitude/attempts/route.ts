import { NextRequest, NextResponse } from "next/server";
import { badRequest, handleAptitude, isUuid, noStore, readBody } from "@/lib/aptitude/api";
import { aptitudeDatabaseError } from "@/lib/aptitude/database-errors";
import { loadQuestion, storedSection } from "@/lib/aptitude/runtime";
import { topicById } from "@/lib/aptitude/topics";
import { requirePracticeUser } from "@/lib/coding-practice/auth";

/** Saves one practice attempt. The server decides whether it was correct. */
export async function POST(request: NextRequest) {
  return handleAptitude("save your practice attempt", async () => {
    const { user, admin } = await requirePracticeUser();
    const input = await readBody(request);
    const question = typeof input.questionId === "string" ? await loadQuestion(input.questionId) : null;
    if (!question) return badRequest("This aptitude question is not available.", 404);
    const selected = Number(input.selectedOption);
    if (!Number.isInteger(input.selectedOption) || selected < 0 || selected > 3) return badRequest("Choose one of the four answer options.");
    if (!isUuid(input.requestId)) return badRequest("A valid attempt request ID is required.");
    const topic = topicById(question.topicId)!;
    const { error } = await admin.from("aptitude_attempts").insert({
      request_id: input.requestId, user_id: user.id, question_id: question.id, section: storedSection(topic.section), topic: topic.name,
      difficulty: question.difficulty, selected_option: selected, is_correct: selected === question.correctOption,
      time_spent_ms: Math.round(Math.max(0, Math.min(3_600_000, Number(input.timeSpentMs) || 0))),
    });
    // 23505: a retry of an attempt that was already saved.
    if (error && error.code !== "23505") return aptitudeDatabaseError("aptitude_attempts", "save an attempt", error);
    return NextResponse.json({ saved: true }, noStore);
  });
}
