import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";

const css = readFileSync("src/app/globals.css", "utf8");
const split = css.indexOf('[data-theme="dark"] {');
const themes = { light: css.slice(0, split), dark: css.slice(split) };
const find = (part, name) => part.match(new RegExp(`--color-${name}: (#[0-9a-f]{6})`))?.[1];
// The dark theme lists only what differs from the light one.
const token = (theme, name) => find(themes[theme], name) ?? find(themes.light, name) ?? assert.fail(`no colour ${name}`);
const light = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255).map((v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (theme, a, b) => { const [low, high] = [light(token(theme, a)), light(token(theme, b))].sort((x, y) => x - y); return (high + 0.05) / (low + 0.05); };

for (const theme of ["light", "dark"]) {
  test(`${theme}: text is readable on every surface, also in sunlight`, () => {
    for (const surface of ["page", "well", "panel", "raised", "glow"]) {
      for (const text of ["ink", "soft"]) assert.ok(contrast(theme, text, surface) >= 7, `${text} on ${surface}: ${contrast(theme, text, surface)}`);
      for (const text of ["faint", "flame", "beam", "good", "warn", "bad"]) assert.ok(contrast(theme, text, surface) >= 4.5, `${text} on ${surface}: ${contrast(theme, text, surface)}`);
      assert.ok(contrast(theme, "edge", surface) >= 3, `the edge of a field on ${surface}: ${contrast(theme, "edge", surface)}`);
    }
  });
  test(`${theme}: text is readable on every filled button`, () => {
    for (const fill of ["lamp", "lamp-bright", "note-sun", "note-mint", "note-sky", "note-rose"]) assert.ok(contrast(theme, "night", fill) >= 7, fill);
    for (const fill of ["good", "warn", "bad"]) assert.ok(contrast(theme, "on", fill) >= 4.5, `${fill}: ${contrast(theme, "on", fill)}`);
    assert.ok(contrast(theme, "page", "ink") >= 7);
  });
}

test("pages use the named colours, not Tailwind's own", () => {
  const raw = /(?<![\w-])(?:bg|text|border|ring|divide|from|via|to|fill|stroke|shadow|outline)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}/g;
  const found = readdirSync("src", { recursive: true, encoding: "utf8" }).filter((file) => file.endsWith(".tsx") || file.endsWith(".ts")).flatMap((file) => (readFileSync(`src/${file}`, "utf8").match(raw) || []).map((name) => `${file}: ${name}`));
  assert.deepEqual(found, []);
});

test("loading shows a skeleton or the voice bars, never a spinner", () => {
  const found = readdirSync("src", { recursive: true, encoding: "utf8" }).filter((file) => file.endsWith(".tsx") && readFileSync(`src/${file}`, "utf8").includes("animate-spin"));
  assert.deepEqual(found, []);
});
