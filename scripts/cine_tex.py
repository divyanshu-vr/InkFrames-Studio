# FALLBACK: look on Poly Haven first (scripts/cine_fetch.py). Bakes the tileable PBR surfaces of the film engine (src/videos/cine/mat.ts) with numpy only: no downloads, no
# licences. Per surface: <name>_c.jpg colour (sRGB), <name>_n.jpg normal (OpenGL, +y up), <name>_m.jpg masks
# (R = ambient occlusion, G = roughness, B = height: puddles and dust read it).
# usage: ./.venv/Scripts/python.exe scripts/cine_tex.py [name ...] [--size 1024]     (default: every surface, 6 at a time)
import os, sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public", "cine", "tex")
N = int(sys.argv[sys.argv.index("--size") + 1]) if "--size" in sys.argv else 1024
Y, X = np.meshgrid((np.arange(N) + .5) / N, (np.arange(N) + .5) / N, indexing="ij")
G = lambda a, s: gaussian_filter(a, s * N / 1024, mode="wrap")
sm = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
mixc = lambda a, b, t: a * (1 - t[..., None]) + b * t[..., None]
rgb = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])


def spec(seed, beta=1.6, lo=1, hi=1e9, ax=1.0, ay=1.0):
    """periodic fractal noise, mean 0, std 1; ax / ay > 1 stretch it along y / x"""
    F = np.fft.rfft2(np.random.default_rng(seed).standard_normal((N, N)))
    r = np.hypot(np.fft.fftfreq(N)[:, None] * N * ay, np.fft.rfftfreq(N)[None] * N * ax)
    r[0, 0] = 1e9
    a = r ** -beta
    a[(r < lo) | (r > hi)] = 0
    y = np.fft.irfft2(F * a, s=(N, N))
    return (y - y.mean()) / (y.std() + 1e-9)


def cells(seed, m, warp=0.0, k=2, jit=.9, my=None):
    """periodic Worley cells: distances (in cell widths) to the k nearest points and the index of the nearest"""
    my = my or m
    r = np.random.default_rng(seed)
    g = np.stack(np.meshgrid(np.arange(m), np.arange(my)), -1).reshape(-1, 2)
    P = ((g + .5 + (r.random(g.shape) - .5) * jit) / [m, my]) % 1
    q = np.stack([X, Y], -1)
    if warp: q = q + warp / m * np.stack([spec(seed + 1, 1.5, 2), spec(seed + 2, 1.5, 2)], -1)
    d, i = cKDTree(P, boxsize=1).query((q % 1).reshape(-1, 2), k=k, workers=2)
    d, i = d.reshape(N, N, k) * m, i.reshape(N, N, k)
    off = (q - P[i[..., 0]] + .5) % 1 - .5
    return d, i[..., 0], off * m, r


def normal(h, s):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * s * N / 1024
    dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * s * N / 1024
    n = np.stack([-dx, dy, np.ones_like(h)], -1)
    return n / np.linalg.norm(n, axis=-1, keepdims=True)


def occl(h, k=1.0):
    return np.clip(1 - k * sum(np.clip(G(h, r) - h, 0, 1) * w for r, w in ((3, 1.0), (9, 1.1), (26, 1.0))), .12, 1)


def save(name, col, h, rough, s, ao_k=1.0):
    ao = occl(h, ao_k)
    for suf, a, q in (("c", col, 90), ("n", normal(h, s) * .5 + .5, 94), ("m", np.stack([ao, np.broadcast_to(rough, h.shape), (h - h.min()) / (np.ptp(h) + 1e-9)], -1), 90)):
        Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(os.path.join(OUT, f"{name}_{suf}.jpg"), quality=q, subsampling=0)
    return name


def stones(seed, sizes, cols, tilt=.5):
    """layers of broken stones, biggest first: (height, colour, 0..1 stone mask)"""
    H, C = np.full((N, N), -1.0), np.zeros((N, N, 3))
    for j, m in enumerate(sizes):
        d, i, off, r = cells(seed + 7 * j, m, .10)
        n = m * m
        rad = .46 + .22 * r.random(n); t = (r.random((n, 2)) - .5) * tilt; base = r.random(n) * .45 - .05 * j
        e = np.clip(1 - (d[..., 0] / rad[i]) ** 3.2, -1, 1)
        fac = np.abs(np.sin(np.arctan2(off[..., 1], off[..., 0]) * 2.5 + r.random(n)[i] * 6)) * .10 * d[..., 0]
        h = np.where(e > 0, base[i] + .55 * np.clip(e, 0, 1) ** .55 + (off * t[i]).sum(-1) - fac, -1)
        pal = np.array([rgb(c) for c in cols])[r.integers(0, len(cols), n)] * (.72 + .5 * r.random((n, 1)))
        up = h > H
        H = np.where(up, h, H); C[up] = pal[i][up]
    return H, C


def ballast():
    H, C = stones(3, (17, 23, 31, 44), ("#8b857c", "#77726c", "#9a9184", "#6b625a", "#84705c", "#a39c90"))
    H = np.maximum(H, -.15 + .05 * spec(5, 1.2, 8)); g = spec(9, .8, 40)
    col = C * (1 + .10 * g)[..., None]; dust = sm(-H + .10 * spec(11, 1.5, 3), -.25, .25)
    col = mixc(col, rgb("#5a4a3a") * (1 + .12 * g)[..., None], dust * .85)
    return save("ballast", col, H + .012 * g, .86 + .05 * g * .3, 9, 1.25)


def slab():
    """old stone paving, 2 m tile: 4 courses of long slabs, worn edges, stains"""
    rows, w = 4, 2
    ry = Y * rows; r = np.floor(ry).astype(int); xo = X * w + r * .5 + .13 * np.sin(r * 2.1); c = np.floor(xo).astype(int) % w
    idx = r * w + c; rg = np.random.default_rng(21); warp = .0042 * spec(22, 1.3, 6)
    ex = np.minimum(xo % 1, 1 - xo % 1) / w + warp * .6; ey = np.minimum(ry % 1, 1 - ry % 1) / rows + warp * .6
    e = np.minimum(ex, ey); joint = sm(e, .0015, .0085)
    tilt = (rg.random((rows * w, 2)) - .5) * .10
    f, m, g = spec(23, 1.25, 3), spec(24, .9, 30), spec(25, 2.0, 1, 9)
    d, _, _, _ = cells(26, 5, .9); crack = 1 - sm(d[..., 1] - d[..., 0] + .02 * f, .0, .035); crack *= sm(spec(27, 2, 1, 6), .5, 1.0)
    H = .55 * joint + (tilt[idx, 0] * (xo % 1 - .5) + tilt[idx, 1] * (ry % 1 - .5)) + .045 * f + .02 * m - .25 * crack
    tone = np.array([rgb(q) for q in ("#a5957f", "#988a78", "#b09f86", "#8c8173", "#9f8c74", "#a79a88", "#948270", "#ab9a80")])[idx]
    col = tone * (1 + .055 * f + .05 * m)[..., None]
    col = mixc(col, rgb("#5d5042"), sm(g + .4 * f, .3, 2.2) * .55); col = mixc(col, rgb("#3a3028"), (1 - joint) * .85 + crack * .6)
    return save("slab", col, H, .72 + .05 * f - .10 * sm(g, 0, 2) + .2 * (1 - joint), 7)


def bricks(seed, rows=12, cols=4):
    rg = np.random.default_rng(seed); w = .012 * spec(seed + 1, 1.2, 8)
    ry = Y * rows + w; r = np.floor(ry).astype(int) % rows; xo = X * cols + (r % 2) * .5 + w; c = np.floor(xo).astype(int) % cols
    e = np.minimum(np.minimum(xo % 1, 1 - xo % 1) * 3.0, np.minimum(ry % 1, 1 - ry % 1)); j = sm(e + .02 * spec(seed + 2, 1, 20), .05, .17)
    idx = r * cols + c; n = rows * cols
    pal = np.array([rgb(q) for q in ("#a4553a", "#93452f", "#b06645", "#874030", "#9c5a44", "#b8714c", "#7c3a2c")])[rg.integers(0, 7, n)] * (.82 + .3 * rg.random((n, 1)))
    f, m = spec(seed + 3, 1.2, 6), spec(seed + 4, .8, 50)
    H = j * (.6 + .15 * rg.random(n)[idx]) + .05 * f + .035 * m
    col = pal[idx] * (1 + .10 * f + .07 * m)[..., None]
    return H, mixc(rgb("#a89a86") * (1 + .10 * f + .1 * m)[..., None], col, j), j


def brick():
    H, c, j = bricks(31); g = spec(38, 1.9, 1, 12)
    c = mixc(c, rgb("#4a3a32"), sm(g, .4, 2.4) * .5); c = mixc(c, rgb("#d8cdbb"), sm(spec(39, 1.5, 2), 1.3, 2.4) * .35)
    return save("brick", c, H, .86 + .04 * (1 - j), 7)


def plaster():
    """lime plaster on brick, 3 m tile: patches have fallen and show the bricks"""
    Hb, cb, _ = bricks(31, 36, 12)
    f, m, g = spec(41, 1.5, 2), spec(42, .9, 40), spec(43, 2.1, 1, 7)
    d, _, _, _ = cells(44, 7, 1.3); cr = 1 - sm(d[..., 1] - d[..., 0], .0, .028); cr *= sm(spec(45, 1.9, 1, 8), -.1, .8)
    hole = sm(spec(46, 1.75, 2) + .12 * spec(47, .9, 24), 1.32, 1.42); lip = np.clip(G(hole, 5) - hole, 0, 1) * 2
    H = (1 - hole) * (.75 + .045 * f + .018 * m - .16 * cr) + hole * Hb * .45
    col = rgb("#d9c7a4") * (1 + .035 * f + .022 * m)[..., None]
    col = mixc(col, rgb("#b99a6e"), sm(g + .35 * f, -.2, 2.2) * .7); col = mixc(col, rgb("#7d6a52"), sm(spec(48, 1.8, 1, 30, ax=.5, ay=3.4), .8, 2.6) * .55)
    col = mixc(col, rgb("#5e4a38"), cr * .75); col = mixc(col, rgb("#f0e6cf"), lip * .7); col = mixc(col, cb * .92, hole)
    return save("plaster", col, H, .88 + .03 * f, 8, .9)


def wood():
    """weathered planks along v, 1.2 m tile, 6 planks"""
    n = 6; xo = X * n; c = np.floor(xo).astype(int) % n; rg = np.random.default_rng(51)
    e = np.minimum(xo % 1, 1 - xo % 1); j = sm(e + .015 * spec(52, 1.2, 4, ax=1, ay=8), .018, .055)
    warp = spec(53, 1.9, 1, 14); sh = rg.random(n)[c]
    ring = np.sin((xo % 1 - .5 + sh * 3) * 17 + warp * 1.9 + 4 * np.sin(2 * np.pi * (Y + sh)) * .35)
    gr, fi = spec(54, 1.0, 12, ax=.55, ay=16), spec(55, .7, 60, ax=.7, ay=22)
    ck = sm(spec(56, 1.3, 6, ax=.7, ay=14), 1.5, 2.3)
    H = .55 * j + .05 * ring * j + .055 * gr + .035 * fi - .30 * ck
    pal = np.array([rgb(q) for q in ("#8a6a4a", "#7b5c40", "#977450", "#6f5540", "#8f6d52", "#80654c")])[c]
    col = pal * (1 + .10 * ring + .09 * gr + .06 * fi)[..., None]
    col = mixc(col, rgb("#a79a88"), sm(spec(57, 1.8, 1, 10) + .4 * gr, .2, 2.2) * .5); col = mixc(col, rgb("#231a14"), np.clip((1 - j) * .95 + ck * .75, 0, 1))
    for q in range(n):
        for y0 in (.08, .58):
            r2 = np.hypot((X - (q + .5) / n + .5) % 1 - .5, (Y - y0 + .5) % 1 - .5) * 1.2
            col = mixc(col, rgb("#3a2c24"), sm(-r2, -.0075, -.005)); col = mixc(col, rgb("#4c2f1e"), sm(-r2, -.03, -.006) * .35)
    return save("wood", col, H, .70 + .06 * gr + .2 * (1 - j), 7)


def iron():
    """old painted iron, 1 m tile: grey paint (the material tints it), chips to rust; the paint mask is roughness"""
    f, m = spec(61, 1.35, 3), spec(62, .8, 40); chip = sm(spec(63, 1.35, 4) + .25 * m, 1.15, 1.32); lip = np.clip(G(chip, 3) - chip, 0, 1)
    rust = np.stack([rgb("#7a4328") * 1, ] * 1)[0] * (1 + .22 * f + .2 * m)[..., None]; rust = mixc(rust, rgb("#3b231a"), sm(spec(64, 1.1, 10), .2, 1.8) * .7)
    col = np.ones((N, N, 3)) * .78 * (1 + .03 * f + .02 * m)[..., None]; run = sm(G(np.roll(chip, 26, 0), 9) + .06 * spec(65, 1.4, 4, ax=.4, ay=2.4), .16, .6)
    col = mixc(col, rgb("#9a6a48"), run * .55); col = mixc(col, rust, chip); col = mixc(col, rgb("#5a3a2a"), lip * .8)
    return save("iron", col, (1 - chip) * .5 + .02 * f + .10 * m * chip, .42 + .06 * f + .42 * chip, 5, .8)


def earth():
    """packed earth, 3 m tile: stones trodden in, low lumps, damp patches (height drives the puddles)"""
    f, g, m = spec(71, 1.75, 1), spec(72, 1.15, 10), spec(73, .75, 60)
    P, C = stones(74, (34, 60), ("#8a7a66", "#75644f", "#9c8b74", "#665544"), .3); keep = sm(P + .35 * spec(79, 1.6, 2), .55, .7)
    H = .42 * f * .35 + .055 * g + .02 * m + keep * .16
    col = rgb("#7d6044") * (1 + .09 * f + .10 * g + .07 * m)[..., None]; col = mixc(col, rgb("#5b4431"), sm(-f, .2, 2.2) * .75)
    col = mixc(col, rgb("#a08058"), sm(f + .5 * g, .8, 2.6) * .5); col = mixc(col, C, keep * .85)
    return save("earth", col, H, .90 + .04 * g, 9, .9)


def cloth():
    """coarse woven cotton / canvas, 0.5 m tile, near white: the material tints it"""
    t = 96; a, b = np.sin(2 * np.pi * X * t), np.sin(2 * np.pi * Y * t); f = spec(81, 1.7, 1, 40); s1, s2 = spec(82, 1, 8, ax=.3, ay=12), spec(83, 1, 8, ax=12, ay=.3)
    over = np.sin(np.pi * (np.floor(X * t) + np.floor(Y * t)) + .5) > 0
    H = np.where(over, np.abs(a), np.abs(b)) * .25 + .05 * s1 + .05 * s2 + .10 * f
    col = np.ones((N, N, 3)) * (.86 + .05 * s1 * .5 + .05 * s2 * .5 + .035 * f)[..., None]
    return save("cloth", col, H, .93, 4, .7)


def puff():
    """smoke and dust billows for the lit sprites (fx.ts): RG normal, B thickness, A coverage; 2 x 2 atlas"""
    out = np.zeros((N, N, 4)); n = N // 2; y, x = np.mgrid[0:n, 0:n] / n * 2 - 1
    for q in range(4):
        rg = np.random.default_rng(90 + q); T = np.zeros((n, n))
        for _ in range(34):
            a, d, rr = rg.random() * 6.283, rg.random() ** .6 * .52, .16 + .22 * rg.random()
            q2 = (x - np.cos(a) * d) ** 2 + (y - np.sin(a) * d) ** 2
            T = np.maximum(T, np.sqrt(np.clip(rr ** 2 - q2, 0, None)) + .25 * rg.random() * (q2 < rr ** 2))
        w = sum(k * (lambda f: f / f.std())(gaussian_filter(np.random.default_rng(95 + q * 3 + j).standard_normal((n, n)), n / fr)) for j, (fr, k) in enumerate(((9, .5), (24, .3), (60, .2))))
        T = gaussian_filter(T, n / 90) * (1 + .22 * w); T = gaussian_filter(T, n / 200); r = np.hypot(x, y)
        cov = sm(T, .02, .34) * (1 - sm(r + .10 * w, .62, .97)); nn = normal(gaussian_filter(T, n / 160), 46)
        i, j = divmod(q, 2)
        out[i * n:(i + 1) * n, j * n:(j + 1) * n] = np.stack([nn[..., 0] * .5 + .5, nn[..., 1] * .5 + .5, T / T.max(), cov], -1)
    Image.fromarray((np.clip(out, 0, 1) * 255 + .5).astype(np.uint8)).save(os.path.join(OUT, "puff.png"))
    return "puff"


ALL = dict(puff=puff, ballast=ballast, slab=slab, brick=brick, plaster=plaster, wood=wood, iron=iron, earth=earth, cloth=cloth)


def run(n): return ALL[n]()


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    want = [a for a in sys.argv[1:] if a in ALL] or list(ALL)
    with ProcessPoolExecutor(min(6, len(want))) as ex:
        for n in ex.map(run, want): print("baked", n, flush=True)
