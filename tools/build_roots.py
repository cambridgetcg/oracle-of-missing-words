#!/usr/bin/env python3
"""Build public/roots.json, what a visitor can make a word from.

    python3 tools/build_roots.py PATH_TO_YOUSPEAK          write public/roots.json
    python3 tools/build_roots.py PATH_TO_YOUSPEAK --check  exit 1 if it is out of date

tools/roots.txt and tools/endings.txt say which roots and endings are offered
and what they mean in everyday words. Their script, tongue and carved glyph are
YOUSPEAK's own (home/data/morphemes.min.json). A root it does not have, or one
with no glyph, stops the build.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "roots.json"


def rows(name):
    for line in (ROOT / "tools" / name).read_text(encoding="utf-8").splitlines():
        if line.strip() and not line.startswith("#"):
            yield line


def carved(stones, name):
    stone = stones.get(name)
    if not stone or not stone.get("svg_path"):
        raise SystemExit(f"{name}: YOUSPEAK has no carved root by this name")
    return {
        "id": name,
        "native": stone["native"],
        "tongue": {"PIE": "Latin and Greek"}.get(stone["tongue"], stone["tongue"]),
        "path": stone["svg_path"],
        "strokes": stone["strokes"],
        "polygons": stone["polygons"],
    }


def build(youspeak):
    stones = {m["latin"]: m for m in json.loads(
        (youspeak / "home/data/morphemes.min.json").read_text(encoding="utf-8"))["morphemes"]}
    shelves, seen = [], set()
    for line in rows("roots.txt"):
        if line.startswith("="):
            shelves.append({"name": line[1:].strip(), "roots": []})
            continue
        cells = [c.strip() for c in line.split("|")]
        if len(cells) != 7 or not all(cells):
            raise SystemExit(f"tools/roots.txt: seven filled cells expected in: {line}")
        name, before_consonant, before_vowel, said_consonant, said_vowel, gist, near = cells
        first_only = name.endswith("+")
        name = name.rstrip(" +")
        if name in seen:
            raise SystemExit(f"tools/roots.txt: {name} is listed twice")
        seen.add(name)
        root = carved(stones, name)
        root.update({"c": before_consonant, "v": before_vowel, "sayC": said_consonant, "sayV": said_vowel,
                     "gist": gist, "near": sorted(set(re.findall(r"[a-z]+", near)))})
        if first_only:
            root["first"] = True
        shelves[-1]["roots"].append(root)
    endings = []
    for line in rows("endings.txt"):
        name, said, asks, gist = [c.strip() for c in line.split("|")]
        endings.append({**carved(stones, name), "say": said, "asks": asks, "gist": gist})
    return json.dumps({"shelves": shelves, "endings": endings}, ensure_ascii=False, separators=(",", ":")) + "\n"


def main(argv):
    if not argv or argv[0].startswith("-"):
        raise SystemExit(__doc__)
    text = build(Path(argv[0]).expanduser())
    if "--check" in argv:
        if not OUT.exists() or OUT.read_text(encoding="utf-8") != text:
            raise SystemExit("public/roots.json is out of date; run this without --check")
        print("public/roots.json matches its sources")
        return
    OUT.write_text(text, encoding="utf-8")
    data = json.loads(text)
    print(f"{sum(len(s['roots']) for s in data['shelves'])} roots, {len(data['endings'])} endings, {len(text.encode()) // 1024} KB")


if __name__ == "__main__":
    main(sys.argv[1:])
