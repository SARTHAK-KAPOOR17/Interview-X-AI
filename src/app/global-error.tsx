"use client";

import "./globals.css";
import Problem from "@/components/ui/Problem";

// Shown when even the layout fails, so it brings its own <html> and <body>.
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return <html lang="en"><body className="font-sans"><title>InterviewX AI stopped working</title><main className="mx-auto max-w-2xl px-4 py-24"><Problem title="InterviewX AI stopped working" detail="Try again. If it keeps happening, wait a minute and reload the page." onRetry={retry} /></main></body></html>;
}
