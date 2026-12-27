"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { NOTICE_KEY } from "@/lib/client/browser-data";

const listeners = new Set<() => void>();
const subscribe = (tell: () => void) => { listeners.add(tell); return () => { listeners.delete(tell); }; };
const read = () => { try { return localStorage.getItem(NOTICE_KEY) === "read"; } catch { return true; } };

/** The site uses no cookie that needs permission, so this only informs and never stands in the way. */
export default function CookieNotice() {
  const seen = useSyncExternalStore(subscribe, read, () => true);
  if (seen) return null;
  const close = () => { try { localStorage.setItem(NOTICE_KEY, "read"); } catch { /* It comes back next time. */ } listeners.forEach((tell) => tell()); };
  return <aside aria-label="Cookies" className="fixed inset-x-3 bottom-3 z-40 flex animate-arrive flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-line bg-panel p-4 text-sm text-soft shadow-lg sm:left-4 sm:right-auto sm:max-w-md">
    <p className="min-w-0 flex-1 basis-56 leading-6">Cookies keep you signed in. None of them follow you. <Link href="/cookies" className="font-medium text-beam underline underline-offset-2">See what is stored</Link></p>
    <button type="button" onClick={close} className="h-11 rounded-xl bg-lamp px-5 font-semibold text-night hover:bg-lamp-bright">Got it</button>
  </aside>;
}
