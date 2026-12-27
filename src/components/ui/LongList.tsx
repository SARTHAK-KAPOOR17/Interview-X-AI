"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";

const CHUNK = 30;

/** Draws only the part of a long list that is near the screen. The rest is an empty space of the same height. */
export default function LongList<T>({ items, row, estimate = 64, className }: { items: readonly T[]; row: (item: T, index: number) => ReactNode; /** Likely height of a row in pixels. */ estimate?: number; className?: string }) {
  const chunks = Array.from({ length: Math.ceil(items.length / CHUNK) }, (_, index) => index);
  return <div className={className}>{chunks.map((chunk) => { const start = chunk * CHUNK, part = items.slice(start, start + CHUNK); return <Chunk key={chunk} first={chunk === 0} height={part.length * estimate}>{() => part.map((item, index) => row(item, start + index))}</Chunk>; })}</div>;
}

function Chunk({ first, height, children }: { first: boolean; height: number; children: () => ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(first);
  const [known, setKnown] = useState<number | null>(null);
  useEffect(() => {
    if (!box.current) return;
    const watcher = new IntersectionObserver(([entry]) => {
      // A hidden page has no height, and that must not be remembered.
      if (!entry.isIntersecting && entry.boundingClientRect.height) setKnown(entry.boundingClientRect.height);
      if (entry.isIntersecting || entry.boundingClientRect.width) setNear(entry.isIntersecting);
    }, { rootMargin: "900px 0px" });
    watcher.observe(box.current);
    return () => watcher.disconnect();
  }, []);
  return <div ref={box} className="divide-y divide-line" style={near ? undefined : { height: known ?? height }}>{near && children()}</div>;
}
