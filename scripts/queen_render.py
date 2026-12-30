# Chunked render of "Queen's Khichdi" (review or final), the rockets tool (rockets_render.py) forked for this film: each
# chunk (cut at shot boundaries, <= maxf frames) renders in a FRESH browser (a new `npx remotion render` process), so
# GPU memory never accumulates past what one chunk needs; a chunk with flat white / black frames (a lost WebGL context)
# is rejected; a failed chunk is retried alone (3 tries). Chunks are joined with the ffmpeg concat FILTER (decode + one
# re-encode at constant 30 fps; stream-copy joins dropped / reordered frames at the seams), the audio is muxed in
# (-map 0:v:0 -map 1:a:0: Remotion writes a silent track) and the frame-by-frame QA runs on the result with the
# engine's own shot metadata (queen_shots.py).
# Every chunk waits for THE GPU QUEUE (remotion-tmp/queen-gpu.lock, scripts/queen_gpu.mjs), so a clip never renders
# while another agent's stills or clip do, and the bundle copies only public/queen.
# usage: ./.venv/Scripts/python.exe scripts/queen_render.py <out_dir> <name> [--scale 1] [--crf 18] [--final-crf 16]
#          [--maxf 180] [--conc 2] [--entry src/sandboxes/queen_main/index.tsx] [--audio <wav>] [--range a-b] [--preview] [--props <json|file>]
#   review: queen_render.py out/queen/review review --scale 0.5 --preview
#   final : queen_render.py out/queen/final queen_final_2k --scale 1.3333333333333333 --crf 14
# Audio: --audio, else shorts/queen/audio/mix.wav when the sound mix exists, else public/queen/voice.wav.
# --range a-b renders only film frames a..b (a partial review; the audio is cut to match; QA is skipped).
# --preview burns the shot label (plan shot, set, light, frame) into every frame: review renders only, never a final.
# --props passes inputProps to the composition (a JSON string or a .json file), merged with --preview.
import json, os, subprocess, sys, time, shutil, threading

import numpy as np


def blank_frames(path):
    """frame indices of a chunk that are a flat field of ANY level (a lost WebGL context under GPU contention renders
    pure white / black frames, and SCENE-B's v1 render had flat grey std-0 frames that a white/black-only test missed):
    decoded at 48x86 grey, flat = std < 1.5 at any mean. Real content always keeps structure: SCENE-B's battle-to-chart
    whiteout measures std >= 7.9 (mean <= 242) and SCENE-C's flattest frame 27.8 on these rows (2026-11-08 scan).
    The burned-in captions (rows ~55-88 % of the height) and the --preview HUD (bottom ~7 %) are drawn ON TOP of a lost
    context's field, so flatness is judged on the rows outside them (CAMERA 2026-11-08: white frames under
    captions slipped through)."""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vf", "scale=48:86", "-f", "rawvideo", "-pix_fmt", "gray", "-"],
                         capture_output=True).stdout
    if not raw:
        return [-1]
    fr = np.frombuffer(raw, np.uint8).reshape(-1, 86, 48).astype(np.float32)
    fr = fr[:, np.r_[0:47, 76:79], :]  # skip the caption band (rows 47-75) and the HUD rows (79-85: bottom-left)
    m, sd = fr.mean((1, 2)), fr.std((1, 2))
    return [int(i) for i in np.flatnonzero(sd < 1.5)]

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
args = sys.argv[1:]
if len(args) < 2:
    sys.exit("usage: queen_render.py <out_dir> <name> [--scale 1] [--crf 18] [--maxf 180] [--conc 2] [--entry src/sandboxes/queen_main/index.tsx] [--audio wav] [--range a-b] [--preview] [--props json]")
out_dir, name = args[0], args[1]
opt = lambda k, d: args[args.index(k) + 1] if k in args else d
scale, crf, maxf, conc, entry = opt("--scale", "1"), opt("--crf", "18"), int(opt("--maxf", "180")), opt("--conc", "2"), opt("--entry", "src/sandboxes/queen_main/index.tsx")
audio = opt("--audio", None) or next((p for p in ["shorts/queen/audio/mix.wav", "public/queen/voice.wav"] if os.path.exists(p)), None)
os.makedirs(os.path.join(out_dir, "chunks"), exist_ok=True)
TMP = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "remotion-tmp").replace("\\", "/")
os.makedirs(TMP, exist_ok=True)
env = dict(os.environ, TEMP=TMP, TMP=TMP)

# ---- THE GPU QUEUE (the protocol of scripts/queen_gpu.mjs): one lock directory, a heartbeat, stale after 120 s ----
LOCK, STALE_S = TMP + "/queen-gpu.lock", 120


class gpu_lock:
    """held per chunk, so stills of other agents get their turn between chunks"""
    def __init__(self, what): self.what = what
    def __enter__(self):
        t0, told = time.time(), 0.0
        while True:
            try:
                os.mkdir(LOCK); break
            except FileExistsError:
                try: age = time.time() - os.path.getmtime(LOCK)
                except OSError: continue
                if age > STALE_S:
                    dead = f"{LOCK}.dead-{os.getpid()}-{int(time.time() * 1000)}"
                    try: os.rename(LOCK, dead); shutil.rmtree(dead, ignore_errors=True); print("[gpu queue] removed a stale lock", flush=True)
                    except OSError: pass
                    continue
                if time.time() - told > 20:
                    told = time.time()
                    try: who = json.load(open(LOCK + "/owner.json"))
                    except Exception: who = {}
                    print(f"[gpu queue] waiting: {who.get('what', 'another render')} (pid {who.get('pid', '?')}) holds the GPU", flush=True)
                time.sleep(1.5)
        json.dump({"pid": os.getpid(), "what": self.what, "since": time.strftime("%Y-%m-%dT%H:%M:%S")}, open(LOCK + "/owner.json", "w"))
        self.stop = threading.Event()
        def beat():
            while not self.stop.wait(10):
                try: os.utime(LOCK, None)
                except OSError: pass
        threading.Thread(target=beat, daemon=True).start()
        if time.time() - t0 > 3: print(f"[gpu queue] got the GPU after {time.time() - t0:.0f} s", flush=True)
        return self
    def __exit__(self, *a):
        self.stop.set()
        try:
            if json.load(open(LOCK + "/owner.json")).get("pid") == os.getpid(): shutil.rmtree(LOCK, ignore_errors=True)
        except Exception: pass


def film_public():
    """mirror public/queen into remotion-tmp/queen-public/queen: a bundle copies this film's 29 MB, not every film's"""
    src, pub = os.path.join("public", "queen"), TMP + "/queen-public"
    dst = pub + "/queen"
    want = set()
    for d, _, fs in os.walk(src):
        for f in fs:
            rel = os.path.relpath(os.path.join(d, f), src); want.add(rel)
            a, b = os.path.join(src, rel), os.path.join(dst, rel)
            if not os.path.exists(b) or os.path.getsize(a) != os.path.getsize(b) or os.path.getmtime(b) < os.path.getmtime(a):
                os.makedirs(os.path.dirname(b), exist_ok=True); shutil.copy2(a, b)
    for d, _, fs in os.walk(dst):
        for f in fs:
            if os.path.relpath(os.path.join(d, f), dst) not in want: os.remove(os.path.join(d, f))
    return pub


PUBLIC = film_public()
PY = os.path.join(ROOT, ".venv", "Scripts", "python.exe")

# the sandbox entry renders its own copy: derive the video folder for the shot metadata
vdir = "src/videos/queen"
if "sandboxes" in entry.replace("\\", "/"):
    vdir = "src/videos/" + os.path.basename(os.path.dirname(os.path.abspath(entry)))
    if not os.path.isdir(vdir): vdir = "src/videos/queen"  # the main-check entry (src/sandboxes/queen_main) renders main
subprocess.run([PY, "-I", "scripts/queen_shots.py", os.path.join(out_dir, "shots.json"), "--dir", vdir], check=True)
meta = json.load(open(os.path.join(out_dir, "shots.json")))
# film frames an iris holds at full black (centred on each iris shot's start; 10 + 10 f, the black core +-3 f)
IRIS_BLACK = {f for sh in meta["shots"] if sh.get("in") == "iris" for f in range(sh["a"] - 3, sh["a"] + 4)}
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
        cmd = (f'npx remotion render "{entry}" QueenShort "{out}" --codec h264 --crf {crf} --scale {scale} --gl=angle '
               f'--concurrency={conc} --frames={x}-{y} --timeout=240000 --log=error --public-dir "{PUBLIC}"{props_arg}')
        with gpu_lock(f"clip {name} chunk {k} [{x}-{y}] -> {out_dir}"):
            r = subprocess.run(cmd, shell=True, env=env, capture_output=True, text=True, encoding="utf-8", errors="replace")
        ok = r.returncode == 0 and os.path.exists(out)
        bad = blank_frames(out) if ok else []
        # an IRIS closes to black on purpose (shots.ts XKIND "iris"): its middle frames are meant to be flat black
        bad = [i for i in bad if (x + i) not in IRIS_BLACK]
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
