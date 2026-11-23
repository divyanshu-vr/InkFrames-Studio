# Storyboard sheets for the Mysore rockets short: one panel per shot (shots.py), with period references + our look.
# usage (from the project root): .venv/Scripts/python.exe -I shorts/rockets/tools/storyboard.py
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.getcwd()
ns = {}
exec(open(os.path.join(ROOT, "shorts/rockets/tools/shots.py"), encoding="utf-8").read(), ns)
SHOTS = ns["SHOTS"]
OUT = os.path.join(ROOT, "shorts/rockets/storyboard")
os.makedirs(OUT, exist_ok=True)

F = lambda s, b=False: ImageFont.truetype("C:/Windows/Fonts/segoeuib.ttf" if b else "C:/Windows/Fonts/segoeui.ttf", s)
fH, fL, fB, fS = F(26, True), F(23, True), F(20), F(19, True)
PW, IH, COLS, ROWS = 600, 520, 3, 3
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
    # measure text first so every panel on a page can share the tallest height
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
    if refs:
        w = PW // len(refs)
        for i, r in enumerate(refs):
            P.paste(cover(os.path.join(ROOT, r), w - (2 if i < len(refs) - 1 else 0), IH), (i * w, 48))
            tag = "OUR ENGINE" if r.startswith("out/") else "period ref"
            d.rectangle((i * w + 6, 48 + IH - 30, i * w + 6 + d.textlength(tag, font=fS) + 12, 48 + IH - 6), fill=(0, 0, 0))
            d.text((i * w + 12, 48 + IH - 30), tag, font=fS, fill=(255, 120, 90) if tag == "OUR ENGINE" else (200, 200, 200))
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

def look_key():
    items = [("out/tughlaq/backgrounds/hall.jpg", "OUR 3D WORLD (Tughlaq court)"),
             ("out/tughlaq/backgrounds/village.jpg", "OUR 3D WORLD (Tughlaq village)"),
             ("out/colachel/lab/f_proc_wide.jpg", "OUR SHIP + OCEAN (Colachel lab)"),
             ("out/colachel/lab/f_storm_wide.jpg", "OUR NIGHT-STORM SEA")]
    w, h = 450, 800
    S = Image.new("RGB", (len(items) * w + 300 * 2 + 40, h + 120), BG); d = ImageDraw.Draw(S)
    d.text((16, 16), "THE LOOK: bean-head 2D cards inside our painted 3D world (what the period refs get turned into)", font=F(30, True), fill=INK)
    x = 10
    for p, cap in items:
        if os.path.exists(os.path.join(ROOT, p)):
            S.paste(cover(os.path.join(ROOT, p), w - 10, h), (x, 70)); d.text((x + 8, 70 + h + 8), cap, font=fS, fill=GOLD)
        x += w
    cast = os.path.join(ROOT, "out/tughlaq/characters/cast_page1.png")
    if os.path.exists(cast):
        S.paste(cover(cast, 590, h), (x, 70)); d.text((x + 8, 70 + h + 8), "OUR CHARACTER STYLE (Tughlaq cast)", font=fS, fill=GOLD)
    S.save(os.path.join(OUT, "storyboard_0_look.jpg"), quality=88); print("wrote look key", S.size)

look_key()
page(SHOTS[:9], "storyboard_1_shots01-09.jpg", "MYSORE ROCKETS \u2014 storyboard 1/2 (0-38 s): hook \u2192 doubters \u2192 battle \u2192 \u201cWait, what?\u201d")
page(SHOTS[9:], "storyboard_2_shots10-18.jpg", "MYSORE ROCKETS \u2014 storyboard 2/2 (35-75 s): \u201cYou see,\u201d \u2192 cooker \u2192 England \u2192 Fort McHenry \u2192 Diwali callback")
