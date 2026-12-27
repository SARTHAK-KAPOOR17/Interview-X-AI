import bankIndex from "./bank/index.json" with { type: "json" };
import { BANK_LOADERS, type BankFile } from "./bank/loaders.ts";
import { LEVEL_MIX, MAX_ASSESSMENT_QUESTIONS, questionSeconds, type AssessmentLevel } from "./assessment-math.ts";
import { APTITUDE_SECTIONS } from "./sections.ts";
import { APTITUDE_TOPICS, topicById } from "./topics.ts";
import type { AptitudeData, AptitudeDifficulty, AptitudeQuestionFull, AptitudeSection, PublicAptitudeQuestion } from "./types.ts";

const INDEX = bankIndex as { topics: Record<string, { levels: string; notes: string[] }>; legacy: Record<string, string> };
const LEVEL = { e: "easy", m: "medium", h: "hard" } as const;
const legacyIdByPosition = new Map(Object.entries(INDEX.legacy).map(([id, position]) => [position, id]));

/** Finds a question's topic, number and difficulty from its id alone, without loading the topic. */
export function locateQuestion(id: string) {
  const position = Object.hasOwn(INDEX.legacy, id) ? INDEX.legacy[id] : id;
  const match = /^([a-z0-9-]+)\.(\d{1,4})$/.exec(position);
  const topic = match && topicById(match[1]);
  const level = topic && INDEX.topics[topic.id].levels[Number(match[2]) - 1];
  if (!topic || !level) return null;
  return { topic, number: Number(match[2]), difficulty: LEVEL[level as keyof typeof LEVEL] };
}

export const topicNotes = (topicId: string) => INDEX.topics[topicId]?.notes || [];

export function topicQuestionIds(topicId: string, difficulties?: readonly AptitudeDifficulty[]) {
  return [...(INDEX.topics[topicId]?.levels || "")].flatMap((level, index) => {
    if (difficulties?.length && !difficulties.includes(LEVEL[level as keyof typeof LEVEL])) return [];
    const position = `${topicId}.${index + 1}`;
    return [legacyIdByPosition.get(position) || position];
  });
}

export function topicCounts() {
  return Object.fromEntries(APTITUDE_TOPICS.map((topic) => {
    const { levels } = INDEX.topics[topic.id];
    const count = (level: string) => levels.split(level).length - 1;
    return [topic.id, { total: levels.length, easy: count("e"), medium: count("m"), hard: count("h") }];
  }));
}

const loaded = new Map<string, Promise<BankFile>>();
function loadTopic(topicId: string) {
  let file = loaded.get(topicId);
  if (!file) {
    file = BANK_LOADERS[topicId]().then((module) => module.default as BankFile);
    file.catch(() => loaded.delete(topicId));
    loaded.set(topicId, file);
  }
  return file;
}

/** Loads questions in the given order. Unknown ids are skipped. */
export async function loadQuestions(ids: readonly string[]): Promise<AptitudeQuestionFull[]> {
  const found = ids.flatMap((id) => { const place = locateQuestion(id); return place ? [{ id, ...place }] : []; });
  const files = new Map(await Promise.all([...new Set(found.map((item) => item.topic.id))].map(async (topicId) => [topicId, await loadTopic(topicId)] as const)));
  return found.map(({ id, topic, number, difficulty }) => {
    const file = files.get(topic.id)!;
    const row = file.questions[number - 1];
    return {
      id, topicId: topic.id, difficulty, prompt: row.p, options: row.o, seconds: questionSeconds(topic.seconds, difficulty),
      ...(row.data ? { data: row.data as AptitudeData } : {}), ...(row.passage ? { passage: row.passage } : {}),
      correctOption: row.a, explanation: file.notes[row.n], solution: row.s,
    };
  });
}

export const loadQuestion = async (id: string) => (await loadQuestions([id]))[0] || null;

export function publicQuestion(question: AptitudeQuestionFull): PublicAptitudeQuestion {
  return {
    id: question.id, topicId: question.topicId, difficulty: question.difficulty, prompt: question.prompt, options: question.options, seconds: question.seconds,
    ...(question.data ? { data: question.data } : {}), ...(question.passage ? { passage: question.passage } : {}),
  };
}

function seededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled<T>(items: readonly T[], random: () => number) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Fills the chosen time with questions. Topics take turns, so every topic gets a fair share,
 * and questions of one topic are shown together, in catalog order. `avoid` holds questions seen
 * recently; they are used only when a topic runs out of new ones.
 */
export function pickAssessment(options: { topicIds: readonly string[]; minutes: number; level: AssessmentLevel; pace: number; seed: number; avoid?: ReadonlySet<string> }) {
  const random = seededRandom(options.seed);
  const topics = shuffled(APTITUDE_TOPICS.filter((topic) => options.topicIds.includes(topic.id)), random);
  const pools = new Map(topics.map((topic) => [topic.id, Object.fromEntries((["easy", "medium", "hard"] as const).map((difficulty) => {
    const ids = shuffled(topicQuestionIds(topic.id, [difficulty]), random);
    // Taken from the end, so the questions to avoid go first.
    return [difficulty, [...ids.filter((id) => options.avoid?.has(id)), ...ids.filter((id) => !options.avoid?.has(id))]];
  })) as Record<AptitudeDifficulty, string[]>]));
  const mix = LEVEL_MIX[options.level];
  const budget = options.minutes * 60;
  const picked: Array<{ id: string; order: number }> = [];
  let used = 0;
  for (let turn = 0, misses = 0; topics.length && picked.length < MAX_ASSESSMENT_QUESTIONS && misses < topics.length * mix.length; turn++) {
    const topic = topics[turn % topics.length];
    const wanted = mix[(turn + Math.floor(turn / topics.length)) % mix.length];
    const pool = pools.get(topic.id)!;
    const difficulty = [wanted, "medium" as const, "easy" as const, "hard" as const].find((level) => pool[level].length);
    if (!difficulty) { misses++; continue; }
    const seconds = questionSeconds(topic.seconds, difficulty) * options.pace;
    if (used + seconds > budget && picked.length) {
      // Leave no more than a small gap at the end of the paper.
      if (used + seconds > budget * 1.03) { misses++; continue; }
    }
    misses = 0;
    used += seconds;
    picked.push({ id: pool[difficulty].pop()!, order: APTITUDE_TOPICS.indexOf(topic) });
  }
  return picked.map((item, index) => ({ ...item, index })).sort((a, b) => a.order - b.order || a.index - b.index).map((item) => item.id);
}

export async function evaluateAptitudeAnswers(questionIds: readonly string[], answers: Record<string, number>) {
  const outcomes = (await loadQuestions(questionIds)).map((question) => {
    const selectedOption = Number.isInteger(answers[question.id]) ? answers[question.id] : null;
    return { questionId: question.id, topicId: question.topicId, selectedOption, correctOption: question.correctOption, correct: selectedOption === question.correctOption, explanation: question.explanation, solution: question.solution };
  });
  const tally = (items: typeof outcomes) => {
    const correct = items.filter((item) => item.correct).length;
    return { correct, total: items.length, skipped: items.filter((item) => item.selectedOption === null).length, accuracy: items.length ? Math.round(correct / items.length * 100) : 0 };
  };
  const all = tally(outcomes);
  return {
    total: all.total,
    correctCount: all.correct,
    unansweredCount: all.skipped,
    incorrectCount: all.total - all.correct - all.skipped,
    score: all.accuracy,
    sectionScores: APTITUDE_SECTIONS.flatMap((section) => {
      const items = outcomes.filter((item) => topicById(item.topicId)?.section === section.id);
      return items.length ? [{ section: section.id, title: section.title, ...tally(items) }] : [];
    }),
    topicScores: APTITUDE_TOPICS.flatMap((topic) => {
      const items = outcomes.filter((item) => item.topicId === topic.id);
      return items.length ? [{ topicId: topic.id, name: topic.name, ...tally(items) }] : [];
    }),
    outcomes,
  };
}

export type AptitudeAttemptRow = { question_id: string; is_correct: boolean; time_spent_ms: number; created_at: string };

/** What the database adds up. Questions are newest first: id, attempts, right ones, milliseconds, newest one right. */
export type AptitudeTotals = { days: string[]; questions: Array<[id: string, attempts: number, right: number, timeMs: number, latest: boolean]> };

/** The same totals from single answers, for a database without that function. `rows` must be newest first. */
export function aptitudeTotals(rows: readonly AptitudeAttemptRow[]): AptitudeTotals {
  const days = new Set<string>(), questions = new Map<string, AptitudeTotals["questions"][number]>();
  for (const row of rows) {
    days.add(new Date(row.created_at).toISOString().slice(0, 10));
    let question = questions.get(row.question_id);
    if (!question) questions.set(row.question_id, question = [row.question_id, 0, 0, 0, row.is_correct]);
    question[1]++; if (row.is_correct) question[2]++; question[3] += Number(row.time_spent_ms) || 0;
  }
  return { days: [...days], questions: [...questions.values()] };
}

/** Progress for every topic. */
export function buildAptitudeProfile(totals: AptitudeTotals, now = Date.now()) {
  const latest: Record<string, boolean> = {};
  const topics: Record<string, { attempts: number; right: number; tried: number; solved: number; timeMs: number }> = {};
  const days = new Set(totals.days);
  let correct = 0, attempts = 0;
  for (const [id, tries, right, timeMs, isRight] of totals.questions) {
    attempts += tries; correct += right;
    const place = locateQuestion(id);
    if (!place) continue;
    const topic = topics[place.topic.id] ||= { attempts: 0, right: 0, tried: 0, solved: 0, timeMs: 0 };
    topic.attempts += tries;
    topic.timeMs += Number(timeMs) || 0;
    topic.right += right;
    topic.tried++;
    if (isRight) topic.solved++;
    latest[id] = isRight;
  }
  const day = (offset: number) => new Date(now - offset * 86_400_000).toISOString().slice(0, 10);
  let streakDays = 0;
  for (let offset = days.has(day(0)) ? 0 : 1; days.has(day(offset)); offset++) streakDays++;
  const accuracy = (topicId: string) => Math.round(topics[topicId].right / topics[topicId].attempts * 100);
  return {
    attempts,
    correct,
    accuracy: attempts ? Math.round(correct / attempts * 100) : 0,
    streakDays,
    topics,
    latest,
    weakTopics: Object.keys(topics).filter((id) => topics[id].attempts >= 5 && accuracy(id) < 60).sort((a, b) => accuracy(a) - accuracy(b)).slice(0, 4),
    lastTopicId: totals.questions.length ? locateQuestion(totals.questions[0][0])?.topic.id || null : null,
  };
}

/** The attempts table accepts three section names; the exact section always comes from the question id. */
export const storedSection = (section: AptitudeSection) => section === "verbal-reasoning" ? "verbal" : section;
