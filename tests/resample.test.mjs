import test from "node:test";
import assert from "node:assert/strict";
import { StreamResampler } from "../src/lib/audio/resample.ts";

const tone = (hz, rate, count) => Int16Array.from({ length: count }, (_, i) => Math.round(10000 * Math.sin((2 * Math.PI * hz * i) / rate)));
const rms = (values) => Math.sqrt(values.reduce((sum, v) => sum + v * v, 0) / values.length);

test("24 kHz speech becomes 16 kHz without chunk-boundary artefacts", () => {
  const input = tone(440, 24000, 24000);
  const whole = new StreamResampler(24000, 16000).process(input);
  const streaming = new StreamResampler(24000, 16000);
  const chunks = [];
  for (let i = 0; i < input.length; i += 961) chunks.push(...streaming.process(input.slice(i, i + 961)));
  assert.ok(Math.abs(whole.length - 16000) < 20);
  assert.deepEqual(chunks, [...whole]);
  assert.ok(Math.abs(rms([...whole].slice(100, -100)) - 7071) < 100);
});

test("frequencies above the new limit are removed instead of aliasing", () => {
  assert.ok(rms([...new StreamResampler(24000, 16000).process(tone(11000, 24000, 24000))].slice(100, -100)) < 300);
});
