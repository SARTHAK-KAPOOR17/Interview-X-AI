// Checks that a Supabase project is ready for the app:
//   node --env-file=.env.local supabase/check.mjs           looks only
//   node --env-file=.env.local supabase/check.mjs --write   also creates two temporary users and deletes them again
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const secretKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !publicKey || !secretKey) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY and SUPABASE_SECRET_KEY in .env.local first.");
  process.exit(1);
}

const connect = (key) => createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const server = connect(secretKey);
const visitor = connect(publicKey);
let failed = false;
function ok(name, passed, detail = "") {
  console.log(`${passed ? "ok  " : "FAIL"}  ${name}${passed || !detail ? "" : `: ${detail}`}`);
  if (!passed) failed = true;
}
const why = (error) => error && `${error.code ?? error.statusCode ?? error.name ?? ""} ${error.message}`.trim();

const tables = [
  "users", "candidate_profiles", "resumes", "interview_configs", "interviews", "crisis_scenarios",
  "interview_engine_sessions", "interview_session_private", "interview_monitoring_events", "rate_limits",
  "interview_reports", "coding_problems", "coding_submissions", "coding_practice_submissions", "coding_practice_assessments",
  "aptitude_attempts", "aptitude_bookmarks", "aptitude_assessments",
];
const reads = await Promise.all(tables.map(async (table) => {
  const [asServer, asVisitor] = await Promise.all([server, visitor].map((client) => client.from(table).select("*").limit(1)));
  return { table, serverError: why(asServer.error), open: !asVisitor.error };
}));
const unreadable = reads.filter((read) => read.serverError);
ok("the server can use every table", !unreadable.length, unreadable.map((read) => `${read.table} (${read.serverError})`).join(", "));
ok("visitors without an account can use none", !reads.some((read) => read.open), reads.filter((read) => read.open).map((read) => read.table).join(", "));

const totals = await server.rpc("coding_practice_totals", { p_user_id: randomUUID(), p_time_zone: "UTC" });
ok("the progress function works", !totals.error, why(totals.error));
const aptitude = await server.rpc("aptitude_totals", { p_user_id: randomUUID() });
ok("the aptitude function works", Array.isArray(aptitude.data?.questions), why(aptitude.error));
const bucket = await server.storage.getBucket("resumes");
ok("the resumes bucket exists and is private", bucket.data?.public === false, why(bucket.error) || "it is public");

if (process.argv.includes("--write") && !failed) {
  const people = [];
  const files = [];
  try {
    for (const name of ["a", "b"]) {
      const email = `setup-check-${name}-${randomUUID()}@example.com`;
      const password = randomUUID();
      const { data, error } = await server.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: `Check ${name}` } });
      if (error) throw error;
      const client = connect(publicKey);
      people.push({ id: data.user.id, client });
      const login = await client.auth.signInWithPassword({ email, password });
      if (login.error) throw login.error;
    }
    const [a, b] = people;
    ok("people can sign in", true);
    const profile = await server.from("candidate_profiles").select("full_name").eq("user_id", a.id).maybeSingle();
    ok("signing up creates a profile", profile.data?.full_name === "Check a", why(profile.error));

    const limit = await server.rpc("take_rate_limit", { p_bucket: `setup-check:${a.id}`, p_limit: 1, p_window_seconds: 1 });
    const row = Array.isArray(limit.data) ? limit.data[0] : limit.data;
    ok("shared request limits work", row?.allowed === true, why(limit.error));

    const path = `${a.id}/check.pdf`;
    const upload = await a.client.storage.from("resumes").upload(path, Buffer.from("%PDF-1.4"), { contentType: "application/pdf" });
    if (!upload.error) files.push(path);
    ok("people can store their own resume", !upload.error, why(upload.error));
    const resume = (user_id) => ({ user_id, file_name: "check.pdf", file_path: path, file_size: 8 });
    const saved = await a.client.from("resumes").insert(resume(a.id)).select("id").single();
    ok("people can save their own resume record", !saved.error, why(saved.error));

    const theirs = await b.client.from("resumes").select("id");
    ok("other people cannot see the record", !theirs.error && theirs.data.length === 0, why(theirs.error));
    ok("other people cannot open the file", Boolean((await b.client.storage.from("resumes").download(path)).error));
    const intruder = `${a.id}/intruder.pdf`;
    const intrusion = await b.client.storage.from("resumes").upload(intruder, Buffer.from("%PDF-1.4"), { contentType: "application/pdf" });
    if (!intrusion.error) files.push(intruder);
    ok("other people cannot add files to the folder", Boolean(intrusion.error));
    ok("nobody can save a record for someone else", Boolean((await b.client.from("resumes").insert(resume(a.id))).error));
    ok("nobody can make themselves an admin", Boolean((await a.client.from("users").update({ role: "admin" }).eq("id", a.id)).error));
    for (const table of ["interview_engine_sessions", "interview_reports", "coding_submissions", "coding_practice_submissions", "aptitude_attempts"]) {
      const { error } = await a.client.from(table).insert({ user_id: a.id });
      ok(`nobody can invent rows in ${table}`, error?.code === "42501", why(error) || "the row was accepted");
    }
  } catch (error) {
    ok("the check could finish", false, why(error));
  } finally {
    if (files.length) await server.storage.from("resumes").remove(files);
    for (const { id } of people) {
      const { error } = await server.auth.admin.deleteUser(id);
      if (error) ok(`the temporary user ${id} was deleted`, false, why(error));
    }
    if (people.length) {
      const left = await server.from("resumes").select("id").in("user_id", people.map(({ id }) => id));
      ok("nothing is left behind", !left.error && left.data.length === 0, why(left.error));
    }
  }
}

console.log(failed ? "Some checks failed." : "All checks passed.");
process.exit(failed ? 1 : 0);
