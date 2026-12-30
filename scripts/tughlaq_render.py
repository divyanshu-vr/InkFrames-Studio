# Chunked render of the Tughlaq short (review or final), like diwali_render.py: each chunk (cut at shot boundaries,
# <= maxf frames) renders in a FRESH browser (a new `npx remotion render` process), so GPU memory never accumulates
# past what one chunk needs; a failed chunk is retried alone (3 tries). Chunks are joined with the ffmpeg concat
# FILTER (decode + one re-encode at constant 30 fps; stream-copy joins dropped / reordered frames at the seams), the
# audio is muxed in (-map 0:v:0 -map 1:a:0: Remotion writes a silent track) and the frame-by-frame QA runs on the
# result with the engine's own shot metadata (tughlaq_shots.py).
# usage: ./.venv/Scripts/python.exe scripts/tughlaq_render.py <out_dir> <name> [--scale 1] [--crf 18] [--final-crf 16]
#          [--maxf 360] [--conc 2] [--entry src/index.ts] [--audio <wav>] [--range a-b]
#   review: tughlaq_render.py out/tughlaq/review review --scale 0.5
#   final : tughlaq_render.py out/tughlaq/final tughlaq_final_2k --scale 1.3333333333333333 --crf 14
# Audio: --audio, else shorts/tughlaq/audio/mix.wav when the sound mix exists, else public/tughlaq/voice.wav.
# --range a-b renders only film frames a..b (a partial review; the audio is cut to match; QA is skipped).
import json, os, subprocess, sys, time

import numpy as np


def blank_frames(path):
    """frame indices of a chunk that are a flat white or black field (a lost WebGL context under GPU contention renders
    pure white/black frames): decoded at 48x86 grey, flat = std < 1.5 with mean > 250 or < 4. Real content (the eye-match
    pupil, a sky whiteout) always keeps some structure, so it never trips this."""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vf", "scale=48:86", "-f", "rawvideo", "-pix_fmt", "gray", "-"],
                         capture_output=True).stdout
    if not raw:
        return [-1]
    fr = np.frombuffer(raw, np.uint8).reshape(-1, 86, 48).astype(np.float32)
    m, sd = fr.mean((1, 2)), fr.std((1, 2))
    return [int(i) for i in np.flatnonzero((sd < 1.5) & ((m > 250) | (m < 4)))]

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
args = sys.argv[1:]
if len(args) < 2:
    sys.exit("usage: tughlaq_render.py <out_dir> <name> [--scale 1] [--crf 18] [--maxf 360] [--conc 2] [--entry src/index.ts] [--audio wav]")
out_dir, name = args[0], args[1]
opt = lambda k, d: args[args.index(k) + 1] if k in args else d
scale, crf, maxf, conc, entry = opt("--scale", "1"), opt("--crf", "18"), int(opt("--maxf", "360")), opt("--conc", "2"), opt("--entry", "src/index.ts")
audio = opt("--audio", None) or next((p for p in ["shorts/tughlaq/audio/mix.wav", "public/tughlaq/voice.wav"] if os.path.exists(p)), None)
os.makedirs(os.path.join(out_dir, "chunks"), exist_ok=True)
TMP = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "remotion-tmp").replace("\\", "/")
os.makedirs(TMP, exist_ok=True)
env = dict(os.environ, TEMP=TMP, TMP=TMP)
PY = os.path.join(ROOT, ".venv", "Scripts", "python.exe")

# the sandbox entry renders its own copy: derive the video folder for the shot metadata
vdir = "src/videos/tughlaq"
if "sandboxes" in entry.replace("\\", "/"):
    vdir = "src/videos/" + os.path.basename(os.path.dirname(os.path.abspath(entry)))
subprocess.run([PY, "-I", "scripts/tughlaq_shots.py", os.path.join(out_dir, "shots.json"), "--dir", vdir], check=True)
meta = json.load(open(os.path.join(out_dir, "shots.json")))
total = meta["total"]
# chunk boundaries at shot starts: close a chunk before a shot that would push it past maxf frames (a single shot
# longer than maxf is split into maxf pieces)
bounds = sorted(set([s["a"] for s in meta["shots"]] + [total]))
fixed, a = [], 0
for i in range(1, len(bounds)):
    b = bounds[i]
    if b - a > maxf and bounds[i - 1] > a:
        fixed.append((a, bounds[i - 1] - 1)); a = bounds[i - 1]
    while b - a > maxf * 1.5:
        fixed.append((a, a + maxf - 1)); a += maxf
fixed.append((a, total - 1))
rng = opt("--range", None)
if rng:
    ra, rb = (int(v) for v in rng.split("-"))
    fixed = [(max(x, ra), min(y, rb)) for x, y in fixed if y >= ra and x <= rb]
print(f"{total} frames in {len(fixed)} chunks:", fixed, "| audio:", audio, flush=True)

parts = []
for k, (x, y) in enumerate(fixed):
    out = os.path.join(out_dir, "chunks", f"{name}_{k:02d}_{x:04d}-{y:04d}.mp4")
    parts.append(out)
    if os.path.exists(out) and os.path.getsize(out) > 10000:
        print("chunk", k, "exists, skipping", flush=True); continue
    for attempt in range(3):
        t0 = time.time()
        cmd = (f'npx remotion render "{entry}" TughlaqShort "{out}" --codec h264 --crf {crf} --scale {scale} --gl=angle '
               f'--concurrency={conc} --frames={x}-{y} --timeout=240000 --log=error')
        r = subprocess.run(cmd, shell=True, env=env, capture_output=True, text=True, encoding="utf-8", errors="replace")
        ok = r.returncode == 0 and os.path.exists(out)
        bad = blank_frames(out) if ok else []
        if bad:  # GPU-contention white / black frames: never let them into a review or final
            ok = False
            r = type(r)(r.args, 1, r.stdout + " | BLANK FRAMES in chunk (local idx): " + str(bad[:40]), r.stderr)
        print(f"chunk {k} [{x}-{y}] attempt {attempt + 1}: {'ok' if ok else 'FAILED'}{f' (blank frames {bad[:8]})' if bad else ''}"
              f" in {time.time() - t0:.0f} s", flush=True)
        if ok: break
        open(os.path.join(out_dir, "chunks", f"{name}_{k:02d}_fail{attempt}.log"), "w", encoding="utf-8").write(r.stdout[-20000:] + r.stderr[-20000:])
        if os.path.exists(out): os.remove(out)
    else:
        sys.exit(f"chunk {k} failed 3 times")

raw = os.path.join(out_dir, f"{name}_raw.mp4")
cmd = ["ffmpeg", "-v", "error", "-y"]
for p in parts: cmd += ["-i", p]
cmd += ["-filter_complex", "".join(f"[{i}:v:0]" for i in range(len(parts))) + f"concat=n={len(parts)}:v=1:a=0[v]", "-map", "[v]",
        "-c:v", "libx264", "-crf", opt("--final-crf", "16"), "-preset", "slow", "-pix_fmt", "yuv420p", "-r", "30", "-fps_mode", "cfr", raw]
subprocess.run(cmd, check=True)
final = os.path.join(out_dir, f"{name}.mp4")
if audio:
    cut = ["-ss", f"{fixed[0][0] / 30:.4f}", "-t", f"{(fixed[-1][1] - fixed[0][0] + 1) / 30:.4f}"] if rng else []
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", raw, *cut, "-i", audio, "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy",
                    "-c:a", "aac", "-b:a", "320k", "-ar", "48000", "-movflags", "+faststart", final], check=True)
else:
    os.replace(raw, final)
nf = subprocess.run(["ffprobe", "-v", "error", "-count_frames", "-select_streams", "v:0", "-show_entries", "stream=nb_read_frames", "-of", "csv=p=0", final],
                    capture_output=True, text=True).stdout.strip()
print("final:", final, "frames:", nf, "expected:", (fixed[-1][1] - fixed[0][0] + 1) if rng else total, flush=True)
if rng:
    sys.exit(0)
q = subprocess.run([PY, "-I", "scripts/short_qa.py", final, os.path.join(out_dir, "qa"), os.path.join(out_dir, "shots.json")], capture_output=True, text=True, encoding="utf-8", errors="replace")
open(os.path.join(out_dir, f"{name}_qa.txt"), "w", encoding="utf-8").write(q.stdout + q.stderr)
print(q.stdout[-3000:], flush=True)
