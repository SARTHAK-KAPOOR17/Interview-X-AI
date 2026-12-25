"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, Bookmark, ChevronLeft, ChevronRight, Lightbulb, Timer } from "lucide-react";
import { APTITUDE_SECTIONS } from "@/lib/aptitude/sections";
import { topicById } from "@/lib/aptitude/topics";
import type { AptitudeDifficulty, PublicAptitudeQuestion } from "@/lib/aptitude/types";
import { api, clock, LETTERS, LEVEL_STYLE, messageOf, type Answer } from "./client";
import QuestionCard, { Solution } from "./QuestionCard";
import { useProfile } from "./useProfile";

export type PracticeSource = { topic?: string; section?: string; set?: "mistakes" | "bookmarks" };
type Reply = Answer & { selected: number | null };
type Filter = "all" | AptitudeDifficulty | "new" | "wrong";
const FILTERS: Array<[Filter, string]> = [["all", "All"], ["easy", "Easy"], ["medium", "Medium"], ["hard", "Hard"], ["new", "Not tried"], ["wrong", "To correct"]];

function Ticker({ target }: { target: number }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const started = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => clearInterval(timer);
  }, []);
  return <span className={`inline-flex items-center gap-1.5 tabular-nums ${seconds > target ? "text-amber-700" : "text-slate-600"}`}><Timer size={15} />{clock(seconds)}<span className="text-slate-500">of {clock(target)}</span></span>;
}

export default function PracticePlayer({ source }: { source: PracticeSource }) {
  const { status, data, error: profileError, reload } = useProfile();
  const reduceMotion = useReducedMotion();
  const topic = source.topic ? topicById(source.topic) : undefined;
  const section = APTITUDE_SECTIONS.find((item) => item.id === (topic?.section || source.section));
  const title = topic?.name || (source.set === "mistakes" ? "Questions to correct" : source.set === "bookmarks" ? "Saved questions" : section ? `${section.title}: mixed set` : "Practice");

  const [questions, setQuestions] = useState<PublicAptitudeQuestion[] | null>(null);
  const [notes, setNotes] = useState<string[]>([]);
  const [loadError, setLoadError] = useState("");
  const [turn, setTurn] = useState(0);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [direction, setDirection] = useState(1);
  const [filter, setFilter] = useState<Filter>("all");
  const [replies, setReplies] = useState<Record<string, Reply>>({});
  const [checking, setChecking] = useState<number | null>(null);
  const [notice, setNotice] = useState("");
  const [saved, setSaved] = useState<Record<string, boolean>>({});
  const startedAt = useRef(0);
  const savedSet = source.set === "mistakes" || source.set === "bookmarks";

  useEffect(() => {
    // Saved sets depend on the profile. Topics and sections load straight away.
    if (savedSet && !data) return;
    const ids = source.set === "bookmarks" ? data?.bookmarks : Object.entries(data?.profile.latest || {}).filter(([, right]) => !right).map(([id]) => id);
    const path = source.topic ? `questions?topic=${source.topic}` : source.section ? `questions?section=${source.section}&seed=${Date.now() % 1e9}` : ids?.length ? `questions?ids=${ids.slice(0, 200).join(",")}` : "";
    const controller = new AbortController();
    (path ? api<{ questions: PublicAptitudeQuestion[]; notes: string[] }>(path, { signal: controller.signal }) : Promise.resolve({ questions: [], notes: [] }))
      .then((value) => { if (controller.signal.aborted) return; setQuestions(value.questions); setNotes(value.notes); setLoadError(""); })
      .catch((cause) => { if (!controller.signal.aborted) setLoadError(messageOf(cause)); });
    return () => controller.abort();
    // A saved set is fixed when it opens, so a corrected question does not vanish while it is on screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source.topic, source.section, source.set, turn, savedSet && Boolean(data)]);

  const latest = data?.profile.latest;
  const state = useCallback((id: string) => replies[id]?.selected != null ? (replies[id].selected === replies[id].correctOption ? "right" : "wrong") : latest && id in latest ? (latest[id] ? "right" : "wrong") : "new", [replies, latest]);
  const shown = useMemo(() => (questions || []).filter((question) => filter === "all" || question.id === currentId || (filter === "new" || filter === "wrong" ? state(question.id) === filter : question.difficulty === filter)), [questions, filter, state, currentId]);
  const firstNew = shown.find((question) => state(question.id) === "new") || shown[0];
  const current = shown.find((question) => question.id === currentId) || (source.topic ? firstNew : shown[0]);
  const index = current ? shown.indexOf(current) : -1;
  const reply = current ? replies[current.id] : undefined;
  const isSaved = current ? saved[current.id] ?? data?.bookmarks.includes(current.id) ?? false : false;
  const tried = Object.values(replies).filter((item) => item.selected !== null);
  const rightCount = tried.filter((item) => item.selected === item.correctOption).length;

  useEffect(() => { startedAt.current = Date.now(); }, [current?.id]);

  const go = useCallback((target?: PublicAptitudeQuestion) => {
    if (!target || !current) return;
    setDirection(shown.indexOf(target) >= shown.indexOf(current) ? 1 : -1);
    setCurrentId(target.id);
    setNotice("");
  }, [current, shown]);

  const answer = useCallback(async (option: number | null) => {
    if (!current || replies[current.id] || checking !== null) return;
    const id = current.id;
    const timeSpentMs = Date.now() - startedAt.current;
    setCurrentId(id);
    setChecking(option ?? -1);
    setNotice("");
    try {
      const result = await api<Answer>("check", { body: { questionId: id } });
      setReplies((all) => ({ ...all, [id]: { ...result, selected: option } }));
    } catch (cause) {
      setNotice(messageOf(cause));
      return;
    } finally { setChecking(null); }
    if (option === null || status === "signed-out") return;
    const body = { questionId: id, selectedOption: option, timeSpentMs, requestId: crypto.randomUUID() };
    // Saving happens in the background; one quiet retry covers a brief network drop.
    api("attempts", { body }).catch(() => new Promise((resolve) => setTimeout(resolve, 2000)).then(() => api("attempts", { body }))).catch((cause) => setNotice(`This answer was not saved to your progress. ${messageOf(cause)}`));
  }, [checking, current, replies, status]);

  const toggleSaved = useCallback(async () => {
    if (!current) return;
    if (status === "signed-out") { setNotice("Sign in to save questions."); return; }
    const next = !isSaved;
    setSaved((all) => ({ ...all, [current.id]: next }));
    try { await api("bookmarks", { body: { questionId: current.id, bookmarked: next } }); } catch (cause) { setSaved((all) => ({ ...all, [current.id]: !next })); setNotice(messageOf(cause)); }
  }, [current, isSaved, status]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || (event.target instanceof HTMLElement && event.target.closest("input,textarea,select"))) return;
      const key = event.key.toLowerCase();
      const option = "1234".includes(key) ? Number(key) - 1 : "abcd".indexOf(key);
      if (key.length === 1 && option >= 0) void answer(option);
      else if (key === "arrowright" || key === "n") go(shown[index + 1]);
      else if (key === "arrowleft" || key === "p") go(shown[index - 1]);
      else if (key === "s") void toggleSaved();
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [answer, go, index, shown, toggleSaved]);

  const problem = loadError || (savedSet && status === "error" ? profileError : "");
  if (problem) return <Message title="These questions did not load" text={problem} action={<button type="button" onClick={() => { setLoadError(""); setTurn((value) => value + 1); reload(); }} className="rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700">Retry</button>} />;
  if (savedSet && status === "signed-out") return <Message title="Sign in to see your saved work" text="Mistakes and saved questions belong to your account." action={<Link href={`/login?next=${encodeURIComponent(`/aptitude/practice?set=${source.set}`)}`} className="rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700">Sign in</Link>} />;
  if (!questions) return <div className="mx-auto max-w-4xl animate-pulse px-4 py-10" role="status"><span className="sr-only">Loading questions</span><div className="h-8 w-64 rounded bg-slate-200" /><div className="mt-8 h-96 rounded-2xl bg-slate-200/70" /></div>;
  if (!questions.length) return <Message title={source.set === "mistakes" ? "Nothing to correct" : "No saved questions yet"} text={source.set === "mistakes" ? "Every question you have tried was right the last time." : "Press S on any question to keep it here."} action={<Link href="/aptitude" className="rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700">Choose a topic</Link>} />;

  return <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <header className="flex flex-wrap items-center gap-x-5 gap-y-3">
      <Link href="/aptitude" aria-label="All topics" className="grid size-10 place-items-center rounded-full border border-slate-300 bg-white text-slate-700 hover:border-slate-500"><ArrowLeft size={18} /></Link>
      <div className="mr-auto"><h1 className="text-2xl font-bold tracking-tight text-slate-950">{title}</h1><p className="text-sm text-slate-600">{topic ? `${section?.title}, ${questions.length} questions` : `${questions.length} questions`}</p></div>
      {tried.length > 0 && <p className="text-sm text-slate-700" aria-live="polite"><b className="text-lg tabular-nums text-slate-950">{rightCount} of {tried.length}</b> right this session</p>}
      {topic && <Link href={`/aptitude/assessment?topics=${topic.id}`} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 hover:border-slate-500"><Timer size={16} />Test this topic</Link>}
    </header>

    <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
      <section aria-label="Question" className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {!current ? <p className="p-12 text-center text-slate-600">No question matches this filter. Choose “All” to see every question.</p> : <>
          <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-5 py-3 text-sm sm:px-7">
            <span className="font-semibold tabular-nums text-slate-950">Question {questions.indexOf(current) + 1}</span>
            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${LEVEL_STYLE[current.difficulty]}`}>{current.difficulty}</span>
            {!topic && <span className="text-slate-600">{topicById(current.topicId)?.name}</span>}
            <span className="ml-auto">{!reply && <Ticker key={current.id} target={current.seconds} />}</span>
            <button type="button" onClick={() => void toggleSaved()} aria-pressed={isSaved} aria-label={isSaved ? "Remove from saved questions" : "Save this question"} className={`rounded-lg p-2 transition-colors ${isSaved ? "text-amber-500" : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"}`}><Bookmark size={18} fill={isSaved ? "currentColor" : "none"} /></button>
          </div>
          <AnimatePresence mode="wait" initial={false} custom={direction}>
            <motion.div key={current.id} initial={reduceMotion ? false : { opacity: 0, x: direction * 28 }} animate={{ opacity: 1, x: 0 }} exit={reduceMotion ? undefined : { opacity: 0, x: direction * -28 }} transition={{ duration: 0.16 }} className="p-5 sm:p-7">
              <QuestionCard question={current} selected={reply ? reply.selected : checking} answer={reply} disabled={checking !== null} onSelect={(option) => void answer(option)} />
              {reply && <Solution answer={reply} correct={reply.selected === null ? null : reply.selected === reply.correctOption} />}
            </motion.div>
          </AnimatePresence>
          {notice && <p role="alert" className="mx-5 mb-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900 sm:mx-7">{notice}</p>}
          <footer className="flex items-center gap-3 border-t border-slate-100 px-5 py-4 sm:px-7">
            <button type="button" onClick={() => go(shown[index - 1])} disabled={index <= 0} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2.5 font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40"><ChevronLeft size={18} />Previous</button>
            {!reply && <button type="button" onClick={() => void answer(null)} disabled={checking !== null} className="ml-auto whitespace-nowrap rounded-lg px-3 py-2.5 font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-950">Show answer</button>}
            <button type="button" onClick={() => go(shown[index + 1])} disabled={index >= shown.length - 1} className={`inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-5 py-2.5 font-semibold text-white hover:bg-blue-700 disabled:opacity-40 ${reply ? "ml-auto" : ""}`}>{reply ? "Next" : "Skip"}<ChevronRight size={18} /></button>
          </footer>
        </>}
      </section>

      <aside className="space-y-5 lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:self-start lg:overflow-y-auto">
        <section aria-label="All questions" className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap gap-1.5">{FILTERS.map(([id, label]) => <button key={id} type="button" aria-pressed={filter === id} onClick={() => { setFilter(id); setCurrentId(null); }} className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${filter === id ? "bg-slate-950 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}>{label}</button>)}</div>
          <div className="mt-4 grid max-h-72 grid-cols-7 gap-2 overflow-y-auto p-1 sm:grid-cols-10 lg:grid-cols-6">{shown.map((question) => {
            const mark = state(question.id);
            const active = question === current;
            return <button key={question.id} type="button" onClick={() => go(question)} aria-current={active || undefined} aria-label={`Question ${questions.indexOf(question) + 1}, ${mark === "new" ? "not tried" : mark}`} className={`grid aspect-square place-items-center rounded-full border-[1.5px] text-xs font-semibold tabular-nums transition ${mark === "right" ? "border-emerald-600 bg-emerald-600 text-white" : mark === "wrong" ? "border-rose-500 bg-rose-50 text-rose-700" : "border-slate-300 text-slate-600 hover:border-slate-600"} ${active ? "ring-2 ring-blue-600 ring-offset-2" : ""}`}>{questions.indexOf(question) + 1}</button>;
          })}</div>
        </section>
        {notes.length > 0 && <details className="group rounded-2xl border border-slate-200 bg-white p-4"><summary className="flex cursor-pointer list-none items-center gap-2 font-semibold text-slate-900"><Lightbulb size={17} className="text-amber-500" />Rules for this topic<ChevronRight size={16} className="ml-auto text-slate-500 transition-transform group-open:rotate-90" /></summary><ul className="mt-3 space-y-2.5 text-sm leading-6 text-slate-700">{notes.map((note) => <li key={note} className="border-t border-slate-100 pt-2.5">{note}</li>)}</ul></details>}
        <p className="hidden px-1 text-xs leading-5 text-slate-600 lg:block">Keys: {LETTERS.join(" ")} to answer, arrow keys to move, S to save.</p>
      </aside>
    </div>
  </div>;
}

export function Message({ title, text, action }: { title: string; text: string; action: React.ReactNode }) {
  return <div className="mx-auto max-w-lg px-4 py-24 text-center"><h1 className="text-2xl font-bold text-slate-950">{title}</h1><p className="mb-7 mt-3 leading-7 text-slate-600">{text}</p>{action}</div>;
}
