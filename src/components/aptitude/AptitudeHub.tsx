"use client";

import { useDeferredValue, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Bookmark, Check, Flame, Play, RotateCcw, Search, Timer, X } from "lucide-react";
import { APTITUDE_SECTIONS } from "@/lib/aptitude/sections";
import { APTITUDE_TOPICS, topicById, type AptitudeTopic } from "@/lib/aptitude/topics";
import type { AptitudeSection } from "@/lib/aptitude/types";
import { ACCENT, type TopicProgress } from "./client";
import { useProfile } from "./useProfile";
import WarmUp from "./WarmUp";

type Counts = Record<string, { total: number; easy: number; medium: number; hard: number }>;

/** Ten answer-sheet bubbles: each one is a tenth of the topic. */
function Bubbles({ done, total, color }: { done: number; total: number; color: string }) {
  const filled = done ? Math.max(1, Math.floor(done / total * 10)) : 0;
  return <span className="flex gap-1" role="img" aria-label={`${done} of ${total} questions tried`}>{Array.from({ length: 10 }, (_, index) => <span key={index} className="size-2.5 rounded-full border transition-colors" style={index < filled ? { background: color, borderColor: color } : { borderColor: "#cbd5e1" }} />)}</span>;
}

function TopicRow({ topic, total, progress, picked, onPick }: { topic: AptitudeTopic; total: number; progress?: TopicProgress; picked: boolean; onPick: () => void }) {
  const accent = ACCENT[topic.section];
  const accuracy = progress ? Math.round(progress.right / progress.attempts * 100) : null;
  return <li className={`group relative flex items-center gap-3 rounded-xl border bg-white p-3 pr-4 transition-colors ${picked ? `${accent.border} ${accent.soft}` : "border-slate-200 hover:border-slate-400"}`}>
    <button type="button" aria-pressed={picked} aria-label={`${picked ? "Remove" : "Add"} ${topic.name} ${picked ? "from" : "to"} your test`} onClick={onPick}
      className={`relative z-10 grid size-7 shrink-0 place-items-center rounded-full border-[1.5px] transition-colors ${picked ? `${accent.fill} ${accent.border} text-white` : "border-slate-300 text-transparent hover:border-slate-600 hover:text-slate-400"}`}><Check size={15} strokeWidth={3} /></button>
    <div className="min-w-0 flex-1">
      <Link href={`/aptitude/practice?topic=${topic.id}`} className="font-semibold text-slate-950 after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-blue-600">{topic.name}</Link>
      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600"><Bubbles done={progress?.tried || 0} total={total} color={accent.hex} /><span className="tabular-nums">{progress ? `${progress.tried} of ${total}, ${accuracy}% right` : `${total} questions`}</span></div>
    </div>
    <Play size={16} className="shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-700" aria-hidden />
  </li>;
}

export default function AptitudeHub({ counts }: { counts: Counts }) {
  const router = useRouter();
  const { status, data, error, reload } = useProfile();
  const [section, setSection] = useState<AptitudeSection>("quantitative");
  const [query, setQuery] = useState("");
  const topicsRef = useRef<HTMLDivElement>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const search = useDeferredValue(query.trim().toLowerCase());
  const profile = data?.profile;
  const totalQuestions = useMemo(() => Object.values(counts).reduce((sum, item) => sum + item.total, 0), [counts]);

  const groups = useMemo(() => {
    const visible = APTITUDE_TOPICS.filter((topic) => search ? `${topic.name} ${topic.group}`.toLowerCase().includes(search) : topic.section === section);
    return Object.entries(Object.groupBy(visible, (topic) => topic.group)) as Array<[string, AptitudeTopic[]]>;
  }, [search, section]);
  const current = APTITUDE_SECTIONS.find((item) => item.id === section)!;
  const sectionTopics = APTITUDE_TOPICS.filter((topic) => topic.section === section);
  const allPicked = sectionTopics.every((topic) => picked.includes(topic.id));
  const toggle = (id: string) => setPicked((list) => list.includes(id) ? list.filter((item) => item !== id) : [...list, id]);
  const resume = profile?.lastTopicId ? topicById(profile.lastTopicId) : null;
  const mistakes = profile ? Object.values(profile.latest).filter((right) => !right).length : 0;

  return <div className="pb-32">
    <section className="border-b border-blue-100 bg-[radial-gradient(circle_at_1px_1px,#bfd4fb_1px,transparent_0)] bg-[size:22px_22px] bg-blue-50">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_1.15fr] lg:px-8 lg:py-14">
        <div>
          <h1 className="text-4xl font-bold leading-[1.08] tracking-tight text-slate-950 sm:text-5xl">Get quick, and get it right.</h1>
          <p className="mt-5 max-w-md text-lg leading-8 text-slate-700">{totalQuestions.toLocaleString("en-IN")} questions in {APTITUDE_TOPICS.length} topics, each with a worked answer. Practise one topic at a time, or sit a test against the clock.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={resume ? `/aptitude/practice?topic=${resume.id}` : "/aptitude/practice?topic=number-system"} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white transition-colors hover:bg-blue-700"><Play size={17} fill="currentColor" />{resume ? `Continue ${resume.name}` : "Start practising"}</Link>
            <Link href="/aptitude/assessment" className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 font-semibold text-slate-900 transition-colors hover:border-slate-500"><Timer size={17} />Take a timed test</Link>
          </div>
          {profile && profile.attempts > 0 && <dl className="mt-9 flex flex-wrap gap-x-8 gap-y-3 text-slate-700">
            <div className="flex items-baseline gap-2"><dd className="text-2xl font-bold tabular-nums text-slate-950">{profile.attempts.toLocaleString("en-IN")}</dd><dt>answered</dt></div>
            <div className="flex items-baseline gap-2"><dd className="text-2xl font-bold tabular-nums text-slate-950">{profile.accuracy}%</dd><dt>right</dt></div>
            <div className="flex items-baseline gap-2"><dd className="flex items-center gap-1 text-2xl font-bold tabular-nums text-slate-950"><Flame size={20} className="text-orange-500" />{profile.streakDays}</dd><dt>day streak</dt></div>
          </dl>}
          {status === "signed-out" && <p className="mt-8 text-slate-700"><Link href="/login?next=/aptitude" className="font-semibold text-blue-700 underline underline-offset-4">Sign in</Link> to save your progress and take timed tests.</p>}
          {status === "error" && <p role="alert" className="mt-8 flex flex-wrap items-center gap-3 text-sm text-rose-800">{error}<button type="button" onClick={reload} className="inline-flex items-center gap-1.5 font-semibold underline"><RotateCcw size={14} />Retry</button></p>}
        </div>
        <WarmUp />
      </div>
    </section>

    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      {profile && (profile.weakTopics.length > 0 || mistakes > 0 || data.bookmarks.length > 0) && <section className="flex flex-wrap items-center gap-2.5 pt-8 text-sm" aria-label="Revise">
        <h2 className="mr-1 font-semibold text-slate-950">Revise next</h2>
        {mistakes > 0 && <Link href="/aptitude/practice?set=mistakes" className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3.5 py-2 font-medium text-rose-800 hover:bg-rose-100"><X size={14} />{mistakes} to correct</Link>}
        {data.bookmarks.length > 0 && <Link href="/aptitude/practice?set=bookmarks" className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3.5 py-2 font-medium text-amber-900 hover:bg-amber-100"><Bookmark size={14} />{data.bookmarks.length} saved</Link>}
        {profile.weakTopics.map((id) => <Link key={id} href={`/aptitude/practice?topic=${id}`} className="rounded-full border border-slate-300 bg-white px-3.5 py-2 font-medium text-slate-800 hover:border-slate-500">{topicById(id)?.name}</Link>)}
      </section>}

      <div ref={topicsRef} className="scroll-mt-20" />
      <div className="sticky top-16 z-20 -mx-4 mt-6 flex flex-wrap items-center gap-3 border-b border-slate-200 bg-slate-50/95 px-4 py-3 backdrop-blur sm:mx-0 sm:px-0">
        <div role="tablist" aria-label="Aptitude sections" className="flex max-w-full gap-1 overflow-x-auto">
          {APTITUDE_SECTIONS.map((item) => {
            const active = !search && item.id === section;
            return <button key={item.id} type="button" role="tab" aria-selected={active} onClick={() => { setSection(item.id); setQuery(""); topicsRef.current?.scrollIntoView({ block: "start" }); }} className={`relative whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors ${active ? "text-white" : "text-slate-600 hover:text-slate-950"}`}>
              {active && <motion.span layoutId="aptitude-section" className={`absolute inset-0 rounded-lg ${ACCENT[item.id].fill}`} transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
              <span className="relative">{item.title}</span>
            </button>;
          })}
        </div>
        <label className="relative ml-auto w-full sm:w-64"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" /><span className="sr-only">Find a topic</span><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a topic" className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100" /></label>
      </div>

      {!search && <div className="mt-7 flex flex-wrap items-end justify-between gap-4">
        <div><h2 className="text-2xl font-bold tracking-tight text-slate-950">{current.title}</h2><p className="mt-1 max-w-2xl text-slate-600">{current.description}</p></div>
        <div className="flex flex-wrap gap-2 text-sm font-semibold">
          <Link href={`/aptitude/practice?section=${section}`} className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-slate-800 hover:border-slate-500">Practise a mixed set</Link>
          <button type="button" onClick={() => setPicked((list) => allPicked ? list.filter((id) => topicById(id)?.section !== section) : [...new Set([...list, ...sectionTopics.map((topic) => topic.id)])])} className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-slate-800 hover:border-slate-500">{allPicked ? "Clear this section" : "Select all for a test"}</button>
        </div>
      </div>}

      <div className="mt-6 space-y-8">
        {groups.map(([group, topics]) => <section key={group}><h3 className="mb-3 font-semibold text-slate-700">{group}</h3><ul className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">{topics.map((topic) => <TopicRow key={topic.id} topic={topic} total={counts[topic.id].total} progress={profile?.topics[topic.id]} picked={picked.includes(topic.id)} onPick={() => toggle(topic.id)} />)}</ul></section>)}
        {!groups.length && <p className="rounded-xl bg-white p-8 text-center text-slate-600">No topic matches “{query}”. Try a shorter word, such as “ratio” or “series”.</p>}
      </div>
    </div>

    <AnimatePresence>{picked.length > 0 && <motion.div initial={{ y: 90 }} animate={{ y: 0 }} exit={{ y: 90 }} transition={{ type: "spring", stiffness: 420, damping: 38 }} className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-800 bg-slate-950 text-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3.5 sm:px-6 lg:px-8"><p className="mr-auto font-medium" aria-live="polite">{picked.length === 1 ? topicById(picked[0])?.name : `${picked.length} topics selected`}</p>
        <button type="button" onClick={() => setPicked([])} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:text-white">Clear</button>
        <button type="button" onClick={() => router.push(`/aptitude/assessment?topics=${picked.join(",")}`)} className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-blue-50"><Timer size={16} />Build a timed test</button></div>
    </motion.div>}</AnimatePresence>
  </div>;
}
