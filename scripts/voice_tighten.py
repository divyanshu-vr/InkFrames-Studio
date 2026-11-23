# usage: python scripts/voice_tighten.py <in_audio> <out.wav> [tempo] [sentence_gap_s] [comma_gap_s]
# Shortens every silence (measured on the audio, not on ASR word times) to a target length, then speeds the voice
# up with rubberband (pitch- and formant-preserving). Reference narration: 3.5-4.1 words/s, word gaps > 0.25 s
# total < 1 s per video. Silences >= 0.36 s become sentence gaps, shorter ones comma gaps (both before the tempo).
import subprocess, sys

import numpy as np

src, dst = sys.argv[1], sys.argv[2]
tempo = float(sys.argv[3]) if len(sys.argv) > 3 else 1.15
SENT = float(sys.argv[4]) if len(sys.argv) > 4 else 0.24
COMMA = float(sys.argv[5]) if len(sys.argv) > 5 else 0.14
SR = 48000

raw = subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
x = np.frombuffer(raw, dtype=np.float32).copy()

# 10 ms RMS envelope -> silent frames below -42 dB re. the 99th-percentile level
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
        runs.append((i, j))
        i = j
    else:
        i += 1

FADE = int(0.012 * SR)
out, pos, cut = [], 0, 0.0
for a, b in runs:
    dur = (b - a) / 100
    if a == 0 or b >= n or dur < 0.16:  # keep lead-in/out handling below; ignore micro gaps
        continue
    target = SENT if dur >= 0.36 else COMMA
    if dur <= target:
        continue
    keep = int(target * SR)
    s0, s1 = a * hop, b * hop
    head = s0 + keep // 2  # keep half the target after the word end, half before the next word
    tail = s1 - (keep - keep // 2)
    seg = x[pos:head].copy()
    if out and len(seg) > FADE:
        seg[:FADE] *= np.linspace(0, 1, FADE)
    if len(seg) > FADE:
        seg[-FADE:] *= np.linspace(1, 0, FADE)
    out.append(seg)
    pos = tail
    cut += (tail - head) / SR
last = x[pos:].copy()
if out and len(last) > FADE:
    last[:FADE] *= np.linspace(0, 1, FADE)
out.append(last)
y = np.concatenate(out)

# trim leading/trailing silence to 60 ms
env = np.abs(y) > ref * 10 ** (-42 / 20)
nz = np.flatnonzero(env)
y = y[max(0, nz[0] - int(0.06 * SR)): nz[-1] + int(0.12 * SR)]

tmp = dst + ".tight.f32"
y.astype(np.float32).tofile(tmp)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", tmp,
                "-af", f"rubberband=tempo={tempo}:transients=smooth:formant=preserved:pitchq=quality",
                "-ar", str(SR), "-c:a", "pcm_s24le", dst], check=True)
import os
os.remove(tmp)
print(f"in {len(x) / SR:.2f} s, silences cut {cut:.2f} s -> {len(y) / SR:.2f} s, tempo {tempo} -> {len(y) / SR / tempo:.2f} s")
