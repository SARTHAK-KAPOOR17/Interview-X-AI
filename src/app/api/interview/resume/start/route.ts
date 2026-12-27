import { after, NextRequest, NextResponse } from "next/server";
import { InterviewSessionError, InterviewSessionManager, isInterviewPersistenceConfigured } from "@/lib/interview-engine/session-manager";
import { createLiveInterviewPlan } from "@/lib/planning/planner-engine";
import { GeminiService } from "@/lib/gemini";
import { createClient, isServerSupabaseConfigured } from "@/lib/supabase/server";
import { limited } from "@/lib/resilience/rate-limit";
import { isResumeFile, parseResume, resumeMimeType, type ParsedResume } from "@/lib/resume/resume-parser";
import { extractResumeLinks, extractResumeText, readResumeFacts, removeContactDetails } from "@/lib/resume/resume-text";
import { persistResumeUpload } from "@/lib/resume/persist-upload";
import { readLinks } from "@/lib/research/links";
import { ADVERT_LIMITS, checkMatch, jobName, readAdvert } from "@/lib/job-match/match";

const allowedDurations = [20, 30, 40, 45, 50, 60];

export async function POST(request: NextRequest) {
  try {
    const contentLength = Number(request.headers.get("content-length") || "0");
    if (contentLength > 5_500_000) return NextResponse.json({ error: "Resume files must be 5 MB or smaller." }, { status: 413 });
    const form = await request.formData();
    const resume = form.get("resume");
    const file = resume instanceof File ? resume : null;
    if (!file) return NextResponse.json({ error: "Choose a PDF or DOCX resume first." }, { status: 400 });
    const mimeType = resumeMimeType(file.name, file.type);
    if (!mimeType) return NextResponse.json({ error: "Supported resume formats are PDF and DOCX." }, { status: 400 });
    if (file.size < 1 || file.size > 5 * 1024 * 1024) return NextResponse.json({ error: "Resume files must be 5 MB or smaller." }, { status: 413 });
    const duration = Number(form.get("durationMinutes"));
    if (!allowedDurations.includes(duration)) return NextResponse.json({ error: "Duration must be 20, 30, 40, 45, 50, or 60 minutes." }, { status: 400 });
    const interviewMode = form.get("interviewMode") === "system-design" ? "system-design" : "technical";
    const requestedDifficulty = form.get("difficulty");
    const difficulty = requestedDifficulty === "Advanced" || requestedDifficulty === "Extreme" || requestedDifficulty === "Principal"
      ? requestedDifficulty
      : "Standard";

    const supabaseConfigured = isServerSupabaseConfigured();
    if (!supabaseConfigured && isInterviewPersistenceConfigured()) {
      return NextResponse.json({ error: "Supabase authentication is not configured for interview persistence." }, { status: 503 });
    }
    const supabase = supabaseConfigured ? await createClient() : null;
    const authCheck = supabase ? supabase.auth.getUser() : Promise.resolve({ data: { user: null } });
    const bytes = Buffer.from(await file.arrayBuffer());
    if (!isResumeFile(mimeType, bytes)) return NextResponse.json({ error: "This file is not a readable PDF or DOCX. Save it again and retry." }, { status: 400 });
    // Read the file while the auth check is in flight; nothing is stored until it passes.
    const reading = extractResumeText(mimeType, bytes);
    reading.catch(() => undefined);
    const { data: { user } } = await authCheck;
    if (supabaseConfigured && !user) return NextResponse.json({ error: "Sign in before starting a resume-based interview." }, { status: 401 });
    const tooMany = user ? await limited("interview-start", user.id, "Too many interview starts.") : null;
    if (tooMany) return tooMany;
    const [resumeText, hiddenLinks] = await Promise.all([reading, extractResumeLinks(mimeType, bytes)]);
    // The browser sends back the comparison it was shown. It is checked against both texts again.
    let job: ReturnType<typeof checkMatch> | null = null;
    if (form.has("job")) {
      const advert = readAdvert(form.get("advert")), sent = String(form.get("job")).slice(0, 40_000);
      try { job = checkMatch(JSON.parse(sent), advert.slice(0, ADVERT_LIMITS.most), removeContactDetails(resumeText || "")); } catch { job = null; }
      if (!job?.requirements.length) return NextResponse.json({ error: "The comparison with the job could not be read. Compare them again." }, { status: 400 });
    }
    // The live interviewer reads the resume itself. Only a scanned PDF, which
    // has no text, has to wait for Gemini to read it first.
    const parsed: ParsedResume = resumeText
      ? { ...readResumeFacts(resumeText), currentRole: "", summary: "" }
      : await parseResume(file.name, mimeType, bytes);
    const candidateName = parsed.candidateName || user?.user_metadata?.full_name || user?.email?.split("@")[0] || "Candidate";
    const durationMinutes = duration as 20 | 30 | 40 | 45 | 50 | 60;
    const plan = createLiveInterviewPlan({
      candidateResume: {
        candidateName,
        currentRole: parsed.currentRole || "Candidate",
        yearsExperience: parsed.yearsExperience,
        topSkills: parsed.topSkills,
        summary: parsed.summary,
        projects: parsed.projects?.slice(0, 8).map((project) => ({
          name: project.name,
          description: project.description,
          technologies: project.technologies || [],
          outcomes: project.outcomes,
        })),
        education: parsed.education?.slice(0, 5),
        fileName: file.name,
        resumeText: resumeText ? removeContactDetails(resumeText).slice(0, 14_000) : undefined,
      },
      jobRoleId: "full-stack",
      experienceLevelId: "resume-based",
      salaryBandId: "Resume-based practice",
      difficulty,
      durationMinutes,
      interviewType: "resume",
      interviewMode,
    });
    plan.planMetadata.roleName = interviewMode === "system-design" ? "Resume-based System Design Interview" : "Resume-based interview";

    if (job) { plan.job = job; plan.planMetadata.roleName = jobName(job); }

    // The waiting room asks for these to be read while the candidate gets ready.
    plan.research = { status: "waiting", links: readLinks(resumeText || "", hiddenLinks), sources: [], passages: [], firstLook: [], probes: [] };

    const started = await InterviewSessionManager.startSession({
      plan,
      candidateName,
      roleTitle: job ? jobName(job) : parsed.currentRole || "Resume-based interview",
      experienceLevel: "Based on your resume",
      ownerUserId: user?.id || null,
      interviewType: "resume",
      sourceLabel: job ? jobName(job) : file.name,
    });
    // A resume that was opened from the saved ones is there already.
    if (user && supabase && form.get("saved") !== "yes") {
      // Saving the file for resume history must not delay the interview.
      after(async () => {
        try {
          const summary = parsed.summary || (await parseResume(file.name, mimeType, bytes).catch(() => null))?.summary || (resumeText || "").slice(0, 600);
          await persistResumeUpload(supabase, { userId: user.id, fileName: file.name, fileSize: file.size, mimeType, bytes, parsedSummary: summary });
        } catch (error) {
          console.error("[resume-start] Resume was not saved to history", error instanceof Error ? error.message : "Unknown failure");
        }
      });
    }
    return NextResponse.json({ success: true, ...started, sessionId: started.session.sessionId, planningSource: plan.planMetadata.plannerSource, resumeName: file.name, serverNow: Date.now() }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof InterviewSessionError) return NextResponse.json({ error: error.message }, { status: error.statusCode });
    const safe = GeminiService.sanitizeError(error);
    return NextResponse.json({ error: safe.message }, { status: safe.status });
  }
}
