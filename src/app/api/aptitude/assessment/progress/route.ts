import { NextRequest, NextResponse } from "next/server";
import { badRequest, handleAptitude, isUuid, noStore, readBody, sendResult } from "@/lib/aptitude/api";
import { saveAssessmentProgress } from "@/lib/aptitude/assessment-service";
import { requirePracticeUser } from "@/lib/coding-practice/auth";

export async function POST(request: NextRequest) {
  return handleAptitude("save your answers", async () => {
    const { user } = await requirePracticeUser();
    const input = await readBody(request);
    if (!isUuid(input.assessmentId)) return badRequest("A valid assessment ID is required.");
    const result = await saveAssessmentProgress(user.id, input.assessmentId, input.answers, input.marked);
    return "saved" in result ? NextResponse.json({ saved: true }, noStore) : sendResult(result);
  });
}
