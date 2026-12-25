"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BriefcaseBusiness, FileText, LoaderCircle, Play } from "lucide-react";
import type { InterviewReportRecord } from "@/lib/reports/report-data";

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric" }).format(new Date(value));
}

export default function ReportsPage() {
  const [reports, setReports] = useState<InterviewReportRecord[]>([]);
  const [filter, setFilter] = useState<"all" | "resume" | "role">("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    fetch("/api/reports", { cache: "no-store" }).then(async (response) => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Reports could not be loaded.");
      if (active) setReports(data.reports || []);
    }).catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : "Reports could not be loaded."); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  const visible = useMemo(() => reports.filter((report) => filter === "all" || report.interviewType === filter), [reports, filter]);
  return <div className="mx-auto max-w-7xl px-4 py-9 sm:px-6 lg:px-8">
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-semibold text-blue-700">YOUR HISTORY</p><h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-950">Interview reports</h1><p className="mt-2 text-sm text-slate-600">Completed interview sessions and their individual results.</p></div><Link href="/setup" className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700"><Play size={16} /> Start interview</Link></div>
    <div className="mb-5 flex flex-wrap gap-2">{([{ id: "all", label: `All reports (${reports.length})` }, { id: "resume", label: `Resume interviews (${reports.filter((report) => report.interviewType === "resume").length})` }, { id: "role", label: `Role-based interviews (${reports.filter((report) => report.interviewType === "role").length})` }] as const).map((tab) => <button type="button" key={tab.id} onClick={() => setFilter(tab.id)} className={`rounded-full border px-4 py-2 text-sm font-medium ${filter === tab.id ? "border-blue-600 bg-blue-50 text-blue-700" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}>{tab.label}</button>)}</div>
    {error && <div role="alert" className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">{error}</div>}
    {loading ? <div className="grid min-h-52 place-items-center rounded-2xl border border-slate-200 bg-white"><LoaderCircle className="animate-spin text-blue-600" /></div> : visible.length === 0 ? <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center"><span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-blue-50 text-blue-700">{filter === "resume" ? <FileText size={25} /> : <BriefcaseBusiness size={25} />}</span><h2 className="mt-5 text-xl font-semibold text-slate-950">{reports.length ? "No reports in this category" : "No completed interviews yet"}</h2><p className="mx-auto mt-2 max-w-md text-sm text-slate-600">{reports.length ? "Choose another interview type or complete a new practice session." : "Your report will appear here after you complete your first interview."}</p><Link href="/setup" className="mt-6 inline-flex rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">Start an interview</Link></section> : <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="hidden grid-cols-[1.3fr_1fr_140px_120px_130px] gap-4 border-b border-slate-200 bg-slate-50 px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500 md:grid"><span>Interview</span><span>Role or resume</span><span>Date</span><span>Duration</span><span>Overall score</span></div><div className="divide-y divide-slate-100">{visible.map((report) => <article key={report.id} className="grid gap-3 px-5 py-4 md:grid-cols-[1.3fr_1fr_140px_120px_130px] md:items-center"><div className="flex items-center gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-blue-50 text-blue-700">{report.interviewType === "resume" ? <FileText size={17} /> : <BriefcaseBusiness size={17} />}</span><span className="text-sm font-semibold text-slate-900">{report.interviewType === "resume" ? "Resume interview" : "Role-based interview"}</span></div><div><p className="text-sm text-slate-800">{report.title}</p><p className="mt-1 text-xs text-slate-500 md:hidden">{formatDate(report.date)} · {report.durationMinutes} min</p></div><span className="hidden text-sm text-slate-600 md:block">{formatDate(report.date)}</span><span className="hidden text-sm text-slate-600 md:block">{report.durationMinutes} min</span><div className="flex items-center justify-between gap-3 md:contents"><span className="text-sm font-semibold text-slate-900 md:text-left">{report.overallScore === null ? "Not scored" : `${report.overallScore} / 100`}</span><Link href={`/reports/${report.id}`} className="rounded-lg border border-blue-200 px-3 py-2 text-center text-sm font-medium text-blue-700 hover:bg-blue-50">View report</Link></div></article>)}</div></div>}
  </div>;
}
