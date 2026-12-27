"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CircleCheck, CircleDashed, CircleDot, CircleX } from "lucide-react";
import CompletedInterviews, { InterviewPicker } from "@/components/reports/CompletedInterviews";
import { buildResumeMap, type SkillResult, type SkillStatus } from "@/lib/reports/practice-data";
import type { InterviewReportRecord } from "@/lib/reports/report-data";

const STATUS: Record<SkillStatus, { label: string; tone: string; icon: typeof CircleCheck }> = {
  shown: { label: "Shown", tone: "text-good", icon: CircleCheck },
  partly: { label: "Partly shown", tone: "text-warn", icon: CircleDot },
  not_shown: { label: "Not shown", tone: "text-bad", icon: CircleX },
  not_asked: { label: "Not asked", tone: "text-soft", icon: CircleDashed },
};

function SkillList({ items }: { items: SkillResult[] }) {
  return <ul className="mt-4 divide-y divide-line">{items.map((item) => {
    const { label, tone, icon: Icon } = STATUS[item.status];
    return <li key={item.skill} className="grid gap-x-5 gap-y-1 py-4 text-sm sm:grid-cols-[180px_130px_minmax(0,1fr)]">
      <span className="font-semibold text-ink">{item.skill}</span>
      <span className={`flex items-center gap-1.5 self-start font-medium ${tone}`}><Icon size={16} aria-hidden /> {label}</span>
      <div className="space-y-2 leading-6 text-soft">{item.answers.length ? item.answers.map((answer, index) => <div key={index}><p>{answer.evidence || "The answer was graded without a note."}</p>{answer.gap && <p><span className="font-medium text-ink">Missing:</span> {answer.gap}</p>}</div>) : <p>The interview did not reach this skill.</p>}</div>
    </li>;
  })}</ul>;
}

function TruthMap({ reports }: { reports: InterviewReportRecord[] }) {
  const requested = useSearchParams().get("id");
  const [selected, setSelected] = useState(requested || "");
  const report = reports.find((item) => item.id === selected) || reports[0];
  const { skills, otherTopics } = buildResumeMap(report);
  const count = (status: SkillStatus) => skills.filter((item) => item.status === status).length;

  return <>
    <div className="flex flex-wrap items-end justify-between gap-4"><div className="min-w-0 flex-1"><InterviewPicker reports={reports} selected={report.id} onSelect={setSelected} /></div><Link href={`/reports/${report.id}`} className="rounded-lg border border-beam/40 bg-panel px-4 py-2.5 text-sm font-medium text-beam hover:bg-glow">Open report</Link></div>
    <section className="mt-5 rounded-2xl border border-line bg-panel p-5 shadow-sm sm:p-6"><h2 className="text-lg font-semibold text-ink">Skills in your resume</h2>
      {skills.length ? <><p className="mt-1 text-sm leading-6 text-soft">{skills.length} {skills.length === 1 ? "skill" : "skills"}: {(["shown", "partly", "not_shown", "not_asked"] as const).map((status) => `${count(status)} ${STATUS[status].label.toLowerCase()}`).join(", ")}. A skill counts as shown when your best answer about it was good or excellent.</p><SkillList items={skills} /></>
        : <p className="mt-2 text-sm leading-6 text-soft">No known skill names were found in the resume used for this interview.</p>}
    </section>
    {otherTopics.length > 0 && <section className="mt-5 rounded-2xl border border-line bg-panel p-5 shadow-sm sm:p-6"><h2 className="text-lg font-semibold text-ink">Other topics you were asked about</h2><SkillList items={otherTopics} /></section>}
    {!report.answers.length && <p className="mt-5 text-sm text-soft">No answers were graded in this interview, so nothing could be compared with the resume.</p>}
  </>;
}

export default function ResumeTruthMapPage() {
  return <CompletedInterviews only="resume" eyebrow="RESUME INTERVIEWS" title="Resume truth map" description="Compares the skills in your resume with what you showed when you were asked about them." emptyText="Finish an interview based on your resume and each skill in it will be compared with your answers here.">
    {(reports) => <Suspense><TruthMap reports={reports} /></Suspense>}
  </CompletedInterviews>;
}
