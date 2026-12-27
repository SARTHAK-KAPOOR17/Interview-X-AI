import { PageSkeleton } from "@/components/ui/Skeleton";
import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import PracticePlayer from "@/components/aptitude/PracticePlayer";
import { APTITUDE_SECTIONS } from "@/lib/aptitude/sections";
import { topicById, topicByName } from "@/lib/aptitude/topics";

export const metadata: Metadata = { title: "Aptitude practice | InterviewX AI" };
type Search = Promise<Record<string, string | string[] | undefined>>;

export default function Page({ searchParams }: { searchParams: Search }) {
  return <Suspense fallback={<PageSkeleton label="Loading questions" />}><Content searchParams={searchParams} /></Suspense>;
}

async function Content({ searchParams }: { searchParams: Search }) {
  const query = await searchParams;
  const read = (key: string) => typeof query[key] === "string" ? query[key] : "";
  if (read("set") === "mistakes" || read("set") === "bookmarks") return <PracticePlayer key={read("set")} source={{ set: read("set") as "mistakes" | "bookmarks" }} />;
  // Older links used topic names, such as "Percentage".
  const topic = topicById(read("topic")) || (read("topic") ? topicByName(read("topic")) : undefined);
  if (topic) return <PracticePlayer key={topic.id} source={{ topic: topic.id }} />;
  const section = APTITUDE_SECTIONS.find((item) => item.id === read("section"));
  if (section) return <PracticePlayer key={section.id} source={{ section: section.id }} />;
  redirect("/aptitude");
}
