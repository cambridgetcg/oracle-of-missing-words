// Puts a new word together from YOUSPEAK's roots, the way YOUSPEAK does it: one
// or two roots, then an ending that says what kind of thing the word claims to
// be. Nothing here decides whether a word is good; it only spells it.
(function (root) {
  "use strict";

  var VOWEL = /^[aeiou]/;
  // The dictionary writes one ending several ways; for "is it the same word?" they are one.
  var SAME_ENDING = { ence: "ance", iance: "ance", mance: "ance", escence: "ance" };

  function create(data, words) {
    var roots = Object.create(null), endings = Object.create(null), known = Object.create(null);
    data.shelves.forEach(function (s) { s.roots.forEach(function (r) { roots[r.id] = r; }); });
    data.endings.forEach(function (e) { endings[e.id] = e; });
    words.forEach(function (w) {
      known[w.slug.replace(/-/g, "")] = w; // ch'ulme lives at ch-ulme
      if (w.of) known[w.of.map(function (m) { return SAME_ENDING[m] || m; }).join("+")] = w;
    });

    known["panim+ance"] = known.panimaance; // the dictionary's own form, with a "ma" between

    // Spellings that read as something else in English.
    var UNFORTUNATE = /^anall|phall|kinki/;

    // {word, say, syllables, parts, known} or null when the parts don't make a word.
    function compose(ids, endingId) {
      var ending = endings[endingId];
      var parts = ids.map(function (id) { return roots[id]; });
      if (!ending || !parts.length || parts.length > 2 || !parts.every(Boolean)) return null;
      parts.sort(function (a, b) { return (b.first ? 1 : 0) - (a.first ? 1 : 0); }); // "without" goes in front
      if (parts[parts.length - 1].first) return null;
      var all = parts.concat(ending), names = all.map(function (p) { return p.id; });
      if (new Set(names).size !== names.length) return null;

      var word = "", say = "", next = ending.id;
      for (var i = parts.length - 1; i >= 0; i--) {
        var vowel = VOWEL.test(next);
        var said = vowel ? parts[i].sayV : parts[i].sayC;
        // The stress stays on the last root; the ending never takes it.
        if (i < parts.length - 1) { // a consonant carried over joins the stressed syllable
          said = said.toLowerCase();
          if (/^[A-Z]/.test(say)) said = said.replace(/[^-]+$/, function (c) { return c.toUpperCase(); });
        }
        say = said + (say || ending.say);
        next = vowel ? parts[i].v : parts[i].c;
        word = next + (word || ending.id);
      }
      if (UNFORTUNATE.test(word)) return null;
      return { word: word, say: say, syllables: say.split("-").length, parts: all,
        known: known[names.join("+")] || known[word] || null };
    }

    // The roots whose everyday words come up in a description, best first.
    function suggest(text, limit) {
      var stem = root.OracleSearch.stem, df = {};
      var asked = new Set((text.toLowerCase().match(/[a-z]+/g) || []).map(stem));
      var list = Object.keys(roots).map(function (id) {
        var near = new Set(roots[id].near.map(stem));
        near.forEach(function (s) { df[s] = (df[s] || 0) + 1; });
        return { root: roots[id], near: near };
      });
      return list.map(function (r) {
        var score = 0;
        asked.forEach(function (s) { if (r.near.has(s)) score += 1 / df[s]; });
        return { root: r.root, score: r.root.first ? score / 2 : score };
      }).filter(function (r) { return r.score > 0; })
        .sort(function (a, b) { return b.score - a.score; })
        .slice(0, limit || 6).map(function (r) { return r.root; });
    }

    // A made word travels in the part of an address that browsers keep to themselves.
    function toHash(made, sentence) {
      return "#" + new URLSearchParams({
        made: made.parts.map(function (p) { return p.id; }).join("."), "for": sentence.slice(0, 200) });
    }
    function fromHash(hash) {
      var q = new URLSearchParams(hash.replace(/^#/, "")), ids = (q.get("made") || "").split(".");
      var made = compose(ids.slice(0, -1), ids[ids.length - 1]);
      return made && { made: made, sentence: (q.get("for") || "").slice(0, 200) };
    }

    return { compose: compose, suggest: suggest, toHash: toHash, fromHash: fromHash,
      shelves: data.shelves, endings: data.endings };
  }

  root.OracleMake = { create: create };
})(typeof window === "undefined" ? globalThis : window);
