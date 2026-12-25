/**
 * The assessments table was created for one fixed test: exactly 30 question slots, a duration of 90,
 * and counts of at most 30. Tests of any length are stored in the same table without a migration:
 * ids are spread over the 30 slots, and the real duration is the deadline minus the start.
 * Rows from the original fixed test read back unchanged.
 */
const SLOTS = 30;
export const STORED_DURATION = 90;

export function packQuestionIds(ids: readonly string[]) {
  const size = Math.ceil(ids.length / SLOTS) || 1;
  return Array.from({ length: SLOTS }, (_, slot) => ids.slice(slot * size, (slot + 1) * size).join("|"));
}

export const unpackQuestionIds = (slots: readonly string[]) => slots.flatMap((slot) => slot.split("|")).filter(Boolean);
export const storedCount = (count: number, total: number) => total <= SLOTS ? count : null;
export const minutesBetween = (start: string, end: string) => Math.round((Date.parse(end) - Date.parse(start)) / 60_000);
