# Composition diagrams of the master frames for "Birbal's Khichdi" (VISUAL_PLAN.md section 3).
# Schematic only: flat shapes that show WHERE things sit in the 9:16 frame, not the final look.
# usage (from the project root): .venv/Scripts/python.exe -I shorts/birbal/tools/masters.py
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.getcwd()
OUT = os.path.join(ROOT, "shorts/birbal/storyboard")
os.makedirs(OUT, exist_ok=True)
F = lambda s, b=False: ImageFont.truetype("C:/Windows/Fonts/segoeuib.ttf" if b else "C:/Windows/Fonts/segoeui.ttf", s)
W, H = 400, 711
PLUM, SKIN, BAMBOO = (36, 23, 38), (242, 222, 196), (217, 178, 106)

def rgb(h): h = h.lstrip("#"); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
def X(p): return int(p * W)
def Y(p): return int(p * H)

class Frame:
    def __init__(self, top, bottom, split=1.0):
        self.im = Image.new("RGBA", (W, H)); d = ImageDraw.Draw(self.im)
        a, b = rgb(top), rgb(bottom); n = max(1, Y(split))
        for y in range(H):
            t = min(1, y / n); d.line((0, y, W, y), fill=tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3)) + (255,))
        self.d = d
    def over(self, fn):                      # draw translucent shapes
        lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); fn(ImageDraw.Draw(lay)); self.im = Image.alpha_composite(self.im, lay); self.d = ImageDraw.Draw(self.im)
    def rect(self, x0, y0, x1, y1, col): self.d.rectangle((X(x0), Y(y0), X(x1), Y(y1)), fill=rgb(col))
    def glow(self, cx, cy, r, col, a=90):
        c = rgb(col)
        for k in range(6, 0, -1):
            rr = r * W * k / 6
            self.over(lambda d, rr=rr, k=k: d.ellipse((X(cx) - rr, Y(cy) - rr, X(cx) + rr, Y(cy) + rr), fill=c + (int(a / k),)))
    def flame(self, cx, cy, s, glow=True):
        if glow: self.glow(cx, cy - 0.01, s * 3.2, "#ff8a2a", 70)
        w, h = s * W, s * W * 1.7; x, y = X(cx), Y(cy)
        self.d.polygon([(x, y - h), (x + w * 0.62, y - h * 0.25), (x + w * 0.45, y), (x - w * 0.45, y), (x - w * 0.62, y - h * 0.25)], fill=(255, 122, 32))
        self.d.polygon([(x, y - h * 0.62), (x + w * 0.3, y - h * 0.15), (x, y), (x - w * 0.3, y - h * 0.15)], fill=(255, 220, 110))
    def disc(self, cx, cy, r, col, outline=None):
        rr = r * W; self.d.ellipse((X(cx) - rr, Y(cy) - rr, X(cx) + rr, Y(cy) + rr), fill=rgb(col), outline=outline, width=3)
    def dot(self, cx, cy):                    # the lamp dot
        self.glow(cx, cy, 0.05, "#ffb347", 120); self.d.ellipse((X(cx) - 4, Y(cy) - 4, X(cx) + 4, Y(cy) + 4), fill=(255, 226, 150))
    def ridge(self, x0, x1, y0, y1, col):     # palace ridge with small domes
        c = rgb(col); self.d.rectangle((X(x0), Y(y0 + (y1 - y0) * 0.45), X(x1), Y(y1)), fill=c)
        n = 4
        for i in range(n):
            cx = x0 + (x1 - x0) * (i + 0.5) / n; w = (x1 - x0) / n * 0.5; top = y0 + (0.012 if i % 2 else 0)
            self.d.rectangle((X(cx - w / 2), Y(top + 0.018), X(cx + w / 2), Y(y1)), fill=c)
            self.d.pieslice((X(cx - w / 2), Y(top), X(cx + w / 2), Y(top + 0.036)), 180, 360, fill=c)
    def person(self, cx, hy, s=1.0, coat="#e9dcc0", hat=None, squat=False, face=1, helmet=None, plume=False, sit=False):
        r = 0.085 * W * s; x, y = X(cx), Y(hy); c = rgb(coat)
        bh = r * (1.7 if (squat or sit) else 4.2); bw = r * (2.3 if squat else 1.7)
        self.d.polygon([(x - bw * 0.55, y + r * 0.8), (x + bw * 0.55, y + r * 0.8), (x + bw, y + r * 0.8 + bh), (x - bw, y + r * 0.8 + bh)], fill=c, outline=PLUM)
        self.d.ellipse((x - r, y - r * 0.94, x + r, y + r * 0.94), fill=SKIN, outline=PLUM, width=max(2, int(3 * s)))
        if hat: self.d.pieslice((x - r * 1.15, y - r * 1.5, x + r * 1.15, y + r * 0.3), 180, 360, fill=rgb(hat), outline=PLUM)
        if helmet: self.d.pieslice((x - r * 1.1, y - r * 1.35, x + r * 1.1, y + r * 0.35), 180, 360, fill=rgb(helmet), outline=PLUM)
        if plume: self.d.line((x, y - r * 1.4, x + face * r * 0.5, y - r * 2.3), fill=(250, 250, 250), width=max(3, int(5 * s)))
        ex = x + face * r * 0.38; self.d.ellipse((ex - 2 * s - 1, y - 2 * s - 1, ex + 2 * s + 1, y + 2 * s + 1), fill=PLUM)
        mx = x + face * r * 0.3; self.d.line((mx - r * 0.3, y + r * 0.42, mx + r * 0.3, y + r * 0.42), fill=PLUM, width=max(2, int(3 * s)))  # moustache
    def cat(self, cx, cy, s=1.0):
        r = 0.035 * W * s; x, y = X(cx), Y(cy); c = (196, 140, 80)
        self.d.ellipse((x - r * 1.2, y, x + r * 1.2, y + r * 2.6), fill=c, outline=PLUM)
        self.d.ellipse((x - r, y - r * 1.5, x + r, y + r * 0.3), fill=c, outline=PLUM)
        self.d.polygon([(x - r, y - r * 1.1), (x - r * 0.9, y - r * 2.1), (x - r * 0.2, y - r * 1.4)], fill=c, outline=PLUM)
        self.d.polygon([(x + r, y - r * 1.1), (x + r * 0.9, y - r * 2.1), (x + r * 0.2, y - r * 1.4)], fill=c, outline=PLUM)
    def captions(self):
        self.over(lambda d: d.rectangle((X(0.08), Y(0.665), X(0.92), Y(0.745)), fill=(0, 0, 0, 120)))
        self.d.text((X(0.5), Y(0.705)), "captions", font=F(22, True), fill=(255, 255, 255), anchor="mm")
    def label(self, x, y, text, anchor="lm", col=(255, 255, 255)):
        f = F(15, True); px, py = X(x), Y(y)
        for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1), (1, 1)): self.d.text((px + dx, py + dy), text, font=f, fill=(0, 0, 0), anchor=anchor)
        self.d.text((px, py), text, font=f, fill=col, anchor=anchor)
    def tripod(self, apex=(0.5, 0.045), feet=((0.30, 0.64), (0.50, 0.665), (0.70, 0.64)), pot=(0.5, 0.14), col=BAMBOO):
        for fx, fy in feet: self.d.line((X(fx), Y(fy), X(apex[0]), Y(apex[1])), fill=col, width=7)
        self.d.line((X(apex[0]), Y(apex[1]), X(pot[0]), Y(pot[1])), fill=(60, 50, 45), width=3)
    def pot(self, cx=0.5, cy=0.14, r=0.16):
        self.disc(cx, cy, r, "#221b1c", outline=(70, 55, 50)); rr = r * W
        self.d.ellipse((X(cx) - rr * 0.8, Y(cy) - rr * 1.02, X(cx) + rr * 0.8, Y(cy) - rr * 0.72), fill=(52, 42, 42), outline=(90, 72, 66))

def tall(era="morning"):
    night = era == "blue"
    f = Frame("#3a2f63" if night else "#a9c8e6", "#8a6f9a" if night else "#e9eef2", 0.42)
    f.ridge(0.58, 1.0, 0.30, 0.42, "#5a4a78" if night else "#d2a195")
    f.rect(0, 0.40, 1, 0.64, "#5b4168" if night else "#b9583e")           # courtyard wall
    for i in range(5):                                                    # jali panel
        for j in range(4): f.d.rectangle((X(0.05) + i * 13, Y(0.44) + j * 13, X(0.05) + i * 13 + 8, Y(0.44) + j * 13 + 8), fill=rgb("#33234a" if night else "#7d3324"))
    f.rect(0, 0.64, 1, 1, "#3e2c4f" if night else "#93452f")              # ground
    f.d.rectangle((X(0.31), Y(0.56), X(0.46), Y(0.64)), fill=(120, 82, 52), outline=PLUM)   # woodpile
    for k in range(2): f.d.line((X(0.31), Y(0.585 + k * 0.027), X(0.46), Y(0.585 + k * 0.027)), fill=PLUM, width=2)
    f.cat(0.385, 0.515)
    f.tripod(); f.pot()
    if night: f.dot(0.82, 0.35)
    f.flame(0.54, 0.625, 0.030)
    f.person(0.78, 0.50, 1.0, coat="#e9dcc0", hat="#f1ead8", squat=True, face=-1)
    if night: f.person(0.15, 0.37, 1.0, coat="#c9952e", hat="#f3efe6", face=1, plume=True)
    f.captions()
    f.label(0.70, 0.14, "POT 12 %", "lm"); f.label(0.54, 0.655, "fire 60 %", "mm")
    f.label(0.385, 0.455, "cat", "mm"); f.label(0.78, 0.43, "Birbal", "mm")
    if night: f.label(0.82, 0.31, "lamp dot", "mm", (255, 220, 150)); f.label(0.17, 0.27, "the emperor", "mm")
    return f.im

def night():
    f = Frame("#0b1030", "#27336a", 0.38)
    f.glow(0.5, 0.14, 0.30, "#cfd8ff", 60); f.disc(0.5, 0.14, 0.16, "#f3f1e4")
    f.ridge(0.58, 1.0, 0.30, 0.40, "#141a3a")
    f.rect(0, 0.38, 1, 0.47, "#0a0f24")                                    # water
    f.over(lambda d: d.rectangle((0, Y(0.425), W, Y(0.47)), fill=(200, 210, 240, 40)))   # mist
    f.rect(0, 0.47, 1, 1, "#343a5c")                                       # moonlit sand
    f.d.line((X(0.80), Y(0.385), X(0.27), Y(0.435)), fill=(255, 200, 90), width=2)   # the gold thread
    f.dot(0.82, 0.35)
    f.person(0.20, 0.425, 0.62, coat="#0a0f24", hat="#cfc8b6", face=1, sit=True)
    f.over(lambda d: d.ellipse((X(0.08), Y(0.452), X(0.32), Y(0.475)), fill=(200, 215, 245, 110)))   # mist hides the waterline
    # the tiles: 100 at ten paces, 4 at two, 1 at one
    for i in range(10):
        for j in range(10):
            x0 = 0.08 + i * 0.084; y0 = 0.478 + j * 0.0042
            f.d.rectangle((X(x0), Y(y0), X(x0 + 0.078), Y(y0 + 0.0034)), fill=(92, 70, 74))
    for i in range(2):
        for j in range(2):
            x0 = 0.30 + i * 0.205; y0 = 0.532 + j * 0.017
            f.d.rectangle((X(x0), Y(y0), X(x0 + 0.195), Y(y0 + 0.014)), fill=(176, 104, 52))
    f.d.rectangle((X(0.375), Y(0.578), X(0.625), Y(0.606)), fill=(255, 150, 50))
    f.flame(0.50, 0.655, 0.050)
    f.person(0.27, 0.545, 0.50, coat="#7a3b34", hat="#b9b2a2", face=1)        # guard at one pace: toasty
    f.person(0.80, 0.495, 0.42, coat="#5a4a66", hat="#b9b2a2", face=-1)       # two paces
    f.person(0.93, 0.440, 0.34, coat="#3f4f86", hat="#b9b2a2", face=-1)       # ten paces: blue
    f.captions()
    f.label(0.70, 0.14, "MOON 12 %", "lm"); f.label(0.82, 0.31, "lamp dot", "mm", (255, 220, 150))
    f.label(0.20, 0.375, "the poor man", "mm"); f.label(0.64, 0.592, "1 tile", "lm"); f.label(0.29, 0.515, "4 tiles", "rm")
    f.label(0.45, 0.500, "100 tiles", "mm"); f.label(0.58, 0.64, "bonfire 60 %", "lm")
    return f.im

def today():
    f = Frame("#bcd3e6", "#e6edf2", 0.42)
    f.rect(0.55, 0.30, 1.0, 0.42, "#c9c4bd")                               # a neighbour's flat roof and water tank
    f.d.rectangle((X(0.78), Y(0.26), X(0.90), Y(0.30)), fill=(60, 60, 66))
    f.rect(0, 0.40, 1, 0.64, "#a8553f")
    for j in range(12): f.d.line((0, Y(0.40) + j * 14, W, Y(0.40) + j * 14), fill=(132, 62, 46), width=1)
    f.rect(0, 0.64, 1, 1, "#8f8a84")
    for x in (0.30, 0.50, 0.70): f.d.line((X(x), Y(0.66), X(x), Y(0.02)), fill=BAMBOO, width=7)   # scaffolding
    for y in (0.10, 0.26, 0.42, 0.56): f.d.line((X(0.24), Y(y), X(0.76), Y(y)), fill=BAMBOO, width=6)
    f.over(lambda d: d.polygon([(X(0.70), Y(0.02)), (W, Y(0.02)), (W, Y(0.30)), (X(0.70), Y(0.26))], fill=(60, 150, 90, 150)))   # green net
    f.d.line((X(0.5), Y(0.10), X(0.5), Y(0.14)), fill=(60, 50, 45), width=3); f.pot()
    f.d.rectangle((X(0.31), Y(0.56), X(0.46), Y(0.64)), fill=(190, 186, 176), outline=PLUM)   # cement bags
    f.cat(0.385, 0.515)
    f.d.rectangle((X(0.50), Y(0.60), X(0.58), Y(0.64)), fill=(70, 70, 78)); f.flame(0.54, 0.60, 0.016, glow=False)   # chai stove
    f.person(0.78, 0.50, 1.0, coat="#3f6fa8", helmet="#f2c21b", squat=True, face=-1)
    f.person(0.15, 0.37, 1.0, coat="#b83a7a", face=1)
    f.captions()
    f.d.rectangle((X(0.60), Y(0.585), X(0.98), Y(0.635)), fill=(244, 241, 234), outline=PLUM); f.d.text((X(0.79), Y(0.61)), "WORK IN PROGRESS", font=F(13, True), fill=(216, 52, 43), anchor="mm")
    f.label(0.70, 0.14, "still there", "lm"); f.label(0.78, 0.43, "contractor", "mm"); f.label(0.17, 0.29, "house owner", "mm"); f.label(0.385, 0.455, "cat", "mm")
    return f.im

def talk():
    f = Frame("#2f2858", "#5b4a7a", 0.2)
    f.rect(0, 0.18, 1, 0.72, "#4b3a62"); f.rect(0, 0.72, 1, 1, "#33243f")
    f.d.rectangle((X(0.62), Y(0.36), X(1.0), Y(0.40)), fill=(110, 80, 60), outline=PLUM)       # charpai, far back
    f.person(0.84, 0.31, 0.5, coat="#8d7fa8", hat="#cfc8b6", face=-1, sit=True)
    f.d.line((X(0.40), Y(0.74), X(0.47), 0), fill=BAMBOO, width=9); f.d.line((X(0.60), Y(0.74), X(0.53), 0), fill=BAMBOO, width=9)
    f.d.rectangle((X(0.40), Y(0.50), X(0.60), Y(0.60)), fill=(120, 82, 52), outline=PLUM); f.cat(0.50, 0.44, 1.2)
    f.glow(0.5, 0.70, 0.36, "#ff8a2a", 80)
    f.person(0.20, 0.37, 1.45, coat="#c9952e", hat="#f3efe6", face=1, plume=True)
    f.person(0.80, 0.50, 1.45, coat="#e9dcc0", hat="#f1ead8", squat=True, face=-1)
    f.captions()
    f.label(0.20, 0.22, "the emperor", "mm"); f.label(0.80, 0.40, "Birbal", "mm"); f.label(0.5, 0.38, "cat", "mm")
    f.label(0.84, 0.25, "the poor man", "mm"); f.label(0.5, 0.80, "firelight from below", "mm", (255, 200, 140)); f.label(0.5, 0.03, "pot is above the frame", "mm")
    return f.im

def bank():
    f = Frame("#5f6ea0", "#f0b98a", 0.30)
    f.ridge(0.50, 1.0, 0.20, 0.31, "#c7836f")
    f.rect(0, 0.30, 1, 0.345, "#7f93b8"); f.rect(0, 0.345, 1, 0.60, "#77655f")
    f.d.polygon([(X(0.22), Y(0.33)), (X(0.84), Y(0.33)), (X(0.74), Y(0.25)), (X(0.32), Y(0.25))], fill=(170, 48, 44), outline=PLUM)   # canopy
    for x in (0.24, 0.82): f.d.line((X(x), Y(0.33), X(x), Y(0.50)), fill=PLUM, width=3)
    for i, c in enumerate(("#2f6b5a", "#7a3b7a", "#2e4f8c")): f.person(0.34 + i * 0.09, 0.41, 0.55, coat=c, hat="#e8dcc6", face=1)
    f.person(0.66, 0.40, 0.72, coat="#c9952e", hat="#f3efe6", face=-1, plume=True)
    for i in range(4): f.person(0.05 + i * 0.065, 0.455, 0.40, coat="#b9a58a", hat="#cfc8b6", face=1)
    f.person(0.94, 0.44, 0.55, coat="#e9dcc0", hat="#f1ead8", face=-1)
    f.glow(0.50, 0.52, 0.16, "#ffcf5a", 90)
    f.d.rectangle((X(0.42), Y(0.50), X(0.58), Y(0.56)), fill=(112, 70, 40), outline=PLUM); f.d.rectangle((X(0.44), Y(0.485), X(0.56), Y(0.505)), fill=(240, 196, 80))
    f.rect(0, 0.60, 1, 1, "#3d5a80")
    for k in range(3): f.d.arc((X(0.72) - 30 - k * 16, Y(0.632) - 6 - k * 3, X(0.72) + 30 + k * 16, Y(0.632) + 6 + k * 3), 0, 360, fill=(170, 195, 225))
    f.person(0.72, 0.585, 0.8, coat="#3d5a80", hat="#cfc8b6", face=-1, sit=True)
    f.rect(0.6, 0.632, 0.84, 0.66, "#3d5a80")
    f.captions()
    f.label(0.66, 0.335, "the emperor", "mm"); f.label(0.50, 0.465, "casket", "mm", (255, 225, 140)); f.label(0.94, 0.385, "Birbal", "mm")
    f.label(0.30, 0.635, "he wades toward us", "mm"); f.label(0.78, 0.18, "palace ridge", "mm")
    return f.im

def court():
    f = Frame("#6f3327", "#8a4030", 1.0)
    for x in (0.06, 0.38, 0.92):                                           # pillars with brackets
        f.d.rectangle((X(x), 0, X(x + 0.06), Y(0.60)), fill=(150, 72, 52), outline=PLUM)
        f.d.polygon([(X(x - 0.04), Y(0.06)), (X(x + 0.10), Y(0.06)), (X(x + 0.06), Y(0.11)), (X(x), Y(0.11))], fill=(170, 86, 62), outline=PLUM)
    for i in range(4):                                                     # jali window
        for j in range(5): f.d.rectangle((X(0.15) + i * 15, Y(0.08) + j * 15, X(0.15) + i * 15 + 10, Y(0.08) + j * 15 + 10), fill=(255, 236, 200))
    f.rect(0, 0.60, 1, 1, "#572920")
    f.over(lambda d: d.polygon([(X(0.15), Y(0.08)), (X(0.30), Y(0.08)), (X(0.52), Y(0.66)), (X(0.06), Y(0.66))], fill=(255, 240, 210, 60)))   # light shaft
    f.d.polygon([(X(0.58), Y(0.20)), (X(0.98), Y(0.20)), (X(0.92), Y(0.15)), (X(0.64), Y(0.15))], fill=(150, 40, 44), outline=PLUM)   # canopy
    f.d.rectangle((X(0.56), Y(0.46), X(0.99), Y(0.53)), fill=(196, 178, 150), outline=PLUM)   # throne platform
    f.person(0.78, 0.35, 0.9, coat="#c9952e", hat="#f3efe6", face=-1, plume=True, sit=True)
    for i, c in enumerate(("#2f6b5a", "#7a3b7a", "#2e4f8c")): f.person(0.50 - i * 0.055, 0.43 - i * 0.022, 0.50 - i * 0.05, coat=c, hat="#e8dcc6", face=1)
    f.glow(0.50, 0.59, 0.07, "#ff8a2a", 110); f.d.pieslice((X(0.46), Y(0.57), X(0.54), Y(0.62)), 0, 180, fill=(70, 60, 60))   # brazier
    f.d.ellipse((X(0.05), Y(0.545), X(0.47), Y(0.635)), fill=(46, 120, 124), outline=PLUM, width=3)   # the empty cushion
    f.d.ellipse((X(0.16), Y(0.565), X(0.36), Y(0.61)), fill=(34, 96, 100))
    f.captions()
    f.label(0.26, 0.515, "Birbal's cushion, empty", "mm"); f.label(0.78, 0.255, "the emperor", "mm"); f.label(0.44, 0.335, "courtiers stand", "mm")
    f.label(0.60, 0.635, "messenger kneels here", "lm"); f.label(0.24, 0.045, "jali: light shafts", "mm")
    return f.im

CELLS = [
    ("TALL  (courtyard, blue hour)", "Shots 1, 11, 15, 18. Fire at the bottom, pot at the top, the lamp dot at the right.", tall("blue")),
    ("NIGHT  (lake, midnight)", "Shots 4-5, 16-17. The same skeleton: bonfire, moon, the lamp dot in the same spot.", night()),
    ("TALL  (today)", "Shot 19. The same frame four centuries on.", today()),
    ("BANK  (lake, dusk and sunrise)", "Shots 2-4, 6. The dare, and 'No gold'.", bank()),
    ("COURT  (morning, noon, sunset)", "Shots 7-10. One held frame; only the light shafts and the guard change.", court()),
    ("TALK  (courtyard, blue hour)", "Shots 12-14. The argument, side-on.", talk()),
]
PAD, TOP, CAP = 26, 96, 86
S = Image.new("RGB", (3 * W + 4 * PAD, TOP + 2 * (H + CAP) + PAD), (18, 16, 26)); d = ImageDraw.Draw(S)
d.text((PAD, 18), "BIRBAL'S KHICHDI \u2014 the master frames (composition diagrams, not the final look)", font=F(30, True), fill=(240, 236, 228))
d.text((PAD, 58), "Top row: three frames with one skeleton. MATCH 1 and MATCH 2 are plain dissolves between the first two; the last shot is the third.", font=F(19), fill=(150, 190, 255))
for i, (title, note, im) in enumerate(CELLS):
    x = PAD + (i % 3) * (W + PAD); y = TOP + (i // 3) * (H + CAP)
    S.paste(im.convert("RGB"), (x, y)); d.rectangle((x - 1, y - 1, x + W, y + H), outline=(90, 80, 110))
    d.text((x, y + H + 8), title, font=F(21, True), fill=(255, 205, 90))
    words, line, yy = note.split(), "", y + H + 38
    for w_ in words:
        t = (line + " " + w_).strip()
        if d.textlength(t, font=F(17)) <= W: line = t
        else: d.text((x, yy), line, font=F(17), fill=(240, 236, 228)); yy += 22; line = w_
    d.text((x, yy), line, font=F(17), fill=(240, 236, 228))
S.save(os.path.join(OUT, "storyboard_0_masters.jpg"), quality=90); print("wrote storyboard_0_masters.jpg", S.size)
