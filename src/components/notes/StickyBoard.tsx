"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { AnimatePresence, motion, useMotionValue, useReducedMotion } from "framer-motion";
import { Plus, Undo2, X } from "lucide-react";
import { MOST_LETTERS, MOST_NOTES, NOTE_COLORS, place, type BoardNote } from "@/lib/notes/board";
import { cn } from "@/lib/utils";
import { PAPER } from "./StickyPad";
import { useBoard } from "./use-board";

const WIDE = "(min-width: 640px)";
const useWide = () => useSyncExternalStore((tell) => { const query = matchMedia(WIDE); query.addEventListener("change", tell); return () => query.removeEventListener("change", tell); }, () => matchMedia(WIDE).matches, () => false);
const inside = (value: number) => Math.min(1, Math.max(0, value));

/** The wall for kept and own notes. On a wide screen they can be moved with the mouse, a finger or the arrow keys. */
export default function StickyBoard({ className }: { className?: string }) {
  const [notes, change] = useBoard();
  const [removed, setRemoved] = useState<BoardNote | null>(null);
  const [fresh, setFresh] = useState("");
  const wall = useRef<HTMLDivElement>(null);
  const wide = useWide();
  const edit = (id: string, part: Partial<BoardNote>) => change((all) => all.map((note) => note.id === id ? { ...note, ...part } : note));
  const add = () => { const id = crypto.randomUUID(); setFresh(id); change((all) => place(all, "", id)); };
  const remove = (note: BoardNote) => { setRemoved(note.text.trim() ? note : null); change((all) => all.filter((item) => item.id !== note.id)); };

  return <section className={cn("min-w-0", className)}>
    <div className="flex flex-wrap items-center gap-3"><div className="mr-auto"><h2 className="font-semibold text-ink">Your board</h2><p className="mt-1 text-xs text-faint">Notes stay on this device.</p></div>
      {removed && <button type="button" onClick={() => { change((all) => all.length < MOST_NOTES ? [...all, removed] : all); setRemoved(null); }} className="inline-flex h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium text-beam hover:bg-raised"><Undo2 size={15} />Put it back</button>}
      <button type="button" onClick={add} disabled={notes.length >= MOST_NOTES} className="inline-flex h-10 items-center gap-2 rounded-lg border border-edge bg-panel px-3 text-sm font-semibold text-ink hover:bg-raised disabled:opacity-60"><Plus size={16} />Write a note</button>
    </div>
    <div ref={wall} className="mt-4 grid min-h-56 grid-cols-2 content-start gap-3 rounded-xl border border-line bg-well p-3 sm:relative sm:block sm:h-[27rem]">
      {!notes.length && <p className="col-span-2 self-center px-6 text-center text-sm text-soft sm:absolute sm:inset-0 sm:grid sm:place-items-center">Keep a note from the pad, or write what you want to remember before your next interview.</p>}
      <AnimatePresence initial={false}>{notes.map((note) => <Note key={note.id} note={note} wall={wall} wide={wide} fresh={fresh === note.id} onEdit={(part) => edit(note.id, part)} onRemove={() => remove(note)} />)}</AnimatePresence>
    </div>
  </section>;
}

function Note({ note, wall, wide, fresh, onEdit, onRemove }: { note: BoardNote; wall: React.RefObject<HTMLDivElement | null>; wide: boolean; fresh: boolean; onEdit: (part: Partial<BoardNote>) => void; onRemove: () => void }) {
  const card = useRef<HTMLDivElement>(null), x = useMotionValue(0), y = useMotionValue(0), still = useReducedMotion();
  const [held, setHeld] = useState(false);
  const drop = () => {
    setHeld(false);
    if (!wall.current || !card.current) return;
    const spaceX = wall.current.clientWidth - card.current.offsetWidth, spaceY = wall.current.clientHeight - card.current.offsetHeight;
    // The new place and the end of the shift have to reach the screen together.
    flushSync(() => onEdit({ x: inside(note.x + x.get() / (spaceX || 1)), y: inside(note.y + y.get() / (spaceY || 1)) }));
    x.set(0); y.set(0);
  };
  const onKeyDown = (event: React.KeyboardEvent) => {
    const step = { ArrowLeft: [-0.03, 0], ArrowRight: [0.03, 0], ArrowUp: [0, -0.05], ArrowDown: [0, 0.05] }[event.key];
    if (!wide || !step || event.target !== event.currentTarget) return;
    event.preventDefault(); onEdit({ x: inside(note.x + step[0]), y: inside(note.y + step[1]) });
  };
  return <motion.div ref={card} role="group" tabIndex={0} aria-label={`Note: ${note.text || "empty"}.${wide ? " Arrow keys move it." : ""}`} onKeyDown={onKeyDown}
    drag={wide} dragConstraints={wall} dragElastic={0.12} dragMomentum={false} onDragStart={() => setHeld(true)} onDragEnd={drop}
    initial={still ? false : { scale: 1.35, opacity: 0, rotate: note.turn + 8 }} animate={{ scale: held ? 1.06 : 1, opacity: 1, rotate: held ? 0 : note.turn }} exit={still ? { opacity: 0 } : { scale: 0.1, rotate: note.turn + 90, opacity: 0, transition: { duration: 0.28, ease: "easeIn" } }}
    transition={{ type: "spring", stiffness: 420, damping: 22 }}
    style={{ x, y, zIndex: held ? 30 : undefined, ...(wide ? { left: `calc(${note.x} * (100% - 11rem))`, top: `calc(${note.y} * (100% - 11rem))` } : {}) }}
    className={cn("paper group flex h-44 flex-col p-3 focus-within:z-20 sm:absolute sm:w-44", wide && "cursor-grab active:cursor-grabbing", PAPER[note.color])}>
    <div className="flex h-6 items-center gap-1.5">
      {NOTE_COLORS.map((color) => <button key={color} type="button" aria-label={`Make it ${color === "sun" ? "yellow" : color === "mint" ? "green" : color === "sky" ? "blue" : "pink"}`} aria-pressed={note.color === color} onClick={() => onEdit({ color })} className={cn("h-4 w-4 rounded-full border border-night/40 transition-opacity sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100", PAPER[color], note.color === color && "ring-2 ring-night/60")} />)}
      <button type="button" aria-label="Remove this note" onClick={onRemove} className="ml-auto grid h-6 w-6 place-items-center rounded text-night/75 hover:bg-night/10 hover:text-night"><X size={15} /></button>
    </div>
    <textarea aria-label="Text of the note" autoFocus={fresh} value={note.text} maxLength={MOST_LETTERS} placeholder="Write here" onChange={(event) => onEdit({ text: event.target.value })} onPointerDown={(event) => { if (document.activeElement === event.currentTarget) event.stopPropagation(); }}
      className="mt-1 min-h-0 flex-1 resize-none bg-transparent text-[13px] leading-5 text-night outline-none placeholder:text-night/70" />
  </motion.div>;
}
