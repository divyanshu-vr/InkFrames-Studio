"""Append picked candidates (from commons_search.py output) to a topic manifest.

Usage: python -I pick.py CANDS_DIR TOPIC "HEADER" TAG "idx|name.jpg|what it shows" ...
       (TAG = the commons_search tag whose TAG_cands.json holds the candidates)
A pick line starting with "url|" adds a non-Commons item:
       "url|name.jpg|image_url|page_url|licence|author|date|what it shows"
"""
import json
import sys
from pathlib import Path

MAN = Path(__file__).resolve().parent / "manifests"


def main():
    cdir, topic, header, tag = Path(sys.argv[1]), sys.argv[2], sys.argv[3], sys.argv[4]
    picks = sys.argv[5:]
    MAN.mkdir(exist_ok=True)
    mp = MAN / f"{topic}.json"
    man = json.loads(mp.read_text(encoding="utf-8")) if mp.exists() else {"header": header, "items": []}
    if header:
        man["header"] = header
    cands = []
    cp = cdir / f"{tag}_cands.json"
    if cp.exists():
        cands = json.loads(cp.read_text(encoding="utf-8"))
    names = {it["name"]: i for i, it in enumerate(man["items"])}
    for p in picks:
        parts = p.split("|")
        if parts[0] == "url":
            _, name, url, page, lic, author, date, shows = parts[:8]
            item = {"name": name, "url": url, "page": page, "licence": lic, "author": author, "date": date, "shows": shows}
        elif parts[0] == "title":
            _, name, title, shows = parts[:4]
            item = {"name": name, "title": title, "shows": shows}
        else:
            idx, name, shows = int(parts[0]), parts[1], "|".join(parts[2:])
            c = cands[idx]
            if c.get("direct"):
                item = {"name": name, "url": c["url"], "page": c.get("page") or c["url"], "licence": c.get("lic", ""),
                        "author": c.get("artist", ""), "date": c.get("date", ""),
                        "src_title": (c.get("title", "") + (" (" + c["acc"] + ")" if c.get("acc") else "")), "shows": shows}
            else:
                item = {"name": name, "title": c["title"], "shows": shows}
        if name in names:
            man["items"][names[name]] = item
        else:
            names[name] = len(man["items"])
            man["items"].append(item)
    man["items"].sort(key=lambda it: it["name"])
    mp.write_text(json.dumps(man, indent=1, ensure_ascii=False), encoding="utf-8")
    print(topic, len(man["items"]), "items")


if __name__ == "__main__":
    main()
