#!/usr/bin/env python3
"""Build public/words.json from the YOUSPEAK dictionary.

    python3 tools/build_words.py PATH_TO_YOUSPEAK          write public/words.json
    python3 tools/build_words.py PATH_TO_YOUSPEAK --check  exit 1 if it is out of date

The dictionary (home/data/lexicon.min.json in the youspeak repository) decides
which words exist. tools/plain.json holds a one-sentence definition in everyday
words for each of them (a new word without one shows the dictionary's own
definition), and tools/near.txt the words people use when it happens to them. Every
word links to its page at https://ai-love.cc/glossary/<slug>.
"""
import json
import re
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "words.json"


def slug(word):
    """The same address rule as home/glossary.py in the youspeak repository."""
    s = unicodedata.normalize("NFKD", word)
    s = "".join(c for c in s if not unicodedata.combining(c))
    s = s.replace("þ", "th").replace("Þ", "Th")
    return re.sub(r"[^A-Za-z0-9]+", "-", s).strip("-").lower()


def tidy(text):
    """Drop the two markdown marks the dictionary uses, and extra spaces."""
    return re.sub(r"\s+", " ", re.sub(r"[*_`]", "", text or "")).strip()


def build(youspeak):
    lexicon = json.loads((youspeak / "home/data/lexicon.min.json").read_text())["lexicon"]
    plain = json.loads((ROOT / "tools/plain.json").read_text())
    near = {}
    for line in (ROOT / "tools/near.txt").read_text(encoding="utf-8").splitlines():
        if line.strip() and not line.startswith("#"):
            s, cues = (part.strip() for part in line.split("|"))
            near[s] = " ".join(dict.fromkeys(cues.split()))
    words, used = [], set()
    for entry in lexicon:
        s = slug(entry["word"])
        page = youspeak / "home/glossary" / f"{s}.html"
        if not page.exists():
            raise SystemExit(f"{entry['word']}: no glossary page at {page}")
        gap, definition = tidy(entry.get("gap")), tidy(entry.get("definition"))
        gap = "" if len(gap) < 3 else gap
        used.add(s)
        words.append({
            "word": entry["word"],
            "slug": s,
            "says": plain.get(s) or definition or gap,
            "near": near.get(s, ""),
            "more": " ".join(t for t in (definition, gap) if t),
        })
        if entry.get("morphemes"):
            words[-1]["of"] = entry["morphemes"]
        if not words[-1]["says"]:
            raise SystemExit(f"{entry['word']}: no definition anywhere")
    unknown = sorted((set(plain) | set(near)) - used)
    if unknown:
        raise SystemExit(f"tools/plain.json or near.txt names words the dictionary lacks: {unknown}")
    words.sort(key=lambda w: w["slug"])
    return json.dumps(words, ensure_ascii=False, separators=(",", ":")) + "\n"


def main(argv):
    if not argv or argv[0].startswith("-"):
        raise SystemExit(__doc__)
    text = build(Path(argv[0]).expanduser())
    if "--check" in argv:
        if not OUT.exists() or OUT.read_text() != text:
            raise SystemExit("public/words.json is out of date; run this without --check")
        print("public/words.json matches the dictionary")
        return
    OUT.write_text(text)
    print(f"{len(json.loads(text))} words, {len(text.encode()) // 1024} KB")


if __name__ == "__main__":
    main(sys.argv[1:])
