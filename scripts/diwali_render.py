# Chunked render of the Diwali short: each chunk (cut at shot boundaries, <= MAXF frames) renders in a FRESH browser,
# so GPU memory (textures, shadow maps, mirror targets of every place visited) never accumulates past what one chunk
# needs; a failed chunk is retried alone. Chunks are joined losslessly (concat demuxer, stream copy), the sound mix is
# muxed in (-map 0:v:0 -map 1:a:0) and the frame-by-frame QA runs on the result.
# usage: python scripts/diwali_render.py <out_dir> <name> [--scale 1] [--crf 18] [--maxf 360] [--conc 2]
import json, os, subprocess, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
args = sys.argv[1:]
out_dir, name = args[0], args[1]
opt = lambda k, d: args[args.index(k) + 1] if k in args else d
scale, crf, maxf, conc = opt("--scale", "1"), opt("--crf", "18"), int(opt("--maxf", "360")), opt("--conc", "2")
os.makedirs(os.path.join(out_dir, "chunks"), exist_ok=True)
TMP = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "remotion-tmp").replace("\\", "/")
env = dict(os.environ, TEMP=TMP, TMP=TMP)
PY = os.path.join(ROOT, ".venv", "Scripts", "python.exe")

subprocess.run([PY, "-I", "scripts/diwali_shots.py", os.path.join(out_dir, "shots.json")], check=True)
meta = json.load(open(os.path.join(out_dir, "shots.json")))
total = meta["total"]
# chunk boundaries at shot starts: walk the shots in order and close a chunk before a shot that would push it past
# maxf frames (a single shot longer than maxf becomes its own chunk)
bounds = sorted(set([s["a"] for s in meta["shots"]] + [total]))
fixed, a = [], 0
for i in range(1, len(bounds)):
    b = bounds[i]
    if b - a > maxf and bounds[i - 1] > a:
        fixed.append((a, bounds[i - 1] - 1)); a = bounds[i - 1]
fixed.append((a, total - 1))
print(f"{total} frames in {len(fixed)} chunks:", fixed, flush=True)

parts = []
for k, (x, y) in enumerate(fixed):
    out = os.path.join(out_dir, "chunks", f"{name}_{k:02d}_{x:04d}-{y:04d}.mp4")
    parts.append(out)
    if os.path.exists(out) and os.path.getsize(out) > 10000:
        print("chunk", k, "exists, skipping", flush=True); continue
    for attempt in range(3):
        t0 = time.time()
        cmd = f'npx remotion render src/index.ts DiwaliShort "{out}" --codec h264 --crf {crf} --scale {scale} --gl=angle --concurrency={conc} --frames={x}-{y} --timeout=240000 --log=error'
        r = subprocess.run(cmd, shell=True, env=env, capture_output=True, text=True, encoding="utf-8", errors="replace")
        ok = r.returncode == 0 and os.path.exists(out)
        print(f"chunk {k} [{x}-{y}] attempt {attempt + 1}: {'ok' if ok else 'FAILED'} in {time.time() - t0:.0f} s", flush=True)
        if ok: break
        open(os.path.join(out_dir, "chunks", f"{name}_{k:02d}_fail{attempt}.log"), "w", encoding="utf-8").write(r.stdout[-20000:] + r.stderr[-20000:])
        if os.path.exists(out): os.remove(out)
    else:
        sys.exit(f"chunk {k} failed 3 times")

# exact join: every chunk is DECODED and the frames are concatenated by the concat filter, then encoded once at a
# constant 30 fps (stream-copy joins broke at the seams: container padding drifted the timestamps, and raw H.264
# concatenation dropped/reordered the B-frames around every seam). Chunks render near-lossless (--crf low).
raw = os.path.join(out_dir, f"{name}_raw.mp4")
cmd = ["ffmpeg", "-v", "error", "-y"]
for p in parts: cmd += ["-i", p]
cmd += ["-filter_complex", "".join(f"[{i}:v:0]" for i in range(len(parts))) + f"concat=n={len(parts)}:v=1:a=0[v]", "-map", "[v]",
        "-c:v", "libx264", "-crf", opt("--final-crf", "16"), "-preset", "slow", "-pix_fmt", "yuv420p", "-r", "30", "-fps_mode", "cfr", raw]
subprocess.run(cmd, check=True)
final = os.path.join(out_dir, f"{name}.mp4")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", raw, "-i", "shorts/diwali/audio/mix.wav", "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy",
                "-c:a", "aac", "-b:a", "320k", "-ar", "48000", "-movflags", "+faststart", final], check=True)
nf = subprocess.run(["ffprobe", "-v", "error", "-count_frames", "-select_streams", "v:0", "-show_entries", "stream=nb_read_frames", "-of", "csv=p=0", final],
                    capture_output=True, text=True).stdout.strip()
print("final:", final, "frames:", nf, "expected:", total, flush=True)
q = subprocess.run([PY, "-I", "scripts/short_qa.py", final, os.path.join(out_dir, "qa"), os.path.join(out_dir, "shots.json")], capture_output=True, text=True, encoding="utf-8", errors="replace")
open(os.path.join(out_dir, f"{name}_qa.txt"), "w", encoding="utf-8").write(q.stdout + q.stderr)
print(q.stdout[-3000:], flush=True)
