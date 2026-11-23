"""Rename reference files / rewrite their notes without re-downloading.

Usage: python -I patch_manifest.py PATCHES.txt     then re-run fetch_refs.py <topics> to rebuild SOURCES.md
Lines (fields separated by " | "):
  topic | rename | old_name.jpg | new_name.jpg
  topic | shows | name.jpg | new description text
"""
import json
import sys
from pathlib import Path

TOOLS = Path(__file__).resolve().parent
MAN = TOOLS / "manifests"
REFS = TOOLS.parent / "refs"


def main():
    for raw in Path(sys.argv[1]).read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        parts = [s.strip() for s in line.split(" | ")]
        topic, kind = parts[0], parts[1]
        mp, tp = MAN / f"{topic}.json", MAN / f"{topic}.meta.json"
        man = json.loads(mp.read_text(encoding="utf-8"))
        meta = json.loads(tp.read_text(encoding="utf-8"))
        if kind == "rename":
            old, new = parts[2], parts[3]
            for it in man["items"]:
                if it["name"] == old:
                    it["name"] = new
            if old in meta:
                meta[new] = meta.pop(old)
            src = REFS / topic / old
            if src.exists():
                src.rename(REFS / topic / new)
            print("renamed", old, "->", new)
        elif kind == "shows":
            name, text = parts[2], " | ".join(parts[3:])
            hit = False
            for it in man["items"]:
                if it["name"] == name:
                    it["shows"] = text
                    hit = True
            print("shows  ", name, "ok" if hit else "NOT FOUND")
        man["items"].sort(key=lambda it: it["name"])
        mp.write_text(json.dumps(man, indent=1, ensure_ascii=False), encoding="utf-8")
        tp.write_text(json.dumps(meta, indent=1, ensure_ascii=False), encoding="utf-8")


if __name__ == "__main__":
    main()
