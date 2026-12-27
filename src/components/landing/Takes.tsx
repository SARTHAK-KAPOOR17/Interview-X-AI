"use client";

import { useState } from "react";

type Word = [text: string, kind?: "filler" | "proof"];
const TAKES: Array<{ name: string; words: Word[]; verdict: string }> = [
  {
    name: "First try",
    words: [["Um,", "filler"], ["so"], ["basically", "filler"], ["I"], ["built,"], ["like,", "filler"], ["an"], ["order"], ["app"], ["and,"], ["uh,", "filler"], ["search"], ["was"], ["slow,"], ["so"], ["I"], ["kind", "filler"], ["of", "filler"], ["fixed"], ["it."]],
    verdict: "Five filler words. Nobody learns how slow it was, or what you did.",
  },
  {
    name: "Fifth try",
    words: [["I"], ["built"], ["an"], ["order"], ["app"], ["for"], ["200", "proof"], ["users.", "proof"], ["Search"], ["took"], ["four", "proof"], ["seconds.", "proof"], ["I"], ["added"], ["an"], ["index:"], ["90", "proof"], ["milliseconds.", "proof"]],
    verdict: "No filler words. Three numbers and one clear decision.",
  },
];
const FILL = { filler: "bg-bad", proof: "bg-lamp", plain: "bg-ink" };

/** The height of one bar. Fixed by the word, so the picture is the same on the server and in the browser. */
function level(word: string, bar: number, kind: Word[1], position: number) {
  const noise = ((word.charCodeAt(bar % word.length) * 31 + bar * 17 + position * 7) % 100) / 100;
  if (kind === "filler") return 0.1 + noise * 0.14;
  return kind === "proof" ? 0.62 + noise * 0.38 : 0.26 + noise * 0.5;
}

/** The same answer, said twice. Each word stands under its own sound. */
export default function Takes() {
  const [shown, setShown] = useState(0);
  return <section aria-labelledby="takes-title">
    <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
      <h2 id="takes-title" className="text-lg font-semibold">The same answer, before and after practice</h2>
      <div className="flex rounded-2xl bg-raised p-1" role="group" aria-label="Choose a try">{TAKES.map((take, index) => <button key={take.name} type="button" aria-pressed={shown === index} onClick={() => setShown(index)}
        className="h-11 rounded-xl px-5 text-sm font-semibold text-soft hover:text-ink aria-pressed:bg-panel aria-pressed:text-ink aria-pressed:shadow-md aria-pressed:shadow-shade">{take.name}</button>)}</div>
    </div>
    {/* Both tries take the same place, so the page does not jump. */}
    <div className="mt-8 grid" aria-live="polite">{TAKES.map((take, index) => <div key={take.name} inert={shown !== index} className={`col-start-1 row-start-1 ${shown === index ? "" : "invisible"}`}>
      <p className="sr-only">{take.words.map(([text]) => text).join(" ")}</p>
      <p aria-hidden className="flex flex-wrap items-end gap-x-3 gap-y-6 sm:gap-x-4">{take.words.map(([text, kind], position) => <span key={position} className="inline-flex flex-col">
        <span className="flex h-12 items-center justify-between gap-[3px] sm:h-20 lg:h-24">{Array.from({ length: Math.max(3, Math.round(text.length * 1.3)) }, (_, bar) => <span key={bar} className={`w-[3px] rounded-full sm:w-1 ${FILL[kind || "plain"]} ${shown === index ? "animate-speak" : ""}`} style={{ height: `${level(text, bar, kind, position) * 100}%`, animationDelay: `${position * 55 + bar * 12}ms` }} />)}</span>
        <span className={`mt-1.5 text-lg font-medium sm:text-2xl ${kind === "filler" ? "text-bad line-through decoration-2" : "text-ink"} ${kind === "proof" ? "font-bold" : ""}`}>{text}</span>
      </span>)}</p>
      <p className="mt-7 max-w-xl text-lg text-soft">{take.verdict}</p>
    </div>)}</div>
  </section>;
}
