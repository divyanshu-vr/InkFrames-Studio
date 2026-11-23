# Storyboard sheets for "Birbal's Khichdi": one panel per shot (shots.py), with period references.
# usage (from the project root): .venv/Scripts/python.exe -I shorts/birbal/tools/storyboard.py
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.getcwd()
ns = {}
exec(open(os.path.join(ROOT, "shorts/birbal/tools/shots.py"), encoding="utf-8").read(), ns)
SHOTS = ns["SHOTS"]
OUT = os.path.join(ROOT, "shorts/birbal/storyboard")
os.makedirs(OUT, exist_ok=True)

F = lambda s, b=False: ImageFont.truetype("C:/Windows/Fonts/segoeuib.ttf" if b else "C:/Windows/Fonts/segoeui.ttf", s)
fH, fL, fB, fS = F(26, True), F(23, True), F(20), F(19, True)
PW, IH, COLS = 600, 440, 3
BG, INK, GOLD, SUB = (18, 16, 26), (240, 236, 228), (255, 205, 90), (150, 190, 255)

def cover(path, w, h):
    im = Image.open(path).convert("RGB")
    s = max(w / im.width, h / im.height)
    im = im.resize((max(w, int(im.width * s + 0.5)), max(h, int(im.height * s + 0.5))), Image.LANCZOS)
    x, y = (im.width - w) // 2, (im.height - h) // 2
    return im.crop((x, y, x + w, y + h))

def wrap(d, text, font, width):
    out = []
    for para in text.split("\n"):
        line = ""
        for word in para.split():
            t = (line + " " + word).strip()
            if d.textlength(t, font=font) <= width: line = t
            else: out.append(line); line = word
        out.append(line)
    return out

def panel(s):
    tmp = ImageDraw.Draw(Image.new("RGB", (10, 10)))
    blocks = [(wrap(tmp, "\u201c" + s["line"] + "\u201d", fL, PW - 36), fL, GOLD, 30),
              (wrap(tmp, "PICTURE  " + s["pic"], fB, PW - 36), fB, INK, 27),
              (wrap(tmp, "CAMERA  " + s["cam"], fB, PW - 36), fB, SUB, 27)]
    th = sum(len(l) * lh + 14 for l, _, _, lh in blocks) + 20
    P = Image.new("RGB", (PW, 48 + IH + th), (30, 27, 40)); d = ImageDraw.Draw(P)
    d.rectangle((0, 0, PW, 48), fill=(52, 40, 70))
    d.text((14, 8), f"{s['n']:02d}", font=fH, fill=GOLD)
    d.text((62, 12), f"{s['t']} s  \u00b7  {s['set']}", font=fS, fill=INK)
    refs = [r for r in s["refs"] if os.path.exists(os.path.join(ROOT, r))]
    missing = [r for r in s["refs"] if r not in refs]
    if missing: print("  missing ref:", missing)
    if refs:
        w = PW // len(refs)
        for i, r in enumerate(refs):
            P.paste(cover(os.path.join(ROOT, r), w - (2 if i < len(refs) - 1 else 0), IH), (i * w, 48))
            tag = "reference"
            d.rectangle((i * w + 6, 48 + IH - 30, i * w + 6 + d.textlength(tag, font=fS) + 12, 48 + IH - 6), fill=(0, 0, 0))
            d.text((i * w + 12, 48 + IH - 30), tag, font=fS, fill=(200, 200, 200))
    y = 48 + IH + 12
    for lines, font, col, lh in blocks:
        for ln in lines:
            d.text((18, y), ln, font=font, fill=col); y += lh
        y += 14
    return P

def page(shots, name, title):
    ps = [panel(s) for s in shots]
    rows = [ps[i:i + COLS] for i in range(0, len(ps), COLS)]
    rh = [max(p.height for p in r) for r in rows]
    W, H = COLS * PW + (COLS + 1) * 14, 90 + sum(rh) + (len(rows) + 1) * 14
    S = Image.new("RGB", (W, H), BG); d = ImageDraw.Draw(S)
    d.text((16, 22), title, font=F(34, True), fill=INK)
    y = 90
    for r, h in zip(rows, rh):
        x = 14
        for p in r:
            S.paste(p, (x, y)); x += PW + 14
        y += h + 14
    S.save(os.path.join(OUT, name), quality=88)
    print("wrote", name, S.size)

page(SHOTS[:6], "storyboard_1_shots01-06.jpg", "BIRBAL'S KHICHDI \u2014 storyboard 1/3 (0-24 s): the pot \u2192 the dare \u2192 the lake night \u2192 \u201cNo gold\u201d")
page(SHOTS[6:12], "storyboard_2_shots07-12.jpg", "BIRBAL'S KHICHDI \u2014 storyboard 2/3 (24-41 s): the empty cushion \u2192 still cooking \u2192 the emperor finds the pot")
page(SHOTS[12:], "storyboard_3_shots13-19.jpg", "BIRBAL'S KHICHDI \u2014 storyboard 3/3 (41-73 s): \u201cGive it time\u201d \u2192 \u201cWait, what?\u201d \u2192 the tiles \u2192 the laugh \u2192 today")
