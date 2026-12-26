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
  // 23 of 25 when this was written. Raise it when the search gets better.
  assert.ok(first >= 23, `${first} of ${cases.length} came first`);
});

test("a phrase of little words is looked for whole", () => {
  assert.deepEqual(find("I am because we are.").map((h) => h.entry.word), ["ubuntume"]);
  assert.deepEqual(find("it is what it was"), []);
  assert.deepEqual(find("we are"), []);
});

test("unrelated text finds nothing, and empty text is not a match", () => {
  assert.deepEqual(find("quarterly spreadsheet invoice"), []);
  assert.deepEqual(find(""), []);
});
