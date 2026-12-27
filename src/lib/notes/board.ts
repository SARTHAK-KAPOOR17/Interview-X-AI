export const NOTE_COLORS = ["sun", "mint", "sky", "rose"] as const;
export type NoteColor = (typeof NOTE_COLORS)[number];
/** x and y go from 0 to 1, from the top left corner of the board. */
export interface BoardNote { id: string; text: string; color: NoteColor; x: number; y: number; turn: number }

export const MOST_NOTES = 24, MOST_LETTERS = 220;
const between = (value: unknown, low: number, high: number) => { const number = Number(value); return Number.isFinite(number) ? Math.min(high, Math.max(low, number)) : low; };

/** Reads saved notes. Anything damaged is left out, so that one bad note cannot empty the board. */
export function readBoard(saved: string | null): BoardNote[] {
  let list: unknown; try { list = JSON.parse(saved || "[]"); } catch { return []; }
  if (!Array.isArray(list)) return [];
  return list.flatMap((item: Partial<BoardNote> | null) => item && typeof item.id === "string" && typeof item.text === "string"
    ? [{ id: item.id, text: item.text.slice(0, MOST_LETTERS), color: NOTE_COLORS.find((color) => color === item.color) || "sun", x: between(item.x, 0, 1), y: between(item.y, 0, 1), turn: between(item.turn, -6, 6) }]
    : []).slice(-MOST_NOTES);
}

/** The place on the board that is farthest from every other note. */
export function freePlace(notes: readonly Pick<BoardNote, "x" | "y">[]): { x: number; y: number } {
  let best = { x: 0.02, y: 0.05 }, room = -1;
  for (const y of [0.05, 0.5, 0.95]) for (const x of [0.02, 0.26, 0.5, 0.74, 0.98]) {
    const near = Math.min(2, ...notes.map((note) => Math.hypot(note.x - x, (note.y - y) * 0.6)));
    if (near > room + 0.001) { best = { x, y }; room = near; }
  }
  return best;
}

export function place(notes: readonly BoardNote[], text: string, id: string, color?: NoteColor): BoardNote[] {
  if (notes.length >= MOST_NOTES) return [...notes];
  return [...notes, { id, text: text.slice(0, MOST_LETTERS), color: color || NOTE_COLORS[notes.length % NOTE_COLORS.length], ...freePlace(notes), turn: ((notes.length * 37) % 7) - 3 }];
}
