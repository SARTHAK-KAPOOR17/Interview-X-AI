import { PageSkeleton } from "@/components/ui/Skeleton";
import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import Workspace from "@/components/coding-practice/Workspace";
import { getProblem, publicProblem } from "@/lib/coding-practice/bank";
import { catalogItem } from "@/lib/coding-practice/catalog";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ assessmentId?: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `${catalogItem((await params).slug)?.title || "Problem not found"} | InterviewX AI` };
}
export default function Page(props: Props) {
  return <Suspense fallback={<PageSkeleton label="Opening the problem" />}><Content {...props} /></Suspense>;
}
async function Content({ params, searchParams }: Props) {
  const [{ slug }, { assessmentId }] = await Promise.all([params, searchParams]);
  const problem = await getProblem(slug);
  if (!problem) notFound();
  const test = typeof assessmentId === "string" ? assessmentId : undefined;
  return <Workspace key={`${slug}:${test || ""}`} problem={publicProblem(problem, !test)} assessmentId={test} />;
}
