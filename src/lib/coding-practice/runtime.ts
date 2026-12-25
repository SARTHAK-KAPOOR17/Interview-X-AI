export interface PracticeProfileRow { problem_slug: string; submission_status: string; created_at: string }
export interface PracticeProfile {
  totalSolved: number;
  totalSubmissions: number;
  acceptanceRate: number;
  currentStreak: number;
  longestStreak: number;
  totalActiveDays: number;
  todayAcceptedCount: number;
  dailyGoal: number;
  activity: Array<{ date: string; count: number }>;
  weeklyActivity: number;
  monthlyActivity: number;
  nextMilestone: number;
  attempted: number;
  recent: PracticeProfileRow[];
}

function localDateKey(date: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  const part = (type: string) => parts.find((value) => value.type === type)?.value || "00";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

function shiftDateKey(key: string, days: number): string {
  const date = new Date(`${key}T12:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** What the database function coding_practice_totals returns. */
export interface PracticeTotals { submissions: number; accepted: number; solved: string[]; attempted: string[]; days: Record<string, number>; recent: PracticeProfileRow[] }

/** Adds up submission rows here. Used when the database function is not available. */
export function totalsFromRows(rows: PracticeProfileRow[], timeZone = "UTC"): PracticeTotals {
  const accepted = rows.filter((row) => row.submission_status === "accepted");
  const byDate = new Map<string, number>();
  for (const row of accepted) {
    const submittedAt = new Date(row.created_at);
    if (!Number.isFinite(submittedAt.getTime())) continue;
    const day = localDateKey(submittedAt, timeZone);
    byDate.set(day, (byDate.get(day) || 0) + 1);
  }
  return {
    submissions: rows.length, accepted: accepted.length, days: Object.fromEntries(byDate), recent: rows.slice(0, 5),
    solved: [...new Set(accepted.map((row) => row.problem_slug))], attempted: [...new Set(rows.map((row) => row.problem_slug))],
  };
}

export const buildPracticeProfile = (rows: PracticeProfileRow[], now = new Date(), timeZone = "UTC"): PracticeProfile => profileFromTotals(totalsFromRows(rows, timeZone), now, timeZone);

export function profileFromTotals(totals: PracticeTotals, now = new Date(), timeZone = "UTC"): PracticeProfile {
  const byDate = new Map(Object.entries(totals.days));
  const today = localDateKey(now, timeZone);
  const yesterday = shiftDateKey(today, -1);
  let activeCursor = byDate.has(today) ? today : yesterday;
  let currentStreak = 0;
  while (byDate.has(activeCursor)) {
    currentStreak++;
    activeCursor = shiftDateKey(activeCursor, -1);
  }
  const activeDates = [...byDate.keys()].sort();
  let longestStreak = 0;
  let run = 0;
  let previous = "";
  for (const day of activeDates) {
    run = previous && shiftDateKey(previous, 1) === day ? run + 1 : 1;
    longestStreak = Math.max(longestStreak, run);
    previous = day;
  }
  const activity = Array.from({ length: 365 }, (_, offset) => {
    const date = shiftDateKey(today, offset - 364);
    return { date, count: byDate.get(date) || 0 };
  });
  const weekStart = shiftDateKey(today, -6);
  const monthStart = `${today.slice(0, 7)}-01`;
  const nextMilestone = [3, 7, 14, 30, 60, 100].find((milestone) => milestone > currentStreak) || currentStreak + 30;
  return {
    totalSolved: totals.solved.length,
    totalSubmissions: totals.submissions,
    acceptanceRate: totals.submissions ? Math.round(totals.accepted / totals.submissions * 100) : 0,
    currentStreak,
    longestStreak,
    totalActiveDays: byDate.size,
    todayAcceptedCount: byDate.get(today) || 0,
    dailyGoal: 1,
    activity,
    weeklyActivity: [...byDate].filter(([day]) => day >= weekStart && day <= today).reduce((sum, [, count]) => sum + count, 0),
    monthlyActivity: [...byDate].filter(([day]) => day >= monthStart && day <= today).reduce((sum, [, count]) => sum + count, 0),
    nextMilestone,
    attempted: totals.attempted.length,
    recent: totals.recent,
  };
}
