"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { X, type LucideIcon } from "lucide-react";

/** A sheet from the bottom, where the thumb is. Pulled up it stretches and springs back, pulled down it closes. */
export default function MobileMenu({ links, isActive, onClose }: { links: Array<{ label: string; href: string; icon: LucideIcon }>; isActive: (href: string) => boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  // A drag that starts on the sheet can end outside it. Only a tap that also starts outside closes it.
  const startedOutside = useRef(false);
  useEffect(() => { dialog.current?.showModal(); }, []);
  return createPortal(<dialog ref={dialog} aria-label="Navigation" onClose={onClose} onPointerDown={(event) => { startedOutside.current = event.target === dialog.current; }} onClick={(event) => { if (startedOutside.current && event.target === dialog.current) dialog.current?.close(); }}
    className="m-0 mt-auto w-full max-w-none overflow-visible bg-transparent backdrop:animate-lights-up backdrop:bg-black/70">
    <motion.nav initial={{ y: "100%" }} animate={{ y: 0 }} transition={{ type: "spring", stiffness: 420, damping: 36 }}
      drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0.18, bottom: 0.7 }}
      onDragEnd={(_, info) => { if (info.offset.y > 90 || info.velocity.y > 600) dialog.current?.close(); }}
      className="relative rounded-t-3xl border-t border-edge bg-raised px-4 pb-8 pt-3 after:absolute after:inset-x-0 after:top-full after:h-40 after:bg-raised">
      <div className="mx-auto mb-2 h-1.5 w-12 rounded-full bg-edge" aria-hidden />
      <button type="button" onClick={() => dialog.current?.close()} aria-label="Close navigation" className="absolute right-3 top-3 grid size-11 place-items-center rounded-xl text-ink"><X size={20} /></button>
      <ul className="stagger mt-6 grid gap-1">{links.map(({ label, href, icon: Icon }) => <li key={href}><Link href={href} draggable={false} onClick={() => dialog.current?.close()} aria-current={isActive(href) ? "page" : undefined}
        className="flex h-14 items-center gap-4 rounded-2xl px-4 text-lg font-semibold text-ink aria-[current]:bg-glow"><Icon size={20} className="text-flame" aria-hidden />{label}</Link></li>)}</ul>
    </motion.nav>
  </dialog>, document.body);
}
