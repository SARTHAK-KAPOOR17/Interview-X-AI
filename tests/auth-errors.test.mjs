import test from "node:test";
import assert from "node:assert/strict";
import { authErrorMessage } from "../src/lib/supabase/auth-errors.ts";

test("a failed login explains that Google accounts have no password", () => {
  assert.match(authErrorMessage({ code: "invalid_credentials", message: "Invalid login credentials" }, "x"), /signed up with Google/);
});

test("network and unknown errors stay understandable", () => {
  assert.match(authErrorMessage(new TypeError("Failed to fetch"), "x"), /Unable to reach/);
  assert.equal(authErrorMessage({ message: "Something specific" }, "x"), "Something specific");
  assert.equal(authErrorMessage(null, "Fallback"), "Fallback");
});
