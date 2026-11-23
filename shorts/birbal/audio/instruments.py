# Synthesized instruments for the "Birbal's Khichdi" score, forked unchanged from the Mysore rockets kit (own additive /
# modal / source-filter synthesis, numpy + scipy). This film's score uses: tanpura, bansuri, sarangi, tabla, pizzicato,
# santoor, swarmandal, glockenspiel, manjira; the SFX use the wood block for the chattering teeth and the glock.
# (rockets kit notes follow)
# Synthesized instruments for the Mysore rockets score (own additive / modal / source-filter synthesis, numpy + scipy),
# forked from the Tughlaq kit: tanpura, tabla, dhol, dhak, nagara, tasha, the phrase engine (bansuri / shehnai / conch,
# now with Carnatic gamaka oscillations), harmonium, sitar, swarmandal, bells, manjira, choir, brass (+ a cornet), timpani,
# cymbal, glockenspiel, santoor, rubab, sarangi, daf, whistle, pizzicato, snap, clap, wood block, snare.
# NEW for 1780 Pollilur -> 1814 Baltimore (bottom of the file): NADASWARAM (Tamil long double reed) and THAVIL (its
# barrel drum), mridangam strokes, the sruti drone, the British FIFE, the rope FIELD DRUM and the BASS DRUM, a string
# section (pad / tremolo), a bassoon, the concertina (sea lilt) and a penny whistle.
import os
import numpy as np
from scipy import signal
from dsp import (SR, TAU, ns, tt, rng, lp, hp, bp, reson, peq, colored, smooth_noise, ramp, fades, shape, phase, modal,
                 wavetable, wt_osc, env_ar, pan, st, res_mode, cheb_stack)

SA = 62  # Sa = D4. Court + fort: D Hijaz (S r G m P d n), village: D Khamaj, heroic: D major; school: G major
DEG = {"S": 0, "r": 1, "R": 2, "g": 3, "G": 4, "m": 5, "M": 6, "P": 7, "d": 8, "D": 9, "n": 10, "N": 11}


def m2f(m):
    return 440.0 * 2 ** ((m - 69) / 12.0)


def sw(tok, sa=SA):
    """sargam token -> midi: 'P' = A4, "S'" = D5, '.P' = A3, "n'" = C6 ..."""
    dn = tok.count(".")
    up = tok.count("'")
    core = tok.replace(".", "").replace("'", "")
    return sa + DEG[core] + 12 * (up - dn)


def _env(n, att, dur_n, rel, curve=1.5):
    e = np.ones(n)
    a = max(1, ns(att))
    e[:a] = np.linspace(0, 1, a) ** curve
    if dur_n < n:
        e[dur_n:] *= np.linspace(1, 0, n - dur_n) ** 2
    return e


def _norm(y):
    return y / (np.max(np.abs(y)) + 1e-12)


# ================================================================ tanpura
_TP_CACHE = {}


def _bloom_sum(n, f, K, amp_k, tau_k, bloom, r, det=0.00012, ctrl=96, fmax=7000.0):
    """decaying harmonics k*f (2-pole resonators), grouped in third-octave bands; each band is multiplied by its own
    time-varying factor bloom(band_centre_hz, t_ctrl) (the jawari formant), evaluated at control rate"""
    groups = {}
    imp = np.zeros(n)
    imp[0] = 1.0
    for k in range(1, K + 1):
        fk = k * f * (1 + r.normal(0, det))
        if fk > fmax:
            break
        g = int(np.floor(3 * np.log2(fk / 50.0)))
        x = res_mode(n, fk, amp_k(k), tau_k(k), r.uniform(0, TAU), imp)
        if g not in groups:
            groups[g] = x
        else:
            groups[g] += x
    m = n // ctrl + 2
    tc = np.arange(m) * ctrl / SR
    xs = np.arange(n, dtype=np.float64)
    xc = np.arange(m) * float(ctrl)
    y = np.zeros(n)
    for g, buf in groups.items():
        env = np.interp(xs, xc, bloom(50.0 * 2 ** ((g + 0.5) / 3), tc))
        np.multiply(buf, env, out=buf)
        y += buf
    return y


def tanpura_pluck(f, r, dur=4.6, jaw=1.0, decay=3.0):
    """one tanpura string: rich harmonic spectrum whose 'jawari' formant blooms from ~4.4 kHz down to ~0.95 kHz and
    keeps breathing; high harmonics decay slowly (the buzz sustains), tiny per-harmonic detune = living shimmer"""
    n = ns(dur)
    t = np.arange(n) / SR
    K = int(min(70, 7000 / f))
    pos = r.uniform(0.11, 0.15)
    rate, ph0 = r.uniform(0.25, 0.45), r.uniform(0, TAU)
    fcur = lambda T: 950 + 3400 * np.exp(-T / 0.6) + 260 * np.sin(TAU * rate * T + ph0)
    bloom = lambda fc, T: 1 + 3.6 * jaw * np.exp(-0.5 * ((np.log2(fc) - np.log2(fcur(T))) / 0.5) ** 2)
    y = _bloom_sum(n, f, K, lambda k: k ** -0.95 * (0.35 + abs(np.sin(np.pi * k * pos))), lambda k: decay / (1 + 0.04 * (k - 1)), bloom, r)
    y *= 1 - np.exp(-t / 0.006)
    y = lp(y, 6500, 2)
    return fades(_norm(y), 0.001, 0.4)


_TP_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "_cache", "tanpura")
_TP_VERSION = "v3"


def _tp_variant(m, v, jaw):
    key = (m, v, round(jaw, 2))
    if key not in _TP_CACHE:
        os.makedirs(_TP_DIR, exist_ok=True)
        p = os.path.join(_TP_DIR, f"{_TP_VERSION}_{m}_{v}_{key[2]}.npy")
        if os.path.exists(p):
            _TP_CACHE[key] = np.load(p).astype(np.float64)
        else:
            x = tanpura_pluck(m2f(m), rng(1000 + m * 7 + v), jaw=jaw)
            np.save(p, x.astype(np.float32))
            _TP_CACHE[key] = x
    return _TP_CACHE[key]


def tanpura(t0, t1, r, sa=50, pa=45, low=38, cycle=3.0, jaw=1.0, first=0.0):
    """drone bed (2, n) covering [t0, t1]: Pa - Sa - Sa - low Sa plucked round a ~3 s cycle (each string rings ~4.6 s);
    returns (buffer, start time). first = how far into the cycle the bed starts (0 = on Pa)."""
    dur = t1 - t0
    n = ns(dur + 4.8)
    out = np.zeros((2, n))
    strings = [(pa, -0.3, 0.8), (sa, -0.08, 1.0), (sa, 0.12, 0.92), (low, 0.3, 0.62)]
    k = 0
    tm = -first * cycle
    while tm < dur:
        for j, (m, p, g) in enumerate(strings):
            ts = tm + j * cycle / 4 + r.normal(0, 0.025)
            if ts < -0.05 or ts >= dur:
                continue
            x = _tp_variant(m, int(r.integers(3)), jaw) * g * r.uniform(0.88, 1.0)
            a = ns(max(ts, 0.0))
            seg = pan(x, p)
            mm = min(seg.shape[1], n - a)
            out[:, a:a + mm] += seg[:, :mm]
        tm += cycle * r.uniform(0.97, 1.03)
        k += 1
    return out, t0


# ================================================================ tabla
_BOLS = {"dha": ("na", "ge"), "dhin": ("tin", "ge"), "dhi": ("tin", "ge"), "dhit": ("te", "ge"), "tin": ("tin", None),
         "tun": ("tun", None), "na": ("na", None), "ta": ("na", None), "te": ("te", None), "ti": ("te", None),
         "re": ("re", None), "ra": ("re", None), "tit": ("te", None), "ge": (None, "ge"), "ghe": (None, "ghe"),
         "ka": (None, "ke"), "ke": (None, "ke"), "ki": (None, "ke"), "kat": (None, "ke"), "dhe": ("te", "ge")}


def _dayan(kind, vel, r, f0, dur=0.9):
    t = tt(dur)
    n = len(t)
    nz = r.standard_normal(n)
    if kind == "na":      # rim stroke: ringing harmonic overtones 'tang'
        md = [(1, .42, .2), (2, 1.0, .3), (3, .6, .22), (4, .3, .13), (5, .13, .08), (6.03, .06, .05)]
        click, cg = 0.0006, 0.32
    elif kind == "tin":   # open stroke on the maidan: round, ringing
        md = [(1, 1.0, .46), (2, .42, .3), (3, .24, .18), (4, .09, .1)]
        click, cg = 0.0005, 0.16
    elif kind == "tun":   # centre stroke: fundamental only, long
        md = [(1, 1.0, .7), (2, .12, .26), (3, .04, .12)]
        click, cg = 0.0012, 0.06
    else:                 # te / re: damped closed strokes
        md = [(1, .55, .028), (2, .45, .022), (3, .25, .016)]
        click, cg = 0.0009, 0.25
    g = 1 + 0.025 * vel * np.exp(-t / 0.006)
    y = np.zeros(n)
    for ratio, a, tau in md:
        fk = f0 * ratio * (1 + r.normal(0, 0.0015))
        y += a * np.exp(-t / tau) * np.sin(phase(fk * g) + r.uniform(0, TAU))
    y *= 1 - np.exp(-t / 0.0008)
    y += hp(nz, 2500) * np.exp(-t / click) * cg
    if kind in ("te", "re"):
        y += bp(nz, 600 if kind == "te" else 900, 3800, 1) * np.exp(-t / (0.012 if kind == "te" else 0.008)) * 0.55
    return y


def _bayan(kind, vel, r, fb, ghe=0.0, dur=0.9):
    t = tt(dur)
    n = len(t)
    nz = r.standard_normal(n)
    if kind == "ke":
        y = lp(nz, 320, 2) * np.exp(-t / 0.016) * 1.4 + 0.5 * np.exp(-t / 0.03) * np.sin(TAU * fb * 1.1 * t)
        return y
    gl = ghe if kind == "ghe" else 0.0
    f = fb * (1 + 0.1 * np.exp(-t / 0.014)) * (1 + gl * (1 - np.exp(-t / 0.11)))
    ph = phase(f)
    y = (np.sin(ph) + 0.2 * np.sin(2 * ph + 0.3) + 0.05 * np.sin(3 * ph + 1.0)) * np.exp(-t / (0.5 if gl else 0.4))
    y *= 1 - np.exp(-t / 0.002)
    y += lp(nz, 500, 2) * np.exp(-t / 0.008) * 0.45
    return y


def tabla(bol, vel=0.7, r=None, sa=SA, fb=96.0, ghe=0.3, dur=0.9):
    """one tabla bol (dha, dhin, tin, tun, na, ta, te, ti, re, ge, ghe, ke, ka ...) -> mono"""
    r = r or rng(0)
    d, b = _BOLS[bol]
    f0 = m2f(sa) * (1 + r.normal(0, 0.002))
    y = np.zeros(ns(dur))
    if d:
        y += _dayan(d, vel, r, f0, dur) * (0.9 if b else 1.0)
    if b:
        y += _bayan(b, vel, r, fb * (1 + r.normal(0, 0.01)), ghe, dur) * (0.85 if d else 1.0)
    return fades(y * vel, 0.0002, 0.05)


# ================================================================ dhol / dhak / nagara / tasha
def dhol(kind, vel=0.8, r=None, dur=0.7):
    """Punjabi dhol: 'dagga' (bass stick), 'tilli' (thin stick, treble side), 'both', 'rim'"""
    r = r or rng(0)
    t = tt(dur)
    n = len(t)
    nz = r.standard_normal(n)
    y = np.zeros(n)
    if kind in ("dagga", "both"):
        f0 = 68 * r.uniform(0.98, 1.02)
        g = 1 + 0.32 * np.exp(-t / 0.011)
        for ratio, a, tau in [(1, 1.0, .3), (1.593, .32, .16), (2.135, .18, .1), (2.296, .1, .08)]:
            y += a * np.exp(-t / tau) * np.sin(phase(f0 * ratio * g) + r.uniform(0, TAU))
        y *= 1 - np.exp(-t / 0.0015)
        y += bp(nz, 180, 2200, 1) * np.exp(-t / 0.007) * 0.55
    if kind in ("tilli", "both", "rim"):
        if kind == "rim":
            z = modal(dur, [(1850, .8, .012), (3100, .4, .007)], r) + hp(nz, 2000) * np.exp(-t / 0.0015) * 0.6
        else:
            z = modal(dur, [(430 * r.uniform(.98, 1.02), 1.0, .06), (690, .6, .045), (985, .4, .035), (1360, .22, .025)], r)
            z += hp(nz, 1300) * np.exp(-t / 0.0022) * 0.9 + bp(nz, 900, 5000, 1) * np.exp(-t / 0.012) * 0.35
        y += z * (0.8 if kind == "both" else 1.0)
    return fades(y * vel, 0.0002, 0.05)


def dhak(kind, vel=0.8, r=None, dur=0.9):
    """Bengal dhak: 'dhaa' = thick stick on the bass head (big boom), 'tak' = thin stick near the rim"""
    r = r or rng(0)
    t = tt(dur)
    n = len(t)
    nz = r.standard_normal(n)
    if kind == "dhaa":
        f0 = 80 * r.uniform(0.98, 1.02)
        g = 1 + 0.18 * np.exp(-t / 0.016)
        y = np.zeros(n)
        for ratio, a, tau in [(1, 1.0, .45), (1.593, .5, .26), (2.135, .32, .18), (2.296, .26, .15), (2.653, .16, .12), (2.918, .1, .1)]:
            y += a * np.exp(-t / tau) * np.sin(phase(f0 * ratio * g) + r.uniform(0, TAU))
        y *= 1 - np.exp(-t / 0.0015)
        y += bp(nz, 900, 6000, 1) * np.exp(-t / 0.003) * 0.7 + modal(dur, [(190, .5, .05)], r)
    else:
        y = modal(dur, [(255 * r.uniform(.97, 1.03), 1.0, .085), (405, .7, .07), (560, .5, .055), (725, .3, .045), (940, .18, .035)], r)
        y += hp(nz, 1500) * np.exp(-t / 0.002) * 0.8
    return fades(y * vel, 0.0002, 0.06)


def kashi(vel=0.5, r=None, f=640.0, dur=0.9):
    """kansar / kashi: bell-metal plate struck with a stick (always with the dhak)"""
    r = r or rng(0)
    md = [(f * k, a, tau) for k, a, tau in [(1, .7, .38), (2.47, 1.0, .3), (3.76, .7, .22), (5.09, .45, .15), (6.83, .25, .1), (8.69, .12, .07)]]
    y = modal(dur, [(fk * r.uniform(.995, 1.005), a, tau) for fk, a, tau in md], r)
    t = tt(dur)
    y += hp(r.standard_normal(len(t)), 3000) * np.exp(-t / 0.0012) * 0.5
    return fades(lp(y, 9000, 2) * vel, 0.0003, 0.08)


def nagara(vel=0.8, r=None, f=86.0, dur=1.8):
    """royal kettle drum (pair played with sticks): timpani-like modes + a hard stick slap"""
    r = r or rng(0)
    t = tt(dur)
    md = [(f, 1.0, .9), (f * 1.505, .55, .6), (f * 1.98, .35, .42), (f * 2.44, .2, .3), (f * 2.9, .1, .2)]
    y = modal(dur, md, r, glide=0.04 * vel, glide_tau=0.05)
    nz = r.standard_normal(len(t))
    y += lp(nz, 600, 2) * np.exp(-t / 0.02) * 0.8 + bp(nz, 1200, 6000, 1) * np.exp(-t / 0.004) * 0.6
    return fades(y * vel, 0.0005, 0.1)


def tasha(vel=0.6, r=None, f=520.0, dur=0.35):
    """Maharashtrian tasha: small kettle drum, thin bamboo sticks (crisp, ringing)"""
    r = r or rng(0)
    t = tt(dur)
    nz = r.standard_normal(len(t))
    y = modal(dur, [(f * r.uniform(.98, 1.02), 1.0, .06), (f * 1.59, .55, .045), (f * 2.14, .35, .035), (f * 2.65, .2, .025)], r)
    y += hp(nz, 1800) * np.exp(-t / 0.0018) * 0.9 + bp(nz, 1500, 6500, 1) * np.exp(-t / 0.018) * 0.25
    return fades(lp(y, 9000, 2) * vel, 0.0002, 0.03)


def roll_times(t0, t1, rate, v0, v1, r, curve=1.3):
    out, t, i = [], t0, 0
    while t < t1:
        u = (t - t0) / max(t1 - t0, 1e-6)
        out.append((t + r.normal(0, 0.002), (v0 + (v1 - v0) * u ** curve) * (0.88 + 0.24 * (i % 2)) * r.uniform(0.92, 1.06)))
        t += 1.0 / rate
        i += 1
    return out


# ================================================================ phrase engine (bansuri, shehnai, conch)
def phrase_ctrl(notes, r, port=0.016, scoop=-35.0, scoop_tau=0.03, vib_rate=5.2, vib_depth=14.0, vib_delay=0.18,
                vib_ramp=0.25, a_att=0.012, a_rel=0.04, gate=0.96, drift=4.0, ctrl=1000, pre=0.12, post=0.4):
    """notes = [(t, dur, midi, vel[, opts])] -> (t0, f[n], a[n]) audio-rate pitch (Hz) and amplitude.
    opts: glide=s (meend from the previous pitch), kan=semis (grace note), bend=(semis, s) (slide in), shake=cents,
    gam=(semis, rate_hz[, delay_s]) (Carnatic gamaka: the pitch swings between the note and the note + semis)"""
    notes = sorted(notes, key=lambda x: x[0])
    t0 = notes[0][0] - pre
    t1 = max(x[0] + x[1] for x in notes) + post
    nc = int((t1 - t0) * ctrl) + 2
    tc = t0 + np.arange(nc) / ctrl
    logf = np.full(nc, np.nan)
    amp = np.zeros(nc)
    cents = np.zeros(nc)
    vib = np.zeros(nc)
    prev_end, prev_lf = -1e9, None
    for i, nt in enumerate(notes):
        ts, d, m, v = nt[:4]
        o = nt[4] if len(nt) > 4 else {}
        e = ts + d * gate
        nxt = notes[i + 1][0] if i + 1 < len(notes) else 1e9
        legato = (ts - prev_end) < 0.05
        a = int((ts - t0) * ctrl)
        b = min(int((min(e, nxt) - t0) * ctrl), nc)
        lf = np.log2(m2f(m))
        logf[a:b] = lf
        amp[a:b] = v
        if o.get("glide") and prev_lf is not None:
            g = int(o["glide"] * ctrl)
            g = max(1, min(g, b - a))
            logf[a:a + g] = np.linspace(prev_lf, lf, g)
        if o.get("kan") is not None:
            g = int(0.04 * ctrl)
            logf[a:a + g] = np.log2(m2f(m + o["kan"]))
        if o.get("bend"):
            sm, bt = o["bend"]
            g = max(1, min(int(bt * ctrl), b - a))
            cents[a:a + g] += sm * 100 * (1 - np.linspace(0, 1, g)) ** 1.5
        if o.get("shake"):
            k = np.arange(b - a) / ctrl
            cents[a:b] += o["shake"] * np.sin(TAU * 9.0 * k) * np.clip(k / 0.05, 0, 1)
        if o.get("gam"):
            gs_, gr_ = o["gam"][0], o["gam"][1]
            gd_ = o["gam"][2] if len(o["gam"]) > 2 else 0.06
            k = np.arange(b - a) / ctrl
            cents[a:b] += gs_ * 100 * (0.5 - 0.5 * np.cos(TAU * gr_ * np.maximum(k - gd_, 0))) * np.clip((k - gd_) / 0.05, 0, 1)
        if not legato and not o.get("glide"):
            k = np.arange(nc - a) / ctrl
            cents[a:] += scoop * np.exp(-k / scoop_tau)
        if d > 0.3:
            ln = b - a
            u = np.clip((np.arange(ln) / ctrl - vib_delay) / vib_ramp, 0, 1)
            vib[a:b] = np.maximum(vib[a:b], u)
        prev_end, prev_lf = e, lf
    idx = np.where(~np.isnan(logf))[0]
    logf = np.interp(np.arange(nc), idx, logf[idx])
    c = np.exp(-1 / (port * ctrl))
    logf = signal.lfilter([1 - c], [1, -c], logf - logf[0]) + logf[0]
    ka, kr = np.exp(-1 / (a_att * ctrl)), np.exp(-1 / (a_rel * ctrl))
    sm = np.zeros(nc)
    acc = 0.0
    for i in range(nc):
        cc = ka if amp[i] > acc else kr
        acc = cc * acc + (1 - cc) * amp[i]
        sm[i] = acc
    vr = vib_rate * (1 + 0.04 * smooth_noise(nc, r, 0.7, ctrl))
    cents += vib_depth * vib * np.sin(TAU * np.cumsum(vr) / ctrl + r.uniform(0, TAU))
    if nc > 64:
        dr = signal.sosfiltfilt(signal.butter(2, 2.0 / (ctrl / 2), output="sos"), r.standard_normal(nc))
        cents += drift * dr / (np.max(np.abs(dr)) + 1e-9)
    f = 2 ** logf * 2 ** (cents / 1200)
    n = int((t1 - t0) * SR)
    ta = np.arange(n) / SR
    return t0, np.interp(ta, tc - t0, f), np.interp(ta, tc - t0, sm)


def _breath_band(nz, f, width=0.1, nper=2048):
    n = len(nz)
    ta = np.arange(n) / SR
    fr_t = lambda T: np.interp(T, ta, f)
    y = shape(nz, lambda T, F: np.exp(-0.5 * (np.log2(np.maximum(F[:, None], 20) / fr_t(T)[None, :]) / width) ** 2), nper, 256)
    return y / (np.std(y) + 1e-9)


def bansuri(notes, r, breath=0.1, bright=0.16, air=0.02, **kw):
    """bamboo flute phrase: near-sine tone, breath band riding on the pitch, airy hiss, soft chiff. -> (t0, mono)"""
    kw.setdefault("vib_rate", 4.9)
    kw.setdefault("vib_depth", 13.0)
    kw.setdefault("scoop", -28.0)
    t0, f, a = phrase_ctrl(notes, r, **kw)
    n = len(f)
    ph = phase(f)
    y = np.sin(ph) + bright * np.sin(2 * ph + 0.4) + 0.35 * bright * np.sin(3 * ph + 1.1) + 0.1 * bright * np.sin(4 * ph + 2.1)
    nz = r.standard_normal(n)
    br = _breath_band(nz, f, 0.09)
    hiss = lp(hp(nz, 2200), 7500, 2)
    hiss /= np.std(hiss) + 1e-9
    on = np.clip(np.gradient(a) * SR * 0.025, 0, 1)
    on = lp(on, 60, 1)
    chiff = bp(nz, 1500, 6000, 1) * on * 0.5
    y = a * (y + breath * br * (0.6 + 0.4 * a)) + air * hiss * a ** 1.5 + chiff * 0.25
    return t0, fades(lp(y, 9000, 2), 0.005, 0.05)


def shehnai(notes, r, bright=1.0, buzz=0.03, **kw):
    """double-reed shehnai phrase: nasal formants (~1.25 / 2.9 kHz), louder = brighter, reed buzz. -> (t0, mono)"""
    kw.setdefault("vib_rate", 5.7)
    kw.setdefault("vib_depth", 17.0)
    kw.setdefault("port", 0.022)
    kw.setdefault("scoop", -45.0)
    t0, f, a = phrase_ctrl(notes, r, **kw)
    n = len(f)
    hop = 64
    fc, ac = np.append(f[::hop], f[-1]), np.append(a[::hop], a[-1])
    an = ac / (np.max(ac) + 1e-9)
    K = int(6800 / max(np.min(f), 200))
    amps = []
    for k in range(1, K + 1):
        lfk = np.log2(np.maximum(k * fc, 20))
        E = k ** -0.5 * (1 + 2.0 * np.exp(-0.5 * ((lfk - np.log2(1250)) / 0.45) ** 2)
                         + 1.0 * np.exp(-0.5 * ((lfk - np.log2(2900)) / 0.35) ** 2)) / (1 + (k * fc / 4800) ** 4)
        amps.append(E * an ** (0.35 * bright * (k - 1) / K) * (k * fc < 9000))
    y = cheb_stack(phase(f), amps, [0.9 * k for k in range(1, K + 1)], hop)
    nz = r.standard_normal(n)
    y = a * y / 2.2 + buzz * bp(nz, 1000, 4000, 1) * a
    return t0, fades(lp(y, 8000, 2), 0.005, 0.05)


def conch(dur, r, midi=62, vel=1.0, rise=0.18, overblow=True):
    """shankh blast: slides up into pitch, horn-like formants, breathy rasp, wavers; optional upward 'whoop'. -> mono"""
    notes = [(0.0, dur, midi, vel, {"bend": (-2.0, rise)})]
    t0, f, a = phrase_ctrl(notes, r, port=0.03, scoop=-60.0, scoop_tau=0.08, vib_rate=4.2, vib_depth=9.0, vib_delay=0.25,
                           a_att=0.07, a_rel=0.08, drift=9.0, pre=0.0, post=0.25)
    n = len(f)
    t = np.arange(n) / SR
    if overblow:
        u = np.clip((t - dur * 0.7) / 0.12, 0, 1)
        f = f * 2 ** (u * (1 - np.clip((t - dur * 0.9) / 0.1, 0, 1)) * 0.4)
    hop = 64
    fc = np.append(f[::hop], f[-1])
    amps = []
    for k in range(1, 16):
        lfk = np.log2(np.maximum(k * fc, 20))
        E = k ** -0.9 * (1 + 2.5 * np.exp(-0.5 * ((lfk - np.log2(820)) / 0.5) ** 2) + 0.9 * np.exp(-0.5 * ((lfk - np.log2(1900)) / 0.4) ** 2))
        amps.append(E / (1 + (k * fc / 3800) ** 4))
    y = cheb_stack(phase(f), amps, [0.6 * k for k in range(1, 16)], hop)
    nz = r.standard_normal(n)
    rasp_n = lp(nz, 40, 2)
    rasp = 1 + 0.12 * rasp_n / (np.std(rasp_n) + 1e-9)
    y = y * a * rasp + 0.06 * bp(nz, 500, 3500, 1) * a
    return fades(lp(y, 6000, 2), 0.004, 0.06)


# ================================================================ harmonium
_H_TAB = {}


def _harm_tab(m):
    if m not in _H_TAB:
        f = m2f(m)
        K = int(min(48, 6200 / f))
        amps = [k ** -0.72 * (1 + 1.3 * np.exp(-0.5 * (np.log2(k * f / 1450) / 0.7) ** 2)) / (1 + (k * f / 4200) ** 3) for k in range(1, K + 1)]
        _H_TAB[m] = wavetable(amps)
    return _H_TAB[m]


def harmonium(midis, dur, vel=0.5, r=None, att=0.06, rel=0.16, detune=4.5, bellows=0.05, low=0.0, swell=None):
    """Indian harmonium: per note two free reeds 4-5 cents apart (the beating chorus), optional low reed, bellows
    breathing; swell = optional per-sample gain curve. -> stereo (2, n)"""
    r = r or rng(0)
    n = ns(dur + rel)
    out = np.zeros((2, n))
    env = env_ar(n, att, ns(dur), rel)
    bel = 1 + bellows * smooth_noise(n, r, 0.5) + 0.5 * bellows * np.sin(TAU * r.uniform(0.25, 0.4) * np.arange(n) / SR)
    for m in midis:
        f = m2f(m)
        for (dc, p, g) in [(0.0, -0.35, 1.0), (detune * r.uniform(0.85, 1.15), 0.35, 0.85)]:
            y = wt_osc(_harm_tab(m), f * 2 ** (dc / 1200), n, r.uniform(0, 1))
            out += pan(y * g, p)
        if low:
            y = wt_osc(_harm_tab(m - 12), m2f(m - 12) * 2 ** (-2 / 1200), n, r.uniform(0, 1))
            out += pan(y * low, 0.0)
    out *= (env * bel)[None, :] * vel / np.sqrt(len(midis) * 2)
    if swell is not None:
        out *= swell[None, :n]
    return lp(out, 7000, 1)


# ================================================================ plucked strings
def sitar(f, dur=1.6, vel=0.7, r=None, meend=None, jaw=1.0, symp=0.12, pos=None):
    """sitar-like pluck: additive string whose jawari formant sweeps ~4.7 kHz -> 0.9 kHz ('waaang'), optional meend
    (semitones, seconds) bend, faint sympathetic-string halo (Sa, Pa, Ga)"""
    r = r or rng(0)
    n = ns(dur)
    t = np.arange(n) / SR
    K = int(min(40, 7500 / f))
    pos = pos or r.uniform(0.07, 0.11)
    tau0 = 1.25 * (220 / f) ** 0.3
    fcur = lambda T: 900 + 3800 * np.exp(-T / 0.16)
    bloom = lambda fc, T: 1 + 2.4 * jaw * np.exp(-0.5 * ((np.log2(fc) - np.log2(fcur(T))) / 0.5) ** 2)
    amp_k = lambda k: (0.25 + abs(np.sin(np.pi * k * pos))) / k ** 0.85
    tau_k = lambda k: tau0 / (1 + 0.14 * (k - 1))
    if meend:
        semi, mt = meend
        fcurve = f * 2 ** (semi / 12 * np.clip(t / mt, 0, 1) ** 0.8)
        hop = 96
        tc = np.arange(n // hop + 2) * hop / SR
        amps = [amp_k(k) * np.exp(-tc / tau_k(k)) * bloom(k * f, tc) for k in range(1, K + 1)]
        y = cheb_stack(phase(fcurve), amps, r.uniform(0, TAU, K), hop)
    else:
        y = _bloom_sum(n, f, K, amp_k, tau_k, bloom, r, det=0.0, fmax=7600)
    y *= 1 - np.exp(-t / 0.0012)
    nz = r.standard_normal(n)
    y += bp(nz, 1500, 7000, 1) * np.exp(-t / 0.003) * 0.25 * np.max(np.abs(y))
    y = _norm(lp(y, 8000, 2))
    if symp:
        halo = np.zeros(n)
        for m in (50, 57, 62, 66, 69, 74):
            fm = m2f(m)
            g = 0.6 if abs(np.log2(fm / f) % 1) < 0.02 else 0.25
            halo += res_mode(n, fm, g, 1.6, r.uniform(0, TAU))
        halo *= 1 - np.exp(-t / 0.06)
        y += symp * halo / 3
    return fades(y * vel, 0.0005, 0.08)


def swar(f, vel=0.6, r=None, dur=2.2, bright=1.0):
    """swarmandal string: bright thin-metal pluck (harp-like), slight unison chorus"""
    r = r or rng(0)
    K = int(min(24, 9000 / f))
    pos = r.uniform(0.06, 0.1)
    md = []
    for k in range(1, K + 1):
        fk = k * f * np.sqrt(1 + 3e-5 * k * k)
        ak = (0.2 + abs(np.sin(np.pi * k * pos))) / k ** (1.15 - 0.25 * bright)
        tau = 1.9 * (440 / f) ** 0.25 / (1 + 0.16 * (k - 1))
        md += [(fk, ak, tau), (fk * 1.0009, 0.3 * ak, tau)]
    y = modal(dur, md, r, att=0.0008)
    return fades(_norm(lp(y, 9500, 2)) * vel, 0.0003, 0.1)


def pluck(f, vel=0.7, r=None, dur=0.9, bright=0.5, pos=0.17):
    """plucked string (pizzicato) by additive partials with frequency-dependent decay"""
    r = r or rng(0)
    t = tt(dur)
    K = max(1, int(min(28, 7000 / f)))
    tau0 = 0.55 * (110 / f) ** 0.35
    y = np.zeros_like(t)
    for k in range(1, K + 1):
        ak = abs(np.sin(np.pi * k * pos)) / k ** (1.3 - 0.6 * bright)
        tau = tau0 / (1 + 0.45 * (k - 1) * (f / 150) ** 0.4)
        fk = k * f * np.sqrt(1 + 2e-5 * k * k)
        y += ak * np.exp(-t / tau) * np.sin(TAU * fk * t + r.uniform(0, TAU))
    y += lp(r.standard_normal(len(t)), 700) * np.exp(-t / 0.008) * 0.15
    return fades(y * vel * (1 - np.exp(-t / 0.0015)), 0.0005, 0.06)


def bass(f, dur, vel=0.7, r=None, rel=0.08):
    """round festive bass (upright / fretless colour): fundamental + soft 2nd/3rd, finger thump, gentle decay"""
    r = r or rng(0)
    n = ns(dur + rel)
    t = np.arange(n) / SR
    env = np.exp(-t / 1.1) * env_ar(n, 0.006, ns(dur), rel)
    ph = TAU * f * t
    y = np.sin(ph) + 0.35 * np.sin(2 * ph + 0.3) * np.exp(-t / 0.4) + 0.12 * np.sin(3 * ph + 0.8) * np.exp(-t / 0.2)
    y = y * env + lp(r.standard_normal(n), 400, 2) * np.exp(-t / 0.01) * 0.2
    return fades(lp(y, 1500, 2) * vel, 0.001, 0.02)


# ================================================================ bells / metal
def ghanta(f, vel=0.6, r=None, dur=5.0, size=1.0, strike=1.0):
    """bronze temple bell: inharmonic partials (hum, prime, tierce, quint, nominal...), each a beating doublet;
    f = hum frequency. size scales the decays (big bells ring longer)."""
    r = r or rng(0)
    t = tt(dur)
    parts = [(1.0, .55, 6.0), (2.0, 1.0, 4.6), (2.39, .65, 3.3), (2.98, .42, 2.6), (4.02, .5, 1.9), (5.32, .26, 1.25),
             (6.67, .15, .85), (8.12, .08, .55)]
    md = []
    for ratio, a, tau in parts:
        fk = f * ratio * (1 + r.normal(0, 0.0015))
        if fk > 12000:
            continue
        split = r.uniform(0.4, 1.6) * (fk / 1000) ** 0.3
        tk = tau * size * (1000 / max(fk, 200)) ** 0.15
        md += [(fk, a, tk), (fk + split, 0.8 * a, tk)]
    y = modal(dur, md, r, att=0.0007) / 1.8
    nz = r.standard_normal(len(t))
    y += strike * bp(nz, 2000, 8000, 1) * np.exp(-t / 0.0025) * 0.5 * (1 - np.exp(-t / 0.0003))
    return fades(lp(y, 10000, 2) * vel, 0.0003, 0.3)


def ghanti(f=1850.0, vel=0.5, r=None, dur=1.4):
    """small brass hand bell (puja / aarti), one strike"""
    r = r or rng(0)
    t = tt(dur)
    md = []
    for ratio, a, tau in [(1.0, 1.0, .9), (2.63, .7, .55), (4.13, .45, .35), (5.9, .25, .22), (7.7, .12, .14)]:
        fk = f * ratio * (1 + r.normal(0, 0.002))
        if fk > 13000:
            continue
        md += [(fk, a, tau), (fk + r.uniform(1, 4), 0.6 * a, tau)]
    y = modal(dur, md, r, att=0.0004)
    y += hp(r.standard_normal(len(t)), 4000) * np.exp(-t / 0.001) * 0.3 * (1 - np.exp(-t / 0.0002))
    return fades(lp(y, 11000, 2) * vel / 1.6, 0.0002, 0.1)


def manjira(vel=0.5, r=None, open_=True, dur=1.2):
    """small hand cymbals: open 'tinggg' or closed 'chik'"""
    r = r or rng(0)
    t = tt(dur)
    k = 1.0 if open_ else 0.08
    md = []
    for fk, a, tau in [(2350, 1.0, .85), (3720, .8, .65), (5150, .5, .45), (6900, .3, .32), (8800, .15, .22)]:
        fk *= r.uniform(0.99, 1.01)
        md += [(fk, a, tau * k), (fk * 1.004, 0.7 * a, tau * k)]
    y = modal(dur, md, r, att=0.0004)
    y += hp(r.standard_normal(len(t)), 5000) * np.exp(-t / 0.002) * 0.4 * (1 - np.exp(-t / 0.0003))
    return fades(lp(y, 10500, 2) * vel / 2.2, 0.0002, 0.05)


def ghungroo(vel=0.4, r=None, n=22, spread=0.07, dur=0.5):
    """ankle-bell cluster shake: many tiny bells, slightly smeared in time"""
    r = r or rng(0)
    y = np.zeros(ns(dur))
    for i in range(n):
        f0 = np.exp(r.uniform(np.log(3800), np.log(6800)))
        tm = abs(r.normal(0, spread / 2))
        b = modal(0.25, [(f0, 1.0, r.uniform(0.04, 0.09)), (f0 * 2.7, 0.4, 0.03)], r, att=0.0005)
        k = ns(tm)
        m = min(len(b), len(y) - k)
        if m > 0:
            y[k:k + m] += b[:m] * r.uniform(0.3, 1.0)
    return fades(lp(y, 9500, 2) * vel / np.sqrt(n), 0.0003, 0.05)


def dandiya(vel=0.6, r=None, dur=0.2):
    """two dandiya sticks striking: wooden clave-like 'tak'"""
    r = r or rng(0)
    t = tt(dur)
    y = modal(dur, [(1950 * r.uniform(.97, 1.03), 1.0, .028), (2830, .4, .016), (4300, .25, .01)], r)
    y += bp(r.standard_normal(len(t)), 1200, 6000, 1) * np.exp(-t / 0.002) * 0.5
    return fades(y * vel, 0.0002, 0.02)


# ================================================================ choir pad
VOWF = {"a": [(800, 80, 1.0), (1150, 90, 0.5), (2900, 120, 0.12), (3900, 130, 0.05)],
        "o": [(450, 70, 1.0), (800, 80, 0.45), (2830, 100, 0.08), (3800, 120, 0.03)],
        "u": [(350, 60, 1.0), (600, 70, 0.25), (2700, 100, 0.04), (3800, 120, 0.02)]}


def choir(midis, dur, vel=0.5, r=None, vowel="a", voices=4, att=0.5, rel=0.8, breath=0.04):
    """'aah' choir pad: per note several singers (own detune, vibrato), harmonics shaped by vowel formants. -> stereo"""
    r = r or rng(0)
    n = ns(dur + rel)
    t = np.arange(n) / SR
    env = env_ar(n, att, ns(dur), rel)
    out = np.zeros((2, n))
    for m in midis:
        f0 = m2f(m)
        K = int(5000 / f0)
        H = [sum(g / (1 + ((k * f0 - F) / (B * 2.2)) ** 2) for F, B, g in VOWF[vowel]) * k ** -0.4 for k in range(1, K + 1)]
        for v in range(voices):
            cents = r.uniform(-9, 9) + 11 * np.sin(TAU * r.uniform(4.6, 5.6) * t + r.uniform(0, TAU)) * np.clip((t - 0.2) / 0.4, 0, 1)
            y = cheb_stack(phase(f0 * 2 ** (cents / 1200)), H, r.uniform(0, TAU, K))
            y = y / (np.std(y) + 1e-9) + breath * bp(r.standard_normal(n), 400, 4000, 1)
            out += pan(y * r.uniform(0.7, 1.0), r.uniform(-0.8, 0.8))
    out *= env[None, :] * vel / np.sqrt(len(midis) * voices)
    return lp(out, 6000, 2)


# ================================================================ template instruments kept
def brass(f, dur, vel=0.8, r=None, kind="tuba", scoop=-22.0, rel=0.07, fall=0.0):
    """additive brass: louder = brighter (brassy blat on the attack), lip scoop, small formant per instrument.
    kind: tuba, horn, stab, soft, karnal (long natural trumpet), mute (wah-muted, for comic stings), cornet"""
    r = r or rng(0)
    n = ns(dur + rel)
    t = np.arange(n) / SR
    att = {"tuba": 0.035, "horn": 0.025, "stab": 0.012, "soft": 0.09, "karnal": 0.05, "mute": 0.03, "cornet": 0.022}[kind]
    env = _env(n, att, ns(dur), rel)
    env *= 1 + (0.25 if kind == "stab" else 0.14) * vel * np.exp(-((t - att) / 0.035) ** 2)
    env *= (0.72 if kind == "stab" else 0.85) + (0.28 if kind == "stab" else 0.15) * np.exp(-t / (0.09 if kind == "stab" else 0.16))
    cents = scoop * np.exp(-t / 0.03) + 4 * smooth_noise(n, r, 3.0)
    if fall:
        cents += fall * 100 * np.clip((t - dur * 0.55) / (dur * 0.45 + rel), 0, 1) ** 2
    ph = phase(f * 2 ** (cents / 1200))
    form = {"tuba": (420, 260), "horn": (900, 450), "stab": (1100, 700), "soft": (380, 220), "karnal": (1050, 500), "mute": (700, 250), "cornet": (1250, 650)}[kind]
    top = {"tuba": 2400, "horn": 5000, "stab": 6000, "soft": 1500, "karnal": 5500, "mute": 3000, "cornet": 6500}[kind]
    K = max(1, int(min(48, top / f)))
    bc = (1.8 + 6.5 * vel * env ** 1.4) * (1.3 if kind == "stab" else 1.0)
    y = np.zeros(n)
    for k in range(1, K + 1):
        fk = k * f
        ak = k ** -0.75 / (1 + (k / bc) ** 3) * (1 + 1.2 * np.exp(-((fk - form[0]) / form[1]) ** 2))
        y += ak * np.sin(k * ph + r.uniform(0, TAU))
    nz = bp(r.standard_normal(n), 300, 3000, 1) * np.exp(-t / 0.02) * 0.04 * vel
    return (y * env + nz) * vel


def timpani(f, vel=0.8, r=None, dur=2.2):
    r = r or rng(0)
    t = tt(dur)
    modes = [(f, 1.0, 1.5), (f * 1.504, 0.55, 0.9), (f * 1.742, 0.3, 0.6), (f * 2.0, 0.35, 0.5), (f * 2.245, 0.18, 0.4), (f * 2.494, 0.12, 0.3)]
    y = modal(dur, modes, r, glide=0.025 * vel, glide_tau=0.06)
    thump = lp(r.standard_normal(len(t)), 400, 2) * np.exp(-t / 0.018) * 0.9
    return fades((y + thump) * vel, 0.001, 0.1)


def cymbal(vel=0.7, r=None, dur=2.4, bright=1.0):
    """clash cymbal / jhanjh: dense inharmonic partials (resonators) + hiss, highs fade first"""
    r = r or rng(0)
    n = ns(dur)
    t = np.arange(n) / SR
    fs = np.exp(r.uniform(np.log(380), np.log(11000), 120))
    y = modal(dur, [(f, r.uniform(0.3, 1.0) / np.sqrt(120), 1.6 * (900 / f) ** 0.45) for f in fs], r, att=0.002)
    y += hp(r.standard_normal(n), 5200, 2) * np.exp(-t / (0.7 * bright)) * 0.45 * (1 - np.exp(-t / 0.002))
    y += bp(r.standard_normal(n), 2000, 8000, 1) * np.exp(-t / 0.006) * 0.6 * (1 - np.exp(-t / 0.0003))
    return fades(lp(y, 10000, 2) * vel, 0.0005, 0.2)


def glock(f, vel=0.7, r=None, dur=1.8):
    r = r or rng(0)
    t = tt(dur)
    k = (880.0 / f) ** 0.35
    y = modal(dur, [(f, 1.0, 1.25 * k), (f * 2.756, 0.30 * vel, 0.22 * k), (f * 5.404, 0.12 * vel, 0.07), (f * 8.933, 0.05 * vel, 0.025)], r)
    click = hp(r.standard_normal(len(t)), 3000) * np.exp(-t / 0.0007) * 0.25 * vel
    return fades((y + click) * vel, 0.0005, 0.05)


# =====================================================================================================================
# NEW for the Tughlaq score
# =====================================================================================================================
def santoor(f, vel=0.7, r=None, dur=2.0, bright=1.0, strike=0.12, strings=3):
    """santoor (hammered dulcimer): steel strings in courses of `strings` slightly detuned unisons (the shimmering
    jangle), walnut mallet strike near the bridge (strike = position fraction), harder = brighter, slight stiffness
    inharmonicity, partial-dependent decay, mallet click + wooden tok"""
    r = r or rng(0)
    K = int(min(26, 10500 / f))
    x0 = strike * r.uniform(0.9, 1.1)
    hard = 0.55 + 0.7 * vel * bright
    tau0 = 2.3 * (440.0 / f) ** 0.35
    dets = (-1.7, 0.0, 2.1)[:strings] if strings > 1 else (0.0,)
    md = []
    for k in range(1, K + 1):
        fk = k * f * np.sqrt(1 + 1.1e-4 * k * k)
        ak = (0.12 + abs(np.sin(np.pi * k * x0))) / k ** 0.75 * np.exp(-(k - 1) / (5.5 * hard))
        tau = tau0 / (1 + 0.2 * (k - 1))
        for d in dets:
            c = d * r.uniform(0.8, 1.2)
            md.append((fk * 2 ** (c / 1200), ak / len(dets), tau * r.uniform(0.9, 1.1)))
    y = modal(dur, md, r, att=0.0005)
    t = tt(dur)
    nz = r.standard_normal(len(t))
    y = _norm(y)
    y += hp(nz, 2600) * np.exp(-t / 0.0011) * 0.22 * (0.5 + vel)
    y += modal(dur, [(r.uniform(1250, 1700), 0.12 * (0.5 + vel), 0.01)], r)
    return fades(lp(y, 11500, 2) * vel, 0.0003, 0.12)


def rubab(f, vel=0.7, r=None, dur=1.1, bright=0.8, mute=0.0):
    """rubab (Persian / Afghan short-necked lute, skin belly): plucked gut string, woody nasal twang (tension glide on
    the attack), skin-body resonances, quick decay (mute 0..1 = palm-muted), soft sympathetic halo"""
    r = r or rng(0)
    n = ns(dur)
    t = np.arange(n) / SR
    K = int(min(30, 8000 / f))
    pos = r.uniform(0.12, 0.17)
    tau0 = (0.7 - 0.48 * mute) * (196.0 / f) ** 0.3
    g = 1 + 0.007 * vel * np.exp(-t / 0.018)
    ph = phase(f * g)
    y = np.zeros(n)
    for k in range(1, K + 1):
        if k * f > 9000:
            break
        ak = (0.15 + abs(np.sin(np.pi * k * pos))) / k ** (1.05 - 0.4 * bright)
        tau = tau0 / (1 + (0.35 + 0.5 * mute) * (k - 1))
        y += ak * np.exp(-t / tau) * np.sin(k * ph + r.uniform(0, TAU))
    y *= 1 - np.exp(-t / 0.0009)
    body = reson(y, 190 * r.uniform(.97, 1.03), 3.0) * 0.9 + reson(y, 430, 4.0) * 1.0 + reson(y, 1150, 3.5) * 0.55 + reson(y, 2600, 3.0) * 0.3
    y = 0.5 * y + 0.9 * body
    nz = r.standard_normal(n)
    y += bp(nz, 900, 5000, 1) * np.exp(-t / 0.004) * 0.18 * np.max(np.abs(y))
    y = _norm(y)
    if not mute:
        halo = sum(res_mode(n, m2f(m), 0.5, 0.9, r.uniform(0, TAU)) for m in (50, 57, 62))
        y += 0.035 * halo * (1 - np.exp(-t / 0.05))
    return fades(lp(y, 9000, 2) * vel, 0.0004, 0.06)


SAR_SYMP = (50, 57, 62, 66, 69, 74, 78, 81)


def sarangi(notes, r, bright=1.0, symp=0.25, **kw):
    """sarangi phrase: bowed gut strings with a vocal 'aah' colour (formants ~650 / 1250 / 2700 Hz), heavy meend,
    slow bow attack, bow noise, a halo of sympathetic strings (high-Q resonators on the scale). -> (t0, mono)"""
    kw.setdefault("vib_rate", 5.3)
    kw.setdefault("vib_depth", 20.0)
    kw.setdefault("port", 0.045)
    kw.setdefault("scoop", -55.0)
    kw.setdefault("scoop_tau", 0.06)
    kw.setdefault("a_att", 0.05)
    kw.setdefault("a_rel", 0.12)
    kw.setdefault("drift", 6.0)
    t0, f, a = phrase_ctrl(notes, r, **kw)
    n = len(f)
    hop = 64
    fc, ac = np.append(f[::hop], f[-1]), np.append(a[::hop], a[-1])
    an = ac / (np.max(ac) + 1e-9)
    K = int(7200 / max(np.min(f), 150))
    amps = []
    for k in range(1, K + 1):
        lfk = np.log2(np.maximum(k * fc, 20))
        E = k ** -0.85 * (0.4 + 1.6 * np.exp(-0.5 * ((lfk - np.log2(650)) / 0.45) ** 2) + 1.0 * np.exp(-0.5 * ((lfk - np.log2(1250)) / 0.4) ** 2)
                         + 0.55 * np.exp(-0.5 * ((lfk - np.log2(2700)) / 0.35) ** 2)) / (1 + (k * fc / 5200) ** 4)
        amps.append(E * an ** (0.5 * bright * (k - 1) / K) * (k * fc < 9000))
    y = cheb_stack(phase(f), amps, [0.7 * k * k for k in range(1, K + 1)], hop)
    y = a * y / (np.max(np.abs(y)) + 1e-9)
    nz = r.standard_normal(n)
    lr = lp(nz, 30, 1)
    rough = 1 + 0.25 * lr / (np.std(lr) + 1e-9)
    y = y + 0.05 * bp(nz, 1400, 6500, 1) * a * rough
    if symp:
        sy = np.zeros(n)
        for m in SAR_SYMP:
            sy += reson(y, m2f(m), 260.0)
        y += symp * sy / (np.max(np.abs(sy)) + 1e-9) * np.max(np.abs(y)) * 0.35
    return t0, fades(lp(y, 8500, 2), 0.01, 0.08)


def _jingle(n, r, t0=0.0, hits=4, spread=0.09, vel=1.0):
    """daf ring jingles (metal rings on the inside of the frame): a few smeared re-hits through high resonators"""
    imp = np.zeros(n)
    for i in range(hits):
        k = ns(t0 + abs(r.normal(0, spread / 2)) * (1 if i else 0.2))
        if k < n:
            imp[k] += r.uniform(0.4, 1.0) * (1 if r.uniform() < 0.5 else -1)
    y = np.zeros(n)
    for fc in (3150, 4100, 5200, 6300, 7400):
        y += reson(imp, fc * r.uniform(0.96, 1.04), 18.0)
    t = np.arange(n) / SR
    y += hp(r.standard_normal(n), 4500) * np.exp(-np.maximum(t - t0, 0) / 0.03) * (t >= t0) * 0.15
    return y * vel


def daf(kind="dum", vel=0.7, r=None, dur=0.7, f0=96.0, jingles=1.0):
    """daf / dayereh (Persian frame drum with ring jingles): 'dum' = open centre stroke (deep, pitch drop), 'tak' =
    bright rim stroke, 'ka' = soft finger tap, 'shake' = jingles only"""
    r = r or rng(0)
    n = ns(dur)
    t = np.arange(n) / SR
    nz = r.standard_normal(n)
    y = np.zeros(n)
    if kind == "dum":
        g = 1 + 0.09 * vel * np.exp(-t / 0.02)
        for ratio, a, tau in [(1, 1.0, .3), (1.594, .4, .17), (2.136, .26, .12), (2.296, .18, .1), (2.653, .1, .08)]:
            y += a * np.exp(-t / tau) * np.sin(phase(f0 * r.uniform(.98, 1.02) * ratio * g) + r.uniform(0, TAU))
        y *= 1 - np.exp(-t / 0.0015)
        y += lp(nz, 350, 2) * np.exp(-t / 0.012) * 0.6 + bp(nz, 800, 4000, 1) * np.exp(-t / 0.004) * 0.25
        y += _jingle(n, r, 0.004, 3, 0.06, 0.18 * jingles)
    elif kind == "tak":
        y += modal(dur, [(f0 * 4.1 * r.uniform(.97, 1.03), .5, .03), (f0 * 6.3, .4, .02), (f0 * 9.2, .3, .012)], r)
        y += bp(nz, 1100, 5500, 1) * np.exp(-t / 0.005) * 1.1 + hp(nz, 3000) * np.exp(-t / 0.0015) * 0.5
        y += _jingle(n, r, 0.003, 5, 0.08, 0.55 * jingles)
    elif kind == "ka":
        y += bp(nz, 900, 4000, 1) * np.exp(-t / 0.004) * 0.6 + modal(dur, [(f0 * 3.2, .3, .015)], r)
        y += _jingle(n, r, 0.002, 3, 0.05, 0.3 * jingles)
    else:
        y += _jingle(n, r, 0.0, 9, 0.14, 0.9 * jingles)
    return fades(lp(y, 11000, 2) * vel, 0.0002, 0.05)


def whistle(notes, r, breath=0.05, **kw):
    """human whistling lead (bright, cheeky): near-pure tone, quick portamento, fast shallow vibrato, breath band"""
    kw.setdefault("vib_rate", 6.3)
    kw.setdefault("vib_depth", 16.0)
    kw.setdefault("vib_delay", 0.12)
    kw.setdefault("port", 0.022)
    kw.setdefault("scoop", -45.0)
    kw.setdefault("scoop_tau", 0.025)
    kw.setdefault("a_att", 0.012)
    kw.setdefault("a_rel", 0.035)
    t0, f, a = phrase_ctrl(notes, r, **kw)
    n = len(f)
    ph = phase(f)
    y = np.sin(ph) + 0.04 * np.sin(2 * ph + 0.5) + 0.01 * np.sin(3 * ph)
    nz = r.standard_normal(n)
    br = _breath_band(nz, f, 0.05)
    hiss = lp(hp(nz, 3000), 9000, 2)
    hiss /= np.std(hiss) + 1e-9
    y = a * (y + breath * br * (0.5 + 0.5 * a)) + 0.012 * hiss * a ** 1.5
    return t0, fades(lp(y, 10000, 2), 0.004, 0.04)


def pizz(f, vel=0.7, r=None, dur=0.7, body=None):
    """pizzicato string (violin / viola / cello by pitch): plucked partials through a wooden body"""
    r = r or rng(0)
    y = pluck(f, 1.0, r, dur, bright=0.42, pos=0.23)
    t = tt(dur)
    if (body or ("violin" if f > 190 else "cello")) == "violin":
        md = [(280, 6, 0.8), (460, 8, 1.0), (560, 8, 0.6), (2700, 2.5, 0.5)]
    else:
        md = [(105, 5, 0.9), (190, 6, 1.0), (300, 6, 0.6), (1100, 2.5, 0.3)]
    yb = sum(g * reson(y, fm * r.uniform(.97, 1.03), q) for fm, q, g in md)
    y = 0.55 * y + 0.75 * yb / (np.max(np.abs(yb)) + 1e-9) * np.max(np.abs(y))
    y *= np.exp(-t / (0.32 * (220.0 / f) ** 0.25))
    return fades(_norm(y) * vel, 0.0005, 0.04)


def snap(vel=0.6, r=None, dur=0.12):
    """finger snap: sharp click + tiny skin pop"""
    r = r or rng(0)
    t = tt(dur)
    nz = r.standard_normal(len(t))
    y = bp(nz, 1700, 6500, 2) * np.exp(-t / 0.0032) * (1 - np.exp(-t / 0.0002))
    y += modal(dur, [(2050 * r.uniform(.94, 1.06), 0.35, 0.007), (3400, 0.15, 0.004)], r)
    return fades(_norm(y) * vel, 0.0001, 0.02)


def clap(vel=0.6, r=None, dur=0.2):
    """hand clap: three or four micro-bursts (palms meeting) + a short room tail"""
    r = r or rng(0)
    n = ns(dur)
    t = np.arange(n) / SR
    y = np.zeros(n)
    for i, dt in enumerate([0.0, 0.0035, 0.0085, 0.013][: int(r.integers(3, 5))]):
        nz = r.standard_normal(n)
        u = np.maximum(t - dt, 0)
        y += bp(nz, 800, 4200, 1) * np.exp(-u / 0.0045) * (t >= dt) * r.uniform(0.6, 1.0)
    y += bp(r.standard_normal(n), 900, 3000, 1) * np.exp(-t / 0.028) * 0.25
    return fades(_norm(y) * vel, 0.0001, 0.03)


def block(f=1450.0, vel=0.6, r=None, dur=0.18):
    """wood block / temple block tok (tuned): hollow wood modes + stick click"""
    r = r or rng(0)
    t = tt(dur)
    y = modal(dur, [(f * r.uniform(.98, 1.02), 1.0, .035), (f * 2.62, .35, .015), (f * 4.1, .15, .008)], r)
    y += bp(r.standard_normal(len(t)), 1500, 7000, 1) * np.exp(-t / 0.0015) * 0.35
    return fades(_norm(y) * vel, 0.0002, 0.02)


def snare(vel=0.6, r=None, dur=0.35, f0=190.0):
    """light school-band snare: drum head + rattling snares"""
    r = r or rng(0)
    t = tt(dur)
    nz = r.standard_normal(len(t))
    head = modal(dur, [(f0, 1.0, .05), (f0 * 1.59, .5, .035), (f0 * 2.14, .3, .025)], r)
    sn = bp(nz, 2000, 9000, 2) * np.exp(-t / 0.07) * 0.9
    y = head * 0.7 + sn + bp(nz, 400, 2000, 1) * np.exp(-t / 0.01) * 0.6
    return fades(_norm(lp(y, 12000, 2)) * vel, 0.0002, 0.05)


# =====================================================================================================================
# NEW for the Mysore rockets score
# =====================================================================================================================
def _reed_amps(fc, an, K, forms, slope, top, bright, cutoff=9000.0):
    """per-harmonic control-rate amplitudes of a reed voice: k^-slope tilt x formant bells (centre Hz, width in
    octaves, gain) x a soft top roll-off; louder (an -> 1) = brighter"""
    amps = []
    for k in range(1, K + 1):
        lfk = np.log2(np.maximum(k * fc, 20))
        fm = 1.0
        for F_, w_, g_ in forms:
            fm = fm + g_ * np.exp(-0.5 * ((lfk - np.log2(F_)) / w_) ** 2)
        E = k ** -slope * fm / (1 + (k * fc / top) ** 4)
        amps.append(E * an ** (0.35 * bright * (k - 1) / K) * (k * fc < cutoff))
    return amps


def reed_voice(notes, r, forms, slope=0.5, top=4800.0, bright=1.0, buzz=0.03, rough=0.0, lpf=8000.0, scale=2.4, **kw):
    """generic double-reed phrase (the shehnai engine with its own formants): -> (t0, mono)"""
    t0, f, a = phrase_ctrl(notes, r, **kw)
    n = len(f)
    hop = 64
    fc, ac = np.append(f[::hop], f[-1]), np.append(a[::hop], a[-1])
    an = ac / (np.max(ac) + 1e-9)
    K = int(min(60, 0.92 * min(lpf, 9000.0) / max(float(np.min(f)), 60.0)))
    amps = _reed_amps(fc, an, K, forms, slope, top, bright)
    y = cheb_stack(phase(f), amps, [0.9 * k for k in range(1, K + 1)], hop)
    nz = r.standard_normal(n)
    if rough:
        lr = lp(nz, 45, 1)
        y *= 1 + rough * lr / (np.std(lr) + 1e-9)
    y = a * y / scale + buzz * bp(nz, 1000, 4500, 1) * a
    return t0, fades(lp(y, lpf, 2), 0.005, 0.05)


def nadaswaram(notes, r, bright=1.2, buzz=0.05, **kw):
    """NADASWARAM (the Tamil temple and wedding double reed: long conical bore, wide bell): loud, bright, brassy-nasal
    (strong ~1 kHz and ~2.4 kHz formants, a flat spectral tilt), reedy roughness, wide Carnatic glides and gamakas
    (phrase option gam=(semis, rate)). -> (t0, mono)"""
    kw.setdefault("vib_rate", 5.0)
    kw.setdefault("vib_depth", 9.0)
    kw.setdefault("vib_delay", 0.22)
    kw.setdefault("port", 0.034)
    kw.setdefault("scoop", -70.0)
    kw.setdefault("scoop_tau", 0.05)
    kw.setdefault("a_att", 0.02)
    kw.setdefault("a_rel", 0.05)
    kw.setdefault("drift", 5.0)
    return reed_voice(notes, r, [(1050, 0.55, 2.2), (2400, 0.35, 1.3), (3600, 0.3, 0.6)], slope=0.33, top=6200.0,
                      bright=bright, buzz=buzz, rough=0.07, lpf=8500.0, scale=3.2, **kw)


def ottu(dur, r, midis=(50, 57), vel=0.6):
    """the OTTU drone (a drone nadaswaram held under the melody): long steady reed notes, no vibrato. -> mono"""
    y = np.zeros(ns(dur + 0.6))
    for m in midis:
        t0, x = reed_voice([(0.0, dur, m, vel)], r, [(950, 0.6, 1.8), (2300, 0.4, 0.8)], slope=0.45, top=4200.0, bright=0.6,
                           buzz=0.02, rough=0.05, lpf=6000.0, vib_depth=0.0, drift=2.0, a_att=0.25, a_rel=0.3, pre=0.0, post=0.4)
        k = min(len(x), len(y))
        y[:k] += x[:k]
    return fades(y / max(1, len(midis)) ** 0.5, 0.2, 0.3)


def bassoon(notes, r, **kw):
    """bassoon-like low double reed for the comic explainer staccato: dark formants (~480 / 1150 Hz). -> (t0, mono)"""
    kw.setdefault("vib_rate", 5.0)
    kw.setdefault("vib_depth", 6.0)
    kw.setdefault("vib_delay", 0.3)
    kw.setdefault("port", 0.018)
    kw.setdefault("scoop", -20.0)
    kw.setdefault("a_att", 0.014)
    kw.setdefault("a_rel", 0.035)
    kw.setdefault("drift", 3.0)
    return reed_voice(notes, r, [(480, 0.5, 2.6), (1150, 0.4, 1.0), (2900, 0.35, 0.25)], slope=0.75, top=3400.0,
                      bright=0.8, buzz=0.012, lpf=5500.0, scale=2.6, **kw)


def thavil(kind="ta", vel=0.8, r=None, dur=0.6):
    """THAVIL (barrel drum of the nadaswaram band): 'ta' = thimbled fingers on the tight right head (a hard, ringing
    crack), 'ki' = a lighter finger stroke, 'dhom' = the stick on the bass head (boom with a pitch drop), 'dhi' = both
    together, 'gum' = a bass stroke pressed upward"""
    r = r or rng(0)
    t = tt(dur)
    n = len(t)
    nz = r.standard_normal(n)
    y = np.zeros(n)
    if kind in ("ta", "ki", "dhi"):
        f0 = 395 * r.uniform(0.98, 1.02)
        k_ = 0.55 if kind == "ki" else 1.0
        md = [(f0 * q, a, tau * (0.65 if kind == "ki" else 1.0)) for q, a, tau in
              [(1, 1.0, .075), (1.59, .7, .055), (2.14, .55, .045), (2.30, .45, .04), (2.65, .3, .03), (2.92, .22, .026), (3.5, .14, .02)]]
        ring = _norm(modal(dur, md, r))
        crack = hp(nz, 2600) * np.exp(-t / 0.0011) * 1.5 + bp(nz, 1200, 7000, 1) * np.exp(-t / 0.006) * 0.55
        thimble = modal(dur, [(3300 * r.uniform(.95, 1.05), .35, .012), (5100 * r.uniform(.95, 1.05), .18, .008)], r)
        y += (ring * 0.8 + crack + thimble) * k_
    if kind in ("dhom", "dhi", "gum"):
        f0 = 96 * r.uniform(0.97, 1.03)
        g = 1 + 0.25 * np.exp(-t / 0.012)
        if kind == "gum":
            g = g * (1 + 0.14 * (1 - np.exp(-t / 0.12)))
        z = np.zeros(n)
        for q, a, tau in [(1, 1.0, .34), (1.59, .35, .16), (2.14, .2, .1), (2.30, .12, .08)]:
            z += a * np.exp(-t / tau) * np.sin(phase(f0 * q * g) + r.uniform(0, TAU))
        z *= 1 - np.exp(-t / 0.0015)
        z += bp(nz, 150, 2200, 1) * np.exp(-t / 0.006) * 0.7
        y += z * (0.9 if kind == "dhi" else 1.2)
    return fades(lp(y, 11000, 2) * vel, 0.0002, 0.05)


_MRI = {"nam": ("na", 0.0), "dhi": ("tin", 0.0), "thom": ("ge", 0.0), "dhin": ("dhin", 0.0), "tha": ("ke", 0.0),
        "ki": ("te", 0.0), "ta": ("te", 0.0), "chapu": ("tun", 0.0), "gumki": ("ghe", 0.35)}


def mridangam(bol, vel=0.7, r=None, dur=0.8):
    """mridangam-like strokes on the tabla engine (tuned to Sa, a deep un-bent left head): nam (rim ring), dhi (open),
    thom (open bass), dhin (both), tha (closed bass slap), ki / ta (damped right), chapu (ringing), gumki (pressed)"""
    b, ghe = _MRI[bol]
    return tabla(b, vel, r, SA, fb=84.0, ghe=ghe, dur=dur)


def fife(notes, r, shrill=0.55, breath=0.05, **kw):
    """British FIFE (small wooden transverse flute of the fife-and-drum corps): shrill (strong 2nd-4th harmonics),
    little vibrato, crisp tongued attacks with chiff. -> (t0, mono)"""
    kw.setdefault("vib_rate", 6.0)
    kw.setdefault("vib_depth", 5.0)
    kw.setdefault("vib_delay", 0.25)
    kw.setdefault("port", 0.008)
    kw.setdefault("scoop", -18.0)
    kw.setdefault("scoop_tau", 0.012)
    kw.setdefault("a_att", 0.006)
    kw.setdefault("a_rel", 0.022)
    kw.setdefault("gate", 0.88)
    kw.setdefault("drift", 3.0)
    t0, f, a = phrase_ctrl(notes, r, **kw)
    n = len(f)
    ph = phase(f)
    y = (np.sin(ph) + shrill * np.sin(2 * ph + 0.3) + 0.55 * shrill * np.sin(3 * ph + 1.0) + 0.25 * shrill * np.sin(4 * ph + 2.0)
         + 0.1 * shrill * np.sin(5 * ph + 0.4))
    nz = r.standard_normal(n)
    br = _breath_band(nz, f, 0.07)
    hiss = lp(hp(nz, 2500), 9000, 2)
    hiss /= np.std(hiss) + 1e-9
    on = lp(np.clip(np.gradient(a) * SR * 0.02, 0, 1), 80, 1)
    chiff = bp(nz, 2000, 8000, 1) * on * 0.6
    y = a * (y + breath * br * (0.6 + 0.4 * a)) + 0.02 * hiss * a ** 1.5 + chiff * 0.3
    return t0, fades(lp(y, 10000, 2), 0.004, 0.04)


def penny_whistle(notes, r, **kw):
    """tin / penny whistle (the sea lilt's lead): sweeter than the fife, more breath, a little vibrato. -> (t0, mono)"""
    kw.setdefault("vib_depth", 9.0)
    kw.setdefault("vib_rate", 5.6)
    kw.setdefault("gate", 0.94)
    return fife(notes, r, shrill=0.3, breath=0.08, **kw)


def field_drum(kind="tap", vel=0.7, r=None, dur=0.45, f0=168.0):
    """military ROPE DRUM (the fife-and-drum corps): deep calf head + gut snares (a longer, darker rattle than the
    school snare). kind: tap, accent, rim (rimshot), flam (grace 22 ms before), drag (two graces). -> (mono, offset of
    the main stroke in s)"""
    r = r or rng(0)

    def hit(v, d):
        t = tt(d)
        nz = r.standard_normal(len(t))
        head = modal(d, [(f0 * r.uniform(.98, 1.02), 1.0, .07), (f0 * 1.59, .55, .05), (f0 * 2.14, .35, .035), (f0 * 2.65, .2, .025)], r)
        sn = bp(nz, 1500, 8000, 2) * np.exp(-t / 0.13) * (0.85 + 0.15 * np.sin(TAU * 31 * t))
        y = head * 0.8 + sn * 0.9 + bp(nz, 300, 1800, 1) * np.exp(-t / 0.012) * 0.7
        return _norm(lp(y, 11000, 2)) * v
    y = np.zeros(ns(dur + 0.1))
    off = 0.0
    if kind == "flam":
        g = hit(0.35 * vel, dur)
        y[:len(g)] += g
        off = 0.022
    elif kind == "drag":
        for o_ in (0.0, 0.032):
            g = hit(0.3 * vel, dur)
            a_ = ns(o_)
            y[a_:a_ + len(g)] += g[: len(y) - a_]
        off = 0.07
    main = hit(vel * (1.15 if kind in ("accent", "rim") else 1.0), dur)
    a_ = ns(off)
    m_ = min(len(main), len(y) - a_)
    y[a_:a_ + m_] += main[:m_]
    if kind == "rim":
        t = tt(dur)
        rim = modal(dur, [(1750 * r.uniform(.97, 1.03), .6, .012), (2900, .35, .008)], r) + hp(r.standard_normal(len(t)), 2500) * np.exp(-t / 0.001) * 0.5
        y[a_:a_ + len(rim)] += rim[: len(y) - a_] * vel
    return fades(y, 0.0002, 0.05), off


def bass_drum(vel=0.8, r=None, dur=1.1, f0=56.0):
    """military bass drum (felt beater): low boom with a slight pitch drop, felt thump, long soft ring"""
    r = r or rng(0)
    t = tt(dur)
    g = 1 + 0.12 * np.exp(-t / 0.02)
    y = np.zeros(len(t))
    for q, a, tau in [(1, 1.0, .42), (1.52, .38, .22), (2.1, .2, .13), (2.6, .1, .09)]:
        y += a * np.exp(-t / tau) * np.sin(phase(f0 * q * g * r.uniform(0.99, 1.01)) + r.uniform(0, TAU))
    y *= 1 - np.exp(-t / 0.003)
    nz = r.standard_normal(len(t))
    y += lp(nz, 260, 2) * np.exp(-t / 0.018) * 0.9
    return fades(_norm(y) * vel, 0.0005, 0.12)


def strings(midis, dur, vel=0.5, r=None, att=0.35, rel=0.6, players=3, trem=0.0, bright=1.0, vib=1.0, swell=None):
    """STRING SECTION pad: per note a few players (own detune and vibrato), saw-like partials through a violin-family
    body (bells ~460 Hz and ~2.7 kHz), optional bowed TREMOLO (trem 0..1, ~12 Hz, irregular). -> stereo (2, n)"""
    r = r or rng(0)
    n = ns(dur + rel)
    t = np.arange(n) / SR
    env = env_ar(n, att, ns(dur), rel)
    out = np.zeros((2, n))
    for m in midis:
        f0 = m2f(m)
        K = max(1, int(min(36, 6500 * bright / f0)))
        H = [k ** -1.0 * (1 + 0.8 * np.exp(-0.5 * ((np.log2(k * f0) - np.log2(460)) / 0.6) ** 2)
                          + 0.5 * np.exp(-0.5 * ((np.log2(k * f0) - np.log2(2700)) / 0.4) ** 2)) / (1 + (k * f0 / (4800 * bright)) ** 4)
             for k in range(1, K + 1)]
        for p_ in range(players):
            cents = r.uniform(-7, 7) + vib * 11 * np.sin(TAU * r.uniform(4.8, 5.8) * t + r.uniform(0, TAU)) * np.clip((t - 0.25) / 0.4, 0, 1)
            y = cheb_stack(phase(f0 * 2 ** (cents / 1200)), H, r.uniform(0, TAU, K))
            y = y / (np.std(y) + 1e-9)
            if trem:
                rate = 12.5 * (1 + 0.06 * smooth_noise(n, r, 1.5))
                am = 0.5 + 0.5 * np.sin(TAU * np.cumsum(rate) / SR + r.uniform(0, TAU))
                y *= (1 - trem) + trem * (0.25 + 0.75 * am ** 1.5)
            y += 0.02 * bp(r.standard_normal(n), 1500, 7000, 1)
            out += pan(y * r.uniform(0.75, 1.0), r.uniform(-0.7, 0.7))
    out *= env[None, :] * vel / np.sqrt(len(midis) * players)
    if swell is not None:
        sw_ = swell[:n] if len(swell) >= n else np.pad(swell, (0, n - len(swell)), mode="edge")
        out *= sw_[None, :]
    return lp(out, 7500, 2)


_C_TAB = {}


def _conc_tab(m):
    if m not in _C_TAB:
        f = m2f(m)
        K = int(min(40, 7000 / f))
        amps = [k ** -0.62 * (1 + 1.6 * np.exp(-0.5 * (np.log2(k * f / 1800) / 0.6) ** 2)) / (1 + (k * f / 5200) ** 3) for k in range(1, K + 1)]
        _C_TAB[m] = wavetable(amps)
    return _C_TAB[m]


def concertina(midis, dur, vel=0.5, r=None, att=0.025, rel=0.1, musette=9.0, bellows=0.07, swell=None):
    """English CONCERTINA / squeezebox (the sea lilt): two free reeds per note ~9 cents apart (a brighter, more nasal
    reed than the harmonium), bellows phrasing. -> stereo (2, n)"""
    r = r or rng(0)
    n = ns(dur + rel)
    out = np.zeros((2, n))
    env = env_ar(n, att, ns(dur), rel)
    bel = 1 + bellows * smooth_noise(n, r, 0.8)
    for m in midis:
        f = m2f(m)
        for (dc, p, g) in [(-musette / 2, -0.3, 1.0), (musette / 2, 0.3, 0.9)]:
            y = wt_osc(_conc_tab(m), f * 2 ** (dc / 1200 * r.uniform(0.9, 1.1)), n, r.uniform(0, 1))
            out += pan(y * g, p)
    out *= (env * bel)[None, :] * vel / np.sqrt(len(midis) * 2)
    if swell is not None:
        out *= swell[None, :n]
    return lp(out, 8000, 1)
