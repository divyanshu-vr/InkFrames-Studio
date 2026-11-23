# Frame-by-frame motion study of a vertical short (every frame at its native 30 fps).
# usage: python scripts/study_motion.py <video> <out_dir> [label]
# Per consecutive frame pair (analysed at 270x480, numbers reported in 1080-wide px):
#   diff      mean abs luma change (0-255)
#   cut       hard cut (colour-histogram jump, not part of a gradual dissolve)
#   cam       global camera motion: similarity fit (tx, ty, zoom %, roll deg) to dense optical flow (RANSAC)
#   anim      character/object animation = optical flow left after removing the camera fit (residual), as
#             p90 magnitude in px/frame and the % of the frame that moves on its own
# Writes frames.csv, summary.json, and contact sheets (10 fps: every 3rd frame, 30 per sheet = 9 s; plus
# 30-fps strips of the 6 most animated seconds).
import csv, json, os, subprocess, sys

import cv2
import numpy as np
from PIL import Image, ImageDraw

vid, out = sys.argv[1], sys.argv[2]
label = sys.argv[3] if len(sys.argv) > 3 else os.path.basename(vid)
os.makedirs(out, exist_ok=True)
W, H, K = 270, 480, 1080 / 270
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", vid, "-vf", f"scale={W}:{H}:flags=area", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                     capture_output=True, check=True).stdout
F = np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3)
n = len(F)
gray = [cv2.cvtColor(f, cv2.COLOR_RGB2GRAY) for f in F]
hsv_h = [cv2.calcHist([cv2.cvtColor(f, cv2.COLOR_RGB2HSV)], [0, 1], None, [24, 16], [0, 180, 0, 256]) for f in F]
for h in hsv_h: cv2.normalize(h, h, 1, 0, cv2.NORM_L1)
# ignore the caption band (60-74 % of the height) for motion so burned-in captions do not count as animation
mask = np.ones((H, W), bool); mask[int(0.58 * H):int(0.76 * H), :] = False
ys, xs = np.mgrid[0:H:6, 0:W:6]
rows = []
for i in range(1, n):
    a, b = gray[i - 1], gray[i]
    diff = float(np.abs(a.astype(int) - b.astype(int)).mean())
    hd = float(cv2.compareHist(hsv_h[i - 1], hsv_h[i], cv2.HISTCMP_BHATTACHARYYA))
    flow = cv2.calcOpticalFlowFarneback(a, b, None, 0.5, 4, 21, 4, 7, 1.5, 0)
    p0 = np.stack([xs.ravel(), ys.ravel()], 1).astype(np.float32)
    keep = mask[ys.ravel(), xs.ravel()]
    p0 = p0[keep]; fl = flow[ys.ravel()[keep], xs.ravel()[keep]]
    p1 = p0 + fl
    M, inl = cv2.estimateAffinePartial2D(p0, p1, method=cv2.RANSAC, ransacReprojThreshold=1.0, maxIters=500)
    if M is None:
        tx = ty = zoom = roll = 0.0; res = np.linalg.norm(fl, axis=1)
    else:
        s = float(np.hypot(M[0, 0], M[1, 0])); roll = float(np.degrees(np.arctan2(M[1, 0], M[0, 0])))
        zoom = (s - 1) * 100
        c = np.array([W / 2, H / 2]); cc = M[:, :2] @ c + M[:, 2] - c  # motion of the frame centre
        tx, ty = float(cc[0]), float(cc[1])
        pred = p0 @ M[:, :2].T + M[:, 2]
        res = np.linalg.norm(p1 - pred, axis=1)
    rows.append({"f": i, "diff": round(diff, 3), "hist": round(hd, 4), "tx": round(tx * K, 3), "ty": round(ty * K, 3), "speed": round(float(np.hypot(tx, ty)) * K, 3),
                 "zoom": round(zoom, 4), "roll": round(roll, 4), "anim_p90": round(float(np.percentile(res, 90)) * K, 3),
                 "anim_frac": round(float((res * K > 1.0).mean()) * 100, 2)})

# cuts: big histogram jump that is a spike (not a plateau of a dissolve)
hist = np.array([r["hist"] for r in rows]); dif = np.array([r["diff"] for r in rows])
med = np.array([np.median(hist[max(0, i - 15):i + 15]) for i in range(len(hist))])
cuts = [rows[i]["f"] for i in range(len(rows)) if hist[i] > 0.28 and hist[i] > 4 * med[i] + 0.05 and (i == 0 or hist[i - 1] < hist[i] * 0.5) and (i + 1 >= len(hist) or hist[i + 1] < hist[i] * 0.5)]
# dissolves: >= 4 consecutive frames of moderate histogram change with no single spike
diss, run = [], []
for i, h in enumerate(hist):
    if 0.05 < h < 0.28 and dif[i] > 1.5: run.append(rows[i]["f"])
    else:
        if len(run) >= 4: diss.append([run[0], run[-1]])
        run = []
for r in rows: r["cut"] = int(r["f"] in cuts)
with open(os.path.join(out, "frames.csv"), "w", newline="") as fo:
    w = csv.DictWriter(fo, fieldnames=list(rows[0].keys())); w.writeheader(); w.writerows(rows)

nocut = [r for r in rows if not r["cut"]]
sp = np.array([r["speed"] for r in nocut]); zm = np.abs([r["zoom"] for r in nocut]); rl = np.abs([r["roll"] for r in nocut])
an = np.array([r["anim_p90"] for r in nocut]); af = np.array([r["anim_frac"] for r in nocut])
moving = (sp > 0.5) | (zm > 0.05)
summ = {
    "label": label, "frames": n, "seconds": round(n / 30, 2),
    "hard_cuts": len(cuts), "cut_frames": cuts, "dissolves": diss,
    "avg_shot_len_s": round(n / 30 / (len(cuts) + len(diss) + 1), 2),
    "camera_moving_pct": round(float(moving.mean()) * 100, 1),
    "camera_speed_px_per_f": {"median_when_moving": round(float(np.median(sp[sp > 0.5])) if (sp > 0.5).any() else 0, 2), "p90": round(float(np.percentile(sp, 90)), 2), "max": round(float(sp.max()), 1)},
    "zoom_active_pct": round(float((zm > 0.05).mean()) * 100, 1), "zoom_median_pct_per_f": round(float(np.median(zm[zm > 0.05])) if (zm > 0.05).any() else 0, 3),
    "roll_active_pct": round(float((rl > 0.02).mean()) * 100, 1),
    "anim_p90_px": {"median": round(float(np.median(an)), 2), "p75": round(float(np.percentile(an, 75)), 2)},
    "frames_with_character_motion_pct": round(float((af > 1.0).mean()) * 100, 1),
    "animated_area_pct_median": round(float(np.median(af)), 2),
    "still_frames_pct": round(float(((sp < 0.2) & (zm < 0.02) & (af < 0.3)).mean()) * 100, 1),
}
json.dump(summ, open(os.path.join(out, "summary.json"), "w"), indent=1)
print(json.dumps(summ, indent=1))

# contact sheets: every 3rd frame (10 fps), 30 per sheet (9 s), 6 x 5, frame numbers burned in
def sheet(idx, path, cols=6, w=180):
    h = int(w * 16 / 9); rows_ = (len(idx) + cols - 1) // cols
    S = Image.new("RGB", (cols * w, rows_ * (h + 16)), (20, 20, 20)); d = ImageDraw.Draw(S)
    for k, i in enumerate(idx):
        x, y = (k % cols) * w, (k // cols) * (h + 16)
        S.paste(Image.fromarray(F[i]).resize((w, h)), (x, y)); d.text((x + 4, y + h + 2), str(i), fill=(255, 255, 0))
    S.save(path, quality=82)
allidx = list(range(0, n, 3))
for s in range(0, len(allidx), 30): sheet(allidx[s:s + 30], os.path.join(out, f"sheet10fps_{s // 30:02d}.jpg"))
# the 6 most animated seconds at full 30 fps
sec = [(np.mean([r["anim_frac"] for r in rows[j:j + 30] if not r["cut"]] or [0]), j) for j in range(0, len(rows) - 30, 30)]
for k, (_, j) in enumerate(sorted(sec, reverse=True)[:6]): sheet(list(range(j, j + 30)), os.path.join(out, f"strip30fps_{k}_f{j}.jpg"))
