// node --test tests/*.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
await import("../public/search.js");

const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url)));
const words = read("../public/words.json");
const find = globalThis.OracleSearch.create(words);

test("every word has a sentence and an address", () => {
  assert.equal(new Set(words.map((w) => w.slug)).size, words.length);
  for (const w of words) {
    assert.match(w.slug, /^[a-z0-9-]+$/);
    assert.ok(w.says.length > 10, w.word);
  }
});

test("a described feeling finds its word", () => {
  const cases = read("feelings.json");
  const first = cases.filter(([q, want]) => want.includes(find(q)[0]?.entry.word)).length;
  // 24 of 25 when this was written. Raise it when the search gets better.
  assert.ok(first >= 24, `${first} of ${cases.length} came first`);
});

// 80 feelings written by an agent that had not seen this repository's sentences or
// tests, 20 of them with no right word in the dictionary. This is the honest number;
// the cases above were written beside the sentences they test.
test("feelings described by someone else", () => {
  const plain = (s) => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z]/g, "");
  const cases = read("blind.json").filter(([, want]) => want.length);
  const place = cases.map(([q, want]) => find(q).findIndex((h) => want.map(plain).includes(plain(h.entry.word))));
  const first = place.filter((p) => p === 0).length, shown = place.filter((p) => p >= 0).length;
  // 14 first and 20 shown, of 60, when this was written.
  assert.ok(first >= 14 && shown >= 20, `${first} first, ${shown} shown, of ${cases.length}`);
});

test("a phrase of little words is looked for whole", () => {
  assert.deepEqual(find("I am because we are.").map((h) => h.entry.word), ["ubuntume"]);
  assert.deepEqual(find("it is what it was"), []);
  assert.deepEqual(find("we are"), []);
});

test("don't is not a word called don", () => {
  assert.ok(!find("I don't know what I want").some((h) => h.shared.includes("don")));
});

test("unrelated text finds nothing, and empty text is not a match", () => {
  assert.deepEqual(find("quarterly spreadsheet invoice"), []);
  assert.deepEqual(find(""), []);
});

test("someone in danger is not handed a word game", () => {
  const { inDanger } = globalThis.OracleSearch;
  for (const said of ["I want to kill myself", "thinking about suicide again", "I don\u2019t want to be alive", "i dont want to wake up",
    "everyone would be better off dead without me", "I just want to end it all", "I keep hurting myself", "sometimes I wish I was dead"]) {
    assert.ok(inDanger(said), said);
  }
  for (const said of ["this deadline is killing me", "I could die of embarrassment", "grief after someone died", "the end of a long friendship",
    "missing someone who is dead", "I don't want this day to end"]) {
    assert.ok(!inDanger(said), said);
  }
});
