import test from "node:test";
import assert from "node:assert/strict";
import { deck } from "../src/lib/notes/deck.ts";
import { MOST_LETTERS, MOST_NOTES, place, readBoard } from "../src/lib/notes/board.ts";

test("the pad has every kind of note, and starts differently each day", () => {
  const monday = deck(20_000, "Well done"), tuesday = deck(20_001);
  assert.equal(monday[0].text, "Well done");
  assert.deepEqual([...new Set(monday.map((note) => note.kind))].sort(), ["breathe", "cheer", "joke", "quiz", "tip"]);
  assert.notEqual(monday[1].text, tuesday[0].text);
  assert.equal(new Set(monday.map((note) => note.text)).size, monday.length, "no note comes twice");
  for (const note of monday) if (note.kind === "quiz") assert.ok(note.options[note.right] && note.why && note.options.length <= 3);
  assert.ok(monday.every((note) => note.text.length <= 110), "it fits on the paper");
  assert.ok(deck(0).length > 20, "the server's day zero works too");
});

test("damaged saved notes are left out", () => {
  assert.deepEqual(readBoard(null), []);
  assert.deepEqual(readBoard("{broken"), []);
  assert.deepEqual(readBoard('{"a":1}'), []);
  const [note, ...rest] = readBoard(JSON.stringify([null, { id: 3 }, { id: "a", text: "x".repeat(999), color: "javascript:", x: 9, y: "no", turn: 90 }]));
  assert.equal(rest.length, 0);
  assert.deepEqual({ ...note, text: note.text.length }, { id: "a", text: MOST_LETTERS, color: "sun", x: 1, y: 0, turn: 6 });
});

test("new notes find free places, up to the limit", () => {
  let notes = [];
  for (let at = 0; at < 40; at++) notes = place(notes, `note ${at}`, String(at));
  assert.equal(notes.length, MOST_NOTES);
  assert.equal(new Set(notes.slice(0, 15).map((note) => `${note.x} ${note.y}`)).size, 15, "the first fifteen do not lie on each other");
  assert.deepEqual(readBoard(JSON.stringify(notes)), notes);
});
