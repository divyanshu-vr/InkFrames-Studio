"""Download picked reference images into shorts/birbal/refs/<topic>/ and write SOURCES.md.

Usage:  python -I fetch_refs.py <topic> [<topic> ...]
Reads tools/manifests/<topic>.json:
  {"header": "...", "items": [
     {"name": "fs_01_x.jpg", "title": "File:... (Commons)", "shows": "..."},
     {"name": "x_copyright.jpg", "url": "https://...", "page": "https://...", "licence": "...",
      "author": "...", "date": "...", "shows": "..."} ]}
Commons files are fetched as scaled renders (long side <= ~2000 px) and re-encoded as JPEG.
Metadata is cached in tools/manifests/<topic>.meta.json so SOURCES.md can be rebuilt offline.
"""
import io
import json
import re
import subprocess
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

from PIL import Image

Image.MAX_IMAGE_PIXELS = 400_000_000
UA = "RefCollector/1.0 (image reference research script; python-urllib)"
BROWSER_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36"
API = "https://commons.wikimedia.org/w/api.php"
ROOT = Path(__file__).resolve().parent.parent
REFS = ROOT / "refs"
MAN = Path(__file__).resolve().parent / "manifests"
STEPS = [1920, 1280, 960, 500]
MAXSIDE = 2000


def get(url, tries=6, ua=UA):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": ua, "Accept": "*/*"})
            with urllib.request.urlopen(req, timeout=90) as r:
                return r.read()
        except Exception:
            if i == tries - 1:
                raise
            time.sleep(4.0 * (i + 1))


def strip(html):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", html or "")).strip()


def commons_info(title, width=None):
    p = {"action": "query", "format": "json", "titles": title, "prop": "imageinfo",
         "iiprop": "url|size|mime|extmetadata", "redirects": "1"}
    if width:
        p["iiurlwidth"] = str(width)
    d = json.loads(get(API + "?" + urllib.parse.urlencode(p)))
    pg = next(iter(d["query"]["pages"].values()))
    if "imageinfo" not in pg:
        raise RuntimeError("no imageinfo for " + title)
    return pg["title"], pg["imageinfo"][0]


def save_jpeg(data, dest):
    im = Image.open(io.BytesIO(data))
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA")
        bg = Image.new("RGB", im.size, (255, 255, 255))
        bg.paste(im, mask=im.split()[-1])
        im = bg
    else:
        im = im.convert("RGB")
    if max(im.size) > MAXSIDE:
        im.thumbnail((MAXSIDE, MAXSIDE), Image.LANCZOS)
    im.save(dest, "JPEG", quality=88, optimize=True)
    return im.size


def fetch_item(it, dest):
    if "title" in it:
        title, ii = commons_info(it["title"])
        w, h = ii["width"], ii["height"]
        url = ii["url"]
        if max(w, h) > MAXSIDE or ii.get("mime") not in ("image/jpeg", "image/png"):
            for s in STEPS:
                if s < w and s * max(w, h) / w <= MAXSIDE * 1.02:
                    _, ii2 = commons_info(it["title"], s)
                    url = ii2.get("thumburl", url)
                    break
        try:
            saved = save_jpeg(get(url, tries=3), dest)
        except Exception:
            # small originals are throttled harder than standard-size renders: fall back to a standard step
            alt = None
            for s in STEPS + [330]:
                if s < w:
                    _, ii2 = commons_info(it["title"], s)
                    alt = ii2.get("thumburl")
                    break
            if not alt:
                raise
            time.sleep(3)
            saved = save_jpeg(get(alt), dest)
        em = ii.get("extmetadata", {})
        return {
            "page": ii.get("descriptionurl"), "title": title,
            "licence": strip(em.get("LicenseShortName", {}).get("value")),
            "licence_url": strip(em.get("LicenseUrl", {}).get("value")),
            "author": strip(em.get("Artist", {}).get("value"))[:200],
            "date": strip(em.get("DateTimeOriginal", {}).get("value"))[:80],
            "credit": strip(em.get("Credit", {}).get("value"))[:300],
            "orig": f"{w}x{h}", "saved": f"{saved[0]}x{saved[1]}",
        }
    try:
        data = get(it["url"], tries=1, ua="Mozilla/5.0 RefCollector/1.0")
        Image.open(io.BytesIO(data))
    except Exception:
        # some museum CDNs refuse python-urllib; curl with a plain client string gets through
        data = subprocess.run(["curl", "-sL", "-m", "180", "--retry", "2", "-A", "Mozilla/5.0 RefCollector/1.0", it["url"]],
                              capture_output=True, check=True).stdout
    im0 = Image.open(io.BytesIO(data))
    w, h = im0.size
    saved = save_jpeg(data, dest)
    return {"page": it.get("page", it["url"]), "title": it.get("src_title", ""),
            "licence": it.get("licence", "unknown"), "licence_url": "",
            "author": it.get("author", ""), "date": it.get("date", ""),
            "credit": it.get("credit", ""), "orig": f"{w}x{h}", "saved": f"{saved[0]}x{saved[1]}"}


def do_topic(topic):
    man = json.loads((MAN / f"{topic}.json").read_text(encoding="utf-8"))
    metap = MAN / f"{topic}.meta.json"
    meta = json.loads(metap.read_text(encoding="utf-8")) if metap.exists() else {}
    out = REFS / topic
    out.mkdir(parents=True, exist_ok=True)
    for it in man["items"]:
        name = it["name"]
        dest = out / name
        if dest.exists() and name in meta:
            continue
        try:
            meta[name] = fetch_item(it, dest)
            print("ok ", name, meta[name]["saved"], meta[name]["licence"])
        except Exception as e:
            print("ERR", name, repr(e)[:200])
        metap.write_text(json.dumps(meta, indent=1, ensure_ascii=False), encoding="utf-8")
        time.sleep(1.2)
    lines = [f"# Reference images: {topic} ({man.get('header', '')})", "",
             "Reference only, not for direct use in the video. Wikimedia Commons unless noted; downloaded 2026-11-13.",
             "Credit CC BY / CC BY-SA images if any pixels are reused; public-domain and CC0 images need no credit.",
             "Files are re-encoded JPEGs (long side <= 2000 px) of the linked originals. `_sheet.jpg` is the contact sheet.",
             "Tags in notes: **D** documented / period source, **R** our reconstruction, **L** later than the scene. "
             "`_copyright` in a file name = modern copyrighted image, look only, never in the video.", ""]
    n = 0
    for it in man["items"]:
        name = it["name"]
        m = meta.get(name)
        if not m or not (out / name).exists():
            continue
        n += 1
        lines += [f"## {name}", "", f"- **Shows:** {it.get('shows', '')}", f"- **Page:** {m['page']}"]
        if m.get("title"):
            lines.append(f"- **Title:** {m['title']}")
        lic = m["licence"] + (f" ({m['licence_url']})" if m.get("licence_url") else "")
        lines.append(f"- **Licence:** {lic}")
        if m.get("author"):
            lines.append(f"- **Author/artist:** {m['author']}")
        if m.get("date"):
            lines.append("- **Date:** " + re.sub(r"date QS:.*$", "", m["date"]))
        if m.get("credit") and m["credit"].lower() != "own work":
            lines.append(f"- **Credit/source:** {m['credit']}")
        lines += [f"- **Original size:** {m['orig']} px; saved {m['saved']}", ""]
    (out / "SOURCES.md").write_text("\n".join(lines), encoding="utf-8")
    print(topic, "->", n, "files")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    for t in sys.argv[1:]:
        do_topic(t)
