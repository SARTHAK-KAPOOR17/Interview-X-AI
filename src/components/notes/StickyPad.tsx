"use client";

import { useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from "framer-motion";
import { Check, Pin, StickyNote } from "lucide-react";
import { MOST_NOTES, place, type NoteColor } from "@/lib/notes/board";
import { deck, type PadNote } from "@/lib/notes/deck";
import { cn } from "@/lib/utils";
import { useBoard } from "./use-board";

export const PAPER: Record<NoteColor, string> = { sun: "bg-note-sun", mint: "bg-note-mint", sky: "bg-note-sky", rose: "bg-note-rose" };
const LOOK: Record<PadNote["kind"], { title: string; color: NoteColor }> = {
  tip: { title: "Interview tip", color: "sun" }, quiz: { title: "Quick question", color: "sky" }, joke: { title: "Short break", color: "rose" },
  breathe: { title: "One calm minute", color: "mint" }, cheer: { title: "For you", color: "mint" },
};
const today = () => Math.floor(Date.now() / 86_400_000);
const never = () => () => undefined;

/** A pad of sticky notes. The top one can be torn off, thrown away or kept on the board. */
export default function StickyPad({ cheer, className }: { cheer?: string; className?: string }) {
  const day = useSyncExternalStore(never, today, () => 0);
  const [at, setAt] = useState(0);
  const [kept, setKept] = useState<number[]>([]);
  const [away, setAway] = useState(1);
  const [board, change] = useBoard();
  const still = useReducedMotion();
  const notes = deck(day, cheer), note = notes[at % notes.length], next = notes[(at + 1) % notes.length];
  const tear = (direction = 1) => { setAway(direction); setAt((value) => value + 1); };
  const keep = () => {
    change((all) => place(all, note.kind === "quiz" ? `${note.text} ${note.options[note.right]}. ${note.why}` : note.text, crypto.randomUUID(), LOOK[note.kind].color));
    setKept((all) => [...all, at]);
  };
  const isKept = kept.includes(at), full = board.length >= MOST_NOTES;

  return <section aria-label="Sticky notes" className={cn("relative z-10 flex flex-col items-center", className)}>
    <div className="relative h-60 w-60 [perspective:900px]">
      <div aria-hidden className={cn("paper absolute inset-0 rotate-[4deg]", PAPER[LOOK[notes[(at + 2) % notes.length].kind].color])} />
      <div aria-hidden className={cn("paper absolute inset-0 -rotate-2", PAPER[LOOK[next.kind].color])} />
      <AnimatePresence initial={false} custom={away}>
        <motion.div key={at} custom={away} drag={still ? false : "x"} dragConstraints={{ left: 0, right: 0 }} dragElastic={0.45}
          onDragEnd={(_, info) => { if (Math.abs(info.offset.x) > 90 || Math.abs(info.velocity.x) > 600) tear(Math.sign(info.offset.x) || 1); }}
          variants={{
            // It bends back a little, and then the glue gives way.
            gone: (direction: number) => still ? { opacity: 0 } : { x: [0, -8 * direction, 260 * direction], y: [0, 6, -190], rotate: [0, -3 * direction, 24 * direction], rotateX: [0, 12, 50], opacity: [1, 1, 0], zIndex: 30, transition: { duration: 0.55, times: [0, 0.22, 1], ease: "easeInOut" } },
          }}
          initial={still ? false : { rotate: -2 }} animate={{ rotate: 0, x: 0 }} exit="gone" style={{ originY: 0 }}
          className={cn("paper absolute inset-0 z-10 flex touch-pan-y flex-col p-4", !still && "cursor-grab active:cursor-grabbing", PAPER[LOOK[note.kind].color])}>
          <p className="font-sans text-xs font-semibold">{LOOK[note.kind].title}</p>
          <Face note={note} />
        </motion.div>
      </AnimatePresence>
    </div>
    <div className="mt-5 flex gap-2">
      <button type="button" onClick={() => tear()} className="inline-flex h-11 items-center gap-2 rounded-lg bg-lamp px-4 text-sm font-semibold text-night hover:bg-lamp-bright"><StickyNote size={16} />Tear off</button>
      <button type="button" onClick={keep} disabled={isKept || full} className="inline-flex h-11 items-center gap-2 rounded-lg border border-edge bg-panel px-4 text-sm font-semibold text-ink hover:bg-raised disabled:opacity-70">{isKept ? <Check size={16} className="text-good" /> : <Pin size={16} />}{isKept ? "On your board" : full ? "Board is full" : "Keep it"}</button>
    </div>
  </section>;
}

function Face({ note }: { note: PadNote }) {
  if (note.kind === "quiz") return <Quiz note={note} />;
  if (note.kind === "breathe") return <><p className="mt-2 text-sm leading-6">{note.text}</p><div className="grid flex-1 place-items-center"><span aria-hidden className="h-20 w-20 animate-breathe rounded-full bg-night/15 ring-4 ring-night/20 motion-reduce:animate-none" /></div></>;
  return <p className="mt-3 text-[17px] leading-7">{note.text}</p>;
}

function Quiz({ note }: { note: Extract<PadNote, { kind: "quiz" }> }) {
  const [chosen, setChosen] = useState<number | null>(null);
  const card = useAnimationControls(), still = useReducedMotion();
  const answer = (index: number) => {
    setChosen(index);
    if (!still) void card.start(index === note.right ? { rotate: [0, -4, 4, -2, 0], scale: [1, 1.06, 1.06, 1.02, 1], transition: { duration: 0.5 } } : { x: [0, -10, 9, -6, 4, 0], transition: { duration: 0.42 } });
  };
  return <motion.div animate={card} className="flex flex-1 flex-col">
    <p className="mt-1.5 text-[15px] leading-6">{note.text}</p>
    <div className="mt-auto space-y-1 font-sans">
      {chosen === null ? note.options.map((option, index) => <button key={option} type="button" onClick={() => answer(index)} className="block h-8 w-full rounded-md bg-white/60 px-2.5 text-left text-sm font-medium text-night hover:bg-white">{option}</button>)
        : <p role="status" className="rounded-md bg-white/60 p-2.5 text-sm leading-5"><strong>{chosen === note.right ? "Yes." : `It is “${note.options[note.right]}”.`}</strong> {note.why}</p>}
    </div>
  </motion.div>;
}
