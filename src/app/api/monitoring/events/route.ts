import { connection, NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireOwnedInterviewSession, CodingRequestError } from "@/lib/coding/session-auth";

const eventTypes = new Set(["face_no_face", "face_multiple", "head_movement", "head_turned_away", "camera_disconnected", "camera_unavailable"]);

function safeError(error: unknown) {
  const value = error as { code?: string; message?: string };
  return { code: value?.code || "unknown", message: value?.message || "Unknown database error." };
}

/** The optional history table has not been created in this Supabase project yet. */
function tableIsMissing(error: { code?: string }) {
  return error.code === "PGRST205" || error.code === "42P01";
}

export async function GET(request: NextRequest) {
  await connection();
  try {
    const sessionId = request.nextUrl.searchParams.get("sessionId");
    // The room loads history before the interview starts, so any owned session may read it.
    const { userId } = await requireOwnedInterviewSession(request, sessionId, { allowInactive: true });
    const { data, error } = await createAdminClient().from("interview_monitoring_events")
      .select("event_id,session_id,event_type,elapsed_seconds,confidence,candidate_note,created_at")
      .eq("session_id", sessionId!).eq("user_id", userId).order("created_at", { ascending: true }).limit(500);
    if (error && tableIsMissing(error)) return NextResponse.json({ success: true, sessionId, events: [], historySaved: false }, { headers: { "Cache-Control": "no-store" } });
    if (error) {
      const diagnostic = safeError(error);
      console.error("[monitoring] event history query failed", { table: "interview_monitoring_events", operation: "select", ...diagnostic });
      return NextResponse.json({ error: "Monitoring history could not be loaded. Apply the interview monitoring migration if this table is missing." }, { status: 503 });
    }
    return NextResponse.json({ success: true, sessionId, events: data || [], notice: "Monitoring events are observational only and do not affect interview scores." }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof CodingRequestError) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error("[monitoring] event history request failed", { message: error instanceof Error ? error.message : "Unknown failure" });
    return NextResponse.json({ error: "Monitoring history could not be loaded." }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  await connection();
  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Invalid monitoring event." }, { status: 400 });
    const input = body as Record<string, unknown>;
    const { session, userId } = await requireOwnedInterviewSession(request, input.sessionId);
    const sessionId = session.sessionId;
    const admin = createAdminClient();

    if (input.action === "add_explanation") {
      if (typeof input.eventId !== "string" || !/^[0-9a-f-]{36}$/i.test(input.eventId) || typeof input.explanation !== "string" || !input.explanation.trim() || input.explanation.length > 500) {
        return NextResponse.json({ error: "Provide an event ID and a note of at most 500 characters." }, { status: 400 });
      }
      const { data, error } = await admin.from("interview_monitoring_events").update({ candidate_note: input.explanation.trim() })
        .eq("event_id", input.eventId).eq("session_id", sessionId).eq("user_id", userId).select("event_id,candidate_note").maybeSingle();
      if (error) {
        console.error("[monitoring] candidate note update failed", { table: "interview_monitoring_events", operation: "update", ...safeError(error) });
        return NextResponse.json({ error: "Could not save your monitoring note." }, { status: 503 });
      }
      if (!data) return NextResponse.json({ error: "Monitoring event was not found for this interview." }, { status: 404 });
      return NextResponse.json({ success: true, event: data });
    }

    if (typeof input.clientEventId !== "string" || !/^[0-9a-f-]{36}$/i.test(input.clientEventId)) return NextResponse.json({ error: "A valid event request ID is required." }, { status: 400 });
    if (typeof input.eventType !== "string" || !eventTypes.has(input.eventType)) return NextResponse.json({ error: "Unsupported monitoring event type." }, { status: 400 });
    const elapsedSeconds = Number(input.elapsedSeconds);
    if (!Number.isInteger(elapsedSeconds) || elapsedSeconds < 0 || elapsedSeconds > session.totalDurationMinutes * 60) return NextResponse.json({ error: "Invalid event time for this interview." }, { status: 400 });
    const confidence = input.confidence === null || input.confidence === undefined ? null : Number(input.confidence);
    if (confidence !== null && (!Number.isInteger(confidence) || confidence < 0 || confidence > 100)) return NextResponse.json({ error: "Confidence must be from 0 to 100." }, { status: 400 });

    const { data, error } = await admin.from("interview_monitoring_events").upsert({
      session_id: sessionId, user_id: userId, client_event_id: input.clientEventId,
      event_type: input.eventType, elapsed_seconds: elapsedSeconds, confidence,
    }, { onConflict: "session_id,client_event_id" }).select("event_id,session_id,event_type,elapsed_seconds,confidence,candidate_note,created_at").single();
    if (error && tableIsMissing(error)) {
      const event = { event_id: input.clientEventId, session_id: sessionId, event_type: input.eventType, elapsed_seconds: elapsedSeconds, confidence, candidate_note: null, created_at: new Date().toISOString() };
      return NextResponse.json({ success: true, event, historySaved: false });
    }
    if (error) {
      console.error("[monitoring] event insert failed", { table: "interview_monitoring_events", operation: "upsert", ...safeError(error) });
      return NextResponse.json({ error: "Could not save the monitoring event. Apply the interview monitoring migration if the table is missing." }, { status: 503 });
    }
    return NextResponse.json({ success: true, event: data, notice: "Recorded as an observational event only; this does not imply misconduct or change technical scores." }, { status: 201 });
  } catch (error) {
    if (error instanceof CodingRequestError) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error("[monitoring] event save failed", { message: error instanceof Error ? error.message : "Unknown failure" });
    return NextResponse.json({ error: "Could not save the monitoring event." }, { status: 503 });
  }
}
