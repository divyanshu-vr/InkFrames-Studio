# Original score for "The Sultan Who Minted His Own Problem", composed here and synthesized with instruments.py.
# A playful, comic Indo-Persian court groove for 1330 (daf frame drum, nagara kettle drums, dhol, santoor, rubab,
# shehnai / sarangi reeds and bows over a light tanpura drone), a brighter modern-cheeky palette for the school scenes
# (pizzicato, glockenspiel, whistling, snaps), grander for the copper hills, a heroic statement, a deflating sting.
# Key: Sa = D. Court / fort in D Hijaz (S r G m P d n), the village bustle in D Khamaj, the payout + heroic in
# D major, the school in G major. The cheeky HOOK (shehnai, "P d P _ G m G _") returns small and dry for "because he
# said so", whistled in the canteen ("works exactly like his") and broad and major for the heroic line.
# Every section sits on a tempo grid built from two word markers in timeline.py (a new voice take or an events.json
# re-sync re-times the music with no edits):
#   hook 109 | court 112 (SLAM on 'stamps' = beat 8, stop-time for the herald's BOOM-BOOM) | treasurer deadpan |
#   budge (stubborn dum-DUM, 'something weird' tremolo + glide into the sky) | village 107 with the hammers ON the
#   beat, one layer per sentence | changer 111 escalating to the crash, stop dead for 'Wait, what?' | silver
#   (angelic) | said-so 106 (hook callback) | class 135 G major | lunch 136 chaos | give-up (sarangi sigh) | payout
#   107 fanfare, stop for the faint | queue 113 grand march swelling to a tutti on 'hills' | pocket 134 (whistled
#   hook quote, deflate slide) | heroic 101 (chord on 'ago', deflates on the sigh) | punch (tiptoe, -12 dB under
#   'copy', final comic sting after it).
import os
import zlib
import numpy as np
from dsp import (SR, ns, rng, pan, place, fades, dbg, make_ir, convolve_st, integrated, lp, hp, bp, peq, shelf, st,
                 varispeed, env_ar, widen)
import instruments as I
import timeline as T

N = T.N
G = T.grids()
F = I.m2f
S = I.sw
MK = T.mark
EVT = lambda k: T.EV[k].t

R = rng(20261104)


def _r():
    return rng(int(R.integers(1 << 30)))


_MEMO = {}


def mem(fn, *args, var=4, **kw):
    """memoised instrument render (strokes / plucks repeat): `var` deterministic variants per argument set"""
    v = int(R.integers(var))
    key = (fn.__name__, args, tuple(sorted(kw.items())), v)
    if key not in _MEMO:
        _MEMO[key] = fn(*args, r=rng(zlib.crc32(repr(key).encode())), **kw)
    return _MEMO[key]


# ---------------------------------------------------------------- band
TRACKS = {  # name: (reverb send, bus)
    "drone": (0.18, "hall"), "reed": (0.15, "hall"), "nagara": (0.20, "hall"), "dhol": (0.07, "room"),
    "daf": (0.10, "room"), "santoor": (0.17, "hall"), "rubab": (0.10, "room"), "shehnai": (0.17, "hall"),
    "sarangi": (0.22, "hall"), "bansuri": (0.20, "hall"), "bass": (0.03, "room"), "brass": (0.15, "hall"),
    "choir": (0.40, "hall"), "cymbal": (0.15, "hall"), "swar": (0.28, "hall"), "bells": (0.28, "hall"),
    "pizz": (0.10, "room"), "glock": (0.16, "room"), "whistle": (0.14, "room"), "kit": (0.07, "room"),
    "block": (0.08, "room"),
}
TARGET = {  # balance inside the band (LU, integrated over each track's active span)
    "drone": -11.0, "reed": -11.0, "nagara": -5.0, "dhol": -6.0, "daf": -5.0, "santoor": -4.0, "rubab": -5.0,
    "shehnai": -3.5, "sarangi": -4.5, "bansuri": -6.0, "bass": -6.5, "brass": -4.5, "choir": -6.0, "cymbal": -12.0,
    "swar": -8.0, "bells": -8.0, "pizz": -4.0, "glock": -6.5, "whistle": -4.0, "kit": -8.0, "block": -9.0,
    # after the deflate (punch + final sting): own levels
    "p_drone": -15.0, "p_rubab": -9.0, "p_nagara": -6.0, "p_daf": -8.0, "p_brass": -6.0,
}
TRK_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "_cache", "tracks")


class Band:
    def __init__(self):
        os.makedirs(TRK_DIR, exist_ok=True)      # disk-backed track buffers (low commit charge on a busy machine)
        self.tr = {k: np.lib.format.open_memmap(os.path.join(TRK_DIR, f"{k}.npy"), mode="w+", dtype=np.float32, shape=(2, N))
                   for k in TRACKS}
        self.cues = []
        self.gates = []        # (t_stop, t_resume, fade_s): dead stops on the whole music bus
        self.deflate = None    # (t0, t1): pitch-drop + fade of the whole bus (the heroic chord deflates on the sigh)
        self.post = False      # True: adds go to 'p_' tracks, mixed AFTER the deflate (the punch + final sting)
        self.group = "A"       # sets alternate between bus A and bus B (each with its own reverb), see `scenes`
        self.scenes = []       # (group, start, end, tail): after end + tail the group's bus fades out (clean set changes)

    def add(self, name, x, t, p=0.0, g=1.0):
        x = np.asarray(x, float)
        if self.post:
            name = "p_" + name
        elif self.group == "B":
            name = name + "~B"
        if name not in self.tr:
            self.tr[name] = np.lib.format.open_memmap(os.path.join(TRK_DIR, f"{name.replace('~', '_')}.npy"), mode="w+", dtype=np.float32, shape=(2, N))
        place(self.tr[name], pan(x, p) if x.ndim == 1 else x, t, g)

    def cue(self, t, text):
        self.cues.append((float(t), text))


# ---------------------------------------------------------------- helpers
def seq(g, b0, pat, step=0.5, transpose=0, vel=0.9, sa=None):
    """sargam string -> [(t, dur, midi, vel, opts)] on grid g from beat b0; each token = `step` beats; '-' holds,
    '_' rests; ':v' = velocity, '~' prefix = meend glide into it, '!' suffix = shake"""
    out = []
    b = b0
    for tok in pat.split():
        if tok == "-":
            if out:
                t, d, m, v, o = out[-1]
                out[-1] = (t, d + step * g.spb, m, v, o)
        elif tok != "_":
            o = {}
            if tok.startswith("~"):
                o["glide"] = 0.1
                tok = tok[1:]
            if tok.endswith("!"):
                o["shake"] = 30
                tok = tok[:-1]
            v = vel
            if ":" in tok:
                tok, vv = tok.split(":")
                v = float(vv)
            out.append((g.t(b), step * g.spb, (S(tok) if sa is None else I.sw(tok, sa)) + transpose, v, o))
        b += step
    return out


def clip(notes, t_end, min_d=0.06):
    out = []
    for (t, d, m, v, o) in notes:
        if t >= t_end - min_d:
            continue
        out.append((t, min(d, t_end - t), m, v, o))
    return out


def _ph(notes):
    return [(t, d, m, v, o) if o else (t, d, m, v) for (t, d, m, v, o) in notes]


def lead(b, name, notes, p=0.0, gain=1.0, **kw):
    if not notes:
        return
    fn = {"shehnai": I.shehnai, "bansuri": I.bansuri, "sarangi": I.sarangi, "whistle": I.whistle}[name]
    t0, y = fn(_ph(notes), _r(), **kw)
    b.add(name, y, t0, p, gain)


def sant(b, t, m, vel=0.6, p=0.15, dur=1.6, g=1.0):
    b.add("santoor", mem(I.santoor, F(m), round(float(vel), 1), dur=dur, var=3), t, p, g)


def sant_seq(b, g, b0, pat, step=0.5, transpose=0, vel=0.6, p=0.15, t_end=None, dur=1.4, acc=None, sa=None):
    for i, (t, d, m, v, o) in enumerate(seq(g, b0, pat, step, transpose, vel, sa)):
        if t_end is not None and t >= t_end - 0.03:
            continue
        a = acc[i % len(acc)] if acc else 1.0
        sant(b, t + R.normal(0, 0.003), m, v * a, p + R.normal(0, 0.05), dur)


def trem(b, t0, t1, ms, rate=14.0, v0=0.35, v1=0.6, p=0.1, curve=1.0, dur=0.9):
    """santoor tremolo: fast repeated strikes cycling through `ms` (midi list), velocity v0 -> v1"""
    k, t = 0, t0
    while t < t1:
        u = (t - t0) / max(t1 - t0, 1e-6)
        sant(b, t + R.normal(0, 0.002), ms[k % len(ms)], (v0 + (v1 - v0) * u ** curve) * (1.0 if k % 2 == 0 else 0.85),
             p + (0.12 if k % 2 else -0.12), dur)
        t += 1.0 / rate
        k += 1


def trem_climb(b, t0, t1, ms, rate=16.0, v0=0.3, v1=0.6, p=0.1, dur=0.8):
    """santoor trill that climbs: at progress u it alternates scale note ms[i] and ms[i + 1], i = u * (len - 1)"""
    k, t = 0, t0
    while t < t1:
        u = (t - t0) / max(t1 - t0, 1e-6)
        i = min(int(u * (len(ms) - 1)), len(ms) - 2)
        sant(b, t + R.normal(0, 0.002), ms[i + (k % 2)], (v0 + (v1 - v0) * u) * (1.0 if k % 2 == 0 else 0.85), p + (0.1 if k % 2 else -0.1), dur)
        t += 1.0 / rate
        k += 1


def rub(b, t, m, vel=0.6, p=-0.12, mute=0.0, dur=1.0, g=1.0):
    b.add("rubab", mem(I.rubab, F(m), round(float(vel), 1), dur=dur, mute=mute, var=3), t + R.normal(0, 0.002), p, g)


def rub_seq(b, g, b0, pat, step=0.5, transpose=0, vel=0.6, p=-0.12, mute=0.0, t_end=None, dur=1.0):
    for (t, d, m, v, o) in seq(g, b0, pat, step, transpose, vel):
        if t_end is not None and t >= t_end - 0.03:
            continue
        rub(b, t, m, v, p, mute, dur)


DAFK = {"D": "dum", "T": "tak", "k": "ka", "s": "shake"}


def daf_pat(b, g, b0, pat, step=0.25, vel=0.6, p=0.05, hum=0.003, t_end=None, loop=1, f0=96.0):
    """daf: D = dum, T = tak, k = ka, s = jingle shake, '.' = rest; the pattern repeats `loop` times"""
    pat = pat.replace(" ", "")
    for rep in range(loop):
        for i, c in enumerate(pat):
            if c not in DAFK:
                continue
            bb = b0 + (rep * len(pat) + i) * step
            t = g.t(bb)
            if t_end is not None and t >= t_end - 0.02:
                return
            v = vel * {"D": 1.0, "T": 0.85, "k": 0.5, "s": 0.4}[c] * R.uniform(0.9, 1.06)
            b.add("daf", mem(I.daf, DAFK[c], 0.8, f0=f0) * v / 0.8, t + R.normal(0, hum), p + (0.08 if c in "kT" else 0))


DHOLK = {"D": "dagga", "t": "tilli", "B": "both", "r": "rim", "T": "tilli"}


def dhol_pat(b, g, b0, pat, step=0.25, vel=0.6, p=-0.05, hum=0.003, t_end=None, loop=1):
    pat = pat.replace(" ", "")
    for rep in range(loop):
        for i, c in enumerate(pat):
            if c not in DHOLK:
                continue
            t = g.t(b0 + (rep * len(pat) + i) * step)
            if t_end is not None and t >= t_end - 0.02:
                return
            v = vel * (1.25 if c in "BT" else 1.0) * R.uniform(0.88, 1.05)
            b.add("dhol", mem(I.dhol, DHOLK[c], 0.8) * v / 0.8, t + R.normal(0, hum), p)


def nag(b, t, f=70.0, vel=0.8, p=-0.12, g=1.0):
    b.add("nagara", I.nagara(vel, _r(), f=f), t, p, g)


def nag_roll(b, t0, t1, rate=16, v0=0.15, v1=0.6, f=80.0, curve=1.4):
    for t_, v in I.roll_times(t0, t1, rate, v0, v1, R, curve):
        b.add("nagara", mem(I.nagara, 0.5, f=f, dur=0.5, var=6) * v / 0.5, t_, 0.05)


def dhol_roll(b, t0, t1, rate=16, v0=0.12, v1=0.6, curve=1.4):
    for t_, v in I.roll_times(t0, t1, rate, v0, v1, R, curve):
        b.add("dhol", mem(I.dhol, "tilli", 0.8) * v, t_, 0.05)


def reed(b, t0, t1, midis, vel=0.3, att=0.3, rel=0.4, low=0.0, p=0.0, swell=None):
    b.add("reed", I.harmonium(list(midis), max(t1 - t0, 0.05), vel, _r(), att=att, rel=rel, low=low, swell=swell), t0, p)


def drone(b, t0, t1, gain=1.0, fin=0.6, fout=0.8, jaw=1.0):
    x, s = I.tanpura(t0, t1, _r(), jaw=jaw)
    n = ns(t1 - t0 + fout)
    x = x[:, :n]
    e = env_ar(x.shape[1], fin, ns(t1 - t0), fout)
    b.add("drone", x * e[None, :], t0, 0.0, gain)


def bassn(b, t, m, dur=0.4, vel=0.7, p=-0.02):
    b.add("bass", mem(I.bass, F(m), round(dur, 2), 0.7) * vel / 0.7, t, p)


def gliss(b, t0, notes, dt=0.035, vel=0.45, up=True, spread=0.8, sa=None):
    ms = [(S(x) if sa is None else I.sw(x, sa)) for x in notes.split()]
    if not up:
        ms = ms[::-1]
    for i, m in enumerate(ms):
        p = spread * ((i / max(len(ms) - 1, 1)) * 2 - 1) * (1 if up else -1)
        b.add("swar", mem(I.swar, F(m), 0.6, var=3) * vel / 0.6 * (0.8 + 0.2 * i / len(ms)), t0 + i * dt, p)


def sgliss(b, t0, t1, m0, m1, vel=0.45, p0=-0.6, p1=0.6, scale=(0, 1, 4, 5, 7, 8, 10), dur=1.0):
    """santoor run from midi m0 to m1 (Hijaz scale by default) spread evenly over [t0, t1]"""
    lo, hi = min(m0, m1), max(m0, m1)
    ms = [m for m in range(lo, hi + 1) if (m - 62) % 12 in scale]
    if m0 > m1:
        ms = ms[::-1]
    for i, m in enumerate(ms):
        u = i / max(len(ms) - 1, 1)
        sant(b, t0 + u * (t1 - t0), m, vel * (0.8 + 0.3 * u), p0 + (p1 - p0) * u, dur)


def cym(b, t, vel=0.4, dur=2.0, p=0.0):
    b.add("cymbal", I.cymbal(vel, _r(), dur=dur), t, p)


def rev_cym(b, t_end, vel=0.45, dur=1.4, g=0.8):
    sw_ = I.cymbal(vel, _r(), dur=dur)[::-1].copy()
    b.add("cymbal", sw_ * np.linspace(0, 1, len(sw_)) ** 2, t_end - len(sw_) / SR, 0.0, g)


def pz(b, t, m, vel=0.6, p=0.0, dur=0.6):
    b.add("pizz", mem(I.pizz, F(m), round(float(vel), 1), dur=dur, var=3), t + R.normal(0, 0.003), p)


def glk(b, t, m, vel=0.5, p=0.2, dur=1.4):
    b.add("glock", mem(I.glock, F(m), round(float(vel), 1), dur=dur, var=2), t, p)


def kit(b, t, kind="snap", vel=0.5, p=0.2):
    fn = {"snap": I.snap, "clap": I.clap, "snare": I.snare}[kind]
    b.add("kit", mem(fn, 0.6, var=5) * vel / 0.6, t + R.normal(0, 0.002), p)


def blk(b, t, f, vel=0.5, p=0.3):
    b.add("block", mem(I.block, float(f), 0.6, var=3) * vel / 0.6, t + R.normal(0, 0.002), p)


def brass(b, t, m, dur, vel=0.7, kind="karnal", p=None, scoop=-35, fall=0.0, g=1.0):
    b.add("brass", I.brass(F(m), dur, vel, _r(), kind, scoop=scoop, fall=fall), t, (m - 60) / 25 if p is None else p, g)


def choir(b, t0, t1, midis, vel=0.5, vowel="a", att=0.5, rel=0.7, p=0.0):
    b.add("choir", I.choir(list(midis), max(t1 - t0, 0.1), vel, _r(), vowel, voices=3, att=att, rel=rel), t0, p)


# Hijaz scale degrees (semitones above Sa) for runs
HIJAZ = (0, 1, 4, 5, 7, 8, 10)
KHAMAJ = (0, 2, 4, 5, 7, 9, 10)
MAJOR = (0, 2, 4, 5, 7, 9, 11)
HOOK = "P d P _ G m G _"                   # the cheeky hook (A Bb A . F# G F# .)
GSA = 67                                   # the school's Sa = G4


# ================================================================ build
def build():
    b = Band()
    gh, gc, gv, gch = G["hook"], G["court"], G["village"], G["changer"]
    X1_, X2_, X3_, X4_, X5_ = (MK(k) for k in ("X1", "X2", "X3", "X4", "X5"))
    b.scenes = [("A", 0.0, X1_, 0.25), ("B", X1_, X2_, 0.15), ("A", X2_, X3_, 0.4), ("B", X3_, X4_, 0.15),
                ("A", X4_, X5_, 0.45), ("B", X5_, T.DUR, 0.0)]
    gs, gss, gcl, gl = G["silver"], G["saidso"], G["class"], G["lunch"]
    gp, gq, gpk, ghr = G["payout"], G["queue"], G["pocket"], G["heroic"]
    X1, X2, CUT, X3, X4, X5 = (MK(k) for k in ("X1", "X2", "CUT", "X3", "X4", "X5"))

    # ============ HOOK: CLANG downbeat, cheeky groove, bright flash on 'silver', dull droop back to copper
    c0 = gh.t(0)
    drone(b, c0, X1 + 0.2, 0.9, 0.25, 0.8)
    reed(b, c0, gc.t(0) - 0.05, [50, 57], 0.22, att=0.15, rel=0.3)
    nag(b, c0, 73, 0.85)
    b.add("daf", I.daf("dum", 0.9, _r()), c0, 0.0)
    for m in (50, 62, 69):
        sant(b, c0, m, 0.75, (m - 62) / 30)
    rub(b, c0, 38, 0.8)
    b.cue(c0, "CLANG downbeat on strike 1 ('made'): nagara + daf + santoor D-D-A + rubab D2; tanpura drone + reed drone in")
    gliss(b, MK("CLANG2") + 0.03, "S R G m P D n S' R' G'", 0.05, 0.22)
    b.cue(MK("CLANG2"), "strike 2 pops the hot coin up: a light swarmandal run up with it")
    daf_pat(b, gh, 1, "D..k T.k. D.kk T.k. D..k T.k.", 0.25, 0.55, t_end=gh.t(4))
    sant_seq(b, gh, 0.5, "S G P G S' P G P S G P G", 0.25, -12, 0.42, 0.25, t_end=gh.t(4) - 0.01, dur=0.7)
    rub_seq(b, gh, 1, "S _ .P _ S _ .P _", 0.5, -12, 0.6)
    lead(b, "shehnai", seq(gh, 1, "P d P _", 0.5, vel=0.8) + seq(gh, 3, "G m G r", 0.25, vel=0.75), 0.1, 0.8)
    b.cue(gh.t(1), "cheeky court groove: daf 'dum . ka tak', santoor 16ths S-G-P-G, rubab S-P, shehnai HOOK P d P . G m G")
    sv = gh.t(4)
    lead(b, "shehnai", [(sv, 0.42, S("S'"), 0.95, {"shake": 40}), (sv + 0.42, 0.34, S("n"), 0.7, {"glide": 0.16})], 0.1, 0.85)
    for m in (74, 78, 81):
        sant(b, sv, m, 0.6, 0.3, 1.8)
    gliss(b, sv - 0.04, "S' R' G' P' D' S''", 0.022, 0.32, sa=None)
    rub(b, sv + 0.52, 38, 0.75, mute=0.6)
    sant(b, sv + 0.52, 51, 0.45, -0.2, 1.0)
    b.cue(sv, "'silver': bright D-major flash (santoor F#-A, swar gliss, shehnai high Sa shake), then droops to komal ni + dull rubab thud (back to copper)")
    nag_roll(b, gh.t(5.0), gc.t(0) - 0.03, 18, 0.12, 0.55, 82)

    # ============ COURT: hall reveal, court theme, empty-chest thin-out, SLAM, decree run, stop for BOOM-BOOM, cadence
    k0 = gc.t(0)
    nag(b, k0, 66, 0.9)
    b.add("daf", I.daf("dum", 0.85, _r()), k0, 0.0)
    cym(b, k0, 0.3, 2.0)
    reed(b, k0, gc.t(4.6), [50, 57, 62], 0.3, att=0.05, rel=0.25, low=0.3)
    for m in (38, 50, 57):
        sant(b, k0, m + 12, 0.7, (m - 50) / 25, 1.8)
    b.cue(k0, "HALL REVEAL on 'It's': nagara + daf + jhanjh + reed D-A-D + low santoor")
    for bb in (0, 2):
        nag(b, gc.t(bb), 66 if bb == 0 else 70, 0.65 if bb else 0.9)
    nag(b, gc.t(4), 62, 0.8)
    nag(b, gc.t(4.25), 66, 0.55)
    daf_pat(b, gc, 0.5, "k.T. D.kk T.k. D..k T.kk D.k. T.k. D.kk", 0.25, 0.55, t_end=gc.t(4.6))
    rub_seq(b, gc, 0, "S .P S .P G .P S _ .P", 0.5, -12, 0.62, t_end=gc.t(4.6))
    sant_seq(b, gc, 0, "S G P G S G P G S r G m P m G r", 0.25, 0, 0.42, 0.2, t_end=gc.t(4.6), dur=0.7)
    lead(b, "shehnai", clip(seq(gc, 0.5, "P - S' - n d P - G m P -", 0.25, vel=0.85), gc.t(4.0)) +
         [(gc.t(4.0), 0.55, S("P"), 0.9, {"shake": 35})], -0.1, 0.85)
    b.cue(gc.t(0.5), "court theme: shehnai P-S'-n-d-P, nagara half notes, daf, rubab walking S-P, santoor 16ths; accent on 'Tughlaq' (beat 4)")
    # thin-out: the empty chest
    e0 = gc.t(4.6)
    b.cue(e0, "THIN-OUT for 'running out of silver': band drops to the drone (the chest creak, three lonely coins and the moth are SFX)")
    b.add("daf", mem(I.daf, "ka", 0.8) * 0.4, gc.t(7.5), 0.1)
    b.add("daf", mem(I.daf, "ka", 0.8) * 0.5, gc.t(7.75), 0.1)
    # SLAM on 'stamps' (beat 8)
    sl = gc.t(8)
    nag(b, sl, 62, 1.0)
    b.add("daf", I.daf("dum", 0.95, _r()), sl, 0.0)
    b.add("dhol", I.dhol("both", 0.8, _r()), sl, -0.05)
    for m in (51, 55, 58, 63):
        sant(b, sl, m, 0.65, (m - 57) / 20, 1.6)
    rub(b, sl, 38, 0.85)
    reed(b, sl, gc.t(10.2), [51, 55, 58], 0.28, att=0.02, rel=0.2, low=0.3)
    b.cue(sl, "SLAM on 'stamps': nagara + daf + dhol + santoor Eb-major (the pompous bII) + rubab D2")
    sgliss(b, gc.t(8.6), gc.t(10.15), 86, 62, 0.5, 0.6, -0.6, HIJAZ, 1.0)
    rub_seq(b, gc, 9, "S _ .P _ S _", 0.5, -12, 0.55, t_end=MK("DREL"))
    daf_pat(b, gc, 9, "k.k. T.k. k.kk", 0.25, 0.42, t_end=MK("DREL"))
    b.cue(gc.t(8.6), "the decree tumbles down the steps: santoor run S'' -> S (Hijaz) bump by bump")
    # stop-time for the herald's BOOM-BOOM (SFX nagara on 'makes' and 'law'): drone only
    b.cue(MK("DREL"), "STOP-TIME from the decree's release: it tumbles down the steps and the herald's BOOM-BOOM (SFX) land in the clear")
    # royal cadence 'This is silver now'
    dc = MK("DECREE")
    d12 = gc.beat(dc)
    nag(b, gc.t(d12 + 1), 70, 0.6)
    nag(b, gc.t(d12 + 2), 62, 0.9)
    daf_pat(b, gc, d12 + 0.5, "k.T. D.k. T.kk", 0.25, 0.5, t_end=gc.t(d12 + 3))
    lead(b, "shehnai", [(dc + 0.02, gc.spb * 0.9, S("P"), 0.85, {}), (gc.t(d12 + 0.5), gc.spb * 0.45, S("d"), 0.8, {}),
                        (gc.t(d12 + 1), gc.spb * 0.9, S("P"), 0.85, {}), (gc.t(d12 + 1.5), gc.spb * 1.0, S("S'"), 0.95, {"shake": 35})], -0.1, 0.85)
    trem(b, dc + 0.05, gc.t(d12 + 2) - 0.02, [62, 69], 13, 0.3, 0.5)
    rub_seq(b, gc, d12, "S _ .P _ S _ _ _", 0.5, -12, 0.65)
    fin = gc.t(d12 + 2)
    for m in (50, 57, 62, 66):
        sant(b, fin, m, 0.6, (m - 58) / 20, 2.0)
    reed(b, fin, fin + 0.7, [50, 57, 62, 66], 0.32, att=0.02, rel=0.5, low=0.4)
    cym(b, fin, 0.25, 1.6)
    gliss(b, EVT("shimmer_law") - 0.02, "S' R' G' P' D' S''", 0.02, 0.28)
    b.cue(dc, "royal cadence 'This is silver now' (the herald's BOOM-BOOM is its upbeat): shehnai P-d-P-S'(shake), santoor tremolo, nagara, D-major chord on 'now'")

    # ============ TREASURER: deadpan tick-tock, rest for the scoff, flat descending walk, wipe gliss
    tq = MK("TREAS")
    bq = gc.beat(tq)
    for k, bb in enumerate(np.arange(np.ceil(bq + 0.3), gc.beat(MK("SCOFF")) - 0.2, 1.0)):
        rub(b, gc.t(bb), [50, 51][k % 2], 0.55, -0.15, mute=0.85, dur=0.5)
        blk(b, gc.t(bb) + 0.004, [1900, 1600][k % 2], 0.25, 0.35)
    b.cue(gc.t(np.ceil(bq + 0.3)), "deadpan stare: muted rubab tick-tock D-Eb + wood tick, drone only")
    b.cue(MK("SCOFF"), "rest for the treasurer's scoff (in the voice)")
    you = T.A("Your", 1).t
    walk = [(np.ceil(gc.beat(you) * 2) / 2 + k, m) for k, m in enumerate([50, 48, 46, 45])]
    for bb, m in walk:
        if gc.t(bb) < MK("BUT") - 0.4:
            rub(b, gc.t(bb), m, 0.6, -0.1, mute=0.5, dur=0.8)
    reed(b, you, MK("BUT") - 0.3, [38, 45], 0.18, att=0.3, rel=0.3)
    b.cue(you, "'Your Majesty, we make cooking pots out of this': flat descending rubab walk D-C-Bb-A (deadpan)")
    sgliss(b, EVT("servant_pots") - 0.08, MK("BUT") - 0.05, 62, 81, 0.36, -0.8, 0.8, HIJAZ, 0.8)
    b.cue(EVT("servant_pots"), "santoor run L -> R with the servant's lens wipe")

    # ============ BUDGE: stubborn dum - DUM, hmph (SFX), then 'something weird': tremolo + sarangi glide into the sky
    b1t, b2t = MK("BUDGE1"), MK("BUDGE2")
    nag(b, b1t, 62, 0.7)
    rub(b, b1t, 38, 0.75)
    nag(b, b2t, 55, 1.0)
    b.add("daf", I.daf("dum", 0.9, _r(), f0=88), b2t, 0.0)
    for m in (50, 51):
        sant(b, b2t, m, 0.6, -0.1 + 0.2 * (m - 50), 1.5)
    reed(b, b2t, b2t + 0.55, [38, 45, 51], 0.3, att=0.02, rel=0.35, low=0.5)
    b.cue(b1t, "stubborn 'dum' on 'doesn't' and 'DUM' on 'budge' (nagara, daf, D-Eb clash)")
    f1 = MK("FLICK1")
    trem_climb(b, f1 + 0.05, X1 - 0.05, [62, 63, 66, 67, 69, 70, 72, 74, 75, 78], 16, 0.25, 0.55)
    lead(b, "sarangi", [(f1 + 0.1, 0.5, S("S"), 0.6, {}), (f1 + 0.6, 0.7, S("P"), 0.75, {"glide": 0.45}),
                        (f1 + 1.3, X1 - f1 - 1.3, S("S'"), 0.85, {"glide": 0.4, "shake": 25})], -0.2, 0.75)
    gliss(b, T.A("weird", 1).t, "S R G M d n S' R' G' M' d' n'", 0.03, 0.3)
    rev_cym(b, X1, 0.42, 1.5)
    b.cue(f1, "'Then something weird happens': santoor tremolo climbing the Hijaz scale, sarangi glide up, whole-tone swar on 'weird', reverse cymbal into the sky")

    # ============ VILLAGE: airy fall-in, then the busy Khamaj groove, hammers (SFX) on the beat
    b.group = "B"
    dmaj = [62, 66, 69]
    choir(b, X1 - 0.05, gv.t(-0.5), [62, 66, 69, 74], 0.35, "a", 0.25, 0.5)
    reed(b, X1, gv.t(0), [50, 57, 62, 66], 0.2, att=0.2, rel=0.3)
    lead(b, "bansuri", [(X1 + 0.05, 0.3, S("S''"), 0.6, {}), (X1 + 0.35, 0.25, S("n'"), 0.55, {"glide": 0.08}),
                        (X1 + 0.6, 0.25, S("D'"), 0.55, {"glide": 0.08}), (X1 + 0.85, 0.5, S("P'"), 0.6, {"glide": 0.1})], 0.2, 0.7)
    sgliss(b, X1 + 0.1, EVT("coin_palm") - 0.05, 93, 74, 0.32, 0.6, -0.2, KHAMAJ, 0.9)
    sant(b, EVT("coin_palm"), 74, 0.5, 0.0, 1.4)
    drone(b, X1 - 0.1, MK("CRASH") + 0.1, 0.75, 0.4, 0.1)
    b.cue(X1, "village sky: airy D-major choir + reed, bansuri falling S''-n'-D'-P', santoor run down with the falling coin, plink as it lands")
    daf_pat(b, gv, -0.5, "T.k.", 0.125, 0.5)
    dhol_pat(b, gv, -0.5, "tt", 0.25, 0.4)
    v_end = MK("SOON")
    s_farm, s_merch, s_whole = (gv.beat(T.A(w, 1).t) for w in ("Farmers", "Merchants", "Whole"))
    nb = int(round(gv.beat(v_end)))
    for bar in range(0, nb, 2):
        bb = bar
        dhol_pat(b, gv, bb, "D...t.t.D.t.t.tt", 0.125, 0.5, t_end=v_end)
        daf_pat(b, gv, bb, "k.T.k.kTk.T.kkT.", 0.125, 0.42, t_end=v_end)
        rub_seq(b, gv, bb, "S .P .n .P", 0.5, -12, 0.62, t_end=v_end)
        sant_seq(b, gv, bb, "S' P G P D P m P", 0.25, 0, 0.36, 0.25, t_end=v_end, dur=0.65, acc=[1.15, .8, .9, .8])
    b.cue(gv.t(0), "VILLAGE GROOVE on 'very' (D Khamaj): dhol chaal, daf 8ths, rubab S-P-n-P, santoor 16ths; the hammers (SFX) sit ON these beats")
    hook_v = "S' n D P D P m G m G R G m - - _"
    lead(b, "shehnai", clip(seq(gv, np.ceil(s_farm), hook_v, 0.25, vel=0.78), gv.t(s_merch) - 0.05), -0.12, 0.8)
    b.cue(gv.t(np.ceil(s_farm)), "'Farmers pay their taxes': + shehnai village tune S'-n-D-P-D-P-m-G")
    for bb in np.arange(np.ceil(s_merch * 2) / 2, s_whole - 0.2, 1.0):
        for k, (dt, f, v) in enumerate([(0.0, 1500, 0.45), (0.25, 1180, 0.4), (0.5, 1500, 0.55)]):
            blk(b, gv.t(bb + dt), f, v, 0.35 - 0.1 * k)
    lead(b, "shehnai", clip(seq(gv, np.ceil(s_merch), "m G R G m P D P m - G - R - S -", 0.25, vel=0.78), gv.t(s_whole) - 0.05), -0.12, 0.8)
    b.cue(gv.t(np.ceil(s_merch)), "'Merchants buy horses': + wood-block clip-clop gallop, shehnai answer")
    for bb in range(int(np.ceil(s_whole)), nb):
        nag(b, gv.t(bb), 70 if bb % 2 else 66, 0.55 if bb % 2 else 0.7)
        reed(b, gv.t(bb), gv.t(bb + 1) - 0.02, [50, 57, 62, 66] if bb % 2 == 0 else [48, 55, 60, 64], 0.24, att=0.04, rel=0.12)
    lead(b, "shehnai", clip(seq(gv, np.ceil(s_whole), hook_v, 0.25, vel=0.92), v_end - 0.05), -0.12, 0.9)
    sant_seq(b, gv, np.ceil(s_whole), hook_v, 0.25, 12, 0.4, 0.3, t_end=v_end - 0.05, dur=0.9)
    dhol_roll(b, gv.t(nb - 1), v_end - 0.02, 16, 0.15, 0.6)
    b.cue(gv.t(np.ceil(s_whole)), "'Whole villages pay': full band (nagara on the beats, reed chords D / C), shehnai tune up an octave, dhol roll into 'Soon'")

    # ============ CHANGER: sly detective, shrug, escalation to the CRASH, stop dead
    c_end = MK("CRASH")
    nag(b, gch.t(0), 62, 0.75)
    rub_seq(b, gch, 0.5, "S _ r _ G _ m _ P _ m _ G _ r _ S _ r _ G _ m _ P _ m _", 0.5, -12, 0.62, mute=0.35, t_end=T.A("fakes", 1).t + 0.1)
    daf_pat(b, gch, 0.5, "k.k.k.kk", 0.25, 0.36, t_end=T.A("fakes", 1).t, loop=6)
    for bb, m in [(2.5, 86), (4.5, 87), (5.0, 86)]:
        sant(b, gch.t(bb), m, 0.38, 0.4, 1.2)
    b.cue(gch.t(0.5), "money changer: sly detective rubab S-r-G-m-P (Hijaz, half muted), soft daf, santoor answers")
    sh = EVT("shrug")
    rub(b, sh - 0.02, 45, 0.62, -0.1, 0.3)
    rub(b, sh + 0.16, 50, 0.6, 0.1, 0.3)
    b.cue(sh, "shrug: rubab two-note 'bum-bum' (P S)")
    g7 = gch.beat(EVT("scale_gold"))
    sant(b, EVT("scale_gold"), 90, 0.5, 0.3, 1.6)
    steps = [62, 63, 66, 67, 69, 70, 72, 74]
    b7 = np.ceil(g7 * 2) / 2
    bs = np.linspace(b7, 10.75, len(steps) + 1)
    for k, m in enumerate(steps):
        trem(b, gch.t(bs[k]), gch.t(bs[k + 1]) - 0.01, [m, m + 12], 15 + 2 * k, 0.28 + 0.04 * k, 0.32 + 0.045 * k, 0.15)
    lead(b, "shehnai", [(gch.t(bs[k]), (bs[k + 1] - bs[k]) * gch.spb, m + 12, 0.6 + 0.05 * k, {}) for k, m in enumerate(steps)], -0.1, 0.8)
    dhol_roll(b, gch.t(b7 + 1), c_end - 0.02, 16, 0.12, 0.7, 1.6)
    for bb in (9, 10, 10.5, 10.75):
        nag(b, gch.t(bb), 66 + 4 * (bb - 9), 0.55 + 0.1 * (bb - 9))
    reed(b, gch.t(b7), c_end, [50, 51, 57], 0.28, att=1.2, rel=0.02, low=0.4,
         swell=np.linspace(0.3, 1.0, ns(c_end - gch.t(b7) + 0.1)) ** 1.5)
    rev_cym(b, c_end, 0.45, 1.2)
    b.cue(gch.t(b7), "'one gold coin costs a hundred copper ones': santoor tremolo + shehnai climb one Hijaz step per half-beat, dhol roll, nagara, reed swell")
    nag(b, c_end, 55, 1.0)
    b.add("dhol", I.dhol("both", 1.0, _r()), c_end, 0.0)
    cym(b, c_end, 0.5, 1.2)
    for m in (38, 50, 51, 57):
        sant(b, c_end, m + 12, 0.8, (m - 50) / 20, 0.6)
    b.gates.append((c_end + 0.07, MK("RESUME") - 0.02, 0.03))
    b.cue(c_end, "CRASH tutti with the scale crash (SFX), then the band stops DEAD: silence for 'Wait, what?'")

    # ============ SILVER: gentle, angelic
    rs = MK("RESUME")
    drone(b, rs, MK("SAIDSO0") + 0.2, 0.6, 0.35, 0.3, jaw=0.6)
    choir(b, gs.t(-0.3), gs.t(4.6), [62, 66, 69, 74], 0.42, "a", 0.6, 0.5)
    reed(b, rs + 0.05, gs.t(4.5), [50, 57], 0.16, att=0.5, rel=0.4)
    sant_seq(b, gs, 0, "S G P S' P G S G P S' G' S'", 0.5 * 0.67, 0, 0.36, 0.3, t_end=gs.t(4.2), dur=2.0, sa=None)
    for bb in (0, 2):
        glk(b, gs.t(bb), 86 if bb == 0 else 90, 0.32, 0.35)
    gliss(b, gs.t(4) - 0.05, "S R G P D S' R' G' P' D' S''", 0.03, 0.28)
    sant(b, gs.t(4), 74, 0.5, 0.0, 2.2)
    b.cue(gs.t(-0.3), "the cradled silver coin: soft choir 'aah' D major, santoor harp arpeggios, glock, cadence + swar gliss on 'rare'")

    # ============ SAID SO: wry callback of the hook, mock-royal 'said so', spin up into the classroom
    q0 = gss.t(0)
    rub(b, q0, 38, 0.65)
    daf_pat(b, gss, 0, "D..k T.k. D..k T.k. D..k T.k.", 0.25, 0.42, t_end=MK("SAID") - 0.05)
    rub_seq(b, gss, 0, "S _ .P _ S _ .P _ S _ .P _", 0.5, -12, 0.5, t_end=MK("SAID") - 0.05)
    lead(b, "shehnai", clip(seq(gss, 0.5, HOOK + " r G m -", 0.5, vel=0.7), EVT("dull_fwip") + 0.02), -0.1, 0.7)
    rub(b, EVT("dull_fwip") + 0.05, 45, 0.55, 0.1, mute=0.9, dur=0.4)
    b.cue(q0, "'His copper coin was only worth something': the court HOOK again, small and dry (shehnai, daf, rubab)")
    nag(b, MK("SAID"), 66, 0.75)
    nag(b, MK("FLICK2"), 62, 0.85)
    reed(b, MK("SAID"), MK("FLICK2") + 0.3, [51, 55, 58], 0.26, att=0.02, rel=0.25)
    sgliss(b, MK("FLICK2") + 0.05, X2 - 0.02, 62, 93, 0.42, -0.5, 0.7, HIJAZ, 0.8)
    rev_cym(b, X2, 0.38, 1.0)
    b.cue(MK("SAID"), "mock-royal 'because he SAID SO': nagara dha - DHUM, Eb chord, santoor run up with the push into his eye")

    # ============ CLASS (G major, 135 bpm): pizzicato, glockenspiel, whistle, snaps; sneaky scissors figure
    b.group = "A"
    k_end = CUT
    glk(b, X2, 91, 0.45, 0.2)
    glk(b, X2 + 0.08, 95, 0.4, 0.3)
    for bb in range(0, 7):
        t = gcl.t(bb)
        if t >= k_end - 0.05:
            break
        pz(b, t, [43, 50][bb % 2], 0.7, -0.15)
        for m in ((67, 71) if bb % 2 == 0 else (69, 72)):
            pz(b, gcl.t(bb + 0.5), m, 0.48, 0.2)
        if bb % 2 == 1:
            kit(b, t, "snap", 0.55, 0.3)
    melody = "P' _ S'' _ R'' G'' R'' S'' D' _ P' _ _ _ _ _"
    lead(b, "whistle", clip(seq(gcl, 0, melody, 0.5, vel=0.8, sa=GSA), MK("GOLDSTAR") - 0.03), 0.12, 0.75)
    gs_t = MK("GOLDSTAR")
    for k, m in enumerate((91, 95, 98)):
        glk(b, gs_t + k * 0.06, m, 0.5, 0.1 + 0.15 * k)
    b.cue(X2, "CLASSROOM (G major 135): pizz bass G-D, off-beat pizz double stops, snaps, whistled tune; glock sparkle on 'gold star'")
    for k, m in enumerate((50, 51, 52, 53)):
        pz(b, gcl.t(6.5 + 0.18 * k), m, 0.5 + 0.05 * k, -0.2)
    b.cue(gcl.t(6.5), "sneaky chromatic pizz tiptoe under the scissors 'shing' (SFX)")

    # ============ LUNCH (136 bpm): chaos, bell (SFX), stars thrown, falling into the fort
    l_end = X3
    for k in range(4):
        kit(b, CUT + k * (gl.t(0) - CUT) / 4, "snare", 0.35 + 0.08 * k, -0.1)
    lb = gl.beat(MK("LUNCH_END"))
    for k in range(int(np.ceil(lb * 4))):
        bb = k * 0.25
        pz(b, gl.t(bb), [67, 71, 74, 71][k % 4] + (5 if (k // 8) % 2 else 0), 0.5 + (0.12 if k % 4 == 0 else 0), 0.25 if k % 2 else -0.05, 0.4)
        if k % 2 == 0:
            pz(b, gl.t(bb), [43, 50][(k // 2) % 2], 0.6, -0.2, 0.5)
            kit(b, gl.t(bb), "snare", 0.32 + (0.15 if k % 4 == 2 else 0), -0.1)
        if k % 4 == 2:
            kit(b, gl.t(bb), "clap", 0.5, 0.2)
    lead(b, "whistle", [(gl.t(0.5), (lb - 1.0) * gl.spb, I.sw("R''", GSA) - 12, 0.75, {"shake": 120})], 0.15, 0.6)
    for bb in (0.0, 2.0):
        for k, m in enumerate((79, 83, 86, 91)):
            glk(b, gl.t(bb) + k * 0.05, m, 0.4, -0.2 + 0.15 * k, 1.0)
    b.cue(gl.t(0), "LUNCH chaos on 'lunch' (with the SFX bell): pizz 16ths, snare 8ths, claps, whistle trill, glock runs")
    th = MK("THROW")
    for k, m in enumerate((79, 83, 86, 91, 95, 98)):
        glk(b, th + k * 0.025, m, 0.42, -0.4 + 0.16 * k, 1.2)
    b.cue(th, "stars thrown UP right after the bell: glock run up")
    fl = MK("FALL")
    cym(b, fl - 0.05, 0.3, 1.2)
    for k, m in enumerate((98, 95, 91, 86, 83, 79, 74)):
        glk(b, fl + k * 0.035, m, 0.32, 0.4 - 0.12 * k, 1.2)
    sgliss(b, fl + 0.05, l_end + 0.25, 86, 62, 0.42, 0.5, -0.4, HIJAZ, 1.2)
    b.cue(fl, "the stars flutter DOWN: falling glock turns into a falling Hijaz santoor run into the fort (school -> 1330)")

    # ============ GIVE UP: sunset, sarangi sigh, deflating two-note
    b.group = "B"
    gu = MK("GIVEUP")
    drone(b, X3, MK("BRING") + 0.2, 0.8, 0.5, 0.4)
    reed(b, X3 + 0.1, gu + 0.5, [38, 45], 0.2, att=0.6, rel=0.4)
    t3 = T.A("Three", 1).t
    lead(b, "sarangi", [(t3, 0.42, S("S'"), 0.7, {}), (t3 + 0.42, 0.38, S("n"), 0.65, {"glide": 0.14}),
                        (t3 + 0.8, 0.4, S("d"), 0.62, {"glide": 0.14}), (t3 + 1.2, 0.5, S("P"), 0.6, {"glide": 0.16})], -0.15, 0.75)
    lead(b, "sarangi", [(gu - 0.02, 0.22, S("G"), 0.62, {}), (gu + 0.2, 0.38, S("r"), 0.55, {"glide": 0.22})], -0.15, 0.8)
    rub(b, gu + 0.22, 38, 0.7, 0.0, 0.4)
    b.cue(X3, "FORT, sunset: tanpura + reed, sarangi sigh S'-n-d-P (meend) for 'Three years later'")
    b.cue(gu, "'gives up': deflating sarangi droop G -> r + low rubab 'bum'")
    xt = MK("XT")
    gliss(b, xt - 0.45, "S R G m P d n S' R' G'", 0.04, 0.2)
    gliss(b, xt + 0.02, "S' n d P m G r S", 0.05, 0.18, up=False)
    b.cue(xt - 0.45, "the TIME dissolve (three years pass): a soft swarmandal swirl up and back down")

    # ============ PAYOUT (D major, 138 = the herald's own drum, 2.3 strokes/s): fanfare, march, stop for the faint
    bp0 = gp.t(0)
    drone(b, bp0 - 0.1, MK("QUEUE") + 0.1, 0.6, 0.1, 0.2)
    for m, dl in [(50, 0.0), (57, 0.01), (62, 0.02)]:
        brass(b, bp0 + dl, m, gp.spb * 0.9, 0.75)
    brass(b, gp.t(1), 57, gp.spb * 0.9, 0.72)
    brass(b, gp.t(1), 62, gp.spb * 0.9, 0.72)
    brass(b, gp.t(2), 62, gp.spb * 1.6, 0.8)
    brass(b, gp.t(2), 69, gp.spb * 1.6, 0.78)
    lead(b, "shehnai", [(bp0 + 0.01, gp.spb * 0.9, S("S"), 0.8, {}), (gp.t(1), gp.spb * 0.9, S("P"), 0.85, {}),
                        (gp.t(2), gp.spb * 1.5, S("S'"), 0.95, {"shake": 35})], -0.1, 0.7)
    dhol_pat(b, gp, 0, "D.t.D.tt", 0.25, 0.48, t_end=MK("FAINT"), loop=4)
    daf_pat(b, gp, 0.5, "k.T.", 0.25, 0.4, t_end=MK("FAINT"), loop=6)
    sant_seq(b, gp, 2.5, "S' D P D S' D P D S' N D N S' N D N", 0.5, 0, 0.38, 0.25, t_end=MK("FAINT"), dur=0.65)
    rub_seq(b, gp, 1, "S .P S .P S .P S .P S", 0.5, -12, 0.55, t_end=MK("FAINT"))
    b.cue(bp0, "PAYOUT, locked to the herald's on-screen drum (2.3 strokes/s = 138 bpm): karnal fanfare S-P-S', shehnai, dhol + daf march, santoor 8ths")
    rl = MK("REAL")
    for m in (74, 78, 81, 86):
        sant(b, rl, m, 0.55, (m - 80) / 15, 1.6)
    reed(b, rl, MK("FAINT"), [50, 57, 62, 66], 0.3, att=0.02, rel=0.08, low=0.3)
    brass(b, rl, 62, MK("FAINT") - rl, 0.62)
    brass(b, rl, 66, MK("FAINT") - rl, 0.6)
    b.gates.append((MK("FAINT") + 0.02, MK("QUEUE") - 0.03, 0.04))
    b.cue(rl, "'real gold and silver': D-major shimmer chord; band cut at the faint (slide whistle + thud are SFX)")

    # ============ QUEUE (113): grand march, swell with the copper hills, tutti on 'hills', dive
    q0 = gq.t(0)
    hl = MK("HILLS")
    qr = gq.t(2)
    dhol_roll(b, q0 + 0.15, qr - 0.02, 16, 0.08, 0.55, 1.6)
    nag(b, qr, 62, 1.0)
    b.add("dhol", I.dhol("both", 0.95, _r()), qr, 0.0)
    cym(b, qr, 0.5, 2.4)
    for m in (50, 57, 62, 66):
        brass(b, qr, m, gq.spb * 1.8, 0.8)
    drone(b, q0, X4, 0.7, 0.1, 0.3)
    nbq = gq.beat(hl)
    for bb in np.arange(2, nbq - 0.05, 1.0):
        nag(b, gq.t(bb), 62 if bb % 2 == 0 else 70, 0.7 if bb % 2 == 0 else 0.5)
        if bb >= 1:
            dhol_pat(b, gq, bb, "D.tt.tD.", 0.125, 0.55, t_end=hl)
            daf_pat(b, gq, bb, "k.T.", 0.25, 0.38, t_end=hl)
    rub_seq(b, gq, 1, "S .P S .P S .P S .P S .P S .P S .P S .P", 0.5, -12, 0.6, t_end=hl)
    sant_seq(b, gq, 1, ("S G P G " * 18).strip(), 0.25, 0, 0.36, 0.2, t_end=hl, dur=0.65, acc=[1.15, .85, .95, .85])
    theme = "S - r - G - m - P - - - d - P - G - m - P - d - S' - - -"
    lead(b, "shehnai", clip(seq(gq, 1, theme, 0.25 * 1.0, vel=0.85), hl - 0.03), -0.12, 0.85)
    b.cue(q0, "'And the whole country shows up': a dhol roll out of the faint, the TUTTI as the lens flies down the road to the queue (nagara, dhol, cymbal, karnal D chord), grand Hijaz march, shehnai theme")
    hp0 = MK("HEAPS")
    sw_len = hl - hp0
    for k, ch in enumerate([[50, 57, 62], [51, 58, 63], [54, 57, 62, 66], [55, 59, 62, 67], [57, 62, 66, 69]]):
        t0_ = hp0 + k * sw_len / 5
        brass(b, t0_, ch[-1] - 12, sw_len / 5 * 0.98, 0.5 + 0.08 * k, "horn")
        reed(b, t0_, t0_ + sw_len / 5, ch, 0.24 + 0.05 * k, att=0.08, rel=0.08, low=0.3)
    choir(b, hp0, hl + 0.1, [62, 66, 69], 0.5, "a", 1.4, 0.3)
    nag_roll(b, hl - 1.3, hl - 0.03, 18, 0.12, 0.7, 72, 1.6)
    rev_cym(b, hl, 0.55, 1.8)
    b.cue(hp0, "'The copper piles up': the swell - rising chords D / Eb / D / G / A (horn + reed), choir, nagara roll, reverse cymbal")
    nag(b, hl, 55, 1.0)
    b.add("dhol", I.dhol("both", 1.0, _r()), hl, 0.0)
    cym(b, hl, 0.6, 2.4)
    for m in (38, 50, 57, 62, 66, 69):
        brass(b, hl, m, 0.75, 0.85, "karnal" if m > 45 else "tuba")
    choir(b, hl, hl + 0.7, [62, 66, 69, 74], 0.6, "a", 0.02, 0.5)
    for m in (50, 62, 66, 69, 74):
        sant(b, hl, m, 0.75, (m - 62) / 20, 2.0)
    bassn(b, hl, 38, 0.8, 1.0)
    sgliss(b, X4 - 0.4, X4 + 0.05, 93, 62, 0.4, 0.6, -0.6, HIJAZ, 0.8)
    b.cue(hl, "TUTTI on 'hills': nagara + dhol + cymbal + karnal / tuba D chord + choir + santoor; santoor dive down into the pocket")

    # ============ POCKET (G major, 134): pickup, slap groove, whistled hook quote, deflate slide
    b.group = "A"
    slp = MK("SLAP")
    glk(b, X4 + 0.08, 86, 0.35, 0.3)
    glk(b, X4 + 0.16, 91, 0.3, 0.1)
    for k in range(4):
        pz(b, gpk.t(-2 + 0.5 * k), I.sw(["S", "R", "G", "m"][k], GSA) - 12, 0.38 + 0.05 * k, 0.1)
    p_end = X5
    dfl = MK("DEFLATE")
    nbp = gpk.beat(p_end)
    for bb in np.arange(0, nbp - 0.2, 1.0):
        t = gpk.t(bb)
        if abs(t - dfl) < 0.5 * gpk.spb:
            continue
        pz(b, t, [43, 50][int(bb) % 2], 0.7, -0.15)
        for m in ((67, 71) if int(bb) % 2 == 0 else (69, 72)):
            pz(b, gpk.t(bb + 0.5), m, 0.45, 0.2)
        if int(bb) % 2 == 1:
            kit(b, t, "snap", 0.55, 0.3)
    kit(b, slp, "clap", 0.6, 0.0)
    b.cue(slp, "canteen groove from the counter slap (G major 134): pizz bass, off-beat double stops, snaps")
    hq = seq(gpk, 2, HOOK + " r G m P S' - - -", 0.5, 12, vel=0.8, sa=GSA)
    lead(b, "whistle", clip(hq, dfl - 0.15), 0.12, 0.75)
    b.cue(gpk.t(2), "'works exactly like his': the whistle quotes the Sultan's HOOK note for note (with its Hijaz Eb)")
    for k, m in enumerate((71, 70, 69, 68, 67)):
        pz(b, dfl + 0.06 + k * 0.08, m - 12, 0.55, -0.1)
    lead(b, "whistle", [(dfl, 0.18, I.sw("S'", GSA) + 12, 0.8, {}), (dfl + 0.18, 0.5, I.sw("P", GSA) + 12, 0.7, {"glide": 0.4})], 0.15, 0.7)
    glk(b, dfl, 98, 0.3, 0.3, 0.8)
    bassn(b, dfl + 0.45, 31, 0.5, 0.7)
    b.cue(dfl, "comic deflate: whistle slides down, chromatic pizz B-Bb-A-Ab-G, low bass drop (with the SFX squeak)")
    glk(b, EVT("coin_flip"), 98, 0.35, 0.2)
    h0_ = MK("HERO0")
    rev_cym(b, h0_, 0.45, 1.2)
    reed(b, h0_ - 0.75, h0_ + 0.05, [50, 57, 62, 66], 0.3, att=0.6, rel=0.1, swell=np.linspace(0.2, 1, ns(0.95)) ** 2)

    # ============ HEROIC (D major, 101): the hook made heroic, chord on 'ago', deflates on the sigh
    b.group = "B"
    h0 = ghr.t(0)
    ag = MK("AGO")
    sg = MK("SIGH")
    drone(b, X5, T.DUR, 0.75, 0.2, 0.2)
    nag(b, h0, 62, 1.0)
    b.add("dhol", I.dhol("both", 0.9, _r()), h0, 0.0)
    cym(b, h0, 0.45, 2.0)
    for bb, ch in [(0, [50, 57, 62, 66]), (1, [54, 57, 62, 66]), (2, [55, 59, 62, 67])]:
        for m in ch:
            brass(b, ghr.t(bb), m, ghr.spb * 0.95, 0.72 + 0.04 * bb)
        reed(b, ghr.t(bb), ghr.t(bb + 1), ch, 0.3, att=0.04, rel=0.1, low=0.3)
    choir(b, h0, sg, [62, 66, 69], 0.5, "a", 0.3, 0.3)
    lead(b, "shehnai", [(h0 + 0.01, ghr.spb, S("S"), 0.85, {}), (ghr.t(1), ghr.spb, S("G"), 0.88, {}),
                        (ghr.t(2), ghr.spb, S("P"), 0.92, {}), (ag, sg - ag, S("S'"), 1.0, {"shake": 30})], -0.1, 0.85)
    trem(b, h0 + 0.05, sg - 0.05, [62, 69], 14, 0.3, 0.5, 0.1)
    for bb in np.arange(0, 3, 1.0):
        nag(b, ghr.t(bb), 62 if bb == 0 else 66, 0.75)
        daf_pat(b, ghr, bb, "D.kk", 0.25, 0.45)
    nag_roll(b, ghr.t(2.3), ag - 0.03, 18, 0.15, 0.7, 70, 1.5)
    b.cue(h0, "HEROIC as the coin lands in his palm (D major 114): nagara + dhol + cymbal, karnal chords D / F# / G, choir, shehnai S-G-P-S'")
    nag(b, ag, 55, 1.0)
    b.add("dhol", I.dhol("both", 1.0, _r()), ag, 0.0)
    cym(b, ag, 0.55, 2.0)
    for m in (38, 50, 57, 62, 66, 69, 74):
        brass(b, ag, m, sg - ag + 0.15, 0.85, "karnal" if m > 45 else "tuba")
    choir(b, ag, sg + 0.1, [62, 66, 69, 74], 0.6, "a", 0.05, 0.2)
    for m in (50, 62, 66, 69, 74):
        sant(b, ag, m, 0.7, (m - 62) / 20, 2.0)
    bassn(b, ag, 38, sg - ag, 1.0)
    b.cue(ag, "the heroic chord on 'ago' (karnal + tuba + choir + santoor + nagara + cymbal)")
    b.deflate = (sg, sg + 0.5)
    b.cue(sg, "the chord DEFLATES on the sigh: the whole band's pitch sinks and fades in 0.5 s")

    # ============ PUNCH (post tracks: mixed after the deflate): tiptoe under the tings (SFX), rest under 'copy',
    # final comic sting after it
    b.post = True
    drone(b, sg + 0.45, T.DUR, 0.5, 0.35, 0.1, jaw=0.6)
    tp0 = T.A("just", 1).t - 0.02
    cp = MK("COPY")
    k = 0
    t = tp0
    while t < cp - 0.12:
        rub(b, t, [50, 51][k % 2], 0.42, -0.2 + 0.4 * (k % 2), mute=0.8, dur=0.35)
        t += 0.27
        k += 1
    b.cue(tp0, "tiptoe: muted rubab D-Eb under 'He just forgot to make it hard to' (tings + boing are SFX); rests under 'copy'")
    st_ = MK("STING")
    nag(b, st_, 55, 0.9)
    rub(b, st_, 38, 0.8)
    b.add("daf", I.daf("dum", 0.8, _r(), f0=86), st_, 0.0)
    brass(b, st_ + 0.01, 57, 0.42, 0.75, "mute", 0.0, scoop=-25, fall=-4.0)
    brass(b, st_ + 0.01, 50, 0.42, 0.6, "mute", 0.0, scoop=-25, fall=-4.0)
    b.cue(st_, "FINAL COMIC STING after 'copy': nagara + rubab D2 + daf + a deflating muted-brass 'bwaah' (falls a major third)")
    return b


BUS = {"hall": (1.6, 7, 1.5), "room": (0.6, 8, 1.8)}


SCENE_FADE = 0.25     # s: a set's bus fades out over this, `tail` s after the set change
SCENE_PRE = 0.8       # s: a bus is open again this long before its next set starts (pickups, reverse cymbals)


def scene_windows(scenes):
    """per bus group: 1 while one of its sets plays (+ tail), cosine fade-out after, 0 until SCENE_PRE before its next
    set. Kills a set's long rings and reverb tails at the dissolve while the next set (other bus) starts clean."""
    t = np.arange(N) / SR
    win = {}
    for grp in ("A", "B"):
        own = sorted((a, z, tl) for g_, a, z, tl in scenes if g_ == grp)
        w = np.zeros(N)
        for k, (a, z, tl) in enumerate(own):
            lo = max(0.0, a - SCENE_PRE)
            off = z + tl
            w = np.maximum(w, ((t >= lo) & (t < off)).astype(float))
            u = np.clip((t - off) / SCENE_FADE, 0, 1)
            w = np.maximum(w, np.where((t >= off) & (t < off + SCENE_FADE), 0.5 + 0.5 * np.cos(np.pi * u), 0.0))
        win[grp] = ndimage_smooth(w)
    return win


def ndimage_smooth(w, s=0.01):
    from scipy import ndimage
    return ndimage.uniform_filter1d(w, ns(s), mode="nearest")


def render(b, ref=-20.0):
    """normalise each instrument (all its scene parts together) to its TARGET, route the parts to bus A / B / post,
    reverb per bus, scene windows on A and B (clean set changes), then the main mix gets the stop-time gates and the
    deflate (pitch sinks + fades, silence after); the post bus (punch + final sting) is added after"""
    irs = {k: make_ir(rt, sd, pre=0.015, hf=hf) for k, (rt, sd, hf) in BUS.items()}
    buses = {g_: np.zeros((2, N), np.float32) for g_ in ("A", "B", "post")}
    wet = {(g_, k): np.zeros(N, np.float32) for g_ in buses for k in BUS}
    levels = {}
    C = 480000
    base_of = lambda k: k.split("~")[0]
    bases = {}
    for k in b.tr:
        bases.setdefault(base_of(k), []).append(k)
    for base, parts in bases.items():
        xs = [b.tr[k] for k in parts if b.tr[k] is not None]
        if not xs:
            continue
        tot = np.zeros((2, N), np.float32)
        for x in xs:
            tot += np.asarray(x)
        if not np.any(tot):
            continue
        L = integrated(tot)
        del tot
        if not np.isfinite(L):
            continue
        g = np.float32(dbg(ref + TARGET.get(base, -8) - L))
        levels[base] = (round(L, 1), round(ref + TARGET.get(base, -8), 1))
        send, bus = TRACKS[base[2:] if base.startswith("p_") else base]
        for k in parts:
            x = b.tr[k]
            grp = "post" if base.startswith("p_") else ("B" if k.endswith("~B") else "A")
            out = buses[grp]
            for a in range(0, N, C):
                seg = np.asarray(x[:, a:a + C]) * g
                out[:, a:a + C] += seg
                wet[(grp, bus)][a:a + C] += np.float32(send) * seg.mean(0)
            b.tr[k] = None
    for (grp, k), w in wet.items():
        if np.any(w):
            buses[grp] += convolve_st(w, irs[k]) * np.float32(0.75)
    wet.clear()
    if b.scenes:
        win = scene_windows(b.scenes)
        for grp in ("A", "B"):
            buses[grp] *= win[grp].astype(np.float32)[None, :]
    out = buses["A"] + buses["B"]
    # dead stops (stop-time) on the main mix
    gain = np.ones(N)
    for t0, t1, fd in b.gates:
        a, z = ns(t0), ns(t1)
        f = ns(fd)
        gain[a:a + f] = np.minimum(gain[a:a + f], np.linspace(1, 0, len(gain[a:a + f])))
        gain[a + f:z] = 0
        zz = gain[z:z + ns(0.02)]
        gain[z:z + ns(0.02)] = np.minimum(zz, np.linspace(0, 1, len(zz)))
    out *= gain[None, :].astype(np.float32)
    # the heroic chord deflates on the sigh: varispeed 1 -> 0.6 (pitch sinks ~9 semitones) while fading, then silence
    if b.deflate:
        d0, d1 = b.deflate
        i0 = ns(d0)
        L = ns(d1 - d0)
        sp = np.linspace(1.0, 0.6, L)
        y = varispeed(out, sp, i0)
        y *= (np.linspace(1, 0, L) ** 1.6)[None, :]
        out[:, i0:i0 + L] = y
        out[:, i0 + L:] = 0.0
    out += buses["post"]
    buses.clear()
    out = hp(out, 32, 2).astype(np.float32)
    out = shelf(out, 9000, -2.0, "high").astype(np.float32)
    return out, levels
