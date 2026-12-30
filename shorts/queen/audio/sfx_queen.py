# Sound effects that only "The Queen Had a Moustache" needs (the bioscope short, Bombay 1912): the camera crank, the
# razor's shing, the moustache pop, shutter claps, a door, the iris whup, steam, the 1912 street, the projector, a phone
# beep. Everything else comes from sfx_gen.py. Numpy only. Every generator returns mono or stereo float arrays.
import numpy as np
from dsp import SR, ns, tt, lp, hp, bp, fades, pan, modal, impulse_train, widen, colored
import sfx_gen as G


def _noise(r, dur):
    return r.standard_normal(ns(dur))


def crank(dur, r, rate=7.5):
    """hand-cranked film camera: a ratchet tick every 1/rate s over a low wooden whirr"""
    n = ns(dur)
    t = np.arange(n) / SR
    ticks = np.zeros(n)
    k = 0.0
    while k < dur - 0.02:
        i = ns(k)
        c = _noise(r, 0.012) * np.exp(-np.arange(ns(0.012)) / SR / 0.0025)
        c = bp(c, 1200, 4200, 2) * (1.0 if int(k * rate) % 2 else 0.7)
        ticks[i:i + len(c)] += c[: n - i]
        k += (1.0 / rate) * (1 + 0.04 * (r.random() - 0.5))
    whirr = lp(_noise(r, dur), 260, 2) * (0.5 + 0.5 * np.sin(2 * np.pi * rate * t) ** 2) * 0.5
    x = ticks * 2.5 + whirr * 3.0
    return fades(widen(x, r, 10, 0.7) if False else x, 0.03, 0.08)


def razor_shing(r):
    """a barber's razor drawn from the strop: a bright metallic ring over a short slide"""
    ring = modal(0.9, [(4300, 1.0, 0.22), (6420, 0.7, 0.16), (9100, 0.45, 0.1), (2900, 0.3, 0.3)], r)
    sl = hp(_noise(r, 0.18), 3500, 2) * np.exp(-tt(0.18) / 0.05)
    x = np.zeros(ns(0.9))
    x += ring * 0.6
    x[: len(sl)] += sl * 0.9
    return fades(x, 0.001, 0.05)


def mous_pop(r):
    """the moustache comes off: a soft cork 'pup' then a rising airy float"""
    pop = modal(0.2, [(420, 1.0, 0.04), (780, 0.4, 0.03)], r, glide=0.3, glide_tau=0.03)
    t = tt(1.1)
    f = 500 + 500 * (t / 1.1) ** 0.8
    ph = 2 * np.pi * np.cumsum(f) / SR
    fl = np.sin(ph) * np.sin(np.pi * np.clip(t / 1.1, 0, 1)) ** 2 * 0.16
    fl += lp(_noise(r, 1.1), 3000, 2) * np.sin(np.pi * np.clip(t / 1.1, 0, 1)) ** 2 * 0.04
    out = np.zeros(ns(1.1))
    out[: len(pop)] += pop * 1.2
    out += fl
    return fades(out, 0.001, 0.2)


def clapper(r, vel=1.0):
    """a clapperboard's clack: two wood slats"""
    n = ns(0.25)
    c = bp(_noise(r, 0.25), 1400, 4500, 2) * np.exp(-tt(0.25) / 0.012)
    m = modal(0.25, [(860, 1.0, 0.03), (1730, 0.5, 0.02), (2650, 0.3, 0.015)], r)
    return fades((c * 1.2 + m * 0.8) * vel, 0.0005, 0.03)


def door_shut(r):
    """a wooden door pushed shut: a low thud, a latch click"""
    thud = modal(0.5, [(95, 1.0, 0.09), (160, 0.5, 0.06), (290, 0.25, 0.04)], r)
    th = lp(_noise(r, 0.5), 600, 2) * np.exp(-tt(0.5) / 0.04)
    x = thud + th * 0.8
    cl = bp(_noise(r, 0.05), 2000, 5000, 2) * np.exp(-tt(0.05) / 0.006) * 0.5
    i = ns(0.09)
    x[i:i + len(cl)] += cl
    return fades(x, 0.001, 0.1)


def iris_whup(r):
    """the iris closes or opens: a quick low-to-high swoop, soft"""
    d = 0.32
    t = tt(d)
    f = 110 * (3.2 ** (t / d))
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) ** 1.5
    a = lp(_noise(r, d), 1800, 2) * np.sin(np.pi * t / d) ** 2 * 0.25
    return fades(s * 0.8 + a, 0.01, 0.06)


def steam(dur, r, level=1.0):
    """a kettle's steady hiss with a low bubbling underneath"""
    x = bp(_noise(r, dur), 2500, 9000, 2)
    t = tt(dur)
    x *= 0.8 + 0.2 * np.sin(2 * np.pi * 0.7 * t + 1.1)
    bub = lp(colored(_noise(r, dur), r, -1.0) if False else _noise(r, dur), 220, 2) * (0.5 + 0.5 * np.sin(2 * np.pi * 3.1 * t)) ** 3
    return x * 0.5 * level + bub * 0.6


def _tone_bell(r, f, d=1.5):
    return modal(d, [(f, 1.0, 0.5), (f * 2.4, 0.5, 0.25), (f * 3.9, 0.25, 0.12)], r)


def vendor_call(r, dur=1.6):
    """a wordless street vendor's call: a falling, wobbling vowel"""
    t = tt(dur)
    f = 330 * (1 - 0.25 * (t / dur) ** 1.4) * (1 + 0.012 * np.sin(2 * np.pi * 5.5 * t))
    ph = 2 * np.pi * np.cumsum(f) / SR
    src = sum(np.sin(ph * k) / k for k in range(1, 14))
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.8
    from dsp import reson
    y = reson(src, 700, 6) + 0.7 * reson(src, 1100, 8) + 0.2 * reson(src, 2600, 10)
    y = y / (np.max(np.abs(y)) + 1e-9)
    return y * env * 0.5


def street(dur, r, vendor_at=(3.2,)):
    """Bombay 1912: crowd murmur, crows, a far tram bell, bullock-cart bells, one vendor, a faint sea"""
    out = np.zeros((2, ns(dur)))
    out += G.murmur(dur, r, 7, 0.05, 1300, 0.9) * 0.6 if np.ndim(G.murmur(0.2, r, 2, 0.0, 900, 1.0)) == 2 else 0
    sea = G.sea_air(dur, r)
    sea = sea if np.ndim(sea) == 2 else pan(sea, 0.0)
    out += sea[:, : out.shape[1]] * 0.3
    for k in range(max(1, int(dur / 4.0))):
        G._put(out, G.crow_caw(r, 1) * 0.5, 0.8 + k * 4.0 + r.random() * 1.5, -0.3 + 0.6 * r.random())
    for k in range(max(1, int(dur / 6.5))):
        tb = 1.2 + k * 6.5 + r.random()
        for j in range(2):
            G._put(out, _tone_bell(r, 980, 1.6) * 0.18, tb + j * 0.34, 0.5)
    for k in range(max(1, int(dur / 5.0))):
        tb = 0.4 + k * 5.0
        for j in range(5):
            G._put(out, _tone_bell(r, 1750 + 70 * (j % 2), 0.5) * 0.06, tb + j * 0.26 + 0.02 * r.random(), -0.5)
    for tv in vendor_at:
        if tv < dur - 1.7:
            G._put(out, vendor_call(r, 1.6) * 0.5, tv, 0.35)
    return out


def projector(dur, r):
    """a cinema projector: a soft 24 Hz flutter whirr and faint sprocket ticks"""
    t = tt(dur)
    w = lp(_noise(r, dur), 420, 2) * (0.6 + 0.4 * np.sin(2 * np.pi * 24 * t) ** 2)
    ticks = np.zeros(ns(dur))
    k = 0.0
    while k < dur - 0.02:
        i = ns(k)
        c = bp(_noise(r, 0.008), 900, 3200, 2) * np.exp(-np.arange(ns(0.008)) / SR / 0.002)
        ticks[i:i + len(c)] += c[: len(ticks) - i] * 0.5
        k += 1 / 24.0
    return fades(w * 0.9 + ticks * 0.4, 0.1, 0.2)


def beep(r):
    """a phone camera's two-note beep"""
    x = np.zeros(ns(0.4))
    for k, f in enumerate((1568, 2093)):
        i = ns(0.0 + k * 0.1)
        t = tt(0.08)
        x[i:i + len(t)] += np.sin(2 * np.pi * f * t) * np.sin(np.pi * t / 0.08) ** 0.5 * 0.5
    return x


def filmstrip_ticks(r, rel):
    """a film strip running past: tiny paper ticks"""
    out = np.zeros(ns(max(rel) + 0.1))
    for tm in rel:
        c = bp(_noise(r, 0.01), 2500, 7000, 2) * np.exp(-tt(0.01) / 0.002)
        i = ns(tm)
        out[i:i + len(c)] += c
    return out


def gasp(r):
    return G.breath_in(r, 0.35)


def splutter(r):
    """a cinema hall's small splutters after the cough: a few stifled laughs"""
    out = np.zeros((2, ns(1.4)))
    for k, tm in enumerate((0.0, 0.25, 0.55, 0.9)):
        n_ = 0.08 + 0.05 * r.random()
        x = bp(_noise(r, n_), 400, 1800, 2) * np.sin(np.pi * tt(n_) / n_) ** 1.5 * (0.5 + 0.5 * r.random())
        G._put(out, x, tm, -0.5 + 0.5 * k / 1.5)
    return out


def school_clap(r, n=7, dur=1.4):
    out = np.zeros((2, ns(dur)))
    for k in range(n):
        c = bp(_noise(r, 0.03), 900, 4500, 2) * np.exp(-tt(0.03) / 0.007)
        G._put(out, c * (0.6 + 0.4 * r.random()), 0.05 * k + 0.2 * (k // 3) + r.random() * 0.03, r.uniform(-0.6, 0.6))
    return out
