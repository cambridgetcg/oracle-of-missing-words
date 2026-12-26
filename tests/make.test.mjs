// node --test tests/*.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
await import("../public/search.js");
await import("../public/make.js");

const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url)));
const words = read("../public/words.json");
const data = read("../public/roots.json");
const make = globalThis.OracleMake.create(data, words);
const roots = data.shelves.flatMap((s) => s.roots);
const spelled = (...ids) => make.compose(ids.slice(0, -1), ids.at(-1))?.word;

function* everyWord() {
  for (const e of data.endings) for (const a of roots) for (const b of [null, ...roots]) {
    if (b && (b.first || a.first === undefined && b.id === a.id)) continue;
    const made = make.compose(b ? [a.id, b.id] : [a.id], e.id);
    if (made) yield made;
  }
}

test("no two choices of parts make the same word, and none sound the same", () => {
  const spelled = new Map(), heard = new Map();
  for (const made of everyWord()) {
    const parts = made.parts.map((p) => p.id).join("+"), sound = made.say.toLowerCase().replace(/-/g, "");
    assert.equal(spelled.get(made.word) ?? parts, parts, made.word);
    assert.equal(heard.get(sound) ?? parts, parts, made.say);
    spelled.set(made.word, parts);
    heard.set(sound, parts);
  }
  assert.ok(spelled.size > 9000);
});

test("spellings that read as something else are not offered", () => {
  for (const made of everyWord()) assert.doesNotMatch(made.word, /sukhme|stasi(?!s)|phall|^anall|kinki|condom/, made.word);
});

test("roots join the way the dictionary joins them", () => {
  assert.equal(spelled("panim", "qing"), "panimqing");
  assert.equal(spelled("doxa", "algia", "me"), "doxalgiame");
  assert.equal(spelled("algia", "doxa", "me"), "algiadoxame");
  assert.equal(spelled("morphe", "me"), "morphame");
  assert.equal(spelled("sukh", "ance"), "sukhance");
  assert.equal(spelled("tacit", "algia", "me"), "tacitalgiame");
  assert.equal(spelled("tacit", "algia", "ance"), "tacitalgiance");
});

test("a word the dictionary already has is recognised, however it is spelled there", () => {
  for (const [ids, end, want] of [[["ki"], "me", "kimme"], [["ki"], "ance", "kimance"], [["doxa"], "me", "doxomme"],
    [["cand"], "ance", "candence"], [["kin"], "qing", "kinqing"], [["bhakti"], "me", "bhaktime"],
    [["chul"], "me", "ch'ulme"], [["panim"], "ance", "panimaance"], [["allos", "stasis"], "qing", "allostasisqing"]]) {
    assert.equal(make.compose(ids, end).known?.word, want);
  }
  assert.equal(make.compose(["tacit", "algia"], "me").known, null);
});

test("the stress stays on the last root", () => {
  assert.equal(make.compose(["panim"], "qing").say, "pa-NEEM-ching");
  assert.equal(make.compose(["tacit", "algia"], "me").say, "tas-i-TAL-jee-ah-may");
  for (const made of everyWord()) assert.match(made.say, /^[a-z-]*[A-Z]+[a-z-]*$/, `${made.word}: ${made.say}`);
});

test("parts that make no word are refused", () => {
  for (const [ids, end] of [[[], "me"], [["a"], "me"], [["a", "ana"], "me"], [["kin"], "kin"], [["algia", "algia"], "me"],
    [["algia", "tacit", "ki"], "me"], [["algia"], "x"], [["constructor"], "me"], [["algia"], "constructor"]]) {
    assert.equal(make.compose(ids, end), null, `${ids} ${end}`);
  }
  assert.equal(spelled("algia", "a", "qing"), spelled("a", "algia", "qing"), "'without' goes in front");
});

test("a feeling suggests roots near it", () => {
  const ids = (text) => make.suggest(text).map((r) => r.id);
  assert.ok(ids("the silence after everyone has gone home").includes("tacit"));
  assert.ok(ids("missing my grandmother's hands").includes("haphe"));
  assert.deepEqual(ids("quarterly spreadsheet invoice"), []);
});

test("a made word survives the trip through its link", () => {
  const made = make.compose(["tacit", "algia"], "me"), said = "it's 50% quiet & <b>loud</b> #1 愛";
  const back = make.fromHash(make.toHash(made, said));
  assert.equal(back.made.word, made.word);
  assert.equal(back.sentence, said);
  assert.equal(make.fromHash("#made=" + "x".repeat(50)), null);
  assert.equal(make.fromHash(""), null);
  assert.equal(make.fromHash(make.toHash(made, "y".repeat(900))).sentence.length, 200);
});
