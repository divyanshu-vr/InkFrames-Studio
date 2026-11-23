"""k-means palette sampler for reference images (numpy only).

Usage:
  python -I palette.py IMAGE [x0,y0,x1,y1] [k]      # crop box as fractions 0..1, default whole image, k=6
  python -I palette.py --batch FILE                 # lines: "label | image path | x0,y0,x1,y1 | k"
Prints hexes sorted from light to dark with their share of the sampled pixels.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

Image.MAX_IMAGE_PIXELS = 400_000_000
REFS = Path(__file__).resolve().parent.parent / "refs"


def kmeans(px, k, iters=25, seed=7):
    rng = np.random.default_rng(seed)
    # k-means++ style init
    cent = [px[rng.integers(len(px))]]
    for _ in range(k - 1):
        d = np.min(((px[:, None, :] - np.array(cent)[None, :, :]) ** 2).sum(-1), axis=1)
        cent.append(px[rng.choice(len(px), p=d / d.sum())])
    cent = np.array(cent, dtype=np.float64)
    for _ in range(iters):
        lab = np.argmin(((px[:, None, :] - cent[None, :, :]) ** 2).sum(-1), axis=1)
        for j in range(k):
            m = px[lab == j]
            if len(m):
                cent[j] = m.mean(0)
    lab = np.argmin(((px[:, None, :] - cent[None, :, :]) ** 2).sum(-1), axis=1)
    share = np.bincount(lab, minlength=k) / len(lab)
    return cent, share


def palette(path, box=None, k=6):
    im = Image.open(path).convert("RGB")
    if box:
        w, h = im.size
        im = im.crop((int(box[0] * w), int(box[1] * h), int(box[2] * w), int(box[3] * h)))
    im.thumbnail((160, 160))
    px = np.asarray(im, dtype=np.float64).reshape(-1, 3)
    cent, share = kmeans(px, k)
    order = np.argsort(-(cent @ np.array([0.299, 0.587, 0.114])))
    return [("#%02X%02X%02X" % tuple(int(round(v)) for v in cent[i]), share[i]) for i in order]


def fmt(p):
    return "  ".join(f"{h} {s * 100:.0f}%" for h, s in p)


def resolve(p):
    q = Path(p)
    return q if q.exists() else REFS / p


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    if sys.argv[1] == "--batch":
        for line in Path(sys.argv[2]).read_text(encoding="utf-8").splitlines():
            if not line.strip() or line.startswith("#"):
                continue
            parts = [s.strip() for s in line.split("|")]
            label, path = parts[0], parts[1]
            box = [float(v) for v in parts[2].split(",")] if len(parts) > 2 and parts[2] else None
            k = int(parts[3]) if len(parts) > 3 and parts[3] else 5
            try:
                print(f"{label}: {fmt(palette(resolve(path), box, k))}")
            except Exception as e:
                print(f"{label}: ERR {e!r}")
    else:
        box = [float(v) for v in sys.argv[2].split(",")] if len(sys.argv) > 2 and "," in sys.argv[2] else None
        k = int(sys.argv[-1]) if len(sys.argv) > 2 and sys.argv[-1].isdigit() else 6
        print(fmt(palette(resolve(sys.argv[1]), box, k)))
