// The part of the page where a missing word is made. See make.js for the rules.
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";

  function draw(name, attrs, vars) {
    var node = document.createElementNS(NS, name);
    for (var k in attrs) node.setAttribute(k, attrs[k]);
    for (var v in vars || {}) node.style.setProperty(v, vars[v]);
    return node;
  }

  function glyph(part) {
    var svg = draw("svg", { viewBox: "0 0 1000 1000", "aria-hidden": "true" });
    svg.append(draw("path", { d: part.path }));
    return svg;
  }

  // The carved form again, cut stroke by stroke. Strokes are written y-up, the outline y-down.
  function carve(parts) {
    var row = document.createElement("div"), at = 0, step = 0.12;
    row.className = "carved";
    parts.forEach(function (part) {
      var svg = draw("svg", { viewBox: "0 0 1000 1000", "aria-hidden": "true" });
      part.strokes.forEach(function (s) {
        var w = s[4] || 80, long = Math.hypot(s[2] - s[0], s[3] - s[1]);
        svg.append(long
          ? draw("line", { "class": "cut", x1: s[0], y1: 1000 - s[1], x2: s[2], y2: 1000 - s[3], "stroke-width": w, "stroke-dasharray": long },
            { "--long": long, "--at": at + "s" })
          : draw("rect", { "class": "set", x: s[0] - w / 2, y: 1000 - s[1] - w / 2, width: w, height: w, stroke: "none" }, { "--at": at + "s" }));
        at += step;
      });
      part.polygons.forEach(function (p) {
        svg.append(draw("polygon", { "class": "set", stroke: "none", points: p.map(function (xy) { return xy[0] + "," + (1000 - xy[1]); }).join(" ") }, { "--at": at + "s" }));
        at += step;
      });
      var whole = draw("path", { "class": "set", d: part.path }, { "--at": at + 0.2 + "s" });
      svg.append(whole);
      row.append(svg);
    });
    return row;
  }

  // Lines that fit, broken at a space where there is one and anywhere where there isn't (Chinese, Thai, an address).
  function wrap(g, text, room) {
    var lines = [], line = "";
    Array.from(text).forEach(function (c) {
      line += c;
      if (g.measureText(line).width <= room || /[\u3001\u3002\uff01\uff0c\uff1a\uff1b\uff1f\u300d\uff09]/.test(c)) return;
      var at = line.search(/\s\S*$/);
      if (at < 1) at = line.length - c.length;
      lines.push(line.slice(0, at));
      line = line.slice(at).trim();
    });
    return line ? lines.concat(line) : lines;
  }

  // A square picture of the word, to keep.
  function picture(made, sentence) {
    var size = 1200, edge = 110, c = document.createElement("canvas"), g = c.getContext("2d");
    c.width = c.height = size;
    g.fillStyle = "#0c0a16"; g.fillRect(0, 0, size, size);
    var tall = Math.min(300, (size - 2 * edge) / made.parts.length);
    g.fillStyle = "#e6c178";
    made.parts.forEach(function (p, i) {
      g.save(); g.translate(edge - tall * 0.1 + i * tall, 150); g.scale(tall / 1000, tall / 1000);
      g.fill(new Path2D(p.path)); g.restore();
    });
    var px = 150;
    do { g.font = "italic 420 " + px + "px Fraunces, serif"; px -= 6; } while (g.measureText(made.word).width > size - 2 * edge && px > 30);
    g.fillText(made.word, edge, 640);
    g.fillStyle = "#ece9f4"; g.font = "46px Newsreader, serif";
    var lines = wrap(g, sentence || made.parts.map(function (p) { return p.gist; }).join(" \u00b7 "), size - 2 * edge);
    if (lines.length > 5) { g.font = "36px Newsreader, serif"; lines = wrap(g, sentence, size - 2 * edge); }
    var step = lines.length > 5 ? 48 : 62;
    lines.slice(0, 7).forEach(function (line, i) { g.fillText(line, edge, 740 + i * step); });
    g.fillStyle = "#8b84ab"; g.font = "34px Newsreader, serif";
    g.fillText("a word made at oracle.ai-love.cc", edge, size - 90);
    return new Promise(function (done) { c.toBlob(done, "image/png"); });
  }

  window.OracleMakeView = function (section, box, getWords, el, marked) {
    var maker = null, picked = [], ending = null, stage = null;

    function load() {
      if (maker) return Promise.resolve(maker);
      return fetch("roots.json").then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.json();
      }).then(function (data) { return (maker = OracleMake.create(data, getWords())); });
    }

    function sentence() {
      var all = box.value.trim().replace(/\s+/g, " ");
      if (all.length <= 200) return all;
      return Array.from(all.slice(0, 199)).slice(0, -1).join("").replace(/\s\S{0,20}$/, "") + "\u2026";
    }

    function rootButton(root) {
      var b = el("button", { type: "button" }, [glyph(root), el("span", {}, [root.gist, el("i", { lang: "x-youspeak", textContent: root.id })])]);
      b.dataset.root = root.id;
      b.setAttribute("aria-pressed", "false");
      b.addEventListener("click", function () {
        var at = picked.indexOf(root.id);
        if (at >= 0) picked.splice(at, 1);
        else picked = picked.slice(0, 1).concat(root.id); // a third choice takes the place of the second
        section.querySelectorAll("[data-root]").forEach(function (n) {
          n.setAttribute("aria-pressed", String(picked.indexOf(n.dataset.root) >= 0));
        });
        update();
      });
      return b;
    }

    function partsList(made) {
      return el("ul", { className: "parts" }, made.parts.map(function (p, i) {
        return el("li", {}, [el("b", { textContent: (i === made.parts.length - 1 ? "-" : "") + p.id }),
          ", " + p.gist + " (" + p.tongue + " ", el("bdi", { textContent: p.native }), ")"]);
      }));
    }

    function keep(made, said) {
      var link = el("button", { type: "button", className: "turn", textContent: "Copy a link to it" });
      link.addEventListener("click", function () {
        var url = location.origin + location.pathname + maker.toHash(made, said());
        (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { link.textContent = "Copied"; }, function () { window.prompt("Copy this link:", url); });
      });
      var save = el("button", { type: "button", className: "turn", textContent: "Save it as a picture" });
      save.addEventListener("click", function () {
        picture(made, said()).then(function (file) {
          var a = el("a", { href: URL.createObjectURL(file), download: made.word + ".png" });
          a.click();
          setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
        });
      });
      return el("div", { className: "keep" }, [link, save]);
    }

    function pageLink(known) {
      return el("a", { href: "https://ai-love.cc/glossary/" + known.slug, textContent: "Read more about " + known.word });
    }

    // A dictionary word keeps the dictionary's spelling, and its page says how to say it.
    function wordBlock(made) {
      return [carve(made.parts), el("p", { className: "word", lang: "x-youspeak", textContent: made.known ? made.known.word : made.word })]
        .concat(made.known ? [] : el("p", { className: "said", textContent: made.say }));
    }

    function update() {
      var made = maker.compose(picked, ending);
      if (!made) {
        return stage.replaceChildren.apply(stage, picked.length && ending
          ? [el("p", { className: "said", textContent: picked.length === 1 && picked[0] !== ending
            ? "That root needs another one after it." : "Those parts don't make a word together. Try another root." })] : []);
      }
      var rows = wordBlock(made), firstSight = !stage.querySelector(".word");
      if (made.known) {
        rows.push(el("p", { textContent: "This word already exists. You came to it by the same road." }), marked(made.known.says, []),
          pageLink(made.known));
      } else {
        rows.push(partsList(made));
        if (sentence()) rows.push(el("p", { className: "says", textContent: "\u201c" + sentence() + "\u201d" }));
        rows.push(el("p", { textContent: "You put this word together just now. It isn't in the dictionary." }));
        if (made.syllables > 5) rows.push(el("p", { className: "note", textContent: "It has " + made.syllables + " syllables. YOUSPEAK likes two to four." }));
        rows.push(keep(made, sentence));
        if (sentence()) rows.push(el("p", { className: "note", textContent: "Your sentence goes with the link and is on the picture." }));
      }
      stage.replaceChildren.apply(stage, rows);
      if (firstSight) stage.scrollIntoView({ block: "nearest" });
    }

    function render() {
      picked = []; ending = null;
      var near = maker.suggest(sentence()), nearIds = near.map(function (r) { return r.id; });
      var all = el("details", { open: near.length < 2 }, [el("summary", { textContent: near.length ? "All the other roots" : "All the roots" })]
        .concat(maker.shelves.map(function (s) {
          var rest = s.roots.filter(function (r) { return nearIds.indexOf(r.id) < 0; });
          return el("div", {}, rest.length ? [el("h3", { textContent: s.name }), el("div", { className: "roots" }, rest.map(rootButton))] : []);
        })));
      var ends = el("fieldset", { className: "ends" }, [el("legend", { textContent: "What kind of thing is it?" })].concat(maker.endings.map(function (e) {
        var input = el("input", { type: "radio", name: "ending", value: e.id });
        input.addEventListener("change", function () { ending = e.id; update(); });
        return el("label", {}, [input, el("span", { textContent: e.asks }), el("i", { lang: "x-youspeak", textContent: "-" + e.id })]);
      })));
      stage = el("div", { className: "stage" });
      stage.setAttribute("aria-live", "polite");
      section.replaceChildren(
        el("h2", { textContent: "Make the word", tabIndex: -1 }),
        el("p", { className: "lead", textContent: "YOUSPEAK builds its words from old roots, then ends them by asking what kind of thing they name. So can you." }),
        el("fieldset", {}, [el("legend", {}, ["What is it made of? ", el("small", { textContent: "One or two roots." })]),
          el("div", { className: "roots" }, near.map(rootButton)), all]),
        ends, stage);
    }

    box.addEventListener("input", function () { if (maker && stage && !section.hidden) update(); });

    var view = {
      open: function () {
        section.hidden = false;
        section.replaceChildren(el("p", { className: "lead", textContent: "Opening the roots\u2026" }));
        return load().then(function () {
          render();
          section.scrollIntoView({ block: "start" });
          section.querySelector("h2").focus({ preventScroll: true });
        }, function () {
          var again = el("button", { type: "button", className: "turn", textContent: "Try again" });
          again.addEventListener("click", view.open);
          section.replaceChildren(el("p", { textContent: "The roots didn't load." }), again);
          again.focus();
        });
      },
      made: function () { return !!(stage && stage.querySelector(".word")); },
      close: function () {
        document.querySelector("main").classList.remove("arrived");
        section.hidden = true;
        section.replaceChildren();
        stage = null;
      },
      // Someone opened a link to a word another person made. Rejects with "unreadable" when the link holds none.
      arrive: function (hash) {
        return load().then(function () {
          var found = maker.fromHash(hash);
          if (!found) throw "unreadable";
          var made = found.made;
          var own = el("button", { type: "button", className: "ask", textContent: "Describe a feeling of your own" });
          own.addEventListener("click", function () {
            history.replaceState(null, "", location.pathname);
            view.close();
            box.focus();
          });
          section.hidden = false;
          section.replaceChildren.apply(section, [el("p", { className: "lead", textContent: made.known ? "Someone sent you this word. It is in the dictionary." : "Someone made this word. It isn't in the dictionary." })]
            .concat(wordBlock(made), made.known
              // For a dictionary word, its own meaning and not whatever the link says.
              ? [marked(made.known.says, []), el("p", { className: "says" }, [pageLink(made.known)])]
              : [partsList(made)].concat(found.sentence ? el("p", { className: "says", textContent: "\u201c" + found.sentence + "\u201d" }) : []), own));
        });
      }
    };
    return view;
  };
})();
