import { after, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createReplicaClient } from "@/lib/supabase/replica";
import { readerId } from "@/lib/supabase/reader";
import { createClient, isServerSupabaseConfigured } from "@/lib/supabase/server";
import { isInterviewPersistenceConfigured } from "@/lib/interview-engine/session-manager";
import { summarizeReports, type InterviewReportRecord } from "@/lib/reports/report-data";
import { listReports, storeSummaries } from "@/lib/reports/report-store";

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
    let reports: InterviewReportRecord[];
    try {
      const found = await listReports(createReplicaClient() ?? createAdminClient(), userId);
      reports = found.reports;
      if (found.renew.length) after(() => storeSummaries(createAdminClient(), found.renew));
    } catch (error) {
      // Log only the database error code; avoid candidate data or credentials.
      console.error("[api/reports] Interview history query failed", { code: (error as { code?: string }).code || "unknown" });
      return NextResponse.json({ code: "database_error", error: "The interview history database request failed." }, { status: 503, headers: { "Cache-Control": "no-store" } });
    }
    return NextResponse.json({ success: true, code: reports.length ? "history_loaded" : "no_history", reports, summary: summarizeReports(reports), persistenceAvailable: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[api/reports] Interview history API failed", { name: error instanceof Error ? error.name : "UnknownError" });
    return NextResponse.json({ code: "api_error", error: "The interview history service could not complete the request." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
