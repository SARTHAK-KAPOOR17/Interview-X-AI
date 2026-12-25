import test from "node:test";
import assert from "node:assert/strict";
import { englishOnly, NOT_ENGLISH_NOTE } from "../src/lib/gemini/english-transcript.ts";

test("speech in another language is replaced by a note and English is untouched", () => {
  assert.equal(englishOnly("तो इंटरव्यू में लाइव हो गया।"), NOT_ENGLISH_NOTE);
  assert.equal(englishOnly("¿Qué podéis?"), NOT_ENGLISH_NOTE);
  for (const text of ["I used React & Node.js, 200 ms.", "My résumé covers the O(n²) part", "42"]) assert.equal(englishOnly(text), text);
});
