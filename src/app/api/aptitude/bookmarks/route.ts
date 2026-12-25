import { NextRequest, NextResponse } from "next/server";
import { badRequest, handleAptitude, noStore, readBody } from "@/lib/aptitude/api";
import { aptitudeDatabaseError } from "@/lib/aptitude/database-errors";
import { locateQuestion } from "@/lib/aptitude/runtime";
import { requirePracticeUser } from "@/lib/coding-practice/auth";

export async function POST(request: NextRequest) {
  return handleAptitude("update the bookmark", async () => {
    const { user, admin } = await requirePracticeUser();
    const { questionId, bookmarked } = await readBody(request);
    if (typeof questionId !== "string" || !locateQuestion(questionId)) return badRequest("This aptitude question is not available.", 404);
    if (typeof bookmarked !== "boolean") return badRequest("Set bookmarked to true or false.");
    const table = admin.from("aptitude_bookmarks");
    const { error } = bookmarked
      ? await table.upsert({ user_id: user.id, question_id: questionId }, { onConflict: "user_id,question_id", ignoreDuplicates: true })
      : await table.delete().eq("user_id", user.id).eq("question_id", questionId);
    if (error) return aptitudeDatabaseError("aptitude_bookmarks", "update a bookmark", error);
    return NextResponse.json({ questionId, bookmarked }, noStore);
  });
}
