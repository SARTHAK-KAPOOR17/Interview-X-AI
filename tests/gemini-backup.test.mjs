import "./support/app-modules.mjs";
import test from "node:test";
import assert from "node:assert/strict";

const { GeminiService } = await import("../src/lib/gemini/gemini-service.ts");

/** Stands in for Google: each model answers, fails or never answers. */
function google(models) {
  const asked = [];
  GeminiService.getClient = () => ({
    models: {
      generateContent({ model }) {
        asked.push(model);
        const status = models[model] ?? 200;
        if (status === "hangs") return new Promise(() => {});
        return status === 200 ? Promise.resolve({ text: JSON.stringify({ from: model }) }) : Promise.reject(Object.assign(new Error("failed"), { status }));
      },
    },
  });
  return asked;
}
const [firstBackup, secondBackup] = GeminiService.FALLBACK_MODELS;

test("a backup answers soon when the main model hangs", async () => {
  const asked = google({ [GeminiService.PRIMARY_MODEL]: "hangs" });
  const started = Date.now();
  const result = await GeminiService.generateStructured("question", { timeoutMs: 3000, hedgeAfterMs: 50 });
  assert.equal(result.value.from, firstBackup);
  assert.ok(Date.now() - started < 1500);
  assert.deepEqual(asked, [GeminiService.PRIMARY_MODEL, firstBackup]);
});

test("the next backup is used when the first one is overloaded", async () => {
  google({ [GeminiService.PRIMARY_MODEL]: 503, [firstBackup]: 503 });
  assert.equal((await GeminiService.generateStructured("question", { hedgeAfterMs: 5000 })).value.from, secondBackup);
});

test("a wrong key is reported at once, without asking the backups", async () => {
  const asked = google({ [GeminiService.PRIMARY_MODEL]: 403 });
  await assert.rejects(GeminiService.generateStructured("question", { hedgeAfterMs: 5000 }), { status: 403 });
  assert.equal(asked.length, 1);
});

test("backup models have fixed names", () => {
  assert.deepEqual(GeminiService.FALLBACK_MODELS.filter((model) => model.endsWith("-latest")), []);
});
