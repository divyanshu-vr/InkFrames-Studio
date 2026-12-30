"""Hear a film the way a listener would: each sound alone, then the whole film (earshot, on this computer).
  ./.venv/Scripts/python.exe scripts/hear_film.py <solo folder>                     each sound: is it what it should be?
  ./.venv/Scripts/python.exe scripts/hear_film.py <solo folder> <film.mp4> <cues.json> <sheet.png>     and the film
The solo folder holds one wav per sound and want.json: {"name": "what it must sound like"} (sound.py solo writes it).
Every sound is also compared with the wishes of the others: a knob that is heard as a footstep fails."""
import json, sys
from pathlib import Path

import ears

if len(sys.argv) not in (2, 5): sys.exit(__doc__)
ears.inside()
from earshot import api

D = Path(sys.argv[1]); want = json.loads((D / "want.json").read_text("utf-8")); weak = []
real = {Path(r["path"]).stem: r.get("p_real") for r in api.realness_many([str(D / f"{k}.wav") for k in want])["files"] if r.get("path")}
print("z: 3+ strong, 2.5 plausible, 2 weak, under 2 no match.  real: .77+ recorded, under .17 made by code\n  sound         z  real  chosen  heard as")
for k, q in want.items():
    m = api.match(str(D / f"{k}.wav"), q, [w for w in dict.fromkeys(want.values()) if w != q]); b = m
    ok = b["z"] >= 2.5
    if not ok: weak.append(k)
    print(f"{' ' if ok else '!'} {k:12} {b['z']:5.1f}  {real.get(k) if real.get(k) is None else format(real[k], '.2f')}  {b['p_vs_alts'] or 0:5.0%}   {', '.join(x['term'] for x in m['closest_vocab'][:3])}")
print("replace first:", ", ".join(weak) or "nothing")
if len(sys.argv) == 5:
    film, cues, png = sys.argv[2:]; t = api.timeline(film, cues=cues); print("\n" + t["summary"]); print(api.sheet(film, png, cues=cues, tl=t)["png"])
