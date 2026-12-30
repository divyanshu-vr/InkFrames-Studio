"""Has a video the look? Brightness, darkest 5 %, brightest 5 % and saturation beside the reference films, for the whole
video and for every tenth of it (a star marks a number outside the reference). Black frames are left out.
usage: ./.venv/Scripts/python.exe scripts/cine_look.py <video.mp4>"""
import sys

import cv2
import numpy as np

REF = {"brightness": (.37, .47), "darkest 5%": (.12, .14), "brightest 5%": (.65, .86), "saturation": (.30, .43)}  # four Segment Zero reels, measured with this same code
if len(sys.argv) != 2: sys.exit(__doc__)
cap = cv2.VideoCapture(sys.argv[1]); fps = cap.get(cv2.CAP_PROP_FPS) or 30; rows = []
while (q := cap.read())[0]:
    s = cv2.resize(q[1], (270, 480), interpolation=cv2.INTER_AREA); g = cv2.cvtColor(s, cv2.COLOR_BGR2GRAY)
    rows.append([g.mean(), *np.percentile(g, (5, 95)), cv2.cvtColor(s, cv2.COLOR_BGR2HSV)[..., 1].mean()])
if not rows: sys.exit(f"cannot read {sys.argv[1]}")
R = np.array(rows) / 255; lit = R[:, 0] > .02
print(f"{'':14}" + "".join(f"{k:>14}" for k in REF)); print(f"{'reference':14}" + "".join(f"{f'{a:.2f}-{b:.2f}':>14}" for a, b in REF.values()))
for a, b in [(0, len(R))] + [(len(R) * i // 10, len(R) * (i + 1) // 10) for i in range(10)]:
    if lit[a:b].any(): print(f"{'whole film' if b - a == len(R) else f'{a / fps:4.1f}-{b / fps:4.1f} s':14}" + "".join(f"{v:13.2f}{' ' if lo - .005 <= v <= hi + .005 else '*'}" for v, (lo, hi) in zip(R[a:b][lit[a:b]].mean(0), REF.values())))
