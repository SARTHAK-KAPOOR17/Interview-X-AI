import { NextRequest, NextResponse } from "next/server";
import { InterviewSessionError, InterviewSessionManager, isInterviewPersistenceConfigured } from "@/lib/interview-engine/session-manager";
import { createLiveInterviewPlan, type PlannerInput } from "@/lib/planning/planner-engine";
import { ROLE_COMPETENCY_MAPS } from "@/lib/planning/competency-maps";
import { GeminiService } from "@/lib/gemini";
import { createClient, isServerSupabaseConfigured } from "@/lib/supabase/server";
import { ApiTiming } from "@/lib/observability/api-timing";
import { readResumeFacts } from "@/lib/resume/resume-text";
import { addressOf, limited } from "@/lib/resilience/rate-limit";

const allowedDurations = [20, 30, 40, 45, 50, 60] as const;

function safeString(value: unknown, max: number, fallback: string) {
  return typeof value === "string" && value.trim() ? value.trim().slice(0, max) : fallback;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export async function POST(request: NextRequest) {
  const timing = new ApiTiming("POST /api/interview/session");
  try {
    const address = addressOf(request);
    const tooMany = ["local", "127.0.0.1", "::1"].includes(address) ? null : await limited("interview-start", address, "Too many interview starts.");
    if (tooMany) return tooMany;
    const contentLength = Number(request.headers.get("content-length") || "0");
    if (contentLength > 20_000) return NextResponse.json({ error: "Request body is too large." }, { status: 413 });

    const body: unknown = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
    const input = body as Record<string, unknown>;
    const duration = Number(input.durationMinutes);
    if (!allowedDurations.includes(duration as (typeof allowedDurations)[number])) {
      return NextResponse.json({ error: "Duration must be 20, 30, 40, 45, 50, or 60 minutes." }, { status: 400 });
    }
    const roleId = safeString(input.jobRoleId, 80, "full-stack");
    const roleMap = ROLE_COMPETENCY_MAPS[roleId] ? roleId : "full-stack";
    const experienceLevelId = safeString(input.experienceLevelId, 80, "entry-mid");
    const salaryBandId = safeString(input.salaryBandId, 80, "pkg-180");
    const candidateInput = isRecord(input.candidateResume)
      ? input.candidateResume
      : {};
    const topSkills = Array.isArray(candidateInput.topSkills)
      ? candidateInput.topSkills.filter((skill): skill is string => typeof skill === "string").slice(0, 20).map((skill) => skill.slice(0, 60))
      : [];
    if (input.interviewType === "resume" && !topSkills.length) topSkills.push(...readResumeFacts(safeString(candidateInput.summary, 1500, "")).topSkills);
    const plannerInput: PlannerInput = {
      candidateResume: {
        candidateName: safeString(candidateInput.candidateName, 80, safeString(input.candidateName, 80, "Candidate")),
        currentRole: safeString(candidateInput.currentRole, 120, "Candidate"),
        yearsExperience: Math.max(0, Math.min(60, Number(candidateInput.yearsExperience) || 0)),
        topSkills,
        summary: safeString(candidateInput.summary, 1500, "Technical projects and experience"),
        projects: Array.isArray(candidateInput.projects)
          ? candidateInput.projects.filter(isRecord).slice(0, 8).map((p) => ({
              name: safeString(p.name, 80, "Project"),
              description: safeString(p.description, 300, ""),
              technologies: Array.isArray(p.technologies)
                ? p.technologies.filter((technology): technology is string => typeof technology === "string").slice(0, 10).map((technology) => safeString(technology, 40, ""))
                : [],
              outcomes: p.outcomes ? safeString(p.outcomes, 200, "") : undefined,
            }))
          : undefined,
        education: Array.isArray(candidateInput.education)
          ? candidateInput.education.filter((entry): entry is string => typeof entry === "string").slice(0, 5).map((entry) => safeString(entry, 100, ""))
          : undefined,
        fileName: safeString(candidateInput.fileName, 120, ""),
      },
      jobRoleId: roleMap,
      experienceLevelId,
      salaryBandId: safeString(input.targetPackage, 40, salaryBandId),
      difficulty: input.difficulty === "Advanced" || input.difficulty === "Extreme" || input.difficulty === "Principal"
        ? input.difficulty
        : "Standard",
      durationMinutes: duration as PlannerInput["durationMinutes"],
      interviewType: input.interviewType === "resume" ? "resume" : "role",
      interviewMode: input.interviewMode === "system-design" ? "system-design" : "technical",
      systemDesignScenarioId: typeof input.systemDesignScenarioId === "string" ? input.systemDesignScenarioId.slice(0, 80) : undefined,
    };
    let ownerUserId: string | null = null;
    let authResponse: NextResponse | null = null;
    await timing.measure("auth", async () => {
      if (isServerSupabaseConfigured() || isInterviewPersistenceConfigured()) {
        if (!isServerSupabaseConfigured()) {
          authResponse = NextResponse.json({ error: "Supabase authentication is not configured for interview persistence." }, { status: 503 });
          return;
        }
        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          authResponse = NextResponse.json({ error: "Sign in before starting an interview." }, { status: 401 });
          return;
        }
        ownerUserId = user.id;
      }
    });
    if (authResponse) return timing.finish(authResponse);
    const plan = await timing.measure("planning", () => createLiveInterviewPlan(plannerInput));
    plan.planMetadata.salaryBand = safeString(input.targetPackage, 40, salaryBandId);
    const interviewType = input.interviewType === "resume" ? "resume" : "role";
    const sourceLabel = interviewType === "resume"
      ? safeString(input.resumeFileName, 160, "Resume interview")
      : ROLE_COMPETENCY_MAPS[roleMap].name;
    const started = await timing.measure("session_persist", () => InterviewSessionManager.startSession({
      plan,
      candidateName: plannerInput.candidateResume.candidateName,
      roleTitle: ROLE_COMPETENCY_MAPS[roleMap].name,
      experienceLevel: experienceLevelId,
      ownerUserId,
      interviewType,
      sourceLabel,
    }));

    return timing.finish(NextResponse.json({ success: true, ...started, sessionId: started.session.sessionId, planningSource: plan.planMetadata.plannerSource, serverNow: Date.now() }, { headers: { "Cache-Control": "no-store" } }));
  } catch (error) {
    if (error instanceof InterviewSessionError) return timing.finish(NextResponse.json({ error: error.message }, { status: error.statusCode }));
    const safe = GeminiService.sanitizeError(error);
    return timing.finish(NextResponse.json({ error: safe.message }, { status: safe.status }));
  }
}
