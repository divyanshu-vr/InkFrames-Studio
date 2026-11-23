# usage: python scripts/voice_trim.py <in_audio> <out.wav> [sentence_gap_s] [comma_gap_s]
# Pause trimming ONLY (no time-stretch): every silence (measured on the audio, -42 dB re. the 99th-percentile RMS)
# longer than the target is shortened to it with 12 ms fades inside the silence, lead-in/out trimmed to 60/120 ms.
# Silences >= 0.36 s are sentence gaps, shorter ones comma gaps. Output: 48 kHz mono float32 WAV (lossless input for
# any stretch method) + <out>.json with the kept-segment map (for mapping old word times to new ones).
import json, subprocess, sys

import numpy as np
import soundfile as sf

src, dst = sys.argv[1], sys.argv[2]
SENT = float(sys.argv[3]) if len(sys.argv) > 3 else 0.2
COMMA = float(sys.argv[4]) if len(sys.argv) > 4 else 0.1
SR = 48000

raw = subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-ac", "1", "-ar", str(SR), "-af", "aresample=resampler=soxr:precision=28",
                      "-f", "f32le", "-"], capture_output=True, check=True).stdout
x = np.frombuffer(raw, dtype=np.float32).copy()
hop = SR // 100
n = len(x) // hop
rms = np.sqrt(np.mean(x[: n * hop].reshape(n, hop) ** 2, axis=1) + 1e-12)
ref = np.percentile(rms, 99)
silent = 20 * np.log10(rms / ref) < -42
runs, i = [], 0
while i < n:
    if silent[i]:
        j = i
        while j < n and silent[j]:
            j += 1
        runs.append((i, j)); i = j
    else:
        i += 1
FADE = int(0.012 * SR)
out, pos, segs, cut = [], 0, [], 0.0
for a, b in runs:
    dur = (b - a) / 100
    if a == 0 or b >= n or dur < 0.16:
        continue
    target = SENT if dur >= 0.36 else COMMA
    if dur <= target:
        continue
    keep = int(target * SR)
    head = a * hop + keep // 2
    tail = b * hop - (keep - keep // 2)
    seg = x[pos:head].copy()
    if out and len(seg) > FADE: seg[:FADE] *= np.linspace(0, 1, FADE)
    if len(seg) > FADE: seg[-FADE:] *= np.linspace(1, 0, FADE)
    out.append(seg); segs.append((pos / SR, head / SR))
    pos = tail; cut += (tail - head) / SR
last = x[pos:].copy()
if out and len(last) > FADE: last[:FADE] *= np.linspace(0, 1, FADE)
out.append(last); segs.append((pos / SR, len(x) / SR))
y = np.concatenate(out)
env = np.abs(y) > ref * 10 ** (-42 / 20)
nz = np.flatnonzero(env)
lead = max(0, nz[0] - int(0.06 * SR))
y = y[lead: nz[-1] + int(0.12 * SR)]
sf.write(dst, y.astype(np.float32), SR, subtype="FLOAT")
# segment map: [orig_start, orig_end, new_start] (s), so old timings can be mapped onto the trimmed file
mp, acc = [], -lead / SR
for s0, s1 in segs:
    mp.append([round(s0, 4), round(s1, 4), round(acc, 4)]); acc += s1 - s0
json.dump({"sr": SR, "sentence_gap": SENT, "comma_gap": COMMA, "segments": mp}, open(dst + ".json", "w"), indent=0)
print(f"in {len(x) / SR:.2f} s -> trimmed {len(y) / SR:.2f} s (silence cut {cut:.2f} s), {dst}")
