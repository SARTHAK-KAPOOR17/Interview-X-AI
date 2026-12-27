"use client";

import { useState } from "react";
import { Check, Pin } from "lucide-react";
import { MOST_NOTES, place } from "@/lib/notes/board";
import { useBoard } from "./use-board";

/** Puts one thing worth remembering on the person's board. */
export default function StickIt({ text }: { text: string }) {
  const [board, change] = useBoard();
  const [stuck, setStuck] = useState(false);
  const full = board.length >= MOST_NOTES;
  return <button type="button" disabled={stuck || full} onClick={() => { change((all) => place(all, text, crypto.randomUUID())); setStuck(true); }} className="mt-3 inline-flex h-10 items-center gap-2 rounded-lg border border-edge bg-panel px-3 text-sm font-semibold text-ink hover:bg-raised disabled:opacity-80 print:hidden">{stuck ? <Check size={15} className="text-good" /> : <Pin size={15} />}{stuck ? "On your board, on the dashboard" : full ? "Your board is full" : "Stick on my board"}</button>;
}
