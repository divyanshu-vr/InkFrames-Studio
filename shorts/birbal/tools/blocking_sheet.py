"""Contact sheet of blocking stills for the user's approval.
Usage: python -I shorts/birbal/tools/blocking_sheet.py OUT.jpg COLS "label|path" "label|path" ...
Each still is drawn at its own size (they should all be the same size) with its label on a strip above it."""
import sys
from PIL import Image, ImageDraw, ImageFont

def font(size):
    for name in ("C:/Windows/Fonts/segoeuib.ttf", "C:/Windows/Fonts/arialbd.ttf"):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            pass
    return ImageFont.load_default()

def main():
    out, cols, items = sys.argv[1], int(sys.argv[2]), [a.split("|", 1) for a in sys.argv[3:]]
    ims = [(lab, Image.open(p).convert("RGB")) for lab, p in items]
    w, h = ims[0][1].size
    pad, strip = 16, 64
    rows = (len(ims) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * (w + pad) + pad, rows * (h + strip + pad) + pad), "#15131a")
    d, f = ImageDraw.Draw(sheet), font(30)
    for i, (lab, im) in enumerate(ims):
        x, y = pad + (i % cols) * (w + pad), pad + (i // cols) * (h + strip + pad)
        d.text((x + 4, y + 12), lab, fill="#f2e6c8", font=f)
        if im.size != (w, h):
            im = im.resize((w, h), Image.LANCZOS)
        sheet.paste(im, (x, y + strip))
    sheet.save(out, quality=90)
    print("wrote", out, sheet.size)

main()
