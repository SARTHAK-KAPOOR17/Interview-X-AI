import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const authContext = readFileSync(new URL("../src/context/AuthContext.tsx", import.meta.url), "utf8");
const oauthCallback = readFileSync(new URL("../src/app/auth/callback/route.ts", import.meta.url), "utf8");

test("authenticated profile is built from Supabase Auth without a public users table lookup", () => {
  assert.match(authContext, /id:\s*sUser\.id/);
  assert.match(authContext, /metadata\.full_name\s*\|\|\s*metadata\.name/);
  assert.doesNotMatch(authContext, /\.from\(["']users["']\)/);
  assert.doesNotMatch(authContext, /\.from\(["']candidate_profiles["']\)/);
});

test("OAuth callback requires a server-side code exchange and does not upsert optional profile mirrors", () => {
  assert.match(oauthCallback, /exchangeCodeForSession\(code\)/);
  assert.match(oauthCallback, /data\.session\s*&&\s*data\.user/);
  assert.doesNotMatch(oauthCallback, /\.from\(["']users["']\)/);
  assert.doesNotMatch(oauthCallback, /\.from\(["']candidate_profiles["']\)/);
});
