"use client";

import { Suspense, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import CompletedInterviews, { InterviewPicker } from "@/components/reports/CompletedInterviews";
import { RowsSkeleton } from "@/components/ui/Skeleton";
import Problem from "@/components/ui/Problem";
import { useData } from "@/lib/client/use-data";
import { turnAt } from "@/lib/reports/practice-data";
import type { InterviewReportRecord } from "@/lib/reports/report-data";

const GRADES = ["", "No answer", "Weak", "Acceptable", "Good", "Excellent"];
const GRADE_TONE = ["", "text-bad", "text-warn", "text-soft", "text-good", "text-good"];
const clock = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

function Replay({ reports }: { reports: InterviewReportRecord[] }) {
  const requested = useSearchParams().get("id");
  const [selected, setSelected] = useState(requested || "");
  const [active, setActive] = useState<string | null>(null);
  const transcript = useRef<HTMLOListElement>(null);
  const report = reports.find((item) => item.id === selected) || reports[0];

  // The list of interviews comes without the conversations, which can be long.
  const full = useData<{ report: InterviewReportRecord }>(`/api/reports/${report.id}`), turns = full.data?.report.turns || [];

  const goTo = (atSeconds: number) => {
    const id = turnAt(turns, atSeconds);
    setActive(id);
    if (id) transcript.current?.querySelector(`[data-turn="${CSS.escape(id)}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  return <>
    <div className="flex flex-wrap items-end justify-between gap-4"><div className="min-w-0 flex-1"><InterviewPicker reports={reports} selected={report.id} onSelect={(id) => { setSelected(id); setActive(null); }} /></div><Link href={`/reports/${report.id}`} className="rounded-lg border border-beam/40 bg-panel px-4 py-2.5 text-sm font-medium text-beam hover:bg-glow">Open report</Link></div>
    <div className="mt-5 grid items-start gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
      <section className="rounded-2xl border border-line bg-panel p-5 shadow-sm"><h2 className="font-semibold text-ink">Graded answers</h2>
        {report.answers.length ? <><p className="mt-1 text-sm text-soft">Choose one to jump to that part of the conversation.</p>
          <ol className="mt-3 max-h-[60vh] divide-y divide-line overflow-y-auto">{report.answers.map((answer, index) => <li key={index}><button type="button" onClick={() => goTo(answer.atSeconds)} className="w-full rounded-lg px-2 py-3 text-left text-sm hover:bg-raised">
            <span className="flex items-baseline justify-between gap-3"><span className="font-medium text-ink">{answer.skill}</span><span className="tabular-nums text-soft">{clock(answer.atSeconds)}</span></span>
            <span className={`mt-0.5 block font-semibold ${GRADE_TONE[answer.score]}`}>{GRADES[answer.score]}</span>
            {answer.gap && <span className="mt-0.5 block leading-6 text-soft">Missing: {answer.gap}</span>}
          </button></li>)}</ol></> : <p className="mt-2 text-sm leading-6 text-soft">No answers were graded in this interview.</p>}
      </section>
      <section className="rounded-2xl border border-line bg-panel p-5 shadow-sm"><h2 className="font-semibold text-ink">What was said</h2><p className="mt-1 text-sm text-soft">The saved text of the conversation. Sound and video are not recorded.</p>
        {full.loading ? <RowsSkeleton label="Loading the conversation" rows={4} className="mt-4" /> : full.error && !full.data ? <Problem title="The conversation did not load" detail={full.error.message} onRetry={full.retry} busy={full.busy} className="mt-4" /> : turns.length ? <ol ref={transcript} className="mt-4 max-h-[70vh] space-y-3 overflow-y-auto pr-1">{turns.map((turn) => <li key={turn.id} data-turn={turn.id} className={`rounded-xl border p-4 ${active === turn.id ? "border-beam bg-glow" : turn.role === "candidate" ? "border-line bg-well" : "border-line bg-panel"}`}>
          <p className="flex justify-between gap-3 text-sm"><span className="font-semibold text-ink">{turn.role === "candidate" ? "You" : turn.speaker}</span><span className="tabular-nums text-soft">{turn.timestamp}</span></p>
          <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-6 text-soft">{turn.text}</p>
        </li>)}</ol> : <p className="mt-4 text-sm text-soft">Nothing was said in this interview, so there is no text to show.</p>}
      </section>
    </div>
  </>;
}

export default function InterviewReplayPage() {
  return <CompletedInterviews eyebrow="YOUR HISTORY" title="Interview replay" description="Read a finished interview again and see how each answer was graded." emptyText="Finish an interview and its conversation will appear here.">
    {(reports) => <Suspense><Replay reports={reports} /></Suspense>}
  </CompletedInterviews>;
}
