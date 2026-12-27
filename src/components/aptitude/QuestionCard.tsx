"use client";

import { Check, X } from "lucide-react";
import type { PublicAptitudeQuestion } from "@/lib/aptitude/types";
import { LETTERS, type Answer } from "./client";
import QuestionFigure from "./QuestionFigure";

type Props = { question: PublicAptitudeQuestion; selected: number | null; answer?: Answer | null; disabled?: boolean; onSelect?: (option: number) => void };

/** A question with four answer-sheet bubbles. With `answer`, it shows which bubble was right. */
export default function QuestionCard({ question, selected, answer, disabled, onSelect }: Props) {
  return <div>
    {question.passage && <blockquote className="mb-5 rounded-xl bg-raised p-4 text-[15px] leading-7 text-soft sm:p-5">{question.passage}</blockquote>}
    <p className="whitespace-pre-line text-lg font-medium leading-8 text-ink">{question.prompt}</p>
    {question.data && <QuestionFigure key={question.id} data={question.data} />}
    <div role="radiogroup" aria-label="Answer options" className="mt-6 grid gap-2.5">
      {question.options.map((option, index) => {
        const chosen = selected === index;
        const right = answer?.correctOption === index;
        const wrong = Boolean(answer) && chosen && !right;
        const row = right ? "border-good bg-good/12" : wrong ? "border-bad bg-bad/12" : chosen ? "border-beam bg-glow" : answer ? "border-line bg-panel opacity-60" : "border-line bg-panel hover:border-edge";
        const bubble = right ? "border-good bg-good text-on" : wrong ? "border-bad bg-bad text-on" : chosen ? "border-beam bg-lamp text-night" : "border-edge text-soft group-hover:border-beam group-hover:text-beam";
        return <button key={index} type="button" role="radio" aria-checked={chosen} disabled={disabled || Boolean(answer)} onClick={() => onSelect?.(index)}
          className={`group flex min-h-14 items-center gap-4 rounded-xl border-[1.5px] px-4 py-3 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beam ${row}`}>
          <span className={`grid size-8 shrink-0 place-items-center rounded-full border-[1.5px] text-sm font-semibold transition-colors duration-150 ${bubble}`}>{right ? <Check size={17} strokeWidth={3} /> : wrong ? <X size={17} strokeWidth={3} /> : LETTERS[index]}</span>
          <span className="whitespace-pre-line text-[15px] leading-6 text-ink">{option}</span>
          {(right || wrong) && <span className="sr-only">{right ? "Correct answer" : "Your answer, incorrect"}</span>}
        </button>;
      })}
    </div>
  </div>;
}

export function Solution({ answer, correct }: { answer: Answer; correct: boolean | null }) {
  return <section aria-live="polite" className={`mt-5 rounded-xl p-5 ${correct === false ? "bg-bad/12" : correct ? "bg-good/12" : "bg-raised"}`}>
    <h3 className="font-semibold text-ink">{correct === null ? `The answer is ${LETTERS[answer.correctOption]}` : correct ? "Correct" : `Not quite. The answer is ${LETTERS[answer.correctOption]}`}</h3>
    <p className="mt-2 whitespace-pre-line leading-7 text-ink">{answer.solution}</p>
    {answer.explanation !== answer.solution && <p className="mt-3 border-t border-line pt-3 text-sm leading-6 text-soft"><b className="font-semibold text-ink">Remember:</b> {answer.explanation}</p>}
  </section>;
}
