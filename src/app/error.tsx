"use client";

import { useEffect } from "react";
import Link from "next/link";
import Problem from "@/components/ui/Problem";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return <div className="mx-auto max-w-2xl px-4 py-24">
    <Problem title="This page stopped working" detail="The rest of the app still runs. Your saved interviews and answers are safe." onRetry={retry}>
      <Link href="/dashboard" className="inline-flex h-11 items-center rounded-xl border border-edge px-5 text-sm font-semibold text-ink hover:bg-raised">Go to your dashboard</Link>
    </Problem>
  </div>;
}
