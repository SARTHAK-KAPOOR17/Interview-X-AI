import type { Passage } from "./types.ts";

const COMMON = new Set("in of is it to on at by we me my an as so or if do be up us no he am the and for with that this from have has was were are you your our they their its not but can will into about when what which how why who did does then than there here also used use using made make built build app application project work worked".split(" "));
export const words = (text: string) => (text.toLowerCase().match(/[a-z][a-z0-9+#.]{1,}/g) || []).map((word) => word.replace(/\.+$/, "").replace(/(?<=\w{3})(?:ing|es|s)$/, "")).filter((word) => word.length > 1 && !COMMON.has(word));

/** Cuts a text into passages of about `size` letters, at the end of a paragraph or sentence. */
export function cut(source: string, text: string, size = 700): Passage[] {
  const parts = text.replace(/\r/g, "").replace(/[^\S\n]+/g, " ").split(/\n{2,}|(?<=[.!?])\s+(?=[A-Z])|\n(?=#|[-*•] )/).map((part) => part.trim()).filter(Boolean);
  const passages: Passage[] = []; let current = "";
  const close = () => { if (current.trim().length > 20) passages.push({ source, text: current.trim() }); current = ""; };
  for (const part of parts) {
    if (current && current.length + part.length > size) close();
    for (let rest = part; rest; rest = rest.slice(size)) { if (rest.length > size) { current = rest.slice(0, size); close(); } else { current += (current ? "\n" : "") + rest; break; } }
  }
  close();
  return passages;
}

export const packVector = (values: readonly number[]) => {
  const length = Math.hypot(...values) || 1, largest = Math.max(...values.map(Math.abs)) / length || 1;
  return Buffer.from(Int8Array.from(values, (value) => Math.round(value / length / largest * 127)).buffer).toString("base64");
};
const unpack = (packed: string) => { const bytes = Buffer.from(packed, "base64"); return new Int8Array(bytes.buffer, bytes.byteOffset, bytes.length); };
function closeness(a: Int8Array, b: Int8Array) {
  let dot = 0, x = 0, y = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) { dot += a[i] * b[i]; x += a[i] * a[i]; y += b[i] * b[i]; }
  return x && y ? dot / Math.sqrt(x * y) : 0;
}

/**
 * The passages that fit a question best. Shared words (BM25) and, when there are vectors, closeness in meaning
 * each make a ranking. The two rankings are then merged, so neither has to be tuned against the other.
 */
export function search<T extends Passage>(passages: readonly T[], query: string, vector: string | null = null, most = 3): T[] {
  const asked = [...new Set(words(query))], texts = passages.map((passage) => words(`${passage.source} ${passage.text}`));
  const average = texts.reduce((sum, text) => sum + text.length, 0) / (texts.length || 1);
  const rare = new Map(asked.map((word) => { const count = texts.filter((text) => text.includes(word)).length; return [word, Math.log(1 + (texts.length - count + 0.5) / (count + 0.5))]; }));
  const byWords = texts.map((text, index) => ({ index, value: asked.reduce((sum, word) => { const times = text.filter((item) => item === word).length; return sum + (rare.get(word) || 0) * times * 2.2 / (times + 1.2 * (0.25 + 0.75 * text.length / average)); }, 0) })).filter((item) => item.value > 0);
  const target = vector ? unpack(vector) : null;
  const byMeaning = target ? passages.flatMap((passage, index) => { const value = passage.vector ? closeness(target, unpack(passage.vector)) : 0; return value > 0.55 ? [{ index, value }] : []; }) : [];
  const total = new Map<number, number>();
  for (const ranking of [byWords, byMeaning]) ranking.sort((a, b) => b.value - a.value).slice(0, 12).forEach(({ index }, place) => total.set(index, (total.get(index) || 0) + 1 / (60 + place)));
  return [...total].sort((a, b) => b[1] - a[1]).slice(0, most).map(([index]) => passages[index]);
}
