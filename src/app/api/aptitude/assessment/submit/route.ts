import { NextRequest } from "next/server";
import { badRequest, handleAptitude, isUuid, readBody, sendResult } from "@/lib/aptitude/api";
import { submitAssessment } from "@/lib/aptitude/assessment-service";
import { requirePracticeUser } from "@/lib/coding-practice/auth";

export async function POST(request: NextRequest) {
  return handleAptitude("submit your timed assessment", async () => {
    const { user } = await requirePracticeUser();
    const input = await readBody(request);
    if (!isUuid(input.assessmentId)) return badRequest("A valid assessment ID is required.");
    return sendResult(await submitAssessment(user.id, input.assessmentId, input.answers, input.marked));
  });
}
