type ScheduledQuestion = { id: string; questionText: string };
type ScheduledRound = { name: string; duration: number; questions: ReadonlyArray<ScheduledQuestion> };

export function scheduledRoundIndex(rounds: ReadonlyArray<Pick<ScheduledRound, "duration">>, elapsedSeconds: number): number {
  let boundary = 0;
  for (let index = 0; index < rounds.length; index++) {
    boundary += rounds[index].duration * 60;
    if (elapsedSeconds < boundary) return index;
  }
  return Math.max(0, rounds.length - 1);
}

export function normalizeQuestionKey(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function nextUnaskedQuestionInSection(
  round: Pick<ScheduledRound, "name" | "questions">,
  roundIndex: number,
  currentQuestionIndex: number,
  askedIds: ReadonlyArray<string>,
  askedTexts: ReadonlyArray<string>,
): { roundIndex: number; questionIndex: number; question: ScheduledQuestion | null; roundName: string } {
  const used = new Set(askedTexts.map(normalizeQuestionKey));
  for (let index = Math.max(-1, currentQuestionIndex) + 1; index < round.questions.length; index++) {
    const question = round.questions[index];
    if (!askedIds.includes(question.id) && !used.has(normalizeQuestionKey(question.questionText))) {
      return { roundIndex, questionIndex: index, question, roundName: round.name };
    }
  }
  return { roundIndex, questionIndex: round.questions.length, question: null, roundName: round.name };
}

export function remainingInterviewSeconds(status: string, startedAt: number, durationMinutes: number, serverNow: number): number {
  if (status === "waiting" || startedAt <= 0) return durationMinutes * 60;
  return Math.max(0, Math.ceil((startedAt + durationMinutes * 60_000 - serverNow) / 1000));
}
