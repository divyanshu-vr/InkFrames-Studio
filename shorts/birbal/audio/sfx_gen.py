# Procedural sound effects of "Birbal's Khichdi" (own numpy synthesis, no samples), forked from the Mysore rockets
# engine (itself forked from the Tughlaq / Diwali / bridge kits): the generic engines (stick-slip creaks, clinks and
# rattles, whooshes, bubbles, formant voices (vox, babble, oof, laughs), birds, crickets, breeze, footsteps, bell grains,
# crackle pops, slide whistle, the coin engine, murmur, sizzle, the pressure-cooker whistle) are kept as they were.
# NEW for Birbal (bottom of the file, "BIRBAL"): the twig fire and the bonfire, the rope sling, the casket (thud, lid
# creak, the gold shimmer, THE LID'S CLACK), the cold finger (plip + yelp), the plume's spring, breath, the wade, THE
# CHATTERING TEETH (a tuned wood-block rhythm), drips, the court (hall air, murmur, the messenger's run, pant, skid,
# knee), finger drums, the faint, giggles, the eye twitch, the march, the palm-leaf fan, the cat's 'mrrp', the spark
# (crackle, trail, 'tss'), the moon's shimmer, the warm lean, 'phew', the content sigh, the belly laugh, today's city,
# the chai stove, the slurp, the tapping foot, and the soft air on the cuts and matches.
import numpy as np
from scipy import signal
from dsp import (SR, TAU, ns, tt, rng, lp, hp, bp, reson, resbank, peq, colored, smooth_noise, ramp, fades, shape,
                 phase, modal, impulse_train, pan, st, widen, res_mode, env_ar)
import instruments as I


# ================================================================ generic engines (bridge / Diwali templates)
def _place_mono(buf, x, t):
    i = ns(t)
    a, b = max(0, i), min(len(buf), i + len(x))
    if b > a:
        buf[a:b] += x[a - i: b - i]


def stick_slip(dur, rate, r, jitter=0.12, amp=None, accel_noise=0.0):
    """impulse train whose instantaneous rate follows `rate` (array or float, Hz); returns (impulses, times)"""
    n = ns(dur)
    rt = np.full(n, rate, float) if np.isscalar(rate) else np.interp(np.arange(n), np.linspace(0, n - 1, len(rate)), rate)
    x = np.zeros(n)
    t = r.uniform(0, 1.0 / max(rt[0], 1))
    while t < dur:
        k = ns(t)
        if k >= n:
            break
        a = 1.0 if amp is None else amp[min(k, len(amp) - 1)]
        x[k] += a * r.uniform(0.55, 1.0)
        t += (1.0 / max(rt[k], 1.0)) * (1 + r.normal(0, jitter))
    return x


WOOD = [(230, 9, 1.0), (520, 12, 0.8), (940, 14, 0.55), (1650, 16, 0.35), (2800, 18, 0.18)]


TIMBER = [(95, 7, 1.0), (180, 9, 0.9), (330, 11, 0.7), (560, 12, 0.5), (930, 14, 0.3), (1500, 15, 0.15)]


CHAIN = [(190, 28, 0.9), (430, 34, 1.0), (760, 38, 0.8), (1180, 42, 0.6), (1720, 45, 0.45), (2500, 50, 0.3), (3400, 55, 0.18)]


SMALLMETAL = [(1850, 40, 1.0), (3100, 45, 0.8), (4600, 50, 0.6), (6900, 55, 0.35)]


def creak(dur, r, rate0=110, rate1=180, modes=WOOD, shape_pts=None, rough=0.12, noise=0.05, scale=1.0):
    """wooden/metal creak: friction impulses exciting a resonator bank; rate glides rate0 -> rate1 (with a bend)"""
    n = ns(dur)
    u = np.linspace(0, 1, 64)
    rate = rate0 + (rate1 - rate0) * u + 0.15 * (rate0 + rate1) / 2 * np.sin(np.pi * u) * r.uniform(-1, 1)
    env_pts = shape_pts or [(0, 0), (0.15, 1), (0.7, 0.85), (1.0, 0)]
    env = np.interp(np.linspace(0, 1, n), [p[0] for p in env_pts], [p[1] for p in env_pts])
    x = stick_slip(dur, rate, r, rough, env)
    md = [(f * scale * r.uniform(0.94, 1.06), q, g) for f, q, g in modes]
    y = resbank(x, md)
    y += noise * bp(r.standard_normal(n), 400, 4000, 1) * env
    return fades(y, 0.004, 0.03)


def clink(r, f0=None, dur=0.12, bright=1.0):
    """one small metal-on-metal clink (chain link, buckle, canteen)"""
    f0 = f0 or np.exp(r.uniform(np.log(1800), np.log(5200)))
    modes = [(f0, 1.0, r.uniform(0.012, 0.03)), (f0 * r.uniform(2.3, 2.9), 0.5 * bright, 0.01), (f0 * r.uniform(3.9, 5.1), 0.25 * bright, 0.006)]
    y = modal(dur, modes, r)
    t = tt(dur)
    y += hp(r.standard_normal(len(t)), 3000) * np.exp(-t / 0.0008) * 0.4
    return y


def rattle(dur, r, density=30.0, env=None, heavy=False):
    """chain / kit rattle: a cloud of clinks"""
    n = ns(dur)
    y = np.zeros(n)
    cnt = int(density * dur) + 1
    times = np.sort(r.uniform(0, dur, cnt))
    for tm in times:
        k = ns(tm)
        a = 1.0 if env is None else env[min(k, n - 1)]
        if a < 0.02:
            continue
        c = clink(r, np.exp(r.uniform(np.log(700 if heavy else 1600), np.log(2600 if heavy else 5500))), 0.1)
        _place_mono(y, c * a * r.uniform(0.4, 1.0), tm)
    return y


def whoosh(dur, r, peak=0.3, f_lo=350, f_hi=2200, width=0.8, tail=0.25, air=0.15):
    """noise whoosh: band centre and level rise to `peak` then fall (ease-out burst when peak is early)"""
    n = ns(dur)
    nz = colored(n, r, 0.6)
    t = np.arange(n) / SR
    env = np.where(t < peak, (t / peak) ** 2.2, np.exp(-(t - peak) / tail))
    fc = lambda T: f_lo + (f_hi - f_lo) * np.interp(T, t, np.where(t < peak, t / peak, np.exp(-(t - peak) / (tail * 1.3))))
    y = shape(nz, lambda T, F: np.exp(-0.5 * (np.log2(np.maximum(F[:, None], 20) / fc(T)[None, :]) / width) ** 2), 1024, 256)
    y = y * env + air * hp(nz, 4000) * env ** 2
    return fades(y, 0.005, 0.04)


def bubbles(dur, r, rate, f_lo=300, f_hi=2500, tau=(0.008, 0.035), env=None, rise=(4, 12)):
    """Minnaert-style bubble 'plinks': damped sines gliding up"""
    n = ns(dur)
    y = np.zeros(n)
    tm = 0.0
    while tm < dur:
        k = ns(tm)
        a = 1.0 if env is None else env[min(k, n - 1)]
        rr = rate if np.isscalar(rate) else rate[min(k, n - 1)]
        if a > 0.01:
            f0 = np.exp(r.uniform(np.log(f_lo), np.log(f_hi)))
            ta = r.uniform(*tau)
            L = min(int(ta * 6 * SR), n - k)
            if L > 8:
                tl = np.arange(L) / SR
                b = np.exp(-tl / ta) * np.sin(phase(f0 * (1 + r.uniform(*rise) * tl)))
                y[k:k + L] += b * a * r.uniform(0.2, 1.0) * (600 / f0) ** 0.3
        tm += r.exponential(1.0 / max(rr, 0.1))
    return y


VOW = {"a": (730, 1090, 2440, 3400), "o": (570, 840, 2410, 3400), "u": (300, 870, 2240, 3300), "U": (440, 1020, 2240, 3300),
       "A": (640, 1190, 2390, 3400), "e": (530, 1840, 2480, 3500), "i": (270, 2290, 3010, 3600), "ae": (660, 1720, 2410, 3400),
       "er": (490, 1350, 1690, 3300), "E": (580, 1700, 2500, 3500), "ei": (400, 2000, 2550, 3500)}


BWS = np.array([85.0, 110.0, 160.0, 220.0])


def vox(f0, forms, amp, r, scale=1.0, tilt=1.15, breath=0.12, fmax=5500.0, jitter=0.012):
    """additive source-filter voice: f0 (n,), forms (n, 4) formant tracks, amp (n,) -> mono"""
    n = len(f0)
    jit = 1 + jitter * smooth_noise(n, r, 18.0)
    ph = phase(f0 * jit)
    y = np.zeros(n)
    K = int(fmax / max(f0.min(), 60))
    Fm = forms * scale
    for k in range(1, K + 1):
        fk = k * f0
        H = np.ones(n)
        for i in range(4):
            Fi = Fm[:, i]
            H *= Fi ** 2 / np.sqrt((Fi ** 2 - fk ** 2) ** 2 + (fk * BWS[i] * (1 + 0.3 * (scale - 1))) ** 2)
        y += H * k ** (-tilt) * np.sin(k * ph + r.uniform(0, TAU)) * (fk < fmax)
    asp = peq(bp(r.standard_normal(n), 500, 5000, 1), float(np.mean(Fm[:, 1])), 8, 1.5)
    y = y / (np.std(y) + 1e-9) + breath * asp / (np.std(asp) + 1e-9)
    return y * amp


def _track(n, pts, t_rel):
    """pts = [(time_s, value)] -> per-sample curve"""
    return np.interp(t_rel, [p[0] for p in pts], [p[1] for p in pts])


def vowel_track(n, segs):
    """segs = [(time_s, vowel)] -> (n, 4) formant tracks with smooth transitions"""
    t = np.arange(n) / SR
    out = np.zeros((n, 4))
    for i in range(4):
        out[:, i] = np.interp(t, [s[0] for s in segs], [VOW[s[1]][i] for s in segs])
    return out


def oof(r, kind="oof", base=None, scale=None):
    """one man's impact grunt: 'oof', 'ugh', 'oh', 'ow' (falling pitch, pushed air, fricative / glottal end)"""
    base = base or r.uniform(95, 150)
    scale = scale or r.uniform(0.95, 1.1)
    if kind == "oof":
        d = r.uniform(0.2, 0.26)
        segs, fpts = [(0, "U"), (d, "u")], [(0, 1.3), (0.05, 1.2), (d, 0.82)]
    elif kind == "ugh":
        d = r.uniform(0.18, 0.24)
        segs, fpts = [(0, "A"), (d, "er")], [(0, 1.25), (d * 0.6, 1.05), (d, 0.7)]
    elif kind == "oh":
        d = r.uniform(0.22, 0.3)
        segs, fpts = [(0, "o"), (d, "U")], [(0, 1.4), (0.06, 1.45), (d, 0.9)]
    else:  # ow
        d = r.uniform(0.28, 0.36)
        segs, fpts = [(0, "a"), (d * 0.45, "a"), (d, "u")], [(0, 1.2), (d * 0.3, 1.5), (d, 0.85)]
    tail = 0.12 if kind == "oof" else 0.04
    n = ns(d + tail)
    t = np.arange(n) / SR
    f0 = base * _track(n, fpts, t)
    forms = vowel_track(n, segs)
    amp = np.clip(t / 0.012, 0, 1) * np.where(t < d, 1 - 0.35 * t / d, np.clip(1 - (t - d) / 0.025, 0, 1) * 0.65)
    y = vox(f0, forms, amp, r, scale, tilt=1.05, breath=0.35)
    push = bp(r.standard_normal(n), 300, 3000, 1) * np.exp(-t / 0.03) * 0.5
    y += push
    if kind == "oof":
        fr = hp(r.standard_normal(n), 1300) * np.clip((t - d + 0.03) / 0.03, 0, 1) * np.exp(-np.maximum(t - d, 0) / 0.05) * 0.35
        y += peq(fr, 4000, 6, 1.0)
    return fades(y, 0.002, 0.02)


def babble(dur, r, base, scale, rate=4.2, active=0.75, fmax=3600):
    """one person talking far away: random syllables, consonant puffs, pauses"""
    n = ns(dur)
    t = np.arange(n) / SR
    segs, fp, ap = [], [], []
    tm = r.uniform(0, 0.4)
    vs = list(VOW)
    while tm < dur:
        if r.uniform() > active:
            tm += r.uniform(0.25, 0.8)
            ap += [(tm - 0.01, 0.0)]
            continue
        L = r.uniform(0.6, 1.4) / rate
        v = vs[r.integers(len(vs))]
        segs.append((tm + L * 0.5, v))
        fp += [(tm, r.uniform(0.9, 1.2)), (tm + L, r.uniform(0.8, 1.1))]
        ap += [(tm, 0.05), (tm + L * 0.25, r.uniform(0.6, 1.0)), (tm + L * 0.8, r.uniform(0.4, 0.8)), (tm + L, 0.05)]
        tm += L
    if len(segs) < 2:
        return np.zeros(n)
    forms = vowel_track(n, [(0, segs[0][1])] + segs)
    f0 = base * _track(n, [(0, 1.0)] + sorted(fp), t) * (1 - 0.08 * t / dur)
    amp = _track(n, [(0, 0.0)] + sorted(ap) + [(dur, 0.0)], t)
    y = vox(f0, forms, amp, r, scale, tilt=1.25, breath=0.2, fmax=fmax)
    cons = hp(r.standard_normal(n), 2500) * np.clip(np.abs(np.gradient(amp)) * SR * 0.02, 0, 1) * 0.3
    return y + cons


def hurrah(r, base, scale, kid=False):
    """one 'hurrah!' / 'hooray!' / 'hey!'"""
    kind = r.integers(3)
    if kind == 0:   # hur-RAH
        d = r.uniform(0.6, 0.85)
        segs = [(0, "er"), (0.08, "er"), (0.16, "a"), (d, "A")]
        fpts = [(0, 1.15), (0.12, 1.2), (0.2, 1.6), (d * 0.7, 1.5), (d, 1.15)]
    elif kind == 1:  # hoo-RAY
        d = r.uniform(0.55, 0.8)
        segs = [(0, "u"), (0.1, "U"), (0.2, "e"), (d * 0.6, "ei"), (d, "i")]
        fpts = [(0, 1.2), (0.15, 1.25), (0.25, 1.65), (d, 1.3)]
    else:           # HEY!
        d = r.uniform(0.3, 0.45)
        segs = [(0, "E"), (d * 0.7, "ei"), (d, "i")]
        fpts = [(0, 1.5), (0.08, 1.7), (d, 1.35)]
    n = ns(d)
    t = np.arange(n) / SR
    f0 = base * _track(n, fpts, t)
    forms = vowel_track(n, segs)
    amp = np.clip(t / 0.04, 0, 1) * np.clip((d - t) / 0.1, 0, 1) * (0.7 + 0.3 * np.clip((t - 0.15) / 0.1, 0, 1))
    h = hp(r.standard_normal(n), 800) * np.clip(1 - t / 0.06, 0, 1) * 0.4
    return vox(f0, forms, amp, r, scale, tilt=0.9 if not kid else 0.95, breath=0.3) + h


def applause(dur, r, people=36, env=None):
    n = ns(dur)
    out = np.zeros((2, n))
    for p in range(people):
        rate = r.uniform(3.6, 5.6)
        fc = r.uniform(900, 2600)
        cup = r.uniform(0.0, 0.6)
        tm = r.uniform(0, 1 / rate)
        y = np.zeros(n)
        while tm < dur:
            k = ns(tm)
            L = ns(0.05)
            if k + L >= n:
                break
            tl = np.arange(L) / SR
            c = reson(r.standard_normal(L), fc * r.uniform(0.9, 1.1), 1.4) * np.exp(-tl / r.uniform(0.005, 0.009))
            c += cup * reson(r.standard_normal(L), r.uniform(400, 700), 4) * np.exp(-tl / 0.012)
            y[k:k + L] += c * r.uniform(0.6, 1.0)
            tm += (1 / rate) * r.uniform(0.9, 1.1)
        out += pan(y, r.uniform(-0.9, 0.9))
    if env is not None:
        out *= env[None, :]
    return out


def bird_chirps(dur, r, density=0.5, kind="sparrow"):
    """sparse distant birds: sparrow chips or a blackbird-like fluting phrase"""
    n = ns(dur)
    y = np.zeros(n)
    tm = r.uniform(0.2, 1.5)
    while tm < dur - 1.0:
        if kind == "sparrow":
            for j in range(r.integers(2, 6)):
                L = r.uniform(0.04, 0.08)
                tl = tt(L)
                f = r.uniform(3800, 5600) * (1 - 0.35 * tl / L) if r.uniform() < 0.6 else r.uniform(3000, 4200) * (1 + 0.4 * tl / L)
                c = np.sin(phase(f)) * np.sin(np.pi * tl / L) ** 2
                _place_mono(y, c * r.uniform(0.5, 1.0), tm + j * r.uniform(0.09, 0.16))
            tm += r.exponential(1 / density) + 0.6
        else:
            for j in range(r.integers(3, 7)):
                L = r.uniform(0.09, 0.22)
                tl = tt(L)
                f0 = r.uniform(1500, 2900)
                f = f0 * (1 + r.uniform(-0.25, 0.3) * np.sin(np.pi * tl / L * r.uniform(0.5, 1.5)))
                c = (np.sin(phase(f)) + 0.15 * np.sin(2 * phase(f))) * np.sin(np.pi * tl / L) ** 1.5
                _place_mono(y, c * r.uniform(0.4, 1.0), tm)
                tm += L + r.uniform(0.03, 0.12)
            tm += r.exponential(1 / density) + 1.0
    return y


def crickets(dur, r, voices=3):
    n = ns(dur)
    y = np.zeros(n)
    t = np.arange(n) / SR
    for v in range(voices):
        f = r.uniform(4200, 4900)
        pulse = (np.sin(TAU * r.uniform(28, 34) * t) > 0.2).astype(float)
        chirp = (np.sin(TAU * r.uniform(1.6, 2.4) * t + r.uniform(0, TAU)) > 0.55).astype(float)
        e = lp(pulse * chirp, 200, 1)
        y += np.sin(TAU * f * t) * e * r.uniform(0.4, 1.0)
    return y


def breeze(dur, r, level=1.0, gust=0.18, bright=900):
    n = ns(dur)
    out = np.zeros((2, n))
    g = 0.6 + 0.4 * smooth_noise(n, r, gust)
    for ch in range(2):
        w = lp(colored(n, r, 1.0), bright, 2) * g
        w += 0.25 * bp(colored(n, r, 0.5), 1200, 4000, 1) * g ** 2
        out[ch] = w * level
    return out


def hammer_hit(r, big=1.0):
    """officer's hammer: steel on nail head ('tink') + wooden sign 'thock' + post thump"""
    d = 0.9
    t = tt(d)
    tink = modal(d, [(3150, 0.6, 0.05), (5070, 0.45, 0.03), (7900, 0.25, 0.015)], r)
    sign = modal(d, [(165, 1.0, 0.09), (345, 0.8, 0.07), (610, 0.55, 0.05), (990, 0.35, 0.03), (1520, 0.2, 0.02)], r, glide=0.03)
    nz = r.standard_normal(len(t))
    hit = bp(nz, 400, 6000, 1) * np.exp(-t / 0.004) * 1.2
    post = np.exp(-t / 0.08) * np.sin(phase(82 * (1 + 0.3 * np.exp(-t / 0.01)))) * 1.3
    return fades((tink * 0.8 + sign * 1.2 + hit + post) * big, 0.0, 0.1)


def _sum(*xs):
    """add mono arrays of different lengths (zero-padded to the longest)"""
    n = max(len(x) for x in xs)
    y = np.zeros(n)
    for x in xs:
        y[:len(x)] += x
    return y


def _lin_env(n, pts):
    t = np.arange(n) / SR
    return np.interp(t, [p[0] for p in pts], [p[1] for p in pts])


def _put(buf, x, t, p=None):
    """add mono (panned if p given) or stereo x into stereo buf at time t"""
    if np.ndim(x) == 1:
        x = pan(x, 0.0 if p is None else p)
    i = ns(t)
    a, b = max(0, i), min(buf.shape[1], i + x.shape[1])
    if b > a:
        buf[:, a:b] += x[:, a - i: b - i]


def grains(dur, r, rate, band, env=None, tau=(0.08, 0.35), width=0.9, soft=1.0):
    """granular bell shimmer: tiny two-partial 'tings'. rate: grains/s (scalar or per-sample), band(t) -> (lo, hi) Hz"""
    n = ns(dur)
    out = np.zeros((2, n))
    tm = r.uniform(0, 0.01)
    while tm < dur:
        k = ns(tm)
        a = 1.0 if env is None else env[min(k, n - 1)]
        rr_ = rate if np.isscalar(rate) else rate[min(k, n - 1)]
        if a > 0.01:
            lo, hi = band(tm)
            f0 = np.exp(r.uniform(np.log(lo), np.log(hi)))
            ta = r.uniform(*tau)
            L = min(int(ta * 5 * SR), n - k)
            if L > 32:
                g = modal(L / SR, [(f0, 1.0, ta), (f0 * 2.76, 0.22 * soft, ta * 0.35)], r, att=0.002)
                out[:, k:k + L] += pan(g * a * r.uniform(0.3, 1.0), r.uniform(-width, width))
        tm += r.exponential(1.0 / max(rr_, 0.5))
    return out


def pops(dur, r, rate, env=None, f=(1200, 5200), decay=0.0025):
    """crackle: random clicks (resonant noise blips), rate pops/s (scalar or per-sample), stereo"""
    n = ns(dur)
    out = np.zeros((2, n))
    for ch in range(2):
        imp = np.zeros(n)
        tm = r.exponential(1.0 / max(rate if np.isscalar(rate) else rate[0], 0.5))
        while tm < dur:
            k = min(ns(tm), n - 1)
            a = 1.0 if env is None else env[min(k, n - 1)]
            imp[k] += a * r.uniform(0.2, 1.0) * (1 if r.uniform() < 0.5 else -1)
            rr_ = rate if np.isscalar(rate) else rate[min(k, n - 1)]
            tm += r.exponential(1.0 / max(rr_, 0.5))
        y = np.zeros(n)
        for fc in (f[0], np.sqrt(f[0] * f[1]), f[1]):
            y += reson(imp, fc * r.uniform(0.9, 1.1), 2.5)
        y += lp(hp(imp, 2500), 7000, 1) * 0.35
        out[ch] = y
    return out


def pullback(dur, r):
    y = whoosh(dur, r, dur * 0.55, 220, 1300, 1.1, dur * 0.35, 0.08)
    return widen(lp(y, 6000, 2), r, 12, 0.9)


def cloth_swish(r):
    y = whoosh(0.5, r, 0.12, 900, 3600, 0.8, 0.12, 0.08)
    t = tt(0.5)
    y *= 1 + 0.35 * np.sin(TAU * 32 * t) * np.exp(-t / 0.15)
    return widen(lp(y, 8000, 2), r, 7, 0.7), 0.12


def fwip(r, bright=1.0, body=1.0):
    """a diya catching flame: quick rising 'ffw-ip' (three staggered noise bands) + soft flame 'whoof' + glow ting"""
    d = 0.45
    t = tt(d)
    n = len(t)
    nz = r.standard_normal(n)
    y = np.zeros(n)
    for k, (fc, dl) in enumerate([(650, 0.0), (1350, 0.012), (2700, 0.024)]):
        e = np.where(t > dl, ((t - dl) / 0.012) ** 2 * np.exp(-(t - dl) / 0.025), 0)
        e = np.minimum(e, 2.0)
        y += reson(nz, fc * r.uniform(0.9, 1.1), 1.4) * e * (0.6 + 0.25 * k) * bright
    whoof = lp(nz, 900, 2) * np.clip(t / 0.03, 0, 1) ** 2 * np.exp(-t / 0.09) * 1.4 * body
    tg = res_mode(n, r.uniform(2400, 3600), 0.06, 0.1, r.uniform(0, TAU)) * (1 - np.exp(-t / 0.004))
    return fades(lp(y * 0.5 + whoof + tg, 7500, 2), 0.0008, 0.06)


def crackle(dur, r, level=1.0):
    n = ns(dur)
    env = _lin_env(n, [(0, 1.0), (dur * 0.6, 0.6), (dur, 0.0)])
    return lp(pops(dur, r, 120 * env + 2, env, (900, 3800)), 7000, 2) * level


def koel(r, calls=3, f0=640.0):
    """Asian koel 'ku-OO' calls, each a little higher (the classic Indian dawn bird)"""
    out = np.zeros(ns(calls * 0.7 + 0.5))
    tm = 0.0
    for i in range(calls):
        f = f0 * (1 + 0.07 * i)
        for (dl, d, fa, fb_, a) in [(0.0, 0.09, f, f * 1.05, 0.6), (0.12, 0.3, f * 1.42, f * 1.52, 1.0)]:
            L = ns(d)
            tl = np.arange(L) / SR
            fr_ = np.linspace(fa, fb_, L)
            e = np.sin(np.pi * np.clip(tl / d, 0, 1)) ** 0.8
            ph = phase(fr_)
            c = (np.sin(ph) + 0.18 * np.sin(2 * ph)) * e * a
            _place_mono(out, c, tm + dl)
        tm += r.uniform(0.6, 0.75)
    return out


def footsteps(dur, r, walkers=((1.8, -0.4, 1.0), (2.1, 0.35, 0.9)), surface="stone", grow=True):
    """walkers = [(steps/s, pan, gain)]; stone courtyard heel-clicks (or soft dirt)"""
    out = np.zeros((2, ns(dur + 0.5)))
    for (rate, p, g) in walkers:
        tm = r.uniform(0, 1 / rate)
        while tm < dur:
            d = 0.2
            t = tt(d)
            nz = r.standard_normal(len(t))
            if surface == "stone":
                s = bp(nz, 700, 3800, 1) * np.exp(-t / 0.006) * 0.8 + lp(nz, 300, 2) * np.exp(-t / 0.02) * 0.7
                s += modal(d, [(r.uniform(1800, 2600), 0.15, 0.01)], r)
            else:
                s = bp(nz, 200, 2200, 1) * np.exp(-t / 0.025) * (1 - np.exp(-t / 0.004)) * 0.9 + lp(nz, 200, 2) * np.exp(-t / 0.03) * 0.5
            a = (0.5 + 0.5 * tm / dur) if grow else 1.0
            _put(out, s * g * a * r.uniform(0.7, 1.0), tm, p + r.normal(0, 0.05))
            tm += 1 / rate * r.uniform(0.92, 1.08)
    return out


def bonk(r):
    """soft hollow 'bonk' (a gentle foot on a head): wood-block knock with a pitch drop, no harsh attack"""
    d = 0.5
    t = tt(d)
    y = modal(d, [(560, 1.0, 0.06), (1260, 0.35, 0.035), (2350, 0.1, 0.015)], r, glide=0.18, glide_tau=0.03)
    y += lp(r.standard_normal(len(t)), 500, 2) * np.exp(-t / 0.015) * 0.6
    return fades(lp(y, 5000, 2), 0.002, 0.05)


def slide_whistle(dur, r):
    """slide whistle down + a little rumble (Bali sinks below the earth)"""
    n = ns(dur + 0.3)
    t = np.arange(n) / SR
    u = np.clip(t / dur, 0, 1)
    f = 1700 * (380 / 1700) ** (u ** 1.2) * (1 + 0.012 * np.sin(TAU * 6 * t))
    ph = phase(f)
    amp = np.clip(t / 0.04, 0, 1) * np.clip((dur + 0.05 - t) / 0.12, 0, 1)
    y = (np.sin(ph) + 0.12 * np.sin(2 * ph)) * amp
    y += bp(r.standard_normal(n), 800, 4000, 1) * amp * 0.03
    rum = lp(colored(n, r, 2.0), 140, 2) * np.clip(t / dur, 0, 1) ** 1.2 * np.clip((dur + 0.3 - t) / 0.3, 0, 1) * 0.35
    return fades(np.stack([y * 0.9 + rum, y * 0.9 + rum]), 0.003, 0.05)


def gate_creak(r):
    """Gwalior Fort gate swinging open: deep timber creak + iron hinge squeal + a low thud as it stops"""
    out = np.zeros((2, ns(2.0)))
    c = creak(1.15, r, 32, 70, TIMBER, [(0, 0), (0.2, 0.9), (0.75, 1.0), (1.0, 0)], rough=0.25, noise=0.06)
    _put(out, c, 0.0, -0.15)
    h = creak(0.8, r, 260, 420, SMALLMETAL, [(0, 0), (0.3, 1.0), (0.7, 0.7), (1.0, 0)], rough=0.08, noise=0.01, scale=0.8)
    _put(out, h * 0.35, 0.15, 0.2)
    t = tt(0.6)
    th = np.sin(phase(60 * (1 + 0.3 * np.exp(-t / 0.02)))) * np.exp(-t / 0.12) + lp(r.standard_normal(len(t)), 300, 2) * np.exp(-t / 0.03)
    _put(out, th * 0.9, 1.12, 0.0)
    return out


# =====================================================================================================================
# TUGHLAQ generators (all own synthesis). Return mono / stereo arrays, or (array, anchor_s) when the event time
# should land inside the sound (e.g. the peak of a scrape).
# =====================================================================================================================
F = I.m2f


def _n(x):
    return x / (np.max(np.abs(x)) + 1e-12)


# ---------------------------------------------------------------- the coin engine
METAL = {  # main-ring f0 range (Hz), ring-time scale, brightness of the upper modes
    "copper": ((2100, 3900), 0.55, 0.62),
    "silver": ((3000, 5400), 1.35, 1.0),
    "gold": ((2400, 4200), 1.1, 0.85),
    "steel": ((2800, 5200), 0.9, 1.0),
}
DISC = [(1.0, 1.0), (1.72, 0.55), (2.33, 0.42), (2.95, 0.22), (4.08, 0.12)]


def coin(r, metal="copper", f0=None, dur=0.3, ring=1.0, click=1.0):
    """one coin strike: a thin disc's few inharmonic modes (beating doublets), metal-dependent ring, contact click"""
    (lo, hi), dsc, br = METAL[metal]
    f0 = f0 or float(np.exp(r.uniform(np.log(lo), np.log(hi))))
    md = []
    for k, (ratio, a) in enumerate(DISC):
        f = f0 * ratio * r.uniform(0.985, 1.015)
        if f > 15000:
            continue
        tau = (0.12 / (1 + 0.6 * k)) * dsc * ring * r.uniform(0.7, 1.3)
        g = a * (br ** k)
        md += [(f, g, tau), (f * (1 + r.uniform(0.0015, 0.004)), 0.6 * g, tau)]
    y = modal(dur, md, r, att=0.0002)
    t = tt(dur)
    y += hp(r.standard_normal(len(t)), 3000) * np.exp(-t / 0.0007) * 0.5 * click * np.max(np.abs(y))
    return fades(y, 0.0, 0.03)


def coin_bank(r, metal="copper", k=18, dur=0.3, ring=1.0, muffle=None):
    bank = []
    for i in range(k):
        y = coin(r, metal, dur=dur, ring=ring)
        if muffle:
            y = lp(y, muffle, 2)
        bank.append(_n(y))
    return bank


def cascade(dur, r, rate, env=None, metal="copper", ring=1.0, muffle=None, width=0.8, bank=None, gain=(0.25, 1.0)):
    """many coins hitting coins / a surface: `rate` hits/s (scalar or per-sample array), `env` per-sample gain.
    -> stereo (2, ns(dur) + 0.35 s tail)"""
    n = ns(dur)
    out = np.zeros((2, n + ns(0.35)))
    bank = bank or coin_bank(r, metal, 18, 0.3, ring, muffle)
    rr = (lambda k: float(rate)) if np.isscalar(rate) else (lambda k: float(rate[min(k, len(rate) - 1)]))
    tm = r.exponential(1.0 / max(rr(0), 0.5))
    while tm < dur:
        k = ns(tm)
        a = 1.0 if env is None else float(env[min(k, len(env) - 1)])
        if a > 0.004:
            _put(out, bank[int(r.integers(len(bank)))] * a * r.uniform(*gain), tm, r.uniform(-width, width))
        tm += r.exponential(1.0 / max(rr(k), 0.5))
    return out


def spin_ring(dur, r, metal="copper", f0=None, rate0=14.0, rate1=22.0):
    """a spinning coin's ring: the disc's modes with the spin wobble (rate0 -> rate1 Hz)"""
    n = ns(dur)
    (lo, hi), dsc, br = METAL[metal]
    f0 = f0 or float(np.exp(r.uniform(np.log(lo), np.log(hi))))
    wob = phase(np.linspace(rate0, rate1, n))
    y = np.zeros(n)
    for k, (ratio, a) in enumerate(DISC[:4]):
        y += a * (br ** k) * np.sin(phase(np.full(n, f0 * ratio)) + 0.004 * k * np.sin(wob) + r.uniform(0, TAU))
    return y * (0.55 + 0.45 * np.sin(wob))


def pat(r, kind="skin", vel=1.0):
    """soft hits: 'skin' (palm pat / catch), 'face' (facepalm), 'paper' (sticker / paper catch), 'cloth' (fwump)"""
    d = {"skin": 0.18, "face": 0.22, "paper": 0.16, "cloth": 0.4}[kind]
    t = tt(d)
    nz = r.standard_normal(len(t))
    if kind == "skin":
        y = lp(nz, 1800, 2) * np.exp(-t / 0.01) + np.sin(phase(170 * (1 + 0.3 * np.exp(-t / 0.01)))) * np.exp(-t / 0.025) * 0.6
        y += bp(nz, 1500, 5000, 1) * np.exp(-t / 0.002) * 0.4
    elif kind == "face":
        y = lp(nz, 1200, 2) * np.exp(-t / 0.014) + np.sin(phase(150 * (1 + 0.2 * np.exp(-t / 0.01)))) * np.exp(-t / 0.03) * 0.7
    elif kind == "paper":
        y = bp(nz, 700, 5000, 1) * np.exp(-t / 0.008) * 0.8 + lp(nz, 600, 2) * np.exp(-t / 0.012) * 0.5
        y += pops(d, r, 300, np.exp(-t / 0.04), (2000, 6000), 0.0006).mean(0) * 0.6
    else:
        e = np.clip(t / 0.06, 0, 1) ** 1.5 * np.exp(-np.maximum(t - 0.06, 0) / 0.09)
        y = bp(nz, 250, 2500, 1) * e + lp(nz, 300, 2) * e * 0.6
    return fades(_n(y) * vel, 0.0003, 0.03)


def crinkle(dur, r, density=1.0):
    """paper crinkle: sparse sharp crackles + a soft rustle (stereo)"""
    n = ns(dur)
    env = _lin_env(n, [(0, 0), (0.03, 1), (dur * 0.6, 0.6), (dur, 0)])
    c = pops(dur, r, 260 * density * env + 1, env, (1800, 6500), 0.0006) * 0.4
    rs = bp(colored(n, r, 0.4), 1500, 7000, 1) * env * (0.5 + 0.5 * np.abs(smooth_noise(n, r, 22))) * 0.12
    return c + widen(rs, r, 6, 0.8)


def sparkle_ting(r, m=98, level=1.0):
    """cartoon sparkle 'ting' (wink, glint): glock + a fifth above + tiny grains"""
    out = np.zeros((2, ns(1.2)))
    _put(out, I.glock(F(m), 0.8, r, dur=1.0), 0.0, 0.2)
    _put(out, I.glock(F(m + 7), 0.5, r, dur=0.8) * 0.5, 0.03, 0.35)
    env = _lin_env(ns(0.8), [(0, 1), (0.8, 0)])
    out[:, : ns(0.8)] += grains(0.8, r, 40, lambda tm: (5000, 9000), env, (0.03, 0.12), soft=0.3) * 0.2
    return out * level


def footstep_soft(r):
    d = 0.18
    t = tt(d)
    nz = r.standard_normal(len(t))
    y = lp(nz, 900, 2) * np.exp(-t / 0.018) * (1 - np.exp(-t / 0.003)) + bp(nz, 400, 2500, 1) * np.exp(-t / 0.008) * 0.3
    return _n(y)


def murmur(dur, r, voices=10, kids=0.3, lpf=2200, level=1.0):
    """distant people talking (no words): formant babble voices, men / women / kids"""
    n = ns(dur)
    out = np.zeros((2, n))
    for v in range(voices):
        if r.uniform() < kids:
            base, sc = r.uniform(230, 320), r.uniform(1.2, 1.32)
        elif r.uniform() < 0.5:
            base, sc = r.uniform(95, 140), r.uniform(0.95, 1.05)
        else:
            base, sc = r.uniform(175, 235), r.uniform(1.12, 1.2)
        y = babble(dur, r, base, sc, r.uniform(3.6, 4.8), r.uniform(0.5, 0.8), fmax=3000)
        out += pan(lp(y, lpf, 1) * r.uniform(0.3, 0.8), r.uniform(-0.85, 0.85))
    return out * level / np.sqrt(max(voices, 1))


def sizzle(dur, r, rate=700, level=1.0, bright=1.0):
    """frying sizzle: dense tiny crackles + a jittery hiss (stereo)"""
    n = ns(dur)
    cr = pops(dur, r, rate, None, (2500, 8500), 0.0007) * 0.25
    hs = hp(colored(n, r, 0.1), 3500 * bright, 2) * (0.55 + 0.45 * np.abs(smooth_noise(n, r, 30))) * 0.12
    return (cr + widen(hs, r, 5, 0.8)) * level


def whip(dur, r, f_lo=350, f_hi=3200, peak=0.35, air=0.35, level=1.0):
    """a quick camera move: a motion whoosh (early peak, short tail)"""
    y = whoosh(dur, r, dur * peak, f_lo, f_hi, 0.9, dur * 0.3, air)
    return widen(y, r, 12, 1.0) * level


def paper_flutter(dur, r, density=1.0):
    """paper scraps fluttering down: soft flappy rustles"""
    n = ns(dur)
    t = np.arange(n) / SR
    fl = (0.5 + 0.5 * np.sin(TAU * np.cumsum(9 + 4 * smooth_noise(n, r, 1.0)) / SR)) ** 2
    y = bp(colored(n, r, 0.4), 1200, 7000, 1) * fl * np.clip(t / 0.08, 0, 1) * np.exp(-t / (dur * 0.6)) * 0.3 * density
    return widen(y, r, 6, 0.8) + pops(dur, r, 60 * density, np.exp(-t / (dur * 0.5)), (2000, 7000), 0.0006) * 0.15


# =====================================================================================================================
# ROCKETS generators (all own synthesis). Return mono / stereo arrays, or (array, anchor_s) when the event time must
# land INSIDE the sound (the transient of something with a pre-roll).
# =====================================================================================================================
F = I.m2f
WHISTLE_F0, WHISTLE_F1 = 1150.0, 2650.0     # Hz: EVERY rising whistle in the film (rocket and cooker) glides f0 -> f1


def _lp_env(x, hz=30.0):
    return np.clip(lp(np.asarray(x, float), hz, 1), 0, None)


def rise_curve(n, rise, f0=WHISTLE_F0, f1=WHISTLE_F1, hold_wob=0.0, r=None):
    """per-sample whistle pitch: an ease-out log glide f0 -> f1 over `rise` s, then held (a slow wobble on top)"""
    t = np.arange(n) / SR
    u = np.clip(t / max(rise, 1e-3), 0, 1)
    f = f0 * (f1 / f0) ** (1 - (1 - u) ** 2.2)
    if hold_wob and r is not None:
        f = f * (1 + hold_wob * smooth_noise(n, r, 3.0) * np.clip((t - rise) / 0.2, 0, 1))
    return f


def whistle_core(f, r, flutter=0.03, rate=13.0, breath=0.45, tone=1.0):
    """THE shared WHISTLE (the film's sound joke): a pitched air whistle on the per-sample frequency curve f: a near
    sine + a flutter (~13 Hz) + a breathy noise band riding the pitch. The Mysore rocket and the pressure cooker both
    whistle through this one function with the same f0 -> f1 glide. -> mono"""
    n = len(f)
    fl = 1 + flutter * (0.65 * np.sin(TAU * np.cumsum(rate * (1 + 0.12 * smooth_noise(n, r, 2.0))) / SR + r.uniform(0, TAU))
                        + 0.35 * smooth_noise(n, r, 30.0))
    ff = f * fl
    ph = phase(ff)
    y = np.sin(ph) + 0.07 * np.sin(2 * ph + 0.4)
    band = I._breath_band(r.standard_normal(n), ff, 0.045)
    return tone * y + breath * band * 0.5


def rip(n, r, rough=1.0, lo=700, hi=7500):
    """the RIPPING HISS of a black-powder motor: bright broadband noise torn by a rough low-frequency modulator"""
    y = bp(colored(n, r, 0.3), lo, hi, 2)
    y = peq(y, 2800, 5, 0.8)
    y /= np.std(y) + 1e-9
    m = np.abs(lp(r.standard_normal(n), 70, 2))
    m /= np.std(m) + 1e-9
    am = np.clip(1 + rough * 0.6 * (m - 1), 0.08, None)
    return y * am


def ignition(r, size=1.0):
    """black powder catching: a soft 'fwoomp', a little thump, a spit of sparks. -> mono"""
    d = 0.5
    t = tt(d)
    n = len(t)
    nz = r.standard_normal(n)
    whoomp = lp(nz, 900, 2) * np.clip(t / 0.012, 0, 1) * np.exp(-t / 0.09) * 1.2
    thump = np.sin(phase(110 * (1 + 0.5 * np.exp(-t / 0.01)))) * np.exp(-t / 0.05) * 0.7
    spit = pops(d, r, 800 * np.exp(-t / 0.08) + 5, np.exp(-t / 0.12), (2000, 8000), 0.0006).mean(0) * 0.5
    return fades((whoomp + thump) * size + spit, 0.0005, 0.05)


def _pan_curve(y, p):
    """mono y with a per-sample pan curve p (-1..1) -> stereo (constant power)"""
    th = (np.clip(p, -1, 1) + 1) * np.pi / 4
    return np.stack([y * np.cos(th), y * np.sin(th)]) * np.sqrt(2)


def rocket_scream(dur, r, rise=0.7, whistle=1.0, rip_g=1.0, ignite=1.0, dist=0.0, f0=WHISTLE_F0, f1=WHISTLE_F1,
                  pan0=0.0, pan1=0.0, doppler=0.0, tail=0.3, crackle_g=1.0, att=0.04):
    """the MYSORE ROCKET: ignition, the RIPPING HISS, the RISING WHISTLE (f0 -> f1 over `rise` s: the cooker
    whistles the same glide), crackle. doppler (0..1) drops the pitch over the last 45 % (a pass); dist 0..1 = far.
    -> stereo"""
    n = ns(dur)
    t = np.arange(n) / SR
    env = np.clip(t / att, 0, 1) * np.clip((dur - t) / max(tail, 0.02), 0, 1)
    f = rise_curve(n, rise, f0, f1, 0.02, r)
    if doppler:
        f = f * 2 ** (-doppler * 0.75 * np.clip((t - dur * 0.55) / (dur * 0.45), 0, 1) ** 1.5)
    w = whistle_core(f, r, 0.03, 13.0, 0.45) * whistle
    h = rip(n, r) * rip_g * (0.55 + 0.45 * np.clip(t / 0.25, 0, 1))
    c = pops(dur, r, 140, None, (2500, 8000), 0.0006).mean(0) * 0.6 * crackle_g
    y = (w * 0.55 + h * 0.5 + c) * env
    out = _pan_curve(y, np.linspace(pan0, pan1, n))
    if ignite:
        _put(out, ignition(r, 1.0) * ignite, 0.0, pan0)
    if dist:
        out = lp(out, 9000 * (1 - 0.72 * dist) + 800, 2) * (1 - 0.5 * dist)
    return fades(out, 0.002, min(0.08, dur * 0.2))


def volley_mass(dur, r, spread=1.1, n_whistles=10, launches=18, roar=1.0, flight=2.6):
    """FIFTY / HUNDREDS: a ripple of launches over `spread` s, a wide massed ripping roar, a handful of individual
    whistles at different pitches / pans passing (a few hundred rockets read as a roar + whistles). -> stereo"""
    n = ns(dur)
    t = np.arange(n) / SR
    out = np.zeros((2, n + ns(0.6)))
    for k in range(launches):
        tk = spread * (k + r.uniform(-0.35, 0.35)) / max(launches - 1, 1)
        _put(out, ignition(r, r.uniform(0.4, 0.9)) * r.uniform(0.25, 0.6), max(tk, 0.0), r.uniform(-0.9, 0.9))
    e = np.clip(t / max(spread * 0.7, 0.1), 0, 1) ** 0.8 * np.clip((dur - t) / 0.8, 0, 1)
    for ch in range(2):
        out[ch, :n] += rip(n, r, 0.8, 450, 6500) * e * 0.32 * roar
    out[:, :n] += pops(dur, r, 260 * e + 4, e, (1800, 7500), 0.0006) * 0.35 * roar
    for k in range(n_whistles):
        t0 = r.uniform(0, spread)
        d = min(flight * r.uniform(0.6, 0.95), dur - t0)
        if d < 0.35:
            continue
        p0 = r.uniform(-0.9, 0.9)
        x = rocket_scream(d, r, rise=r.uniform(0.45, 0.9), whistle=1.0, rip_g=0.25, ignite=0, dist=r.uniform(0.15, 0.6),
                          f0=WHISTLE_F0 * r.uniform(0.8, 1.15), f1=WHISTLE_F1 * r.uniform(0.75, 1.12),
                          pan0=p0, pan1=float(np.clip(p0 + r.uniform(-1.0, 1.0), -1, 1)), doppler=r.uniform(0.2, 0.8), tail=0.35)
        _put(out, x * r.uniform(0.3, 0.6), t0)
    return out


def wobbler(dur, r, kind="cork", size=1.0):
    """a FIRST-NIGHT rocket: a launch fizz, then a WOBBLY whistle (cork = corkscrew wobble, zig = zigzag, loop = a slow
    swoop, dud = falls and sputters) circling the stereo field; sputtery. -> stereo"""
    n = ns(dur)
    t = np.arange(n) / SR
    base = rise_curve(n, 0.5, WHISTLE_F0 * 0.9, WHISTLE_F1 * 0.85)
    ph0 = r.uniform(0, TAU)
    if kind == "cork":
        m = 1 + 0.16 * np.sin(TAU * 2.8 * t + ph0)
        p = 0.75 * np.sin(TAU * 1.4 * t + ph0)
    elif kind == "zig":
        tri = 2 * np.abs(((t * 2.2 + r.uniform(0, 1)) % 1) - 0.5) * 2 - 1
        m = 1 + 0.2 * tri
        p = 0.7 * tri
    elif kind == "loop":
        m = 1 + 0.3 * np.sin(TAU * 0.9 * t + ph0)
        p = 0.8 * np.cos(TAU * 0.6 * t + ph0)
    else:
        m = 2 ** (-1.4 * np.clip((t - 0.4) / max(dur - 0.4, 0.1), 0, 1))
        p = np.linspace(r.uniform(-0.5, 0.5), r.uniform(-0.9, 0.9), n)
    w = whistle_core(base * m, r, 0.04, 11.0, 0.5)
    h = rip(n, r, 1.3, 900, 7000) * 0.35
    sput = _lp_env((smooth_noise(n, r, 9) > -0.35).astype(float), 40)
    env = np.clip(t / 0.05, 0, 1) * np.clip((dur - t) / 0.25, 0, 1) * (0.45 + 0.55 * sput)
    y = (w * 0.5 + h) * env
    out = _pan_curve(y, p)
    _put(out, ignition(r, 0.6), 0.0, float(p[0]))
    return fades(out * size, 0.002, 0.08)


def sad_fizzle(dur, r):
    """the flop's SAD FIZZLE: a sputtering fizz that gives up, a little descending 'pew', a last tiny pfft. -> stereo"""
    n = ns(dur)
    t = np.arange(n) / SR
    rate = 500 * np.exp(-t / (dur * 0.35)) + 8
    env = np.exp(-t / (dur * 0.45)) * (0.4 + 0.6 * _lp_env((smooth_noise(n, r, 7) > -0.2).astype(float), 30))
    out = pops(dur, r, rate, env, (2000, 8000), 0.0006) * 0.5
    out += widen(hp(colored(n, r, 0.2), 3000, 2) * env * 0.15, r, 5, 0.7)
    pd = min(0.6, dur * 0.6)
    tp = np.arange(ns(pd)) / SR
    pew = np.sin(phase(1500 * (420 / 1500) ** np.clip(tp / pd, 0, 1))) * np.clip(tp / 0.02, 0, 1) * np.clip((pd - tp) / 0.12, 0, 1) * 0.22
    _put(out, pew, 0.05, 0.1)
    tl = tt(0.12)
    _put(out, bp(r.standard_normal(len(tl)), 400, 2500, 1) * np.exp(-tl / 0.03) * 0.3, max(dur - 0.25, 0.1), 0.1)
    return fades(out, 0.002, 0.1)


def pot_tonk(r, f0=480.0):
    """a small iron cook-pot hit: 'tonk'"""
    d = 0.8
    y = modal(d, [(f0, 1.0, .35), (f0 * 2.46, .6, .22), (f0 * 4.47, .35, .12), (f0 * 7.1, .15, .07)], r)
    t = tt(d)
    y = _n(y) + lp(r.standard_normal(len(t)), 900, 2) * np.exp(-t / 0.01) * 0.6
    return fades(_n(y), 0.0, 0.1)


def flop(dur, r):
    """THE COOK-POT FLOP: a wobbly rocket drops in (falling whistle), CLANKS on the officers' cook-pot, hops once and
    fizzles out sadly. The event time = the clank. -> (stereo, anchor)"""
    pre = 0.32
    out = np.zeros((2, ns(pre + dur + 0.5)))
    tf = tt(pre)
    fall = whistle_core(1700 * (900 / 1700) ** np.clip(tf / pre, 0, 1), r, 0.05, 9.0, 0.5) * np.clip(tf / 0.05, 0, 1) * 0.25
    _put(out, fall, 0.0, -0.3)
    _put(out, widen(whoosh(pre, r, pre * 0.9, 1800, 600, 0.9, 0.05, 0.2), r, 9, 0.8) * 0.35, 0.0)
    _put(out, pot_tonk(r) * 0.8, pre, 0.05)
    _put(out, land_thump(r) * 0.45, pre + 0.26, 0.15)
    _put(out, sad_fizzle(max(dur - 0.05, 0.4), r), pre + 0.04)
    return out, pre


def land_thump(r):
    """something landing on earth: a body thump + a little dust"""
    d = 0.5
    t = tt(d)
    nz = r.standard_normal(len(t))
    y = np.sin(phase(85 * (1 + 0.4 * np.exp(-t / 0.01)))) * np.exp(-t / 0.06) + lp(nz, 500, 2) * np.exp(-t / 0.02)
    y += bp(nz, 1500, 6000, 1) * np.clip(t / 0.02, 0, 1) * np.exp(-t / 0.12) * 0.15
    return fades(_n(y), 0.0, 0.05)


def teacup(r):
    """a porcelain teacup set back on its saucer: two quick contacts + a bright short ring"""
    out = np.zeros(ns(0.6))
    for k, (dt, g) in enumerate([(0.0, 0.6), (0.014, 1.0)]):
        f0 = 2900 * r.uniform(0.97, 1.03)
        y = modal(0.5, [(f0, 1.0, .18), (f0 * 1.62, .7, .12), (f0 * 2.28, .45, .09), (f0 * 3.05, .25, .06)], r)
        t = tt(0.5)
        y = _n(y) + hp(r.standard_normal(len(t)), 4000) * np.exp(-t / 0.0008) * 0.5
        _place_mono(out, y * g, dt)
    return fades(_n(out), 0.0, 0.08)


# ---------------------------------------------------------------- hook / camp / Hyder
def cord_rasp(r, dur=0.32):
    """one turn of coir cord pulled round the tube: a fibrous rasp + a creak"""
    n = ns(dur)
    t = np.arange(n) / SR
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.5
    fib = bp(colored(n, r, 0.4), 900, 6000, 1) * e * (0.6 + 0.4 * np.abs(smooth_noise(n, r, 40)))
    cr = creak(dur, r, 70, 120, [(520, 10, 1.0), (1150, 12, 0.6), (2300, 14, 0.3)], [(0, 0), (0.3, 1), (0.8, 0.6), (1, 0)], 0.25, 0.08)
    return fades(fib * 0.5 + cr * 0.6, 0.004, 0.03)


def cord_lash(r, rel_times):
    out = np.zeros((2, ns(rel_times[-1] + 0.6)))
    for k, tm in enumerate(rel_times):
        _put(out, cord_rasp(r, r.uniform(0.26, 0.36)) * (0.8 + 0.1 * k), tm, -0.15 + 0.1 * k)
    return out


def cord_snap(r):
    """the cord pulled TIGHT and knotted: a taut 'thwip' + a sharp fibre creak + a small knock of the tube on the blade"""
    d = 0.45
    t = tt(d)
    nz = r.standard_normal(len(t))
    thwip = bp(nz, 700, 5000, 1) * np.clip(t / 0.004, 0, 1) * np.exp(-t / 0.025) * 1.2
    twang = np.sin(phase(320 * (1 + 0.5 * np.exp(-t / 0.01)))) * np.exp(-t / 0.05) * 0.4
    knock = modal(d, [(1650, 0.4, 0.05), (2750, 0.25, 0.03)], r) * 0.8
    cr = creak(0.12, r, 160, 90, [(700, 10, 1.0), (1600, 12, 0.5)], None, 0.2, 0.05)
    y = thwip + twang + knock
    y[:len(cr)] += cr * 0.4
    return fades(_n(y), 0.0, 0.05)


def match_fizz(dur, r):
    """the slow-match ember near the fuse: a soft glowing fizz, growing"""
    n = ns(dur)
    t = np.arange(n) / SR
    e = np.clip(t / dur, 0, 1) ** 1.5 * 0.8 + 0.2
    out = pops(dur, r, 150 * e + 10, e, (2500, 8000), 0.0005) * 0.3
    out += widen(bp(colored(n, r, 0.2), 3000, 9000, 1) * e * 0.06, r, 5, 0.5)
    return fades(out, 0.02, 0.01)


def fuse_spark(r):
    """SPARK: the fuse catches: a bright crackle burst + a hiss swell + a small 'tsss'"""
    d = 0.9
    t = tt(d)
    n = len(t)
    e = np.clip(t / 0.006, 0, 1) * np.exp(-t / 0.22)
    out = pops(d, r, 1800 * e + 20, e, (2200, 9000), 0.0005) * 0.7
    out += widen(hp(colored(n, r, 0.1), 3500, 2) * np.clip(t / 0.01, 0, 1) * np.exp(-t / 0.35) * 0.35, r, 6, 0.8)
    out += widen(lp(r.standard_normal(n), 700, 2) * np.exp(-t / 0.03) * 0.6, r, 4, 0.3)
    return fades(out, 0.0, 0.1)


def fizz(dur, r, level=1.0, spit=1.0):
    """a burning fuse: dense spitting crackle + a hiss with irregular sputter. -> stereo"""
    n = ns(dur)
    t = np.arange(n) / SR
    sp = 0.55 + 0.45 * _lp_env((smooth_noise(n, r, 11) > -0.4).astype(float), 25)
    out = pops(dur, r, 420 * sp + 10, sp, (2500, 9000), 0.0005) * 0.4 * spit
    out += widen(bp(colored(n, r, 0.2), 2800, 10000, 1) * sp * 0.12, r, 5, 0.7)
    return fades(out * level, 0.01, 0.15)


def fuse_burn(dur, r):
    """the fuse spits and fizzes while the lens pulls back: fading with distance"""
    n = ns(dur)
    t = np.arange(n) / SR
    x = fizz(dur, r)
    x *= np.exp(-t / (dur * 0.55))[None, :]
    return lp(x, 7000, 1)


def pullback(dur, r):
    """the slow continuous pull-back and rise: a long soft airy swell (no whoosh hit)"""
    y = whoosh(dur, r, dur * 0.6, 200, 1100, 1.2, dur * 0.4, 0.06)
    return widen(lp(y, 4000, 2), r, 13, 1.0)


def palm_rustle(dur, r, level=1.0):
    """palmyra fronds rattling in the breeze: dry papery flutters in gusts"""
    n = ns(dur)
    g = np.clip(0.5 + 0.5 * smooth_noise(n, r, 0.3), 0, 1) ** 1.5
    fl = 0.6 + 0.4 * np.abs(smooth_noise(n, r, 14))
    out = np.zeros((2, n))
    for ch in range(2):
        out[ch] = bp(colored(n, r, 0.5), 1400, 7000, 1) * g * fl * 0.2 * level
    return out


def mynas(dur, r, density=0.6):
    """common mynas chattering: noisy whistles, clicks and gurgles"""
    n = ns(dur)
    y = np.zeros(n)
    tm = r.uniform(0.1, 1.0)
    while tm < dur - 0.5:
        for j in range(int(r.integers(2, 5))):
            L = r.uniform(0.05, 0.12)
            tl = tt(L)
            f = r.uniform(1800, 3400) * (1 + r.uniform(-0.3, 0.3) * tl / L)
            c = (np.sin(phase(f)) + 0.3 * np.sin(2 * phase(f))) * np.sin(np.pi * tl / L) ** 2
            if r.uniform() < 0.35:
                c = bp(r.standard_normal(len(tl)), 1500, 5000, 1) * np.sin(np.pi * tl / L) * 0.8
            _place_mono(y, c * r.uniform(0.4, 1.0), tm + j * r.uniform(0.08, 0.14))
        tm += r.exponential(1 / density) + 0.5
    return y


def parakeet(r, calls=3):
    """rose-ringed parakeets: harsh rising-falling screeches"""
    out = np.zeros(ns(calls * 0.3 + 0.4))
    tm = 0.0
    for k in range(calls):
        L = r.uniform(0.12, 0.18)
        tl = tt(L)
        f = 3200 * (1 + 0.25 * np.sin(np.pi * tl / L)) * r.uniform(0.9, 1.1)
        c = np.sin(phase(f)) * (1 + 0.6 * np.sin(TAU * 85 * tl)) * np.sin(np.pi * tl / L) ** 1.2
        _place_mono(out, c, tm)
        tm += L + r.uniform(0.06, 0.12)
    return out


def plain_air(dur, r, birds=1.0, army=1.0):
    """the Pollilur plain in the morning: warm breeze in the palmyras, koel, mynas, parakeets, the army far off"""
    out = breeze(dur, r, 0.7, 0.22, 1100)
    out += palm_rustle(dur, r, 0.8)
    out += pan(lp(mynas(dur, r, 0.5), 6000, 1) * 0.05 * birds, -0.45)
    tk = r.uniform(0.6, 1.6)
    while tk < dur - 1.5:
        _put(out, lp(koel(r, int(r.integers(2, 4)), r.uniform(600, 700)), 5000, 1) * 0.05 * birds, tk, r.uniform(-0.6, 0.6))
        tk += r.uniform(3.5, 6.0)
    if dur > 2.0:
        _put(out, lp(parakeet(r, 3), 7000, 1) * 0.025 * birds, r.uniform(0.5, dur - 1.0), 0.6)
    if army:
        out += murmur(dur, r, 8, 0.0, 900, 0.5 * army)
    return out


def elephant(dur, r):
    """Hyder's elephant swaying under its parasol: big brass chain bells clinking slowly, a low content rumble"""
    out = np.zeros((2, ns(dur + 1.5)))
    tm = r.uniform(0.1, 0.5)
    while tm < dur:
        for j in range(int(r.integers(1, 3))):
            f0 = r.uniform(820, 1150)
            b = modal(1.4, [(f0, 1.0, .6), (f0 * 2.4, .5, .35), (f0 * 3.9, .25, .2), (f0 * 5.3, .1, .12)], r, att=0.001)
            _put(out, _n(b) * r.uniform(0.25, 0.5), tm + j * r.uniform(0.07, 0.15), r.uniform(-0.2, 0.3))
        tm += r.uniform(0.9, 1.5)
    n = ns(dur)
    t = np.arange(n) / SR
    rum = lp(colored(n, r, 2.0), 90, 2) * (0.5 + 0.5 * np.sin(TAU * 0.35 * t) ** 2) * 0.5
    out[:, :n] += np.stack([rum, rum])
    return out


def march_far(dur, r):
    """the scarlet columns marching far below: soft footfalls, staff knocks, a far kettledrum every bar"""
    out = footsteps(dur, r, ((1.9, -0.35, 0.8), (2.0, 0.3, 0.7), (1.85, 0.0, 0.6)), "dirt", False)[:, :ns(dur)] * 0.6
    tm = 0.2
    while tm < dur:
        _put(out, lp(I.nagara(0.4, r, f=80, dur=0.9), 1500, 2) * 0.25, tm, -0.4)
        tm += 2.0 / 1.9
    tm = 0.35
    while tm < dur:
        _put(out, I.block(r.uniform(700, 900), 0.4, r) * 0.15, tm, r.uniform(-0.5, 0.5))
        tm += r.uniform(0.35, 0.7)
    return lp(out, 3500, 1)


def horse_whinny(r, far=1.0):
    """a far horse whinnies: a quavering rise-and-fall neigh, nasal, then a snort"""
    d = 1.1
    n = ns(d)
    t = np.arange(n) / SR
    f0 = np.interp(t, [0, 0.12, 0.45, 0.9, d], [520, 1050, 900, 420, 380]) * (1 + 0.06 * np.sin(TAU * 9.0 * t))
    forms = np.tile(np.array([900.0, 1700.0, 2800.0, 3800.0]), (n, 1))
    amp = np.clip(t / 0.04, 0, 1) * np.clip((0.95 - t) / 0.2, 0, 1)
    y = vox(f0, forms, amp, r, 1.0, tilt=1.0, breath=0.4, fmax=5000)
    sn = bp(r.standard_normal(n), 300, 2500, 1) * np.exp(-np.maximum(t - 0.98, 0) / 0.05) * (t > 0.95) * 0.8
    y = y + sn
    return lp(y, 3200 if far else 6000, 2)


def cloth_flutter(dur, r, rate=7.0, swells=3, heavy=0.0, snap=0.2):
    """cloth flapping (a handkerchief on a sword, pennants, a tent, a huge flag): flap pulses at `rate` Hz in `swells`
    waves; heavy 0..1 = bigger, lower cloth. -> stereo"""
    n = ns(dur)
    t = np.arange(n) / SR
    fl = 0.5 + 0.5 * np.sin(TAU * np.cumsum(rate * (1 + 0.25 * smooth_noise(n, r, 1.5))) / SR)
    fl = fl ** 3
    sw = (0.35 + 0.65 * (0.5 - 0.5 * np.cos(TAU * swells * t / max(dur, 0.1)))) if swells else np.ones(n)
    lo, hi = 300 * (1 - 0.6 * heavy), 4000 * (1 - 0.45 * heavy)
    y = bp(colored(n, r, 0.6), lo, hi, 1) * (0.25 + 0.75 * fl) * sw
    out = widen(y, r, 7, 0.6)
    if snap:
        out += pops(dur, r, rate * 1.5 * sw, fl * sw, (lo * 2, hi), 0.001) * snap
    return fades(out, 0.03, 0.08)


def camp_air(dur, r):
    """the British camp: canvas tents flapping, a halyard pinging the flagpole, far horses, camp murmur"""
    out = breeze(dur, r, 0.6, 0.25, 1000)
    out += cloth_flutter(dur, r, 2.8, 0, 0.5, 0.05) * 0.35
    tm = r.uniform(0.3, 1.0)
    while tm < dur:
        _put(out, clink(r, r.uniform(1300, 1700), 0.25, 0.6) * 0.12, tm, 0.55)
        tm += r.uniform(1.2, 2.6)
    out += murmur(dur, r, 6, 0.0, 1400, 0.45)
    if dur > 3:
        _put(out, lp(horse_whinny(r), 2500, 2) * 0.05, r.uniform(1.0, dur - 2.0), -0.7)
    return out


def laugh_voice(r, base, dur, vowel="a", rate=6.5, scale=1.0, dec=0.7):
    """one man laughing: aspirated 'ha' syllables at `rate` per second, pitch falling through the laugh. -> mono"""
    n = ns(dur)
    y = np.zeros(n)
    tm, k = 0.0, 0
    while tm < dur - 0.08:
        L = 1.0 / rate * r.uniform(0.75, 0.95)
        m = ns(L)
        tl = np.arange(m) / SR
        f0 = base * (1.35 - 0.5 * tm / dur) * (1 - 0.12 * tl / L) * r.uniform(0.97, 1.03)
        forms = vowel_track(m, [(0, vowel), (L, vowel)])
        amp = np.clip((tl - 0.02) / 0.02, 0, 1) * np.clip((L - tl) / 0.03, 0, 1) * (dec ** (tm / dur * 2))
        v = vox(f0, forms, amp, r, scale, tilt=1.05, breath=0.35)
        h = bp(r.standard_normal(m), 800, 4000, 1) * np.clip(1 - tl / 0.04, 0, 1) * 0.5
        _place_mono(y, (v + h) * r.uniform(0.8, 1.0), tm)
        tm += L
        k += 1
    return fades(y, 0.005, 0.05)


def laughs(dur, r):
    """the two officers burst out laughing: the Highlander's deep HA-HA-HA, the officer's higher heh-heh. -> stereo"""
    out = np.zeros((2, ns(dur + 0.3)))
    _put(out, laugh_voice(r, 115, dur, "a", 6.2, 1.0), 0.0, -0.35)
    _put(out, laugh_voice(r, 175, dur * 0.9, "e", 7.4, 1.12) * 0.8, 0.06, 0.35)
    return lp(out, 6000, 1)


def chuckles(dur, r):
    """they keep chuckling: sparse short low 'heh's (soft)"""
    out = np.zeros((2, ns(dur + 0.3)))
    tm = r.uniform(0.0, 0.2)
    while tm < dur - 0.3:
        b = r.choice([118.0, 170.0])
        _put(out, laugh_voice(r, b, r.uniform(0.25, 0.45), "e" if b > 150 else "a", 7.0, 1.05 if b > 150 else 1.0, 0.5) * r.uniform(0.4, 0.8),
             tm, -0.35 if b < 150 else 0.35)
        tm += r.uniform(0.35, 0.7)
    return lp(out, 5000, 1)


def knee_slap(r, rel_times):
    """the officer slaps his knee (twice): palm on breeches"""
    out = np.zeros((2, ns(rel_times[-1] + 0.4)))
    for k, tm in enumerate(rel_times):
        d = 0.22
        t = tt(d)
        nz = r.standard_normal(len(t))
        y = bp(nz, 500, 5000, 1) * np.exp(-t / 0.006) * 1.2 + lp(nz, 900, 2) * np.exp(-t / 0.015) * 0.8
        y += np.sin(phase(160 * (1 + 0.3 * np.exp(-t / 0.008)))) * np.exp(-t / 0.03) * 0.5
        _put(out, _n(y) * (1.0 if k == 0 else 0.7), tm, 0.3)
    return out


def bubble_pop(r):
    """the thought bubble pops in: a cartoon 'bloop' (rising), a soft pop, a little shimmer. -> stereo"""
    d = 0.9
    out = np.zeros((2, ns(d)))
    L = 0.09
    tl = tt(L)
    blp = np.sin(phase(260 * (950 / 260) ** (tl / L))) * np.sin(np.pi * tl / L) ** 0.7
    _put(out, blp * 0.8, 0.0, 0.1)
    t = tt(0.05)
    _put(out, bp(r.standard_normal(len(t)), 600, 4000, 1) * np.exp(-t / 0.006) * 0.5, L * 0.85, 0.1)
    _put(out, sparkle_ting(r, 98, 0.35), 0.06)
    return out


def sparklers(dur, r):
    """phuljhadi sparklers fizzing inside the Diwali bubble (tiny, sweet)"""
    n = ns(dur)
    t = np.arange(n) / SR
    e = np.clip(t / 0.15, 0, 1)
    out = pops(dur, r, 380 * e + 5, e, (3500, 9500), 0.0004) * 0.25
    out += grains(dur, r, 9, lambda tm: (4000, 8000), e, (0.05, 0.15), soft=0.3) * 0.12
    return lp(out, 9000, 1)


def hyder_air(dur, r):
    """beside Hyder's elephant: its slow breath, howdah creaks, the parasol fringe in the breeze, the army far off"""
    out = breeze(dur, r, 0.45, 0.2, 900)
    out += murmur(dur, r, 6, 0.0, 900, 0.35)
    n = ns(dur)
    t = np.arange(n) / SR
    br = lp(colored(n, r, 1.0), 500, 2) * (np.sin(TAU * 0.28 * t) ** 2) ** 1.5 * 0.35
    out += np.stack([br, br * 0.9])
    tm = r.uniform(0.4, 1.0)
    while tm < dur - 0.5:
        _put(out, creak(0.45, r, 40, 70, TIMBER, None, 0.25, 0.04) * 0.15, tm, 0.25)
        tm += r.uniform(1.4, 2.4)
    out += cloth_flutter(dur, r, 5.0, 0, 0.0, 0.02) * 0.08
    return out


def flick(r):
    """the two-finger flick: a tiny dry skin tick + a little air"""
    d = 0.12
    t = tt(d)
    nz = r.standard_normal(len(t))
    y = hp(nz, 2000) * np.exp(-t / 0.0015) * 0.8 + modal(d, [(1450, 0.3, 0.008)], r)
    y += bp(nz, 1500, 6000, 1) * np.clip(t / 0.01, 0, 1) * np.exp(-t / 0.03) * 0.25
    return fades(_n(y), 0.0, 0.02)


def fuses_lit(dur, r, rel_times):
    """the rocket men touch slow-match to their fuses: a spark + a fizz each, left to right"""
    out = np.zeros((2, ns(dur + 0.6)))
    for k, tm in enumerate(rel_times):
        p = -0.5 + 0.5 * k
        _put(out, fuse_spark(r) * 0.6, tm, p)
        x = fizz(max(0.5, dur - tm), r, 0.7)
        _put(out, x * np.array([[np.cos((p + 1) * np.pi / 4)], [np.sin((p + 1) * np.pi / 4)]]) * np.sqrt(2), tm + 0.04)
    return out


# ---------------------------------------------------------------- night / dawn / battle
def frog(r, calls=3):
    """a frog in the paddy: low pulsed croaks"""
    out = np.zeros(ns(calls * 0.5 + 0.3))
    tm = 0.0
    for k in range(calls):
        L = r.uniform(0.18, 0.28)
        tl = tt(L)
        puls = (0.5 + 0.5 * np.sin(TAU * 32 * tl)) ** 3
        y = (np.sin(phase(np.full(len(tl), 420.0 * r.uniform(0.9, 1.1)))) + 0.5 * np.sin(phase(np.full(len(tl), 840.0)))) * puls
        y *= np.sin(np.pi * tl / L) ** 0.8
        _place_mono(out, y, tm)
        tm += r.uniform(0.35, 0.55)
    return lp(out, 2500, 2)


def night_air(dur, r):
    """night at the camp: crickets, a frog, the cook-fire crackling, a soft breeze"""
    n = ns(dur)
    out = breeze(dur, r, 0.3, 0.15, 700)
    out += widen(lp(crickets(dur, r, 4), 7000, 1) * 0.05, r, 15, 1.0)
    out += crackle(dur, r, 0.07)
    tm = r.uniform(0.5, 1.5)
    while tm < dur - 1:
        _put(out, frog(r, int(r.integers(2, 4))) * 0.05, tm, r.uniform(-0.8, -0.3))
        tm += r.uniform(2.0, 3.5)
    return out


def night_rockets(r, rel_times, dur=2.2, kinds=None):
    """the first night's rockets: each a launch fizz + a WOBBLY whistle (cork, zig, loop, dud...); the close zigzag
    rocket a little louder"""
    kinds = kinds or ["cork", "zig", "loop", "cork", "dud", "zig", "cork", "loop", "dud"]
    out = np.zeros((2, ns(rel_times[-1] + dur * 1.2 + 0.6)))
    for k, tm in enumerate(rel_times):
        kd = kinds[k % len(kinds)]
        d = dur * r.uniform(0.85, 1.15)
        _put(out, wobbler(d, r, kd) * (0.95 if kd == "zig" else r.uniform(0.45, 0.75)), tm)
    return out


def dawn_air(dur, r):
    """dawn behind the palmyras: cool wind, first birds (a koel, sparrows), the square forming far off"""
    out = breeze(dur, r, 0.55, 0.2, 900)
    out += pan(lp(bird_chirps(dur, r, 0.9, "sparrow"), 6500, 1) * 0.035, 0.4)
    _put(out, lp(koel(r, 3, 640), 5000, 1) * 0.05, min(0.6, dur * 0.2), -0.5)
    out += murmur(dur, r, 6, 0.0, 1100, 0.4)
    return out


def war_drums(r, rel_times):
    """Mysore's kettledrum camels at dawn: far nagara strokes, growing"""
    out = np.zeros((2, ns(rel_times[-1] + 1.4)))
    m = len(rel_times)
    for k, tm in enumerate(rel_times):
        g = 0.4 + 0.6 * k / max(m - 1, 1)
        x = I.nagara(0.5 + 0.4 * g, r, f=r.choice([66.0, 74.0]), dur=1.2)
        _put(out, lp(x, 2500, 2) * g, tm, -0.45 if k % 2 else -0.25)
    return out


def square_form(dur, r):
    """the British square forms on the rise: boots, kit rattles, a far sergeant's shout"""
    out = footsteps(dur, r, ((2.2, 0.3, 0.6), (2.4, 0.5, 0.5), (2.1, 0.15, 0.5), (2.3, 0.65, 0.4)), "dirt", True)[:, :ns(dur)] * 0.5
    out += pan(rattle(dur, r, 14, None, True) * 0.25, 0.4)
    n = ns(0.5)
    tl = np.arange(n) / SR
    sh = vox(160 * np.interp(tl, [0, 0.1, 0.5], [1.0, 1.3, 0.9]), vowel_track(n, [(0, "A"), (0.5, "a")]),
             np.clip(tl / 0.03, 0, 1) * np.clip((0.5 - tl) / 0.1, 0, 1), r, 1.0, 1.0, 0.3)
    _put(out, lp(sh, 2500, 2) * 0.35, min(0.8, dur * 0.4), 0.55)
    return lp(out, 4500, 1)


def cheer_freeze(dur, r, freeze):
    """the Highlanders cheer the wrong army: a ragged far 'hurrah!' ... cut off DEAD at `freeze` (the frozen cheer)"""
    out = np.zeros((2, ns(dur + 1.0)))
    for v in range(7):
        base, sc = r.uniform(110, 160), r.uniform(0.95, 1.08)
        tm = r.uniform(0.0, 0.5)
        while tm < dur:
            _put(out, hurrah(r, base, sc) * r.uniform(0.4, 0.8), tm, r.uniform(0.2, 0.9))
            tm += r.uniform(0.7, 1.1)
    out = lp(out, 2800, 2)
    k = ns(freeze)
    if k < out.shape[1]:
        f = ns(0.03)
        out[:, k:k + f] *= np.linspace(1, 0, min(f, out.shape[1] - k))[None, :]
        out[:, k + f:] = 0.0
    return out


def cannon(r, size=1.0, dist=0.0):
    """a cannon: crack, a deep boom with a pitch drop, a rolling rumble and a slap off the ground. -> stereo"""
    d = 2.6
    t = tt(d)
    n = len(t)
    nz = r.standard_normal(n)
    crack = hp(nz, 1200) * np.exp(-t / 0.004) * 1.4 + bp(nz, 300, 4000, 1) * np.exp(-t / 0.02) * 0.9
    boom = np.sin(phase(48 * (1 + 0.9 * np.exp(-t / 0.03)))) * np.exp(-t / 0.45) * 1.3 + lp(nz, 180, 2) * np.exp(-t / 0.25) * 1.6
    rumble = lp(colored(n, r, 2.0), 300, 2) * np.clip(t / 0.05, 0, 1) * np.exp(-t / 0.9) * 0.9
    y = crack * (1 - 0.75 * dist) + boom + rumble
    out = widen(y, r, 15, 0.6)
    _put(out, lp(y, 1500, 2) * 0.25, 0.32)
    if dist:
        out = lp(out, 2600 * (1 - dist) + 300, 2)
    return fades(out * size, 0.0005, 0.4)


def skip_bounce(r, size=1.0):
    """a ground rocket striking the red earth and rising again: thud, a spray of dust, a light 'tk' (the stone on the
    pond)"""
    d = 0.6
    t = tt(d)
    n = len(t)
    nz = r.standard_normal(n)
    thud = np.sin(phase(85 * (1 + 0.6 * np.exp(-t / 0.008)))) * np.exp(-t / 0.05) + lp(nz, 400, 2) * np.exp(-t / 0.02) * 1.2
    dust = bp(colored(n, r, 0.5), 700, 5000, 1) * np.clip(t / 0.01, 0, 1) * np.exp(-t / 0.16) * 0.55
    grit = pops(d, r, 600 * np.exp(-t / 0.1) + 2, np.exp(-t / 0.15), (1500, 6000), 0.0005).mean(0) * 0.35
    tk = np.sin(phase(900 * (1 + 0.4 * np.clip(t / 0.04, 0, 1)))) * np.exp(-t / 0.02) * 0.2
    return fades((thud + dust + grit + tk) * size, 0.0003, 0.1)


def skip(dur, r, rel_bounces):
    """the ground rocket SKIPPING like a stone on a pond: its hiss coming at the lens, a thud + dust at each bounce,
    a skid at the end"""
    out = np.zeros((2, ns(dur + 0.6)))
    hiss = rocket_scream(dur, r, rise=0.4, whistle=0.6, rip_g=1.0, ignite=0, dist=0.15, pan0=-0.45, pan1=0.5, doppler=0.5, tail=0.15)
    _put(out, hiss * 0.55, 0.0)
    for k, tb in enumerate(rel_bounces):
        _put(out, skip_bounce(r, 1.0 - 0.13 * k), tb, -0.3 + 0.22 * k)
    ts = tt(0.16)
    sk = bp(colored(len(ts), r, 0.5), 500, 4000, 1) * np.clip(ts / 0.02, 0, 1) * np.clip((0.16 - ts) / 0.08, 0, 1) * 0.4
    _put(out, sk, rel_bounces[-1] + 0.02, 0.4)
    return out


def battle_air(dur, r):
    """the battle bed: musket crackle, far guns, smoke wind, far shouts (no screams)"""
    n = ns(dur)
    t = np.arange(n) / SR
    out = breeze(dur, r, 0.5, 0.35, 900)
    e = 0.6 + 0.4 * np.abs(smooth_noise(n, r, 0.8))
    out += lp(pops(dur, r, 9 * e + 1, e, (600, 3500), 0.002), 3500, 2) * 0.5
    out += murmur(dur, r, 10, 0.0, 1300, 0.6)
    tm = r.uniform(0.5, 1.5)
    while tm < dur - 1:
        _put(out, cannon(r, 0.35, 0.85), tm, r.uniform(-0.8, 0.8))
        tm += r.uniform(1.6, 3.0)
    return out


def whizz(r, dur=0.95):
    """a rocket whizzing over the square: rip + whistle with a doppler drop, panning across"""
    p0 = r.choice([-0.9, 0.9])
    return rocket_scream(dur, r, rise=0.3, whistle=0.9, rip_g=0.8, ignite=0, dist=0.3, pan0=p0, pan1=-p0 * 0.8, doppler=0.9, tail=0.3, att=0.15)


def whizzes(r, rel_times):
    out = np.zeros((2, ns(rel_times[-1] + 1.2)))
    for k, tm in enumerate(rel_times):
        _put(out, whizz(r, r.uniform(0.8, 1.1)) * r.uniform(0.6, 1.0), tm)
    return out


def square_tense(dur, r):
    """inside the square: rattling kit, a nervous murmur, a horse stamping"""
    out = pan(rattle(dur, r, 10, None, True) * 0.25, -0.3)
    out += murmur(dur, r, 7, 0.0, 1500, 0.5)
    tm = r.uniform(0.3, 0.8)
    while tm < dur:
        t = tt(0.12)
        y = bp(r.standard_normal(len(t)), 250, 2000, 1) * np.exp(-t / 0.015) + np.sin(phase(np.full(len(t), 150.0))) * np.exp(-t / 0.02) * 0.5
        _put(out, y * 0.25, tm, 0.6)
        tm += r.uniform(0.5, 1.1)
    return out


def blast(r, size=1.0):
    """a cartoon BLAST (an ammunition cart): crack, a deep boom, a rough fireball roar, wood splinters. -> stereo"""
    d = 3.0
    t = tt(d)
    n = len(t)
    nz = r.standard_normal(n)
    crack = hp(nz, 1500) * np.exp(-t / 0.003) * 1.6 + bp(nz, 400, 6000, 1) * np.exp(-t / 0.025) * 1.0
    boom = np.sin(phase(42 * (1 + 1.1 * np.exp(-t / 0.025)))) * np.exp(-t / 0.5) * 1.4 + lp(nz, 160, 2) * np.exp(-t / 0.3) * 1.8
    re = np.clip(t / 0.08, 0, 1) ** 1.5 * np.exp(-t / 0.7)
    m = np.abs(lp(r.standard_normal(n), 40, 2))
    m /= np.std(m) + 1e-9
    roar = bp(colored(n, r, 1.0), 120, 1800, 1)
    roar = roar / (np.std(roar) + 1e-9) * re * (0.6 + 0.4 * m) * 0.9
    spl = pops(d, r, 900 * np.exp(-t / 0.25) + 3, np.exp(-t / 0.4), (900, 5000), 0.001).mean(0) * 0.6
    y = crack + boom + roar + spl
    out = widen(y, r, 17, 0.9)
    return fades(out * size, 0.0003, 0.5)


def tumbril_blasts(r, rel_times):
    """the TWO tumbril blasts ~0.30 s apart (cart 1 louder, cart 2 a little further)"""
    out = np.zeros((2, ns(rel_times[-1] + 3.2)))
    for k, tb in enumerate(rel_times):
        x = blast(r, 1.0 if k == 0 else 0.85)
        _put(out, x * (1.0 if k == 0 else 0.8), tb)
    return out


def debris(dur, r):
    """debris rains down after the blasts: the lid clatters, a wheel lands, rolls and falls over, round-shot thuds,
    splinters patter, smoke"""
    out = np.zeros((2, ns(dur + 0.8)))
    for k, tm in enumerate([0.25, 0.4, 0.52]):
        f0 = r.uniform(180, 260)
        y = modal(0.4, [(f0, 1.0, .08), (f0 * 2.3, .6, .05), (f0 * 4.1, .35, .03)], r) + bp(r.standard_normal(ns(0.4)), 300, 3000, 1) * np.exp(-tt(0.4) / 0.01) * 0.6
        _put(out, _n(y) * (0.9 - 0.2 * k), tm, -0.4)
    tm, gap = 0.5, 0.11
    for k in range(9):
        t = tt(0.2)
        y = np.sin(phase(np.full(len(t), 95.0 * r.uniform(0.9, 1.1)))) * np.exp(-t / 0.04) + lp(r.standard_normal(len(t)), 600, 2) * np.exp(-t / 0.015) * 0.7
        _put(out, y * (0.55 - 0.04 * k), tm, 0.3)
        tm += gap
        gap *= 1.18
    for k, tm in enumerate([0.35, 0.62, 0.84, 1.05]):
        t = tt(0.5)
        y = np.sin(phase(62 * (1 + 0.5 * np.exp(-t / 0.01)))) * np.exp(-t / 0.08) + lp(r.standard_normal(len(t)), 300, 2) * np.exp(-t / 0.03)
        _put(out, _n(y) * 0.7 * (1 - 0.12 * k), tm, r.uniform(-0.6, 0.6))
    n = ns(dur)
    t = np.arange(n) / SR
    e = np.exp(-t / (dur * 0.5))
    out[:, :n] += pops(dur, r, 120 * e + 2, e, (800, 4500), 0.0008) * 0.3
    out[:, :n] += breeze(dur, r, 0.6, 0.6, 700) * e[None, :] * 0.6
    return out


def after_air(dur, r):
    """after the blast: smoke drifting, crackling embers, a far gun, the square murmuring"""
    out = breeze(dur, r, 0.45, 0.3, 800)
    out += crackle(dur, r, 0.08)
    out += murmur(dur, r, 7, 0.0, 1300, 0.45)
    if dur > 2:
        _put(out, cannon(r, 0.3, 0.9), r.uniform(0.8, dur - 1.5), 0.7)
    return out


def nail_bite(dur, r):
    """Baillie bites his nails: tiny nibble clicks in little bursts (very soft)"""
    out = np.zeros((2, ns(dur + 0.2)))
    tm = 0.05
    while tm < dur:
        for j in range(int(r.integers(2, 4))):
            t = tt(0.02)
            y = hp(r.standard_normal(len(t)), 2500) * np.exp(-t / 0.0015)
            _put(out, y * r.uniform(0.4, 0.9), tm + j * r.uniform(0.06, 0.09), 0.2)
        tm += r.uniform(0.3, 0.5)
    return out


def swish(dur, r, level=1.0):
    """a soft quick camera move: an airy swish into the hold"""
    return whip(dur, r, 300, 2400, 0.75, 0.2, level)


def whiteout(dur, r):
    """the smoke fades to white: a soft airy swell up into the cut"""
    y = whoosh(dur + 0.05, r, dur, 400, 3000, 1.2, 0.05, 0.3)
    return widen(y, r, 13, 1.0)


# ---------------------------------------------------------------- the chart, the kitchen, iron
def room_tone(dur, r, level=1.0, bright=1500):
    """a quiet interior: soft room air"""
    n = ns(dur)
    out = np.zeros((2, n))
    for ch in range(2):
        out[ch] = lp(colored(n, r, 1.2), bright, 2) * 0.25 * level
    return out


def paper_creak(dur, r):
    """a paper tube swelling under pressure: paper creaks and crackles, the tension rising"""
    n = ns(dur)
    t = np.arange(n) / SR
    u = np.clip(t / max(dur, 0.05), 0, 1)
    cr = pops(dur, r, 30 + 220 * u ** 1.5, 0.3 + 0.7 * u, (1500, 6000), 0.0007) * 0.35
    st_ = creak(dur, r, 25, 70, [(420, 6, 1.0), (980, 8, 0.7), (2100, 9, 0.4)], [(0, 0), (0.3, 0.5), (1, 1)], 0.3, 0.15) * 0.5
    rs = bp(colored(n, r, 0.4), 1200, 6500, 1) * (0.2 + 0.8 * u) * 0.12 * (0.5 + 0.5 * np.abs(smooth_noise(n, r, 18)))
    return cr + widen(st_ + rs, r, 6, 0.6)


def pfft(r, sad=1.0, flop_at=0.55):
    """a paper tube splitting: a 'pfft' (a soft air burst), a sad little droop, a quick tear, then it flops. -> stereo"""
    d = flop_at + 0.5
    out = np.zeros((2, ns(d)))
    t = tt(0.6)
    nz = r.standard_normal(len(t))
    air = bp(nz, 250, 2600, 1) * np.clip(t / 0.004, 0, 1) * np.exp(-t / 0.07) * 1.1
    fall = np.sin(phase(700 * (320 / 700) ** np.clip(t / 0.25, 0, 1))) * np.clip(t / 0.01, 0, 1) * np.exp(-t / 0.12) * 0.25 * sad
    _put(out, air + fall, 0.0, 0.0)
    te = tt(0.25)
    _put(out, pops(0.25, r, 1500 * np.exp(-te / 0.05) + 5, np.exp(-te / 0.06), (1500, 7000), 0.0006) * 0.6, 0.0)
    if flop_at:
        _put(out, pat(r, "paper", 0.6), flop_at, 0.3)
    return out


def shape_match(dur, centre, r):
    """THE shape match: a hollow iron tube 'tunk' rings into the cooker lid's click and a soft steam hiss"""
    out = np.zeros((2, ns(dur + 0.8)))
    f0 = 410.0
    tunk = modal(1.0, [(f0, 1.0, .45), (f0 * 2.75, .55, .25), (f0 * 5.4, .3, .12)], r)
    _put(out, _n(tunk) * 0.6, 0.0, 0.0)
    _put(out, widen(whoosh(centre + 0.2, r, centre, 500, 2600, 1.0, 0.15, 0.25), r, 9, 0.8) * 0.4, 0.0)
    cl = modal(0.2, [(2300, 1.0, .03), (3700, .5, .02)], r) + hp(r.standard_normal(ns(0.2)), 3000) * np.exp(-tt(0.2) / 0.001) * 0.5
    _put(out, _n(cl) * 0.5, centre + 0.02, 0.05)
    n = ns(dur - centre + 0.5)
    t = np.arange(n) / SR
    st_ = hp(colored(n, r, 0.1), 2500, 2) * np.clip(t / 0.2, 0, 1) * np.clip((n / SR - t) / 0.3, 0, 1) * 0.15
    _put(out, widen(st_, r, 5, 0.6), centre)
    return out


def kitchen_air(dur, r):
    """a modern Indian kitchen: the gas ring's blue roar, the cooker's low boil, a ceiling fan, a far street"""
    n = ns(dur)
    t = np.arange(n) / SR
    out = np.zeros((2, n))
    gas = bp(colored(n, r, 0.8), 150, 1200, 1) * (0.85 + 0.15 * smooth_noise(n, r, 6)) * 0.35
    out += np.stack([gas, gas * 0.9])
    out += pan(lp(bubbles(dur, r, 14, 120, 420, (0.01, 0.04)), 1200, 2) * 0.25, -0.2)
    fan = lp(colored(n, r, 1.0), 900, 2) * (0.75 + 0.25 * np.sin(TAU * 4.2 * t)) * 0.12
    out += widen(fan, r, 13, 1.0)
    out += murmur(dur, r, 5, 0.3, 1100, 0.25)
    return out


def cooker_whistle(dur, r, scream=1.0):
    """the PRESSURE-COOKER WHISTLE: the weight jiggles ('chk-chk'), lifts, and the steam SCREAMS through the film's
    whistle core (the SAME f0 -> f1 glide as the Mysore rocket, faster, with the rattling weight's flutter), then the
    weight drops back ('clack') with a last hiss. The event time = the scream onset. -> (stereo, anchor)"""
    pre = 0.16
    out = np.zeros((2, ns(pre + dur + 0.45)))
    for k, tk in enumerate([0.0, 0.05, 0.09, 0.12, 0.145]):
        _put(out, clink(r, 2600 * r.uniform(0.9, 1.1), 0.05, 0.7) * (0.25 + 0.06 * k), tk, 0.05)
    m = ns(dur)
    tm = np.arange(m) / SR
    f = rise_curve(m, 0.16, WHISTLE_F0, WHISTLE_F1) * (1 + 0.012 * np.sin(TAU * 23 * tm))
    w = whistle_core(f, r, 0.022, 23.0, 0.5)
    env = np.clip(tm / 0.03, 0, 1) * np.clip((dur - tm) / 0.12, 0, 1)
    nz = r.standard_normal(m)
    steam = hp(colored(m, r, 0.1), 2500, 2) * (0.25 + 0.75 * np.clip(tm / 0.08, 0, 1)) * 0.45
    rat = (0.5 + 0.5 * np.sin(TAU * 23 * tm)) ** 4 * bp(nz, 2000, 6000, 1) * 0.2
    y = (w * 0.8 + steam + rat) * env * scream
    _put(out, widen(y, r, 4, 0.5), pre)
    td = tt(0.3)
    clack = _n(modal(0.3, [(1900, 1.0, .04), (3100, .5, .025)], r)) * 0.4 + lp(r.standard_normal(len(td)), 800, 2) * np.exp(-td / 0.012) * 0.4
    _put(out, clack, pre + dur - 0.02, 0.05)
    th = tt(0.35)
    _put(out, widen(hp(colored(len(th), r, 0.1), 3000, 2) * np.exp(-th / 0.12) * 0.25, r, 4, 0.5), pre + dur)
    return out, pre


def cooker_whistles(r, rel_times, durs=(0.5, 0.45, 0.5)):
    out = np.zeros((2, ns(rel_times[-1] + max(durs) + 0.8)))
    anchor = 0.16
    for k, tm in enumerate(rel_times):
        x, a = cooker_whistle(durs[min(k, len(durs) - 1)], r, (0.95, 1.0, 0.8)[min(k, 2)])
        _put(out, x, tm - a + anchor)
    return out, anchor


def paper_cooker_puff(r):
    """the paper cooker bursts: a sad 'pfft', a deflating 'fwoomp', paper scraps fluttering down. -> stereo"""
    out = np.zeros((2, ns(1.8)))
    _put(out, pfft(r, 1.3, 0.0), 0.0)
    t = tt(0.5)
    fw = lp(r.standard_normal(len(t)), 500, 2) * np.clip(t / 0.03, 0, 1) * np.exp(-t / 0.12) * 0.6
    _put(out, fw, 0.02, -0.1)
    _put(out, paper_flutter(1.3, r, 0.9) * 0.8, 0.12)
    return out


def iron_clang(r):
    """the IRON case: a dull heavy 'clong' (iron pipe modes, no shine) + a thud"""
    d = 1.4
    t = tt(d)
    md = []
    for f, a, tau in [(370, 1.0, .5), (1020, .7, .32), (1960, .45, .2), (3190, .25, .12), (4600, .12, .07)]:
        md += [(f * r.uniform(.995, 1.005), a, tau), (f * 1.004, .6 * a, tau * 0.9)]
    ring = _n(modal(d, md, r, att=0.0003))
    nz = r.standard_normal(len(t))
    thud = lp(nz, 600, 2) * np.exp(-t / 0.02) + np.sin(phase(140 * (1 + 0.4 * np.exp(-t / 0.008)))) * np.exp(-t / 0.05) * 0.6
    return fades(lp(ring * 0.8 + thud, 5000, 2), 0.0, 0.2)


def gauge(dur, r):
    """the gauge needle swings into the red: a ratcheting tick-tick-tick, accelerating, and a little ping at the stop"""
    out = np.zeros((2, ns(dur + 0.8)))
    tm, gap = 0.0, 0.07
    while tm < dur - 0.02:
        _put(out, block(r, 3200, 0.25) * 0.3, tm, 0.3)
        tm += gap
        gap = max(0.03, gap * 0.9)
    _put(out, _n(modal(0.7, [(3150, 1.0, .3), (3150 * 2.7, .3, .1)], r)) * 0.35, dur, 0.3)
    return out


def block(r, f, vel):
    return I.block(f, vel, r)


# ---------------------------------------------------------------- Seringapatam, the sea, Woolwich
def river_air(dur, r):
    """Seringapatam: the Kaveri flowing past the island fort, evening birds, far soldiers"""
    n = ns(dur)
    out = breeze(dur, r, 0.4, 0.2, 800)
    water = lp(colored(n, r, 1.0), 900, 2) * (0.8 + 0.2 * smooth_noise(n, r, 2)) * 0.3
    out += widen(water, r, 11, 1.0)
    out += pan(lp(bubbles(dur, r, 8, 250, 900, (0.01, 0.03)), 2500, 2) * 0.12, -0.3)
    out += pan(lp(bird_chirps(dur, r, 0.5, "blackbird"), 5000, 1) * 0.03, 0.5)
    out += murmur(dur, r, 5, 0.0, 1100, 0.3)
    return out


def crate_lid(r):
    """the pine crate's lid drops shut: a hollow wooden THUD + a lid rattle"""
    d = 0.7
    t = tt(d)
    y = modal(d, [(140, 1.0, .09), (310, .7, .06), (560, .5, .045), (950, .3, .03), (1500, .15, .02)], r, glide=0.04)
    y = _n(y) + lp(r.standard_normal(len(t)), 700, 2) * np.exp(-t / 0.015) * 0.9
    rt = np.zeros(len(t))
    for k, dt in enumerate([0.06, 0.1, 0.13]):
        x = modal(0.1, [(r.uniform(400, 700), 1.0, .015)], r)
        _place_mono(rt, x * (0.3 - 0.07 * k), dt)
    return fades(_n(y + rt), 0.0, 0.1)


def hammer_nail(r, big=1.0):
    """a hammer driving a nail into pine: steel on the nail head ('tink') + the wood 'tock'"""
    d = 0.6
    t = tt(d)
    tink = modal(d, [(3400, 0.6, 0.05), (5300, 0.4, 0.03), (8100, 0.2, 0.015)], r)
    wood = modal(d, [(380, 1.0, .05), (820, .7, .035), (1450, .4, .025)], r, glide=0.03)
    nz = r.standard_normal(len(t))
    hit = bp(nz, 500, 6000, 1) * np.exp(-t / 0.004) * 1.0
    return fades((tink * 0.7 + wood * 1.0 + hit) * big, 0.0, 0.08)


def hammers(r, rel_times):
    out = np.zeros((2, ns(rel_times[-1] + 0.7)))
    for k, tm in enumerate(rel_times):
        _put(out, _n(hammer_nail(r, 1.0)) * (0.8 + 0.2 * (k % 2)), tm, 0.35)
    return out


def wave_crash(r, size=1.0, dur=2.4):
    """a wave breaking: a rising rush, the crash, the foam fizz"""
    n = ns(dur)
    t = np.arange(n) / SR
    env = np.clip(t / 0.35, 0, 1) ** 2 * np.exp(-np.maximum(t - 0.35, 0) / 0.6)
    y = bp(colored(n, r, 1.0), 150, 4000, 1) * env + hp(colored(n, r, 0.2), 2500, 2) * env ** 1.5 * 0.3
    return widen(y * size, r, 13, 1.0)


def gull(r, calls=3):
    """a gull: 'kyow-kyow' calls (a rise-and-fall cry with a rough, nasal edge)"""
    out = np.zeros(ns(calls * 0.36 + 0.4))
    tm = 0.0
    for k in range(calls):
        L = r.uniform(0.22, 0.3)
        tl = tt(L)
        f0 = np.interp(tl, [0, L * 0.3, L], [1050, 1450, 850]) * r.uniform(0.95, 1.05)
        ph = phase(f0)
        y = sum((1.0 / kk ** 1.1) * np.sin(kk * ph + kk) for kk in range(1, 7)) * (1 + 0.3 * np.sin(TAU * 70 * tl))
        y *= np.sin(np.pi * tl / L) ** 0.7
        _place_mono(out, peq(y, 2500, 6, 1.0), tm)
        tm += L + r.uniform(0.06, 0.12)
    return lp(out, 6000, 2)


def sea_air(dur, r):
    """the Madras roads: surf on the beach, the open swell, wind, the Indiaman's timbers, gulls"""
    n = ns(dur)
    t = np.arange(n) / SR
    out = breeze(dur, r, 0.8, 0.35, 1200)
    sw = lp(colored(n, r, 1.5), 500, 2) * (0.6 + 0.4 * np.sin(TAU * 0.13 * t + r.uniform(0, TAU))) * 0.4
    out += widen(sw, r, 17, 1.0)
    tm = r.uniform(0.6, 1.2)
    while tm < dur:
        _put(out, wave_crash(r, 0.5), tm)
        tm += r.uniform(2.8, 4.0)
    tm = 0.4
    while tm < dur:
        _put(out, creak(0.5, r, 30, 55, TIMBER, None, 0.25, 0.05) * 0.18, tm, r.uniform(-0.5, 0.5))
        tm += r.uniform(1.0, 1.8)
    _put(out, lp(gull(r, 2), 5000, 1) * 0.05, min(0.5, dur * 0.3), 0.6)
    return out


def hoist(dur, r):
    """the crate hoisted aboard: rope through a block, the pulley creaking, the crate swinging, a soft landing knock"""
    out = np.zeros((2, ns(dur + 0.6)))
    n = ns(dur)
    t = np.arange(n) / SR
    c = creak(dur, r, 55, 95, [(650, 14, 1.0), (1500, 16, 0.6), (2900, 18, 0.3)], [(0, 0), (0.15, 1), (0.7, 0.8), (1, 0.2)], 0.15, 0.03)
    _put(out, c * 0.6, 0.0, 0.3)
    rope = bp(colored(n, r, 0.5), 500, 3000, 1) * (0.5 + 0.5 * np.abs(smooth_noise(n, r, 8))) * np.clip(t / 0.1, 0, 1) * np.clip((dur - t) / 0.2, 0, 1) * 0.25
    _put(out, rope, 0.0, 0.25)
    _put(out, creak(0.6, r, 25, 40, TIMBER, None, 0.3, 0.05) * 0.4, dur * 0.55, -0.2)
    return out


def lab_air(dur, r):
    """the Royal Laboratory: a whitewashed hall's air, far hammering, the Thames muffled outside"""
    n = ns(dur)
    out = room_tone(dur, r, 1.0, 1800)
    water = lp(colored(n, r, 1.2), 400, 2) * 0.15
    out += np.stack([water, water])
    tm = r.uniform(0.3, 0.8)
    while tm < dur:
        _put(out, lp(clink(r, r.uniform(1400, 2200), 0.2, 0.7), 3000, 2) * 0.08, tm, -0.6)
        tm += r.uniform(0.6, 0.9)
    return out


def lab_clinks(r, rel_times):
    out = np.zeros((2, ns(rel_times[-1] + 0.5)))
    for k, tm in enumerate(rel_times):
        for j in range(int(r.integers(1, 3))):
            _put(out, clink(r, r.uniform(1300, 3000), 0.18, 0.8) * r.uniform(0.4, 0.8), tm + j * r.uniform(0.05, 0.1), r.uniform(-0.5, 0.5))
    return out


def unwrap(dur, r):
    """cloth unwrapped from the Mysore tube: soft cloth folds sliding"""
    n = ns(dur)
    t = np.arange(n) / SR
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.2
    y = bp(colored(n, r, 0.8), 250, 3500, 1) * e * (0.6 + 0.4 * np.abs(smooth_noise(n, r, 9)))
    return widen(y, r, 7, 0.6)


def stencil(dur, r):
    """a painter stencilling 'CONGREVE ROCKET' on a crate: quick brush dabs through the stencil"""
    out = np.zeros((2, ns(dur + 0.3)))
    tm = 0.0
    while tm < dur:
        d = r.uniform(0.04, 0.07)
        t = tt(d)
        y = bp(r.standard_normal(len(t)), 1500, 7000, 1) * np.sin(np.pi * t / d) ** 0.7
        y += pops(d, r, 400, None, (2500, 8000), 0.0004).mean(0) * 0.4
        _put(out, y * r.uniform(0.5, 0.9), tm, 0.35)
        tm += r.uniform(0.14, 0.24)
    return out


# ---------------------------------------------------------------- Fort McHenry, the dawn flag, the stadium
def rain(dur, r, density=1.0):
    """heavy rain on water and decks: a dense hiss + droplets + a lower patter"""
    n = ns(dur)
    out = np.zeros((2, n))
    for ch in range(2):
        out[ch] = bp(colored(n, r, 0.3), 1500, 10000, 1) * 0.22 + lp(colored(n, r, 1.0), 700, 2) * 0.12
    out += pops(dur, r, 900 * density, None, (2500, 9000), 0.0005) * 0.22
    out += pops(dur, r, 220 * density, None, (700, 2600), 0.001) * 0.18
    return out


def storm_air(dur, r):
    """Fort McHenry, night storm: rain, gusting wind, waves slapping the hull"""
    out = rain(dur, r, 1.0)
    out += breeze(dur, r, 0.9, 0.5, 1100)
    tm = r.uniform(0.4, 1.0)
    while tm < dur:
        t = tt(0.6)
        y = lp(r.standard_normal(len(t)), 500, 2) * np.clip(t / 0.05, 0, 1) * np.exp(-t / 0.15)
        _put(out, y * 0.25, tm, r.uniform(-0.4, 0.4))
        tm += r.uniform(1.2, 2.0)
    return out


def thunder(r, dur=3.8, far=0.4):
    """thunder over the harbour: a crack (when near), then rolling peaks of low rumble"""
    n = ns(dur)
    t = np.arange(n) / SR
    env = np.zeros(n)
    for k in range(int(r.integers(3, 6))):
        tk = r.uniform(0.0, dur * 0.55)
        env += r.uniform(0.4, 1.0) * np.clip((t - tk) / 0.12, 0, 1) * np.exp(-np.maximum(t - tk, 0) / r.uniform(0.4, 0.9))
    env /= np.max(env) + 1e-9
    y = lp(colored(n, r, 2.0), 700 * (1 - 0.5 * far) + 150, 2) * env
    y += lp(r.standard_normal(n), 90, 2) * env * 0.5
    if far < 0.5:
        y[: ns(0.05)] += hp(r.standard_normal(ns(0.05)), 1000)[: ns(0.05)] * np.exp(-tt(0.05) / 0.01) * 0.6
    return widen(y, r, 19, 1.0)


def salvo_launch(r, dist=0.35, p0=-0.5):
    """one Congreve rocket leaving an Erebus scuttle: a port 'thunk', the ignition and the hiss arcing away"""
    out = np.zeros((2, ns(1.9)))
    t = tt(0.3)
    th = np.sin(phase(70 * (1 + 0.5 * np.exp(-t / 0.01)))) * np.exp(-t / 0.06) + lp(r.standard_normal(len(t)), 500, 2) * np.exp(-t / 0.02)
    _put(out, th * 0.5, 0.0, p0)
    _put(out, rocket_scream(1.6, r, rise=0.55, whistle=0.8, rip_g=1.0, ignite=0.8, dist=dist, pan0=p0, pan1=p0 + 0.9, doppler=0.6), 0.02)
    return out


def salvos(r, rel_times, dist=0.35):
    out = np.zeros((2, ns(rel_times[-1] + 2.0)))
    for k, tm in enumerate(rel_times):
        _put(out, salvo_launch(r, dist, -0.6 + 0.15 * k) * (0.8 + 0.2 * (k % 2)), tm)
    return out


def scribble(dur, r):
    """Key scribbles on the back of a letter: pencil strokes on paper"""
    out = np.zeros((2, ns(dur + 0.2)))
    tm = 0.0
    while tm < dur:
        d = r.uniform(0.06, 0.16)
        n = ns(d)
        t = np.arange(n) / SR
        y = bp(r.standard_normal(n), 1800, 7000, 1) * (0.6 + 0.4 * np.abs(lp(r.standard_normal(n), 60, 1)) * 3) * np.sin(np.pi * t / d) ** 0.6
        _put(out, peq(y, 2600, 4, 1.0) * r.uniform(0.5, 1.0), tm, 0.2)
        tm += d + r.uniform(0.02, 0.08)
    return out


def bay_air(dur, r):
    """dawn after the storm: calm water lapping, a light wind, drips, a far bird"""
    n = ns(dur)
    out = breeze(dur, r, 0.4, 0.2, 900)
    out += pan(lp(bubbles(dur, r, 6, 180, 600, (0.01, 0.04)), 1500, 2) * 0.2, -0.2)
    out += pan(lp(bubbles(dur, r, 3, 1200, 2600, (0.004, 0.01)), 4000, 1) * 0.08, 0.4)
    out += pan(lp(bird_chirps(dur, r, 0.4, "blackbird"), 5000, 1) * 0.025, 0.5)
    return out


def stadium_crowd(dur, r, hush0, hush1, swell0, voices=18):
    """a huge stadium crowd: a murmur of many voices + a roar band; it HUSHES between hush0 and hush1 (relative s,
    down ~16 dB) and swells again from swell0. -> stereo"""
    n = ns(dur)
    t = np.arange(n) / SR
    out = murmur(dur, r, voices, 0.25, 2200, 1.0)
    roar = np.stack([bp(colored(n, r, 0.6), 250, 2600, 1), bp(colored(n, r, 0.6), 250, 2600, 1)]) * 0.18
    out += roar * (0.7 + 0.3 * smooth_noise(n, r, 0.6))[None, :]
    g = np.interp(t, [0, hush0, hush1, swell0, swell0 + 1.2, dur], [1.0, 1.0, 0.16, 0.16, 0.8, 0.8])
    return out * g[None, :]


def pyro_shot(r, rise=1.0):
    """a stadium pyro rocket: a mortar 'thoomp', a crackling rising fizz, then a crack + glittering crackle up high.
    -> stereo"""
    out = np.zeros((2, ns(rise + 2.4)))
    t = tt(0.4)
    th = np.sin(phase(75 * (1 + 0.6 * np.exp(-t / 0.01)))) * np.exp(-t / 0.07) + lp(r.standard_normal(len(t)), 400, 2) * np.exp(-t / 0.02)
    p = r.uniform(-0.7, 0.7)
    _put(out, th * 0.6, 0.0, p)
    m = ns(rise)
    tm = np.arange(m) / SR
    e = np.clip(tm / 0.05, 0, 1) * (1 - 0.5 * tm / rise)
    fz = pops(rise, r, 500 * e + 10, e, (2500, 8000), 0.0005) * 0.35
    _put(out, fz, 0.02)
    tb = tt(2.0)
    bnz = r.standard_normal(len(tb))
    burst = hp(bnz, 1200) * np.exp(-tb / 0.004) * 1.0 + lp(bnz, 300, 2) * np.exp(-tb / 0.08) * 0.8
    _put(out, widen(burst, r, 13, 1.0) * 0.7, rise)
    e2 = np.exp(-tb / 0.6)
    _put(out, pops(2.0, r, 700 * e2 + 5, e2, (2000, 9000), 0.0005) * 0.45, rise + 0.03)
    return out


def pyros(r, rel_times, rise=1.0):
    out = np.zeros((2, ns(rel_times[-1] + rise + 2.6)))
    for k, tm in enumerate(rel_times):
        _put(out, pyro_shot(r, rise * r.uniform(0.85, 1.1)) * r.uniform(0.7, 1.0), tm)
    return out


def morph_rocket(dur, centre, r):
    """one trail rises... and TURNS INTO a Mysore iron rocket: the pyro fizz for `centre` s, a soft 'whoomp' flash,
    then the Mysore rocket's rip + the rising whistle (the rhyme, one last time). -> stereo"""
    out = np.zeros((2, ns(dur + 0.6)))
    m = ns(centre)
    tm = np.arange(m) / SR
    e = np.clip(tm / 0.05, 0, 1)
    _put(out, pops(centre, r, 500 * e + 10, e, (2500, 8000), 0.0005) * 0.3, 0.0)
    _put(out, ignition(r, 0.8) * 0.7, centre - 0.02, 0.0)
    _put(out, rocket_scream(dur - centre, r, rise=0.75, whistle=1.0, rip_g=0.85, ignite=0, dist=0.15, pan0=-0.1, pan1=0.25, tail=0.4), centre)
    return out


def far_rocket(dur, r):
    """the trail Hyder looks up at: ONE distant rocket whistle, rising and fading before the last word"""
    x = rocket_scream(dur, r, rise=dur * 0.55, whistle=1.0, rip_g=0.35, ignite=0, dist=0.8, pan0=0.35, pan1=0.6, tail=dur * 0.45, att=0.3)
    return x


# =====================================================================================================================
# PHASE 2 generators (the merged scenes: the hook's launch, the pens, the two skippers, the hat, the velvet case, the
# bombs bursting in air, the stadium pyro)
# =====================================================================================================================
def hook_launch(dur, r):
    """THE hook LAUNCH on 'lit': the ignition, the ripping hiss and the RISING WHISTLE (the film's first: the cooker
    will whistle the same glide), then the rocket flies off over the plain: farther, duller, quieter, panning away"""
    n = ns(dur)
    t = np.arange(n) / SR
    x = rocket_scream(dur, r, rise=0.75, whistle=1.0, rip_g=1.0, ignite=1.2, dist=0.0, pan0=0.0, pan1=-0.55, tail=0.6, att=0.03)
    u = np.clip(t / dur, 0, 1)
    far = np.exp(-u * 2.6) * (1 - 0.35 * u)
    x = x * far[None, :]
    near, farv = lp(x, 9000, 2), lp(x, 1800, 2)
    k = np.clip((t - 0.6) / max(dur - 0.6, 0.1), 0, 1)[None, :]
    return near * (1 - k) + farv * k


def paddy_land(r):
    """the rocket comes down far off in the empty paddy: a soft wet thump and a little splash of mud, far away"""
    d = 0.9
    t = tt(d)
    nz = r.standard_normal(len(t))
    th = np.sin(phase(70 * (1 + 0.5 * np.exp(-t / 0.012)))) * np.exp(-t / 0.08) + lp(nz, 350, 2) * np.exp(-t / 0.03)
    sp = bp(nz, 600, 3000, 1) * np.clip(t / 0.01, 0, 1) * np.exp(-t / 0.09) * 0.45
    fz = pops(d, r, 120 * np.exp(-t / 0.2) + 1, np.exp(-t / 0.3), (1500, 5000), 0.0006).mean(0) * 0.2
    return fades(lp(_n(th + sp + fz), 2400, 2), 0.0, 0.2)


def pen_strokes(dur, r, rate=1.35, reed=True, level=1.0):
    """a reed pen (qalam) writing: line by line at `rate` lines/s (each line: scratchy strokes for ~75 % of the cycle,
    then the lift back to the margin); reed = a softer, fibrous scratch than Key's steel-nibbed pencil. -> stereo"""
    out = np.zeros((2, ns(dur + 0.3)))
    per = 1.0 / max(rate, 0.1)
    t0 = 0.0
    while t0 < dur:
        tm = t0 + r.uniform(0.02, 0.06)
        end = min(t0 + per * 0.75, dur)
        while tm < end:
            d = r.uniform(0.05, 0.12)
            n = ns(d)
            tl = np.arange(n) / SR
            y = bp(r.standard_normal(n), 1400 if reed else 1800, 6000 if reed else 7500, 1)
            y *= (0.6 + 0.4 * np.abs(lp(r.standard_normal(n), 70, 1)) * 3) * np.sin(np.pi * tl / d) ** 0.6
            if reed:
                y += pops(d, r, 90, None, (1800, 5000), 0.0005).mean(0) * 0.6
            _put(out, peq(y, 2400, 4, 1.0) * r.uniform(0.5, 1.0) * level, tm, 0.15)
            tm += d + r.uniform(0.01, 0.05)
        t0 += per
    return out


def hero_land(r):
    """the hero rocket strikes the ground: a heavy thud, a spray of red dust, its fizz dying"""
    out = np.zeros((2, ns(1.2)))
    _put(out, skip_bounce(r, 1.3), 0.0, 0.1)
    t = tt(0.25)
    _put(out, np.sin(phase(55 * (1 + 0.6 * np.exp(-t / 0.01)))) * np.exp(-t / 0.07) * 0.8, 0.0, 0.0)
    _put(out, sad_fizzle(0.9, r) * 0.35, 0.05)
    return out


def skipper(dur, r, rel_bounces, pass_rel=None):
    """a ground rocket SKIPPING like a stone on a pond: its hiss bounding in (a doppler pass at pass_rel), a thud + red
    dust at each bounce, and where the last one strikes it fizzles out (no skid)"""
    out = np.zeros((2, ns(dur + 1.0)))
    pr = pass_rel if pass_rel is not None else dur * 0.9
    dop = float(np.clip(pr / max(dur, 0.1), 0.3, 0.95))
    hiss = rocket_scream(max(dur, 0.3), r, rise=0.35, whistle=0.6, rip_g=1.0, ignite=0.6, dist=0.15, pan0=-0.45, pan1=0.5,
                         doppler=0.6, tail=0.12)
    n = hiss.shape[1]
    t = np.arange(n) / SR
    near = np.exp(-0.5 * ((t - pr) / 0.35) ** 2)
    _put(out, hiss * (0.45 + 0.55 * near)[None, :] * (0.7 + 0.3 * dop), 0.0)
    for k, tb in enumerate(rel_bounces):
        _put(out, skip_bounce(r, 1.0 - 0.12 * k), tb, -0.3 + 0.25 * k)
    _put(out, sad_fizzle(0.7, r) * 0.4, rel_bounces[-1] + 0.03)
    return out


def hat_pop(r):
    """the gunner's hat pops off in the blast: a cartoon 'pop', a felt flap, the hat spinning away"""
    out = np.zeros((2, ns(0.8)))
    L = 0.07
    tl = tt(L)
    _put(out, np.sin(phase(380 * (1100 / 380) ** (tl / L))) * np.sin(np.pi * tl / L) ** 0.6 * 0.8, 0.0, 0.3)
    t = tt(0.05)
    _put(out, bp(r.standard_normal(len(t)), 700, 4000, 1) * np.exp(-t / 0.006) * 0.6, 0.0, 0.3)
    _put(out, cloth_flutter(0.45, r, 11.0, 1, 0.2, 0.15) * 0.5, 0.05)
    return out


def velvet_lift(r):
    """Congreve lifts the Mysore tube out of its velvet case: the small lid hinge, a soft cloth slide, the iron tube
    knocking the case as it clears, a breath of air"""
    out = np.zeros((2, ns(1.3)))
    _put(out, creak(0.3, r, 120, 220, SMALLMETAL, [(0, 0), (0.3, 1), (1, 0)], 0.1, 0.02, 0.7) * 0.25, 0.0, -0.2)
    _put(out, unwrap(0.45, r) * 0.7, 0.12)
    f0 = 410.0
    tunk = modal(0.8, [(f0, 1.0, .3), (f0 * 2.75, .5, .15), (f0 * 5.4, .25, .07)], r)
    _put(out, _n(tunk) * 0.35, 0.42, -0.1)
    _put(out, widen(whoosh(0.5, r, 0.3, 300, 1800, 1.0, 0.15, 0.1), r, 9, 0.6) * 0.25, 0.4)
    return out


def falling_whistle(dur, r, f0=2300.0, f1=900.0, dist=0.6):
    """a shell coming down over the fort: the classic falling whistle (pitch sinking as it drops), far away"""
    n = ns(dur)
    t = np.arange(n) / SR
    u = np.clip(t / dur, 0, 1)
    f = f0 * (f1 / f0) ** (u ** 1.6)
    w = whistle_core(f, r, 0.02, 9.0, 0.5)
    h = rip(n, r, 0.6, 900, 6000) * 0.12
    env = np.clip(t / 0.4, 0, 1) * (0.3 + 0.7 * u ** 1.5) * np.clip((dur - t) / 0.05, 0, 1)
    y = (w * 0.6 + h) * env
    out = _pan_curve(y, np.linspace(0.3, -0.1, n))
    return lp(out, 8000 * (1 - 0.6 * dist) + 800, 2)


def airburst(r, size=1.0):
    """'the bombs bursting in air': a far air-burst over the fort: a sharp crack, a deep rolling BOOM, a crackling
    scatter, a long tail off the clouds. -> stereo"""
    d = 3.5
    t = tt(d)
    n = len(t)
    nz = r.standard_normal(n)
    crack = hp(nz, 900) * np.exp(-t / 0.006) * 0.9 + bp(nz, 300, 3500, 1) * np.exp(-t / 0.03) * 0.8
    boom = np.sin(phase(38 * (1 + 0.8 * np.exp(-t / 0.04)))) * np.exp(-t / 0.7) * 1.4 + lp(nz, 140, 2) * np.exp(-t / 0.5) * 1.8
    roll = lp(colored(n, r, 2.0), 260, 2) * np.clip(t / 0.08, 0, 1) * np.exp(-t / 1.2) * 1.0
    e = np.exp(-np.maximum(t - 0.05, 0) / 0.6) * (t > 0.05)
    out = widen(crack + boom + roll, r, 21, 1.0)
    out += pops(d, r, 260 * e + 2, e, (1200, 6000), 0.0008) * 0.3
    return fades(lp(out, 7000, 2) * size, 0.0005, 0.6)


def airbursts(r, rel_times):
    out = np.zeros((2, ns(rel_times[-1] + 3.8)))
    for k, tm in enumerate(rel_times):
        _put(out, airburst(r, 1.0 if k == 0 else 0.85), tm)
    return out


def pyro_burst(r, size=1.0):
    """a pyro shell's red burst up high: a crack + a soft pop, a glittering crackle falling away. -> stereo"""
    out = np.zeros((2, ns(2.2)))
    tb = tt(2.0)
    bnz = r.standard_normal(len(tb))
    burst = hp(bnz, 1200) * np.exp(-tb / 0.004) * 0.8 + lp(bnz, 280, 2) * np.exp(-tb / 0.07) * 0.6
    _put(out, widen(burst, r, 13, 1.0) * 0.7 * size, 0.0)
    e2 = np.exp(-tb / 0.55)
    _put(out, pops(2.0, r, 600 * e2 + 5, e2, (2200, 9000), 0.0005) * 0.4 * size, 0.03)
    return out


def near_comets(r, rel_times, burst_after=1.25, rise=1.15):
    """the near pyro comets on 'the rockets' red glare': each a launch thump + a crackling rising fizz, a red burst
    `burst_after` s later"""
    out = np.zeros((2, ns(rel_times[-1] + burst_after + 2.4)))
    for k, tm in enumerate(rel_times):
        p = float(np.clip(-0.7 + 0.3 * k, -0.8, 0.8))
        t = tt(0.35)
        th = np.sin(phase(80 * (1 + 0.6 * np.exp(-t / 0.01)))) * np.exp(-t / 0.06) + lp(r.standard_normal(len(t)), 400, 2) * np.exp(-t / 0.02)
        _put(out, th * 0.2, tm, p)
        m = ns(rise)
        tl = np.arange(m) / SR
        e = np.clip(tl / 0.05, 0, 1) * (1 - 0.5 * tl / rise)
        _put(out, pops(rise, r, 450 * e + 10, e, (2500, 8000), 0.0005) * 0.3, tm + 0.02)
        _put(out, pyro_burst(r, 0.85), tm + burst_after)
    return out


def pyro_bed(dur, r, density=8.0):
    """the set-wide stadium pyro along the barrier and the field: far launch thumps, crackling fizzes, far bursts and
    glitter, as one texture (it must not cover the words or the anthem quote)"""
    out = np.zeros((2, ns(dur + 1.0)))
    n = ns(dur)
    t = np.arange(n) / SR
    e = np.clip(t / 0.6, 0, 1)
    out[:, :n] += pops(dur, r, 120 * e * density / 8 + 2, e, (1800, 7500), 0.0006) * 0.18
    tm = r.uniform(0.0, 0.2)
    while tm < dur - 0.2:
        if r.uniform() < 0.5:
            t2 = tt(0.25)
            th = lp(r.standard_normal(len(t2)), 300, 2) * np.exp(-t2 / 0.03)
            _put(out, th * 0.25, tm, r.uniform(-0.9, 0.9))
        else:
            _put(out, lp(pyro_burst(r, 0.5), 5000, 2), tm)
        tm += r.exponential(1.0 / max(density * 0.6, 0.5))
    return out




# ---------------- birds kept from the Tughlaq kit ----------------
def crow_caw(r, calls=2):
    """house crow 'kaa-kaa' outside the window: harsh nasal formant voice"""
    out = np.zeros(ns(calls * 0.45 + 0.3))
    for k in range(calls):
        d = r.uniform(0.25, 0.32)
        n = ns(d)
        tl = np.arange(n) / SR
        f0 = 420 * _track(n, [(0, 1.0), (d * 0.3, 1.12), (d, 0.85)], tl) * (1 + 0.04 * np.sin(TAU * 35 * tl))
        forms = np.tile(np.array([1100.0, 1700.0, 2900.0, 3900.0]), (n, 1))
        amp = np.clip(tl / 0.02, 0, 1) * np.clip((d - tl) / 0.05, 0, 1)
        _place_mono(out, vox(f0, forms, amp, r, 1.0, tilt=0.7, breath=0.4, fmax=6000, jitter=0.04), k * 0.42)
    return out

def parakeets(r, calls=4):
    """rose-ringed parakeets flying over: harsh 'kee-ak' screeches moving across"""
    out = np.zeros((2, ns(calls * 0.25 + 0.6)))
    for k in range(calls):
        d = r.uniform(0.09, 0.14)
        tl = tt(d)
        f = r.uniform(3000, 3600) * (1 + 0.25 * np.sin(np.pi * tl / d))
        y = (np.sin(phase(f)) + 0.6 * np.sin(2 * phase(f) + 1) + 0.3 * np.sin(3 * phase(f))) * np.sin(np.pi * tl / d) ** 0.7
        y *= 1 + 0.5 * np.sin(TAU * 140 * tl)
        _put(out, y * r.uniform(0.5, 1.0), k * r.uniform(0.15, 0.25), -0.8 + 1.6 * k / max(calls - 1, 1))
    return lp(out, 7000, 1)

def peacock(r):
    """a distant peacock 'may-AWE' across the plain at dusk"""
    out = np.zeros(ns(1.1))
    for (t0, d, f0, f1, a) in [(0.0, 0.16, 600, 820, 0.6), (0.2, 0.42, 1150, 760, 1.0)]:
        n = ns(d)
        tl = np.arange(n) / SR
        f = np.linspace(f0, f1, n) * (1 + 0.01 * np.sin(TAU * 7 * tl))
        forms = np.tile(np.array([1300.0, 2300.0, 3300.0, 4200.0]), (n, 1))
        amp = np.clip(tl / 0.03, 0, 1) * np.clip((d - tl) / 0.06, 0, 1) * a
        _place_mono(out, vox(f, forms, amp, r, 1.0, tilt=0.8, breath=0.15, fmax=6000, jitter=0.02), t0)
    return lp(out, 5000, 2)

def evening_birds(dur, r):
    """sunset over the fort: mynas chattering, a parakeet flock passing, a distant peacock"""
    out = np.zeros((2, ns(dur)))
    out += pan(lp(bird_chirps(dur, r, 1.2, "sparrow"), 6000, 1) * 0.07, -0.5)
    out += pan(lp(bird_chirps(dur, r, 0.8, "blackbird"), 5000, 1) * 0.05, 0.5)
    _put(out, parakeets(r, 4) * 0.06, min(0.4, dur * 0.2))
    if dur > 1.6:
        _put(out, st(peacock(r)) * 0.05, dur * 0.55, 0.0)
    return fades(out, 0.3, 0.4)



# =====================================================================================================================
# BIRBAL: "Birbal's Khichdi" (2026-11-13). Every function returns mono, stereo (2, n), or (stereo, anchor_s) when the
# event time is not the sound's first sample.
# =====================================================================================================================
def _tone(d, f, a=1.0, tau=0.1, att=0.002):
    t = tt(d)
    return np.sin(phase(np.full(len(t), f) if np.isscalar(f) else f)) * np.exp(-t / tau) * np.clip(t / att, 0, 1) * a


# ---------------- fire ----------------
def twig_fire(dur, r, size=1.0):
    """THE TWIG FIRE: a small cooking fire of thin sticks: dry crackle (sparse sharp pops, a few bigger snaps), a soft
    breathy flame hiss, almost no roar. size scales the body. -> stereo"""
    n = ns(dur)
    flick = np.clip(0.6 + 0.4 * smooth_noise(n, r, 1.3), 0.2, 1.0)
    out = pops(dur, r, 26 * flick + 3, flick, (1400, 5200), 0.0018) * 0.55
    out += pops(dur, r, 2.2 * flick + 0.3, flick, (700, 2600), 0.006) * 0.75 * size
    hiss = bp(colored(n, r, 0.5), 900, 5000, 1) * (0.5 + 0.5 * smooth_noise(n, r, 5.0)) * 0.05
    body = lp(colored(n, r, 1.5), 300, 2) * (0.6 + 0.4 * smooth_noise(n, r, 3.0)) * 0.12 * size
    out += widen(hiss + body, r, 6, 0.6)
    return fades(out, 0.02, 0.05)


def bonfire(dur, r, size=1.0):
    """the guards' BONFIRE: a breathing low roar, dense crackle, wood snaps, a hiss of sap. -> stereo"""
    n = ns(dur)
    out = np.zeros((2, n))
    for ch in range(2):
        breathe = 0.7 + 0.3 * smooth_noise(n, r, 0.9)
        out[ch] = lp(colored(n, r, 1.8), 380, 2) * breathe * 0.9 * size + bp(colored(n, r, 0.8), 300, 2400, 1) * breathe * 0.25
    env = np.clip(0.6 + 0.4 * smooth_noise(n, r, 2.0), 0.2, 1)
    out += pops(dur, r, 60 * env + 5, env, (900, 4600), 0.0025) * 0.55
    out += pops(dur, r, 3.0 * env + 0.5, env, (500, 2200), 0.008) * 0.9
    out += widen(hp(colored(n, r, 0.2), 4000, 2) * (0.5 + 0.5 * np.abs(smooth_noise(n, r, 9))) * 0.04, r, 5, 0.8)
    return fades(out, 0.05, 0.1)


def twig_flare(r, size=1.0):
    """one twig lands in the flame: a soft flame 'whoof', a crackle burst, two sharp snaps. -> stereo"""
    d = 1.3
    out = np.zeros((2, ns(d)))
    t = tt(d)
    whoof = lp(colored(len(t), r, 1.2), 700, 2) * np.clip(t / 0.05, 0, 1) ** 2 * np.exp(-t / 0.25) * 0.8 * size
    _put(out, widen(whoof, r, 7, 0.6), 0.0)
    env = _lin_env(len(t), [(0, 1.0), (0.25, 0.7), (d, 0.0)])
    _put(out, pops(d, r, 90 * env + 2, env, (1200, 5400), 0.002) * 0.7, 0.01)
    for k, dt in enumerate((0.04, 0.19)):
        sn = bp(r.standard_normal(ns(0.05)), 1500, 6500, 1) * np.exp(-tt(0.05) / 0.004)
        _put(out, sn * (0.9 - 0.3 * k), dt, r.uniform(-0.3, 0.3))
    return fades(out, 0.002, 0.2)


def twig_flick(r):
    """a twig leaves two fingers: a tiny dry tick and a breath of air"""
    t = tt(0.2)
    nz = r.standard_normal(len(t))
    y = bp(nz, 2000, 7000, 1) * np.exp(-t / 0.003) * 0.6 + modal(0.2, [(r.uniform(1700, 2300), 0.4, 0.012), (3900, 0.2, 0.006)], r)
    y += bp(nz, 800, 3000, 1) * np.sin(np.pi * np.clip(t / 0.12, 0, 1)) * 0.12
    return fades(y, 0.0005, 0.03)


# ---------------- rope, casket, lid, gold ----------------
def rope_creak(dur, r, rate0=36, rate1=60, level=1.0):
    """a fibre rope sling taking weight: slow stick-slip groans through rope + wood modes, a fibrous rasp"""
    pts = [(0, 0), (0.2, 1.0), (0.6, 0.7), (0.85, 0.95), (1.0, 0)]
    y = creak(dur, r, rate0, rate1, [(160, 6, 1.0), (330, 8, 0.7), (610, 10, 0.4), (1100, 12, 0.2)], pts, rough=0.3, noise=0.08, scale=1.0)
    y += bp(colored(ns(dur), r, 0.6), 1200, 5000, 1) * np.interp(np.linspace(0, 1, ns(dur)), [p[0] for p in pts], [p[1] for p in pts]) * 0.04
    return fades(y * level, 0.01, 0.06)


def casket_thud(r):
    """the small heavy casket set down on a draped stand: a dull wooden thud through cloth, the box's hollow ring, the
    coins inside chinking once"""
    d = 0.9
    out = np.zeros((2, ns(d)))
    t = tt(d)
    nz = r.standard_normal(len(t))
    th = np.sin(phase(92 * (1 + 0.5 * np.exp(-t / 0.01)))) * np.exp(-t / 0.08) * 1.2 + lp(nz, 520, 2) * np.exp(-t / 0.02) * 1.0
    box = resbank(bp(nz, 150, 3000, 1) * np.exp(-t / 0.004), [(210, 9, 1.0), (430, 11, 0.7), (780, 13, 0.4), (1300, 14, 0.2)]) * 0.55
    _put(out, lp(th + box, 3500, 2), 0.0)
    bank = coin_bank(r, "gold", 8, 0.25, 0.6, 5000)
    for k in range(9):
        _put(out, bank[k % len(bank)] * r.uniform(0.15, 0.4) * (1 - k / 11), 0.012 + abs(r.normal(0, 0.03)), r.uniform(-0.3, 0.3))
    return fades(out, 0.0, 0.15)


def pole_clatter(r):
    """a bare wooden carrying pole dropped on sand: a hollow knock, a smaller bounce, a hush of sand"""
    d = 0.8
    out = np.zeros((2, ns(d)))
    for k, (dt, a) in enumerate([(0.0, 1.0), (0.096, 0.4), (0.15, 0.15)]):
        t = tt(0.3)
        nz = r.standard_normal(len(t))
        y = resbank(bp(nz, 200, 4000, 1) * np.exp(-t / 0.003), [(r.uniform(260, 300), 12, 1.0), (r.uniform(720, 800), 14, 0.6), (1450, 15, 0.3)])
        y = _n(y) + lp(nz, 400, 2) * np.exp(-t / 0.015) * 0.6
        _put(out, y * a, dt, -0.2 + 0.1 * k)
    t = tt(0.5)
    _put(out, widen(bp(colored(len(t), r, 0.3), 1500, 6000, 1) * np.exp(-t / 0.12) * 0.15, r, 6, 0.8), 0.0)
    return fades(out, 0.0, 0.1)


def lid_open(r):
    """the casket lid lifts: a short timber creak + a small iron-hinge squeal (no thump: the bearer holds it)"""
    out = np.zeros((2, ns(0.8)))
    _put(out, creak(0.42, r, 50, 95, WOOD, [(0, 0), (0.2, 0.9), (0.7, 1.0), (1.0, 0)], rough=0.2, noise=0.04, scale=1.1), 0.0, -0.05)
    h = creak(0.34, r, 380, 560, SMALLMETAL, [(0, 0), (0.3, 1.0), (0.8, 0.5), (1.0, 0)], rough=0.08, noise=0.01, scale=0.8)
    _put(out, h * 0.25, 0.05, 0.1)
    return fades(out, 0.003, 0.08)


def gold_shimmer(r, dur=1.4, level=1.0):
    """THE GOLD SHIMMER as the lid lifts and the light spills: a rising swarm of bright bell grains, an airy glint, a few
    coin tinkles settling in the box. -> (stereo, anchor 0)"""
    n = ns(dur + 0.6)
    out = np.zeros((2, n))
    env = _lin_env(n, [(0, 0), (0.15, 1.0), (dur * 0.5, 0.8), (dur, 0.0), (dur + 0.6, 0)])
    g = grains(dur + 0.6, r, 110, lambda tm: (2600 + 2400 * min(tm / 0.4, 1), 6200 + 3000 * min(tm / 0.4, 1)), env, (0.05, 0.25), soft=0.35)
    out += lp(g, 11000, 2) * 0.55
    w = whoosh(dur * 0.6, r, dur * 0.15, 2000, 8000, 0.8, dur * 0.3, 0.5)
    _put(out, widen(w, r, 9, 1.0) * 0.18, 0.0)
    for k, m in enumerate((86, 93, 98)):
        _put(out, I.glock(F(m), 0.6, r, dur=1.2) * (0.35 - 0.08 * k), 0.06 + 0.07 * k, -0.3 + 0.3 * k)
    bank = coin_bank(r, "gold", 6, 0.2, 0.5, 7000)
    for k in range(6):
        _put(out, bank[k] * 0.12 * r.uniform(0.5, 1.0), 0.25 + k * r.uniform(0.08, 0.16), r.uniform(-0.5, 0.5))
    return out * level, 0.0


def lid_clack(r, bounce=0.25):
    """THE LID'S CLACK ('No gold.'): hardwood on hardwood, sharp and hollow, the coins inside jump, the lid bounces once
    (it lands again `bounce` s later: lake.ts lid6) and settles. -> stereo"""
    d = 1.0
    out = np.zeros((2, ns(d)))
    for k, (dt, a) in enumerate([(0.0, 1.0), (bounce, 0.3)]):
        t = tt(0.4)
        nz = r.standard_normal(len(t))
        hit = bp(nz, 1200, 9000, 1) * np.exp(-t / 0.0018) * 1.6
        box = resbank(bp(nz, 200, 5000, 1) * np.exp(-t / 0.003), [(f * r.uniform(.97, 1.03), q, g) for f, q, g in
                                                                  [(380, 10, 1.0), (860, 12, 0.8), (1520, 14, 0.6), (2650, 16, 0.4), (4100, 18, 0.2)]])
        thud = np.sin(phase(130 * (1 + 0.4 * np.exp(-t / 0.006)))) * np.exp(-t / 0.04) * 0.7
        _put(out, (hit + _n(box) * 1.1 + thud) * a, dt, 0.0)
    bank = coin_bank(r, "gold", 6, 0.22, 0.5, 6000)
    for k in range(7):
        _put(out, bank[k % 6] * r.uniform(0.12, 0.3), 0.01 + abs(r.normal(0, 0.035)), r.uniform(-0.3, 0.3))
    return fades(out, 0.0, 0.15)


# ---------------- people ----------------
def step_one(r, surface="stone", heavy=1.0):
    """one footfall: 'stone' (boot on stone), 'wet' (on a wet ghat step), 'sand', 'carpet', 'concrete'"""
    d = 0.25
    t = tt(d)
    nz = r.standard_normal(len(t))
    if surface in ("stone", "wet", "concrete"):
        y = bp(nz, 600, 3800, 1) * np.exp(-t / 0.006) * 0.8 + lp(nz, 260, 2) * np.exp(-t / 0.022) * 0.9 * heavy
        y += np.sin(phase(80 * (1 + 0.3 * np.exp(-t / 0.01)))) * np.exp(-t / 0.03) * 0.5 * heavy
        if surface == "wet":
            y += bubbles(d, r, 60, 900, 3500, (0.004, 0.012), np.exp(-t / 0.05)) * 0.6
    elif surface == "sand":
        y = bp(nz, 250, 2600, 1) * np.exp(-t / 0.03) * (1 - np.exp(-t / 0.006)) * 0.8 + lp(nz, 200, 2) * np.exp(-t / 0.03) * 0.5
    else:   # carpet
        y = lp(nz, 900, 2) * np.exp(-t / 0.02) * (1 - np.exp(-t / 0.003)) + np.sin(phase(70.0 + 0 * t)) * np.exp(-t / 0.025) * 0.3 * heavy
    return fades(_n(y), 0.0003, 0.03)


def steps(r, rel_times, surface="stone", gains=None, p0=0.0, p1=0.0, heavy=1.0):
    """footfalls at rel_times (s from the event); gains cycle; the pan travels p0 -> p1"""
    out = np.zeros((2, ns(rel_times[-1] + 0.4)))
    for k, tm in enumerate(rel_times):
        g = (gains[k % len(gains)] if gains else 1.0) * r.uniform(0.8, 1.0)
        p = p0 + (p1 - p0) * (k / max(1, len(rel_times) - 1))
        _put(out, step_one(r, surface, heavy) * g, tm, p)
    return out


def crowd_shuffle(r, people=8):
    """a crowd stepping back together on sand: a dozen soft footfalls inside 0.3 s + a rustle of shawls"""
    out = np.zeros((2, ns(0.9)))
    for k in range(people):
        _put(out, step_one(r, "sand") * r.uniform(0.4, 1.0), abs(r.normal(0.08, 0.07)), r.uniform(-0.8, 0.8))
    t = tt(0.5)
    rus = bp(colored(len(t), r, 0.4), 1200, 6000, 1) * np.sin(np.pi * np.clip(t / 0.45, 0, 1)) ** 1.5 * 0.25
    _put(out, widen(rus, r, 8, 1.0), 0.02)
    return out


def plip(r):
    """a fingertip touching still water: one small bright bubble 'plip' and a hush of ripple"""
    d = 0.5
    t = tt(d)
    y = np.sin(phase(900 * (1 + 3.5 * t))) * np.exp(-t / 0.018) * np.clip(t / 0.001, 0, 1)
    y += bubbles(d, r, 30, 1200, 3200, (0.004, 0.01), np.exp(-t / 0.08)) * 0.5
    y += bp(r.standard_normal(len(t)), 2000, 7000, 1) * np.exp(-t / 0.012) * 0.15
    return fades(y, 0.0002, 0.05)


def yelp(r):
    """the emperor's YELP at the cold water: a short, high, pinched 'yip!' (falsetto, rising then cut)"""
    d = 0.17
    n = ns(d + 0.05)
    t = np.arange(n) / SR
    f0 = 430 * _track(n, [(0, 0.85), (0.04, 1.15), (0.12, 1.25), (d, 1.05)], t)
    forms = vowel_track(n, [(0, "i"), (d * 0.6, "i"), (d, "e")]) if "i" in VOW else np.tile(np.array([300.0, 2300.0, 3000.0, 3800.0]), (n, 1))
    amp = np.clip(t / 0.012, 0, 1) * np.clip((d - t) / 0.03, 0, 1)
    y = vox(f0, forms, amp, r, 1.12, tilt=1.0, breath=0.25, fmax=6500)
    return fades(lp(y, 6500, 2), 0.002, 0.02)


def spring_boing(r, f0=210.0, dur=0.6, wob=11.0, depth=0.22, decay=0.2, bright=1.0):
    """THE PLUME'S SPRING: a cartoon 'boyoing' (a rectangle-ish tone whose pitch wobbles and decays, a filter sweeping
    with it). Bigger f0 / shorter dur = a smaller spring."""
    n = ns(dur)
    t = np.arange(n) / SR
    w = np.sin(TAU * wob * t)
    f = f0 * (1 + depth * np.exp(-t / (decay * 1.1)) * w) * (1 + 0.15 * np.exp(-t / 0.05))
    ph = phase(f)
    y = sum((1.0 / k) * np.sin(k * ph) for k in range(1, 16, 2))
    fc = (800 + 1300 * (0.5 + 0.5 * w) * np.exp(-t / 0.25)) * bright
    y = shape(y, lambda T, Fq: 0.2 + np.exp(-0.5 * (np.log2(np.maximum(Fq[:, None], 20) / np.interp(T, t, fc)[None, :]) / 0.6) ** 2), 512, 128)
    y = _n(y * np.clip(t / 0.004, 0, 1) * np.exp(-t / decay))
    return fades(y, 0.0, 0.06)


def plume_vibrate(dur, r):
    """the plume VIBRATES bolt upright (14: 'It'll never cook up there!'): a spring held quivering at ~9 Hz, then
    let go -> stereo"""
    n = ns(dur + 0.3)
    t = np.arange(n) / SR
    w = np.sin(TAU * 9 * t)
    f = 330 * (1 + 0.12 * w) * (1 + 0.1 * np.exp(-t / 0.04))
    ph = phase(f)
    y = sum((1.0 / k) * np.sin(k * ph) for k in range(1, 12, 2))
    env = np.clip(t / 0.01, 0, 1) * np.where(t < dur, 0.75 + 0.25 * np.exp(-t / 0.2), np.exp(-(t - dur) / 0.08) * 0.75)
    y = lp(y * env * (0.75 + 0.25 * w), 2600, 2)
    return pan(fades(_n(y), 0.0, 0.05), 0.1)


def breath_in(r, dur=0.62, out_after=None):
    """one deep breath IN through the mouth (a rising airy 'hhhuh'), optionally out"""
    n = ns(dur + 0.1)
    t = np.arange(n) / SR
    nz = r.standard_normal(n)
    env = np.clip(t / (dur * 0.7), 0, 1) ** 1.5 * np.clip((dur - t) / 0.08, 0, 1)
    fc = 900 + 900 * np.clip(t / dur, 0, 1)
    y = shape(nz, lambda T, F: np.exp(-0.5 * (np.log2(np.maximum(F[:, None], 20) / np.interp(T, t, fc)[None, :]) / 0.8) ** 2), 512, 128)
    y = y / (np.std(y) + 1e-9) * env
    return fades(lp(y, 6000, 2), 0.01, 0.03)


def cloth_flop(r):
    """a folded shawl dropped on a stone step: a soft cloth whump + a rustle"""
    y = pat(r, "cloth", 1.0)
    t = tt(len(y) / SR)
    y = y + bp(r.standard_normal(len(t)), 1500, 6000, 1) * np.exp(-t / 0.05) * 0.1
    return fades(y, 0.0005, 0.04)


def wade_slosh(r, depth=0.5):
    """one wading step: a leg pushed through water (a low surge), a slap, bubbles; deeper = fuller and lower"""
    d = 0.7
    t = tt(d)
    n = len(t)
    nz = r.standard_normal(n)
    surge = shape(colored(n, r, 0.6), lambda T, F: np.exp(-0.5 * (np.log2(np.maximum(F[:, None], 20) / (700 - 300 * depth + 500 * np.exp(-T[None, :] / 0.15))) / 1.1) ** 2), 512, 128)
    surge = surge / (np.std(surge) + 1e-9) * np.clip(t / 0.04, 0, 1) * np.exp(-t / (0.12 + 0.12 * depth)) * (0.7 + 0.5 * depth)
    slap = bp(nz, 400, 5000, 1) * np.exp(-t / 0.012) * 0.6 * (1.2 - depth)
    bub = bubbles(d, r, 260 * np.exp(-t / 0.2) + 10, 300, 2200, (0.005, 0.025), np.exp(-t / 0.25)) * 0.9
    drip = bubbles(d, r, 18, 1500, 4000, (0.003, 0.01), np.clip((t - 0.15) / 0.1, 0, 1) * np.exp(-t / 0.4)) * 0.6
    return fades(surge + slap + bub + drip, 0.002, 0.08)


def wade(r, rel_times):
    out = np.zeros((2, ns(rel_times[-1] + 0.8)))
    for k, tm in enumerate(rel_times):
        dep = 0.2 + 0.8 * k / max(1, len(rel_times) - 1)
        _put(out, wade_slosh(r, dep) * (0.75 + 0.25 * dep), tm, r.uniform(-0.15, 0.15))
    return out


# ---------------- THE CHATTERING TEETH: a tuned wood-block rhythm ----------------
TEETH_F = (2350.0, 2050.0)


def teeth_block(r, f, vel=1.0):
    """one jaw clap: a tiny high wood block 'tok' (two hollow modes), a dry tooth click on top"""
    d = 0.09
    t = tt(d)
    y = modal(d, [(f * r.uniform(.985, 1.015), 1.0, .018), (f * 2.48, .3, .007), (f * 0.52, .25, .012)], r)
    y += bp(r.standard_normal(len(t)), 3000, 9000, 1) * np.exp(-t / 0.0008) * 0.5
    return fades(_n(y) * vel, 0.0001, 0.015)


def teeth_chatter(r, rel_times, gust_times=()):
    """the clacks at the picture's jaw-shut frames: two pitches alternating (a little tune of misery), accents on the
    shiver gusts; each burst starts softer and swells"""
    out = np.zeros((2, ns(rel_times[-1] + 0.2)))
    prev = -1.0
    run = 0
    for k, tm in enumerate(rel_times):
        run = run + 1 if tm - prev < 0.2 else 0
        prev = tm
        acc = 1.25 if any(abs(tm - g) < 0.09 for g in gust_times) else 1.0
        vel = min(1.0, 0.55 + 0.12 * run) * acc * r.uniform(0.85, 1.0)
        _put(out, teeth_block(r, TEETH_F[k % 2], vel), tm, 0.0)
    return out


# ---------------- water, small things ----------------
def drips(dur, r, rate=2.2):
    """water dripping off a soaked man onto stone: sparse small plips"""
    n = ns(dur)
    y = np.zeros(n)
    tm = r.uniform(0.05, 0.3)
    while tm < dur - 0.1:
        L = 0.12
        tl = tt(L)
        f = r.uniform(1500, 2600)
        d_ = np.sin(phase(f * (1 + 2.0 * tl))) * np.exp(-tl / 0.012) * r.uniform(0.4, 1.0)
        _place_mono(y, d_, tm)
        tm += r.exponential(1 / rate) + 0.08
    return y


def finger_flick(r):
    """a two-finger flick of dismissal: a dry skin snap, tiny"""
    t = tt(0.12)
    nz = r.standard_normal(len(t))
    y = bp(nz, 1500, 6000, 1) * np.exp(-t / 0.0025) + modal(0.12, [(r.uniform(1600, 2100), 0.25, 0.006)], r)
    return fades(_n(y), 0.0001, 0.02)


def snort(r):
    """the dozing guard wakes with a start: a short nasal snort 'hnk' + a sniff"""
    d = 0.16
    n = ns(d + 0.15)
    t = np.arange(n) / SR
    nz = r.standard_normal(n)
    sn = bp(nz, 300, 1800, 1) * np.clip(t / 0.01, 0, 1) * np.exp(-t / 0.05) * (1 + 0.8 * np.sin(TAU * 38 * t))
    v = vox(np.full(n, 120.0) * (1 + 0.2 * np.exp(-t / 0.03)), np.tile(np.array([280.0, 1000.0, 2300.0, 3300.0]), (n, 1)),
            np.clip(t / 0.01, 0, 1) * np.exp(-t / 0.06), r, 1.0, tilt=1.4, breath=0.4, fmax=3000)
    y = lp(sn * 0.8 + v * 0.5, 4000, 2)
    return fades(y, 0.002, 0.04)


# ---------------- the court ----------------
def court_air(dur, r):
    """the emperor's hall: big sandstone air, braziers' coals ticking and settling, sparrows in the jali screens"""
    n = ns(dur)
    out = widen(lp(colored(n, r, 1.3), 700, 2) * 0.35, r, 17, 1.0)
    env = np.clip(0.6 + 0.4 * smooth_noise(n, r, 0.7), 0.2, 1)
    out += lp(pops(dur, r, 4 * env + 1, env, (800, 3000), 0.004), 4000, 2) * 0.35
    out += pan(lp(bird_chirps(dur, r, 0.35, "sparrow"), 5000, 1) * 0.025, 0.7)
    return out


def pant(dur, r, rate=2.3, level=1.0):
    """a winded man panting: quick breaths in and out (airy, a little voiced on the out-breath)"""
    n = ns(dur)
    t = np.arange(n) / SR
    out = np.zeros(n)
    tm = 0.0
    k = 0
    while tm < dur - 0.1:
        L = 1.0 / rate * r.uniform(0.9, 1.1)
        for half, (fc, g) in enumerate(((1600, 0.55), (1100, 1.0))):
            m = ns(L / 2)
            tl = np.arange(m) / SR
            e = np.sin(np.pi * np.clip(tl / (L / 2), 0, 1)) ** 1.2
            br = bp(r.standard_normal(m), fc * 0.6, fc * 2.2, 1) * e * g
            if half == 1:
                br += vox(np.full(m, 140.0), np.tile(np.array([700.0, 1200.0, 2500.0, 3400.0]), (m, 1)), e * 0.25, r, 1.0, tilt=1.3, breath=0.8, fmax=3000) * 0.3
            _place_mono(out, br, tm + half * L / 2)
        tm += L
        k += 1
    return fades(lp(out, 6000, 2) * level, 0.02, 0.1)


def skid(r):
    """a sandal skidding to a stop on a carpet: a short brushed friction + a soft heel thump"""
    d = 0.3
    t = tt(d)
    nz = r.standard_normal(len(t))
    y = bp(nz, 700, 4500, 1) * np.sin(np.pi * np.clip(t / 0.18, 0, 1)) ** 0.7 * 0.6
    y += lp(nz, 300, 2) * np.exp(-np.maximum(t - 0.16, 0) / 0.02) * (t > 0.16) * 0.8
    return fades(y, 0.002, 0.04)


def knee_thump(r):
    """one knee down on a thick carpet: a muffled thump"""
    t = tt(0.3)
    nz = r.standard_normal(len(t))
    y = np.sin(phase(75 * (1 + 0.3 * np.exp(-t / 0.01)))) * np.exp(-t / 0.05) + lp(nz, 400, 2) * np.exp(-t / 0.02) * 0.7
    return fades(_n(y), 0.0005, 0.04)


def bubble_off(r):
    """the picture bubble shrinks away: a falling 'bloop' + a soft pop"""
    d = 0.3
    L = 0.12
    tl = tt(L)
    y = np.zeros(ns(d))
    _place_mono(y, np.sin(phase(900 * (260 / 900) ** (tl / L))) * np.sin(np.pi * tl / L) ** 0.7 * 0.7, 0.0)
    t = tt(0.04)
    _place_mono(y, bp(r.standard_normal(len(t)), 600, 4000, 1) * np.exp(-t / 0.005) * 0.4, L * 0.9)
    return y


def finger_drums(r, rel_times):
    """fingers drumming on a cloth-covered knee: each cycle a quick four-finger roll (ta-ka-ta-ka)"""
    out = np.zeros((2, ns(rel_times[-1] + 0.5)))
    for k, tm in enumerate(rel_times):
        for j in range(4):
            t = tt(0.08)
            nz = r.standard_normal(len(t))
            y = lp(nz, 1500, 2) * np.exp(-t / 0.004) + np.sin(phase(np.full(len(t), r.uniform(180, 240)))) * np.exp(-t / 0.012) * 0.5
            _put(out, _n(y) * (0.55 + 0.15 * j) * r.uniform(0.8, 1.0), tm + 0.045 * j, 0.15)
    return out


def faint_fall(dur, r, bounces=(0.0, 5 / 30, 10 / 30)):
    """THE FAINT: a comic slide whistle down over the swoon (dur), then the THUMP on the carpet and two small bounces
    (the picture's: x = 0, 5, 10 frames). -> (stereo, anchor = the swoon's start)"""
    out = np.zeros((2, ns(dur + 1.2)))
    _put(out, slide_whistle(dur, r) * 0.8, 0.0)
    for k, b in enumerate(bounces):
        t = tt(0.5)
        nz = r.standard_normal(len(t))
        a = (1.0, 0.38, 0.16)[min(k, 2)]
        th = np.sin(phase(70 * (1 + 0.5 * np.exp(-t / 0.012)))) * np.exp(-t / (0.09 if k == 0 else 0.05)) * 1.2 + lp(nz, 420, 2) * np.exp(-t / 0.025) * 1.0
        th += bp(nz, 500, 3000, 1) * np.exp(-t / 0.015) * 0.25
        _put(out, th * a, dur + b, 0.1)
    return out, 0.0


def dink(r, f0=520.0):
    """the eye TWITCH: a tiny tight spring 'dink' (a small, high boing, 0.18 s)"""
    return spring_boing(r, f0, 0.2, 19.0, 0.18, 0.06, 1.4)


def robe_whoosh(r, size=1.0):
    """a heavy embroidered coat swept by a fast move: a whoosh with cloth flutter + the bolster's creak"""
    y, a = cloth_swish(r)
    out = y * 1.0
    w = whoosh(0.45, r, 0.1, 300, 2400, 1.0, 0.15, 0.1) * 0.8 * size
    _put(out, widen(w, r, 9, 0.7), a - 0.1)
    _put(out, creak(0.25, r, 70, 110, TIMBER, rough=0.2, noise=0.03) * 0.25, a - 0.05, -0.2)
    return out, a


def giggles_men(dur, r, voices=4, stop=None):
    """the rival courtiers giggling behind their sleeves: muffled 'hee-hee' / 'heh-heh' in men's voices, overlapping;
    stop = when they all stop dead (s from the start)"""
    out = np.zeros((2, ns(dur + 0.6)))
    for v in range(voices):
        base = r.uniform(160, 260)
        tm = r.uniform(0, 0.4)
        while tm < dur - 0.2:
            for k in range(int(r.integers(2, 5))):
                d = r.uniform(0.07, 0.11)
                n = ns(d)
                tl = np.arange(n) / SR
                f0 = base * (1.15 - 0.2 * tl / d) * (1 - 0.03 * k)
                forms = np.tile(np.array([500.0, 1800.0, 2600.0, 3600.0]) * r.uniform(0.9, 1.05), (n, 1))
                y = vox(f0, forms, np.sin(np.pi * tl / d) ** 0.8, r, 1.05, tilt=1.15, breath=0.6, fmax=4500)
                _put(out, lp(y, 3500, 1) * r.uniform(0.35, 0.7), tm + k * r.uniform(0.11, 0.15), r.uniform(-0.7, 0.7))
            tm += r.uniform(0.7, 1.4)
    if stop is not None:
        k = ns(stop)
        out[:, k:] *= 0.0
        f = ns(0.03)
        out[:, max(0, k - f):k] *= np.linspace(1, 0, min(f, k))[None, :]
    return out


# ---------------- the courtyard at blue hour, the march, the fan, the cat ----------------
def blue_air(dur, r):
    """the courtyard at blue hour: the first crickets, a far dog, the town settling for the night, a cold breeze"""
    n = ns(dur)
    out = breeze(dur, r, 0.25, 0.12, 600)
    out += widen(lp(crickets(dur, r, 3), 7000, 1) * 0.035, r, 15, 1.0)
    out += murmur(dur, r, 4, 0.2, 900, 0.25)
    tm = r.uniform(1.5, 3.0)
    while tm < dur - 1.0:
        _put(out, lp(dog_bark(r), 2500, 2) * 0.035, tm, r.uniform(0.4, 0.9))
        tm += r.uniform(5.0, 8.0)
    return out


def dog_bark(r, n_=2):
    """a far dog: two short barks"""
    out = np.zeros(ns(0.25 * n_ + 0.3))
    for k in range(n_):
        d = r.uniform(0.11, 0.15)
        m = ns(d)
        tl = np.arange(m) / SR
        f0 = 380 * _track(m, [(0, 0.9), (d * 0.3, 1.15), (d, 0.8)], tl)
        y = vox(f0, np.tile(np.array([800.0, 1500.0, 2600.0, 3500.0]), (m, 1)), np.clip(tl / 0.01, 0, 1) * np.clip((d - tl) / 0.04, 0, 1),
                r, 1.0, tilt=0.9, breath=0.5, fmax=5000, jitter=0.05)
        _place_mono(out, y, k * r.uniform(0.22, 0.3))
    return out


def stomp(r, heavy=1.0):
    """a boot stamped down on stone (the march, the stamp on 'never')"""
    return step_one(r, "stone", 1.4 * heavy)


def sash_jangle(r):
    """his jewelled sash and sword-belt settle as he stops dead: a few small clinks"""
    out = np.zeros(ns(0.5))
    for k in range(5):
        _place_mono(out, clink(r, r.uniform(2500, 4800), 0.1, 0.7) * r.uniform(0.3, 0.8) * (1 - k / 6), 0.02 + k * r.uniform(0.03, 0.06))
    return out


def fan_swish(r, strength=1.0, dur=0.22):
    """one stroke of a palm-leaf fan: a quick papery swish of air with a dry leaf flutter"""
    n = ns(dur + 0.1)
    t = np.arange(n) / SR
    e = np.clip(t / (dur * 0.35), 0, 1) ** 1.5 * np.exp(-np.maximum(t - dur * 0.35, 0) / (dur * 0.35))
    nz = colored(n, r, 0.4)
    y = bp(nz, 500, 3500, 1) * e
    y *= 1 + 0.5 * np.sin(TAU * r.uniform(55, 75) * t)
    y += bp(r.standard_normal(n), 2500, 7000, 1) * e ** 2 * 0.25
    return fades(y * strength, 0.002, 0.03)


def fan_strokes(r, rel_times, strength=1.0, p=0.0):
    out = np.zeros((2, ns(rel_times[-1] + 0.5)))
    for k, tm in enumerate(rel_times):
        _put(out, fan_swish(r, strength * r.uniform(0.8, 1.0)), tm - 0.06, p)
    return out


def cat_mrrp(r):
    """the cat's ONE offended 'mrrp': a rolled, rising chirrup ('mrr') that clips off ('p')"""
    d = 0.3
    n = ns(d + 0.05)
    t = np.arange(n) / SR
    f0 = 480 * _track(n, [(0, 0.8), (0.12, 1.0), (0.22, 1.25), (d, 1.18)], t)
    roll = 0.55 + 0.45 * (0.5 + 0.5 * np.sin(TAU * 27 * t))
    forms = np.tile(np.array([650.0, 1700.0, 3200.0, 4400.0]), (n, 1))
    forms[:, 0] *= _track(n, [(0, 0.6), (0.1, 0.9), (d, 1.2)], t)
    forms[:, 1] *= _track(n, [(0, 0.8), (0.15, 1.0), (d, 1.25)], t)
    amp = np.clip(t / 0.03, 0, 1) * np.clip((d - t) / 0.02, 0, 1) * roll
    y = vox(f0, forms, amp, r, 1.0, tilt=1.05, breath=0.25, fmax=7000, jitter=0.02)
    return fades(lp(y, 7000, 2), 0.003, 0.02)


# ---------------- the spark, the moon, the fan of heat ----------------
def spark_tick(r):
    """a dim spark leaves a flame: two tiny crackles and a bright tick"""
    out = np.zeros(ns(0.3))
    for dt in (0.0, 0.05, 0.09):
        t = tt(0.03)
        _place_mono(out, bp(r.standard_normal(len(t)), 2500, 9000, 1) * np.exp(-t / 0.0015) * r.uniform(0.5, 1.0), dt)
    _place_mono(out, _tone(0.2, r.uniform(4200, 5200), 0.25, 0.03), 0.02)
    return out


def spark_trail(dur, r):
    """the spark drifting: a faint fizzing sparkle that wanders across"""
    n = ns(dur)
    env = _lin_env(n, [(0, 0), (0.15, 1), (dur * 0.8, 0.8), (dur, 0.3)])
    y = pops(dur, r, 70, env, (3500, 9000), 0.0006) * 0.25
    y += grains(dur, r, 14, lambda tm: (5000, 8000), env, (0.02, 0.06), width=0.2, soft=0.2) * 0.25
    p = np.linspace(-0.25, 0.25, n)
    m = y.mean(0)
    return np.stack([m * np.sqrt(0.5 * (1 - p)), m * np.sqrt(0.5 * (1 + p))])


def tss(r):
    """THE 'TSS': a tiny ember dying in a cold palm: a short soft hiss that pinches off, a breath of steam"""
    d = 0.32
    n = ns(d)
    t = np.arange(n) / SR
    nz = colored(n, r, 0.1)
    e = np.clip(t / 0.008, 0, 1) * np.exp(-t / 0.07)
    y = bp(nz, 3500, 11000, 1) * e * (1 + 0.25 * np.sin(TAU * 140 * t))
    y += pops(d, r, 120, np.exp(-t / 0.03), (4000, 9000), 0.0004).mean(0) * 0.25
    return fades(y, 0.001, 0.05)


def moon_shimmer(r, dur=1.4):
    """the moon's silver glow settling: a soft glassy swell of high partials (no hit)"""
    n = ns(dur + 0.4)
    env = _lin_env(n, [(0, 0), (dur * 0.45, 1.0), (dur, 0.35), (dur + 0.4, 0)])
    g = grains(dur + 0.4, r, 45, lambda tm: (3200, 7600), env, (0.25, 0.7), soft=0.15) * 0.5
    t = np.arange(n) / SR
    for f in (1567.98, 2349.32, 3135.96):
        g += pan(np.sin(TAU * f * t + r.uniform(0, TAU)) * env * 0.05 * (1 + 0.3 * np.sin(TAU * 0.7 * t)), r.uniform(-0.5, 0.5))
    return fades(lp(g, 10000, 2), 0.05, 0.2)


def warm_whoosh(r, dur=1.1):
    """'heat': the first warm strokes lean out of the flames: a slow, low, round whoosh with a flame breath"""
    y = whoosh(dur, r, dur * 0.4, 180, 1000, 1.2, dur * 0.35, 0.03)
    return widen(lp(y, 3000, 2), r, 11, 1.0), dur * 0.3


def phew(r):
    """guard 1, too hot: 'phew!' (a puffed 'ff', a falling 'yoo')"""
    d = 0.42
    n = ns(d)
    t = np.arange(n) / SR
    ff = bp(r.standard_normal(n), 1200, 6000, 1) * np.clip(t / 0.02, 0, 1) * np.exp(-t / 0.07) * 0.7
    k0 = ns(0.09)
    m = n - k0
    tl = np.arange(m) / SR
    f0 = 165 * _track(m, [(0, 1.15), (0.08, 1.0), (d - 0.09, 0.78)], tl)
    forms = vowel_track(m, [(0, "u"), (d - 0.09, "u")])
    v = vox(f0, forms, np.clip(tl / 0.02, 0, 1) * np.clip((d - 0.09 - tl) / 0.12, 0, 1), r, 1.0, tilt=1.2, breath=0.5)
    y = ff
    y[k0:] += v / (np.max(np.abs(v)) + 1e-9) * 0.8
    return fades(lp(y, 6000, 2), 0.002, 0.04)


def content_sigh(r):
    """guard 2, warm at last: a long content 'ahhh' sigh, breathy, falling"""
    d = 0.75
    n = ns(d)
    t = np.arange(n) / SR
    f0 = 140 * _track(n, [(0, 1.12), (0.15, 1.05), (d, 0.82)], t)
    forms = vowel_track(n, [(0, "a"), (d * 0.7, "a"), (d, "U")])
    v = vox(f0, forms, np.clip(t / 0.08, 0, 1) * np.clip((d - t) / 0.3, 0, 1), r, 1.0, tilt=1.3, breath=0.9)
    return fades(lp(v, 5000, 2), 0.01, 0.08)


# ---------------- the payoff ----------------
def belly_laugh(dur, r):
    """THE EMPEROR'S LAUGH: a big, deep, delighted 'HA-HA-HA-ha', heaving, at the laugh's own ~4.5 / s pulse (anim.ts
    laughHeave). -> mono"""
    return laugh_voice(r, 112, dur, "a", 4.6, 0.98, 0.55)


def take_casket(r):
    """the casket into the poor man's arms: the coins shift inside, he sags: a soft 'oof'"""
    out = np.zeros((2, ns(1.0)))
    env = _lin_env(ns(0.5), [(0, 1), (0.5, 0)])
    _put(out, cascade(0.5, r, 40, env, "gold", 0.5, 6000, 0.3) * 0.5, 0.0)
    _put(out, oof(r, "oof", 135, 1.0) * 0.6, 0.12, 0.15)
    return out


def coin_jingles(dur, r, rate=1.2):
    """a casket hugged and rocked: soft muffled coin jingles on each rock"""
    out = np.zeros((2, ns(dur + 0.5)))
    tm = r.uniform(0.1, 0.4)
    bank = coin_bank(r, "gold", 10, 0.2, 0.4, 4500)
    while tm < dur - 0.2:
        env = _lin_env(ns(0.25), [(0, 1), (0.25, 0)])
        _put(out, cascade(0.25, r, 50, env, "gold", 0.4, 4500, 0.4, bank) * 0.6, tm)
        tm += 1 / rate * r.uniform(0.85, 1.15)
    return out


# ---------------- today ----------------
def today_air(dur, r):
    """TODAY, a far city by day: a traffic hum, a scooter going by far off, two far horns, a crow, the green safety net
    flapping a little in the breeze"""
    n = ns(dur)
    out = np.zeros((2, n))
    for ch in range(2):
        out[ch] = lp(colored(n, r, 1.4), 500, 2) * (0.8 + 0.2 * smooth_noise(n, r, 0.3)) * 0.5
    t = np.arange(n) / SR
    sc0 = dur * 0.25
    sc = np.exp(-0.5 * ((t - sc0 - 1.0) / 0.8) ** 2)
    f = 95 * (1 + 0.04 * np.sin(TAU * 0.5 * t))
    eng = (np.sin(phase(f)) + 0.5 * np.sin(2 * phase(f)) + 0.3 * np.sin(3 * phase(f))) * (1 + 0.4 * np.sin(TAU * 31 * t))
    out += pan(lp(eng * sc, 1800, 2) * 0.18, 0.5) + pan(lp(eng * sc, 1800, 2) * 0.08, -0.3)
    for t0, fr0 in ((dur * 0.12, 415.0), (dur * 0.62, 370.0)):
        hn = np.zeros(n)
        L = 0.28
        m = ns(L)
        tl = np.arange(m) / SR
        hk = (np.sin(TAU * fr0 * tl) + 0.6 * np.sin(TAU * fr0 * 1.26 * tl) + 0.3 * np.sign(np.sin(TAU * fr0 * tl)) * 0.3) * np.clip(tl / 0.01, 0, 1) * np.clip((L - tl) / 0.04, 0, 1)
        _place_mono(hn, hk, t0)
        out += pan(lp(hn, 2500, 2) * 0.03, -0.6 if fr0 > 400 else 0.7)
    _put(out, lp(crow_caw(r, 2), 4000, 2) * 0.05, dur * 0.4, -0.7)
    out += lp(cloth_flutter(dur, r, 6.0, 2, 0.2, 0.05), 3000, 2) * 0.15
    return fades(out, 0.4, 0.05)


def stove_hiss(dur, r):
    """a small chai stove's blue flame: a soft steady roaring hiss with a faint flutter"""
    n = ns(dur)
    out = np.zeros((2, n))
    for ch in range(2):
        f = 0.85 + 0.15 * smooth_noise(n, r, 7.0)
        out[ch] = (bp(colored(n, r, 0.6), 400, 3000, 1) * 0.5 + lp(colored(n, r, 1.5), 250, 2) * 0.4) * f
    return fades(out, 0.3, 0.05)


def slurp(r, dur=0.6):
    """a long, loud, satisfied slurp of hot chai: airy sucking noise with bubbling, rising"""
    n = ns(dur + 0.15)
    t = np.arange(n) / SR
    env = np.clip(t / 0.05, 0, 1) * np.clip((dur - t) / 0.08, 0, 1)
    fc = 1200 + 1600 * np.clip(t / dur, 0, 1)
    nz = r.standard_normal(n)
    y = shape(nz, lambda T, F: np.exp(-0.5 * (np.log2(np.maximum(F[:, None], 20) / np.interp(T, t, fc)[None, :]) / 0.6) ** 2), 512, 128)
    y = y / (np.std(y) + 1e-9) * env * (1 + 0.6 * (0.5 + 0.5 * np.sin(TAU * 18 * t)))
    y += bubbles(dur + 0.15, r, 120, 600, 2500, (0.004, 0.015), env) * 1.2
    end = np.zeros(n)
    _place_mono(end, bp(r.standard_normal(ns(0.08)), 600, 3000, 1) * np.exp(-tt(0.08) / 0.01) * 0.6, dur - 0.02)
    return fades(lp(y + end, 7000, 2), 0.005, 0.04)


def sandal_tap(r):
    """a chappal tapping on concrete"""
    t = tt(0.15)
    nz = r.standard_normal(len(t))
    y = bp(nz, 500, 4000, 1) * np.exp(-t / 0.004) + lp(nz, 400, 2) * np.exp(-t / 0.012) * 0.6
    return fades(_n(y), 0.0002, 0.02)


def far_cooker(r, rel_times, durs=(0.42, 0.42, 0.5)):
    """A NEIGHBOUR'S PRESSURE COOKER, three whistles, heard through a wall across the lane: the rockets' cooker
    whistle (the same whistle core), band-limited, softened, panned off right. -> (stereo, anchor)"""
    x, a = cooker_whistles(r, rel_times, durs)
    x = lp(hp(x, 700, 2), 4200, 2)
    return x, a


# ---------------- transitions ----------------
def air_puff(r, dur=0.45):
    """a hard cut's soft air: a short low breath of a whoosh (never a hit). -> (stereo, anchor = the cut)"""
    y = whoosh(dur, r, dur * 0.45, 250, 1400, 1.1, dur * 0.25, 0.05)
    return widen(lp(y, 3500, 2), r, 12, 1.0), dur * 0.45


def air_swell(r, dur=1.0):
    """a match dissolve's soft airy swell (peaks on the dissolve's centre). -> (stereo, anchor)"""
    y = whoosh(dur, r, dur * 0.5, 200, 1100, 1.2, dur * 0.3, 0.06)
    return widen(lp(y, 3200, 2), r, 13, 1.0), dur * 0.5


# ---------------- ambience beds (the lake) ----------------
def morning_air(dur, r):
    """the courtyard, a winter morning: thin cold air, sparrows on the red stone, a parakeet pair, a far peacock"""
    out = breeze(dur, r, 0.2, 0.1, 700)
    out += pan(lp(bird_chirps(dur, r, 1.0, "sparrow"), 6500, 1) * 0.06, -0.4)
    _put(out, parakeets(r, 3) * 0.03, min(1.0, dur * 0.3))
    if dur > 2.5:
        _put(out, st(peacock(r)) * 0.035, dur * 0.6, 0.6)
    return out


def lake_water(dur, r, level=1.0, lap_rate=0.7):
    """still lake water at a stone ghat: gentle laps against the steps, small gurgles"""
    n = ns(dur)
    out = np.zeros((2, n))
    for ch in range(2):
        out[ch] = bp(colored(n, r, 0.8), 150, 1500, 1) * (0.6 + 0.4 * smooth_noise(n, r, 0.4)) * 0.25
    tm = r.uniform(0.1, 0.6)
    while tm < dur - 0.4:
        sl = shape(r.standard_normal(ns(0.45)), lambda T, F: np.exp(-0.5 * (np.log2(np.maximum(F[:, None], 20) / 550) / 1.2) ** 2), 512, 128)
        sl *= np.exp(-tt(0.45) / 0.1) * (1 - np.exp(-tt(0.45) / 0.04)) * 0.6
        sl += bubbles(0.45, r, 60, 400, 1800, (0.006, 0.02), np.exp(-tt(0.45) / 0.12)) * 0.6
        _put(out, sl, tm, r.uniform(-0.6, 0.6))
        tm += r.exponential(1 / lap_rate) + 0.35
    return out * level


def dusk_air(dur, r):
    """the lake at dusk: water at the ghat, the townsfolk murmuring, evening birds, a cold breeze"""
    out = lake_water(dur, r, 0.9)
    out += murmur(dur, r, 8, 0.25, 1600, 0.6)
    out += evening_birds(dur, r) * 0.6
    out += breeze(dur, r, 0.25, 0.12, 800)
    return out


def night_lake(dur, r, fire=0.0):
    """the lake at midnight: crickets, a far frog, still water, a cold breeze (the bonfire is its own cue)"""
    out = breeze(dur, r, 0.22, 0.1, 600)
    out += widen(lp(crickets(dur, r, 4), 7000, 1) * 0.05, r, 15, 1.0)
    out += lake_water(dur, r, 0.5, 0.4)
    tm = r.uniform(0.6, 1.6)
    while tm < dur - 1:
        _put(out, frog(r, int(r.integers(2, 4))) * 0.04, tm, r.uniform(-0.8, -0.3))
        tm += r.uniform(2.2, 3.6)
    if fire:
        out += bonfire(dur, r, 0.6) * 0.15 * fire
    return out


def first_light(dur, r):
    """first light over the lake: two early birds (a koel far off, a bulbul)"""
    out = np.zeros((2, ns(dur)))
    _put(out, lp(koel(r, 2, 600), 3500, 2) * 0.05, min(1.2, dur * 0.3), 0.6)
    out += pan(lp(bird_chirps(dur, r, 0.4, "blackbird"), 5000, 1) * 0.03, -0.4)
    return out


def sunrise_air(dur, r):
    """sunrise at the lake: morning birds in the fog, water at the ghat, the crowd's low murmur"""
    out = lake_water(dur, r, 0.8)
    out += murmur(dur, r, 7, 0.2, 1400, 0.45)
    out += pan(lp(bird_chirps(dur, r, 1.0, "sparrow"), 6000, 1) * 0.05, 0.5)
    _put(out, lp(koel(r, 2, 640), 3500, 2) * 0.03, dur * 0.3, -0.6)
    return out


# ---------------- v2.4: Birbal at home (noon, sunset) ----------------
def dove_coo(r):
    """a spotted dove's soft 'croo-croo-crooo' (low, hollow, a winter-noon sound across North India)"""
    out = np.zeros(ns(1.6))
    tm = 0.0
    for k, (d, f0) in enumerate([(0.16, 520.0), (0.16, 500.0), (0.42, 470.0)]):
        m = ns(d)
        tl = np.arange(m) / SR
        f = f0 * (1 + 0.06 * np.sin(np.pi * tl / d)) * (1 - 0.05 * tl / d)
        e = np.sin(np.pi * np.clip(tl / d, 0, 1)) ** 1.2 * (1 + 0.25 * np.sin(TAU * 32 * tl))
        y = (np.sin(phase(f)) + 0.12 * np.sin(2 * phase(f))) * e
        _place_mono(out, y, tm)
        tm += d + (0.08 if k < 1 else 0.12)
    return lp(out, 1800, 2)


def kite_whistle(r):
    """a black kite circling high: a thin quavering whistle that falls (far off)"""
    d = 0.9
    n = ns(d)
    t = np.arange(n) / SR
    f = 2700 * (1 - 0.18 * t / d) * (1 + 0.03 * np.sin(TAU * 22 * t))
    e = np.clip(t / 0.05, 0, 1) * np.clip((d - t) / 0.3, 0, 1) * (0.7 + 0.3 * np.sin(TAU * 7 * t))
    return fades(np.sin(phase(f)) * e, 0.01, 0.05)


def winter_noon(dur, r):
    """a WINTER noon in a North Indian courtyard (no cicadas: they are silent in January): warm still air, sparrows, one
    spotted dove cooing, a black kite whistling high and far"""
    out = breeze(dur, r, 0.12, 0.08, 500)
    out += pan(lp(bird_chirps(dur, r, 0.7, "sparrow"), 6000, 1) * 0.04, 0.5)
    _put(out, dove_coo(r) * 0.08, min(0.25, dur * 0.15), -0.5)
    if dur > 1.2:
        _put(out, kite_whistle(r) * 0.025, dur * 0.55, 0.7)
    return out


def evening_hush(dur, r):
    """sunset at home: the evening hush, mynas and parakeets settling to roost far off, a breath of cold air"""
    out = breeze(dur, r, 0.15, 0.08, 500)
    out += pan(lp(bird_chirps(dur, r, 1.6, "sparrow"), 4500, 1) * 0.035, -0.5)
    out += pan(lp(bird_chirps(dur, r, 0.8, "blackbird"), 4000, 1) * 0.03, 0.6)
    _put(out, lp(parakeets(r, 3), 4000, 2) * 0.02, min(0.6, dur * 0.4))
    return out
