"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import { catalogItem } from "@/lib/coding-practice/catalog";
import { LANGUAGE_LABEL } from "@/lib/coding-practice/starters";
import type { CodingLanguageKey } from "@/lib/coding/types";
import { STATUS_LABEL } from "./client";
import { usePersistentError } from "@/components/coding-practice/usePersistentError";
import { readPracticeApiResponse } from "@/lib/coding-practice/api-response";

const titleOf = (slug: string) => catalogItem(slug)?.title || slug.replaceAll("-", " ");
type ActivityRow = { submission_id: string; problem_slug: string; submission_status: string; created_at: string; language?: string; runtime_ms?: number | null; memory_kb?: number | null; public_tests_passed?: number; public_tests_total?: number };
type ProgressPayload = { totalSolved: number; totalSubmissions: number; acceptanceRate: number; currentStreak: number; longestStreak: number; totalActiveDays: number; todayAcceptedCount: number; dailyGoal: number; activity: Array<{ date: string; count: number }>; weeklyActivity: number; monthlyActivity: number; nextMilestone: number; attempted: number; recent: ActivityRow[] };
type SubmissionPayload = { submissions: ActivityRow[] };

export function RecordsPage({ mode }: { mode: "submissions" | "progress" }) {
  const [data, setData] = useState<ProgressPayload | SubmissionPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = usePersistentError(`ix:practice:records:${mode}`);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const endpoint = mode === "progress" ? `/api/coding-practice/progress?timezone=${encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone)}` : "/api/coding-practice/submissions";
    void fetch(endpoint, { cache: "no-store", signal: controller.signal }).then(readPracticeApiResponse).then((response: unknown) => {
      if (mode === "progress") {
        if (!response || typeof response !== "object" || !Array.isArray((response as ProgressPayload).recent)) throw new Error("The progress response was invalid. Retry loading your profile.");
        setData(response as ProgressPayload);
      } else {
        if (!response || typeof response !== "object" || !Array.isArray((response as SubmissionPayload).submissions)) throw new Error("The submission response was invalid. Retry loading your attempts.");
        setData(response as SubmissionPayload);
      }
      setError("");
    }).catch((cause: unknown) => { if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Could not load Coding Practice records."); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [mode, retry, setError]);

  const retryPanel = error && <div role="alert" className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900"><span>{error}</span><button onClick={() => { setLoading(true); setRetry((value) => value + 1); }} className="inline-flex items-center gap-2 rounded-lg border border-amber-400 px-3 py-2"><RotateCcw size={14}/>Retry</button></div>;
  if (mode === "progress") {
    const progress = data as ProgressPayload | null;
    const values: Array<[string, string | number]> = [["Solved", progress?.totalSolved ?? 0], ["Attempted", progress?.attempted ?? 0], ["Submissions", progress?.totalSubmissions ?? 0], ["Acceptance", progress ? `${progress.acceptanceRate}%` : 0], ["Current streak", progress ? `${progress.currentStreak} days` : 0], ["Longest streak", progress ? `${progress.longestStreak} days` : 0], ["Active days", progress?.totalActiveDays ?? 0]];
    return <main className="mx-auto max-w-[1320px] px-4 py-8 sm:px-6 lg:px-8"><h1 className="text-3xl font-bold">My progress</h1><p className="mt-2 text-slate-600">Your private Coding Practice profile, calculated from saved attempts. A streak day requires at least one accepted solution.</p>{retryPanel}{loading ? <p role="status" className="mt-6 text-sm text-slate-600">Loading your profile…</p> : !error && <><div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{values.map(([label, value]) => <div key={`metric:${label}`} className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-600">{label}</p><p className="mt-3 text-3xl font-bold">{value}</p></div>)}</div><ActivityHeatmap progress={progress}/><div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5"><h2 className="text-lg font-semibold">Recent activity</h2>{progress?.recent?.length ? <div className="mt-4 space-y-2">{progress.recent.map((row) => <Link href={`/coding-practice/${row.problem_slug}`} key={row.submission_id} className="flex justify-between rounded-lg bg-slate-100 p-3 text-sm transition-colors hover:bg-slate-200"><span>{titleOf(row.problem_slug)}</span><span className={row.submission_status === "accepted" ? "text-emerald-700" : "text-slate-600"}>{STATUS_LABEL[row.submission_status] || row.submission_status}, {new Date(row.created_at).toLocaleDateString()}</span></Link>)}</div> : <p className="mt-4 text-sm text-slate-500">No coding attempts yet. Complete a problem to start your profile.</p>}</div></>}</main>;
  }

  const submissions = (data as SubmissionPayload | null)?.submissions || [];
  return <main className="mx-auto max-w-[1320px] px-4 py-8 sm:px-6 lg:px-8"><h1 className="text-3xl font-bold">Submissions</h1><p className="mt-2 text-slate-600">Your saved practice attempts and execution summaries.</p>{retryPanel}{loading ? <p role="status" className="mt-6 text-sm text-slate-600">Loading submissions…</p> : !error && <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white">{submissions.length ? <><div className="hidden grid-cols-[1fr_120px_130px_150px] gap-4 border-b border-slate-200 px-5 py-3 text-sm text-slate-600 sm:grid"><span>Problem</span><span>Language</span><span>Result</span><span>Submitted</span></div>{submissions.map((row) => <div key={row.submission_id} className="grid gap-2 border-b border-slate-200 px-5 py-4 text-sm sm:grid-cols-[1fr_120px_130px_150px]"><Link className="font-medium hover:text-blue-700" href={`/coding-practice/${row.problem_slug}`}>{titleOf(row.problem_slug)}</Link><span className="text-slate-600">{LANGUAGE_LABEL[row.language as CodingLanguageKey] || row.language}</span><span className={row.submission_status === "accepted" ? "text-emerald-700" : "text-amber-700"}>{STATUS_LABEL[row.submission_status] || row.submission_status}</span><span className="text-slate-500">{row.created_at ? new Date(row.created_at).toLocaleString() : "—"}</span></div>)}</> : <p className="p-8 text-center text-sm text-slate-600">No saved submissions yet. Run and submit a solution to see it here.</p>}</div>}</main>;
}

function ActivityHeatmap({ progress }: { progress: ProgressPayload | null }) {
  const activity = progress?.activity || [];
  const firstDate = activity[0]?.date;
  const firstWeekday = firstDate ? new Date(`${firstDate}T12:00:00Z`).getUTCDay() : 0;
  const weeks = Math.ceil((activity.length + firstWeekday) / 7);
  const counts = new Map(activity.map((day) => [day.date, day.count]));
  const cells = Array.from({ length: weeks * 7 }, (_, position) => {
    const dayOffset = position - firstWeekday;
    const date = firstDate && dayOffset >= 0 ? new Date(new Date(`${firstDate}T12:00:00Z`).getTime() + dayOffset * 86_400_000).toISOString().slice(0, 10) : "";
    return { key: `${position}:${date}`, date, count: date ? counts.get(date) || 0 : 0, row: position % 7, column: Math.floor(position / 7) + 1 };
  });
  return <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5"><div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="text-lg font-semibold">Coding streak activity</h2><p className="mt-1 text-sm text-slate-600">Accepted submissions in the last 365 days: {progress?.weeklyActivity || 0} this week, {progress?.monthlyActivity || 0} this month</p></div><div className="text-right"><p className="text-sm font-medium">Daily goal: {Math.min(progress?.todayAcceptedCount || 0, progress?.dailyGoal || 1)} / {progress?.dailyGoal || 1} accepted</p><p className="mt-1 text-xs text-emerald-800">Next streak milestone: {progress?.nextMilestone || 3} days</p></div></div><div className="mt-5 overflow-x-auto pb-2"><div role="img" aria-label="Calendar heatmap of accepted coding submissions by local date" className="grid h-[92px] min-w-max grid-rows-7 gap-1" style={{ gridTemplateColumns: `repeat(${weeks}, 11px)` }}>{cells.map((cell) => <span key={cell.key} title={cell.date ? `${cell.date}: ${cell.count} accepted` : ""} className={`h-[9px] w-[9px] rounded-sm ${cell.count === 0 ? "bg-slate-200" : cell.count === 1 ? "bg-emerald-200" : cell.count < 4 ? "bg-emerald-400" : "bg-emerald-600"}`} style={{ gridColumn: cell.column, gridRow: cell.row + 1 }} />)}</div></div><div className="mt-2 flex justify-end gap-2 text-xs text-slate-500"><span>Less</span><span className="h-3 w-3 rounded-sm bg-slate-200"/><span className="h-3 w-3 rounded-sm bg-emerald-200"/><span className="h-3 w-3 rounded-sm bg-emerald-400"/><span className="h-3 w-3 rounded-sm bg-emerald-600"/><span>More</span></div></section>;
}
