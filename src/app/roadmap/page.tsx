"use client";

import Link from "next/link";
import CompletedInterviews, { formatDate } from "@/components/reports/CompletedInterviews";
import { buildRoadmap, type RoadmapItem } from "@/lib/reports/practice-data";
import type { InterviewReportRecord } from "@/lib/reports/report-data";

const panel = "mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6";

function Source({ item }: { item: RoadmapItem }) {
  return <Link href={`/reports/${item.reportId}`} className="text-blue-700 underline-offset-2 hover:underline">{item.interviewTitle}, {formatDate(item.date)}</Link>;
}

function Roadmap({ reports }: { reports: InterviewReportRecord[] }) {
  const { toPractise, improved, findings, advice } = buildRoadmap(reports);
  const graded = reports.some((report) => report.answers.length > 0);
  return <>
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><h2 className="text-lg font-semibold text-slate-950">Topics to practise</h2>
      {toPractise.length ? <><p className="mt-1 text-sm text-slate-600">Weakest first. Grades are out of 5 and come from the latest interview that covered the topic.</p>
        <ol className="mt-3 divide-y divide-slate-100">{toPractise.map((item) => <li key={item.topic} className="grid gap-x-5 gap-y-1 py-4 text-sm sm:grid-cols-[minmax(0,1fr)_110px]">
          <div><p className="font-semibold text-slate-900">{item.topic}</p>{item.gaps.map((gap) => <p key={gap} className="mt-0.5 leading-6 text-slate-600"><span className="font-medium text-slate-800">Missing:</span> {gap}</p>)}<p className="mt-1"><Source item={item} /></p></div>
          <p className="text-slate-600 sm:text-right"><strong className="tabular-nums text-slate-900">{item.score} of 5</strong>{item.previousScore !== null && <span className="block">Before: {item.previousScore}</span>}</p>
        </li>)}</ol></>
        : <p className="mt-2 text-sm leading-6 text-slate-600">{graded ? "Every topic in your latest interviews was graded good or better. Try a harder level or another role." : "None of your interviews has graded answers yet. Finish an interview and answer a few questions to see what to practise."}</p>}
    </section>
    {improved.length > 0 && <section className={panel}><h2 className="text-lg font-semibold text-slate-950">Improved since an earlier interview</h2><ul className="mt-3 divide-y divide-slate-100">{improved.map((item) => <li key={item.topic} className="flex flex-wrap items-baseline justify-between gap-3 py-3 text-sm"><span><span className="font-semibold text-slate-900">{item.topic}</span><span className="block"><Source item={item} /></span></span><span className="font-semibold tabular-nums text-emerald-700">{item.previousScore} to {item.score} of 5</span></li>)}</ul></section>}
    {findings.length > 0 && <section className={panel}><h2 className="text-lg font-semibold text-slate-950">What to review</h2><ul className="mt-3 divide-y divide-slate-100">{findings.map((item) => <li key={item.concept} className="py-4 text-sm leading-6 text-slate-600"><p className="font-semibold text-slate-900">{item.concept}</p>{item.gap && <p>{item.gap}</p>}{item.practice && <p><span className="font-medium text-slate-800">Practice:</span> {item.practice}</p>}<Link href={`/reports/${item.reportId}`} className="text-blue-700 underline-offset-2 hover:underline">Open report</Link></li>)}</ul></section>}
    {advice.length > 0 && <section className={panel}><h2 className="text-lg font-semibold text-slate-950">Advice from your latest scored interview</h2><ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-slate-700">{advice.map((item) => <li key={item}>{item}</li>)}</ul></section>}
    <div className="mt-6 flex flex-wrap gap-3"><Link href="/setup" className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">Start an interview</Link><Link href="/coding-practice" className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50">Coding practice</Link></div>
  </>;
}

export default function RoadmapPage() {
  return <CompletedInterviews eyebrow="YOUR PRACTICE" title="Practice roadmap" description="What to work on next, taken from your own interview answers." emptyText="Finish an interview and the topics you should practise will appear here.">
    {(reports) => <Roadmap reports={reports} />}
  </CompletedInterviews>;
}
