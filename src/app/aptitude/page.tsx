import type { Metadata } from "next";
import AptitudeHub from "@/components/aptitude/AptitudeHub";
import { topicCounts } from "@/lib/aptitude/runtime";

export const metadata: Metadata = { title: "Aptitude practice | InterviewX AI" };

export default function Page() {
  return <AptitudeHub counts={topicCounts()} />;
}
