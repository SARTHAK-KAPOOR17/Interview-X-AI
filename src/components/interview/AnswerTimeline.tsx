import type { InterviewReportRecord } from "@/lib/reports/report-data";

const GRADES = ["", "No answer", "Weak", "Acceptable", "Good", "Excellent"];
const GRADE_TONE = ["", "text-rose-700", "text-amber-800", "text-slate-700", "text-emerald-700", "text-emerald-700"];
const time = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

/** Shows how the level rose and fell with the answers, and what each answer missed. */
export default function AnswerTimeline({ report }: { report: InterviewReportRecord }) {
  const { answers, areas, finalLevel } = report;
  if (!answers.length || !finalLevel) return null;
  return <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
    <h2 className="text-lg font-semibold text-slate-950">How the interview adapted to you</h2>
    <p className="mt-1 text-sm leading-6 text-slate-600">Good answers raise the level of the next question and weak ones lower it. You started at level {answers[0].level} and finished at level {finalLevel.level} of 5, {finalLevel.name}.</p>
    <div className="mt-5 flex h-28 items-end gap-0.5 border-b border-slate-300" role="img" aria-label={`Level of each question: ${answers.map((item) => item.level).join(", ")}`}>
      {answers.map((item, index) => <div key={index} title={`Question ${index + 1}, ${item.skill}. Level ${item.level}, ${item.levelName}. ${GRADES[item.score]}.`} className="flex h-full max-w-12 flex-1 items-end"><div className="w-full rounded-t bg-blue-600 transition-colors hover:bg-blue-800" style={{ height: `${item.level * 20}%` }} /></div>)}
    </div>
    <p className="mt-2 text-xs text-slate-500">One bar for each answer. The height is the level of the question, from 1 to 5.</p>
    <dl className="mt-6 grid gap-x-8 gap-y-3 sm:grid-cols-2">{areas.map((area) => <div key={area.name} className="flex items-baseline justify-between gap-3 border-b border-slate-100 pb-2 text-sm"><dt className="text-slate-700">{area.name}</dt><dd className="font-semibold tabular-nums text-slate-900">{area.score === null ? <span className="font-normal text-slate-500">Not shown</span> : `${area.score} of 5`}</dd></div>)}</dl>
    <details className="mt-5" open><summary className="cursor-pointer text-sm font-semibold text-slate-900">Every answer</summary>
      <ol className="mt-3 divide-y divide-slate-100">{answers.map((item, index) => <li key={index} className="grid gap-x-4 gap-y-1 py-3 text-sm sm:grid-cols-[48px_minmax(0,1fr)_110px_100px]">
        <span className="tabular-nums text-slate-500">{time(item.atSeconds)}</span>
        <div><p className="font-medium text-slate-900">{item.skill}</p>{item.evidence && <p className="mt-0.5 leading-6 text-slate-600">{item.evidence}</p>}{item.gap && <p className="mt-0.5 leading-6 text-slate-600"><span className="font-medium text-slate-800">Missing:</span> {item.gap}</p>}</div>
        <span className="text-slate-600">Level {item.level}, {item.levelName}</span>
        <span className={`font-semibold ${GRADE_TONE[item.score]}`}>{GRADES[item.score]}</span>
      </li>)}</ol>
    </details>
  </section>;
}
