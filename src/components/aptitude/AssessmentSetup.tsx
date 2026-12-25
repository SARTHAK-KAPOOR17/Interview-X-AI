"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Check, ChevronDown, Loader2 } from "lucide-react";
import { estimateQuestions, type AssessmentLevel } from "@/lib/aptitude/assessment-math";
import { APTITUDE_SECTIONS } from "@/lib/aptitude/sections";
import { APTITUDE_TOPICS, topicById } from "@/lib/aptitude/topics";
import type { AptitudeSection } from "@/lib/aptitude/types";
import { ACCENT, type Profile } from "./client";

export type TestConfig = { topicIds: string[]; minutes: number; level: AssessmentLevel; pace: number };
const LEVELS: Array<[AssessmentLevel, string, string]> = [["easy", "Easy", "Mostly easy, some medium"], ["balanced", "Balanced", "Like a real exam"], ["hard", "Hard", "Mostly hard, some medium"]];
const PACES: Array<[number, string, string]> = [[1.3, "Relaxed", "30% more time each"], [1, "Exam", "Standard exam time"], [0.75, "Fast", "25% less time each"]];
const TIMES = [10, 20, 30, 45, 60, 90, 120];

function Choice<T extends string | number>({ label, options, value, onChange }: { label: string; options: Array<[T, string, string]>; value: T; onChange: (value: T) => void }) {
  return <fieldset><legend className="mb-2.5 font-semibold text-slate-950">{label}</legend><div className="grid grid-cols-3 gap-2">{options.map(([id, name, hint]) => <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)} className={`rounded-xl border-[1.5px] p-3 text-left transition-colors ${value === id ? "border-blue-600 bg-blue-50" : "border-slate-200 bg-white hover:border-slate-400"}`}><span className="block font-semibold text-slate-950">{name}</span><span className="mt-0.5 block text-xs leading-4 text-slate-600">{hint}</span></button>)}</div></fieldset>;
}

export default function AssessmentSetup({ initialTopics, history, busy, error, onStart }: { initialTopics: string[]; history: Profile["assessments"]; busy: boolean; error: string; onStart: (config: TestConfig) => void }) {
  const [topicIds, setTopicIds] = useState<string[]>(initialTopics);
  const [minutes, setMinutes] = useState(initialTopics.length === 1 ? 20 : 30);
  const [level, setLevel] = useState<AssessmentLevel>("balanced");
  const [pace, setPace] = useState(1);
  const [open, setOpen] = useState<AptitudeSection | null>(initialTopics.length ? topicById(initialTopics[0])?.section || null : null);
  const topics = useMemo(() => APTITUDE_TOPICS.filter((topic) => topicIds.includes(topic.id)), [topicIds]);
  const count = estimateQuestions(topics, minutes, level, pace);
  const toggle = (ids: string[]) => setTopicIds((list) => ids.every((id) => list.includes(id)) ? list.filter((id) => !ids.includes(id)) : [...new Set([...list, ...ids])]);
  const finished = history.filter((item) => item.status !== "in_progress");

  return <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
    <h1 className="text-4xl font-bold tracking-tight text-slate-950">Set your own test</h1>
    <p className="mt-3 max-w-2xl text-lg text-slate-700">Choose the topics and the time. The time decides how many questions you get.</p>
    <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
      <section aria-labelledby="topics-heading">
        <div className="mb-3 flex items-center justify-between"><h2 id="topics-heading" className="text-lg font-semibold text-slate-950">Topics</h2><button type="button" onClick={() => toggle(APTITUDE_TOPICS.map((topic) => topic.id))} className="rounded-lg px-3 py-1.5 text-sm font-semibold text-blue-700 hover:bg-blue-50">{topicIds.length === APTITUDE_TOPICS.length ? "Clear all" : "Select all"}</button></div>
        <div className="space-y-3">{APTITUDE_SECTIONS.map((section) => {
          const own = APTITUDE_TOPICS.filter((topic) => topic.section === section.id);
          const picked = own.filter((topic) => topicIds.includes(topic.id)).length;
          const accent = ACCENT[section.id];
          const expanded = open === section.id;
          return <div key={section.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="flex items-center gap-3 p-4">
              <button type="button" role="checkbox" aria-checked={picked === own.length ? true : picked ? "mixed" : false} aria-label={`All of ${section.title}`} onClick={() => toggle(own.map((topic) => topic.id))} className={`grid size-7 shrink-0 place-items-center rounded-full border-[1.5px] transition-colors ${picked === own.length ? `${accent.fill} ${accent.border} text-white` : picked ? `${accent.border} ${accent.text}` : "border-slate-300 text-transparent hover:border-slate-600"}`}>{picked && picked < own.length ? <span className={`size-3 rounded-full ${accent.fill}`} /> : <Check size={15} strokeWidth={3} />}</button>
              <button type="button" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : section.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left"><span className="min-w-0 flex-1"><span className="block font-semibold text-slate-950">{section.title}</span><span className="block text-sm text-slate-600">{picked ? `${picked} of ${own.length} topics` : `${own.length} topics`}</span></span><ChevronDown size={18} className={`text-slate-500 transition-transform ${expanded ? "rotate-180" : ""}`} /></button>
            </div>
            {expanded && <div className="space-y-4 border-t border-slate-100 p-4">{Object.entries(Object.groupBy(own, (topic) => topic.group)).map(([group, list]) => <div key={group}><button type="button" onClick={() => toggle(list!.map((topic) => topic.id))} className="mb-2 text-sm font-medium text-slate-600 hover:text-slate-950 hover:underline">{group}</button><div className="flex flex-wrap gap-2">{list!.map((topic) => { const on = topicIds.includes(topic.id); return <button key={topic.id} type="button" aria-pressed={on} onClick={() => toggle([topic.id])} className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${on ? `${accent.fill} ${accent.border} text-white` : "border-slate-300 text-slate-800 hover:border-slate-600"}`}>{topic.name}</button>; })}</div></div>)}</div>}
          </div>;
        })}</div>
      </section>

      <section aria-label="Time and difficulty" className="space-y-7 self-start rounded-3xl border border-slate-200 bg-white p-6 lg:sticky lg:top-24">
        <div>
          <div className="flex items-baseline justify-between"><label htmlFor="minutes" className="font-semibold text-slate-950">Time</label><output htmlFor="minutes" className="text-slate-700"><b className="text-3xl font-bold tabular-nums text-slate-950">{minutes}</b> min</output></div>
          <input id="minutes" type="range" min={5} max={180} step={5} value={minutes} onChange={(event) => setMinutes(Number(event.target.value))} className="mt-3 w-full accent-blue-600" />
          <div className="mt-2 flex justify-between">{TIMES.map((time) => <button key={time} type="button" onClick={() => setMinutes(time)} aria-label={`${time} minutes`} className={`rounded-md px-2 py-1 text-sm tabular-nums ${minutes === time ? "bg-slate-950 font-semibold text-white" : "text-slate-600 hover:bg-slate-100"}`}>{time}</button>)}</div>
        </div>
        <Choice label="Difficulty" options={LEVELS} value={level} onChange={setLevel} />
        <Choice label="Pace" options={PACES} value={pace} onChange={setPace} />
        <div className="border-t border-slate-200 pt-5">
          <p aria-live="polite" className="text-slate-700">{count ? <>About <b className="text-2xl font-bold tabular-nums text-slate-950">{count}</b> questions from {topics.length === 1 ? topics[0].name : `${topics.length} topics`}</> : "Choose at least one topic to begin."}</p>
          {error && <p role="alert" className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">{error}</p>}
          <button type="button" disabled={!count || busy} onClick={() => onStart({ topicIds, minutes, level, pace })} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3.5 font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-45">{busy && <Loader2 size={18} className="animate-spin" />}{busy ? "Preparing your test" : "Start the test"}</button>
        </div>
      </section>
    </div>
    {finished.length > 0 && <section className="mt-12"><h2 className="text-lg font-semibold text-slate-950">Earlier tests</h2><ul className="mt-3 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">{finished.map((item) => <li key={item.assessmentId}><Link href={`/aptitude/assessment?id=${item.assessmentId}`} className="flex flex-wrap items-center gap-x-5 gap-y-1 px-5 py-4 hover:bg-slate-50"><b className="w-14 text-xl font-bold tabular-nums text-slate-950">{item.score ?? 0}%</b><span className="min-w-0 flex-1 truncate font-medium text-slate-800">{item.topicIds.slice(0, 3).map((id) => topicById(id)?.name).join(", ")}{item.topicIds.length > 3 && ` and ${item.topicIds.length - 3} more`}</span><span className="text-sm tabular-nums text-slate-600">{item.total} questions, {item.minutes} min, {new Date(item.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "short" })}</span></Link></li>)}</ul></section>}
  </div>;
}
