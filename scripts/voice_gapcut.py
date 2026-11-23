# Breath-aware gap tightener for a finished narration (run AFTER voice_psola.py; it never time-stretches speech).
# usage: python -I scripts/voice_gapcut.py <in.wav> <words.json> <out.wav> <out_words.json>
#          [--sent 0.22] [--comma 0.12] [--other 0.07] [--db -30] [--margin 0.05] [--keep "Wait,=0.38;Light=0.28"]
# For each pair of consecutive words (faster-whisper times), the gap is shortened to a target:
#   after . ? !  -> --sent, after , ; :  -> --comma, otherwise --other (seconds, word end to next word start).
# Only audio that is QUIET (10 ms RMS below --db re. the 99th-percentile level) and at least --margin away from both
# ASR word boundaries is removed, so word tails and soft consonants survive even if the ASR times are a bit off.
# Breaths quieter than --db go; louder breaths stay. --keep sets a minimum gap BEFORE a word (dramatic pauses).
# Writes the new audio (48 kHz mono, 8 ms crossfades at every join) and words.json with exactly remapped times.
import argparse, json, subprocess

import numpy as np

ap = argparse.ArgumentParser()
ap.add_argument("src"); ap.add_argument("words"); ap.add_argument("dst"); ap.add_argument("dst_words")
ap.add_argument("--sent", type=float, default=0.22); ap.add_argument("--comma", type=float, default=0.12)
ap.add_argument("--other", type=float, default=0.07); ap.add_argument("--db", type=float, default=-30.0)
ap.add_argument("--margin", type=float, default=0.05); ap.add_argument("--keep", default="")
a = ap.parse_args()
SR = 48000
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", a.src, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
x = np.frombuffer(raw, dtype=np.float32).copy()
W = json.load(open(a.words, encoding="utf-8"))
W = W["words"] if isinstance(W, dict) else W
keep = {}
for item in filter(None, a.keep.split(";")):
    k, v = item.split("="); keep[k.strip()] = float(v)

hop = SR // 100
n = len(x) // hop
rms = np.sqrt(np.mean(x[: n * hop].reshape(n, hop) ** 2, axis=1) + 1e-12)
db = 20 * np.log10(rms / np.percentile(rms, 99))
quiet = db < a.db

cuts = []  # (start_s, end_s) in input time
for i in range(len(W) - 1):
    w0, w1 = W[i], W[i + 1]
    gap = w1["s"] - w0["e"]
    word = w0["w"].strip()
    target = a.sent if word[-1:] in ".?!" else a.comma if word[-1:] in ",;:" else a.other
    for k, v in keep.items():
        if w1["w"].strip().startswith(k): target = max(target, v)
    if gap <= target + 0.02:
        continue
    lo, hi = w0["e"] + a.margin, w1["s"] - a.margin
    if hi - lo < 0.03:
        continue
    f0, f1 = int(lo * 100), int(hi * 100)
    # longest quiet run inside [lo, hi]
    best, run0 = (0, 0), None
    for f in range(f0, f1 + 1):
        q = f < n and quiet[f]
        if q and run0 is None: run0 = f
        if (not q or f == f1) and run0 is not None:
            end = f if not q else f + 1
            if end - run0 > best[1] - best[0]: best = (run0, end)
            run0 = None
    rl = (best[1] - best[0]) / 100
    remove = min(rl - 0.02, gap - target)
    if remove < 0.03:
        continue
    mid = (best[0] + best[1]) / 200
    cuts.append((mid - remove / 2, mid + remove / 2))

# build output with crossfades
FADE = int(0.008 * SR)
segs, pos = [], 0
for s0, s1 in cuts:
    i0, i1 = int(s0 * SR), int(s1 * SR)
    segs.append(x[pos:i0]); pos = i1
segs.append(x[pos:])
y = segs[0].copy()
for s in segs[1:]:
    if len(y) > FADE and len(s) > FADE:
        r = np.linspace(0, 1, FADE, dtype=np.float32)
        y[-FADE:] = y[-FADE:] * (1 - r) + s[:FADE] * r
        y = np.concatenate([y, s[FADE:]])
    else:
        y = np.concatenate([y, s])
removed = sum(c1 - c0 for c0, c1 in cuts)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "pcm_f32le", a.dst],
               input=y.astype(np.float32).tobytes(), check=True)

def remap(t):
    # each join also overlaps FADE samples (the crossfade), which shortens the output by FADE per join before t
    return t - sum(min(max(t - c0, 0), c1 - c0) + (FADE / SR if t >= c1 else 0) for c0, c1 in cuts)

out = [dict(w, s=round(remap(w["s"]), 3), e=round(remap(w["e"]), 3)) for w in W]
json.dump(out, open(a.dst_words, "w", encoding="utf-8"), indent=0)
print(f"{len(cuts)} gaps shortened, removed {removed:.2f} s: {len(x)/SR:.2f} s -> {len(y)/SR:.2f} s")
