# Export "Birbal's Khichdi"'s shot boundaries / dissolves / hard cuts as short_qa.py metadata (shots.json). The numbers
# come from the engine's own shots.ts + timing.ts (run in node by scripts/birbal-meta.mjs), i.e. from the canonical
# words aligned to the current words.json: no re-implementation, no regex on story.ts.
# usage: ./.venv/Scripts/python.exe scripts/birbal_shots.py <out.json> [--dir src/videos/birbal] [--words other.json]
import json, os, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
args = sys.argv[1:]
if not args:
    sys.exit("usage: birbal_shots.py <out.json> [--dir src/videos/birbal] [--words other.json]")
opt = lambda k, d: args[args.index(k) + 1] if k in args else d
cmd = ["node", os.path.join(ROOT, "scripts", "birbal-meta.mjs"), "shots", "--json", "--dir", opt("--dir", "src/videos/birbal")]
if "--words" in args:
    cmd += ["--words", opt("--words", "")]
r = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, encoding="utf-8")
if r.returncode != 0:
    sys.exit("birbal-meta.mjs failed:\n" + r.stderr[-4000:])
m = json.loads(r.stdout)
meta = {"shots": [{"id": s["id"], "label": s.get("label", str(s["id"])), "a": s["a"], "b": s["b"], "set": s["set"], "light": s["light"], "seq": s["seq"], "master": s["master"], "move": s["move"], "in": s["in"]} for s in m["shots"]],
        # joins are continuous (no transition): QA must NOT expect a cut or a dissolve there
        "xfade": m["xfade"], "cuts": m["cuts"], "joins": m["joins"], "matches": m["matches"], "total": m["total"]}
os.makedirs(os.path.dirname(os.path.abspath(args[0])), exist_ok=True)
json.dump(meta, open(args[0], "w"), indent=1)
print(f"{len(meta['shots'])} shots, total {meta['total']} frames, {len(meta['xfade'])} dissolves, hard cuts at {meta['cuts']} -> {args[0]}")
