import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** One grey block in the shape of something that is still loading. A light passes over all blocks of a page together. */
export const Bone = ({ className }: { className?: string }) => <span aria-hidden className={cn("skeleton block rounded-md", className)} />;

/** Tells screen readers once what is loading. The blocks inside are only for the eye. */
export function Skeleton({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return <div role="status" aria-busy="true" className={className}><span className="sr-only">{label}</span>{children}</div>;
}

const box = "rounded-2xl border border-line bg-panel p-5";

export function RowsSkeleton({ label, rows = 4, className }: { label: string; rows?: number; className?: string }) {
  return <Skeleton label={label} className={cn("divide-y divide-line rounded-2xl border border-line bg-panel px-5", className)}>
    {Array.from({ length: rows }, (_, row) => <div key={row} className="flex items-center gap-4 py-5"><Bone className="size-9 rounded-lg" /><div className="flex-1 space-y-2"><Bone className="h-4 w-2/5" /><Bone className="h-3 w-3/5" /></div><Bone className="h-4 w-16" /></div>)}
  </Skeleton>;
}

export function DashboardSkeleton() {
  return <Skeleton label="Loading your interviews">
    <div className="grid gap-4 sm:grid-cols-3">{[0, 1, 2].map((tile) => <div key={tile} className={`${box} flex items-center gap-4`}><Bone className="size-11 rounded-xl" /><div className="flex-1 space-y-2.5"><Bone className="h-3.5 w-3/5" /><Bone className="h-6 w-2/5" /></div></div>)}</div>
    <div className="mt-5 grid gap-5 lg:grid-cols-[1.35fr_.9fr]">
      <div className={box}><Bone className="h-4 w-48" /><div className="mt-8 flex h-44 items-end gap-3">{["h-2/5", "h-3/5", "h-1/2", "h-2/3", "h-3/4", "h-3/5", "h-5/6"].map((height, bar) => <Bone key={bar} className={`flex-1 ${height}`} />)}</div></div>
      <div className={`${box} space-y-5`}><Bone className="h-4 w-28" />{[0, 1, 2, 3, 4].map((row) => <div key={row} className="space-y-2"><Bone className="h-3 w-2/5" /><Bone className="h-2 w-full rounded-full" /></div>)}</div>
    </div>
  </Skeleton>;
}

export function ReportSkeleton() {
  return <Skeleton label="Loading the report" className="mx-auto max-w-5xl space-y-5 px-4 py-9 sm:px-6 lg:px-8">
    <div className={`${box} space-y-3`}><Bone className="h-7 w-2/5" /><Bone className="h-4 w-3/5" /></div>
    <div className={`${box} space-y-3`}><Bone className="h-4 w-28" /><Bone className="h-10 w-40" /></div>
    <div className={`${box} space-y-4`}>{[0, 1, 2, 3, 4, 5].map((line) => <Bone key={line} className={`h-4 ${line % 3 === 2 ? "w-3/5" : "w-full"}`} />)}</div>
  </Skeleton>;
}

/** Lines of code, each a little different, in place of the editor. */
export function EditorSkeleton() {
  return <Skeleton label="Loading the editor" className="size-full space-y-3 bg-panel p-5">{["w-1/3", "ml-6 w-1/2", "ml-6 w-2/5", "ml-12 w-3/5", "ml-12 w-1/4", "ml-12 w-1/2", "ml-6 w-1/3", "w-1/12"].map((line, index) => <Bone key={index} className={`h-3.5 ${line}`} />)}</Skeleton>;
}

export function QuestionSkeleton({ className }: { className?: string }) {
  return <Skeleton label="Loading the question" className={cn("space-y-3", className)}><Bone className="mb-6 h-6 w-3/4" />{[0, 1, 2, 3].map((row) => <Bone key={row} className="h-14 rounded-xl" />)}</Skeleton>;
}

export function PageSkeleton({ label }: { label: string }) {
  return <Skeleton label={label} className="mx-auto max-w-5xl px-4 py-10 sm:px-6"><Bone className="h-9 w-72 max-w-full" /><Bone className="mt-3 h-4 w-96 max-w-full" /><div className={`${box} mt-8 space-y-4 p-7`}>{[0, 1, 2, 3, 4].map((row) => <Bone key={row} className="h-12 rounded-xl" />)}</div></Skeleton>;
}

/** Inside a button that is working: the voice bars of the logo keep moving. */
export function Busy({ className }: { className?: string }) {
  return <span aria-hidden className={cn("inline-flex h-4 items-center gap-[3px]", className)}>{[0, 1, 2].map((bar) => <span key={bar} className="h-full w-[3px] animate-talk rounded-full bg-current" style={{ animationDelay: `${bar * 130}ms` }} />)}</span>;
}
