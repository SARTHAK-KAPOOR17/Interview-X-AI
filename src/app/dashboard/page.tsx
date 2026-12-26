"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { ArrowRight, Award, BarChart3, BriefcaseBusiness, CalendarDays, FileText, LoaderCircle, Play, TrendingUp } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { InterviewReportRecord } from "@/lib/reports/report-data";

interface DashboardData {
  reports: InterviewReportRecord[];
  summary: {
    completedCount: number;
    averageScore: number | null;
    bestScore: number | null;
    categoryAverages: Array<{ name: string; score: number | null }>;
    strongestArea: { name: string; score: number | null } | null;
    weakestArea: { name: string; score: number | null } | null;
    progress: Array<{ id: string; date: string; score: number | null }>;
  };
  persistenceAvailable: boolean;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, { day: "2-digit", month: "short", year: "numeric" }).format(new Date(value));
}

function ProgressChart({ points }: { points: DashboardData["summary"]["progress"] }) {
  const scored = points.filter((point): point is typeof point & { score: number } => typeof point.score === "number");
  if (scored.length === 0) return <div className="grid h-48 place-items-center text-center text-sm text-slate-500">Complete an interview with evaluated answers to see your score trend.</div>;
  const width = 640; const height = 210; const left = 36; const right = 18; const top = 20; const bottom = 30;
  const min = Math.max(0, Math.floor((Math.min(...scored.map((point) => point.score)) - 10) / 10) * 10);
  const max = Math.min(100, Math.ceil((Math.max(...scored.map((point) => point.score)) + 10) / 10) * 10 || 100);
  const range = Math.max(10, max - min);
  const coords = scored.map((point, index) => ({
    ...point,
    x: scored.length === 1 ? width / 2 : left + index * (width - left - right) / (scored.length - 1),
    y: top + (max - point.score) * (height - top - bottom) / range,
  }));
  const path = coords.map((point, index) => `${index ? "L" : "M"}${point.x},${point.y}`).join(" ");
  const area = `${path} L ${coords[coords.length - 1].x},${height - bottom} L ${coords[0].x},${height - bottom} Z`;
  return <div className="w-full overflow-hidden"><svg viewBox={`0 0 ${width} ${height}`} className="h-48 w-full" role="img" aria-label="Overall scores across completed interview attempts">
    {[0, 1, 2, 3, 4].map((tick) => { const value = min + range * tick / 4; const y = top + (max - value) * (height - top - bottom) / range; return <g key={tick}><line x1={left} x2={width - right} y1={y} y2={y} stroke="#e2e8f0" strokeDasharray="4 4" /><text x={left - 8} y={y + 4} textAnchor="end" fontSize="11" fill="#64748b">{Math.round(value)}</text></g>; })}
    <path d={area} fill="url(#scoreFill)"/><defs><linearGradient id="scoreFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#3b82f6" stopOpacity=".2"/><stop offset="100%" stopColor="#3b82f6" stopOpacity="0"/></linearGradient></defs>
    <path d={path} fill="none" stroke="#2563eb" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
    {coords.map((point, index) => <g key={point.id}><circle cx={point.x} cy={point.y} r="5" fill="white" stroke="#2563eb" strokeWidth="3"/><text x={point.x} y={height - 8} textAnchor="middle" fontSize="10" fill="#64748b">{index + 1}</text></g>)}
  </svg><div className="flex justify-between px-8 text-[11px] text-slate-500"><span>Earlier attempts</span><span>Most recent</span></div></div>;
}

export default function DashboardPage() {
  const { user, supabaseUser, loading: authLoading, isConfigured } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [viewState, setViewState] = useState<"loading" | "loaded" | "empty" | "unauthenticated" | "database_not_configured" | "storage_not_configured" | "session_error" | "error">("loading");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(async () => {
      if (authLoading) return;
      if (!isConfigured) {
        if (active) setViewState("database_not_configured");
        return;
      }
      if (!supabaseUser) {
        if (active) setViewState("unauthenticated");
        return;
      }

      try {
        const response = await fetch("/api/reports", { cache: "no-store", credentials: "same-origin" });
        const result = await response.json() as DashboardData & { code?: string; error?: string };
        if (!response.ok) {
          if (active) {
            if (result.code === "not_authenticated") {
              setError("Your browser session is active, but the server could not verify it. Refresh the page or sign in again.");
              setViewState("session_error");
            } else {
              setError(result.error || "Interview history could not be loaded.");
              setViewState(result.code === "database_not_configured" ? "database_not_configured" : "error");
            }
          }
          return;
        }
        if (active) {
          setData(result);
          if (!result.persistenceAvailable) setViewState("storage_not_configured");
          else setViewState(result.reports.length ? "loaded" : "empty");
        }
      } catch (reason: unknown) {
        if (active) {
          setError(reason instanceof Error ? reason.message : "Interview history could not be loaded.");
          setViewState("error");
        }
      }
    });
    return () => { active = false; };
  }, [authLoading, isConfigured, supabaseUser]);

  const reports = data?.reports || [];
  const categories = data?.summary.categoryAverages || [];
  const scoreFormat = (score: number | null | undefined) => typeof score === "number" ? `${score} / 100` : "—";

  return <div className="mx-auto max-w-7xl px-4 py-9 sm:px-6 lg:px-8">
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-semibold text-blue-700">YOUR PRACTICE</p><h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-950">{user?.full_name ? `Welcome back, ${user.full_name.split(" ")[0]}` : "Your dashboard"}</h1><p className="mt-2 text-sm text-slate-600">Your interview history and performance, based on completed sessions.</p></div><Link href="/setup" className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700"><Play size={16} /> Start interview</Link></div>

    {viewState === "loading" ? <div className="grid min-h-60 place-items-center rounded-2xl border border-slate-200 bg-white"><LoaderCircle className="animate-spin text-blue-600" /></div>
      : viewState === "loaded" ? <>
      <section className="grid gap-4 sm:grid-cols-3">
        <Metric icon={CalendarDays} label="Completed interviews" value={String(data?.summary.completedCount ?? 0)} />
        <Metric icon={Award} label="Average overall score" value={scoreFormat(data?.summary.averageScore)} />
        <Metric icon={TrendingUp} label="Best score" value={scoreFormat(data?.summary.bestScore)} />
      </section>

      <section className="mt-5 grid gap-5 lg:grid-cols-[1.35fr_.9fr]">
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div><h2 className="font-semibold text-slate-950">Progress across interviews</h2><p className="mt-1 text-xs text-slate-500">Overall score for each completed attempt.</p></div><div className="mt-4"><ProgressChart points={data?.summary.progress || []} /></div></article>
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="font-semibold text-slate-950">Skill areas</h2><div className="mt-4 space-y-4">{categories.map((item) => <div key={item.name}><div className="mb-1.5 flex justify-between gap-3 text-sm"><span className="text-slate-700">{item.name}</span><span className="font-medium text-slate-900">{scoreFormat(item.score)}</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-blue-600" style={{ width: `${item.score ?? 0}%` }} /></div></div>)}</div><div className="mt-5 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2"><AreaSummary label="Strongest skill area" area={data?.summary.strongestArea} tone="green" /><AreaSummary label="Needs more practice" area={data?.summary.weakestArea} tone="amber" /></div></article>
      </section>

      <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between gap-3"><div><h2 className="font-semibold text-slate-950">Recent interviews</h2><p className="mt-1 text-xs text-slate-500">Your latest completed practice sessions.</p></div><div className="flex flex-wrap gap-x-5 gap-y-1"><Link href="/roadmap" className="text-sm font-medium text-blue-700 hover:text-blue-800">What to practise</Link><Link href="/reports" className="inline-flex items-center gap-1 text-sm font-medium text-blue-700 hover:text-blue-800">View all <ArrowRight size={14} /></Link></div></div><div className="mt-4 divide-y divide-slate-100">{reports.slice(0, 5).map((report) => <div key={report.id} className="grid gap-3 py-4 sm:grid-cols-[minmax(0,1fr)_140px_100px_auto] sm:items-center"><div className="flex min-w-0 items-center gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-blue-50 text-blue-700">{report.interviewType === "resume" ? <FileText size={17} /> : <BriefcaseBusiness size={17} />}</span><div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-900">{report.title}</p><p className="mt-1 text-xs text-slate-500">{report.interviewType === "resume" ? "Resume interview" : "Role-based interview"} · {formatDate(report.date)} · {report.durationMinutes} min</p></div></div><div className="text-sm text-slate-600">Score <strong className="text-slate-950">{scoreFormat(report.overallScore)}</strong></div><span className="w-fit rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">Completed</span><Link href={`/reports/${report.id}`} className="text-sm font-medium text-blue-700 hover:text-blue-800">View report <ArrowRight size={14} className="ml-1 inline" /></Link></div>)}</div></section>
    </>
      : viewState === "empty" ? <HistoryMessage title="No completed interviews yet" description="Complete an interview to see your scores, progress and feedback. No practice statistics are shown until there is real interview data." action="Set up an interview" href="/setup" />
      : viewState === "unauthenticated" ? <HistoryMessage title="Sign in to view your interview history" description="Your interview history is private and available after you sign in." action="Sign in" href="/login" />
      : viewState === "database_not_configured" ? <HistoryMessage title="Interview history database is not configured" description={error || "Set up the Supabase project URL and public key for this application."} />
      : viewState === "storage_not_configured" ? <HistoryMessage title="Interview history storage is not configured" description="The server can authenticate your account, but persistent interview session storage is unavailable. Configure the server-only Supabase secret key and apply the interview history migrations." />
      : <HistoryMessage title={viewState === "session_error" ? "Server could not verify your session" : "Could not load interview history"} description={error || "The history request failed. Your sign-in is not being treated as a database error."} />}
  </div>;
}

function HistoryMessage({ title, description, action, href }: { title: string; description: string; action?: string; href?: string }) {
  return <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center"><span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-blue-50 text-blue-700"><BarChart3 size={26} /></span><h2 className="mt-5 text-xl font-semibold text-slate-950">{title}</h2><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">{description}</p>{action && href && <Link href={href} className="mt-6 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">{action} <ArrowRight size={15} /></Link>}</section>;
}

function Metric({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  return <article className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-50 text-blue-700"><Icon size={20} /></span><div><p className="text-sm text-slate-600">{label}</p><p className="mt-1 text-2xl font-bold tabular-nums text-slate-950">{value}</p></div></article>;
}

function AreaSummary({ label, area, tone }: { label: string; area: { name: string; score: number | null } | null | undefined; tone: "green" | "amber" }) {
  const styles = tone === "green" ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800";
  return <div className={`rounded-lg px-3 py-2 ${styles}`}><p className="text-[11px] font-semibold uppercase tracking-wide">{label}</p><p className="mt-1 text-sm font-semibold">{area ? `${area.name} · ${area.score}/100` : "Not enough scored interviews yet"}</p></div>;
}
