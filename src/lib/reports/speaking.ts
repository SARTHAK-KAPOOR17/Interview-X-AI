/** How a person spoke, counted from the saved text of an interview. It never changes a score. */
import { NOT_ENGLISH_NOTE } from "../gemini/english-transcript.ts";

export interface SpeakingStats {
  words: number;
  /** Of all words in the interview, the percentage that was the person's own. */
  share: number;
  answers: number;
  /** The middle answer when all are sorted by length, so that one long answer does not hide the short ones. */
  typicalWords: number;
  longestWords: number;
  /** Answers too short to show anything, and answers so long that an interviewer would cut in. */
  short: number;
  long: number;
  fillers: Array<{ word: string; count: number }>;
  fillersPer100: number;
}
type Turn = { role?: string; text?: string };

const SHORT_WORDS = 12, LONG_WORDS = 230, WORDS_PER_MINUTE = 140;
/** With less than this, one word more or less would change every number. */
const ENOUGH_WORDS = 40;

/** Words such as "like" and "right" are normal English too, so they only count where they stand alone in a sentence. */
const FILLERS: Array<[string, RegExp]> = [
  ["um", /\b(?:um+|uhm+|erm+)\b/gi],
  ["uh", /\b(?:uh+|er+|ah+)\b/gi],
  ["hmm", /\bh?mm+\b/gi],
  ["basically", /\bbasically\b/gi],
  ["actually", /\bactually\b/gi],
  ["literally", /\bliterally\b/gi],
  ["you know", /(?:,\s*you know\b|\byou know(?=\s*[,.?!]|\s*$))/gi],
  ["I mean", /\bi mean\b/gi],
  ["like", /(?:,\s*like\b|\blike(?=\s*,))/gi],
  ["kind of", /(?<!\b(?:a|the|this|that|these|those|what|which|any|some|every|each|one|same|other|another|different|right|certain|new)\s)\bkinda?\b(?:(?<=kind)\sof\b)?/gi],
  ["sort of", /(?<!\b(?:a|the|this|that|these|those|what|which|any|some|every|each|one|same|other|another|different|right|certain|new)\s)\bsort of\b/gi],
  ["right?", /,\s*right\?/gi],
];

export const countWords = (text: string) => text.match(/[\p{L}\p{N}]+(?:['’.\-/][\p{L}\p{N}]+)*/gu)?.length ?? 0;
export const spokenSeconds = (words: number) => Math.round(words / WORDS_PER_MINUTE * 60);
/** Notes that the app writes in the person's name are not speech. */
export const isSpeech = (turn: Turn) => Boolean(turn.text) && turn.text !== NOT_ENGLISH_NOTE && !turn.text!.startsWith("Architecture diagram snapshot");

export function speakingStats(turns: Turn[]): SpeakingStats | null {
  const spoken = turns.filter(isSpeech);
  const own = spoken.filter((turn) => turn.role === "candidate").map((turn) => turn.text!);
  const lengths = own.map(countWords).filter((count) => count > 0).sort((a, b) => a - b);
  const words = lengths.reduce((sum, count) => sum + count, 0);
  if (words < ENOUGH_WORDS || lengths.length < 2) return null;
  const others = spoken.filter((turn) => turn.role === "ai").reduce((sum, turn) => sum + countWords(turn.text!), 0);
  const middle = lengths.length / 2;
  const fillers = FILLERS.map(([word, pattern]) => ({ word, count: own.reduce((sum, text) => sum + (text.match(pattern)?.length ?? 0), 0) })).filter(({ count }) => count > 0).sort((a, b) => b.count - a.count);
  return {
    words,
    share: Math.round(words / (words + others) * 100),
    answers: lengths.length,
    typicalWords: Math.round(lengths.length % 2 ? lengths[Math.floor(middle)] : (lengths[middle - 1] + lengths[middle]) / 2),
    longestWords: lengths.at(-1)!,
    short: lengths.filter((count) => count < SHORT_WORDS).length,
    long: lengths.filter((count) => count > LONG_WORDS).length,
    fillers,
    fillersPer100: Math.round(fillers.reduce((sum, { count }) => sum + count, 0) / words * 1000) / 10,
  };
}

/** The one thing that would help most. More advice at once is advice that nobody follows. */
export function speakingAdvice(stats: SpeakingStats): { title: string; text: string } {
  const top = stats.fillers[0];
  if (stats.short / stats.answers >= 0.4) return { title: "Say more in each answer", text: `${stats.short} of your ${stats.answers} answers had fewer than ${SHORT_WORDS} words. Give the answer, one reason and one example from your own work.` };
  if (stats.long / stats.answers >= 0.25) return { title: "Stop earlier", text: `${stats.long} of your ${stats.answers} answers would take more than ${Math.round(LONG_WORDS / WORDS_PER_MINUTE * 60 / 10) * 10} seconds to say. Give the answer first, then ask whether they want the details.` };
  if (stats.fillersPer100 >= 3 && top) return { title: `Swap “${top.word}” for a pause`, text: `You said it ${top.count} ${top.count === 1 ? "time" : "times"}. A silent second sounds sure of itself, and nobody minds it.` };
  if (stats.share < 45) return { title: "Take more of the time", text: `Only ${stats.share}% of the words were yours. When a question ends, add what you decided and why before you hand back.` };
  return { title: "Keep speaking like this", text: "Your answers had a good length and few filler words. Work on what you say, not on how you say it." };
}
