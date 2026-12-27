"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { topicById } from "@/lib/aptitude/topics";
import { ACCENT, type Assessment } from "./client";
import QuestionCard, { Solution } from "./QuestionCard";

type View = "wrong" | "skipped" | "right" | "all";

export default function AssessmentResults({ test, onNew }: { test: Assessment; onNew: () => void }) {
  const results = test.results!;
  const [view, setView] = useState<View>(results.incorrectCount ? "wrong" : "all");
  const [open, setOpen] = useState<string | null>(null);
  const outcomes = useMemo(() => new Map(results.outcomes.map((item) => [item.questionId, item])), [results.outcomes]);
  const kind = (id: string) => { const item = outcomes.get(id)!; return item.correct ? "right" : item.selectedOption === null ? "skipped" : "wrong"; };
  const shown = test.questions.filter((question) => outcomes.has(question.id) && (view === "all" || kind(question.id) === view));
  const weak = [...results.topicScores].filter((topic) => topic.accuracy < 60).sort((a, b) => a.accuracy - b.accuracy).slice(0, 4);
  const views: Array<[View, string, number]> = [["wrong", "Wrong", results.incorrectCount], ["skipped", "Not answered", results.unansweredCount], ["right", "Right", results.correctCount], ["all", "All", results.total]];

  return <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
    <header className="grid items-center gap-8 md:grid-cols-[1fr_1.1fr]">
      <div><p className="text-7xl font-bold tracking-tighter tabular-nums text-ink sm:text-8xl">{results.score}%</p><h1 className="mt-3 text-xl font-semibold text-ink">{results.correctCount} right out of {results.total}</h1>
        <p className="mt-1 text-soft">{test.status === "expired" ? "Time ran out, so the test was submitted for you." : `${results.incorrectCount} wrong and ${results.unansweredCount} not answered, in a ${test.minutes}-minute test.`}</p>
        <div className="mt-6 flex flex-wrap gap-2.5"><button type="button" onClick={onNew} className="rounded-xl bg-lamp px-5 py-3 font-semibold text-night hover:bg-lamp-bright">Set another test</button><Link href="/aptitude" className="rounded-xl border border-edge bg-panel px-5 py-3 font-semibold text-ink hover:border-edge">Practise topics</Link></div></div>
      {/* The whole test as one answer sheet: green right, red wrong, empty not answered. */}
      <div className="rounded-3xl border border-line bg-panel p-5"><div className="grid grid-cols-10 gap-2 sm:grid-cols-12">{test.questions.map((question, index) => <motion.button key={question.id} type="button" initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: Math.min(index * 0.012, 0.9), type: "spring", stiffness: 500, damping: 30 }} onClick={() => { setView("all"); setOpen(question.id); requestAnimationFrame(() => document.getElementById(`q-${question.id}`)?.scrollIntoView({ block: "start" })); }} aria-label={`Question ${index + 1}, ${kind(question.id)}`} className={`grid aspect-square place-items-center rounded-full border-[1.5px] text-[11px] font-semibold tabular-nums ${{ right: "border-good bg-good text-on", wrong: "border-bad bg-bad text-on", skipped: "border-edge text-faint" }[kind(question.id)]}`}>{index + 1}</motion.button>)}</div></div>
    </header>

    <section className="mt-12"><h2 className="text-lg font-semibold text-ink">By topic</h2><ul className="mt-3 grid gap-x-10 gap-y-4 sm:grid-cols-2">{results.topicScores.map((topic) => { const section = topicById(topic.topicId)!.section; return <li key={topic.topicId}><div className="mb-1.5 flex justify-between gap-3 text-sm"><Link href={`/aptitude/practice?topic=${topic.topicId}`} className="font-medium text-ink hover:underline">{topic.name}</Link><span className="tabular-nums text-soft">{topic.correct} of {topic.total}</span></div><div className="h-2 overflow-hidden rounded-full bg-raised"><div className={`h-full rounded-full ${ACCENT[section].fill}`} style={{ width: `${topic.accuracy}%` }} /></div></li>; })}</ul>
      {weak.length > 0 && <p className="mt-6 text-soft">Work on {weak.map((topic, index) => <span key={topic.topicId}>{index ? (index === weak.length - 1 ? " and " : ", ") : ""}<Link href={`/aptitude/practice?topic=${topic.topicId}`} className="font-semibold text-beam hover:underline">{topic.name}</Link></span>)} next.</p>}</section>

    <section className="mt-12"><div className="flex flex-wrap items-center gap-2"><h2 className="mr-auto text-lg font-semibold text-ink">Check your answers</h2>{views.map(([id, label, count]) => <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)} className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ${view === id ? "bg-ink text-page" : "bg-panel text-soft hover:bg-line"}`}>{label} <span className="tabular-nums opacity-70">{count}</span></button>)}</div>
      <ul className="mt-4 space-y-2.5">{shown.map((question) => { const outcome = outcomes.get(question.id)!; const expanded = open === question.id; return <li key={question.id} id={`q-${question.id}`} className="scroll-mt-20 rounded-2xl border border-line bg-panel"><button type="button" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : question.id)} className="flex w-full items-center gap-3 p-4 text-left"><span className={`size-3 shrink-0 rounded-full border-[1.5px] ${{ right: "border-good bg-good", wrong: "border-bad bg-bad", skipped: "border-edge" }[kind(question.id)]}`} /><span className="min-w-0 flex-1 truncate font-medium text-ink">{test.questions.indexOf(question) + 1}. {question.prompt.split("\n")[0]}</span><ChevronDown size={18} className={`text-faint transition-transform ${expanded ? "rotate-180" : ""}`} /></button>{expanded && <div className="border-t border-line p-5"><QuestionCard question={question} selected={outcome.selectedOption} answer={outcome} /><Solution answer={outcome} correct={outcome.selectedOption === null ? null : outcome.correct} /></div>}</li>; })}
        {!shown.length && <li className="rounded-2xl bg-panel p-8 text-center text-soft">No questions here.</li>}</ul></section>
  </div>;
}
