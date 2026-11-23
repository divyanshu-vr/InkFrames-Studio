"""Bigger look at a few candidates before picking.

Usage: python -I peek.py CANDS_DIR TAG OUT.jpg idx [idx ...]     (tile 620 px, 3 columns)
"""
import io
import json
import sys
import time
import urllib.request
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

UA = "RefCollector/1.0 (image reference research script; python-urllib)"


def get(url, tries=5):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.read()
        except Exception:
            if i == tries - 1:
                raise
            time.sleep(5.0 * (i + 1))


def main():
    cdir, tag, out = Path(sys.argv[1]), sys.argv[2], sys.argv[3]
    idxs = [int(x) for x in sys.argv[4:]]
    cands = json.loads((cdir / f"{tag}_cands.json").read_text(encoding="utf-8"))
    cols, t = 3, 620
    rows = (len(idxs) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * t, rows * (t + 20)), (24, 24, 28))
    dr = ImageDraw.Draw(sheet)
    try:
        font = ImageFont.truetype("arialbd.ttf", 16)
    except Exception:
        font = ImageFont.load_default()
    for n, i in enumerate(idxs):
        c = cands[i]
        url = c["thumb"]
        if not c.get("direct"):
            url = url.replace("/330px-", "/960px-")
        try:
            im = Image.open(io.BytesIO(get(url))).convert("RGB")
            im.thumbnail((t - 8, t - 8), Image.LANCZOS)
            sheet.paste(im, ((n % cols) * t + (t - im.width) // 2, (n // cols) * (t + 20) + 20))
        except Exception as e:
            print("ERR", i, repr(e)[:120])
        dr.text(((n % cols) * t + 4, (n // cols) * (t + 20)), f"{i}  {c['title'][:60]}", fill=(255, 230, 90), font=font)
        time.sleep(0.5)
    sheet.save(out, quality=85)
    print("saved", out)


if __name__ == "__main__":
    main()
