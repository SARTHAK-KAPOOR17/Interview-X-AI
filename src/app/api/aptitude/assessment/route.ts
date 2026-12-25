import { NextRequest } from "next/server";
import { badRequest, handleAptitude, isUuid, readBody, sendResult } from "@/lib/aptitude/api";
import { getActiveAssessment, getAssessment, startAssessment } from "@/lib/aptitude/assessment-service";
import type { AssessmentLevel } from "@/lib/aptitude/assessment-math";
import { topicById } from "@/lib/aptitude/topics";
import { requirePracticeUser } from "@/lib/coding-practice/auth";

/** The test in progress, or one finished test with ?id=. */
export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("id");
  return handleAptitude("load your timed assessment", async () => {
    const { user } = await requirePracticeUser();
    if (id && !isUuid(id)) return badRequest("A valid assessment ID is required.");
    return sendResult(id ? await getAssessment(user.id, id) : await getActiveAssessment(user.id));
  });
}

export async function POST(request: NextRequest) {
  return handleAptitude("start your timed assessment", async () => {
    const { user } = await requirePracticeUser();
    const input = await readBody(request);
    const topicIds = Array.isArray(input.topicIds) ? [...new Set(input.topicIds)].filter((id): id is string => typeof id === "string" && Boolean(topicById(id))) : [];
    const minutes = Number(input.minutes);
    const pace = Number(input.pace ?? 1);
    if (!topicIds.length) return badRequest("Choose at least one topic.");
    if (!Number.isInteger(minutes) || minutes < 5 || minutes > 180) return badRequest("Choose a time from 5 to 180 minutes.");
    if (!["easy", "balanced", "hard"].includes(String(input.level))) return badRequest("Choose a difficulty.");
    if (!(pace >= 0.6 && pace <= 1.5)) return badRequest("Choose a valid pace.");
    return sendResult(await startAssessment(user.id, { topicIds, minutes, level: input.level as AssessmentLevel, pace }, input.replaceActive === true));
  });
}
