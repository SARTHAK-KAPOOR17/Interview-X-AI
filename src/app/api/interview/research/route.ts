import { NextRequest, NextResponse } from "next/server";
import { InterviewSessionError, InterviewSessionManager } from "@/lib/interview-engine/session-manager";
import { firstLook } from "@/lib/research/links";
import { researchResume } from "@/lib/research/run";
import type { ResearchEvent } from "@/lib/research/types";
import { limited } from "@/lib/resilience/rate-limit";

export const maxDuration = 60;

type Run = { events: ResearchEvent[]; listeners: Set<(event: ResearchEvent | null) => void>; over: boolean };
/** Work in progress on this server. A second tab or a reload joins it and does not start it again. */
const runs = new Map<string, Run>();

/** Reads the resume of an interview and its links, and reports each step as one line of JSON. */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null) as { sessionId?: unknown } | null;
    const sessionId = typeof body?.sessionId === "string" ? body.sessionId : "";
    if (!sessionId) return NextResponse.json({ error: "A valid session is required." }, { status: 400 });
    const authorization = request.headers.get("authorization") || "", token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    const { activePlan } = await InterviewSessionManager.getAuthorizedInterviewerContext(sessionId, token);
    const { research } = activePlan, context = activePlan.planMetadata.candidateContext;
    if (!research || !context) return NextResponse.json({ error: "This interview has no resume." }, { status: 404 });
    // A scanned resume has no text of its own, so its summary is used.
    const resume = context.resumeText || [activePlan.planMetadata.candidateName, context.currentRole, context.summary, ...(context.projects || []).map((project) => `${project.name}: ${project.description || ""}`)].filter(Boolean).join("\n");

    let run = runs.get(sessionId);
    if (!run && research.status === "ready") {
      run = { over: true, listeners: new Set(), events: [{ type: "resume", ...firstLook(resume) }, ...research.sources.map((source) => ({ type: "source" as const, url: source.url, label: source.label, state: source.read ? "read" as const : "failed" as const, note: source.note })), { type: "ready", probes: research.probes.length, sources: research.sources.filter((source) => source.read).length }] };
    } else if (!run) {
      const tooMany = await limited("resume-research", sessionId, "The resume was read several times.");
      if (tooMany) return tooMany;
      run = runs.get(sessionId) || start(sessionId, token, resume, research.links);
    }
    return stream(run);
  } catch (error) {
    if (error instanceof InterviewSessionError) return NextResponse.json({ error: error.message }, { status: error.statusCode });
    console.error("[research] Could not start", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "The resume could not be read closely." }, { status: 503 });
  }
}

function start(sessionId: string, token: string, resume: string, links: Parameters<typeof researchResume>[1]): Run {
  const run: Run = { events: [], listeners: new Set(), over: false };
  runs.set(sessionId, run);
  const tell = (event: ResearchEvent) => { run.events.push(event); run.listeners.forEach((listener) => listener(event)); };
  // It goes on when the candidate starts early, so that the findings still reach the interview.
  void researchResume(resume, links, tell, AbortSignal.timeout(50_000))
    .then(async (result) => {
      if (!result.probes.length && !result.passages.length) throw new Error("Nothing was found.");
      await InterviewSessionManager.saveResearch(sessionId, token, result);
      tell({ type: "ready", probes: result.probes.length, sources: result.sources.filter((source) => source.read).length });
    })
    .catch((error: unknown) => {
      console.warn("[research] Not finished", error instanceof Error ? error.message.slice(0, 200) : "unknown");
      tell({ type: "failed", message: "The close reading did not finish. The interviewer still has your resume." });
    })
    .finally(() => { run.over = true; run.listeners.forEach((listener) => listener(null)); runs.delete(sessionId); });
  return run;
}

function stream(run: Run) {
  const encoder = new TextEncoder();
  let listener: ((event: ResearchEvent | null) => void) | undefined;
  return new Response(new ReadableStream<Uint8Array>({
    start(controller) {
      const send = (event: ResearchEvent) => controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      run.events.forEach(send);
      if (run.over) { controller.close(); return; }
      listener = (event) => { if (event) send(event); else controller.close(); };
      run.listeners.add(listener);
    },
    cancel() { if (listener) run.listeners.delete(listener); },
    // Nginx would otherwise hold the lines back until the end.
  }), { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" } });
}
