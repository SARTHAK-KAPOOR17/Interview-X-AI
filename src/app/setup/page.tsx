"use client";

import { Busy } from "@/components/ui/Skeleton";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, BriefcaseBusiness, Check, FileText, Highlighter, Upload } from "lucide-react";
import { AVAILABLE_ROLES, EXPERIENCE_LEVELS, INTERVIEW_DURATIONS, SALARY_PACKAGES } from "@/context/InterviewContext";
import { useAuth } from "@/context/AuthContext";
import { preloadInterviewerAvatar } from "@/components/avatar/avatar-assets";

export default function InterviewSetupPage() {
  const router = useRouter();
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [resumeDuration, setResumeDuration] = useState(30);
  const [roleId, setRoleId] = useState("full-stack");
  const [experienceId, setExperienceId] = useState("entry-mid");
  const [packageBand, setPackageBand] = useState("pkg-10-15");
  const [difficulty, setDifficulty] = useState("Standard");
  const interviewMode = "technical" as const;
  const [roleDuration, setRoleDuration] = useState(30);
  const [starting, setStarting] = useState<"resume" | "role" | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Have the room and interviewer ready before the candidate presses start.
  useEffect(() => {
    router.prefetch("/interview/room");
    preloadInterviewerAvatar();
  }, [router]);

  const beginRoom = (data: { sessionId?: string; sessionToken?: string; greeting?: string; session?: { sessionId?: string } }) => {
    const sessionId = data.sessionId || data.session?.sessionId;
    if (!sessionId || !/^[0-9a-f-]{36}$/i.test(sessionId) || !data.sessionToken) {
      throw new Error("The server did not return a valid interview session. Please try again.");
    }
    localStorage.setItem("interviewx_session_id", sessionId);
    localStorage.setItem("interviewx_session_token", data.sessionToken);
    if (data.greeting) localStorage.setItem("interviewx_session_greeting", data.greeting);
    router.push("/interview/room");
  };

  const startResumeInterview = async () => {
    if (!resumeFile) { setError("Choose a PDF or DOCX resume first."); return; }
    setStarting("resume"); setError(null);
    try {
      const form = new FormData();
      form.append("resume", resumeFile);
      form.append("durationMinutes", String(resumeDuration));
      form.append("difficulty", difficulty);
      form.append("interviewMode", interviewMode);
      const response = await fetch("/api/interview/resume/start", { method: "POST", body: form });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not start the resume interview.");
      beginRoom(data);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not start the resume interview.");
      setStarting(null);
    }
  };

  const startRoleInterview = async () => {
    setStarting("role"); setError(null);
    const role = AVAILABLE_ROLES.find((item) => item.id === roleId) || AVAILABLE_ROLES[0];
    const level = EXPERIENCE_LEVELS.find((item) => item.id === experienceId) || EXPERIENCE_LEVELS[0];
    const selectedPackage = SALARY_PACKAGES.find((item) => item.id === packageBand) || SALARY_PACKAGES[2];
    try {
      const response = await fetch("/api/interview/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          interviewType: "role",
          durationMinutes: roleDuration,
          jobRoleId: role.id,
          experienceLevelId: level.id,
          salaryBandId: selectedPackage.bracket,
          targetPackage: selectedPackage.bracket,
          difficulty,
          interviewMode,
          candidateName: user?.full_name || "Candidate",
          candidateResume: { candidateName: user?.full_name || "Candidate", currentRole: role.title, yearsExperience: 0, topSkills: [], summary: "" },
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not start the role-based interview.");
      beginRoom(data);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not start the role-based interview.");
      setStarting(null);
    }
  };

  const durationSelect = (value: number, onChange: (duration: number) => void, id: string) => <select id={id} value={value} onChange={(event) => onChange(Number(event.target.value))} className="mt-2 h-11 w-full rounded-lg border border-edge bg-panel px-3 text-sm text-ink outline-none focus:border-beam focus:ring-2 focus:ring-beam/40">
    {INTERVIEW_DURATIONS.map((duration) => <option key={duration.minutes} value={duration.minutes}>{duration.minutes} minutes</option>)}
  </select>;
  const interviewOptions = <div className="mt-6 grid gap-4 sm:grid-cols-2">
    <div><label htmlFor="interview-difficulty" className="text-sm font-medium text-ink">Starting difficulty</label><select id="interview-difficulty" value={difficulty} onChange={(event) => setDifficulty(event.target.value)} className="mt-2 h-11 w-full rounded-lg border border-edge bg-panel px-3 text-sm text-ink outline-none focus:border-beam focus:ring-2 focus:ring-beam/40">{["Standard", "Advanced", "Extreme", "Principal"].map((level) => <option key={level} value={level}>{level}</option>)}</select></div>
  </div>;

  return <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
    <div className="mx-auto mb-8 max-w-2xl text-center"><h1 className="mt-2 text-3xl font-bold tracking-tight text-ink sm:text-4xl">Start an interview</h1><p className="mt-3 text-base text-soft">Choose the practice that fits your preparation.</p></div>
    {error && <div role="alert" className="mx-auto mb-5 max-w-4xl rounded-lg border border-bad/40 bg-bad/12 px-4 py-3 text-sm text-bad">{error}</div>}

    <Link href="/setup/job" className="sets-off group mb-5 flex items-center gap-4 rounded-2xl border border-line bg-panel p-5 shadow-sm hover:border-beam sm:px-7">
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-note-sun text-night"><Highlighter size={23} aria-hidden /></span>
      <span className="min-w-0 flex-1"><span className="block text-xl font-semibold text-ink">Practise for one job</span><span className="mt-1 block text-sm text-soft">Paste a job advert, see what your resume lacks, and have the interview for it.</span></span>
      <ArrowRight size={20} className="shrink-0 text-beam" aria-hidden />
    </Link>

    <div className="grid items-stretch gap-5 lg:grid-cols-2">
      <section className="flex flex-col rounded-2xl border border-line bg-panel p-5 shadow-sm sm:p-7">
        <div className="flex items-start gap-4"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-glow text-beam"><FileText size={23} /></span><div><h2 className="text-xl font-semibold text-ink">Resume interview</h2><p className="mt-1 text-sm text-soft">Your resume is read the way a recruiter reads it. GitHub and project links in it are opened too.</p></div></div>
        <input ref={fileInputRef} type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" className="sr-only" onChange={(event) => setResumeFile(event.target.files?.[0] || null)} aria-label="Choose a PDF or DOCX resume" />
        <button type="button" onClick={() => fileInputRef.current?.click()} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); const file = event.dataTransfer.files[0]; if (file) setResumeFile(file); }} className="mt-7 flex min-h-40 flex-col items-center justify-center rounded-xl border-2 border-dashed border-beam/40 bg-glow px-5 text-center hover:border-beam hover:bg-glow">
          <span className="grid h-11 w-11 place-items-center rounded-full bg-panel text-beam shadow-sm"><Upload size={20} /></span>
          <span className="mt-3 text-sm font-semibold text-ink">{resumeFile ? resumeFile.name : "Upload your resume"}</span>
          <span className="mt-1 text-xs text-faint">Browse or drag a file here · PDF or DOCX · up to 5 MB</span>
          {resumeFile && <span className="mt-2 inline-flex items-center gap-1 text-xs text-good"><Check size={14} />{(resumeFile.size / (1024 * 1024)).toFixed(2)} MB selected</span>}
        </button>
        {interviewOptions}
        <label htmlFor="resume-duration" className="mt-6 text-sm font-medium text-ink">Interview duration</label>
        {durationSelect(resumeDuration, setResumeDuration, "resume-duration")}
        <button type="button" disabled={!resumeFile || starting !== null} onClick={startResumeInterview} className="mt-6 inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-lamp px-4 text-sm font-semibold text-night hover:bg-lamp-bright disabled:cursor-not-allowed disabled:opacity-50">{starting === "resume" ? <><Busy /> Preparing your interview…</> : <>Start resume interview <span aria-hidden="true">→</span></>}</button>
      </section>

      <section className="flex flex-col rounded-2xl border border-line bg-panel p-5 shadow-sm sm:p-7">
        <div className="flex items-start gap-4"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-glow text-beam"><BriefcaseBusiness size={23} /></span><div><h2 className="text-xl font-semibold text-ink">Role-based interview</h2><p className="mt-1 text-sm text-soft">Choose the role and level you’re preparing for.</p></div></div>
        <div className="mt-7 grid gap-4">
          <div><label htmlFor="role" className="text-sm font-medium text-ink">Job role</label><select id="role" value={roleId} onChange={(event) => setRoleId(event.target.value)} className="mt-2 h-11 w-full rounded-lg border border-edge bg-panel px-3 text-sm text-ink outline-none focus:border-beam focus:ring-2 focus:ring-beam/40">{AVAILABLE_ROLES.map((role) => <option key={role.id} value={role.id}>{role.title}</option>)}</select></div>
          <div><label htmlFor="experience" className="text-sm font-medium text-ink">Experience level</label><select id="experience" value={experienceId} onChange={(event) => setExperienceId(event.target.value)} className="mt-2 h-11 w-full rounded-lg border border-edge bg-panel px-3 text-sm text-ink outline-none focus:border-beam focus:ring-2 focus:ring-beam/40">{EXPERIENCE_LEVELS.map((level) => <option key={level.id} value={level.id}>{level.title} · {level.years}</option>)}</select></div>
          <div><label htmlFor="package" className="text-sm font-medium text-ink">Target package</label><select id="package" value={packageBand} onChange={(event) => setPackageBand(event.target.value)} className="mt-2 h-11 w-full rounded-lg border border-edge bg-panel px-3 text-sm text-ink outline-none focus:border-beam focus:ring-2 focus:ring-beam/40">{SALARY_PACKAGES.map((band) => <option key={band.id} value={band.id}>{band.bracket}</option>)}</select></div>
          {interviewOptions}
          <div><label htmlFor="role-duration" className="text-sm font-medium text-ink">Interview duration</label>{durationSelect(roleDuration, setRoleDuration, "role-duration")}</div>
        </div>
        <button type="button" disabled={starting !== null} onClick={startRoleInterview} className="mt-auto inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-lamp px-4 text-sm font-semibold text-night hover:bg-lamp-bright disabled:cursor-not-allowed disabled:opacity-50 lg:mt-6">{starting === "role" ? <><Busy /> Preparing your interview…</> : <>Start role-based interview <span aria-hidden="true">→</span></>}</button>
      </section>
    </div>
    <p className="mt-6 text-center text-xs text-faint">Your camera is optional. Microphone speech recognition is available in supported browsers, with text input as a fallback.</p>
  </div>;
}
