"use client";

import StickyBoard from "@/components/notes/StickyBoard";
import StickyPad from "@/components/notes/StickyPad";
import { DashboardSkeleton } from "@/components/ui/Skeleton";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { ArrowRight, Award, BarChart3, BriefcaseBusiness, CalendarDays, FileText, Play, TrendingUp } from "lucide-react";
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
  if (scored.length === 0) return <div className="grid h-48 place-items-center text-center text-sm text-faint">Complete an interview with evaluated answers to see your score trend.</div>;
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
    {[0, 1, 2, 3, 4].map((tick) => { const value = min + range * tick / 4; const y = top + (max - value) * (height - top - bottom) / range; return <g key={tick}><line x1={left} x2={width - right} y1={y} y2={y} stroke="var(--color-line)" strokeDasharray="4 4" /><text x={left - 8} y={y + 4} textAnchor="end" fontSize="11" fill="var(--color-faint)">{Math.round(value)}</text></g>; })}
    <path d={area} fill="url(#scoreFill)"/><defs><linearGradient id="scoreFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="var(--color-lamp)" stopOpacity=".2"/><stop offset="100%" stopColor="var(--color-lamp)" stopOpacity="0"/></linearGradient></defs>
    <path d={path} fill="none" stroke="var(--color-lamp)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
    {coords.map((point, index) => <g key={point.id}><circle cx={point.x} cy={point.y} r="5" fill="var(--color-panel)" stroke="var(--color-lamp)" strokeWidth="3"/><text x={point.x} y={height - 8} textAnchor="middle" fontSize="10" fill="var(--color-faint)">{index + 1}</text></g>)}
  </svg><div className="flex justify-between px-8 text-[11px] text-faint"><span>Earlier attempts</span><span>Most recent</span></div></div>;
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
  const done = data?.summary.completedCount || 0, best = data?.summary.bestScore;
  const cheer = done ? `${done} ${done === 1 ? "interview" : "interviews"} behind you.${typeof best === "number" ? ` Your best score is ${best}. Beat it by one point next time.` : " That is more practice than most people ever do."}` : "Everybody's first practice interview is messy. That is what it is for.";
  const scoreFormat = (score: number | null | undefined) => typeof score === "number" ? `${score} / 100` : "—";

  return <div className="mx-auto max-w-7xl px-4 py-9 sm:px-6 lg:px-8">
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><h1 className="mt-1 text-3xl font-bold tracking-tight text-ink">{user?.full_name ? `Welcome back, ${user.full_name.split(" ")[0]}` : "Your dashboard"}</h1><p className="mt-2 text-sm text-soft">Your interview history and performance, based on completed sessions.</p></div><Link href="/setup" className="inline-flex items-center gap-2 rounded-lg bg-lamp px-4 py-3 text-sm font-semibold text-night hover:bg-lamp-bright"><Play size={16} /> Start interview</Link></div>

    {viewState === "loading" ? <DashboardSkeleton />
      : viewState === "loaded" ? <>
      <section className="stagger grid gap-4 sm:grid-cols-3">
        <Metric icon={CalendarDays} label="Completed interviews" value={String(data?.summary.completedCount ?? 0)} />
        <Metric icon={Award} label="Average overall score" value={scoreFormat(data?.summary.averageScore)} />
        <Metric icon={TrendingUp} label="Best score" value={scoreFormat(data?.summary.bestScore)} />
      </section>

      <section className="mt-5 grid gap-5 lg:grid-cols-[1.35fr_.9fr]">
        <article className="rounded-2xl border border-line bg-panel p-5 shadow-sm"><div><h2 className="font-semibold text-ink">Progress across interviews</h2><p className="mt-1 text-xs text-faint">Overall score for each completed attempt.</p></div><div className="mt-4"><ProgressChart points={data?.summary.progress || []} /></div></article>
        <article className="rounded-2xl border border-line bg-panel p-5 shadow-sm"><h2 className="font-semibold text-ink">Skill areas</h2><div className="mt-4 space-y-4">{categories.map((item) => <div key={item.name}><div className="mb-1.5 flex justify-between gap-3 text-sm"><span className="text-soft">{item.name}</span><span className="font-medium text-ink">{scoreFormat(item.score)}</span></div><div className="h-2 overflow-hidden rounded-full bg-raised"><div className="h-full rounded-full bg-beam" style={{ width: `${item.score ?? 0}%` }} /></div></div>)}</div><div className="mt-5 grid gap-3 border-t border-line pt-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2"><AreaSummary label="Strongest skill area" area={data?.summary.strongestArea} tone="green" /><AreaSummary label="Needs more practice" area={data?.summary.weakestArea} tone="amber" /></div></article>
      </section>

      <section className="mt-5 rounded-2xl border border-line bg-panel p-5 shadow-sm"><div className="flex items-center justify-between gap-3"><div><h2 className="font-semibold text-ink">Recent interviews</h2><p className="mt-1 text-xs text-faint">Your latest completed practice sessions.</p></div><div className="flex flex-wrap gap-x-5 gap-y-1"><Link href="/roadmap" className="text-sm font-medium text-beam hover:text-beam">What to practise</Link><Link href="/reports" className="inline-flex items-center gap-1 text-sm font-medium text-beam hover:text-beam">View all <ArrowRight size={14} /></Link></div></div><div className="mt-4 divide-y divide-line">{reports.slice(0, 5).map((report) => <div key={report.id} className="grid gap-3 py-4 sm:grid-cols-[minmax(0,1fr)_140px_100px_auto] sm:items-center"><div className="flex min-w-0 items-center gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-glow text-beam">{report.interviewType === "resume" ? <FileText size={17} /> : <BriefcaseBusiness size={17} />}</span><div className="min-w-0"><p className="truncate text-sm font-semibold text-ink">{report.title}</p><p className="mt-1 text-xs text-faint">{report.interviewType === "resume" ? "Resume interview" : "Role-based interview"} · {formatDate(report.date)} · {report.durationMinutes} min</p></div></div><div className="text-sm text-soft">Score <strong className="text-ink">{scoreFormat(report.overallScore)}</strong></div><span className="w-fit rounded-full bg-good/12 px-3 py-1 text-xs font-medium text-good">Completed</span><Link href={`/reports/${report.id}`} className="text-sm font-medium text-beam hover:text-beam">View report <ArrowRight size={14} className="ml-1 inline" /></Link></div>)}</div></section>
    </>
      : viewState === "empty" ? <HistoryMessage title="No completed interviews yet" description="Complete an interview to see your scores, progress and feedback. No practice statistics are shown until there is real interview data." action="Set up an interview" href="/setup" />
      : viewState === "unauthenticated" ? <HistoryMessage title="Sign in to view your interview history" description="Your interview history is private and available after you sign in." action="Sign in" href="/login" />
      : viewState === "database_not_configured" ? <HistoryMessage title="Interview history database is not configured" description={error || "Set up the Supabase project URL and public key for this application."} />
      : viewState === "storage_not_configured" ? <HistoryMessage title="Interview history storage is not configured" description="The server can authenticate your account, but persistent interview session storage is unavailable. Configure the server-only Supabase secret key and apply the interview history migrations." />
      : <HistoryMessage title={viewState === "session_error" ? "Server could not verify your session" : "Could not load interview history"} description={error || "The history request failed. Your sign-in is not being treated as a database error."} />}
    {(viewState === "loaded" || viewState === "empty") && <div className="mt-5 grid gap-8 rounded-2xl border border-line bg-panel p-5 shadow-sm lg:grid-cols-[17rem_minmax(0,1fr)]"><StickyPad cheer={cheer} className="lg:pt-10" /><StickyBoard /></div>}
  </div>;
}

function HistoryMessage({ title, description, action, href }: { title: string; description: string; action?: string; href?: string }) {
  return <section className="rounded-2xl border border-dashed border-edge bg-panel px-6 py-16 text-center"><span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-glow text-beam"><BarChart3 size={26} /></span><h2 className="mt-5 text-xl font-semibold text-ink">{title}</h2><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-soft">{description}</p>{action && href && <Link href={href} className="mt-6 inline-flex items-center gap-2 rounded-lg bg-lamp px-4 py-2.5 text-sm font-semibold text-night hover:bg-lamp-bright">{action} <ArrowRight size={15} /></Link>}</section>;
}

function Metric({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  return <article className="flex items-center gap-4 rounded-2xl border border-line bg-panel p-5 shadow-sm"><span className="grid h-11 w-11 place-items-center rounded-xl bg-glow text-beam"><Icon size={20} /></span><div><p className="text-sm text-soft">{label}</p><p className="mt-1 text-2xl font-bold tabular-nums text-ink">{value}</p></div></article>;
}

function AreaSummary({ label, area, tone }: { label: string; area: { name: string; score: number | null } | null | undefined; tone: "green" | "amber" }) {
  const styles = tone === "green" ? "bg-good/12 text-good" : "bg-warn/12 text-warn";
  return <div className={`rounded-lg px-3 py-2 ${styles}`}><p className="text-[11px] font-semibold">{label}</p><p className="mt-1 text-sm font-semibold">{area ? `${area.name} · ${area.score}/100` : "Not enough scored interviews yet"}</p></div>;
}
