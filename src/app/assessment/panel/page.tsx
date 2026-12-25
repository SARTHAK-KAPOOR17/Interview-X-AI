"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, AudioLines, CheckCircle2, CircleHelp, FileText, Map, RefreshCw } from "lucide-react";

interface CategoryResult {
  category: string;
  weight: number;
  score: number | null;
  evidence: string | null;
}

interface InterviewAssessment {
  candidateName: string;
  targetRole: string;
  status: string;
  elapsedSeconds: number;
  totalDurationMinutes: number;
  categories: CategoryResult[];
  overallScore: number | null;
  scoredWeight: number;
  proctoringEventsIncluded: false;
}

export default function PanelAssessmentPage() {
  const [assessment, setAssessment] = useState<InterviewAssessment | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const loadAssessment = async () => {
      await Promise.resolve();
      const sessionId = localStorage.getItem("interviewx_session_id");
      const token = localStorage.getItem("interviewx_session_token");
      if (!sessionId || !token) throw new Error("No recoverable interview session was found in this browser.");
      const response = await fetch("/api/assessment/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ sessionId }),
        cache: "no-store",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "The interview report is unavailable.");
      if (mounted) setAssessment(data.assessment);
    };
    loadAssessment().catch((reason: unknown) => {
      if (mounted) setError(reason instanceof Error ? reason.message : "The interview report is unavailable.");
    }).finally(() => {
      if (mounted) setIsLoading(false);
    });
    return () => { mounted = false; };
  }, []);

  return <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
    <div className="flex items-center justify-between gap-4">
      <Link href="/dashboard" className="inline-flex items-center gap-2 text-xs text-slate-400 hover:text-white"><ArrowLeft className="w-4 h-4"/> Dashboard</Link>
      <div className="brand"><span className="brand-mark"><AudioLines size={17}/></span><span>InterviewX <b>AI</b></span></div>
    </div>
    {isLoading ? <div className="surface p-10 text-center"><RefreshCw className="mx-auto h-6 w-6 animate-spin text-cyan-400"/><p className="mt-4 text-sm text-slate-300">Loading evidence from your interview…</p></div> : error ? <div role="alert" className="surface p-8 text-center"><CircleHelp className="mx-auto h-8 w-8 text-amber-300"/><h1 className="mt-4 text-xl font-bold">Report unavailable</h1><p className="mt-2 text-sm text-slate-400">{error}</p><Link href="/interview/room" className="button-purple mt-6">Return to interview</Link></div> : assessment && <>
      <section className="surface p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div><div className="eyebrow">INTERVIEW REPORT · {assessment.status.toUpperCase()}</div><h1 className="mt-2 text-2xl font-extrabold">{assessment.candidateName}</h1><p className="mt-1 text-sm text-slate-400">{assessment.targetRole} <span className="px-1">·</span> {assessment.totalDurationMinutes} minute session</p></div>
          <div className="rounded-xl border border-cyan-500/20 bg-cyan-950/20 px-5 py-4 text-right"><span className="block text-[10px] uppercase tracking-widest text-slate-400">Evidence score</span><strong className="mt-1 block text-3xl text-cyan-200">{assessment.overallScore === null ? "—" : `${assessment.overallScore}%`}</strong><span className="text-[10px] text-slate-500">{assessment.scoredWeight}% of rubric supported</span></div>
        </div>
        <p className="mt-6 flex items-start gap-2 border-t border-slate-800 pt-4 text-[11px] leading-relaxed text-slate-400"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400"/>Scores use only technical evidence from your answer text. Accent, appearance, facial expression, and environment-monitor events are excluded.</p>
      </section>
      <section className="surface overflow-hidden">
        <div className="border-b border-slate-800 px-5 py-4"><h2 className="text-sm font-semibold">Evaluation rubric</h2><p className="mt-1 text-[10px] text-slate-500">A category stays unscored until the transcript contains a direct evidence excerpt.</p></div>
        <div className="divide-y divide-slate-800/80">{assessment.categories.map((item) => <article key={item.category} className="grid grid-cols-[1fr_auto] gap-3 px-5 py-4 sm:grid-cols-[1fr_70px_90px] sm:items-center"><div><h3 className="text-xs font-semibold">{item.category}</h3>{item.evidence ? <p className="mt-2 text-[11px] leading-relaxed text-slate-400">“{item.evidence}”</p> : <p className="mt-2 text-[10px] text-slate-600">No direct evidence captured yet</p>}</div><span className="text-right text-[10px] text-slate-500">Weight {item.weight}%</span><span className="row-span-2 text-right text-sm font-bold text-cyan-200 sm:row-span-1">{item.score === null ? "Not scored" : `${item.score}%`}</span></article>)}</div>
      </section>
      <div className="flex flex-wrap gap-3"><Link href="/assessment/report" className="button-outline"><FileText size={15}/> Full report <ArrowRight size={14}/></Link><Link href="/roadmap" className="button-outline"><Map size={15}/> Practice roadmap</Link></div>
    </>}
  </div>;
}
