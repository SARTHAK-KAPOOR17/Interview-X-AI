"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import type { PublicAptitudeQuestion } from "@/lib/aptitude/types";
import { topicById } from "@/lib/aptitude/topics";
import { api, messageOf, type Answer } from "./client";
import QuestionCard, { Solution } from "./QuestionCard";

const TOPICS = ["percentage", "number-series", "synonyms", "arithmetic-progression", "coding-decoding", "idioms-phrases", "probability", "verbal-analogy", "simple-interest", "blood-relations", "clocks", "ratio-proportion"];
const pickId = (turn: number) => `${TOPICS[(Math.floor(Date.now() / 86_400_000) + turn) % TOPICS.length]}.${1 + Math.floor(Math.random() * 100)}`;

/** A real question on the front page, so practice starts with one click. */
export default function WarmUp() {
  const [turn, setTurn] = useState(0);
  const [question, setQuestion] = useState<PublicAptitudeQuestion | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    api<{ questions: PublicAptitudeQuestion[] }>(`questions?ids=${pickId(turn)}`, { signal: controller.signal })
      .then(({ questions }) => { setQuestion(questions[0]); setSelected(null); setAnswer(null); setError(""); })
      .catch((cause) => { if (!controller.signal.aborted) setError(messageOf(cause)); });
    return () => controller.abort();
  }, [turn]);

  const choose = async (option: number) => {
    if (!question) return;
    setSelected(option);
    try {
      setAnswer(await api<Answer>("check", { body: { questionId: question.id } }));
      setError("");
    } catch (cause) { setError(messageOf(cause)); setSelected(null); }
  };

  const topic = question && topicById(question.topicId);
  return <section aria-label="Warm-up question" className="rounded-3xl bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,.06),0_24px_60px_-32px_rgba(37,99,235,.45)] sm:p-8">
    <div className="mb-4 flex items-center justify-between gap-3 text-sm">
      <p className="text-slate-600">Warm up{topic && <> with <Link href={`/aptitude/practice?topic=${topic.id}`} className="font-semibold text-blue-700 hover:underline">{topic.name}</Link></>}</p>
      <button type="button" onClick={() => setTurn((value) => value + 1)} className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-950"><RefreshCw size={14} />Another one</button>
    </div>
    {error && <p role="alert" className="mb-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">{error}</p>}
    {question ? <QuestionCard question={question} selected={selected} answer={answer} disabled={selected !== null} onSelect={(option) => void choose(option)} /> : !error && <div className="grid animate-pulse gap-3" aria-hidden><div className="h-6 w-3/4 rounded bg-slate-100" />{[0, 1, 2, 3].map((row) => <div key={row} className="h-14 rounded-xl bg-slate-100" />)}</div>}
    {answer && question && <Solution answer={answer} correct={selected === answer.correctOption} />}
  </section>;
}
