import { connection, NextRequest, NextResponse } from "next/server";
import { requirePracticeReader, safeSlug } from "@/lib/coding-practice/auth";
import { CodingRequestError } from "@/lib/coding/session-auth";

export async function GET(request: NextRequest) {
  await connection();
  try {
    const { user, admin } = await requirePracticeReader();
    const slug = request.nextUrl.searchParams.get("slug");
    let query = admin.from("coding_practice_submissions").select("submission_id,problem_slug,language,submitted_code,submission_status,public_tests_passed,public_tests_total,hidden_tests_passed,hidden_tests_total,runtime_ms,memory_kb,public_test_results,hidden_result_summary,assessment_id,created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(100);
    if (slug) {
      if (!safeSlug(slug)) return NextResponse.json({ error: "Invalid problem." }, { status: 400 });
      query = query.eq("problem_slug", slug);
    }
    const { data, error } = await query;
    if (error) throw new Error(`Submission history query failed (${error.code || "db"}).`);
    return NextResponse.json({ submissions: data || [] }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof CodingRequestError) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error("[coding-practice/submissions] read failed", { message: error instanceof Error ? error.message : "unknown" });
    return NextResponse.json({ error: "Could not load your submissions." }, { status: 503 });
  }
}
