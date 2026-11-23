"""Apply a picks file to the topic manifests (avoids shell quoting of long descriptions).

Usage: python -I pick_file.py CANDS_DIR PICKS.txt
Lines (fields separated by " | "):
  #H topic | header text
  topic | TAG | idx | name.jpg | what it shows              (candidate idx from TAG_cands.json)
  topic | title | name.jpg | File:Commons title | what it shows
  topic | url | name.jpg | image url | page url | licence | author | date | what it shows
  topic | drop | name.jpg                                    (remove an item from the manifest)
Blank lines and lines starting with "# " are ignored.
"""
import json
import sys
from pathlib import Path

MAN = Path(__file__).resolve().parent / "manifests"


def load(topic):
    mp = MAN / f"{topic}.json"
    return json.loads(mp.read_text(encoding="utf-8")) if mp.exists() else {"header": "", "items": []}


def main():
    cdir = Path(sys.argv[1])
    MAN.mkdir(exist_ok=True)
    mans, cache = {}, {}
    for raw in Path(sys.argv[2]).read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("# "):
            continue
        if line.startswith("#H "):
            topic, header = [s.strip() for s in line[3:].split(" | ", 1)]
            mans.setdefault(topic, load(topic))["header"] = header
            continue
        parts = [s.strip() for s in line.split(" | ")]
        topic, kind = parts[0], parts[1]
        man = mans.setdefault(topic, load(topic))
        if kind == "drop":
            man["items"] = [it for it in man["items"] if it["name"] != parts[2]]
            continue
        if kind == "url":
            name, url, page, lic, author, date = parts[2:8]
            item = {"name": name, "url": url, "page": page, "licence": lic, "author": author, "date": date,
                    "shows": " | ".join(parts[8:])}
        elif kind == "title":
            name, title = parts[2:4]
            item = {"name": name, "title": title, "shows": " | ".join(parts[4:])}
        else:
            if kind not in cache:
                cache[kind] = json.loads((cdir / f"{kind}_cands.json").read_text(encoding="utf-8"))
            c = cache[kind][int(parts[2])]
            name, shows = parts[3], " | ".join(parts[4:])
            if c.get("direct"):
                item = {"name": name, "url": c["url"], "page": c.get("page") or c["url"], "licence": c.get("lic", ""),
                        "author": c.get("artist", ""), "date": c.get("date", ""),
                        "src_title": c.get("title", "") + (" (" + c["acc"] + ")" if c.get("acc") else ""), "shows": shows}
            else:
                item = {"name": name, "title": c["title"], "shows": shows}
        man["items"] = [it for it in man["items"] if it["name"] != name] + [item]
    for topic, man in mans.items():
        man["items"].sort(key=lambda it: it["name"])
        (MAN / f"{topic}.json").write_text(json.dumps(man, indent=1, ensure_ascii=False), encoding="utf-8")
        print(topic, len(man["items"]), "items")


if __name__ == "__main__":
    main()
