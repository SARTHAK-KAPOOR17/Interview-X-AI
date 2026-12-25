"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BriefcaseBusiness, Check, FileText, LoaderCircle, Upload } from "lucide-react";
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

  const durationSelect = (value: number, onChange: (duration: number) => void, id: string) => <select id={id} value={value} onChange={(event) => onChange(Number(event.target.value))} className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100">
    {INTERVIEW_DURATIONS.map((duration) => <option key={duration.minutes} value={duration.minutes}>{duration.minutes} minutes</option>)}
  </select>;
  const interviewOptions = <div className="mt-6 grid gap-4 sm:grid-cols-2">
    <div><label htmlFor="interview-difficulty" className="text-sm font-medium text-slate-800">Starting difficulty</label><select id="interview-difficulty" value={difficulty} onChange={(event) => setDifficulty(event.target.value)} className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100">{["Standard", "Advanced", "Extreme", "Principal"].map((level) => <option key={level} value={level}>{level}</option>)}</select></div>
  </div>;

  return <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
    <div className="mx-auto mb-8 max-w-2xl text-center"><p className="text-sm font-semibold text-blue-700">INTERVIEW PRACTICE</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">Start an interview</h1><p className="mt-3 text-base text-slate-600">Choose the practice that fits your preparation.</p></div>
    {error && <div role="alert" className="mx-auto mb-5 max-w-4xl rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

    <div className="grid items-stretch gap-5 lg:grid-cols-2">
      <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="flex items-start gap-4"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700"><FileText size={23} /></span><div><h2 className="text-xl font-semibold text-slate-950">Resume interview</h2><p className="mt-1 text-sm text-slate-600">Practice questions based on your projects and skills.</p></div></div>
        <input ref={fileInputRef} type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" className="sr-only" onChange={(event) => setResumeFile(event.target.files?.[0] || null)} aria-label="Choose a PDF or DOCX resume" />
        <button type="button" onClick={() => fileInputRef.current?.click()} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); const file = event.dataTransfer.files[0]; if (file) setResumeFile(file); }} className="mt-7 flex min-h-40 flex-col items-center justify-center rounded-xl border-2 border-dashed border-blue-200 bg-blue-50/50 px-5 text-center hover:border-blue-400 hover:bg-blue-50">
          <span className="grid h-11 w-11 place-items-center rounded-full bg-white text-blue-600 shadow-sm"><Upload size={20} /></span>
          <span className="mt-3 text-sm font-semibold text-slate-800">{resumeFile ? resumeFile.name : "Upload your resume"}</span>
          <span className="mt-1 text-xs text-slate-500">Browse or drag a file here · PDF or DOCX · up to 5 MB</span>
          {resumeFile && <span className="mt-2 inline-flex items-center gap-1 text-xs text-emerald-700"><Check size={14} />{(resumeFile.size / (1024 * 1024)).toFixed(2)} MB selected</span>}
        </button>
        {interviewOptions}
        <label htmlFor="resume-duration" className="mt-6 text-sm font-medium text-slate-800">Interview duration</label>
        {durationSelect(resumeDuration, setResumeDuration, "resume-duration")}
        <button type="button" disabled={!resumeFile || starting !== null} onClick={startResumeInterview} className="mt-6 inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300">{starting === "resume" ? <><LoaderCircle size={17} className="animate-spin" /> Preparing your interview…</> : <>Start resume interview <span aria-hidden="true">→</span></>}</button>
      </section>

      <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="flex items-start gap-4"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700"><BriefcaseBusiness size={23} /></span><div><h2 className="text-xl font-semibold text-slate-950">Role-based interview</h2><p className="mt-1 text-sm text-slate-600">Choose the role and level you’re preparing for.</p></div></div>
        <div className="mt-7 grid gap-4">
          <div><label htmlFor="role" className="text-sm font-medium text-slate-800">Job role</label><select id="role" value={roleId} onChange={(event) => setRoleId(event.target.value)} className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100">{AVAILABLE_ROLES.map((role) => <option key={role.id} value={role.id}>{role.title}</option>)}</select></div>
          <div><label htmlFor="experience" className="text-sm font-medium text-slate-800">Experience level</label><select id="experience" value={experienceId} onChange={(event) => setExperienceId(event.target.value)} className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100">{EXPERIENCE_LEVELS.map((level) => <option key={level.id} value={level.id}>{level.title} · {level.years}</option>)}</select></div>
          <div><label htmlFor="package" className="text-sm font-medium text-slate-800">Target package</label><select id="package" value={packageBand} onChange={(event) => setPackageBand(event.target.value)} className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100">{SALARY_PACKAGES.map((band) => <option key={band.id} value={band.id}>{band.bracket}</option>)}</select></div>
          {interviewOptions}
          <div><label htmlFor="role-duration" className="text-sm font-medium text-slate-800">Interview duration</label>{durationSelect(roleDuration, setRoleDuration, "role-duration")}</div>
        </div>
        <button type="button" disabled={starting !== null} onClick={startRoleInterview} className="mt-auto inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300 lg:mt-6">{starting === "role" ? <><LoaderCircle size={17} className="animate-spin" /> Preparing your interview…</> : <>Start role-based interview <span aria-hidden="true">→</span></>}</button>
      </section>
    </div>
    <p className="mt-6 text-center text-xs text-slate-500">Your camera is optional. Microphone speech recognition is available in supported browsers, with text input as a fallback.</p>
  </div>;
}
