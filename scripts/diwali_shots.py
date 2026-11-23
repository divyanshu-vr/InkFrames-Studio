# Export shot boundaries / flash / crossfades of the Diwali short as short_qa.py metadata (shots.json), applying the
# same re-voice warp F() as timing.ts (first-take frames in story.ts -> current words.json).
# usage: python scripts/diwali_shots.py <out.json>
import json, math, re, sys

D = "src/videos/diwali/"
FPS = 30
w1 = json.load(open(D + "words_v1.json", encoding="utf-8")); w = json.load(open(D + "words.json", encoding="utf-8"))
total = math.ceil(w[-1]["e"] * FPS) + 14
old = [0] + [x["s"] * FPS for x in w1] + [math.ceil(w1[-1]["e"] * FPS) + 14]
new = [0] + [x["s"] * FPS for x in w] + [total]
def F(f):
    if f <= 0: return f
    i = 1
    while i < len(old) - 1 and old[i] < f: i += 1
    a, b = old[i - 1], old[i]; k = (f - a) / (b - a) if b > a else 0
    return round(new[i - 1] + (new[i] - new[i - 1]) * min(1, max(0, k)) + (f - b if f > b else 0))
src = open(D + "story.ts", encoding="utf-8").read()
shots = [{"id": int(m[0]), "a": F(int(m[1])), "b": total if m[2] == "TOTAL" else F(int(m[3]))}
         for m in re.findall(r"\{ id: (\d+), a: F\((\d+)\), b: (TOTAL|F\((\d+)\))", src)]
xf = {int(k): int(v) for k, v in re.findall(r"(\d+): (\d+)", re.search(r"export const XFADE[^{]*\{([^}]*)\}", src).group(1))}
flash = F(int(re.search(r"export const FLASH_AT = F\((\d+)\)", src).group(1)))
starts = {s["id"]: s["a"] for s in shots}
meta = {"shots": shots, "flash": [flash, flash + 4], "xfade": [[starts[i] - x // 2 - 1, starts[i] + x // 2 + 1] for i, x in xf.items()], "total": total}
json.dump(meta, open(sys.argv[1], "w"), indent=1)
print(f"{len(shots)} shots, total {total} frames, flash {flash}, {len(xf)} crossfades -> {sys.argv[1]}")
