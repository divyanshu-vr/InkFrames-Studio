"""Search open-access museum APIs (Cleveland Museum of Art, The Met) and build a numbered candidate sheet.

Usage:
  python -I museum_search.py OUT_DIR TAG "cma:query" "met:query" ...
     optional count prefix: "12:cma:tuti-nama night"
Writes OUT_DIR/TAG_cands.json and OUT_DIR/TAG_cands.jpg in the same shape commons_search.py uses,
but each candidate carries a direct image url + page + licence (pick.py turns those into url items).
Only CC0 / public-domain images are listed.
"""
import io
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) RefCollector/1.0"


def get(url, tries=4):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "*/*"})
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.read()
        except Exception:
            if i == tries - 1:
                raise
            time.sleep(3.0 * (i + 1))


def cma(q, limit):
    p = {"q": q, "has_image": "1", "cc0": "1", "limit": str(limit)}
    d = json.loads(get("https://openaccess-api.clevelandart.org/api/artworks/?" + urllib.parse.urlencode(p)))
    out = []
    for a in d.get("data", []):
        im = a.get("images") or {}
        web = (im.get("web") or {}).get("url")
        big = (im.get("print") or {}).get("url") or web
        if not web:
            continue
        out.append({
            "title": a.get("title", "")[:160], "thumb": web, "url": big, "page": a.get("url"),
            "w": int((im.get("print") or im.get("web") or {}).get("width") or 0),
            "h": int((im.get("print") or im.get("web") or {}).get("height") or 0),
            "lic": "CC0 (Cleveland Museum of Art Open Access)",
            "artist": "; ".join(c.get("description", "") for c in a.get("creators", []))[:120],
            "date": a.get("creation_date", ""), "desc": (a.get("culture") or [""])[0] + " | " + (a.get("technique") or ""),
            "acc": a.get("accession_number", ""), "q": "cma:" + q, "direct": True,
        })
    return out


def met(q, limit, dept=""):
    p = {"q": q, "hasImages": "true"}
    if dept:
        p["departmentId"] = dept  # 14 = Islamic Art, 6 = Asian Art
    d = json.loads(get("https://collectionapi.metmuseum.org/public/collection/v1/search?" + urllib.parse.urlencode(p)))
    out = []
    for oid in (d.get("objectIDs") or [])[: limit * 2]:
        try:
            a = json.loads(get(f"https://collectionapi.metmuseum.org/public/collection/v1/objects/{oid}"))
        except Exception:
            continue
        if not a.get("isPublicDomain") or not a.get("primaryImage"):
            continue
        out.append({
            "title": a.get("title", "")[:160], "thumb": a.get("primaryImageSmall") or a["primaryImage"],
            "url": a["primaryImage"], "page": a.get("objectURL"), "w": 0, "h": 0,
            "lic": "CC0 (The Met Open Access)", "artist": a.get("artistDisplayName", "")[:120],
            "date": a.get("objectDate", ""), "desc": (a.get("culture") or a.get("country") or "") + " | " + (a.get("medium") or ""),
            "acc": a.get("accessionNumber", ""), "q": "met:" + q, "direct": True,
        })
        if len(out) >= limit:
            break
        time.sleep(0.15)
    return out


def ov(q, limit):
    """Openverse (aggregated CC / public-domain photos from Flickr, Wikimedia, museums)."""
    p = {"q": q, "page_size": str(limit)}
    d = json.loads(get("https://api.openverse.org/v1/images/?" + urllib.parse.urlencode(p)))
    out = []
    for a in d.get("results", []):
        lic = (a.get("license") or "").upper()
        lic = {"CC0": "CC0", "PDM": "Public Domain Mark"}.get(lic, "CC " + lic + " " + (a.get("license_version") or ""))
        out.append({
            "title": (a.get("title") or "")[:160], "thumb": a.get("thumbnail") or a.get("url"), "url": a.get("url"),
            "page": a.get("foreign_landing_url"), "w": a.get("width") or 0, "h": a.get("height") or 0,
            "lic": lic.strip() + " (via Openverse, source: " + (a.get("source") or "") + ")",
            "artist": (a.get("creator") or "")[:120], "date": "", "desc": a.get("source") or "",
            "acc": "", "q": "ov:" + q, "direct": True,
        })
    time.sleep(1.2)
    return out


def main():
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    out_dir = Path(sys.argv[1])
    tag = sys.argv[2]
    out_dir.mkdir(parents=True, exist_ok=True)
    seen, cands = set(), []
    for q in sys.argv[3:]:
        lim = 12
        m = re.match(r"^(\d+):(.*)$", q)
        if m:
            lim, q = int(m.group(1)), m.group(2)
        src, _, query = q.partition(":")
        try:
            res = cma(query, lim) if src == "cma" else ov(query, lim) if src == "ov" else met(query, lim, src[3:])
        except Exception as e:
            print("ERR", q, repr(e)[:160])
            continue
        for c in res:
            if c["url"] not in seen:
                seen.add(c["url"])
                cands.append(c)
    (out_dir / f"{tag}_cands.json").write_text(json.dumps(cands, indent=1, ensure_ascii=False), encoding="utf-8")
    cols, cw, ch = 8, 230, 230
    rows = (len(cands) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * cw, max(1, rows) * (ch + 16)), (24, 24, 28))
    dr = ImageDraw.Draw(sheet)
    try:
        font = ImageFont.truetype("arialbd.ttf", 15)
    except Exception:
        font = ImageFont.load_default()
    for i, c in enumerate(cands):
        try:
            im = Image.open(io.BytesIO(get(c["thumb"]))).convert("RGB")
            im.thumbnail((cw - 6, ch - 6))
            sheet.paste(im, ((i % cols) * cw + (cw - im.width) // 2, (i // cols) * (ch + 16) + 16))
        except Exception:
            pass
        dr.text(((i % cols) * cw + 4, (i // cols) * (ch + 16)), f"{i}", fill=(255, 230, 90), font=font)
    sheet.save(out_dir / f"{tag}_cands.jpg", quality=82)
    for i, c in enumerate(cands):
        print(f"{i:3d} [{c['q'][:22]}] {c['title'][:80]} | {c['date'][:22]} | {c['acc']} | {c['desc'][:50]}")


if __name__ == "__main__":
    main()
