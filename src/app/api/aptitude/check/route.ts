import { NextRequest, NextResponse } from "next/server";
import { badRequest, handleAptitude, noStore, readBody } from "@/lib/aptitude/api";
import { loadQuestion } from "@/lib/aptitude/runtime";

/** Checks one practice answer. It needs no sign-in and no database, so feedback is immediate. */
export async function POST(request: NextRequest) {
  return handleAptitude("check this answer", async () => {
    const { questionId } = await readBody(request);
    const question = typeof questionId === "string" ? await loadQuestion(questionId) : null;
    if (!question) return badRequest("This aptitude question is not available.", 404);
    return NextResponse.json({ correctOption: question.correctOption, explanation: question.explanation, solution: question.solution }, noStore);
  });
}
