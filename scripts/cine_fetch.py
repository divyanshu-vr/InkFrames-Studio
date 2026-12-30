"""Photo textures from Poly Haven (CC0). ALWAYS look here first; bake with cine_tex.py only when nothing fits.
  search:  ./.venv/Scripts/python.exe scripts/cine_fetch.py search "red brick wall old"     -> list + out/cine/textures.jpg
  get:     ./.venv/Scripts/python.exe scripts/cine_fetch.py get <id> <name> [--loose] [--res 2k]
get writes public/cine/tex/<name>_c|_n|_m.jpg and the entry in src/videos/cine/photos.json; then pbr("<name>") works.
--loose = gravel, soil, plaster: a random surface whose repeat the engine may break up (never bricks, tiles, planks)."""
import hashlib, io, json, re, sys, urllib.request
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
TEX, LIST = ROOT / "public" / "cine" / "tex", ROOT / "src" / "videos" / "cine" / "photos.json"
BAKED = {"ballast", "slab", "brick", "plaster", "wood", "iron", "earth", "cloth", "puff"}
HOSTS = ("https://api.polyhaven.com/", "https://dl.polyhaven.org/", "https://cdn.polyhaven.com/")


def web(url):
    if not url.startswith(HOSTS): sys.exit(f"not a Poly Haven address: {url}")
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "short-film-texture-fetch/1.0"}), timeout=60) as r: return r.read()


def assets(): return json.loads(web("https://api.polyhaven.com/assets?t=textures"))
def square(a): d = a.get("dimensions") or [0, 0]; return d[0] > 0 and abs(d[0] / d[1] - 1) < .02


def search(words):
    hits = []
    for k, a in assets().items():
        strong = " ".join([k.replace("_", " "), a["name"], *a["tags"], *a["categories"]]).lower(); weak = (a.get("description") or "").lower()
        n = sum(3 if re.search(rf"\b{re.escape(w)}", strong) else 1 if re.search(rf"\b{re.escape(w)}", weak) else 0 for w in words)
        if n and square(a): hits.append((n, a.get("download_count", 0), k, a))
    hits = sorted(hits, key=lambda h: h[:2], reverse=True)[:10]
    if not hits: print("nothing found: try other words, then bake it with cine_tex.py"); return
    S = Image.new("RGB", (5 * 260, 2 * 285), "#222")
    for i, (n, _, k, a) in enumerate(hits):
        print(f"{k:32} {a['dimensions'][0] / 1000:5.1f} m  {(a.get('description') or a['name'])[:90]}")
        t = Image.open(io.BytesIO(web(a["thumbnail_url"]))).convert("RGBA").resize((256, 256)); S.paste(t, (i % 5 * 260, i // 5 * 285), t); ImageDraw.Draw(S).text((i % 5 * 260 + 4, i // 5 * 285 + 262), k, fill="white")
    out = ROOT / "out" / "cine" / "textures.jpg"; out.parent.mkdir(parents=True, exist_ok=True); S.save(out, quality=88); print("look at", out)


def get(aid, name, loose, res):
    if not re.fullmatch(r"[a-z][a-z0-9]*", name) or name in BAKED: sys.exit("name: small letters and digits, and not one of the baked ones: " + ", ".join(sorted(BAKED)))
    a = assets().get(aid) or sys.exit(f"Poly Haven has no texture '{aid}'")
    if not square(a): sys.exit(f"{aid} is not square; the engine tiles squares only")
    F = json.loads(web(f"https://api.polyhaven.com/files/{aid}")); total = 0

    def pic(kind, mode):
        nonlocal total
        f = (F.get(kind) or {}).get(res, {}).get("jpg")
        if not f: return None
        b = web(f["url"]); total += len(b)
        if hashlib.md5(b).hexdigest() != f["md5"]: sys.exit(f"{f['url']}: damaged download")
        return Image.open(io.BytesIO(b)).convert(mode)
    c, n, arm = pic("Diffuse", "RGB"), pic("nor_gl", "RGB"), pic("arm", "RGB")
    if not c or not n: sys.exit(f"{aid} has no {res} colour or normal map")
    ao, rough = arm.split()[:2] if arm else (pic("AO", "L") or Image.new("L", c.size, 255), pic("Rough", "L") or sys.exit(f"{aid} has no roughness map"))
    h = np.asarray((pic("Displacement", "L") or Image.new("L", c.size, 128)).resize(c.size), float); lo, hi = np.percentile(h, (.5, 99.5))
    h = Image.fromarray((np.clip((h - lo) / max(hi - lo, 1), 0, 1) * 255).astype(np.uint8))  # full range: puddles fill the low spots
    TEX.mkdir(parents=True, exist_ok=True)
    for suf, im in (("c", c), ("n", n), ("m", Image.merge("RGB", (ao.resize(c.size), rough.resize(c.size), h)))): im.save(TEX / f"{name}_{suf}.jpg", quality=92, subsampling=0)
    L = json.loads(LIST.read_text("utf-8")); L[name] = {"id": aid, "tile": a["dimensions"][0] / 1000, "loose": loose}
    LIST.write_text(json.dumps(L, indent=1) + "\n", "utf-8", newline="\n"); print(f"{name}: {aid}, {L[name]['tile']} m tile, {total / 1e6:.1f} MB from Poly Haven (CC0)")


if __name__ == "__main__":
    v = sys.argv[1:]; res = v[v.index("--res") + 1] if "--res" in v else "2k"; p = [x for i, x in enumerate(v) if not x.startswith("--") and (i == 0 or v[i - 1] != "--res")]
    if p[:1] == ["search"] and len(p) > 1: search(" ".join(p[1:]).lower().split())
    elif p[:1] == ["get"] and len(p) == 3: get(p[1], p[2], "--loose" in v, res)
    else: sys.exit(__doc__)
