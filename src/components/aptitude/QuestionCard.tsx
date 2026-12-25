"use client";

import { Check, X } from "lucide-react";
import type { PublicAptitudeQuestion } from "@/lib/aptitude/types";
import { LETTERS, type Answer } from "./client";
import QuestionFigure from "./QuestionFigure";

type Props = { question: PublicAptitudeQuestion; selected: number | null; answer?: Answer | null; disabled?: boolean; onSelect?: (option: number) => void };

/** A question with four answer-sheet bubbles. With `answer`, it shows which bubble was right. */
export default function QuestionCard({ question, selected, answer, disabled, onSelect }: Props) {
  return <div>
    {question.passage && <blockquote className="mb-5 rounded-xl bg-slate-100 p-4 text-[15px] leading-7 text-slate-700 sm:p-5">{question.passage}</blockquote>}
    <p className="whitespace-pre-line text-lg font-medium leading-8 text-slate-950">{question.prompt}</p>
    {question.data && <QuestionFigure key={question.id} data={question.data} />}
    <div role="radiogroup" aria-label="Answer options" className="mt-6 grid gap-2.5">
      {question.options.map((option, index) => {
        const chosen = selected === index;
        const right = answer?.correctOption === index;
        const wrong = Boolean(answer) && chosen && !right;
        const row = right ? "border-emerald-500 bg-emerald-50" : wrong ? "border-rose-400 bg-rose-50" : chosen ? "border-blue-600 bg-blue-50" : answer ? "border-slate-200 bg-white opacity-60" : "border-slate-200 bg-white hover:border-slate-400";
        const bubble = right ? "border-emerald-600 bg-emerald-600 text-white" : wrong ? "border-rose-600 bg-rose-600 text-white" : chosen ? "border-blue-600 bg-blue-600 text-white" : "border-slate-400 text-slate-600 group-hover:border-blue-600 group-hover:text-blue-700";
        return <button key={index} type="button" role="radio" aria-checked={chosen} disabled={disabled || Boolean(answer)} onClick={() => onSelect?.(index)}
          className={`group flex min-h-14 items-center gap-4 rounded-xl border-[1.5px] px-4 py-3 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${row}`}>
          <span className={`grid size-8 shrink-0 place-items-center rounded-full border-[1.5px] text-sm font-semibold transition-colors duration-150 ${bubble}`}>{right ? <Check size={17} strokeWidth={3} /> : wrong ? <X size={17} strokeWidth={3} /> : LETTERS[index]}</span>
          <span className="whitespace-pre-line text-[15px] leading-6 text-slate-900">{option}</span>
          {(right || wrong) && <span className="sr-only">{right ? "Correct answer" : "Your answer, incorrect"}</span>}
        </button>;
      })}
    </div>
  </div>;
}

export function Solution({ answer, correct }: { answer: Answer; correct: boolean | null }) {
  return <section aria-live="polite" className={`mt-5 rounded-xl p-5 ${correct === false ? "bg-rose-50" : correct ? "bg-emerald-50" : "bg-slate-100"}`}>
    <h3 className="font-semibold text-slate-950">{correct === null ? `The answer is ${LETTERS[answer.correctOption]}` : correct ? "Correct" : `Not quite. The answer is ${LETTERS[answer.correctOption]}`}</h3>
    <p className="mt-2 whitespace-pre-line leading-7 text-slate-800">{answer.solution}</p>
    {answer.explanation !== answer.solution && <p className="mt-3 border-t border-slate-900/10 pt-3 text-sm leading-6 text-slate-600"><b className="font-semibold text-slate-800">Remember:</b> {answer.explanation}</p>}
  </section>;
}
