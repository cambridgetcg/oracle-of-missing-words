// Finds the YOUSPEAK words closest to a description, by the words they share.
// It is plain word matching, weighted so that rare words count for more. There
// is no model here, and nothing typed leaves the page.
(function (root) {
  "use strict";

  var STOP = new Set(("a about after again all also am an and any are as at be because been before being but by came can come comes coming could did do does done each even ever every feel feeling for from get gets had has have having he her hers him his how i if in into is it its just kind let like longer made make makes many may me might more most much must my no nor not of off on one only onto or other our out over own she should so some someone something still such than that the their them then there these they thing things this those though through to too under until up us very was we were what when where which while who whom whose why will with within without would yet you your").split(" "));

  function stem(w) {
    var s = w
      .replace(/(ies|ied)$/, "y")
      .replace(/(fulness|ousness|iveness)$/, "")
      .replace(/(ingly|edly|ness|ment|ings|ing|ers|er|ed|es|ly|s)$/, "");
    if (s.length < 3) s = w;
    return s.replace(/([^aeiouls])\1$/, "$1").replace(/e$/, "").replace(/y$/, "i");
  }

  function tokens(text) {
    return (text.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
      .replace(/n?['\u2019]t\b/g, "") // "don't" is "do", not a word "don"
      .match(/[a-z]+/g) || [])
      .filter(function (w) { return w.length > 2 && !STOP.has(w); })
      .map(function (w) { return { word: w, stem: stem(w) }; });
  }

  // How much a shared word counts, by where it is found: the meaning shown, the
  // everyday words kept beside it, the dictionary's own long entry. The best of the
  // three decides, because words that meet in one place say more than words
  // scattered over all of them.
  var SAYS = 1, NEAR = 0.9, MORE = 0.3, NAME = 3;

  function createSearch(words) {
    var df = {};
    var docs = words.map(function (w) {
      var says = new Set(tokens(w.says).map(function (t) { return t.stem; }));
      var near = new Set(tokens(w.near || "").map(function (t) { return t.stem; }));
      var more = new Set(tokens(w.more).map(function (t) { return t.stem; }));
      new Set([...says, ...near, ...more]).forEach(function (s) { df[s] = (df[s] || 0) + 1; });
      return { entry: w, says: says, near: near, more: more, name: tokens(w.word + " " + w.slug).map(function (t) { return t.word; }) };
    });
    function weight(s) { return Math.log((docs.length + 1) / ((df[s] || 0) + 0.5)); }

    return function search(query, limit) {
      var asked = {};
      tokens(query).forEach(function (t) { asked[t.stem] = t.word; });
      var stems = Object.keys(asked);
      if (!stems.length) { // only little words, as in "I am because we are": look for the phrase itself
        var phrase = query.toLowerCase().trim().replace(/\s+/g, " ").replace(/[.!?]+$/, "");
        return phrase.split(" ").length < 4 ? [] : docs.filter(function (d) { return d.entry.says.toLowerCase().indexOf(phrase) >= 0; })
          .map(function (d) { return { entry: d.entry, score: 1, shared: [], asked: 0 }; }).slice(0, limit || 4);
      }
      return docs.map(function (d) {
        var says = 0, near = 0, more = 0, name = 0, shared = [];
        stems.forEach(function (s) {
          var w = weight(s), named = d.name.indexOf(asked[s]) >= 0;
          if (named) name += w;
          if (d.says.has(s)) says += w;
          if (d.near.has(s)) near += w;
          if (d.more.has(s)) more += w;
          if (named || d.says.has(s) || d.near.has(s) || d.more.has(s)) shared.push(s);
        });
        var score = NAME * name + Math.max(SAYS * says, NEAR * near, MORE * more);
        // Two shared ideas say more than one shared rare word.
        score *= 1 + 0.25 * (shared.length - 1);
        return { entry: d.entry, score: score, shared: shared, asked: stems.length };
      }).filter(function (r) {
        return r.shared.length >= 2 || (r.shared.length === 1 && (r.asked <= 2 || r.score > 4.2));
      }).sort(function (a, b) { return b.score - a.score || (a.entry.slug < b.entry.slug ? -1 : 1); })
        .filter(function (r, i, all) { return r.score >= all[0].score * 0.5; })
        .slice(0, limit || 4);
    };
  }

  // Some people will tell a box like this that they want to die. It reads a few plain
  // English ways of saying so, and errs towards asking.
  var IN_DANGER = /\b(kill(ing)? myself|suicid\w*|end(ing)? (my life|it all)|(want|wanted|wish|going) to die|(wish|better) (i was|i were|off) dead|don'?t want to (live|be alive|wake up|be here any ?more)|(hurt|cut|harm)(ing)? myself|self.?harm)\b/i;
  function inDanger(text) { return IN_DANGER.test(text.replace(/\u2019/g, "'")); }

  root.OracleSearch = { create: createSearch, stem: stem, tokens: tokens, inDanger: inDanger };
})(typeof window === "undefined" ? globalThis : window);
