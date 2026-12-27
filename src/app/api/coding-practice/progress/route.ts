import { connection, type NextRequest } from "next/server";
import { handle, reply } from "@/lib/coding-practice/api";
import { requirePracticeReader } from "@/lib/coding-practice/auth";
import { catalogItem } from "@/lib/coding-practice/catalog";
import { practiceDatabaseError } from "@/lib/coding-practice/database-errors";
import { profileFromTotals, totalsFromRows, type PracticeProfileRow, type PracticeTotals } from "@/lib/coding-practice/runtime";
import { logEvent } from "@/lib/observability/log";
import { createReplicaClient } from "@/lib/supabase/replica";

const PAGE = 1000;
export async function GET(request: NextRequest) {
  await connection();
  return handle("load your progress", async () => {
    const { user, admin: main } = await requirePracticeReader(), admin = createReplicaClient() ?? main;
    let timeZone = request.nextUrl.searchParams.get("timezone") || "UTC";
    try { new Intl.DateTimeFormat("en", { timeZone }); } catch { timeZone = "UTC"; }
    // The database adds up the submissions, so the answer stays small however many there are.
    const added = await admin.rpc("coding_practice_totals", { p_user_id: user.id, p_time_zone: timeZone });
    let totals = added.data as PracticeTotals | null;
    if (added.error || !totals) {
      logEvent("practice_totals_fallback", { code: added.error?.code }, "warn");
      const rows: PracticeProfileRow[] = [];
      for (let page = 0; page < 10; page++) {
        const { data, error } = await admin.from("coding_practice_submissions").select("submission_id,problem_slug,submission_status,created_at,language").eq("user_id", user.id).order("created_at", { ascending: false }).range(page * PAGE, page * PAGE + PAGE - 1);
        if (error) return practiceDatabaseError("coding-practice/progress", "coding_practice_submissions", "read your progress", error);
        rows.push(...data);
        if (data.length < PAGE) break;
      }
      totals = totalsFromRows(rows, timeZone);
    }
    const { solved, attempted } = totals, done = new Set(solved);
    const solvedByDifficulty: Record<string, number> = { Easy: 0, Medium: 0, Hard: 0 };
    for (const slug of solved) { const item = catalogItem(slug); if (item) solvedByDifficulty[item.level]++; }
    return reply({ ...profileFromTotals(totals, new Date(), timeZone), solvedByDifficulty, solved, tried: attempted.filter((slug) => !done.has(slug)) });
  });
}
