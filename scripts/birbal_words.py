# Alignment report for "Birbal's Khichdi": how well a speech-to-text transcript (words.json from scripts/transcribe.py)
# matches the canonical script (src/videos/birbal/script.ts), and the timing the film will get from it. The alignment
# is the ENGINE'S OWN code (align.ts / timing.ts, run in node by scripts/birbal-meta.mjs), not a re-implementation.
#   ./.venv/Scripts/python.exe scripts/birbal_words.py <transcript.json> [--dir src/videos/birbal] [--out report.txt]
#   ./.venv/Scripts/python.exe scripts/birbal_words.py --provisional <out.json> [--rate 3.3] [--gap 0.25] [--wait 0.6]
# The second form writes a PROVISIONAL transcript of the canonical words (about `rate` words/s overall, `gap` s between
# sentences, a `wait` s pause before "Wait, what?"), used until the real voice is recorded.
# Workflow for a new voice: transcribe.py voice.wav words_new.json -> this report -> fix the transcript by hand if a
# word is badly heard (or accept: misses are interpolated) -> copy to src/videos/birbal/words.json -> re-render.
import json, os, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
args = sys.argv[1:]
opt = lambda k, d: args[args.index(k) + 1] if k in args else d
DIR = opt("--dir", "src/videos/birbal")


def meta(*a):
    r = subprocess.run(["node", os.path.join(ROOT, "scripts", "birbal-meta.mjs"), *a, "--dir", DIR], cwd=ROOT, capture_output=True, text=True, encoding="utf-8")
    if r.returncode != 0:
        sys.exit("birbal-meta.mjs failed:\n" + r.stderr[-4000:])
    return json.loads(r.stdout)


if "--provisional" in args:
    out = opt("--provisional", None)
    rate, gap, wait = float(opt("--rate", "3.3")), float(opt("--gap", "0.25")), float(opt("--wait", "0.6"))
    words = meta("canon")["words"]
    spoken = lambda t: sum(c.isalnum() for c in (t))
    pause = []
    for k, w in enumerate(words):
        t = w["text"]
        nxt = words[k + 1]["text"] if k + 1 < len(words) else None
        if nxt is None: p = 0.0
        elif nxt.startswith("Wait"): p = wait          # "[pause] Wait, what?"
        elif t[-1] in ".?!": p = gap
        elif t[-1] == ":": p = 0.15
        elif t[-1] in ",;": p = 0.1
        else: p = 0.0
        pause.append(p)
    dur = [0.10 + 0.045 * spoken(w["text"]) for w in words]
    target = len(words) / rate                          # whole speech span, pauses included
    k = (target - sum(pause)) / sum(dur)
    t, res = 0.2, []
    for w, d, p in zip(words, dur, pause):
        e = t + d * k
        res.append({"w": w["text"], "s": round(t, 3), "e": round(e, 3)})
        t = e + p
    with open(out, "w", encoding="utf-8") as f:
        json.dump(res, f, indent=1)
    span = res[-1]["e"] - res[0]["s"]
    print(f"provisional transcript: {len(res)} words, {span:.2f} s speech span, {len(res) / span:.2f} w/s overall, "
          f"{sum(1 for p in pause if p == gap)} sentence gaps of {gap} s, pause {wait} s before 'Wait' -> {out}")
    sys.exit(0)

src = args[0] if args and not args[0].startswith("--") else os.path.join(DIR, "words.json")
al = meta("align", src)
tm = meta("timing", "--words", src)
st = al["stats"]
L = []
L.append(f"ALIGNMENT  {src}")
L.append(f"  canonical words {st['canon']}, transcript words {st['transcript']}")
L.append(f"  matched {st['hit']}, substituted {st['subst']} (timed from the word heard instead), missing {st['miss']} (interpolated), "
         f"extra transcript words {st['extra']} (ignored)")
ok = st["miss"] == 0 and st["subst"] == 0
L.append(f"  CAPTION WORDS MATCHED: {st['hit']} / {st['canon']}   verdict: " + ("OK" if ok else "CHECK the words below (add a HEARD alias in script.ts, or hand-fix the transcript)"))
rp = al.get("repaired", [])
if rp:
    L.append("REPAIRED zero-length transcript tokens (align.ts repairTranscript; words.json itself is untouched):")
    for w in rp: L.append(f"  token {w['j']:3d} {w['w']!r:14} now {w['s']:.2f}-{w['e']:.2f} s")
key = lambda x: "".join(c for c in x.lower() if c.isalnum())
al_alias = [w for w in al["words"] if w["how"] == "hit" and key(w["text"]) != key(w["heard"])]
if al_alias:
    L.append("MATCHED THROUGH AN ALIAS OR A SHARED TOKEN (caption word <- heard; script.ts HEARD):")
    for w in al_alias: L.append(f"  line {w['line']:2d} word {w['i']:2d}  {w['text']!r:12} <- {w['heard']!r:16} {w['s']:7.2f}-{w['e']:.2f} s")
sub = [w for w in al["words"] if w["how"] == "subst"]
mis = [w for w in al["words"] if w["how"] == "miss"]
if sub:
    L.append("SUBSTITUTED (canonical <- heard):")
    for w in sub: L.append(f"  line {w['line']:2d} word {w['i']:2d}  {w['text']!r:18} <- {w['heard']!r:18} {w['s']:7.2f}-{w['e']:.2f} s")
if mis:
    L.append("MISSING (interpolated between neighbours):")
    for w in mis: L.append(f"  line {w['line']:2d} word {w['i']:2d}  {w['text']!r:18} {w['s']:7.2f}-{w['e']:.2f} s")
if al["extra"]:
    L.append("EXTRA transcript words (vocalisations, ad-libs; ignored):")
    L.append("  " + ", ".join(f"{x['w']!r}@{x['s']:.2f}" for x in al["extra"][:60]))
ws = al["words"]
span = ws[-1]["e"] - ws[0]["s"]
L.append(f"TIMING  speech {ws[0]['s']:.2f}-{ws[-1]['e']:.2f} s ({span:.2f} s), {len(ws) / max(span, 1e-6):.2f} words/s overall; "
         f"TOTAL {tm['total']} frames = {tm['total'] / tm['fps']:.2f} s (last word end + {tm['tail']} s)")
L.append("  line  start     end    dur  first words")
for ln in tm["lines"]:
    first = " ".join(w["text"] for w in ws if w["line"] == ln["line"])[:58]
    L.append(f"  {ln['line']:4d} {ln['s']:6.2f} {ln['e']:7.2f} {ln['e'] - ln['s']:6.2f}  {first}")
gaps = [(ws[i]["s"] - ws[i - 1]["e"], ws[i - 1]["text"], ws[i]["text"], ws[i]["s"]) for i in range(1, len(ws))]
big = sorted([g for g in gaps if g[0] > 0.4], reverse=True)
if big:
    L.append("PAUSES > 0.4 s:")
    for g, a, b, s in big[:20]: L.append(f"  {g:5.2f} s before {b!r} ({s:.2f} s), after {a!r}")
short = [w for w in ws if w["e"] - w["s"] < 0.06]
if short:
    L.append("VERY SHORT words (< 0.06 s, captions may flash): " + ", ".join(f"{w['text']!r}@{w['s']:.2f}" for w in short[:30]))
rep = "\n".join(L)
print(rep)
if "--out" in args:
    with open(opt("--out", "report.txt"), "w", encoding="utf-8") as f: f.write(rep + "\n")
sys.exit(0 if ok else 1)
