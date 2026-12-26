import "./support/app-modules.mjs";
import test from "node:test";
import assert from "node:assert/strict";

const { safeNextPath } = await import("../src/lib/safe-next-path.ts");
const { GET } = await import("../src/app/auth/callback/route.ts");

test("after sign-in, people only go to pages of this site", () => {
  assert.equal(safeNextPath("/reports/1?tab=code#top"), "/reports/1?tab=code#top");
  assert.equal(safeNextPath("/set-password?from=email"), "/set-password?from=email");
  for (const value of [null, "", "dashboard", "https://example.com", "//example.com", "/\\example.com", "/\t/example.com", "/\n/example.com", "/.//example.com", "/\\\t/example.com"]) {
    assert.equal(safeNextPath(value), "/dashboard", JSON.stringify(value));
  }
});

test("the callback redirects by path, so it works behind a proxy", async () => {
  const location = async (query) => (await GET(new Request(`http://0.0.0.0:3000/auth/callback?${query}`))).headers.get("location");
  assert.equal(await location("error=access_denied"), "/login?error=oauth_cancelled");
  assert.equal(await location("error=access_denied&flow=signup"), "/login?error=signup_link_error");
  assert.equal(await location("error=access_denied&next=%2Fset-password%3Ffrom%3Demail"), "/login?error=password_link_error");
});
