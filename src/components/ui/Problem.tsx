"use client";

import { RotateCw } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Busy } from "@/components/ui/Skeleton";

/** What went wrong, and a way out: every error a person can meet offers to try again. */
export default function Problem({ title, detail, onRetry, busy, children, className }: { title: string; detail?: string | null; onRetry?: () => void; busy?: boolean; children?: ReactNode; className?: string }) {
  return <section role="alert" className={cn("animate-shake rounded-2xl border border-bad/40 bg-bad/12 px-6 py-10 text-center", className)}>
    <h2 className="text-lg font-semibold text-ink">{title}</h2>
    {detail && <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-soft">{detail}</p>}
    {(onRetry || children) && <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
      {onRetry && <button type="button" onClick={onRetry} disabled={busy} className="inline-flex h-11 items-center gap-2 rounded-xl bg-lamp px-5 text-sm font-semibold text-night hover:bg-lamp-bright disabled:opacity-60">{busy ? <Busy /> : <RotateCw size={16} aria-hidden />}{busy ? "Trying again" : "Try again"}</button>}
      {children}
    </div>}
  </section>;
}
