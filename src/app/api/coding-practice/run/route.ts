import type { NextRequest } from "next/server";
import { handle, refuse, reply } from "@/lib/coding-practice/api";
import { requirePracticeUser } from "@/lib/coding-practice/auth";
import { getProblem } from "@/lib/coding-practice/bank";
import { runOnServer } from "@/lib/coding-practice/server-run";
import { limited } from "@/lib/resilience/rate-limit";
import { MAX_CASES, type Json } from "@/lib/coding-practice/types";

/** Runs example and custom cases for languages that need the code server. */
export async function POST(request: NextRequest) {
  return handle("run the code", async () => {
    const { user } = await requirePracticeUser();
    const { slug, language, code, cases } = await request.json() as Record<string, unknown>;
    if (typeof slug !== "string" || typeof language !== "string" || typeof code !== "string" || !code.trim() || code.length > 20_000) return refuse("Send a problem, a language and code of up to 20 KB.");
    const problem = await getProblem(slug);
    if (!problem) return refuse("Problem not found.", 404);
    if (!Array.isArray(cases) || !cases.length || cases.length > MAX_CASES || !cases.every((args) => Array.isArray(args) && args.length === problem.params.length) || JSON.stringify(cases).length > 40_000) return refuse(`Send one to ${MAX_CASES} test cases.`);
    const tooMany = await limited("practice-run", user.id, "You are running code very often.");
    if (tooMany) return tooMany;
    const outcome = await runOnServer(problem, language, code, cases as Json[][]);
    return "unavailable" in outcome ? refuse(outcome.unavailable, 503) : reply(outcome);
  });
}
