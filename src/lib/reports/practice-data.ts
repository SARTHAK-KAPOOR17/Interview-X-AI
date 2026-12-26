/** What a person showed and still has to practise, worked out only from their own completed interviews. */
import type { InterviewReportRecord } from "./report-data.ts";

type Answer = InterviewReportRecord["answers"][number];

/** An answer graded 4 or 5 counts as shown, 3 as partly shown, 1 or 2 as not shown. */
export type SkillStatus = "shown" | "partly" | "not_shown" | "not_asked";

export interface SkillResult {
  skill: string;
  status: SkillStatus;
  /** The best answer comes first. */
  answers: Answer[];
}

export interface RoadmapItem {
  topic: string;
  /** Average grade from 1 to 5 in the latest interview that covered the topic. */
  score: number;
  previousScore: number | null;
  gaps: string[];
  reportId: string;
  interviewTitle: string;
  date: string;
}

export interface Roadmap {
  toPractise: RoadmapItem[];
  improved: RoadmapItem[];
  findings: Array<{ concept: string; gap: string; practice: string; reportId: string }>;
  advice: string[];
}

const statusOf = (score: number): SkillStatus => score >= 4 ? "shown" : score >= 3 ? "partly" : "not_shown";
const topicKey = (text: string) => text.trim().toLowerCase().replace(/\s+/g, " ");
const average = (values: number[]) => Math.round(values.reduce((sum, value) => sum + value, 0) / values.length * 10) / 10;

/** Whole words only, so that Java does not match JavaScript and SQL does not match MySQL. */
function mentions(topic: string, skill: string) {
  const pattern = skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\\\.js$/i, "\\.?js");
  return new RegExp(`(?<![\\w])${pattern}(?![\\w+#])`, "i").test(topic);
}

function toResult(skill: string, answers: Answer[]): SkillResult {
  const sorted = [...answers].sort((a, b) => b.score - a.score);
  return { skill, answers: sorted, status: sorted.length ? statusOf(sorted[0].score) : "not_asked" };
}

/** Sets the skills written in a resume next to the answers given about them. */
export function buildResumeMap(report: Pick<InterviewReportRecord, "resumeSkills" | "answers">) {
  const used = new Set<Answer>();
  const skills = report.resumeSkills.map((skill) => {
    const own = report.answers.filter((answer) => mentions(answer.skill, skill));
    own.forEach((answer) => used.add(answer));
    return toResult(skill, own);
  });
  const others = new Map<string, Answer[]>();
  for (const answer of report.answers) {
    if (used.has(answer) || !answer.skill.trim()) continue;
    const key = topicKey(answer.skill);
    others.set(key, [...(others.get(key) || []), answer]);
  }
  return { skills, otherTopics: [...others.values()].map((answers) => toResult(answers[0].skill, answers)) };
}

/** `reports` may be in any order. The latest interview that covered a topic decides where it belongs. */
export function buildRoadmap(reports: InterviewReportRecord[]): Roadmap {
  const newestFirst = [...reports].sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
  const topics = new Map<string, RoadmapItem>();
  for (const report of newestFirst) {
    const groups = new Map<string, Answer[]>();
    for (const answer of report.answers) {
      if (!answer.skill.trim()) continue;
      const key = topicKey(answer.skill);
      groups.set(key, [...(groups.get(key) || []), answer]);
    }
    for (const [key, answers] of groups) {
      const score = average(answers.map((answer) => answer.score));
      const known = topics.get(key);
      if (known) { known.previousScore ??= score; continue; }
      topics.set(key, {
        topic: answers[0].skill.trim(), score, previousScore: null,
        gaps: [...new Set(answers.map((answer) => answer.gap.trim()).filter(Boolean))],
        reportId: report.id, interviewTitle: report.title, date: report.date,
      });
    }
  }
  const items = [...topics.values()];
  const seen = new Set<string>();
  const findings = newestFirst.flatMap((report) => report.findings.map((finding) => ({ concept: finding.conceptToReview.trim(), gap: finding.gap.trim(), practice: finding.recommendedPractice.trim(), reportId: report.id })))
    .filter((finding) => {
      const key = topicKey(finding.concept);
      if (!key || !(finding.gap || finding.practice) || seen.has(key)) return false;
      seen.add(key);
      return true;
    }).slice(0, 6);
  return {
    toPractise: items.filter((item) => item.score < 4).sort((a, b) => a.score - b.score || Date.parse(b.date) - Date.parse(a.date)),
    improved: items.filter((item) => item.score >= 4 && item.previousScore !== null && item.previousScore < 4),
    findings,
    advice: newestFirst.find((report) => report.overallScore !== null)?.recommendations || [],
  };
}

/** Seconds of a saved "MM:SS" or "H:MM:SS" time, or null when there is none. */
export function secondsOf(timestamp: string): number | null {
  if (!/^\d+(:\d{1,2}){1,2}$/.test(timestamp)) return null;
  return timestamp.split(":").reduce((total, part) => total * 60 + Number(part), 0);
}

/** The line of the transcript that was said last at a given moment. */
export function turnAt(turns: InterviewReportRecord["turns"], atSeconds: number): string | null {
  let found: string | null = null;
  for (const turn of turns) {
    const seconds = secondsOf(turn.timestamp);
    if (turn.role === "candidate" && seconds !== null && (found === null || seconds <= atSeconds)) found = turn.id;
  }
  return found;
}
