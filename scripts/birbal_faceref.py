# Face regression for "Birbal's Khichdi" (CAST). The face and acting system is frozen (toon.ts, toonbase.ts, cast.ts,
# cardshade.ts, scenes/anim.ts, scenes/kit.ts); costume work must not move one pixel of the approved faces. The sheet
# has "F " cards drawn with the foundation's placeholder outfits (faceref.ts, frozen): busts of every expression the
# foundation showed, the visemes, all 41 expressions front-on and in profile, the old costume paths full-length.
#   ./.venv/Scripts/python.exe scripts/birbal_faceref.py base  [--dir src/sandboxes/birbal_cast]   render the baseline ONCE, from a
#                                                                  tree whose dress.ts / people.ts / props.ts are the foundation's
#   ./.venv/Scripts/python.exe scripts/birbal_faceref.py check [--dir src/sandboxes/birbal_cast]   re-render and compare: exit 1 on
#                                                                  any pixel that differs (a diff image is written)
#   ./.venv/Scripts/python.exe scripts/birbal_faceref.py link                                      the baseline F cards against the
#                                                                  foundation's own B / M pages (out/birbal/cast/base/B0.png, M0.png)
#   ./.venv/Scripts/python.exe scripts/birbal_faceref.py frozen [--dir src/videos/birbal_cast]     the frozen files against main's
# Renders go through scripts/birbal-still.mjs (the film's GPU queue).
import hashlib, json, os, subprocess, sys
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "out", "birbal", "cast")
PAGES = [("F0", 0, 7, 4, ["F "]), ("Fm0", 0, 6, 2, ["Fm "]), ("Fe0", 0, 9, 5, ["Fe "]), ("Fe1", 1, 9, 5, ["Fe "]), ("Fc0", 0, 9, 4, ["Fc "])]
FROZEN = ["toon.ts", "toonbase.ts", "cast.ts", "cardshade.ts", "scenes/anim.ts", "scenes/kit.ts"]


def arg(name, default):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else default


def render(sub):
    entry = os.path.join(arg("--dir", "src/sandboxes/birbal_cast"), "index.tsx").replace("\\", "/")
    specs = [{"name": n, "props": {"page": pg, "cols": c, "rows": r, "only": only}} for n, pg, c, r, only in PAGES]
    os.makedirs(os.path.join(OUT, sub), exist_ok=True)
    subprocess.run(["node", "scripts/birbal-still.mjs", entry, "BirbalCast", f"out/birbal/cast/{sub}/", json.dumps(specs)], cwd=ROOT, check=True)


def img(path):
    return np.asarray(Image.open(path).convert("RGBA")).astype(np.int16)


def cells(a, cols, rows, n):
    """the card area of each cell (the label strip, the bottom 34 px, is left out)"""
    h, w = a.shape[:2]
    cw, ch = w / cols, h / rows
    for i in range(n):
        x0, y0 = int(round((i % cols) * cw)), int(round((i // cols) * ch))
        yield a[y0:int(round(y0 + ch - 36)), x0:int(round(x0 + cw))]


cmd = sys.argv[1] if len(sys.argv) > 1 else ""
if cmd == "base":
    have = [n for n, *_ in PAGES if os.path.exists(os.path.join(OUT, "base", n + ".png"))]
    if have and "--force" not in sys.argv:
        sys.exit(f"baseline exists ({', '.join(have)}): it is the foundation's faces. Use --force only from a pristine tree.")
    render("base")
    print("baseline written to out/birbal/cast/base/")
elif cmd == "check":
    render("reg")
    bad = 0
    for n, *_ in PAGES:
        a, b = img(os.path.join(OUT, "base", n + ".png")), img(os.path.join(OUT, "reg", n + ".png"))
        if a.shape != b.shape:
            print(f"FAIL {n}: size {a.shape} vs {b.shape}"); bad += 1; continue
        d = np.abs(a - b).max(axis=2)
        k = int((d > 0).sum())
        if k:
            bad += 1
            ys, xs = np.nonzero(d)
            Image.fromarray(np.where(d[..., None] > 0, np.array([255, 0, 0, 255]), b // 2 + 100).astype(np.uint8)).save(os.path.join(OUT, "reg", n + "_diff.png"))
            print(f"FAIL {n}: {k} px differ (max {int(d.max())}), box x {xs.min()}-{xs.max()} y {ys.min()}-{ys.max()} -> reg/{n}_diff.png")
        else:
            print(f"ok   {n}: pixel-identical ({a.shape[1]}x{a.shape[0]})")
    print("FACE REGRESSION:", "FAIL" if bad else "PASS (every F card pixel-identical to the foundation's)")
    sys.exit(1 if bad else 0)
elif cmd == "link":
    bad = 0
    for f, b, cols, rows, n in [("F0", "B0", 7, 4, 28), ("Fm0", "M0", 6, 2, 12)]:
        A, B = img(os.path.join(OUT, "base", f + ".png")), img(os.path.join(OUT, "base", b + ".png"))
        for i, (ca, cb) in enumerate(zip(cells(A, cols, rows, n), cells(B, cols, rows, n))):
            k = int((np.abs(ca - cb).max(axis=2) > 0).sum())
            if k:
                bad += 1; print(f"FAIL {f} cell {i}: {k} px differ from {b}")
        print(f"{f} vs {b}: {n} cards compared")
    print("LINK:", "FAIL" if bad else "PASS (the F cards are the foundation's B / M busts)")
    sys.exit(1 if bad else 0)
elif cmd == "frozen":
    d = arg("--dir", "src/videos/birbal_cast")
    bad = 0
    for f in FROZEN:
        h = [hashlib.sha256(open(os.path.join(ROOT, x, f), "rb").read()).hexdigest() for x in ("src/videos/birbal", d)]
        ok = h[0] == h[1]
        bad += not ok
        print(("ok   " if ok else "FAIL ") + f, h[1][:12])
    print("FROZEN FILES:", "FAIL" if bad else "PASS (byte-identical to src/videos/birbal)")
    sys.exit(1 if bad else 0)
else:
    sys.exit("usage: birbal_faceref.py base | check | link | frozen  [--dir ...]")
