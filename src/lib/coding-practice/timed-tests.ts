import "server-only";
import type { createAdminClient } from "@/lib/supabase/admin";
import { CATALOG } from "./catalog";
import type { Level, TimedTest } from "./types";
import { pickProblems, unpackSlugs } from "./timed-rules";

type Admin = ReturnType<typeof createAdminClient>;
export type TestRow = { assessment_id: string; status: TimedTest["status"]; starts_at: string; deadline_at: string; completed_at: string | null; problem_slugs: string[] };
export const TEST_TABLE = "coding_practice_assessments";
export const TEST_FIELDS = "assessment_id,status,starts_at,deadline_at,completed_at,problem_slugs";
export const isOver = (row: TestRow, graceMs = 0) => Date.now() >= Date.parse(row.deadline_at) + graceMs;

export async function closeTest(admin: Admin, userId: string, row: TestRow, status: "completed" | "expired") {
  const { data, error } = await admin.from(TEST_TABLE).update({ status, completed_at: new Date().toISOString() }).eq("assessment_id", row.assessment_id).eq("user_id", userId).eq("status", "in_progress").select(TEST_FIELDS).maybeSingle();
  if (error) throw new Error(`close test: ${error.message}`);
  return (data as TestRow | null) || { ...row, status };
}

/** Adds the best submission per problem to each test. */
export async function describeTests(admin: Admin, userId: string, rows: TestRow[]): Promise<TimedTest[]> {
  if (!rows.length) return [];
  const { data, error } = await admin.from("coding_practice_submissions").select("assessment_id,problem_slug,submission_status,public_tests_passed,public_tests_total,hidden_tests_passed,hidden_tests_total").eq("user_id", userId).in("assessment_id", rows.map((row) => row.assessment_id)).limit(1000);
  if (error) throw new Error(`read test submissions: ${error.message}`);
  return rows.map((row) => {
    const results: TimedTest["results"] = {};
    for (const s of data || []) {
      if (s.assessment_id !== row.assessment_id) continue;
      const passed = s.public_tests_passed + s.hidden_tests_passed;
      if (!results[s.problem_slug] || passed > results[s.problem_slug].passed) results[s.problem_slug] = { status: s.submission_status, passed, total: s.public_tests_total + s.hidden_tests_total };
    }
    return { id: row.assessment_id, status: row.status, minutes: Math.round((Date.parse(row.deadline_at) - Date.parse(row.starts_at)) / 60000), startsAt: row.starts_at, deadlineAt: row.deadline_at, completedAt: row.completed_at, slugs: unpackSlugs(row.problem_slugs), results };
  });
}

/** Problems for a new test. Everything from this person's earlier tests is left out as long as other problems are available. */
export async function choose(admin: Admin, userId: string, minutes: number, topics: string[], level: Level | "Mixed") {
  const [accepted, earlier] = await Promise.all([
    admin.from("coding_practice_submissions").select("problem_slug").eq("user_id", userId).eq("submission_status", "accepted").limit(1000),
    admin.from(TEST_TABLE).select("problem_slugs").eq("user_id", userId).order("created_at", { ascending: false }).limit(500),
  ]);
  // Without the earlier tests the next one could repeat their problems, so this is not ignored.
  if (earlier.error) throw new Error(`read earlier tests: ${earlier.error.message}`);
  const solved = new Set((accepted.data || []).map((row) => row.problem_slug as string));
  return pickProblems(CATALOG, minutes, topics, level, solved, Math.random, (earlier.data || []).flatMap((row) => unpackSlugs(row.problem_slugs as string[])));
}
