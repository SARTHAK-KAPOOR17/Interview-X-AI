import { NextRequest, NextResponse } from "next/server";
import { badRequest, handleAptitude } from "@/lib/aptitude/api";
import { loadQuestions, locateQuestion, pickAssessment, publicQuestion, topicNotes, topicQuestionIds } from "@/lib/aptitude/runtime";
import { APTITUDE_TOPICS, topicById } from "@/lib/aptitude/topics";

/** Public practice questions without their answers: one topic, a mixed section set, or a list of ids. */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  return handleAptitude("load aptitude questions", async () => {
    const topicId = params.get("topic");
    const section = params.get("section");
    const ids = params.get("ids");
    if (topicId) {
      if (!topicById(topicId)) return badRequest("This aptitude topic does not exist.", 404);
      const questions = await loadQuestions(topicQuestionIds(topicId));
      return NextResponse.json({ questions: questions.map(publicQuestion), notes: topicNotes(topicId) }, { headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=3600" } });
    }
    let selected: string[];
    if (section) {
      const topicIds = APTITUDE_TOPICS.filter((topic) => topic.section === section).map((topic) => topic.id);
      if (!topicIds.length) return badRequest("Choose a valid aptitude section.");
      selected = pickAssessment({ topicIds, minutes: 60, level: "balanced", pace: 1, seed: Number(params.get("seed")) || Date.now() });
    } else if (ids) {
      selected = [...new Set(ids.split(",").slice(0, 200))].filter((id) => locateQuestion(id));
    } else return badRequest("Choose a topic, a section or a list of questions.");
    return NextResponse.json({ questions: (await loadQuestions(selected)).map(publicQuestion), notes: [] }, { headers: { "Cache-Control": "no-store" } });
  });
}
