"use client";

import { Suspense, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import CompletedInterviews, { InterviewPicker } from "@/components/reports/CompletedInterviews";
import { turnAt } from "@/lib/reports/practice-data";
import type { InterviewReportRecord } from "@/lib/reports/report-data";

const GRADES = ["", "No answer", "Weak", "Acceptable", "Good", "Excellent"];
const GRADE_TONE = ["", "text-rose-700", "text-amber-800", "text-slate-700", "text-emerald-700", "text-emerald-700"];
const clock = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

function Replay({ reports }: { reports: InterviewReportRecord[] }) {
  const requested = useSearchParams().get("id");
  const [selected, setSelected] = useState(requested || "");
  const [active, setActive] = useState<string | null>(null);
  const transcript = useRef<HTMLOListElement>(null);
  const report = reports.find((item) => item.id === selected) || reports[0];

  const goTo = (atSeconds: number) => {
    const id = turnAt(report.turns, atSeconds);
    setActive(id);
    if (id) transcript.current?.querySelector(`[data-turn="${CSS.escape(id)}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  return <>
    <div className="flex flex-wrap items-end justify-between gap-4"><div className="min-w-0 flex-1"><InterviewPicker reports={reports} selected={report.id} onSelect={(id) => { setSelected(id); setActive(null); }} /></div><Link href={`/reports/${report.id}`} className="rounded-lg border border-blue-200 bg-white px-4 py-2.5 text-sm font-medium text-blue-700 hover:bg-blue-50">Open report</Link></div>
    <div className="mt-5 grid items-start gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="font-semibold text-slate-950">Graded answers</h2>
        {report.answers.length ? <><p className="mt-1 text-sm text-slate-600">Choose one to jump to that part of the conversation.</p>
          <ol className="mt-3 max-h-[60vh] divide-y divide-slate-100 overflow-y-auto">{report.answers.map((answer, index) => <li key={index}><button type="button" onClick={() => goTo(answer.atSeconds)} className="w-full rounded-lg px-2 py-3 text-left text-sm hover:bg-slate-50">
            <span className="flex items-baseline justify-between gap-3"><span className="font-medium text-slate-900">{answer.skill}</span><span className="tabular-nums text-slate-600">{clock(answer.atSeconds)}</span></span>
            <span className={`mt-0.5 block font-semibold ${GRADE_TONE[answer.score]}`}>{GRADES[answer.score]}</span>
            {answer.gap && <span className="mt-0.5 block leading-6 text-slate-600">Missing: {answer.gap}</span>}
          </button></li>)}</ol></> : <p className="mt-2 text-sm leading-6 text-slate-600">No answers were graded in this interview.</p>}
      </section>
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="font-semibold text-slate-950">What was said</h2><p className="mt-1 text-sm text-slate-600">The saved text of the conversation. Sound and video are not recorded.</p>
        {report.turns.length ? <ol ref={transcript} className="mt-4 max-h-[70vh] space-y-3 overflow-y-auto pr-1">{report.turns.map((turn) => <li key={turn.id} data-turn={turn.id} className={`rounded-xl border p-4 ${active === turn.id ? "border-blue-600 bg-blue-50" : turn.role === "candidate" ? "border-slate-200 bg-slate-50" : "border-slate-200 bg-white"}`}>
          <p className="flex justify-between gap-3 text-sm"><span className="font-semibold text-slate-900">{turn.role === "candidate" ? "You" : turn.speaker}</span><span className="tabular-nums text-slate-600">{turn.timestamp}</span></p>
          <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">{turn.text}</p>
        </li>)}</ol> : <p className="mt-4 text-sm text-slate-600">Nothing was said in this interview, so there is no text to show.</p>}
      </section>
    </div>
  </>;
}

export default function InterviewReplayPage() {
  return <CompletedInterviews eyebrow="YOUR HISTORY" title="Interview replay" description="Read a finished interview again and see how each answer was graded." emptyText="Finish an interview and its conversation will appear here.">
    {(reports) => <Suspense><Replay reports={reports} /></Suspense>}
  </CompletedInterviews>;
}
