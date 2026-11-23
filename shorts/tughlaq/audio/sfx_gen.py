# Procedural sound effects of "The Sultan Who Minted His Own Problem" (own numpy synthesis, no samples).
# Generic engines kept from the accepted bridge / Diwali templates: stick-slip creaks, clinks and rattles, whooshes,
# bubbles, formant voices (vox, babble, hurrah, applause, oof), birds, crickets, breeze, footsteps, bell grains,
# crackle pops, slide whistle, gate creak. NEW (bottom of the file): a coin engine (copper / silver / gold / steel
# discs, cascades onto cloth, brass, stone and coins) and every Tughlaq generator: the mint CLANG + sparks + steam,
# sizzles, silver shimmers, chest + lonely coins, moth, seal slam, decree tumbling down steps, court 'hmm', copper
# pots, 'hmph', coin flicks / spins / falls, goldsmith hammers tuned to the score, bellows, basket pour, sack, horse
# snort, hot-coin juggle, touchstone, scale + pour + crash + avalanche, cartoon pop, halo, fwips, classroom fans,
# stickers, scissors (shing, snip chorus), paper snow, the electric school bell, coin rain on a turban, treasury
# doors, glints, faint, crowds with sacks, bullock cart, copper heaps, evening birds (mynas, parakeets, peacock),
# coin dive, pocket jingle, canteen, counter slap, deflating coin, boing, tings and the five transition whooshes.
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
            k = ns(tm)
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


# ---------------------------------------------------------------- COURT
def hall_air(dur, r):
    """the audience hall: big stone room air, distant courtiers murmuring, sparrows outside the arches"""
    n = ns(dur)
    out = widen(lp(colored(n, r, 1.2), 900, 2) * 0.4, r, 17, 1.0)
    out += murmur(dur, r, 7, 0.0, 1500, 0.9)
    out += pan(lp(bird_chirps(dur, r, 0.5, "sparrow"), 5500, 1) * 0.03, 0.6)
    return out


def anvil_clang(r):
    """the mint: hammer on a copper blank on the anvil -> CLANG (anvil + hammer-face ring), heavy thud, spark shower
    and a short steam hiss"""
    d = 2.4
    n = ns(d)
    t = np.arange(n) / SR
    nz = r.standard_normal(n)
    md = []
    for f, a, tau in [(1185, 1.0, 0.6), (1793, 0.65, 0.45), (2715, 0.85, 0.38), (3410, 0.5, 0.3), (4640, 0.45, 0.22),
                      (5880, 0.3, 0.15), (7470, 0.18, 0.1), (9050, 0.1, 0.07)]:
        md += [(f * r.uniform(.995, 1.005), a, tau), (f * 1.0025, 0.7 * a, tau * 0.9)]
    ring = _n(modal(d, md, r, att=0.0002))
    thud = np.sin(phase(92 * (1 + 0.6 * np.exp(-t / 0.008)))) * np.exp(-t / 0.06) * 1.1 + lp(nz, 450, 2) * np.exp(-t / 0.012) * 1.4
    crack = hp(nz, 2200) * np.exp(-t / 0.0016) * 1.2
    out = st(ring * 0.9 + thud + crack)
    env = np.where(t > 0.008, np.exp(-(t - 0.008) / 0.28), 0.0) * np.clip((t - 0.005) / 0.01, 0, 1)
    out += pops(d, r, 900 * env + 1, env, (3000, 9000), 0.0008) * 0.35
    out += widen(hp(colored(n, r, 0.2), 6000, 2) * env ** 1.5 * 0.08, r, 7, 1.0)
    se = np.clip((t - 0.06) / 0.25, 0, 1) ** 1.5 * np.exp(-np.maximum(t - 0.3, 0) / 0.45)
    out += widen(bp(colored(n, r, 0.3), 2200, 9500, 2) * se * (0.8 + 0.2 * smooth_noise(n, r, 9)) * 0.09, r, 11, 1.0)
    return fades(out, 0.0, 0.3)


def sizzle_snatch(dur, r):
    """the Sultan snatches the hot coin: grab + coin tink, sizzle decaying, two finger-shake 'hot!' swishes"""
    d = dur + 0.5
    n = ns(d)
    t = np.arange(n) / SR
    out = np.zeros((2, n))
    _put(out, pat(r, "skin", 0.9), 0.0, 0.0)
    _put(out, _n(coin(r, "copper", dur=0.25)) * 0.35, 0.004, 0.05)
    e = np.exp(-t / (dur * 0.55)) * np.clip(t / 0.02, 0, 1)
    out += sizzle(d, r, 900) * e[None, :] * 1.6
    for k, tm in enumerate((dur * 0.42, dur * 0.66)):
        w = whoosh(0.16, r, 0.05, 900, 3800, 0.7, 0.06, 0.3)
        w *= 1 + 0.5 * np.sin(TAU * 26 * tt(0.16))
        _put(out, w * 0.55, tm, -0.25 + 0.5 * k)
    return fades(out, 0.0, 0.15)


def shimmer_sweep(r, dur=0.9, ting=98, back=True, level=1.0):
    """silver shimmer sweeping across a coin: rising bell grains + airy sweep + a clear 'ting'; optional dull 'bwomp'
    as it fades back to copper. -> (stereo, anchor = the ting)"""
    pre = 0.12
    d = dur + pre + 0.8
    n = ns(d)
    out = np.zeros((2, n))
    env = _lin_env(n, [(0, 0), (pre, 0.7), (pre + dur * 0.4, 1.0), (pre + dur, 0.0), (d, 0)])
    k = pre + dur * 0.5
    g = grains(d, r, 90, lambda tm: (2400 + 3000 * min(tm / k, 1), 4800 + 4000 * min(tm / k, 1)), env, (0.04, 0.2), soft=0.4)
    out += lp(g, 11000, 2) * 0.5
    w = whoosh(dur * 0.7, r, dur * 0.25, 1500, 7000, 0.8, dur * 0.25, 0.4)
    _put(out, widen(w, r, 9, 1.0) * 0.3, pre * 0.5)
    tg = _sum(I.glock(F(ting), 0.9, r, dur=1.4), 0.4 * I.glock(F(ting + 12), 0.7, r, dur=1.0))
    _put(out, _n(tg) * 0.9, pre, 0.1)
    if back:
        t2 = tt(0.45)
        bw = np.sin(phase(190 * (1 - 0.3 * t2 / 0.45))) * np.exp(-t2 / 0.12) * np.clip(t2 / 0.02, 0, 1)
        bw += lp(r.standard_normal(len(t2)), 500, 2) * np.exp(-t2 / 0.05) * 0.4
        _put(out, bw * 0.45, pre + dur * 0.62, 0.0)
    return out * level, pre


def whisk(dur, r, times=None):
    """the fly-whisk bearer: soft horsehair swishes (at `times` if given: the card's 1.15 Hz cycle)"""
    ts = list(times) if times else list(np.arange(0.1, dur, 1.0))
    out = np.zeros((2, ns(max(ts) + 0.8)))
    for k, tm in enumerate(ts):
        w = whoosh(0.3, r, 0.11, 1200, 5200, 0.6, 0.1, 0.5)
        _put(out, w * r.uniform(0.6, 1.0), tm, 0.5 if k % 2 else 0.25)
    return out


def chest_creak(r):
    """treasure chest: the wooden lid creaks open (timber stick-slip + iron hinge squeal), thumps back, hollow box"""
    out = np.zeros((2, ns(1.4)))
    _put(out, creak(0.62, r, 45, 95, WOOD, [(0, 0), (0.25, 0.9), (0.8, 1.0), (1.0, 0)], rough=0.2, noise=0.05, scale=0.8), 0.0, -0.1)
    h = creak(0.5, r, 330, 520, SMALLMETAL, [(0, 0), (0.3, 1.0), (0.75, 0.6), (1.0, 0)], rough=0.08, noise=0.01, scale=0.75)
    _put(out, h * 0.3, 0.06, 0.15)
    t = tt(0.5)
    nz = r.standard_normal(len(t))
    th = np.sin(phase(110 * (1 + 0.25 * np.exp(-t / 0.01)))) * np.exp(-t / 0.07) + lp(nz, 600, 2) * np.exp(-t / 0.015) * 0.8
    th += resbank(lp(nz, 1500, 1) * np.exp(-t / 0.01), [(240, 8, 1.0), (520, 10, 0.6), (930, 12, 0.3)]) * 0.5
    _put(out, th * 0.8, 0.64, 0.0)
    return out


def lonely_coin(r, metal="silver", settle=0.3):
    """one coin dropped in an empty wooden chest: hollow 'tok' + ring, then the settling rattle (speeding up, fading)"""
    out = np.zeros(ns(0.6 + settle))
    t = tt(0.3)
    nz = r.standard_normal(len(t))
    tok = resbank(bp(nz, 300, 3000, 1) * np.exp(-t / 0.004), [(260, 7, 1.0), (560, 9, 0.7), (1150, 10, 0.4)])
    _place_mono(out, _n(tok) * 0.4, 0.0)
    _place_mono(out, _n(coin(r, metal, dur=0.45)) * 0.8, 0.0)
    tm, gap, a = 0.07, 0.075, 0.45
    while tm < 0.07 + settle and a > 0.03:
        _place_mono(out, _n(coin(r, metal, dur=0.12, ring=0.35)) * a, tm)
        gap *= 0.78
        a *= 0.8
        tm += gap
    return out


def three_coins(r, n=3):
    out = np.zeros((2, ns(1.6)))
    for k, tm in enumerate([0.0, 0.19, 0.42][:n]):
        _put(out, lonely_coin(r, "silver") * (1.0 - 0.12 * k), tm, -0.25 + 0.25 * k)
    return out


def moth(dur, r):
    """a moth flutters past the nose: dusty wing beats (~34 Hz), L -> R, loudest in the middle"""
    n = ns(dur)
    t = np.arange(n) / SR
    rate = 34 * (1 + 0.08 * smooth_noise(n, r, 3.0))
    beat = (0.5 + 0.5 * np.sin(phase(rate))) ** 4
    car = bp(colored(n, r, 0.6), 300, 2600, 1) + 0.25 * hp(r.standard_normal(n), 3500)
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.5 * (0.7 + 0.3 * smooth_noise(n, r, 2.0))
    y = car * beat * env
    th = (np.linspace(-0.85, 0.85, n) + 1) * np.pi / 4
    return np.stack([y * np.cos(th), y * np.sin(th)]) * np.sqrt(2)


def seal_slam(r):
    """the royal seal slammed onto the coin on a wooden table: thud + metal chunk + table rattle"""
    d = 1.2
    n = ns(d)
    t = np.arange(n) / SR
    nz = r.standard_normal(n)
    thud = np.sin(phase(68 * (1 + 0.7 * np.exp(-t / 0.012)))) * np.exp(-t / 0.11) * 1.4 + lp(nz, 700, 2) * np.exp(-t / 0.02) * 1.3
    table = resbank(bp(nz, 100, 3000, 1) * np.exp(-t / 0.006), [(f * r.uniform(.95, 1.05), q, g) for f, q, g in TIMBER]) * 0.7
    chunk = modal(d, [(1460, 0.8, 0.08), (2330, 0.6, 0.06), (3870, 0.4, 0.04), (5400, 0.2, 0.025)], r, att=0.0002)
    y = thud + table + _n(chunk) * 0.5 + bp(nz, 400, 6000, 1) * np.exp(-t / 0.005)
    out = st(y)
    _put(out, widen(rattle(0.35, r, 40, np.exp(-np.linspace(0, 1, ns(0.35)) * 3), heavy=True) * 0.15, r, 9, 0.8), 0.02)
    return fades(out, 0.0, 0.2)


def swirls(r):
    """calligraphy swirls appear on the coin: a circling chime arpeggio + swirling (panning) air"""
    out = np.zeros((2, ns(1.6)))
    for k, m in enumerate([74, 78, 81, 86, 81, 78, 81, 86, 90]):
        _put(out, I.glock(F(m), 0.5, r, dur=0.9) * (0.5 + 0.3 * np.sin(k)), k * 0.045, 0.7 * np.sin(k * 1.3))
    w = whoosh(0.55, r, 0.25, 1200, 5200, 0.7, 0.2, 0.3)
    th = (0.75 * np.sin(TAU * 3.0 * tt(0.55)) + 1) * np.pi / 4
    _put(out, np.stack([w * np.cos(th), w * np.sin(th)]) * 0.35, 0.0)
    return out


def decree_unroll(dur, r):
    """the decree unrolls (paper flap + crinkle) and tumbles down the dais steps: bump-bump-bump of the rod"""
    out = np.zeros((2, ns(dur + 0.6)))
    w = whoosh(0.35, r, 0.08, 900, 4500, 0.8, 0.15, 0.4)
    w *= 1 + 0.6 * np.sin(TAU * 18 * tt(0.35))
    _put(out, w * 0.5, 0.0, -0.1)
    _put(out, crinkle(0.5, r, 1.0) * 0.6, 0.02)
    tm = 0.18
    for k, gp in enumerate([0.19, 0.16, 0.13, 0.11, 0.1]):
        if tm > dur:
            break
        tk = _sum(I.block(900 - 80 * k, 0.7, r) * 0.8, pat(r, "paper", 0.5))
        _put(out, tk * (0.9 - 0.1 * k), tm, 0.1 + 0.12 * k)
        tm += gp
    return out


def court_hmm(r, voices=10, dur=0.36):
    """every courtier nods in unison: a low closed-mouth 'hmm' (nasal murmur), slightly ragged"""
    out = np.zeros((2, ns(dur + 0.25)))
    for v in range(voices):
        d = dur * r.uniform(0.85, 1.1)
        n = ns(d)
        t = np.arange(n) / SR
        f0 = r.uniform(92, 150) * _track(n, [(0, 0.97), (0.07, 1.06), (d * 0.6, 1.0), (d, 0.86)], t)
        forms = np.tile(np.array([270.0, 1050.0, 2250.0, 3300.0]) * r.uniform(0.92, 1.08), (n, 1))
        amp = np.clip(t / 0.03, 0, 1) * np.clip((d - t) / 0.09, 0, 1)
        y = lp(vox(f0, forms, amp, r, 1.0, tilt=1.6, breath=0.05, fmax=2500), 900, 2)
        _put(out, y * r.uniform(0.6, 1.0), abs(r.normal(0, 0.02)), r.uniform(-0.8, 0.8))
    return fades(out, 0.004, 0.06)


def pot_bong(r, f=None, vel=1.0, dur=1.4):
    """copper cooking pot (degchi): hollow vessel modes (beating doublets) + knock"""
    f = f or r.uniform(380, 520)
    md = []
    for ratio, a, tau in [(1.0, 1.0, 0.7), (2.21, 0.6, 0.45), (3.62, 0.45, 0.3), (5.13, 0.25, 0.18), (6.9, 0.12, 0.1)]:
        fk = f * ratio * r.uniform(0.99, 1.01)
        md += [(fk, a, tau), (fk * 1.004, 0.7 * a, tau)]
    y = _n(modal(dur, md, r, att=0.0003))
    t = tt(dur)
    y += lp(r.standard_normal(len(t)), 900, 2) * np.exp(-t / 0.01) * 0.5
    return fades(y * vel, 0.0, 0.1)


def pots_tower(dur, r):
    """a servant carrying a tower of copper pots walks right past the lens: pots jostle on every step, bare feet,
    a passing whoosh (the wipe), L -> R"""
    out = np.zeros((2, ns(dur + 0.8)))
    st_ = np.arange(0.0, dur, 0.24)
    for k, tm in enumerate(st_ + r.normal(0, 0.01, len(st_))):
        u = min(max(tm / dur, 0), 1)
        p = -0.9 + 1.8 * u
        a = np.sin(np.pi * u) ** 0.7 + 0.15
        _put(out, footstep_soft(r) * 0.25 * a, max(tm, 0), p)
        for j in range(int(r.integers(2, 4))):
            pb = pot_bong(r, r.uniform(330, 760), 1.0, 0.6) * np.exp(-tt(0.6) / 0.15)
            _put(out, pb * r.uniform(0.25, 0.6) * a, max(tm, 0) + 0.01 + r.uniform(0, 0.06), p + r.normal(0, 0.1))
    w = whoosh(dur, r, dur * 0.5, 300, 1800, 1.0, dur * 0.3, 0.2)
    th = (np.linspace(-0.9, 0.9, len(w)) + 1) * np.pi / 4
    _put(out, np.stack([w * np.cos(th), w * np.sin(th)]) * 0.6, 0.0)
    return out


def hmph(r, base=112.0):
    """'hmph': a closed-mouth hum that rises, then cuts into a nasal puff of air (arms folded, chin up)"""
    d = 0.12
    n = ns(d + 0.11)
    t = np.arange(n) / SR
    nv = ns(d)
    tv = t[:nv]
    f0 = base * _track(nv, [(0, 0.95), (0.06, 1.12), (d, 1.02)], tv)
    forms = np.tile(np.array([260.0, 1100.0, 2300.0, 3300.0]), (nv, 1))
    amp = np.clip(tv / 0.02, 0, 1) * (0.6 + 0.4 * tv / d)
    hum = vox(f0, forms, amp, r, 1.0, tilt=1.4, breath=0.08, fmax=3000)
    y = np.zeros(n)
    y[:nv] += lp(hum, 1400, 2) / (np.max(np.abs(hum)) + 1e-9)
    u = np.maximum(t - d + 0.015, 0)
    puff = bp(r.standard_normal(n), 250, 2600, 1) * np.where(t > d - 0.015, np.exp(-u / 0.045) * np.clip(u / 0.006, 0, 1), 0) * 1.3
    y += peq(puff, 900, 6, 1.2)
    return fades(y, 0.003, 0.03)


def coin_flick(r, metal="copper", f0=3300):
    """thumb flick 'ping': nail tick + a bright ring with the spin wobble"""
    d = 1.0
    n = ns(d)
    t = np.arange(n) / SR
    tick = hp(r.standard_normal(n), 2500) * np.exp(-t / 0.0012) * 0.8
    ring = spin_ring(d, r, metal, f0, 16, 24) * np.exp(-t / 0.32) * (1 - np.exp(-t / 0.001))
    ping = _n(modal(d, [(f0, 0.8, 0.25), (f0 * 1.72, 0.4, 0.14)], r))
    return fades(tick + ring * 0.25 + ping * 0.5, 0.0, 0.1)


def whoosh_up(dur, r, metal="copper"):
    """the coin flies up and away into the sky: rising whoosh + the spinning ring receding"""
    n = ns(dur)
    t = np.arange(n) / SR
    out = np.zeros((2, n))
    _put(out, widen(whoosh(dur, r, min(0.32, dur * 0.3), 300, 3200, 0.9, dur * 0.35, 0.25), r, 11, 0.9), 0.0)
    ring = lp(spin_ring(dur, r, metal, 3300, 24, 34) * np.exp(-t / (dur * 0.35)), 7000, 1)
    _put(out, ring * 0.12, 0.0, 0.1)
    return fades(out, 0.005, 0.2)


def riser_gust(dur, centre, r, bright=1.0):
    """transition: airy riser peaking at `centre` s, then a wind gust and a soft high shimmer"""
    n = ns(dur)
    t = np.arange(n) / SR
    out = np.zeros((2, n))
    _put(out, widen(whoosh(centre + 0.25, r, centre, 350, 3800 * bright, 1.1, 0.12, 0.3), r, 12, 1.0) * 0.8, 0.0)
    gl = max(dur - centre + 0.1, 0.2)
    gust = breeze(gl, r, 1.0, 1.5, 1400)
    tg = np.arange(gust.shape[1]) / SR
    _put(out, gust * (np.clip(tg / 0.05, 0, 1) * np.exp(-tg / (gl * 0.45)))[None, :] * 1.4, centre - 0.05)
    env = _lin_env(n, [(0, 0), (max(centre - 0.1, 0.01), 0.3), (centre, 1.0), (dur, 0)])
    out += grains(dur, r, 35, lambda tm: (3500, 8000), env, (0.05, 0.25), soft=0.4) * 0.25
    return fades(out, 0.05, 0.2)


# ---------------------------------------------------------------- VILLAGE
def kite(r):
    """black kite call high over Delhi: a thin descending whistle with a trill tail"""
    d = 1.0
    n = ns(d)
    t = np.arange(n) / SR
    tr = np.sin(TAU * 17 * t)
    f = 2650 * (1 - 0.12 * t / d) * (1 + 0.03 * tr * np.clip((t - 0.3) / 0.1, 0, 1))
    a = np.clip(t / 0.04, 0, 1) * np.clip((d - t) / 0.2, 0, 1) * (1 - 0.5 * (tr > 0.6) * (t > 0.35))
    return (np.sin(phase(f)) + 0.15 * np.sin(2 * phase(f))) * a


def wind_sky(dur, r):
    """high above the plain: open wind + a distant black kite"""
    out = breeze(dur, r, 1.0, 0.6, 1300)
    _put(out, lp(kite(r), 5000, 1) * 0.05, min(0.25, dur * 0.2), 0.4)
    return fades(out, 0.2, 0.3)


def village_air(dur, r):
    """village lane at midday: neighbours, kids, sparrows and mynas, a forge crackling"""
    out = breeze(dur, r, 0.4, 0.2, 800)
    out += murmur(dur, r, 8, 0.35, 2200, 1.2)
    out += pan(lp(bird_chirps(dur, r, 1.0, "sparrow"), 6000, 1) * 0.04, -0.5)
    out += pan(lp(bird_chirps(dur, r, 0.5, "blackbird"), 5000, 1) * 0.025, 0.5)
    out += crackle(dur, r, 0.03)
    return out


def coin_fall(dur, r):
    """the coin drops from the sky: spinning ring + a soft descending 'falling' whistle + air"""
    n = ns(dur)
    t = np.arange(n) / SR
    out = np.zeros((2, n))
    _put(out, lp(spin_ring(dur, r, "copper", 3100, 10, 26) * (0.3 + 0.7 * t / dur), 6000, 1) * 0.15, 0.0)
    f = 1900 * (850 / 1900) ** (t / dur)
    _put(out, np.sin(phase(f)) * np.clip(t / 0.1, 0, 1) * np.clip((dur - t) / 0.08, 0, 1) * 0.12, 0.0)
    _put(out, widen(whoosh(dur, r, dur * 0.8, 400, 2000, 1.0, 0.1, 0.2), r, 9, 0.8) * 0.4, 0.0)
    return fades(out, 0.05, 0.03)


def palm_catch(r, metal="copper"):
    out = np.zeros((2, ns(0.5)))
    _put(out, pat(r, "skin", 1.0), 0.0, 0.0)
    _put(out, _n(coin(r, metal, dur=0.35, ring=0.6)) * 0.45, 0.003, 0.05)
    return out


def bite(r, metal="copper"):
    """tooth on coin: a tiny dry tick + a short damped ring"""
    d = 0.3
    t = tt(d)
    y = hp(r.standard_normal(len(t)), 3500) * np.exp(-t / 0.0015) * 0.8 + modal(d, [(4700, 0.5, 0.02), (7100, 0.3, 0.01)], r)
    y += _n(coin(r, metal, dur=d, ring=0.35)) * 0.4
    return fades(_n(y), 0.0, 0.05)


def smith_hit(r, f0, vel=1.0, dull=0.5):
    """goldsmith's small hammer on a hot copper blank on a little anvil: tuned 'tink' (anvil at f0) + dull tock"""
    d = 0.5
    t = tt(d)
    nz = r.standard_normal(len(t))
    ring = modal(d, [(f0, 1.0, 0.16), (f0 * 1.0035, 0.6, 0.16), (f0 * 2.76, 0.45, 0.07), (f0 * 5.4, 0.2, 0.03)], r, att=0.0002)
    tock = lp(nz, 900, 2) * np.exp(-t / 0.008) * dull + np.sin(phase(260 * (1 + 0.3 * np.exp(-t / 0.005)))) * np.exp(-t / 0.02) * dull * 0.6
    return fades((_n(ring) * 0.8 + tock + hp(nz, 4000) * np.exp(-t / 0.0008) * 0.4) * vel, 0.0, 0.05)


SMITH_PITCH = [86, 93, 90, 84, 88, 81]     # D6 A6 F#6 C6 E6 A5: the lane's anvils ring in the score's D Khamaj


def hammers(r, layers):
    """layers = [(relative times, midi, pan, gain)]: every doorway's hammer, placed on the music's beats"""
    end = max(max(ts) for ts, *_ in layers) + 0.6
    out = np.zeros((2, ns(end)))
    for ts, m, p, g in layers:
        bank = [smith_hit(r, F(m) * r.uniform(0.997, 1.003), 1.0, r.uniform(0.3, 0.7)) for _ in range(4)]
        for k, tm in enumerate(ts):
            _put(out, bank[k % len(bank)] * g * r.uniform(0.82, 1.0) * (1.0 if k % 2 == 0 else 0.86), tm + r.normal(0, 0.003), p)
    return out


def bellows_puff(r):
    """skin bellows: a leathery wheeze-puff; the charcoal answers with a flare (soft roar + crackle)"""
    d = 0.75
    n = ns(d)
    t = np.arange(n) / SR
    e = np.clip(t / 0.12, 0, 1) ** 1.5 * np.exp(-np.maximum(t - 0.12, 0) / 0.14)
    puff = lp(colored(n, r, 0.8), 1100, 2) * e * 1.2 + bp(r.standard_normal(n), 1200, 4000, 1) * e ** 2 * 0.25
    fe = np.clip((t - 0.1) / 0.08, 0, 1) * np.exp(-np.maximum(t - 0.18, 0) / 0.22)
    roar = lp(colored(n, r, 1.6), 380, 2) * fe * 0.9
    cr = pops(d, r, 120 * fe + 1, fe, (1500, 5000), 0.002).mean(0) * 0.4
    return fades(puff + roar + cr, 0.005, 0.1)


def bellows(r, rel_times):
    out = np.zeros((2, ns(rel_times[-1] + 1.0)))
    for k, tm in enumerate(rel_times):
        _put(out, bellows_puff(r) * r.uniform(0.7, 1.0), tm, [-0.55, 0.45, -0.25][k % 3])
    return out


def basket_pour(dur, r):
    """a basket of copper poured onto a cloth sheet: wicker creak, dense muffled cascade, cloth thuds"""
    n = ns(dur)
    t = np.arange(n) / SR
    out = np.zeros((2, n + ns(0.5)))
    _put(out, creak(0.3, r, 140, 220, WOOD, rough=0.2, noise=0.03, scale=1.3) * 0.25, 0.0, -0.2)
    rate = 140 * np.clip(t / 0.15, 0, 1) * np.clip((dur - t) / 0.3, 0.15, 1) + 1
    env = np.clip(t / 0.12, 0, 1) * np.clip((dur + 0.05 - t) / 0.25, 0, 1)
    _put(out, cascade(dur, r, rate, env, "copper", ring=0.7, muffle=5500, width=0.5), 0.0)
    th = np.zeros(n)
    tm = 0.08
    while tm < dur - 0.1:
        _place_mono(th, lp(r.standard_normal(ns(0.08)), 400, 2) * np.exp(-tt(0.08) / 0.015) * r.uniform(0.3, 0.8), tm)
        tm += r.exponential(1 / 18)
    _put(out, th * 0.6, 0.0)
    return out


def sack_thud(r):
    """a sack of copper dropped on packed earth: heavy thump + coin crunch + burlap"""
    d = 0.8
    n = ns(d)
    t = np.arange(n) / SR
    nz = r.standard_normal(n)
    y = np.sin(phase(62 * (1 + 0.5 * np.exp(-t / 0.015)))) * np.exp(-t / 0.08) * 1.3 + lp(nz, 350, 2) * np.exp(-t / 0.025) * 1.2
    y += bp(nz, 600, 3500, 1) * np.exp(-t / 0.03) * 0.25
    out = st(y)
    _put(out, cascade(0.25, r, 500, np.exp(-tt(0.25) / 0.05), "copper", ring=0.5, muffle=4000, width=0.3) * 0.5, 0.004)
    return fades(out, 0.0, 0.1)


def horse_snort(r, dur=0.3):
    """a horse snort: a forceful nasal blow with fluttering nostrils + a low grunt under it"""
    n = ns(dur + 0.1)
    t = np.arange(n) / SR
    nz = r.standard_normal(n)
    e = np.clip(t / 0.02, 0, 1) * np.exp(-t / (dur * 0.4))
    flut = 0.45 + 0.55 * (0.5 + 0.5 * np.sin(phase(38 + 10 * smooth_noise(n, r, 4.0)))) ** 2
    blow = bp(nz, 180, 2600, 1) * e * flut
    blow = resbank(blow, [(420, 4, 1.0), (950, 5, 0.7), (1800, 5, 0.35)]) * 0.6 + blow * 0.5
    f0 = 95 * (1 - 0.2 * t / dur)
    grunt = (np.sin(phase(f0)) + 0.5 * np.sin(2 * phase(f0)) + 0.25 * np.sin(3 * phase(f0))) * e * flut * 0.25
    return fades(_n(blow + lp(grunt, 900, 2)), 0.002, 0.04)


def hot_coin(dur, r):
    """a coin handed over still steaming: sizzle + steam; the tax official juggles it (pats + tinks rising) and the
    vocal-free 'hot! hot!' gag (two quick rising whistle chirps)"""
    d = dur + 0.6
    n = ns(d)
    t = np.arange(n) / SR
    out = np.zeros((2, n))
    out += sizzle(d, r, 800) * (np.clip(t / 0.03, 0, 1) * np.exp(-t / (dur * 0.7)))[None, :] * 1.4
    out += widen(bp(colored(n, r, 0.3), 2500, 9000, 2) * np.clip(t / 0.08, 0, 1) * np.exp(-t / 0.35) * 0.1, r, 9, 1.0)
    pts = [0.08, 0.36, 0.6, 0.82]
    for k, u in enumerate(pts):
        tm = u * dur
        _put(out, pat(r, "skin", 0.7), tm, -0.3 + 0.2 * k)
        _put(out, _n(coin(r, "copper", f0=2600 * 1.12 ** k, dur=0.25, ring=0.6)) * 0.4, tm + 0.004, -0.3 + 0.2 * k)
        if k < len(pts) - 1:
            _put(out, whoosh(0.14, r, 0.06, 1200, 4000, 0.6, 0.05, 0.3) * 0.25, tm + 0.06, 0.0)
    for k, u in enumerate((0.45, 0.7)):
        dd = 0.13
        tw = tt(dd)
        f = 900 * 2.3 ** (tw / dd)
        ch = (np.sin(phase(f)) + 0.1 * np.sin(2 * phase(f))) * np.clip(tw / 0.01, 0, 1) * np.clip((dd - tw) / 0.03, 0, 1)
        _put(out, ch * 0.35, u * dur, 0.2)
    return fades(out, 0.005, 0.2)


def touchstone(dur, r, strokes=3):
    """rubbing a coin on a black touchstone: gritty granular scrapes, the coin ringing faintly"""
    out = np.zeros(ns(dur + 0.2))
    sl = min(0.16, dur / strokes)
    for k in range(strokes):
        L = ns(sl)
        tl = np.arange(L) / SR
        imp = (r.uniform(size=L) < 0.06) * r.uniform(-1, 1, L)
        grit = bp(imp + 0.2 * r.standard_normal(L), 1200, 6500, 2)
        grit = grit + 0.4 * reson(grit, 3400 * r.uniform(.97, 1.03), 30)
        _place_mono(out, grit * np.sin(np.pi * tl / sl) ** 1.5 * (1 - 0.15 * k), k * (sl + 0.03))
    return _n(out)


def scale_ting(r):
    """one gold coin onto the brass scale pan: bright ting + the pan ringing (beating) + the hanging chains"""
    d = 1.5
    out = np.zeros((2, ns(d)))
    _put(out, _n(coin(r, "gold", dur=0.8, ring=1.3)) * 0.7, 0.0, 0.1)
    md = []
    for f, a, tau in [(820, 1.0, 0.55), (2060, 0.6, 0.4), (3590, 0.4, 0.28), (5230, 0.2, 0.16)]:
        md += [(f, a, tau), (f * 1.003, 0.7 * a, tau)]
    _put(out, _n(modal(d, md, r, att=0.0003)) * 0.45, 0.002, 0.1)
    _put(out, rattle(0.3, r, 30, np.exp(-np.linspace(0, 1, ns(0.3)) * 3)) * 0.12, 0.01, 0.2)
    return out


def scale_creak(dur, r):
    """the scale beam under rising load: intermittent stick-slip creaks, the tension (pitch) rising"""
    out = np.zeros(ns(dur + 0.4))
    for k in range(4):
        t0 = dur * (0.1 + 0.22 * k)
        d = min(0.3 + 0.05 * k, dur - t0)
        if d < 0.08:
            continue
        c = creak(d, r, 120 + 60 * k, 180 + 90 * k, WOOD, [(0, 0), (0.3, 1), (0.8, 0.8), (1, 0)], rough=0.15, noise=0.04, scale=1.0 + 0.1 * k)
        _place_mono(out, c * (0.5 + 0.17 * k), t0)
    return out


def scale_pour(dur, r):
    """copper pours onto the other pan: 10, 20, 50, a whole sack - the hit rate grows exponentially, the brass pan
    sings more and more"""
    n = ns(dur)
    t = np.arange(n) / SR
    u = np.clip(t / dur, 0, 1)
    out = cascade(dur, r, 7 * (420 / 7) ** (u ** 1.3), 0.5 + 0.5 * u, "copper", ring=0.8, width=0.35)
    m = out.mean(0)
    ring = resbank(m, [(820, 25, 1.0), (2060, 30, 0.6), (3590, 35, 0.4)])
    out += st(ring / (np.max(np.abs(ring)) + 1e-9) * np.max(np.abs(m)) * 0.35)
    return out


def scale_crash(r, gap=0.21, env_pts=None, whump=0.13):
    """the pan crashes down: brass CLANG + beam knock, a copper avalanche buries him (whump at `whump` s); pulled down
    fast so the voice (`gap` s later) is clear, or shaped by env_pts [(s, gain)] around the words"""
    d = 1.4
    n = ns(d)
    t = np.arange(n) / SR
    nz = r.standard_normal(n)
    out = np.zeros((2, n))
    md = []
    for f, a, tau in [(640, 1.0, 0.5), (1610, 0.8, 0.35), (2830, 0.6, 0.25), (4210, 0.35, 0.15), (6100, 0.2, 0.08)]:
        md += [(f, a, tau), (f * 1.004, 0.7 * a, tau)]
    clang = _n(modal(d, md, r, att=0.0002))
    knock = np.sin(phase(85 * (1 + 0.5 * np.exp(-t / 0.01)))) * np.exp(-t / 0.07) + lp(nz, 600, 2) * np.exp(-t / 0.015)
    _put(out, clang * 0.7 + knock * 0.9 + bp(nz, 500, 6000, 1) * np.exp(-t / 0.005) * 0.8, 0.0, 0.0)
    av = np.exp(-t / 0.13) * np.clip(t / 0.01, 0, 1)
    out += cascade(d, r, 2600 * av + 30, av, "copper", ring=0.6, width=0.95)[:, :n] * 1.1
    out += widen(lp(colored(n, r, 1.8), 220, 2) * np.exp(-t / 0.15) * np.clip(t / 0.02, 0, 1) * 1.3, r, 13, 0.8)
    t2 = tt(0.4)
    wh = np.sin(phase(70 * (1 + 0.3 * np.exp(-t2 / 0.02)))) * np.exp(-t2 / 0.08) + lp(r.standard_normal(len(t2)), 300, 2) * np.exp(-t2 / 0.03)
    _put(out, wh * 0.8, whump, 0.0)
    if env_pts:
        duck = np.interp(t, [p_[0] for p_ in env_pts], [p_[1] for p_ in env_pts])
    else:
        duck = np.interp(t, [0, gap - 0.04, gap + 0.01, d], [1, 1, 0.2, 0.1])
    return fades(out * duck[None, :], 0.0, 0.2)


def head_pop(r):
    """his head pops out of the pile: snap-zoom 'zip' + cartoon 'pop' + coins shifting. -> (stereo, anchor = pop)"""
    pre = 0.06
    out = np.zeros((2, ns(pre + 0.45)))
    _put(out, widen(whoosh(0.09, r, 0.07, 1500, 6000, 0.6, 0.02, 0.4), r, 5, 0.6) * 0.5, 0.0)
    tp = tt(0.06)
    f = np.minimum(420 * 2.6 ** (tp / 0.035), 1400)
    pop = np.sin(phase(f)) * np.clip(tp / 0.004, 0, 1) * np.exp(-tp / 0.018)
    pop += bp(r.standard_normal(len(tp)), 900, 4000, 1) * np.exp(-tp / 0.004) * 0.6
    _put(out, pop, pre, 0.0)
    _put(out, cascade(0.2, r, 80, None, "copper", ring=0.5, width=0.5) * 0.15, pre + 0.01)
    return out, pre


def coins_slide(dur, r):
    """coins slide off his turban: tinks stepping down + a soft cloth slide"""
    out = np.zeros((2, ns(dur + 0.4)))
    tm, f, k = 0.0, 4200.0, 0
    while tm < dur and k < 9:
        _put(out, _n(coin(r, "copper", f0=f, dur=0.25, ring=0.5)) * (0.7 - 0.05 * k), tm, r.uniform(-0.4, 0.4))
        f *= 0.93
        tm += r.uniform(0.04, 0.09)
        k += 1
    _put(out, widen(bp(r.standard_normal(ns(dur)), 1500, 6000, 1) * np.exp(-tt(dur) / (dur * 0.4)) * 0.15, r, 7, 0.7), 0.0)
    return out


def halo(dur, r):
    """soft angelic shimmer on the cradled silver coin: sparse long bell grains up high + a breathy 'aah' air"""
    n = ns(dur + 0.8)
    env = _lin_env(n, [(0, 0), (0.25, 0.8), (dur * 0.6, 1.0), (dur, 0.5), (dur + 0.8, 0)])
    g = grains(dur + 0.8, r, 10, lambda tm: (2800, 7000), env, (0.3, 0.9), soft=0.25)
    nz = colored(n, r, 0.3)
    aah = (reson(nz, 750, 6) + 0.7 * reson(nz, 1150, 7) + 0.35 * reson(nz, 2700, 8)) * env * 0.05
    return fades(lp(g, 10000, 2) * 0.6 + widen(aah, r, 13, 1.0), 0.1, 0.4)


def dull_fwip(r):
    """the coin goes dull: a descending filtered 'fwoop' + a muted low 'bunk'"""
    d = 0.6
    n = ns(d)
    t = np.arange(n) / SR
    fc = 3200 * (350 / 3200) ** np.clip(t / 0.28, 0, 1)
    y = shape(colored(n, r, 0.5), lambda T, Fq: np.exp(-0.5 * (np.log2(np.maximum(Fq[:, None], 20) / np.interp(T, t, fc)[None, :]) / 0.5) ** 2), 512, 128)
    y = _n(y * np.clip(t / 0.03, 0, 1) * np.exp(-np.maximum(t - 0.05, 0) / 0.12)) * 0.7
    bunk = _n(I.rubab(F(45), 0.7, r, dur=0.5, mute=0.9))
    y[: len(bunk)] += bunk[:n] * 0.6
    return fades(widen(y, r, 7, 0.6), 0.002, 0.05)


def flick_spin(dur, r, metal="copper", centre=None, f0=3300):
    """flick 'ping' + the spinning coin flying at the lens: wobble speeding up, rising whoosh peaking at `centre`
    (the dissolve), then a short tail"""
    centre = centre if centre is not None else dur * 0.55
    n = ns(dur + 0.3)
    t = np.arange(n) / SR
    out = np.zeros((2, n))
    _put(out, coin_flick(r, metal, f0) * 0.8, 0.0, 0.0)
    ring = spin_ring(dur + 0.3, r, metal, f0, 14, 40)
    ring *= np.clip(t / 0.1, 0, 1) * (0.4 + 0.6 * np.clip(t / centre, 0, 1)) * np.exp(-np.maximum(t - centre, 0) / 0.12)
    _put(out, ring * 0.12, 0.0, 0.0)
    _put(out, widen(whoosh(centre + 0.3, r, centre, 400, 4200, 0.9, 0.12, 0.3), r, 10, 0.9) * 0.7, 0.0)
    return fades(out, 0.0, 0.15)


def morph_star(dur, centre, r):
    """transition 2: the spinning coin's ring melts into a spinning paper star's flutter, a sparkle at the centre"""
    n = ns(dur)
    t = np.arange(n) / SR
    out = np.zeros((2, n))
    xf = np.clip((t - centre + 0.15) / 0.3, 0, 1)
    out += st(spin_ring(dur, r, "copper", 3300, 30, 20) * (1 - xf) * np.clip(t / 0.05, 0, 1) * 0.12)
    fl = (0.5 + 0.5 * np.sin(phase(26 * (1 - 0.4 * np.clip((t - centre) / (dur - centre + 1e-6), 0, 1))))) ** 3
    out += widen(bp(colored(n, r, 0.4), 900, 6000, 1) * fl * xf * np.clip((dur - t) / 0.15, 0, 1) * 0.6, r, 6, 0.7)
    _put(out, sparkle_ting(r, 98, 0.6), centre - 0.02)
    return out


# ---------------------------------------------------------------- CLASSROOM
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


def room_tone(dur, r, fans=2, kids=0.3, crow=True):
    """a classroom today: room air, ceiling fans (blade swish + motor hum), distant playground, a crow outside"""
    n = ns(dur)
    t = np.arange(n) / SR
    out = widen(lp(colored(n, r, 1.2), 700, 2) * 0.35, r, 13, 1.0)
    for k in range(fans):
        sw = (0.55 + 0.45 * np.sin(TAU * r.uniform(3.6, 4.6) * t + r.uniform(0, TAU))) ** 2
        blade = bp(colored(n, r, 0.6), 250, 1800, 1) * sw * 0.35
        hum = (np.sin(TAU * 100 * t) + 0.4 * np.sin(TAU * 200 * t + 1)) * 0.012
        out += pan(blade + hum, -0.5 + k)
    if kids:
        out += murmur(dur, r, 6, 1.0, 1600, kids)
    if crow and dur > 2.0:
        _put(out, lp(crow_caw(r), 4500, 1) * 0.12, r.uniform(0.8, dur - 1.2), 0.6)
    return out


def shing(r):
    """scissors drawn slowly: a rising blade scrape exciting high metal modes -> 'shiiing' + glint.
    -> (stereo, anchor = the peak)"""
    pre = 0.3
    d = pre + 0.7
    n = ns(d)
    t = np.arange(n) / SR
    e = np.clip(t / pre, 0, 1) ** 2.2 * np.exp(-np.maximum(t - pre, 0) / 0.12)
    scrape = bp(r.standard_normal(n), 2500, 9000, 2) * e
    ring = sum(reson(scrape, f * r.uniform(.98, 1.02), q) for f, q in [(3150, 60), (4420, 70), (6230, 80), (8310, 90)])
    y = _n(ring) * 0.8 + _n(scrape) * 0.3
    tail = _n(modal(d - pre, [(4420, 0.6, 0.35), (6230, 0.4, 0.25), (8310, 0.25, 0.18)], r))
    y[ns(pre): ns(pre) + len(tail)] += tail[: n - ns(pre)] * 0.45
    out = widen(y, r, 5, 0.6)
    _put(out, sparkle_ting(r, 101, 0.25), pre)
    return out, pre


def snip(r, size=1.0):
    """one scissors snip: blades sliding ('shk') closing on a metal tick"""
    d = 0.12
    t = tt(d)
    nz = r.standard_normal(len(t))
    sl = bp(nz, 2500, 8000, 1) * np.clip(t / 0.02, 0, 1) ** 2 * np.exp(-np.maximum(t - 0.025, 0) / 0.006)
    tick = modal(d, [(4600 * size, 0.6, 0.01), (6900 * size, 0.4, 0.006)], r)
    k0 = ns(0.026)
    tk = np.zeros(len(t))
    tk[k0:] = tick[: len(t) - k0]
    return fades(_n(sl * 0.6 + _n(tk) * 0.7), 0.0, 0.01)


def paper_flutter(dur, r, density=1.0):
    """paper snow: many small paper flaps (fast flutter on band noise) + crinkles, wide"""
    n = ns(dur)
    out = np.zeros((2, n))
    for ch in range(2):
        fl = (0.5 + 0.5 * np.sin(phase(15 + 6 * smooth_noise(n, r, 1.5)))) ** 3
        out[ch] = bp(colored(n, r, 0.4), 800, 6500, 1) * fl * (0.6 + 0.4 * np.abs(smooth_noise(n, r, 4))) * 0.25 * density
    out += pops(dur, r, 60 * density, None, (2000, 6000), 0.0006) * 0.15
    return out * _lin_env(n, [(0, 0), (min(0.1, dur / 3), 1), (max(dur - 0.2, dur * 0.6), 1), (dur, 0)])[None, :]


def snip_chorus(dur, r, kid_times=()):
    """a classroom of scissors at top speed + the two-scissors kid in front (kid_times, on the music) + paper snow"""
    out = np.zeros((2, ns(dur + 0.3)))
    bank = [snip(r, r.uniform(0.85, 1.2)) for _ in range(10)]
    tm = 0.02
    while tm < dur:
        _put(out, bank[int(r.integers(10))] * r.uniform(0.2, 0.6), tm, r.uniform(-0.9, 0.9))
        tm += r.exponential(1 / 28)
    for k, tk in enumerate(kid_times):
        if 0 <= tk < dur:
            _put(out, bank[k % 10] * 0.9, tk, -0.15 + 0.3 * (k % 2))
    out += paper_flutter(dur + 0.3, r) * 0.7
    return out


def school_bell(dur, r, quiet=(0.0, 0.0), q_db=-7.0):
    """the modern electric school bell: a clapper hammering a steel gong ~24 times a second (bright 'brrrring'),
    the coil buzz, then the gong rings out. quiet = (t0, t1) relative times held back by q_db (a word stays clear)"""
    n = ns(dur + 0.7)
    t = np.arange(n) / SR
    imp = np.zeros(n)
    tm = 0.0
    while tm < dur:
        imp[ns(tm)] += r.uniform(0.75, 1.0)
        tm += 1.0 / (24.0 * r.uniform(0.97, 1.03))
    y = np.zeros(n)
    for f, a, tau in [(1185, 1.0, 0.55), (2730, 0.7, 0.35), (4420, 0.45, 0.22), (6390, 0.25, 0.14), (8150, 0.12, 0.08)]:
        y += a * res_mode(n, f * r.uniform(.995, 1.005), 1.0, tau, r.uniform(0, TAU), imp)
        y += 0.6 * a * res_mode(n, f * 1.006, 1.0, tau, r.uniform(0, TAU), imp)
    y = _n(y) + hp(imp, 3000) * 0.3
    y += lp(np.sign(np.sin(TAU * 100 * t)) * 0.5, 900, 2) * (t < dur) * 0.04
    if quiet[1] > quiet[0]:
        q = 10 ** (q_db / 20)
        y *= np.interp(t, [quiet[0] - 0.02, quiet[0], quiet[1], quiet[1] + 0.12], [1.0, q, q, 1.0])
    return fades(widen(y, r, 7, 0.5), 0.003, 0.1)


def paper_whump(r):
    """the teacher buried under a mountain of paper stars"""
    d = 0.8
    n = ns(d)
    t = np.arange(n) / SR
    out = st(lp(r.standard_normal(n), 300, 2) * np.exp(-t / 0.04) * 0.9)
    out += paper_flutter(d, r, 1.5) * np.exp(-t / 0.25)[None, :] * 1.2
    _put(out, crinkle(0.4, r, 1.5) * 0.6, 0.0)
    return out


def sweat_drop(r):
    """cartoon sweat drop 'plip'"""
    d = 0.12
    t = tt(d)
    return fades(np.sin(phase(700 * 2.4 ** np.clip(t / 0.03, 0, 1))) * np.exp(-t / 0.03) * np.clip(t / 0.002, 0, 1), 0.0, 0.02)


def stars_throw(dur, r):
    """everyone throws stars into the air: group whoosh up + paper burst + a short kids' 'yay'"""
    n = ns(dur + 0.6)
    t = np.arange(n) / SR
    out = np.zeros((2, n))
    _put(out, widen(whoosh(0.5, r, 0.12, 600, 4500, 1.0, 0.2, 0.4), r, 11, 1.0) * 0.8, 0.0)
    out += paper_flutter(dur + 0.6, r, 1.6) * np.exp(-t / (dur * 0.8))[None, :]
    for v in range(7):
        h = hurrah(r, r.uniform(280, 380), r.uniform(1.25, 1.35), kid=True)
        L = min(len(h), ns(0.3))
        h = h[:L] * np.linspace(1, 0, L) ** 1.5
        _put(out, lp(h, 4500, 1) * r.uniform(0.15, 0.3), r.uniform(0.0, 0.05), r.uniform(-0.8, 0.8))
    return out


def stars_to_coins(dur, centre, r):
    """transition 3: falling paper (descending whoosh, flutter thinning out) turning into the first copper pings"""
    n = ns(dur)
    t = np.arange(n) / SR
    out = np.zeros((2, n))
    _put(out, widen(whoosh(dur, r, centre, 3200, 500, 1.0, dur * 0.3, 0.2), r, 11, 0.9) * 0.6, 0.0)
    xf = np.clip((t - centre + 0.1) / 0.25, 0, 1)
    out += paper_flutter(dur, r, 1.0) * (1 - xf)[None, :] * 0.8
    out += cascade(dur, r, 18 * xf + 0.5, xf, "copper", ring=1.0, width=0.6)[:, :n] * 0.4
    return out


# ---------------------------------------------------------------- FORT
def fort_air(dur, r):
    """fort terrace at golden hour: warm wind over the battlements, a distant town"""
    out = breeze(dur, r, 0.9, 0.25, 1000)
    out += murmur(dur, r, 6, 0.3, 1400, 0.4)
    return out


def coin_rain(dur, r):
    """copper rains onto the Sultan: coins pinging off his turban (muffled 'tup' + short ring) and the stone floor
    (ting + a bounce), thinning out"""
    out = np.zeros((2, ns(dur + 0.6)))
    tm = 0.0
    while tm < dur:
        u = tm / dur
        p = r.uniform(-0.6, 0.6)
        if r.uniform() < 0.4:
            tl = tt(0.12)
            _put(out, lp(r.standard_normal(len(tl)), 900, 2) * np.exp(-tl / 0.012) * 0.8 * r.uniform(0.5, 1.0), tm, p * 0.4)
            _put(out, lp(_n(coin(r, "copper", dur=0.25, ring=0.5)), 5000, 1) * r.uniform(0.25, 0.5), tm + 0.002, p * 0.4)
        else:
            a = r.uniform(0.4, 0.9)
            _put(out, _n(coin(r, "copper", dur=0.35, ring=0.9)) * a, tm, p)
            _put(out, _n(coin(r, "copper", dur=0.25, ring=0.6)) * a * 0.45, tm + r.uniform(0.07, 0.14), p)
        tm += r.exponential(1 / (22 * (1 - 0.75 * u) + 3))
    return out


def sigh_drop(r):
    """his shoulders drop: a cloth 'fwump' + his gold arm bands jingling softly"""
    out = np.zeros((2, ns(0.6)))
    _put(out, pat(r, "cloth", 0.8), 0.0, 0.0)
    for k in range(3):
        _put(out, _n(coin(r, "gold", f0=r.uniform(2600, 4200), dur=0.3, ring=0.6)) * 0.12, 0.05 + 0.03 * k, r.uniform(-0.3, 0.3))
    return out


def treasury_doors(dur, r):
    """heavy treasury doors swing open below: iron bolt clack, timber creak + hinge squeal, a deep boom at the stops"""
    out = np.zeros((2, ns(dur + 1.2)))
    t = tt(0.3)
    bolt = modal(0.3, [(880, 0.8, 0.05), (2150, 0.6, 0.03), (3900, 0.3, 0.015)], r) + hp(r.standard_normal(len(t)), 2500) * np.exp(-t / 0.002) * 0.6
    _put(out, _n(bolt) * 0.6, 0.0, -0.2)
    _put(out, creak(max(dur - 0.15, 0.3), r, 30, 62, TIMBER, [(0, 0), (0.15, 0.9), (0.8, 1.0), (1, 0.2)], rough=0.25, noise=0.06) * 0.9, 0.1, -0.1)
    h = creak(max(dur - 0.3, 0.3), r, 240, 380, SMALLMETAL, [(0, 0), (0.3, 1.0), (0.7, 0.6), (1, 0)], rough=0.08, noise=0.01, scale=0.8)
    _put(out, h * 0.28, 0.2, 0.25)
    t2 = tt(0.9)
    boom = np.sin(phase(52 * (1 + 0.4 * np.exp(-t2 / 0.02)))) * np.exp(-t2 / 0.22) * 1.2 + lp(r.standard_normal(len(t2)), 400, 2) * np.exp(-t2 / 0.04)
    _put(out, boom, dur, 0.0)
    return out


def glint(r):
    """gold and silver glint: a warm ting (gold) and a brighter one (silver) + sparkle"""
    out = np.zeros((2, ns(1.6)))
    _put(out, _sum(I.glock(F(93), 0.8, r, dur=1.2), 0.5 * I.ghanti(F(93) * 2, 0.5, r, dur=0.9)), 0.0, -0.3)
    _put(out, _sum(I.glock(F(100), 0.8, r, dur=1.2), 0.5 * I.ghanti(F(100) * 2, 0.5, r, dur=0.9)), 0.09, 0.35)
    env = _lin_env(ns(1.0), [(0, 0.4), (0.1, 1.0), (1.0, 0)])
    out[:, : ns(1.0)] += grains(1.0, r, 45, lambda tm: (4000, 9000), env, (0.04, 0.2), soft=0.3) * 0.3
    return out


def faint(dur, r):
    """the treasurer faints backwards: a comic slide whistle down, then a body thud + ledger flap at `dur`"""
    out = np.zeros((2, ns(dur + 0.8)))
    _put(out, slide_whistle(dur, r), 0.0)
    t = tt(0.6)
    nz = r.standard_normal(len(t))
    th = np.sin(phase(78 * (1 + 0.5 * np.exp(-t / 0.012)))) * np.exp(-t / 0.08) * 1.2 + lp(nz, 450, 2) * np.exp(-t / 0.025) * 1.1
    th += bp(nz, 500, 3000, 1) * np.exp(-t / 0.02) * 0.3
    _put(out, th, dur, 0.1)
    _put(out, pat(r, "paper", 0.5), dur + 0.07, 0.3)
    return out


def aerial(dur, r):
    """the camera flies out over the sloping walls: big airy whoosh + wind"""
    out = np.zeros((2, ns(dur + 0.5)))
    _put(out, widen(whoosh(dur, r, dur * 0.3, 220, 1900, 1.2, dur * 0.5, 0.3), r, 14, 1.0), 0.0)
    g = breeze(dur + 0.5, r, 0.8, 0.8, 1200)
    tg = np.arange(g.shape[1]) / SR
    out += g * (np.clip(tg / 0.15, 0, 1) * np.exp(-tg / (dur * 0.7)))[None, :] * 0.8
    return out


def queue_crowd(dur, r):
    """the queue with sacks: a distant crowd murmur, many footsteps on dirt, sacks dragged"""
    n = ns(dur)
    out = murmur(dur, r, 12, 0.25, 2200, 1.4)
    ws = [(r.uniform(1.5, 2.1), r.uniform(-0.9, 0.9), r.uniform(0.25, 0.6)) for _ in range(10)]
    out += lp(footsteps(dur, r, ws, surface="dirt", grow=False)[:, :n], 5000, 1) * 0.8
    tm = r.uniform(0.2, 0.6)
    while tm < dur - 0.4:
        L = r.uniform(0.3, 0.5)
        _put(out, bp(r.standard_normal(ns(L)), 300, 2500, 1) * np.sin(np.pi * np.linspace(0, 1, ns(L))) * 0.25, tm, r.uniform(-0.7, 0.7))
        tm += r.uniform(0.6, 1.2)
    return out * _lin_env(n, [(0, 0), (0.4, 1), (dur - 0.6, 1), (dur, 0)])[None, :]


def bullock_cart(dur, r):
    """an overloaded bullock cart: wheel squeaks every turn, the frame groaning under the load, neck bells, hooves"""
    n = ns(dur + 0.5)
    out = np.zeros((2, n))
    tm, k = 0.1, 0
    while tm < dur:
        c = creak(0.28, r, 300 + 40 * (k % 2), 420 + 50 * (k % 2), WOOD, [(0, 0), (0.3, 1), (0.7, 0.8), (1, 0)], rough=0.1, noise=0.02, scale=1.25)
        _put(out, c * 0.5, tm, 0.45 if k % 2 else 0.2)
        tm += 0.42 * r.uniform(0.95, 1.05)
        k += 1
    _put(out, creak(dur, r, 18, 30, TIMBER, [(0, 0), (0.2, 0.7), (0.6, 1.0), (1.0, 0.3)], rough=0.3, noise=0.04) * 0.45, 0.0, 0.3)
    tm, k = 0.05, 0
    while tm < dur:
        _put(out, lp(I.ghanti(r.uniform(900, 1250), 0.4, r, dur=0.7), 4000, 1) * 0.35, tm, 0.35 + 0.1 * (k % 2))
        tm += 0.38 * r.uniform(0.9, 1.1)
        k += 1
    out += footsteps(dur, r, [(2.4, 0.3, 0.5), (2.3, 0.5, 0.45)], surface="dirt", grow=False)[:, :n] * 0.6
    return out


def copper_heaps(dur, r, peak):
    """copper heaps growing like hills: layered cascades getting denser and brighter, a rising low mass rumble,
    shovel scrapes on top; peaks at `peak` s, then drops away into the dive"""
    n = ns(dur + 0.4)
    t = np.arange(n) / SR
    u = np.clip(t / peak, 0, 1)
    after = np.exp(-np.maximum(t - peak, 0) / 0.18)
    env = (0.2 + 0.8 * u ** 1.6) * after
    far = cascade(dur + 0.4, r, 80 + 600 * u ** 2, env, "copper", ring=0.9, muffle=3500, width=0.95)[:, :n]
    near = cascade(dur + 0.4, r, 15 + 250 * u ** 2.5, env, "copper", ring=0.8, width=0.7)[:, :n]
    out = far * 0.6 + near * 0.55
    out += widen(lp(colored(n, r, 1.8), 160, 2) * (0.15 + 0.85 * u ** 2) * after * 1.2, r, 13, 0.8)
    tm = peak * 0.25
    while tm < peak - 0.1:
        L = 0.3
        tl = tt(L)
        sc = bp(r.standard_normal(len(tl)), 700, 4500, 1) * np.sin(np.pi * tl / L) ** 2 * 0.4
        sc += cascade(L, r, 120, np.sin(np.pi * tl / L) ** 2, "copper", ring=0.6, width=0.3).mean(0)[: len(tl)] * 0.4
        _put(out, sc, tm, r.uniform(-0.5, 0.5))
        tm += r.uniform(0.5, 0.75)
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


def dive(dur, centre, r):
    """transition 4: the camera dives into the copper heap: a deep falling whoosh, a wide wash of coins closing in,
    then the pocket's fabric 'whump'"""
    n = ns(dur + 0.4)
    t = np.arange(n) / SR
    out = np.zeros((2, n))
    _put(out, widen(whoosh(dur, r, centre, 2600, 280, 1.1, 0.15, 0.3), r, 13, 1.0), 0.0)
    e = np.clip(t / centre, 0, 1) ** 1.5 * np.exp(-np.maximum(t - centre, 0) / 0.1)
    out += cascade(dur + 0.4, r, 1500 * e + 20, e, "copper", ring=0.6, width=1.0)[:, :n] * 0.8
    _put(out, pat(r, "cloth", 0.8), centre + 0.02, 0.0)
    return out


# ---------------------------------------------------------------- POCKET
def pocket_jingle(dur, r):
    """modern coins jingling out of a school-uniform pocket (steel, muffled by the cloth, shaken)"""
    n = ns(dur + 0.3)
    t = np.arange(n) / SR
    am = 0.5 + 0.5 * np.sin(TAU * 6.0 * t) ** 2
    env = am * _lin_env(n, [(0, 0), (0.05, 1), (dur, 0.7), (dur + 0.3, 0)])
    out = cascade(dur + 0.3, r, 70 * am + 5, env, "steel", ring=0.5, muffle=6000, width=0.4)[:, :n]
    return out + widen(bp(colored(n, r, 0.5), 900, 4500, 1) * env * 0.08, r, 7, 0.8)


def canteen(dur, r):
    """school canteen: kids' chatter, steel plates and tumblers, a frying kadai, a fan"""
    out = murmur(dur, r, 9, 0.85, 3000, 1.4)
    tm = r.uniform(0.2, 0.8)
    while tm < dur - 0.3:
        x = modal(0.6, [(r.uniform(1400, 2600), 1.0, 0.25), (r.uniform(3200, 5200), 0.5, 0.15)], r)
        _put(out, _n(x) * r.uniform(0.15, 0.4), tm, r.uniform(-0.8, 0.8))
        tm += r.exponential(1 / 1.3) + 0.15
    out += sizzle(dur, r, 300, 0.25, 0.8)
    out += room_tone(dur, r, 1, 0.0, False) * 0.6
    return out


def counter_slap(r, metal="steel"):
    """palm slaps the 20-rupee coin onto the wooden counter: smack + counter thump + coin clack and a short ring"""
    d = 0.7
    n = ns(d)
    t = np.arange(n) / SR
    nz = r.standard_normal(n)
    y = bp(nz, 500, 6500, 1) * np.exp(-t / 0.006) * 1.2 + lp(nz, 1200, 2) * np.exp(-t / 0.012) * 0.6
    y += resbank(lp(nz, 1500, 1) * np.exp(-t / 0.006), [(f * r.uniform(.95, 1.05), q, g) for f, q, g in WOOD[:3]]) * 0.6
    y += np.sin(phase(140 * (1 + 0.3 * np.exp(-t / 0.008)))) * np.exp(-t / 0.035) * 0.6
    k0 = ns(0.004)
    y[k0:] += _n(coin(r, metal, f0=3900, dur=d - 0.004, ring=0.7))[: n - k0] * 0.45
    return fades(_n(y), 0.0, 0.08)


def coin_take(r):
    """the uncle slides the coin off the counter: a short scrape + tink"""
    d = 0.3
    t = tt(d)
    y = bp(r.standard_normal(len(t)), 2000, 6500, 1) * np.sin(np.pi * np.clip(t / 0.14, 0, 1)) * 0.5
    k0 = ns(0.14)
    y[k0:] += _n(coin(r, "steel", f0=3900, dur=d - 0.14, ring=0.5))[: len(t) - k0] * 0.3
    return fades(y, 0.002, 0.03)


def coin_bounce(r, rel_times):
    out = np.zeros((2, ns(rel_times[-1] + 0.6)))
    for k, tm in enumerate(rel_times):
        _put(out, pat(r, "skin", 0.6), tm, 0.1)
        _put(out, _n(coin(r, "steel", f0=3900 * (1.0 + 0.02 * k), dur=0.35, ring=0.8)) * 0.45, tm + 0.003, 0.1)
    return out


def deflate(dur, r):
    """the coin deflates like a balloon: a rubbery squeal falling in pitch with a jittery wobble, ending in a flappy
    'pbbbt', plus the air hiss"""
    n = ns(dur)
    t = np.arange(n) / SR
    u = np.clip(t / dur, 0, 1)
    f = 950 * (230 / 950) ** (u ** 0.9) * (1 + 0.05 * smooth_noise(n, r, 28.0))
    ph = phase(f)
    y = bp(sum(np.sin(k * ph) / k ** 0.9 for k in range(1, 14)), 300, 3500, 1)
    flap = 1 - 0.85 * np.clip((u - 0.62) / 0.15, 0, 1) * (0.5 + 0.5 * np.sign(np.sin(phase(32 + 10 * u))))
    amp = np.clip(t / 0.02, 0, 1) * np.clip((dur - t) / 0.06, 0, 1) * (0.8 + 0.2 * smooth_noise(n, r, 12))
    y = _n(y) * amp * flap
    hiss = hp(colored(n, r, 0.2), 2200, 2) * np.clip(t / 0.03, 0, 1) * np.exp(-t / (dur * 0.6)) * 0.18
    return fades(st(y * 0.8) + widen(hiss, r, 7, 0.8), 0.003, 0.05)


def spin_to_sunset(dur, centre, r):
    """transition 5: the spinning 20-rupee whirr hands over to the copper coin's, with a warm low sunset swell"""
    n = ns(dur + 0.4)
    t = np.arange(n) / SR
    out = np.zeros((2, n))
    xf = np.clip((t - centre + 0.12) / 0.24, 0, 1)
    a = spin_ring(dur + 0.4, r, "steel", 3900, 30, 18) * (1 - xf)
    b = spin_ring(dur + 0.4, r, "copper", 3100, 18, 12) * xf * np.exp(-np.maximum(t - centre, 0) / 0.35)
    out += st((a + b) * 0.1 * np.clip(t / 0.05, 0, 1))
    out += widen(lp(colored(n, r, 1.2), 500, 2) * np.clip(t / centre, 0, 1) ** 2 * np.exp(-np.maximum(t - centre, 0) / 0.3) * 0.5, r, 13, 1.0)
    _put(out, widen(whoosh(dur, r, centre, 500, 3000, 1.0, 0.2, 0.25), r, 11, 0.9) * 0.6, 0.0)
    return out


# ---------------------------------------------------------------- PUNCH
def sunset_wind(dur, r):
    out = breeze(dur, r, 0.8, 0.3, 900)
    out += pan(lp(bird_chirps(dur, r, 0.4, "blackbird"), 5000, 1) * 0.03, 0.4)
    return out


def ting_copy(r):
    """the identical-coin 'ting' (one sound, reused EXACTLY for every copy)"""
    x = _sum(I.glock(F(93), 0.85, r, dur=0.7), 0.45 * I.ghanti(F(93) * 2.0, 0.6, r, dur=0.7))
    return _n(fades(x * np.exp(-tt(0.7) / 0.2), 0.0, 0.1))


def tings(r, rel_times):
    one = ting_copy(r)
    out = np.zeros((2, ns(rel_times[-1] + 1.0)))
    for tm in rel_times:
        _put(out, one, tm, 0.3)
    return out


def boing(r):
    """cartoon spring 'boyoing' (the goldsmith pops up behind the battlement) + a quick fan of copies"""
    d = 0.6
    n = ns(d)
    t = np.arange(n) / SR
    wob = np.sin(TAU * 11 * t)
    f = 230 * (1 + 0.22 * np.exp(-t / 0.22) * wob) * (1 + 0.15 * np.exp(-t / 0.05))
    ph = phase(f)
    y = sum((1.0 / k) * np.sin(k * ph) for k in range(1, 18, 2))
    fc = 900 + 1400 * (0.5 + 0.5 * wob) * np.exp(-t / 0.25)
    y = shape(y, lambda T, Fq: 0.2 + np.exp(-0.5 * (np.log2(np.maximum(Fq[:, None], 20) / np.interp(T, t, fc)[None, :]) / 0.6) ** 2), 512, 128)
    out = st(_n(y * np.clip(t / 0.005, 0, 1) * np.exp(-t / 0.2)) * 0.9)
    for k in range(7):
        _put(out, _n(coin(r, "copper", f0=2600 * 1.06 ** k, dur=0.2, ring=0.4)) * 0.18, 0.1 + 0.022 * k, -0.4 + 0.12 * k)
    return fades(out, 0.0, 0.08)


# =====================================================================================================================
# RE-SYNC generators (locked picture, 2026-11-05): the actions the staged scenes added
# =====================================================================================================================
def mint_far(r, rel_times):
    """the mint worker keeps striking in the background of the hall: far, soft anvil clinks (hall-distant, dull)"""
    out = np.zeros((2, ns(rel_times[-1] + 1.0)))
    bank = [smith_hit(r, r.uniform(1050, 1250), 1.0, 0.6) for _ in range(3)]
    for k, tm in enumerate(rel_times):
        _put(out, lp(bank[k % 3], 3500, 2) * r.uniform(0.7, 1.0), tm, -0.45)
    return out


def juggle_hot(dur, r, pats=(0.0, 0.22, 0.40)):
    """snatched in mid-air and juggled hot: a grab, quick palm pats with coin tinks, finger-shake swishes, sizzle"""
    d = dur + 0.5
    n = ns(d)
    t = np.arange(n) / SR
    out = np.zeros((2, n))
    for k, tm in enumerate(pats):
        _put(out, pat(r, "skin", 1.0 if k == 0 else 0.7), tm, -0.15 + 0.15 * k)
        _put(out, _n(coin(r, "copper", f0=2700 * 1.1 ** k, dur=0.25, ring=0.6)) * 0.4, tm + 0.004, -0.1 + 0.1 * k)
    for k in range(len(pats) - 1):
        w = whoosh(0.14, r, 0.05, 900, 3800, 0.7, 0.05, 0.3) * (1 + 0.5 * np.sin(TAU * 26 * tt(0.14)))
        _put(out, w * 0.45, pats[k] + 0.07, 0.2 - 0.3 * k)
    out += sizzle(d, r, 900) * (np.exp(-t / (dur * 0.7)) * np.clip(t / 0.02, 0, 1))[None, :] * 1.5
    return fades(out, 0.0, 0.15)


def coin_hops(r, rel_times, gains, metal="silver"):
    """coins hopping on the wooden bottom of an empty chest: one dry 'tink' + hollow box per landing"""
    out = np.zeros((2, ns(rel_times[-1] + 0.8)))
    t = tt(0.3)
    for k, (tm, g) in enumerate(zip(rel_times, gains)):
        nz = r.standard_normal(len(t))
        tok = resbank(bp(nz, 400, 3000, 1) * np.exp(-t / 0.003), [(260, 7, 1.0), (560, 9, 0.6), (1150, 10, 0.3)])
        x = _n(coin(r, metal, dur=0.3, ring=0.55)) * 0.8 + _n(tok) * 0.3
        _put(out, x * g, tm, -0.3 + 0.3 * (k % 3))
    return out


def coin_hop_catch(dur, r):
    """the stamped coin bounces off the mattress, spinning, into his hand: soft bump, spin flutter, palm catch"""
    out = np.zeros((2, ns(dur + 0.4)))
    _put(out, lp(r.standard_normal(ns(0.08)), 500, 2) * np.exp(-tt(0.08) / 0.015) * 0.5, 0.0)
    ring = spin_ring(dur, r, "copper", 3200, 22, 30) * np.sin(np.pi * np.clip(tt(dur) / dur, 0, 1)) ** 0.5
    _put(out, ring * 0.12, 0.0, 0.1)
    _put(out, palm_catch(r), dur, 0.1)
    return out


def paper_fling(dur, r):
    """the decree flung and unrolling: a paper whoosh-flap at the fling, the unrolling rustle later (rel 0.59 -> end)"""
    out = np.zeros((2, ns(dur + 0.5)))
    w = whoosh(0.4, r, 0.12, 700, 3800, 0.9, 0.15, 0.35) * (1 + 0.6 * np.sin(TAU * 16 * tt(0.4)))
    _put(out, w * 0.6, 0.0, -0.2)
    a = min(0.59, dur * 0.5)
    _put(out, crinkle(max(dur - a, 0.2), r, 1.3) * 0.7, a)
    return out


def paper_flap(r):
    """the decree leaves his hand: a quick paper flap + flutter"""
    d = 0.35
    w = whoosh(d, r, 0.06, 1000, 5000, 0.8, 0.1, 0.4) * (1 + 0.7 * np.sin(TAU * 21 * tt(d)))
    return widen(w, r, 6, 0.7)


def paper_land(r):
    """the rolled decree lands on the mattress: a soft paper-and-rod 'flup'"""
    d = 0.25
    t = tt(d)
    nz = r.standard_normal(len(t))
    y = lp(nz, 900, 2) * np.exp(-t / 0.02) + bp(nz, 1200, 5000, 1) * np.exp(-t / 0.008) * 0.6
    return fades(_n(y), 0.0, 0.03)


def rod_bumps(r, rel_times):
    """the decree roll drops off the dais steps: a wooden rod 'tok' + paper slap per step, each lower"""
    out = np.zeros((2, ns(rel_times[-1] + 0.6)))
    for k, tm in enumerate(rel_times):
        x = _sum(I.block(880 - 70 * k, 0.8, r) * 0.8, pat(r, "paper", 0.6) * 0.8)
        _put(out, x * (1.0 - 0.08 * k), tm, 0.05 + 0.1 * k)
    return out


def court_hmms(r, rel_times):
    out = np.zeros((2, ns(rel_times[-1] + 0.8)))
    for k, tm in enumerate(rel_times):
        _put(out, court_hmm(r) * (1.0 if k == 0 else 0.8), tm)
    return out


def toss_catch(dur, r, metal="copper", whip=True):
    """a coin tossed from one hand to another: flick ping, spinning flutter across, (the lens whips), palm catch"""
    out = np.zeros((2, ns(dur + 0.6)))
    _put(out, coin_flick(r, metal) * 0.55, 0.0, -0.3)
    rg = spin_ring(dur, r, metal, 3300, 20, 26) * np.sin(np.pi * np.clip(tt(dur) / dur, 0, 1)) ** 0.6
    _put(out, np.stack([rg * np.linspace(1.2, 0.4, len(rg)), rg * np.linspace(0.4, 1.2, len(rg))]) * 0.1, 0.0)
    if whip:
        _put(out, widen(whoosh(dur + 0.1, r, dur * 0.4, 400, 2600, 0.9, 0.15, 0.3), r, 10, 0.9) * 0.55, 0.0)
    _put(out, palm_catch(r), dur, 0.3)
    return out


def twin_ting(r, m=93):
    """coin and pot flash the same glint: two 'ting's on the same note, a hair apart"""
    out = np.zeros((2, ns(1.2)))
    x = _n(fades(I.glock(F(m), 0.8, r, dur=0.8) * np.exp(-tt(0.8) / 0.3), 0.0, 0.1))
    _put(out, x * 0.8, 0.0, -0.3)
    _put(out, x * 0.7, 0.045, 0.35)
    return out


def weeble(r, rel_times):
    """a weeble rocking about its base: a soft rubbery 'wob' on each extreme, dying away"""
    out = np.zeros((2, ns(rel_times[-1] + 0.6)))
    for k, tm in enumerate(rel_times):
        d = 0.3
        t = tt(d)
        f = (150 - 10 * k) * (1 + 0.18 * np.exp(-t / 0.08) * np.sin(TAU * 7 * t))
        y = (np.sin(phase(f)) + 0.3 * np.sin(2 * phase(f))) * np.exp(-t / 0.09) * np.clip(t / 0.01, 0, 1)
        y += lp(r.standard_normal(len(t)), 600, 2) * np.exp(-t / 0.02) * 0.4
        _put(out, y * 0.6 ** k, tm, (-0.25, 0.25)[k % 2])
    return out


def snap_zip(r):
    """the snap-zoom: a very short bright zip, ending at the event (anchor = end)"""
    d = 0.08
    y = whoosh(d, r, d * 0.8, 1500, 7000, 0.6, 0.01, 0.5)
    return widen(fades(y, 0.004, 0.006), r, 4, 0.6), d


def dig(r):
    """digging one silver coin out of the copper: coins shift and slide, then a bright silver tink as it comes free"""
    out = np.zeros((2, ns(0.8)))
    _put(out, cascade(0.25, r, 160, np.exp(-tt(0.25) / 0.1), "copper", ring=0.5, muffle=4500, width=0.4) * 0.6, 0.0)
    _put(out, _n(coin(r, "silver", dur=0.5, ring=1.0)) * 0.6, 0.22, 0.15)
    return out


def eye_push(dur, r):
    """the lens pushes into the money changer's eye: a rising zoom whoosh + a soft tonal riser + a blink at the end"""
    n = ns(dur + 0.3)
    t = np.arange(n) / SR
    out = np.zeros((2, n))
    _put(out, widen(whoosh(dur, r, dur * 0.85, 300, 3500, 1.0, 0.1, 0.3), r, 11, 0.9) * 0.8, 0.0)
    u = np.clip(t / dur, 0, 1)
    f = 260 * (5.0 ** (u ** 1.6))
    tone = (np.sin(phase(f)) + 0.25 * np.sin(2 * phase(f))) * u ** 2 * np.clip((dur + 0.05 - t) / 0.1, 0, 1) * 0.12
    out += widen(tone, r, 9, 0.8)
    env = _lin_env(n, [(0, 0), (dur * 0.6, 0.2), (dur, 1.0), (dur + 0.3, 0)])
    out += grains(dur + 0.3, r, 50, lambda tm: (3000, 7500), env, (0.04, 0.2), soft=0.4) * 0.25
    return fades(out, 0.05, 0.1)


def sticker_spin(dur, r):
    """transition 2: out of the eye into a gold-star sticker spinning on a fingertip: sparkle + a light paper whirl"""
    n = ns(dur + 0.3)
    t = np.arange(n) / SR
    out = np.zeros((2, n))
    _put(out, sparkle_ting(r, 98, 0.5), 0.1)
    fl = (0.5 + 0.5 * np.sin(phase(np.full(n, 3.1 * 2)))) ** 2
    paper = bp(colored(n, r, 0.4), 1500, 7000, 1) * fl * np.clip(t / 0.15, 0, 1) * np.clip((dur - t) / 0.1, 0, 1) * 0.12
    out += widen(paper, r, 6, 0.7)
    return out


def sticker_slap(r):
    """the teacher SLAPS the sticker onto her notebook: palm smack + notebook thump + paper"""
    d = 0.4
    t = tt(d)
    nz = r.standard_normal(len(t))
    y = bp(nz, 500, 6000, 1) * np.exp(-t / 0.006) * 1.1 + lp(nz, 1400, 2) * np.exp(-t / 0.012) * 0.7
    y += np.sin(phase(150 * (1 + 0.3 * np.exp(-t / 0.008)))) * np.exp(-t / 0.04) * 0.5
    y += pops(d, r, 300, np.exp(-t / 0.05), (2000, 6000), 0.0006).mean(0) * 0.4
    return fades(_n(y), 0.0, 0.05)


def whip(dur, r, f_lo=350, f_hi=3200, peak=0.35, air=0.35, level=1.0):
    """a camera whip: a fast motion-blur whoosh (early peak, short tail)"""
    y = whoosh(dur, r, dur * peak, f_lo, f_hi, 0.9, dur * 0.3, air)
    return widen(y, r, 12, 1.0) * level


def flight_whoosh(dur, r, flutter=0.0):
    """a longer camera flight: a broad airy whoosh (optionally with paper flutter riding it)"""
    out = widen(whoosh(dur, r, dur * 0.4, 220, 2000, 1.2, dur * 0.45, 0.25), r, 13, 1.0)
    if flutter:
        n = out.shape[1]
        out += paper_flutter(n / SR, r, 1.2) * flutter * np.sin(np.pi * np.clip(np.arange(n) / n, 0, 1))[None, :]
    return out


def giggles(dur, r, voices=5):
    """kids trading sly looks: short muffled 'hee-hee' giggles, here and there"""
    out = np.zeros((2, ns(dur + 0.6)))
    for v in range(voices):
        t0 = r.uniform(0, max(dur - 0.4, 0.05))
        base = r.uniform(300, 420)
        for k in range(int(r.integers(2, 4))):
            d = r.uniform(0.07, 0.1)
            n = ns(d)
            tl = np.arange(n) / SR
            f0 = base * (1.1 - 0.15 * tl / d) * (1 + 0.04 * k)
            forms = np.tile(np.array([400.0, 2300.0, 3000.0, 3800.0]), (n, 1))
            amp = np.sin(np.pi * tl / d) ** 0.8
            y = vox(f0, forms, amp, r, 1.3, tilt=1.1, breath=0.6, fmax=5000)
            _put(out, lp(y, 4000, 1) * r.uniform(0.3, 0.6), t0 + k * r.uniform(0.11, 0.15), r.uniform(-0.8, 0.8))
    return out


def plips(r, rel_times):
    out = np.zeros((2, ns(rel_times[-1] + 0.4)))
    for k, tm in enumerate(rel_times):
        _put(out, sweat_drop(r) * (1.0 - 0.1 * k), tm, 0.35)
    return out


def bonks(r, rel_times):
    """coins bonking a turban: a soft hollow cartoon 'bonk' + the coin's ting, three times"""
    out = np.zeros((2, ns(rel_times[-1] + 0.8)))
    for k, tm in enumerate(rel_times):
        _put(out, bonk(r) * (1.0 - 0.12 * k), tm, 0.05 * k)
        _put(out, _n(coin(r, "copper", f0=3000 + 250 * k, dur=0.4, ring=0.9)) * 0.45, tm + 0.006, 0.15)
    return out


def time_swirl(dur, centre, r):
    """the TIME dissolve (three years pass): a swirling whoosh circling the stereo field, ticking that speeds up into a
    blur, a reverse shimmer into the centre and a soft chime as the old Sultan appears"""
    n = ns(dur + 0.8)
    t = np.arange(n) / SR
    out = np.zeros((2, n))
    w = whoosh(dur, r, centre, 300, 2600, 1.1, dur - centre + 0.2, 0.3)
    th = (0.8 * np.sin(TAU * (1.2 + 2.5 * np.clip(t[: len(w)] / dur, 0, 1)) * t[: len(w)]) + 1) * np.pi / 4
    _put(out, np.stack([w * np.cos(th), w * np.sin(th)]) * 0.7, 0.0)
    tm, gap = 0.0, 0.16
    while tm < centre:
        _put(out, I.block(2400 if int(tm / 0.01) % 2 else 1900, 0.5, r) * 0.18 * (0.5 + tm / centre), tm, 0.5 * np.sin(tm * 9))
        gap *= 0.84
        tm += max(gap, 0.025)
    env = _lin_env(n, [(0, 0), (centre, 1.0), (centre + 0.5, 0.2), (dur + 0.8, 0)])
    out += grains(dur + 0.8, r, 70, lambda x: (2500, 7000), env, (0.05, 0.3), soft=0.4) * 0.22
    _put(out, I.glock(F(86), 0.5, r, dur=1.2) * 0.35, centre, 0.0)
    return fades(out, 0.05, 0.3)


def wing_flaps(r, dur=0.7):
    """a pigeon bolting: wing claps then fast flaps flying away (quieter, higher, panning off)"""
    n = ns(dur)
    t = np.arange(n) / SR
    out = np.zeros((2, n))
    tm, k = 0.0, 0
    while tm < dur - 0.05:
        L = ns(0.05)
        tl = np.arange(L) / SR
        y = bp(r.standard_normal(L), 400, 3500, 1) * np.sin(np.pi * tl / 0.05) ** 2
        a = (1.0 if k < 2 else 0.8) * np.exp(-tm / (dur * 0.6))
        _put(out, y * a, tm, min(0.9, 0.2 + tm * 1.2))
        tm += 1 / 9.0 * r.uniform(0.9, 1.1)
        k += 1
    return lp(out, 7000, 1)


def coin_burst(r, metals=("copper",), n_air=1.6, land=1.4, rate=60.0):
    """coins bursting up into the air and scattering down on stone: a jingling whoosh, then landing clinks"""
    out = np.zeros((2, ns(n_air + land + 0.6)))
    _put(out, widen(whoosh(0.5, r, 0.12, 600, 4200, 0.9, 0.2, 0.3), r, 9, 0.9) * 0.5, 0.0)
    for m in metals:
        jt = cascade(0.35, r, 220, np.exp(-tt(0.35) / 0.15), m, ring=0.8, width=0.8)
        _put(out, jt * 0.5 / len(metals), 0.0)
    t_land = np.linspace(0.4, 0.4 + land, ns(land))
    env = np.exp(-(t_land - 0.4) / (land * 0.45))
    for m in metals:
        _put(out, cascade(land, r, rate * env + 2, env, m, ring=0.9, width=0.9) * 0.6 / len(metals), 0.4)
    return out


def land_thump(r):
    """feet landing on the parapet stone: a body thump + dust"""
    d = 0.5
    t = tt(d)
    nz = r.standard_normal(len(t))
    y = np.sin(phase(85 * (1 + 0.4 * np.exp(-t / 0.01)))) * np.exp(-t / 0.06) + lp(nz, 500, 2) * np.exp(-t / 0.02)
    y += bp(nz, 1500, 6000, 1) * np.clip(t / 0.02, 0, 1) * np.exp(-t / 0.12) * 0.15
    return fades(_n(y), 0.0, 0.05)


def herald_strokes(r, rel_times, big_last=True):
    """the herald's nagara on screen: light march strokes, the last one the big hit (on 'silver')"""
    out = np.zeros((2, ns(rel_times[-1] + 1.6)))
    for k, tm in enumerate(rel_times):
        last = big_last and k == len(rel_times) - 1
        x = I.nagara(1.0 if last else 0.55, r, f=64 if last else 76, dur=1.4 if last else 0.6)
        if not last:
            x *= np.exp(-tt(0.6) / 0.2)
        _put(out, x * (1.0 if last else 0.45), tm, -0.25)
    return out


def drum_roll(dur, r, rate=7.5):
    """the herald's roll: nagara strokes at `rate` per side, crescendo"""
    out = np.zeros((2, ns(dur + 0.5)))
    for t_, v in I.roll_times(0.0, dur, rate * 2, 0.15, 0.6, r, 1.4):
        _put(out, I.nagara(0.5, r, f=82, dur=0.3) * np.exp(-tt(0.3) / 0.08) * v, t_, -0.25 + 0.1 * np.sin(t_ * 40))
    return out


def glints(r, rel_times):
    """gold / silver glints: tings alternating warm (gold) and bright (silver)"""
    out = np.zeros((2, ns(rel_times[-1] + 1.2)))
    for k, tm in enumerate(rel_times):
        m = (93, 100)[k % 2] + (k // 2)
        x = _n(fades(I.glock(F(m), 0.8, r, dur=0.9) * np.exp(-tt(0.9) / 0.35), 0.0, 0.1))
        _put(out, x * (0.8 - 0.06 * k), tm, -0.5 + 0.2 * k)
    return out


def dizzy_twinkle(dur, r):
    """cartoon dizzy stars circling a fainted head: little bells circling the stereo field"""
    out = np.zeros((2, ns(dur + 0.6)))
    tm, k = 0.0, 0
    while tm < dur:
        _put(out, I.glock(F((98, 101, 105, 101)[k % 4]), 0.35, r, dur=0.5) * 0.4, tm, 0.7 * np.sin(k * 1.6))
        tm += 0.12
        k += 1
    return lp(out, 9000, 1)


def hooves_walk(dur, r):
    """a horse walking on a dusty road: four-beat clip-clop, soft"""
    out = np.zeros((2, ns(dur + 0.4)))
    tm, k = 0.0, 0
    while tm < dur:
        L = ns(0.1)
        tl = np.arange(L) / SR
        y = bp(r.standard_normal(L), 300, 2500, 1) * np.exp(-tl / 0.012) + np.sin(phase(np.full(L, 180.0))) * np.exp(-tl / 0.02) * 0.4
        _put(out, y * (0.9 if k % 2 == 0 else 0.6) * r.uniform(0.8, 1.0), tm, 0.35)
        tm += (0.16, 0.24)[k % 2] * r.uniform(0.95, 1.05)
        k += 1
    return lp(out, 5000, 1)


def dive_tip(dur, tip, centre, r):
    """transition 4: the lens dives at the treasurer (whoosh down), tips into the coins at `tip` (a wide wash of
    coins closing in), through the dissolve at `centre`, out as the pocket's fabric 'whump'"""
    n = ns(dur + 0.4)
    t = np.arange(n) / SR
    out = np.zeros((2, n))
    _put(out, widen(whoosh(dur, r, tip, 2600, 300, 1.1, dur - tip, 0.3), r, 13, 1.0), 0.0)
    e = np.clip((t - tip + 0.15) / 0.2, 0, 1) * np.exp(-np.maximum(t - centre, 0) / 0.12)
    out += cascade(dur + 0.4, r, 1400 * e + 10, e, "copper", ring=0.6, width=1.0)[:, :n] * 0.8
    _put(out, pat(r, "cloth", 0.8), centre + 0.03, 0.0)
    return out


def phone_six(dur, r):
    """cricket on the uncle's phone: a tiny bat 'tok', then a tinny stadium roar through a phone speaker"""
    n = ns(dur)
    t = np.arange(n) / SR
    crowd = murmur(dur, r, 10, 0.2, 3500, 1.0)
    roar = bp(colored(n, r, 0.5), 500, 3000, 2)
    env = np.clip((t - 0.08) / 0.12, 0, 1) * np.clip((dur - t) / 0.25, 0, 1)
    y = (crowd.mean(0) * 0.8 + roar * 0.35 * (0.7 + 0.3 * smooth_noise(n, r, 3))) * env
    y = np.tanh(bp(y, 600, 3400, 2) * 4) * 0.4
    L = ns(0.08)
    y[:L] += modal(0.08, [(1450, 1.0, 0.012), (2900, 0.4, 0.006)], r) * 0.8
    return st(y)


def munches(r, rel_times):
    """samosa crunches: short dry pastry crackle bursts"""
    out = np.zeros((2, ns(rel_times[-1] + 0.4)))
    for k, tm in enumerate(rel_times):
        d = 0.18
        tl = tt(d)
        env = np.clip(tl / 0.006, 0, 1) * np.exp(-tl / 0.05)
        y = pops(d, r, 900 * env + 5, env, (1500, 6000), 0.0008).mean(0) + bp(r.standard_normal(len(tl)), 700, 4000, 1) * env * 0.4
        _put(out, y * r.uniform(0.7, 1.0), tm, -0.35)
    return out


def swoop_land(dur, r):
    """transition 5: the 20-rupee spin hands over to the copper coin swooping down under the eave into his palm"""
    out = np.zeros((2, ns(dur + 0.6)))
    _put(out, widen(whoosh(dur, r, dur * 0.7, 2400, 500, 1.0, 0.15, 0.3), r, 11, 0.9) * 0.55, 0.0)
    rg = spin_ring(dur, r, "copper", 3100, 22, 12) * np.clip(tt(dur) / 0.1, 0, 1)
    _put(out, rg * 0.1, 0.0)
    sw = lp(colored(ns(dur), r, 1.2), 500, 2) * (np.clip(tt(dur) / dur, 0, 1) ** 2) * 0.4
    _put(out, widen(sw, r, 13, 1.0), 0.0)
    return out
