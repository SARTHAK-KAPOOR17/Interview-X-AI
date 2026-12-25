import { NextRequest, NextResponse } from "next/server";
import { generateInterviewPlanWithGemini, PlannerInput, InterviewPlan } from "@/lib/planning/planner-engine";
import { ROLE_COMPETENCY_MAPS } from "@/lib/planning/competency-maps";
import { createClient } from "@/lib/supabase/server";
import { GeminiService } from "@/lib/gemini";
import { addressOf, limited } from "@/lib/resilience/rate-limit";

function safeString(value: unknown, maxLength: number, fallback: string) {
  return typeof value === "string" && value.trim() ? value.trim().slice(0, maxLength) : fallback;
}

export async function POST(request: NextRequest) {
  const tooMany = await limited("interview-plan", addressOf(request), "Too many interview plans.");
  if (tooMany) return tooMany;
  try {
    const contentLength = Number(request.headers.get("content-length") || "0");
    if (contentLength > 20_000) return NextResponse.json({ error: "Request body is too large." }, { status: 413 });
    const body: unknown = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
    }

    const { candidateResume, jobRoleId, experienceLevelId, salaryBandId, difficulty, durationMinutes, interviewMode } = body as Record<string, unknown>;

    // Validate duration
    const validDurations = [20, 30, 40, 45, 50, 60];
    const duration = Number(durationMinutes) as 20 | 30 | 40 | 45 | 50 | 60;

    if (!validDurations.includes(duration)) {
      return NextResponse.json(
        { error: `Invalid duration: ${durationMinutes}. Must be one of 20, 30, 40, 45, 50, or 60 minutes.` },
        { status: 400 }
      );
    }

    if (typeof jobRoleId !== "string" || !ROLE_COMPETENCY_MAPS[jobRoleId]) {
      return NextResponse.json(
        { error: "A supported jobRoleId is required." },
        { status: 400 }
      );
    }

    const resumeInput = candidateResume && typeof candidateResume === "object" && !Array.isArray(candidateResume)
      ? candidateResume as Record<string, unknown>
      : {};
    const resume: PlannerInput["candidateResume"] = {
      candidateName: safeString(resumeInput.candidateName, 80, "Candidate"),
      currentRole: safeString(resumeInput.currentRole, 120, ""),
      yearsExperience: Math.max(0, Math.min(60, Number(resumeInput.yearsExperience) || 0)),
      topSkills: Array.isArray(resumeInput.topSkills)
        ? resumeInput.topSkills.filter((skill): skill is string => typeof skill === "string").slice(0, 20).map((skill) => skill.slice(0, 60))
        : [],
      summary: safeString(resumeInput.summary, 1500, ""),
      fileName: safeString(resumeInput.fileName, 120, ""),
    };
    const input: PlannerInput = {
      candidateResume: resume,
      jobRoleId: jobRoleId,
      experienceLevelId: safeString(experienceLevelId, 80, "entry-mid"),
      salaryBandId: safeString(salaryBandId, 40, "pkg-180"),
      difficulty: difficulty === "Advanced" || difficulty === "Extreme" || difficulty === "Principal" ? difficulty : "Standard",
      durationMinutes: duration,
      interviewMode: interviewMode === "system-design" ? "system-design" : "technical",
    };

    // Generate plan using Gemini with mathematical enforcement
    const plan: InterviewPlan = await generateInterviewPlanWithGemini(input);
    const candidatePlan: InterviewPlan = {
      ...plan,
      rounds: plan.rounds.map((round) => ({
        ...round,
        evaluationRubrics: [],
        questions: round.questions.map((question) => ({ ...question, hints: "", expectedKeyPoints: [], followUpQuestions: undefined })),
      })),
    };

    // Mathematical verification check
    const totalDuration = plan.rounds.reduce((acc, r) => acc + r.duration, 0);
    if (totalDuration !== duration) {
      return NextResponse.json(
        {
          error: `Plan generation failed mathematical duration equality check. Expected ${duration} mins, got ${totalDuration} mins.`,
        },
        { status: 500 }
      );
    }

    // Attempt saving to Supabase if configured and user is logged in
    try {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        // Save config with plan
        await supabase.from("interview_configs").insert({
          user_id: user.id,
          role_id: jobRoleId,
          experience_id: input.experienceLevelId,
          salary_id: input.salaryBandId,
          duration_minutes: duration,
          panel_manifest: plan,
        });
      }
    } catch {
      // Ignore database save failure if in demo or offline mode
    }

    return NextResponse.json({
      success: true,
      plan: candidatePlan,
      meta: {
        roleName: ROLE_COMPETENCY_MAPS[jobRoleId]?.name || jobRoleId,
        totalDurationMinutes: duration,
        roundsCount: plan.rounds.length,
        isMathematicallyExact: true,
      },
    });
  } catch (error) {
    const safe = GeminiService.sanitizeError(error);
    return NextResponse.json(
      { error: safe.code === "GEMINI_ERROR" ? "Failed to generate interview plan." : safe.message },
      { status: safe.status >= 500 ? 502 : safe.status }
    );
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const roleId = searchParams.get("roleId");

  if (roleId && ROLE_COMPETENCY_MAPS[roleId]) {
    return NextResponse.json({
      competencyMap: ROLE_COMPETENCY_MAPS[roleId],
    });
  }

  return NextResponse.json({
    availableRoles: Object.keys(ROLE_COMPETENCY_MAPS).map((k) => ({
      id: k,
      name: ROLE_COMPETENCY_MAPS[k].name,
      track: ROLE_COMPETENCY_MAPS[k].track,
    })),
    supportedDurations: [20, 30, 40, 45, 50, 60],
  });
}
