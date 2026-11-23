"""Search Wikimedia Commons (File namespace) and build a numbered candidate sheet.

Usage:
  python -I commons_search.py OUT_DIR TAG "query one" "query two" ...
Writes OUT_DIR/TAG_cands.json (title, url, size, licence, artist, date) and
OUT_DIR/TAG_cands.jpg (numbered thumbnail sheet) so candidates can be eyeballed
before anything is saved into the refs folders.
"""
import io, json, re, sys, time, urllib.parse, urllib.request
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

UA = "RefCollector/1.0 (image reference research script; python-urllib)"
API = "https://commons.wikimedia.org/w/api.php"


def get(url, tries=4):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=40) as r:
                return r.read()
        except Exception as e:  # noqa
            if i == tries - 1:
                raise
            time.sleep(6.0 * (i + 1))


def strip(html):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", html or "")).strip()


def search(q, limit=24):
    if q.startswith("cat:"):
        # category members: "cat:Akbarnama (V&A)"
        p = {
            "action": "query", "format": "json", "generator": "categorymembers",
            "gcmtitle": "Category:" + q[4:], "gcmtype": "file", "gcmlimit": str(limit),
            "prop": "imageinfo", "iiprop": "url|size|mime|extmetadata", "iiurlwidth": "330",
        }
    else:
        p = {
            "action": "query", "format": "json", "generator": "search",
            "gsrsearch": q, "gsrnamespace": "6", "gsrlimit": str(limit),
            "prop": "imageinfo", "iiprop": "url|size|mime|extmetadata", "iiurlwidth": "330",
        }
    d = json.loads(get(API + "?" + urllib.parse.urlencode(p)))
    out = []
    pages = d.get("query", {}).get("pages", {})
    for pg in sorted(pages.values(), key=lambda x: x.get("index", 0)):
        ii = (pg.get("imageinfo") or [{}])[0]
        if not ii.get("mime", "").startswith("image/") or ii.get("mime") in ("image/svg+xml", "image/gif"):
            continue
        em = ii.get("extmetadata", {})
        out.append({
            "title": pg["title"], "thumb": ii.get("thumburl"), "w": ii.get("width"), "h": ii.get("height"),
            "lic": strip(em.get("LicenseShortName", {}).get("value")),
            "artist": strip(em.get("Artist", {}).get("value"))[:80],
            "date": strip(em.get("DateTimeOriginal", {}).get("value"))[:40],
            "desc": strip(em.get("ImageDescription", {}).get("value"))[:160],
            "q": q,
        })
    return out


def main():
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    out_dir = Path(sys.argv[1]); tag = sys.argv[2]; queries = sys.argv[3:]
    out_dir.mkdir(parents=True, exist_ok=True)
    seen, cands = set(), []
    for q in queries:
        lim = 24
        m = re.match(r"^(\d+):(.*)$", q)
        if m:
            lim, q = int(m.group(1)), m.group(2)
        try:
            for c in search(q, lim):
                if c["title"] not in seen and min(c["w"] or 0, c["h"] or 0) >= 500:
                    seen.add(c["title"]); cands.append(c)
        except Exception as e:
            print("ERR", q, e)
        time.sleep(7.0)
    (out_dir / f"{tag}_cands.json").write_text(json.dumps(cands, indent=1, ensure_ascii=False), encoding="utf-8")
    # sheet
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
            x = (i % cols) * cw + (cw - im.width) // 2
            y = (i // cols) * (ch + 16) + 16
            sheet.paste(im, (x, y))
        except Exception as e:
            pass
        dr.text(((i % cols) * cw + 4, (i // cols) * (ch + 16)), f"{i}", fill=(255, 230, 90), font=font)
        time.sleep(0.05)
    sheet.save(out_dir / f"{tag}_cands.jpg", quality=82)
    for i, c in enumerate(cands):
        print(f"{i:3d} {c['title'][5:90]} | {c['w']}x{c['h']} | {c['lic']} | {c['date']}")


if __name__ == "__main__":
    main()
