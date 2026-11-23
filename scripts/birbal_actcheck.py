# Body regression for "Birbal's Khichdi" (MOTION). The acting layer may only GROW: every pose, body mode, profile arm
# and blend that existed before MOTION's pass must draw exactly what it drew (the faces are checked by CAST's
# scripts/birbal_faceref.py). The "R " cards of the BirbalMotionCast sheet (src/videos/birbal_motion/MotionSheet.tsx)
# show that old vocabulary on the real costumes.
#   ./.venv/Scripts/python.exe scripts/birbal_actcheck.py base    render the baseline ONCE, from a tree whose toon.ts /
#                                                                 toonbase.ts / cast.ts are main's (before any edit)
#   ./.venv/Scripts/python.exe scripts/birbal_actcheck.py check   re-render and compare: exit 1 on any pixel that differs
# Renders go through scripts/birbal-still.mjs (the film's GPU queue). Output: out/birbal/motion/base, out/birbal/motion/reg.
import json, os, subprocess, sys
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "out", "birbal", "motion")
COLS, ROWS, NPAGES = 9, 5, 5
PAGES = [(f"R{i}", i) for i in range(NPAGES)]


def render(sub):
    specs = [{"name": n, "props": {"page": pg, "cols": COLS, "rows": ROWS, "only": ["R "]}} for n, pg in PAGES]
    os.makedirs(os.path.join(OUT, sub), exist_ok=True)
    subprocess.run(["node", "scripts/birbal-still.mjs", "src/sandboxes/birbal_motion/index.tsx", "BirbalMotionCast", f"out/birbal/motion/{sub}/", json.dumps(specs)], cwd=ROOT, check=True)


def img(path):
    return np.asarray(Image.open(path).convert("RGBA")).astype(np.int16)


cmd = sys.argv[1] if len(sys.argv) > 1 else ""
if cmd == "base":
    have = [n for n, _ in PAGES if os.path.exists(os.path.join(OUT, "base", n + ".png"))]
    if have and "--force" not in sys.argv:
        sys.exit(f"baseline exists ({', '.join(have)}). Use --force only from a pristine tree.")
    render("base")
    print("baseline written to out/birbal/motion/base/")
elif cmd == "check":
    render("reg")
    bad = 0
    for n, _ in PAGES:
        a, b = img(os.path.join(OUT, "base", n + ".png")), img(os.path.join(OUT, "reg", n + ".png"))
        if a.shape != b.shape:
            print(f"FAIL {n}: size {a.shape} vs {b.shape}"); bad += 1; continue
        d = np.abs(a - b).max(axis=2)
        k = int((d > 0).sum())
        if k:
            bad += 1
            ys, xs = np.nonzero(d)
            cw, ch = a.shape[1] / COLS, a.shape[0] / ROWS
            cells = sorted({(int(y // ch), int(x // cw)) for y, x in zip(ys[::97], xs[::97])})
            Image.fromarray(np.where(d[..., None] > 0, np.array([255, 0, 0, 255]), b // 2 + 100).astype(np.uint8)).save(os.path.join(OUT, "reg", n + "_diff.png"))
            print(f"FAIL {n}: {k} px differ (max {int(d.max())}), cells (row, col) {cells[:12]} -> reg/{n}_diff.png")
        else:
            print(f"ok   {n}: pixel-identical ({a.shape[1]}x{a.shape[0]})")
    print("BODY REGRESSION:", "FAIL" if bad else "PASS (every R card pixel-identical to the baseline)")
    sys.exit(1 if bad else 0)
else:
    sys.exit("usage: birbal_actcheck.py base | check")
