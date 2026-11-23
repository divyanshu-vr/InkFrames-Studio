"""Contact sheet (_sheet.jpg) for each refs topic.  Usage: python -I make_sheets.py [topic ...]"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

Image.MAX_IMAGE_PIXELS = 400_000_000
REFS = Path(__file__).resolve().parent.parent / "refs"


def sheet(topic_dir, cols=4, cw=420, ch=420, lab=34):
    files = sorted(p for p in topic_dir.iterdir()
                   if p.suffix.lower() in (".jpg", ".jpeg", ".png") and not p.name.startswith("_"))
    if not files:
        return
    rows = (len(files) + cols - 1) // cols
    im = Image.new("RGB", (cols * cw, rows * (ch + lab)), (22, 22, 26))
    dr = ImageDraw.Draw(im)
    try:
        font = ImageFont.truetype("arial.ttf", 13)
    except Exception:
        font = ImageFont.load_default()
    for i, f in enumerate(files):
        t = Image.open(f).convert("RGB")
        t.thumbnail((cw - 10, ch - 10), Image.LANCZOS)
        x0, y0 = (i % cols) * cw, (i // cols) * (ch + lab)
        im.paste(t, (x0 + (cw - t.width) // 2, y0 + (ch - t.height) // 2))
        name = f.stem
        l1, l2 = name[:58], name[58:116]
        dr.text((x0 + 6, y0 + ch), l1, fill=(240, 232, 200), font=font)
        if l2:
            dr.text((x0 + 6, y0 + ch + 15), l2, fill=(240, 232, 200), font=font)
    im.save(topic_dir / "_sheet.jpg", quality=84)
    print(topic_dir.name, len(files), im.size)


if __name__ == "__main__":
    topics = sys.argv[1:] or [p.name for p in REFS.iterdir() if p.is_dir()]
    for t in topics:
        sheet(REFS / t)
