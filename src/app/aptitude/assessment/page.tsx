import { PageSkeleton } from "@/components/ui/Skeleton";
import type { Metadata } from "next";
import { Suspense } from "react";
import AssessmentPage from "@/components/aptitude/AssessmentPage";
import { topicById } from "@/lib/aptitude/topics";

export const metadata: Metadata = { title: "Timed aptitude test | InterviewX AI" };
type Search = Promise<Record<string, string | string[] | undefined>>;

export default function Page({ searchParams }: { searchParams: Search }) {
  return <Suspense fallback={<PageSkeleton label="Loading your test" />}><Content searchParams={searchParams} /></Suspense>;
}

async function Content({ searchParams }: { searchParams: Search }) {
  const { topics, id } = await searchParams;
  const testId = typeof id === "string" && /^[0-9a-f-]{36}$/i.test(id) ? id : undefined;
  return <AssessmentPage key={testId || "new"} id={testId} topics={typeof topics === "string" ? topics.split(",").filter((topic) => topicById(topic)) : []} />;
}
