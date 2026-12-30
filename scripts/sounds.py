"""The studio's sound shelf: real recordings from Openverse (public domain only), chosen by ear.
  have:    ./.venv/Scripts/python.exe scripts/sounds.py have                       what is on the shelf already: look here first
  listen:  ./.venv/Scripts/python.exe scripts/sounds.py listen "door knob" "a metal door knob turns with a click"
           (search words, then what it must SOUND like: downloads the best 8 and ranks them by what the ears hear)
  keep:    ./.venv/Scripts/python.exe scripts/sounds.py keep <id> <name> "<what it sounds like>" [--at 3.2 --len 1.4]
keep writes shorts/sounds/<name>.wav and its source and licence into sounds.json. Openverse gives 10 searches a day
without an account, so searches are cached: use two or three broad words. Nothing good? ears.py make, then our own code."""
import json, re, sys, urllib.error, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import ears

SHELF, CACHE = ears.ROOT / "shorts" / "sounds", ears.HOME / "openverse"
LIST = SHELF / "sounds.json"
HOSTS = ("https://api.openverse.org/v1/audio/", "https://cdn.freesound.org/previews/", "https://upload.wikimedia.org/")
FREE = {"cc0", "pdm"}   # no credit needed, commercial use allowed


class Stay(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, new):
        return super().redirect_request(req, fp, code, msg, headers, new) if new.startswith(HOSTS) else None


def web(url):
    if not url.startswith(HOSTS): raise ValueError(f"not an allowed address: {url}")
    r = urllib.request.build_opener(Stay).open(urllib.request.Request(url, headers={"User-Agent": "short-film-sound-fetch/1.0"}), timeout=60)
    with r: return r.read(60_000_000), r.headers


def search(words):
    f = CACHE / ("search_" + re.sub(r"\W+", "_", words.lower()) + ".json")
    if not f.exists():
        q = urllib.parse.urlencode({"q": words, "license": ",".join(sorted(FREE)), "page_size": 20})
        try: b, h = web(f"{HOSTS[0]}?{q}")
        except urllib.error.HTTPError as e: sys.exit("Openverse: the 10 searches of today are used up; take the next source or wait" if e.code == 429 else f"Openverse answered {e.code}")
        CACHE.mkdir(parents=True, exist_ok=True); f.write_bytes(b); print("searches left today:", h.get("x-ratelimit-available-anon_search", "?"))
    return [r for r in json.loads(f.read_text("utf-8"))["results"] if r["license"] in FREE and r["url"].startswith(HOSTS)]


def file_of(r):
    f = CACHE / (r["id"] + Path(urllib.parse.urlparse(r["url"]).path).suffix)
    if not f.exists(): f.write_bytes(web(r["url"])[0])
    return f


def listen(words, want, n=8):
    ears.inside()
    from earshot import api
    rows = [r for r in search(words) if 100 < (r["duration"] or 0) < 180_000][:n]
    if not rows: print("nothing free found: try broader words, then  ears.py sounds --search"); return
    def get(r):
        try: return file_of(r)
        except Exception as e: print("  skipped", r["title"], e)
    with ThreadPoolExecutor(4) as ex: files = list(ex.map(get, rows))
    out = []
    for r, f in zip(rows, files):
        if not f: continue
        try:
            s = api.find(str(f), want, top=1, end=min(r["duration"] / 1000, 40) if r["duration"] > 40_000 else None)["segments"][0]
            real = api.realness(str(f), s["start"], s["end"])
            out.append((s["z"], r, s, real.get("p_real")))
        except Exception as e: print("  could not hear", r["title"], str(e)[:90])
    print("z: 3+ strong, 2.5 plausible, under 2 not it\n    z  real  best part        id        title")
    for z, r, s, real in sorted(out, key=lambda o: -o[0]):
        print(f"{z:5.1f}  {real if real is None else format(real, '.2f')}  {s['start']:6.2f}-{s['end']:6.2f} s  {r['id'][:8]}  {r['title'][:46]}  ({r['duration'] / 1000:.1f} s, {r['creator']})")


def keep(sid, name, want, at=0.0, length=None):
    import subprocess
    if not re.fullmatch(r"[a-z][a-z0-9_]*", name): sys.exit("name: small letters, digits and _")
    have = json.loads(LIST.read_text("utf-8")) if LIST.exists() else {}
    if name in have: sys.exit(f"{name} is on the shelf already: choose another name")
    if len(sid) < 8: sys.exit("give at least 8 signs of the id")
    r = next((r for f in CACHE.glob("search_*.json") for r in json.loads(f.read_text("utf-8"))["results"] if r["id"].startswith(sid)), None)
    if not r or r["license"] not in FREE: sys.exit("no free recording with this id in the searches so far")
    SHELF.mkdir(parents=True, exist_ok=True); out = SHELF / f"{name}.wav"
    cut = ["-ss", str(at)] + (["-t", str(length)] if length else [])
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(file_of(r)), *cut, "-ar", "48000", "-c:a", "pcm_s24le", str(out)], check=True)
    have[name] = {"sounds_like": want, "title": r["title"], "creator": r["creator"], "license": r["license"], "license_url": r["license_url"],
                  "page": r["foreign_landing_url"], "openverse": r["id"], "at": at, "len": length}
    LIST.write_text(json.dumps(have, indent=1, ensure_ascii=False) + "\n", "utf-8", newline="\n"); print(f"{out.name}: {r['title']} by {r['creator']} ({r['license']}); check the licence on {r['foreign_landing_url']}")


if __name__ == "__main__":
    v = sys.argv[1:]; opt = lambda k: float(v[v.index(k) + 1]) if k in v else None
    p = [x for i, x in enumerate(v) if not x.startswith("--") and (i == 0 or not v[i - 1].startswith("--"))]
    if p == ["have"]:
        for k, r in (json.loads(LIST.read_text("utf-8")) if LIST.exists() else {}).items(): print(f"{k:18} {r['sounds_like']}")
    elif p[:1] == ["listen"] and len(p) == 3: listen(p[1], p[2])
    elif p[:1] == ["keep"] and len(p) == 4: keep(p[1], p[2], p[3], opt("--at") or 0.0, opt("--len"))
    else: sys.exit(__doc__)
