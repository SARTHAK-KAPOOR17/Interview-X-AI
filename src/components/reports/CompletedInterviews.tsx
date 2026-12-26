"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { ClipboardList, LoaderCircle } from "lucide-react";
import type { InterviewReportRecord } from "@/lib/reports/report-data";

type Loaded = { state: "loading" } | { state: "error"; message: string } | { state: "ready"; reports: InterviewReportRecord[]; stored: boolean };

export const formatDate = (value: string) => new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric" }).format(new Date(value));

function Message({ title, text, href, action }: { title: string; text: string; href?: string; action?: string }) {
  return <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
    <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-blue-50 text-blue-700"><ClipboardList size={25} /></span>
    <h2 className="mt-5 text-xl font-semibold text-slate-950">{title}</h2>
    <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">{text}</p>
    {href && action && <Link href={href} className="mt-6 inline-flex rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">{action}</Link>}
  </section>;
}

/** Loads the person's completed interviews, and says so plainly when there are none. */
export default function CompletedInterviews({ eyebrow, title, description, emptyText, only, children }: {
  eyebrow: string; title: string; description: string; emptyText: string;
  only?: "resume";
  children: (reports: InterviewReportRecord[]) => ReactNode;
}) {
  const [data, setData] = useState<Loaded>({ state: "loading" });
  useEffect(() => {
    let active = true;
    fetch("/api/reports", { cache: "no-store" }).then(async (response) => {
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Your interviews could not be loaded.");
      if (active) setData({ state: "ready", reports: result.reports || [], stored: result.persistenceAvailable !== false });
    }).catch((reason: unknown) => { if (active) setData({ state: "error", message: reason instanceof Error ? reason.message : "Your interviews could not be loaded." }); });
    return () => { active = false; };
  }, []);

  const reports = data.state === "ready" ? data.reports.filter((report) => !only || report.interviewType === only) : [];
  return <div className="mx-auto max-w-5xl px-4 py-9 sm:px-6 lg:px-8">
    <header className="mb-7"><p className="text-sm font-semibold text-blue-700">{eyebrow}</p><h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-950">{title}</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">{description}</p></header>
    {data.state === "loading" ? <div role="status" aria-label="Loading your interviews" className="grid min-h-52 place-items-center rounded-2xl border border-slate-200 bg-white"><LoaderCircle className="animate-spin text-blue-600" /></div>
      : data.state === "error" ? <div role="alert"><Message title="Could not load your interviews" text={data.message} /></div>
      : !data.stored ? <Message title="Interview history is not set up" text="This server does not save interviews yet, so there are no results to show." />
      : reports.length === 0 ? <Message title={only && data.reports.length ? "No resume interviews yet" : "No interviews yet"} text={emptyText} href="/setup" action="Start an interview" />
      : children(reports)}
  </div>;
}

export function InterviewPicker({ reports, selected, onSelect }: { reports: InterviewReportRecord[]; selected: string; onSelect: (id: string) => void }) {
  return <label className="block text-sm font-medium text-slate-700">Interview
    <select value={selected} onChange={(event) => onSelect(event.target.value)} className="mt-1.5 block w-full max-w-xl rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900">
      {reports.map((report) => <option key={report.id} value={report.id}>{report.title} · {formatDate(report.date)}{report.overallScore === null ? "" : ` · ${report.overallScore} / 100`}</option>)}
    </select>
  </label>;
}
