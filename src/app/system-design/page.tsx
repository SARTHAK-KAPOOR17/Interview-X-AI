"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Network } from "lucide-react";
import { INTERVIEW_DURATIONS, EXPERIENCE_LEVELS } from "@/context/InterviewContext";
import { SYSTEM_DESIGN_SCENARIOS } from "@/lib/planning/question-bank";
import { useAuth } from "@/context/AuthContext";

export default function SystemDesignSetupPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [scenarioId, setScenarioId] = useState<string>(SYSTEM_DESIGN_SCENARIOS[0].id);
  const [experienceLevelId, setExperienceLevelId] = useState("entry-mid");
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");
  const start = async () => {
    if (starting) return;
    setStarting(true); setError("");
    try {
      const response = await fetch("/api/interview/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        interviewType: "role", interviewMode: "system-design", systemDesignScenarioId: scenarioId,
        durationMinutes, jobRoleId: "full-stack", experienceLevelId, salaryBandId: "pkg-180", targetPackage: "10-20 LPA",
        candidateName: user?.full_name || "Candidate", candidateResume: { candidateName: user?.full_name || "Candidate", currentRole: "System design candidate", yearsExperience: 0, topSkills: [], summary: "" },
      }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not start the system design interview.");
      const id = data.sessionId || data.session?.sessionId;
      if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id) || typeof data.sessionToken !== "string") throw new Error("The server did not return a valid interview session.");
      localStorage.setItem("interviewx_session_id", id); localStorage.setItem("interviewx_session_token", data.sessionToken);
      if (data.greeting) localStorage.setItem("interviewx_session_greeting", data.greeting);
      router.push("/interview/room");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not start the system design interview."); setStarting(false); }
  };
  const scenario = SYSTEM_DESIGN_SCENARIOS.find((item) => item.id === scenarioId) || SYSTEM_DESIGN_SCENARIOS[0];
  return <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6"><div className="rounded-2xl border border-cyan-200 bg-white p-6 shadow-sm sm:p-9"><div className="flex items-center gap-3"><span className="grid h-12 w-12 place-items-center rounded-xl bg-cyan-50 text-cyan-700"><Network /></span><div><p className="text-xs font-semibold uppercase tracking-wide text-cyan-700">Dedicated practice</p><h1 className="text-2xl font-bold text-slate-950">System Design Interview</h1></div></div><p className="mt-4 text-sm leading-6 text-slate-600">Work through requirements, capacity, architecture, data, scalability, reliability, and trade-offs with an adaptive Gemini interviewer.</p>
    <div className="mt-7 grid gap-5 sm:grid-cols-2"><label className="text-sm font-medium text-slate-800">Case study<select value={scenarioId} onChange={(event) => setScenarioId(event.target.value)} className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-white px-3">{SYSTEM_DESIGN_SCENARIOS.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select><span className="mt-2 block text-xs font-normal text-slate-500">Focus: {scenario.focus.join(" · ")}</span></label><label className="text-sm font-medium text-slate-800">Experience level<select value={experienceLevelId} onChange={(event) => setExperienceLevelId(event.target.value)} className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-white px-3">{EXPERIENCE_LEVELS.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label><label className="text-sm font-medium text-slate-800 sm:col-span-2">Interview duration<select value={durationMinutes} onChange={(event) => setDurationMinutes(Number(event.target.value))} className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-white px-3">{INTERVIEW_DURATIONS.map((item) => <option key={item.minutes} value={item.minutes}>{item.minutes} minutes</option>)}</select></label></div>
    {error && <p role="alert" className="mt-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}<button type="button" onClick={() => void start()} disabled={starting} className="mt-7 inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-cyan-700 px-4 text-sm font-semibold text-white hover:bg-cyan-800 disabled:opacity-60">{starting ? <><LoaderCircle size={17} className="animate-spin"/>Preparing interview…</> : "Start system design interview"}</button><p className="mt-3 text-center text-xs text-slate-500">Coding Practice remains separate and is not part of this interview.</p></div></main>;
}
