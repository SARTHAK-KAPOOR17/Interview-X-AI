"use client";

import { type KeyboardEvent, type PointerEvent, useMemo, useState } from "react";
import { useData } from "@/lib/client/use-data";
import type { InterviewReportRecord } from "@/lib/reports/report-data";
import { countWords, isSpeech, speakingAdvice, spokenSeconds, type SpeakingStats } from "@/lib/reports/speaking";

const plural = (count: number, one: string) => `${count} ${one}${count === 1 ? "" : "s"}`;
const cut = (text: string) => text.length > 150 ? `${text.slice(0, 150).trimEnd()}…` : text;

/** The whole conversation as one strip: you above the line, the interviewer below, and longer turns are wider. */
function Ribbon({ turns }: { turns: InterviewReportRecord["turns"] }) {
  const parts = useMemo(() => turns.filter(isSpeech).map((turn) => ({ ...turn, own: turn.role === "candidate", words: countWords(turn.text) })).filter((turn) => turn.words > 0), [turns]);
  const [at, setAt] = useState<number | null>(null);
  const turn = at === null ? null : parts[at];
  const readout = turn ? `${turn.own ? "You" : "Interviewer"}${turn.timestamp ? ` at ${turn.timestamp}` : ""}, ${plural(turn.words, "word")}` : "";
  const point = (event: PointerEvent<HTMLElement>) => { const index = (event.target as HTMLElement).closest<HTMLElement>("[data-at]")?.dataset.at; if (index) setAt(Number(index)); };
  const keys = (event: KeyboardEvent) => {
    const to = { ArrowRight: (at ?? -1) + 1, ArrowLeft: (at ?? 1) - 1, Home: 0, End: parts.length - 1 }[event.key];
    if (to === undefined) return;
    event.preventDefault(); setAt(Math.max(0, Math.min(parts.length - 1, to)));
  };
  return <div className="mt-5">
    <div className="flex gap-3">
      <div aria-hidden className="flex w-20 shrink-0 flex-col justify-around text-xs font-medium text-soft"><span>You</span><span>Interviewer</span></div>
      <div role="slider" tabIndex={0} aria-label="The conversation, turn by turn" aria-valuemin={1} aria-valuemax={parts.length} aria-valuenow={(at ?? 0) + 1} aria-valuetext={turn ? `${readout}. ${cut(turn.text)}` : "Use the arrow keys to go through the turns"} onKeyDown={keys} onPointerMove={point} onPointerDown={point}
        className="flex h-20 min-w-0 flex-1 cursor-crosshair touch-pan-y gap-px rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-beam sm:gap-0.5">
        {parts.map((part, index) => <span key={part.id} data-at={index} className="flex min-w-px flex-col" style={{ flex: `${part.words} 1 0` }}>
          <span className={`h-[38px] rounded-t-[4px] transition-opacity ${part.own ? "bg-series-1" : ""} ${at !== null && at !== index ? "opacity-45" : ""}`} />
          <span className="h-1 border-t border-edge" />
          <span className={`h-[38px] rounded-b-[4px] transition-opacity ${part.own ? "" : "bg-edge"} ${at !== null && at !== index ? "opacity-45" : ""}`} />
        </span>)}
      </div>
    </div>
    <p className="mt-3 min-h-[4.5rem] text-sm leading-6 text-soft sm:min-h-12 sm:pl-[5.75rem]">{turn ? <><span className="font-medium text-ink">{readout}: </span>{cut(turn.text)}</> : "Each block is one turn, and a wider block has more words. Point at one or tap it to read it."}</p>
  </div>;
}

/** How a number moved since the interview before. Only a change that a person could notice is named. */
function Change({ now, before, unit, notable }: { now: number; before?: number; unit: string; notable: number }) {
  if (before === undefined) return null;
  const difference = Math.round((now - before) * 10) / 10;
  return <span className="mt-1 block text-sm font-normal text-soft">{Math.abs(difference) < notable ? "About the same as last time" : `${Math.abs(difference)}${unit} ${difference > 0 ? "more" : "fewer"} than last time`}</span>;
}

export default function SpeakingReview({ report }: { report: InterviewReportRecord }) {
  const { data } = useData<{ reports?: InterviewReportRecord[] }>("/api/reports");
  const stats = report.speaking;
  if (!stats) return <section className="mt-5 rounded-2xl border border-line bg-panel p-5 shadow-sm sm:p-6 print:hidden"><h2 className="text-lg font-semibold text-ink">How you spoke</h2><p className="mt-2 text-sm leading-6 text-soft">There is too little speech in this interview to say anything fair about it. Answer at least two questions in full sentences.</p></section>;
  const before: SpeakingStats | null | undefined = data?.reports?.find((item) => item.speaking && item.date < report.date)?.speaking;
  const advice = speakingAdvice(stats), seconds = spokenSeconds(stats.typicalWords);
  return <section className="mt-5 rounded-2xl border border-line bg-panel p-5 shadow-sm sm:p-6">
    <h2 className="text-lg font-semibold text-ink">How you spoke</h2>
    <p className="mt-1 text-sm text-soft">Counted from the saved conversation. It does not change your score.</p>
    <Ribbon turns={report.turns} />
    <div className="mt-4 rounded-xl bg-glow p-4 sm:p-5"><h3 className="font-semibold text-ink">{advice.title}</h3><p className="mt-1 max-w-[70ch] text-sm leading-6 text-soft">{advice.text}</p></div>
    <dl className="mt-6 grid gap-x-8 gap-y-6 text-ink sm:grid-cols-3">
      <div><dt className="text-sm text-soft">Your part of the words</dt><dd className="mt-1 text-xl font-semibold tabular-nums">{stats.share}%<Change now={stats.share} before={before?.share} unit=" points" notable={3} /></dd></div>
      <div><dt className="text-sm text-soft">A typical answer</dt><dd className="mt-1 text-xl font-semibold tabular-nums">{plural(stats.typicalWords, "word")}<span className="mt-1 block text-sm font-normal text-soft">About {seconds < 90 ? plural(seconds, "second") : `${Math.round(seconds / 60 * 10) / 10} minutes`} when spoken. Your longest had {stats.longestWords}.</span><Change now={stats.typicalWords} before={before?.typicalWords} unit=" words" notable={5} /></dd></div>
      <div><dt className="text-sm text-soft">Filler words in every 100</dt><dd className="mt-1 text-xl font-semibold tabular-nums">{stats.fillersPer100}<Change now={stats.fillersPer100} before={before?.fillersPer100} unit="" notable={0.5} /></dd></div>
    </dl>
    {stats.fillers.length > 0 && <div className="mt-6"><h3 className="text-sm font-semibold text-ink">Which filler words</h3><ul className="mt-3 flex flex-wrap gap-2">{stats.fillers.map(({ word, count }) => <li key={word} className="rounded-lg bg-well px-3 py-1.5 text-sm text-ink">{word} <span className="tabular-nums text-soft">{plural(count, "time")}</span></li>)}</ul></div>}
    <p className="mt-5 text-xs leading-5 text-faint">Speech recognition sometimes leaves out sounds such as “um”, so the real number can be higher.</p>
  </section>;
}
