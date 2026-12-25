import type { Metadata } from "next";
import { Suspense } from "react";
import TimedTests from "@/components/coding-practice/TimedTests";

export const metadata: Metadata = { title: "Timed coding test | InterviewX AI" };
export default function Page({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  return <Suspense fallback={<p className="p-10 text-slate-600">Loading your tests.</p>}><Content searchParams={searchParams} /></Suspense>;
}
async function Content({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const { id } = await searchParams;
  return <TimedTests id={typeof id === "string" ? id : undefined} />;
}
