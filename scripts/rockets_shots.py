# Export the Mysore rockets short's shot boundaries / dissolves / hard cuts as short_qa.py metadata (shots.json). The numbers
# come from the engine's own shots.ts + timing.ts (run in node by scripts/rockets-meta.mjs), i.e. from the canonical
# words aligned to the current words.json: no re-implementation, no regex on story.ts.
# usage: ./.venv/Scripts/python.exe scripts/rockets_shots.py <out.json> [--dir src/videos/rockets] [--words other.json]
import json, os, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
args = sys.argv[1:]
if not args:
    sys.exit("usage: rockets_shots.py <out.json> [--dir src/videos/rockets] [--words other.json]")
opt = lambda k, d: args[args.index(k) + 1] if k in args else d
cmd = ["node", os.path.join(ROOT, "scripts", "rockets-meta.mjs"), "shots", "--dir", opt("--dir", "src/videos/rockets")]
if "--words" in args:
    cmd += ["--words", opt("--words", "")]
r = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, encoding="utf-8")
if r.returncode != 0:
    sys.exit("rockets-meta.mjs failed:\n" + r.stderr[-4000:])
m = json.loads(r.stdout)
meta = {"shots": [{"id": s["id"], "label": s.get("label", str(s["id"])), "a": s["a"], "b": s["b"], "set": s["set"], "light": s["light"], "seq": s["seq"]} for s in m["shots"]],
        "xfade": m["xfade"], "cuts": m["cuts"], "total": m["total"]}
os.makedirs(os.path.dirname(os.path.abspath(args[0])), exist_ok=True)
json.dump(meta, open(args[0], "w"), indent=1)
print(f"{len(meta['shots'])} shots, total {meta['total']} frames, {len(meta['xfade'])} dissolves, hard cuts at {meta['cuts']} -> {args[0]}")
