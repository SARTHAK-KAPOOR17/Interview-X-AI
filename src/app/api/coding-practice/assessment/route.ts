import { connection, type NextRequest } from "next/server";
import { handle, isUuid, refuse, reply } from "@/lib/coding-practice/api";
import { requirePracticeUser } from "@/lib/coding-practice/auth";
import { practiceDatabaseError } from "@/lib/coding-practice/database-errors";
import { MINUTES, packSlugs } from "@/lib/coding-practice/timed-rules";
import { choose, closeTest, describeTests, isOver, TEST_FIELDS, TEST_TABLE, type TestRow } from "@/lib/coding-practice/timed-tests";
import type { Level } from "@/lib/coding-practice/types";

/** The newest tests of this person, or one test by ID. A test past its deadline is closed on the way. */
export async function GET(request: NextRequest) {
  await connection();
  return handle("load your timed tests", async () => {
    const { user, admin } = await requirePracticeUser();
    const id = request.nextUrl.searchParams.get("id");
    if (id && !isUuid(id)) return refuse("That test link is not valid.");
    let query = admin.from(TEST_TABLE).select(TEST_FIELDS).eq("user_id", user.id).order("created_at", { ascending: false }).limit(20);
    if (id) query = query.eq("assessment_id", id);
    const { data, error } = await query;
    if (error) return practiceDatabaseError("coding-practice/assessment", TEST_TABLE, "load your timed tests", error);
    if (id && !data.length) return refuse("This test was not found in your account.", 404);
    const rows = await Promise.all((data as TestRow[]).map((row) => row.status === "in_progress" && isOver(row) ? closeTest(admin, user.id, row, "expired") : row));
    return reply({ tests: await describeTests(admin, user.id, rows), serverNow: Date.now() });
  });
}

export async function POST(request: NextRequest) {
  return handle("start the test", async () => {
    const { user, admin } = await requirePracticeUser();
    const body = await request.json() as Record<string, unknown>;
    const minutes = Number(body.minutes); const topics = body.topics; const level = body.level as Level | "Mixed";
    if (!Number.isInteger(minutes) || minutes < MINUTES.min || minutes > MINUTES.max) return refuse(`Choose a time from ${MINUTES.min} to ${MINUTES.max} minutes.`);
    if (!Array.isArray(topics) || topics.length > 40 || !topics.every((topic) => typeof topic === "string")) return refuse("Choose topics from the list.");
    if (!["Mixed", "Easy", "Medium", "Hard"].includes(level)) return refuse("Choose a difficulty.");
    const findActive = async () => (await admin.from(TEST_TABLE).select(TEST_FIELDS).eq("user_id", user.id).eq("status", "in_progress").maybeSingle());
    const { data: active, error: activeError } = await findActive();
    if (activeError) return practiceDatabaseError("coding-practice/assessment", TEST_TABLE, "check for a running test", activeError);
    if (active && !isOver(active as TestRow)) return refuse("You already have a test running. Finish it before you start another one.", 409);
    if (active) await closeTest(admin, user.id, active as TestRow, "expired");
    const slugs = await choose(admin, user.id, minutes, topics as string[], level);
    if (!slugs.length) return refuse("No problem matches these topics and this difficulty.");
    const now = Date.now();
    // duration_minutes only accepts a few fixed values. The real length is deadline_at minus starts_at.
    const { data, error } = await admin.from(TEST_TABLE).insert({ user_id: user.id, duration_minutes: 90, starts_at: new Date(now).toISOString(), deadline_at: new Date(now + minutes * 60_000).toISOString(), status: "in_progress", problem_slugs: packSlugs(slugs) }).select(TEST_FIELDS).single();
    if (error?.code === "23505") return refuse("You already have a test running. Finish it before you start another one.", 409);
    if (error) return practiceDatabaseError("coding-practice/assessment", TEST_TABLE, "start the test", error);
    return reply({ test: (await describeTests(admin, user.id, [data as TestRow]))[0] }, 201);
  });
}

export async function PATCH(request: NextRequest) {
  return handle("finish the test", async () => {
    const { user, admin } = await requirePracticeUser();
    const { id } = await request.json() as Record<string, unknown>;
    if (!isUuid(id)) return refuse("That test link is not valid.");
    const { data, error } = await admin.from(TEST_TABLE).select(TEST_FIELDS).eq("assessment_id", id).eq("user_id", user.id).maybeSingle();
    if (error) return practiceDatabaseError("coding-practice/assessment", TEST_TABLE, "finish the test", error);
    if (!data) return refuse("This test was not found in your account.", 404);
    const row = data as TestRow;
    const closed = row.status === "in_progress" ? await closeTest(admin, user.id, row, isOver(row) ? "expired" : "completed") : row;
    return reply({ test: (await describeTests(admin, user.id, [closed]))[0] });
  });
}
