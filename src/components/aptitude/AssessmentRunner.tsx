"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, CloudOff, Flag, Loader2, Timer } from "lucide-react";
import { topicById } from "@/lib/aptitude/topics";
import { api, ApiError, clock, messageOf, type Assessment } from "./client";
import QuestionCard from "./QuestionCard";

type Sheet = { answers: Record<string, number>; marked: string[] };
const keyOf = (id: string) => `ix:aptitude:${id}`;

/** Answers kept in this browser win over the server copy, because they include any unsaved ones. */
function restoreSheet(test: Assessment): Sheet {
  try {
    const local = JSON.parse(localStorage.getItem(keyOf(test.assessmentId)) || "null") as Sheet | null;
    if (local?.answers && Array.isArray(local.marked)) return local;
  } catch { /* Storage can be blocked; the server copy still works. */ }
  return { answers: test.answers, marked: test.marked };
}

export default function AssessmentRunner({ test, onFinished }: { test: Assessment; onFinished: (test: Assessment) => void }) {
  const { questions, assessmentId } = test;
  const [sheet, setSheet] = useState<Sheet>(() => restoreSheet(test));
  const [index, setIndex] = useState(() => { const first = questions.findIndex((question) => !(question.id in restoreSheet(test).answers)); return Math.max(0, first); });
  const [endsAt] = useState(() => Date.now() + Date.parse(test.deadlineAt) - test.serverNow);
  const [left, setLeft] = useState(() => Math.ceil((Date.parse(test.deadlineAt) - test.serverNow) / 1000));
  const [saveState, setSaveState] = useState<"saved" | "saving" | "offline">("saved");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const sheetRef = useRef(sheet);
  const sent = useRef(false);
  const changed = useRef(false);
  const question = questions[index];
  const answered = questions.filter((item) => item.id in sheet.answers).length;
  const topic = topicById(question.topicId);
  const topicStarts = useMemo(() => questions.map((item, position) => position === 0 || questions[position - 1].topicId !== item.topicId), [questions]);

  const submit = useCallback(async () => {
    if (sent.current) return;
    sent.current = true;
    setSubmitting(true);
    setError("");
    try {
      const { assessment } = await api<{ assessment: Assessment }>("assessment/submit", { body: { assessmentId, ...sheetRef.current } });
      try { localStorage.removeItem(keyOf(assessmentId)); } catch { /* Nothing to clear. */ }
      dialog.current?.close();
      onFinished(assessment);
    } catch (cause) {
      sent.current = false;
      setSubmitting(false);
      setError(`${messageOf(cause)} Your answers are kept on this device.`);
    }
  }, [assessmentId, onFinished]);

  useEffect(() => {
    const timer = setInterval(() => {
      const seconds = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setLeft(seconds);
      if (seconds === 0) { clearInterval(timer); void submit(); }
    }, 500);
    return () => clearInterval(timer);
  }, [endsAt, submit]);

  useEffect(() => {
    sheetRef.current = sheet;
    if (!changed.current) return;
    try { localStorage.setItem(keyOf(assessmentId), JSON.stringify(sheet)); } catch { /* The server copy still works. */ }
    let retry: ReturnType<typeof setTimeout>;
    const save = () => {
      setSaveState("saving");
      api("assessment/progress", { body: { assessmentId, ...sheet } }).then(() => setSaveState("saved")).catch((cause) => {
        if (cause instanceof ApiError && cause.status === 409) return;
        setSaveState("offline");
        retry = setTimeout(save, 5000);
      });
    };
    const wait = setTimeout(save, 700);
    return () => { clearTimeout(wait); clearTimeout(retry); };
  }, [assessmentId, sheet]);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => { if (!sent.current) event.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  const update = useCallback((next: (sheet: Sheet) => Sheet) => { changed.current = true; setSheet(next); }, []);
  const choose = useCallback((option: number) => update((old) => {
    const answers = { ...old.answers };
    if (answers[question.id] === option) delete answers[question.id]; else answers[question.id] = option;
    return { ...old, answers };
  }), [question.id, update]);
  const mark = useCallback(() => update((old) => ({ ...old, marked: old.marked.includes(question.id) ? old.marked.filter((id) => id !== question.id) : [...old.marked, question.id] })), [question.id, update]);
  const move = useCallback((step: number) => setIndex((value) => Math.max(0, Math.min(questions.length - 1, value + step))), [questions.length]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || dialog.current?.open) return;
      const key = event.key.toLowerCase();
      const option = "1234".includes(key) ? Number(key) - 1 : "abcd".indexOf(key);
      if (key.length === 1 && option >= 0) choose(option);
      else if (key === "arrowright" || key === "n") move(1);
      else if (key === "arrowleft" || key === "p") move(-1);
      else if (key === "m") mark();
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [choose, mark, move]);

  const isMarked = sheet.marked.includes(question.id);
  const urgent = left <= Math.min(300, test.minutes * 6);
  return <div className="pb-10">
    <div className="sticky top-16 z-20 border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <p className={`inline-flex items-center gap-2 text-2xl font-bold tabular-nums ${urgent ? "text-rose-700" : "text-slate-950"}`} role="timer"><Timer size={21} />{clock(left)}</p>
        <p className="hidden text-sm text-slate-600 sm:block">{answered} of {questions.length} answered</p>
        <p className="ml-auto text-sm text-slate-600" aria-live="polite">{saveState === "saving" ? "Saving" : saveState === "offline" ? <span className="inline-flex items-center gap-1.5 text-amber-800"><CloudOff size={15} />Not saved yet, retrying</span> : "Saved"}</p>
        <button type="button" onClick={() => dialog.current?.showModal()} className="rounded-lg bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800">Finish test</button>
      </div>
      <div className="h-1 bg-slate-100"><div className={`h-full origin-left transition-transform duration-500 ease-linear ${urgent ? "bg-rose-600" : "bg-blue-600"}`} style={{ transform: `scaleX(${left / (test.minutes * 60)})` }} /></div>
    </div>
    {error && <p role="alert" className="mx-auto mt-4 flex max-w-7xl flex-wrap items-center gap-3 px-4 text-sm text-rose-800 sm:px-6 lg:px-8">{error}<button type="button" onClick={() => void submit()} className="font-semibold underline">Submit again</button></p>}
    <div className="mx-auto mt-6 grid max-w-7xl gap-6 px-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:px-8">
      <section aria-label={`Question ${index + 1}`} className="min-w-0 rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-3 text-sm sm:px-7"><b className="tabular-nums text-slate-950">Question {index + 1} of {questions.length}</b><span className="text-slate-600">{topic?.name}</span>
          <button type="button" aria-pressed={isMarked} onClick={mark} className={`ml-auto inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition-colors ${isMarked ? "bg-amber-100 text-amber-900" : "text-slate-600 hover:bg-slate-100"}`}><Flag size={15} fill={isMarked ? "currentColor" : "none"} />{isMarked ? "Marked" : "Mark to review"}</button></div>
        <div key={question.id} className="p-5 sm:p-7"><QuestionCard question={question} selected={sheet.answers[question.id] ?? null} disabled={submitting || left === 0} onSelect={choose} /></div>
        <footer className="flex justify-between border-t border-slate-100 px-5 py-4 sm:px-7"><button type="button" onClick={() => move(-1)} disabled={!index} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2.5 font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40"><ChevronLeft size={18} />Previous</button>
          {index < questions.length - 1 ? <button type="button" onClick={() => move(1)} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-5 py-2.5 font-semibold text-white hover:bg-blue-700">Next<ChevronRight size={18} /></button> : <button type="button" onClick={() => dialog.current?.showModal()} className="rounded-lg bg-slate-950 px-5 py-2.5 font-semibold text-white">Finish test</button>}</footer>
      </section>
      <aside aria-label="Answer sheet" className="self-start rounded-2xl border border-slate-200 bg-white p-4 lg:sticky lg:top-40 lg:max-h-[calc(100dvh-11rem)] lg:overflow-y-auto">
        <h2 className="font-semibold text-slate-950">Answer sheet</h2>
        <div className="mt-3 grid grid-cols-7 gap-2 sm:grid-cols-10 lg:grid-cols-6">{questions.map((item, position) => {
          const done = item.id in sheet.answers;
          const flagged = sheet.marked.includes(item.id);
          return [topicStarts[position] && <p key={`t${position}`} className="col-span-full mt-1 truncate text-xs text-slate-600">{topicById(item.topicId)?.name}</p>,
            <button key={item.id} type="button" onClick={() => setIndex(position)} aria-current={position === index || undefined} aria-label={`Question ${position + 1}${done ? ", answered" : ""}${flagged ? ", marked" : ""}`} className={`relative grid aspect-square place-items-center rounded-full border-[1.5px] text-xs font-semibold tabular-nums ${done ? "border-blue-600 bg-blue-600 text-white" : "border-slate-300 text-slate-600 hover:border-slate-600"} ${position === index ? "ring-2 ring-slate-950 ring-offset-2" : ""}`}>{position + 1}{flagged && <span className="absolute -right-0.5 -top-0.5 size-3 rounded-full border-2 border-white bg-amber-500" />}</button>];
        })}</div>
      </aside>
    </div>
    <dialog ref={dialog} aria-labelledby="finish-title" className="m-auto w-[min(92vw,26rem)] rounded-3xl p-7 text-slate-900 shadow-2xl backdrop:bg-slate-950/50">
      <h2 id="finish-title" className="text-xl font-bold">Finish this test?</h2>
      <p className="mt-2 leading-7 text-slate-700">{answered === questions.length ? "You answered every question." : `${questions.length - answered} of ${questions.length} questions have no answer.`} {sheet.marked.length > 0 && `${sheet.marked.length} marked to review.`} You have {clock(left)} left.</p>
      <div className="mt-6 flex justify-end gap-2"><button type="button" onClick={() => dialog.current?.close()} className="rounded-lg px-4 py-2.5 font-semibold text-slate-700 hover:bg-slate-100">Keep going</button><button type="button" onClick={() => void submit()} disabled={submitting} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 font-semibold text-white hover:bg-blue-700 disabled:opacity-60">{submitting && <Loader2 size={16} className="animate-spin" />}Finish test</button></div>
    </dialog>
  </div>;
}
