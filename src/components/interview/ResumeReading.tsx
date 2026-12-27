"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Check, Globe, X } from "lucide-react";
import { Bone, Busy } from "@/components/ui/Skeleton";
import type { ResearchEvent } from "@/lib/research/types";

type Source = Extract<ResearchEvent, { type: "source" }>;
/** Eye-tracking studies time a recruiter's first look at a resume at about seven seconds. */
const LOOK_MS = 900;

/** Shows the resume being read in the order in which a recruiter looks at it, and its links being opened. */
export default function ResumeReading({ sessionId, sessionToken, onDone }: { sessionId: string; sessionToken: string; onDone: () => void }) {
  const [page, setPage] = useState<Extract<ResearchEvent, { type: "resume" }> | null>(null);
  const [sources, setSources] = useState<Source[]>([]);
  const [phase, setPhase] = useState<"reading" | "thinking" | "ready" | "failed" | "none">("reading");
  const [result, setResult] = useState("");
  const [stop, setStop] = useState(0);
  const [box, setBox] = useState<{ top: number; height: number } | null>(null);
  const still = useReducedMotion();
  const done = useRef(onDone), sheet = useRef<HTMLDivElement>(null);
  useEffect(() => { done.current = onDone; }, [onDone]);

  useEffect(() => {
    const leave = new AbortController();
    // The interview must not wait for a slow website.
    const patience = setTimeout(() => done.current(), 30_000);
    const take = (event: ResearchEvent) => {
      if (event.type === "resume") setPage(event);
      else if (event.type === "source") setSources((all) => all.some((item) => item.url === event.url) ? all.map((item) => item.url === event.url ? event : item) : [...all, event]);
      else if (event.type === "thinking") setPhase("thinking");
      else {
        setPhase(event.type);
        setResult(event.type === "failed" ? event.message : event.probes ? `${event.probes} points picked to ask you about. You will see which ones in your report.` : "Your resume and links are read. The interviewer has them at hand.");
        done.current();
      }
    };
    (async () => {
      const response = await fetch("/api/interview/research", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${sessionToken}` }, body: JSON.stringify({ sessionId }), signal: leave.signal });
      // An interview set up step by step only knows a summary of the resume.
      if (response.status === 404) { setPhase("none"); done.current(); return; }
      if (!response.ok || !response.body) throw new Error("refused");
      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      for (let rest = ""; ;) {
        const { value, done: over } = await reader.read();
        if (over) break;
        const lines = (rest + value).split("\n"); rest = lines.pop() || "";
        for (const line of lines) if (line) take(JSON.parse(line) as ResearchEvent);
      }
    })().catch(() => { if (!leave.signal.aborted) take({ type: "failed", message: "The close reading did not finish. The interviewer still has your resume." }); });
    return () => { leave.abort(); clearTimeout(patience); };
  }, [sessionId, sessionToken]);

  const stops = page?.stops || [], seen = still ? stops.length : stop, now = stops[Math.min(stop, stops.length - 1)];
  useEffect(() => {
    if (still || !stops.length) return;
    if (stop >= stops.length) { sheet.current?.scrollTo({ top: 0, behavior: "smooth" }); return; }
    const next = setTimeout(() => setStop((value) => value + 1), LOOK_MS);
    return () => clearTimeout(next);
  }, [still, stop, stops.length]);
  useEffect(() => {
    const line = now && sheet.current?.querySelector<HTMLElement>(`[data-line="${now.line}"]`);
    if (!line || !sheet.current) return;
    const frame = requestAnimationFrame(() => setBox({ top: line.offsetTop, height: line.offsetHeight }));
    sheet.current.scrollTo({ top: line.offsetTop - 60, behavior: still ? "auto" : "smooth" });
    return () => cancelAnimationFrame(frame);
  }, [now, still]);

  if (phase === "none") return null;
  return <section aria-label="Your resume is being read" className="grid min-h-0 gap-4 rounded-xl border border-line bg-raised p-4 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
    <div className="flex min-h-0 flex-col">
      <h2 className="text-sm font-semibold text-ink">What a recruiter looks at first</h2>
      <div ref={sheet} className="relative mt-2 h-56 overflow-y-auto rounded-lg border border-line bg-panel py-3 text-[13px] leading-5 text-soft" tabIndex={0} aria-label="Text of your resume">
        {!page && <div className="space-y-2.5 px-4">{[45, 60, 90, 80, 95, 70, 85].map((width, index) => <div key={index} style={{ width: `${width}%` }}><Bone className="h-3 w-full" /></div>)}</div>}
        {box && !still && stop < stops.length && <motion.span aria-hidden className="pointer-events-none absolute inset-x-1.5 rounded-md bg-lamp/25 ring-2 ring-lamp" initial={{ opacity: 0, y: box.top - 3, height: box.height + 6 }} animate={{ opacity: 1, y: box.top - 3, height: box.height + 6 }} transition={{ type: "spring", stiffness: 260, damping: 26 }} style={{ top: 0 }} />}
        {page?.lines.map((line, index) => {
          const at = stops.findIndex((item) => item.line === index), looked = at >= 0 && at < seen;
          return <p key={index} data-line={index} className={`relative flex items-start gap-2 px-4 ${looked ? "font-medium text-ink" : ""}`}>
            <span className="min-w-0 flex-1 break-words">{line}</span>
            {(looked || at === stop) && at >= 0 && <motion.span initial={still ? false : { scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="shrink-0 rounded-md bg-lamp px-1.5 text-xs font-semibold leading-5 text-night">{at + 1} {stops[at].what}</motion.span>}
          </p>;
        })}
      </div>
    </div>
    <div className="flex min-h-0 flex-col">
      <h2 className="text-sm font-semibold text-ink">Your links</h2>
      <ul className="mt-2 max-h-40 min-h-0 flex-1 space-y-2.5 overflow-y-auto text-sm" aria-live="polite">
        {page && !sources.length && <li className="text-soft">{phase === "reading" ? "Looking for links." : "No GitHub or project links found. Add them to your resume, and the interviewer will open them."}</li>}
        {sources.map((source) => <motion.li key={source.url} initial={still ? false : { opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} className="flex gap-2.5">
          <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center">{source.state === "opening" ? <Busy className="text-beam" /> : source.state === "read" ? <Check size={16} className="text-good" /> : /error|online/i.test(source.note || "") ? <Globe size={16} className="text-warn" /> : <X size={16} className="text-warn" />}</span>
          <span className="min-w-0"><span className="block break-all text-ink">{source.label}</span><span className="block text-xs text-soft">{source.state === "opening" ? "Opening" : source.note}</span></span>
        </motion.li>)}
      </ul>
      <p role="status" className="mt-3 flex items-center gap-2.5 border-t border-line pt-3 text-sm text-ink">{phase === "ready" ? <Check size={16} className="shrink-0 text-good" /> : phase !== "failed" && <Busy className="shrink-0 text-beam" />}{result || (phase === "thinking" ? "Comparing your resume with what the links show" : "Reading")}</p>
    </div>
  </section>;
}
