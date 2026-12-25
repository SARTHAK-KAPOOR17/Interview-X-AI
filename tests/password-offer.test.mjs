import test from "node:test";
import assert from "node:assert/strict";
import { shouldOfferPassword } from "../src/lib/supabase/password-offer.ts";
import { safeNextPath } from "../src/lib/safe-next-path.ts";

test("a password is offered once, and only to accounts without one", () => {
  assert.equal(shouldOfferPassword({ app_metadata: { providers: ["google"] }, user_metadata: {} }), true);
  assert.equal(shouldOfferPassword({ app_metadata: { providers: ["google"] }, user_metadata: { password_offered: true } }), false);
  assert.equal(shouldOfferPassword({ app_metadata: { providers: ["email", "google"] }, user_metadata: {} }), false);
});

test("redirects never leave the site", () => {
  assert.equal(safeNextPath("/setup"), "/setup");
  for (const value of [null, "https://evil.example", "//evil.example", "/\\evil.example"]) assert.equal(safeNextPath(value), "/dashboard");
});
