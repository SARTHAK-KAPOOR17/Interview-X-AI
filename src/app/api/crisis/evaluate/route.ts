import { NextRequest, NextResponse } from "next/server";
import { readCrisisSubmission } from "@/lib/crisis/crisis-submission";
import { CrisisEvaluator } from "@/lib/crisis/crisis-evaluator";
import { createClient } from "@/lib/supabase/server";
import { addressOf, limited } from "@/lib/resilience/rate-limit";

export async function POST(request: NextRequest) {
  const tooMany = await limited("crisis-evaluate", addressOf(request), "Too many evaluations.");
  if (tooMany) return tooMany;
  try {
    const body = readCrisisSubmission(await request.json());
    if (!body) return NextResponse.json({ error: "A known scenario is required." }, { status: 400 });

    const evaluation = await CrisisEvaluator.evaluate(body);

    // Persist to Supabase if available
    try {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        // Find latest interview record
        const { data: interview } = await supabase
          .from("interviews")
          .select("id")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(1)
          .single();

        if (interview) {
          await supabase.from("crisis_scenarios").insert({
            interview_id: interview.id,
            incident_title: evaluation.scenarioTitle,
            severity: "P0",
            initial_error_rate: 38.6,
            initial_latency_ms: 1420,
            resolved: evaluation.resolved,
            mitigation_time_seconds: evaluation.mitigationTimeSec,
            actions_taken: body.mitigationActions,
            terminal_log_history: body.terminalCommandHistory,
          });
        }
      }
    } catch (dbErr) {
      console.warn("Supabase crisis scenario persistence notice:", dbErr);
    }

    return NextResponse.json({
      success: true,
      evaluation,
    });
  } catch (error) {
    if (error instanceof SyntaxError) return NextResponse.json({ error: "The request was not valid JSON." }, { status: 400 });
    console.error("[api/crisis/evaluate] failed", { message: error instanceof Error ? error.message : "unknown" });
    return NextResponse.json({ error: "Could not evaluate this incident. Retry in a moment." }, { status: 500 });
  }
}
