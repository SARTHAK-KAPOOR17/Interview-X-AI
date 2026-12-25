import type { Metadata } from "next";
import { Suspense } from "react";
import DailyProblem, { DailyFrame } from "@/components/coding-practice/DailyProblem";
import ProblemSet from "@/components/coding-practice/ProblemSet";

export const metadata: Metadata = { title: "Coding practice | InterviewX AI" };
export default function Page() { return <ProblemSet daily={<Suspense fallback={<DailyFrame />}><DailyProblem /></Suspense>} />; }
