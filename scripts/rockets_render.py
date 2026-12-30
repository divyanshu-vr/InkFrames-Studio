# Chunked render of the Mysore rockets short (review or final), the Tughlaq tool (tughlaq_render.py) for this film: each
# chunk (cut at shot boundaries, <= maxf frames) renders in a FRESH browser (a new `npx remotion render` process), so
# GPU memory never accumulates past what one chunk needs; a chunk with flat white / black frames (a lost WebGL context)
# is rejected; a failed chunk is retried alone (3 tries). Chunks are joined with the ffmpeg concat FILTER (decode + one
# re-encode at constant 30 fps; stream-copy joins dropped / reordered frames at the seams), the audio is muxed in
# (-map 0:v:0 -map 1:a:0: Remotion writes a silent track) and the frame-by-frame QA runs on the result with the
# engine's own shot metadata (rockets_shots.py).
# usage: ./.venv/Scripts/python.exe scripts/rockets_render.py <out_dir> <name> [--scale 1] [--crf 18] [--final-crf 16]
#          [--maxf 360] [--conc 2] [--entry src/index.ts] [--audio <wav>] [--range a-b] [--preview] [--props <json|file>]
#   review: rockets_render.py out/rockets/review review --scale 0.5 --preview
#   final : rockets_render.py out/rockets/final rockets_final_2k --scale 1.3333333333333333 --crf 14
# Audio: --audio, else shorts/rockets/audio/mix.wav when the sound mix exists, else public/rockets/voice.wav.
# --range a-b renders only film frames a..b (a partial review; the audio is cut to match; QA is skipped).
# --preview burns the shot label (plan shot, set, light, frame) into every frame: review renders only, never a final.
# --props passes inputProps to the composition (a JSON string or a .json file), merged with --preview.
import json, os, subprocess, sys, time

import numpy as np


def blank_frames(path):
    """frame indices of a chunk that are a flat field of ANY level (a lost WebGL context under GPU contention renders
    pure white / black frames, and SCENE-B's v1 render had flat grey std-0 frames that a white/black-only test missed):
    decoded at 48x86 grey, flat = std < 1.5 at any mean. Real content always keeps structure: SCENE-B's battle-to-chart
    whiteout measures std >= 7.9 (mean <= 242) and SCENE-C's flattest frame 27.8 on these rows (2026-11-08 scan).
    The burned-in captions (rows ~55-88 % of the height) and the --preview HUD (top ~9 %) are drawn ON TOP of a lost
    context's field, so flatness is judged on the rows outside them (CAMERA 2026-11-08: white frames under
    captions slipped through)."""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vf", "scale=48:86", "-f", "rawvideo", "-pix_fmt", "gray", "-"],
                         capture_output=True).stdout
    if not raw:
        return [-1]
    fr = np.frombuffer(raw, np.uint8).reshape(-1, 86, 48).astype(np.float32)
    fr = fr[:, np.r_[8:47, 76:86], :]  # skip the HUD rows (0-7) and the caption band (47-75)
    m, sd = fr.mean((1, 2)), fr.std((1, 2))
    return [int(i) for i in np.flatnonzero(sd < 1.5)]

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
args = sys.argv[1:]
if len(args) < 2:
    sys.exit("usage: rockets_render.py <out_dir> <name> [--scale 1] [--crf 18] [--maxf 360] [--conc 2] [--entry src/index.ts] [--audio wav] [--range a-b] [--preview] [--props json]")
out_dir, name = args[0], args[1]
opt = lambda k, d: args[args.index(k) + 1] if k in args else d
scale, crf, maxf, conc, entry = opt("--scale", "1"), opt("--crf", "18"), int(opt("--maxf", "360")), opt("--conc", "2"), opt("--entry", "src/index.ts")
audio = opt("--audio", None) or next((p for p in ["shorts/rockets/audio/mix.wav", "public/rockets/voice.wav"] if os.path.exists(p)), None)
os.makedirs(os.path.join(out_dir, "chunks"), exist_ok=True)
TMP = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "remotion-tmp").replace("\\", "/")
os.makedirs(TMP, exist_ok=True)
env = dict(os.environ, TEMP=TMP, TMP=TMP)
PY = os.path.join(ROOT, ".venv", "Scripts", "python.exe")

# the sandbox entry renders its own copy: derive the video folder for the shot metadata
vdir = "src/videos/rockets"
if "sandboxes" in entry.replace("\\", "/"):
    vdir = "src/videos/" + os.path.basename(os.path.dirname(os.path.abspath(entry)))
subprocess.run([PY, "-I", "scripts/rockets_shots.py", os.path.join(out_dir, "shots.json"), "--dir", vdir], check=True)
meta = json.load(open(os.path.join(out_dir, "shots.json")))
total = meta["total"]
# inputProps: --props (a JSON string or a .json file) + --preview (the shot label), handed to Remotion as a file
props = {}
if "--props" in args:
    pv = opt("--props", "{}")
    props = json.load(open(pv)) if os.path.exists(pv) else json.loads(pv)
if "--preview" in args:
    props["preview"] = True
props_arg = ""
if props:
    pf = os.path.abspath(os.path.join(out_dir, "props.json"))
    json.dump(props, open(pf, "w"))
    props_arg = f' --props="{pf}"'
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
        cmd = (f'npx remotion render "{entry}" RocketsShort "{out}" --codec h264 --crf {crf} --scale {scale} --gl=angle '
               f'--concurrency={conc} --frames={x}-{y} --timeout=240000 --log=error{props_arg}')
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
