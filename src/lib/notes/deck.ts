export type PadNote =
  | { kind: "tip" | "joke" | "cheer"; text: string }
  | { kind: "quiz"; text: string; options: string[]; right: number; why: string }
  | { kind: "breathe"; text: string };

const TIPS = [
  "Say your plan before the code. One sentence is enough.",
  "Silence is allowed. Say “Let me think for a moment”, and then really think.",
  "Numbers stick. “Faster” is forgotten. “From 900 to 300 ms” is not.",
  "Situation, task, action, result. The result is the part most people forget.",
  "You don't know? Say so, then say how you would find out.",
  "Ask one question back before you solve anything. It shows you check the goal.",
  "Test your code aloud with nothing, one item, then two.",
  "Say “I” for your part and “we” for the team's.",
  "Keep one honest story about a mistake ready. Somebody will ask.",
  "Read your own repository the evening before. The interviewer did.",
];
const JOKES = [
  "There are 10 kinds of people: those who know binary and those who don't.",
  "A query walks into a bar, sees two tables and asks: may I join you?",
  "I would tell you a UDP joke, but you might not get it.",
  "“It works on my machine.” “Then we ship your machine.” And so Docker was born.",
  "Why do programmers mix up Halloween and Christmas? Because Oct 31 is Dec 25.",
  "To understand recursion, read this note again.",
  "The two hard things: naming, cache invalidation and off-by-one errors.",
];
const QUIZZES: Array<Extract<PadNote, { kind: "quiz" }>> = [
  { kind: "quiz", text: "A database index makes reads faster. What gets slower?", options: ["Writes", "Backups only", "Nothing"], right: 0, why: "Every insert has to update the index too." },
  { kind: "quiz", text: "The server answers 429. What does it say?", options: ["Not found", "Too many requests", "I crashed"], right: 1, why: "Wait, then try again. Retry-After says how long." },
  { kind: "quiz", text: "The undo button is a…", options: ["Queue", "Tree", "Stack"], right: 2, why: "The last thing in is the first thing out." },
  { kind: "quiz", text: "In JavaScript, is 0.1 + 0.2 equal to 0.3?", options: ["Yes", "No"], right: 1, why: "It is 0.30000000000000004. Count money in cents." },
  { kind: "quiz", text: "Two threads wait for each other forever. That is a…", options: ["Deadlock", "Race condition", "Memory leak"], right: 0, why: "Always taking locks in the same order prevents it." },
  { kind: "quiz", text: "Which one delivers in order?", options: ["UDP", "TCP"], right: 1, why: "TCP numbers its bytes and sends lost ones again." },
  { kind: "quiz", text: "Average time to find a key in a hash map?", options: ["O(n)", "O(log n)", "O(1)"], right: 2, why: "The hash says where to look." },
  { kind: "quiz", text: "Undo a commit that others already have?", options: ["git revert", "git reset --hard"], right: 0, why: "Revert adds a new commit and leaves history alone." },
  { kind: "quiz", text: "The I in ACID?", options: ["Integrity", "Isolation", "Index"], right: 1, why: "Transactions running together don't see each other's half-done work." },
  { kind: "quiz", text: "The cache is full. LRU throws out…", options: ["The oldest entry", "The largest entry", "The one unused for longest"], right: 2, why: "Least recently used, not least recently added." },
];

/** All notes in a mixed order that starts somewhere else each day. */
export function deck(day: number, cheer?: string): PadNote[] {
  const pick = <T,>(items: readonly T[], at: number) => items[(day + at) % items.length];
  const notes: PadNote[] = cheer ? [{ kind: "cheer", text: cheer }] : [];
  for (let at = 0; at < TIPS.length; at++) {
    notes.push({ kind: "tip", text: pick(TIPS, at) }, pick(QUIZZES, at));
    if (at < JOKES.length) notes.push({ kind: "joke", text: pick(JOKES, at) });
    if (at === 1) notes.push({ kind: "breathe", text: "Breathe with the circle. Four seconds in, hold for four, four out." });
  }
  return notes;
}
