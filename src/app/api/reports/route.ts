import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { readerId } from "@/lib/supabase/reader";
import { createClient, isServerSupabaseConfigured } from "@/lib/supabase/server";
import { isInterviewPersistenceConfigured } from "@/lib/interview-engine/session-manager";
import { summarizeReports, toInterviewReport, type SessionRow } from "@/lib/reports/report-data";

export async function GET() {
  try {
    if (!isServerSupabaseConfigured()) {
      return NextResponse.json({
        success: false,
        code: "database_not_configured",
        error: "Supabase is not configured for this application.",
        reports: [],
        summary: summarizeReports([]),
        persistenceAvailable: false,
      }, { status: 503, headers: { "Cache-Control": "no-store" } });
    }
    const supabase = await createClient();
    const userId = await readerId(supabase);
    if (!userId) return NextResponse.json({ code: "not_authenticated", error: "Sign in to view your interview history." }, { status: 401, headers: { "Cache-Control": "no-store" } });
    if (!isInterviewPersistenceConfigured()) {
      return NextResponse.json({
        success: true,
        code: "storage_not_configured",
        reports: [],
        summary: summarizeReports([]),
        persistenceAvailable: false,
      }, { headers: { "Cache-Control": "no-store" } });
    }
    const { data, error } = await createAdminClient()
      .from("interview_engine_sessions")
      .select("session_id,user_id,interview_type,source_label,status,started_at,updated_at,session_state")
      .eq("user_id", userId)
      .eq("status", "completed")
      .order("started_at", { ascending: false });
    if (error) {
      // Log only the database error code; avoid candidate data or credentials.
      console.error("[api/reports] Interview history query failed", { code: error.code || "unknown" });
      return NextResponse.json({ code: "database_error", error: "The interview history database request failed." }, { status: 503, headers: { "Cache-Control": "no-store" } });
    }
    // The conversations can be long and no list shows them. A single report has its conversation.
    const reports = (data || []).map((row) => ({ ...toInterviewReport(row as SessionRow), turns: [] }));
    return NextResponse.json({ success: true, code: reports.length ? "history_loaded" : "no_history", reports, summary: summarizeReports(reports), persistenceAvailable: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[api/reports] Interview history API failed", { name: error instanceof Error ? error.name : "UnknownError" });
    return NextResponse.json({ code: "api_error", error: "The interview history service could not complete the request." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
