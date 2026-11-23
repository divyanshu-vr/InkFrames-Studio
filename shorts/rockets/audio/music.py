# Original score for the Mysore rockets short, composed here and synthesized with instruments.py (no samples, no
# borrowed melodies; the one quotation, two bars of the US anthem's "the rockets' red glare" phrase, is public domain
# and cleared by main, played on our own synthesized cornet).
# The arc follows the story: a Tamil NADASWARAM + THAVIL band over the ottu / tanpura drone for the hook and Hyder (Sa =
# D, raga-flavoured Hamsadhwani: S R G P N); a jaunty British FIFE-AND-DRUM quickstep for the laughing camp (G major);
# a sly sparse night (pizzicato tiptoe, a wobbly bassoon, a deflating muted 'wah', a dainty tea figure); dawn drums and
# kettledrums building into the battle, where "One rocket. Then fifty. Then hundreds" are three tutti steps up the
# motif (S, R, G) into a 137 bpm groove climbing to high Sa on "cannon"; a suspense build that STOPS for the tumbril
# blasts; the British fife theme deflated for the handkerchief; silence under "Wait, what?" and a double-take sting; a
# light pizzicato EXPLAINER for the chart and the kitchen (holes for the three cooker whistles, a heavy chord on
# "thick metal", a sad 'wah' for the paper cooker); the motif back, proud, for "Mysore's rockets were iron" with the
# same three steps for "more pressure, more push, more distance"; Seringapatam slow and dignified; a 6/8 SEA LILT
# (concertina, penny whistle) into Woolwich and a pompous fanfare for "names them after himself"; dark rain-and-drums
# at Fort McHenry; a dawn chord; the stadium hush, the two-bar ANTHEM QUOTE on a solo cornet whose held note bends
# into the nadaswaram motif when the pyro trail turns into a Mysore rocket ("grandchild"); a sly tag on the callback,
# the bed -12 dB under "firework.".
# Every section sits on a tempo grid built from two word markers in timeline.py (a new take or an events.json re-sync
# re-times the music with no edits).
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
MK = T.mark
EVT = lambda k: T.EV[k].t
W = lambda w, k=1, o=0.0, e="s": T.A(w, k, o, e).t
SA = 62          # Sa = D4 (the Indian motif, the sea lilt, McHenry, the anthem quote, the callback)
GSA = 67         # the British / explainer key: G (fife sounds an octave up: GF = G5)
GF = 79

R = rng(20261108)


def S(tok, sa=SA):
    return I.sw(tok, sa)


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
    "drone": (0.18, "hall"), "ottu": (0.12, "hall"), "nadas": (0.16, "hall"), "thavil": (0.08, "room"),
    "mridangam": (0.08, "room"), "jalra": (0.12, "room"), "nagara": (0.2, "hall"), "fife": (0.12, "room"),
    "fdrum": (0.08, "room"), "bdrum": (0.12, "hall"), "pizz": (0.1, "room"), "bassoon": (0.1, "room"),
    "glock": (0.16, "room"), "strings": (0.25, "hall"), "brass": (0.15, "hall"), "cornet": (0.2, "hall"),
    "timp": (0.15, "hall"), "cymbal": (0.15, "hall"), "swar": (0.28, "hall"), "conc": (0.1, "room"),
    "whistle": (0.12, "room"), "choir": (0.35, "hall"), "veena": (0.15, "hall"), "mute": (0.1, "room"),
}
TARGET = {  # balance inside the band (LU, integrated over each track's active span)
    "drone": -12.0, "ottu": -12.0, "nadas": -3.0, "thavil": -6.0, "mridangam": -7.5, "jalra": -14.0, "nagara": -6.0,
    "fife": -4.0, "fdrum": -7.0, "bdrum": -9.0, "pizz": -5.0, "bassoon": -5.5, "glock": -8.0, "strings": -8.0,
    "brass": -6.0, "cornet": -4.0, "timp": -8.0, "cymbal": -13.0, "swar": -9.0, "conc": -6.0, "whistle": -4.5,
    "choir": -9.0, "veena": -6.0, "mute": -6.0,
}
TRK_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "_cache", "tracks")


class Band:
    def __init__(self):
        os.makedirs(TRK_DIR, exist_ok=True)      # disk-backed track buffers (low commit charge on a busy machine)
        self.tr = {}
        self.cues = []
        self.gates = []        # (t_stop, t_resume, fade_s): dead stops on the whole music bus
        self.group = "A"       # sections alternate between bus A and bus B (each with its own reverb), see `scenes`
        self.scenes = []       # (group, start, end, tail, fade): after end + tail the group's bus fades out

    def add(self, name, x, t, p=0.0, g=1.0):
        x = np.asarray(x, float)
        key = name + ("~B" if self.group == "B" else "")
        if key not in self.tr:
            self.tr[key] = np.lib.format.open_memmap(os.path.join(TRK_DIR, f"{key.replace('~', '_')}.npy"), mode="w+",
                                                     dtype=np.float32, shape=(2, N))
        place(self.tr[key], pan(x, p) if x.ndim == 1 else x, t, g)

    def cue(self, t, text):
        self.cues.append((float(t), text))


# ---------------------------------------------------------------- helpers
def seq(g, b0, pat, step=0.5, transpose=0, vel=0.9, sa=SA):
    """sargam string -> [(t, dur, midi, vel, opts)] on grid g from beat b0; each token = `step` beats; '-' holds,
    '_' rests; ':v' = velocity, '~' prefix = meend glide into it, '!' suffix = shake, '^' suffix = gamaka (one semitone
    up, 5.5 Hz), '^^' = a wider gamaka (two semitones)"""
    out = []
    b = b0
    for tok in pat.split():
        if tok == "-":
            if out:
                t, d, m, v, o = out[-1]
                out[-1] = (t, d + step * g.spb, m, v, o)
        elif tok != "_":
            o = {}
            v = vel
            if ":" in tok:
                tok, vv = tok.split(":")
                v = float(vv)
            if tok.startswith("~"):
                o["glide"] = 0.1
                tok = tok[1:]
            if tok.endswith("^^"):
                o["gam"] = (2, 5.0)
                tok = tok[:-2]
            elif tok.endswith("^"):
                o["gam"] = (1, 5.5)
                tok = tok[:-1]
            if tok.endswith("!"):
                o["shake"] = 30
                tok = tok[:-1]
            out.append((g.t(b), step * g.spb, I.sw(tok, sa) + transpose, v, o))
        b += step
    return out


def at_notes(spec, sa=SA, transpose=0):
    """[(t, dur, token, vel[, opts])] -> phrase notes (free timing, anchored to words)"""
    out = []
    for x in spec:
        t, d, tok, v = x[:4]
        o = x[4] if len(x) > 4 else {}
        out.append((t, d, I.sw(tok, sa) + transpose, v, o))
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


LEADS = {"nadas": I.nadaswaram, "fife": I.fife, "bassoon": I.bassoon, "whistle": I.penny_whistle, "cornet": None}


def lead(b, name, notes, p=0.0, gain=1.0, **kw):
    if not notes:
        return
    t0, y = LEADS[name](_ph(notes), _r(), **kw)
    b.add(name, y, t0, p, gain)


def drone(b, t0, t1, gain=1.0, fin=0.6, fout=0.8, jaw=1.0):
    x, s = I.tanpura(t0, t1, _r(), jaw=jaw)
    n = ns(t1 - t0 + fout)
    x = x[:, :n]
    e = env_ar(x.shape[1], fin, ns(t1 - t0), fout)
    b.add("drone", x * e[None, :], t0, 0.0, gain)


def ottu(b, t0, t1, midis=(50, 57), gain=1.0, fin=0.3, fout=0.4):
    y = I.ottu(t1 - t0, _r(), midis)
    e = env_ar(len(y), fin, ns(t1 - t0), fout)
    b.add("ottu", y * e, t0, 0.0, gain)


THAV = {"X": "dhi", "D": "dhom", "t": "ta", "k": "ki", "g": "gum"}


def thavil(b, g, b0, pat, step=0.25, vel=0.6, t_end=None, loop=1, hum=0.003, p=0.05):
    """thavil pattern: X = dhi (both), D = dhom (bass stick), t = ta (thimble crack), k = ki (light), g = gum, '.' rest"""
    pat = pat.replace(" ", "")
    for rep in range(loop):
        for i, c in enumerate(pat):
            if c not in THAV:
                continue
            t = g.t(b0 + (rep * len(pat) + i) * step)
            if t_end is not None and t >= t_end - 0.02:
                return
            v = vel * {"X": 1.0, "D": 0.95, "t": 0.85, "k": 0.5, "g": 0.9}[c] * R.uniform(0.9, 1.06)
            b.add("thavil", mem(I.thavil, THAV[c], 0.8) * v / 0.8, t + R.normal(0, hum), p + (0.1 if c in "tk" else -0.05))


MRI = {"N": "nam", "d": "dhi", "T": "thom", "X": "dhin", "h": "tha", "k": "ki", "c": "chapu"}


def mri(b, g, b0, pat, step=0.25, vel=0.55, t_end=None, loop=1, p=-0.1):
    pat = pat.replace(" ", "")
    for rep in range(loop):
        for i, c in enumerate(pat):
            if c not in MRI:
                continue
            t = g.t(b0 + (rep * len(pat) + i) * step)
            if t_end is not None and t >= t_end - 0.02:
                return
            b.add("mridangam", mem(I.mridangam, MRI[c], 0.7) * vel / 0.7 * R.uniform(0.9, 1.05), t + R.normal(0, 0.003), p)


def jalra(b, t, vel=0.35, open_=True, p=0.25):
    b.add("jalra", mem(I.manjira, 0.5, open_=open_, var=4) * vel / 0.5, t, p)


def jalra_pat(b, g, b0, b1, every=1.0, off=0.5, vel=0.3):
    bb = b0 + off
    while bb < b1 - 1e-6:
        jalra(b, g.t(bb), vel, True)
        bb += every


def nag(b, t, f=70.0, vel=0.8, p=-0.15, g=1.0):
    b.add("nagara", I.nagara(vel, _r(), f=f), t, p, g)


def nag_roll(b, t0, t1, rate=16, v0=0.15, v1=0.6, f=80.0, curve=1.4):
    for t_, v in I.roll_times(t0, t1, rate, v0, v1, R, curve):
        b.add("nagara", mem(I.nagara, 0.5, f=f, dur=0.5, var=6) * v / 0.5, t_, -0.1)


FD = {"t": "tap", "a": "accent", "f": "flam", "d": "drag", "r": "rim"}


def fdrum(b, t, kind="tap", vel=0.6, p=0.15):
    x, off = mem(I.field_drum, kind, 0.7, var=4)
    b.add("fdrum", x * vel / 0.7, t - off + R.normal(0, 0.003), p)


def fd_pat(b, g, b0, pat, step=0.25, vel=0.55, t_end=None, loop=1):
    pat = pat.replace(" ", "")
    for rep in range(loop):
        for i, c in enumerate(pat):
            if c not in FD:
                continue
            t = g.t(b0 + (rep * len(pat) + i) * step)
            if t_end is not None and t >= t_end - 0.02:
                return
            fdrum(b, t, FD[c], vel * (1.2 if c in "ar" else 1.0) * R.uniform(0.9, 1.05))


def fd_roll(b, t0, t1, rate=22, v0=0.12, v1=0.5, curve=1.3):
    for t_, v in I.roll_times(t0, t1, rate, v0, v1, R, curve):
        fdrum(b, t_, "tap", v * 0.9)


def bdrum(b, t, vel=0.7, p=0.0):
    b.add("bdrum", mem(I.bass_drum, 0.8, var=3) * vel / 0.8, t, p)


def pz(b, t, m, vel=0.6, p=0.0, dur=0.6):
    b.add("pizz", mem(I.pizz, F(m), round(float(vel), 1), dur=dur, var=3), t + R.normal(0, 0.003), p)


def glk(b, t, m, vel=0.5, p=0.2, dur=1.4):
    b.add("glock", mem(I.glock, F(m), round(float(vel), 1), dur=dur, var=2), t, p)


def brass(b, t, m, dur, vel=0.7, kind="horn", p=None, scoop=-30, fall=0.0, g=1.0, track="brass"):
    b.add(track, I.brass(F(m), dur, vel, _r(), kind, scoop=scoop, fall=fall), t, (m - 60) / 30 if p is None else p, g)


def strings(b, t0, t1, midis, vel=0.45, att=0.4, rel=0.6, trem=0.0, p=0.0, swell=None, bright=1.0):
    b.add("strings", I.strings(list(midis), max(t1 - t0, 0.1), vel, _r(), att, rel, 3, trem, bright, 1.0, swell), t0, p)


def timp(b, t, m, vel=0.7, p=-0.1):
    b.add("timp", I.timpani(F(m), vel, _r(), dur=2.0), t, p)


def timp_roll(b, t0, t1, m, rate=14, v0=0.15, v1=0.6):
    for t_, v in I.roll_times(t0, t1, rate, v0, v1, R, 1.3):
        b.add("timp", mem(I.timpani, F(m), 0.5, dur=0.6, var=4) * v / 0.5, t_, -0.1)


def cym(b, t, vel=0.4, dur=2.0, p=0.0):
    b.add("cymbal", I.cymbal(vel, _r(), dur=dur), t, p)


def rev_cym(b, t_end, vel=0.45, dur=1.4, g=0.8):
    sw_ = I.cymbal(vel, _r(), dur=dur)[::-1].copy()
    b.add("cymbal", sw_ * np.linspace(0, 1, len(sw_)) ** 2, t_end - len(sw_) / SR, 0.0, g)


def gliss(b, t0, notes, dt=0.035, vel=0.45, up=True, spread=0.8, sa=SA):
    ms = [I.sw(x, sa) for x in notes.split()]
    if not up:
        ms = ms[::-1]
    for i, m in enumerate(ms):
        p = spread * ((i / max(len(ms) - 1, 1)) * 2 - 1) * (1 if up else -1)
        b.add("swar", mem(I.swar, F(m), 0.6, var=3) * vel / 0.6 * (0.8 + 0.2 * i / len(ms)), t0 + i * dt, p)


def veena(b, t, m, vel=0.6, p=-0.15, dur=1.8, meend=None):
    b.add("veena", I.sitar(F(m), dur, vel, _r(), meend=meend, jaw=0.7, symp=0.08), t, p)


def conc(b, t0, t1, midis, vel=0.45, p=0.0):
    b.add("conc", I.concertina(list(midis), max(t1 - t0, 0.05), vel, _r()), t0, p)


def choir(b, t0, t1, midis, vel=0.5, vowel="a", att=0.5, rel=0.7, p=0.0):
    b.add("choir", I.choir(list(midis), max(t1 - t0, 0.1), vel, _r(), vowel, voices=3, att=att, rel=rel), t0, p)


def cornet(b, notes, p=0.05, gain=1.0):
    """a solo cornet line: [(t, dur, midi, vel, opts)] -> one brass note each (legato: the next note starts as the last
    one's release begins)"""
    for (t, d, m, v, o) in notes:
        x = I.brass(F(m), d, v, _r(), "cornet", scoop=o.get("scoop", -22), rel=o.get("rel", 0.09), fall=o.get("fall", 0.0))
        b.add("cornet", x, t, p, gain)


# Hamsadhwani (S R G P N) and the other scales (semitones above Sa)
HAMSA = (0, 2, 4, 7, 11)
MAJOR = (0, 2, 4, 5, 7, 9, 11)
MINOR = (0, 2, 3, 5, 7, 8, 10)
MOTIF_UP = "S R G - P N^ S' -"           # the rocket rising (8ths): D E F#. A C# D'
MOTIF_DN = "N P G R S - - -"             # and coming down, sly


# ================================================================ build
def build():
    b = Band()
    X = {k: MK(k) for k in ("X2", "X3", "X4", "CUT1", "X6", "X7", "X8", "X9", "X10", "CUT2", "X12", "X13", "X14", "CUT3",
                            "X15", "X16", "X17", "X17B", "CUT4")}
    b.scenes = [("A", 0.0, X["X3"], 0.35, 0.3), ("B", X["X3"], X["CUT1"], 0.0, 0.03), ("A", X["CUT1"], X["X6"], 0.3, 0.3),
                ("B", X["X6"], X["X7"], 0.3, 0.3), ("A", X["X7"], X["X8"], 0.25, 0.25), ("B", X["X8"], MK("BLOW") - 0.07, 0.0, 0.04),
                ("A", X["X10"], MK("WHAT_E"), 0.0, 0.03), ("B", MK("WHAT_E") - 0.02, X["X14"], 0.3, 0.3),
                ("A", X["X14"], X["CUT3"], 0.0, 0.03), ("B", X["CUT3"], X["X16"], 0.45, 0.4), ("A", X["X16"], X["X17"], 0.35, 0.3),
                ("B", X["X17"], X["CUT4"], 0.0, 0.03), ("A", X["CUT4"], T.DUR, 0.0, 0.0)]
    gh, gc, gy, gn, gd, gb = G["hook"], G["camp"], G["hyder"], G["night"], G["dawn"], G["battle"]
    gsu, gch, gk, gi, gse, gsea, gm, gg = G["surrender"], G["chart"], G["kitchen"], G["iron"], G["seringa"], G["sea"], G["mchenry"], G["grand"]

    # ============ HOOK (A): nadaswaram + thavil + ottu, the motif rising with the lashing, the band hit on 'lit'
    b.group = "A"
    x3 = X["X3"]
    drone(b, 0.0, x3 + 0.1, 0.8, 0.05, 0.5)
    ottu(b, 0.0, x3 + 0.05, (50, 57), 1.0, 0.15, 0.35)
    thavil(b, gh, 0, "D...k.k.t...k.k.", 0.25, 0.42, loop=1)
    thavil(b, gh, 4, "D...k.t.t.k.kk.k", 0.25, 0.48, t_end=MK("LIT") - 0.02)
    lead(b, "nadas", seq(gh, 2, MOTIF_UP, 0.5, vel=0.82), 0.05, 0.9)
    b.cue(gh.t(2), "the ROCKET MOTIF rises on nadaswaram with the lashing ('iron tubes of gunpowder to swords'): S R G . P N S'")
    lt = MK("LIT")
    thavil(b, gh, 6, "X", 0.25, 0.9)
    nag(b, lt, 66, 0.85)
    cym(b, lt, 0.35, 1.8)
    jalra(b, lt, 0.5)
    lead(b, "nadas", seq(gh, 6, "S'! - R' S' N P^ - G R S -", 0.5, vel=0.9) +
         seq(gh, 11.5, "P N S' R' S'! - _", 0.5, vel=0.85), 0.05, 0.9)
    thavil(b, gh, 6.5, "k.t.kkD.k.tktkX.k.t.kkD.k.tktk", 0.25, 0.55, t_end=gh.t(13.5))
    jalra_pat(b, gh, 6, 13.5, 1.0, 0.5, 0.28)
    nag(b, gh.t(8), 70, 0.6)
    nag(b, gh.t(10), 66, 0.6)
    nag(b, gh.t(12), 70, 0.55)
    b.cue(lt, "SPARK on 'lit': the band hits (thavil dhi + nagara + jalra + cymbal), nadaswaram high Sa; the full thavil groove for the reveal")
    fd_roll(b, gh.t(13.0), x3 - 0.02, 22, 0.08, 0.42)
    b.cue(gh.t(13.0), "'with the British': a British field-drum roll creeps in under the last Indian phrase (into the camp)")

    # ============ CAMP (B): the fife-and-drum quickstep in G
    b.group = "B"
    cut1 = X["CUT1"]
    fife_up = [(gc.t(-1), gc.spb * 0.5, I.sw("P", GF - 12), 0.75, {}), (gc.t(-0.5), gc.spb * 0.5, I.sw("N", GF - 12), 0.78, {})]
    tune = (seq(gc, 0, "S S G P", 0.5, vel=0.85, sa=GF) +
            seq(gc, 2, "R:0.8 G:0.7 R:0.8 G:0.7 R:0.8 G:0.7 R:0.8 G:0.7", 0.25, vel=0.8, sa=GF) +
            [(gc.t(4), gc.spb * 1.4, I.sw("S'", GF), 0.85, {"bend": (-8.0, 0.6)})])
    lead(b, "fife", fife_up + tune, 0.12, 0.9)
    lead(b, "fife", seq(gc, 0, ".D .D S G", 0.5, vel=0.6, sa=GF), 0.25, 0.45)
    b.cue(gc.t(-1), "the BRITISH CAMP (G major 120): fife pickup, quickstep; a nervous trill while they 'spot soldiers carrying', then a slow incredulous slide up for 'ten-foot bamboo rockets'")
    lg = MK("LAUGH")
    lead(b, "fife", seq(gc, 6, "S':0.95 P:0.9 G:0.85", 0.5, vel=0.9, sa=GF), 0.12, 0.95)
    for k in range(3):
        fdrum(b, gc.t(6 + 0.5 * k), "rim", 0.7)
    b.cue(lg, "'they laugh': the fife's HA-HA-HA (G6 D6 B5) with three rimshots")
    tune2 = seq(gc, 8, "S S G P S' - P - m G R S", 0.5, vel=0.85, sa=GF)
    lead(b, "fife", clip(tune2, cut1 - 0.01), 0.12, 0.9)
    lead(b, "fife", clip(seq(gc, 8, ".D .D S G D - G - R S .N .D", 0.5, vel=0.6, sa=GF), cut1 - 0.01), 0.25, 0.45)
    fd_pat(b, gc, -1, "d...t.t.", 0.125, 0.5)
    for bar in range(0, 12, 2):
        if bar == 6:
            continue
        fd_pat(b, gc, bar, "a.t.f.t.", 0.25, 0.5, t_end=cut1)
        if gc.t(bar) < cut1 - 0.03:
            bdrum(b, gc.t(bar), 0.55)
    fd_roll(b, gc.t(7.0), gc.t(8.0) - 0.03, 22, 0.15, 0.4)
    bub = MK("BUBBLE")
    for k, m in enumerate(("S", "R", "G", "P", "N", "S'")):
        b.add("glock", mem(I.glock, F(I.sw(m, SA + 12)), 0.4, dur=1.0, var=2) * 0.8, bub + 0.03 + k * 0.045, 0.3 - 0.1 * k)
    b.cue(bub, "the Diwali bubble pops: a glock twinkle up the Indian scale (S R G P N S', a wink at the motif)")
    b.cue(cut1, "HARD CUT 1: the British march stops dead on the cut")

    # ============ HYDER (A): cool and regal; drone only under the whisper
    b.group = "A"
    x6 = X["X6"]
    drone(b, cut1, x6 + 0.3, 0.75, 0.02, 0.5, jaw=0.8)
    ottu(b, cut1, x6 + 0.2, (50, 57), 0.85, 0.03, 0.4)
    mri(b, gy, 0, "T...k.h.N...d.k.T...k.h.N.k.d...", 0.25, 0.5, t_end=MK("HIDE") - 0.25)
    veena(b, gy.t(0), S(".P"), 0.6, -0.2)
    veena(b, gy.t(0.5), S("S"), 0.55, -0.15)
    veena(b, gy.t(1.0), S("G"), 0.6, -0.1, 2.2)
    lead(b, "nadas", seq(gy, 1.5, "P:0.75 G^:0.72 R:0.7 S:0.72 - _", 0.5, vel=0.72, transpose=-12), -0.05, 0.85)
    b.cue(cut1, "HYDER (D, 96): tanpura + ottu from the cut, a slow mridangam, veena plucks; a cool low nadaswaram P G R S for 'Hyder Ali, doesn't even look up'")
    veena(b, gy.t(3.5), S("R"), 0.4, -0.2, 1.2)
    he = MK("HIDE_E")
    b.add("thavil", I.thavil("dhom", 0.55, _r()), he + 0.035, -0.05)
    jalra(b, he + 0.04, 0.32)
    b.cue(MK("HIDE"), "'Light them.' (the whisper): the drone only, dipped 9 dB; the soft thavil 'dhom' + jalra land AFTER 'them.'")

    # ============ NIGHT (B): smug fife 'ta-da', then the sly night
    b.group = "B"
    x7 = X["X7"]
    rt = MK("RIGHT")
    lead(b, "fife", [(W("British", 3) + 0.0, 0.13, I.sw("P", GF), 0.6, {}), (W("British", 3) + 0.13, 0.12, I.sw("D", GF), 0.62, {}),
                     (W("are", 1), 0.14, I.sw("N", GF), 0.65, {}), (rt, 0.45, I.sw("S'", GF), 0.75, {"shake": 25})], 0.12, 0.7)
    fdrum(b, rt, "drag", 0.5)
    bdrum(b, rt, 0.4)
    b.cue(rt, "'the British are right': a smug little fife 'ta-da' + a drum drag")
    bass = [(0, 50), (1, 45), (2, 50), (3, 45), (4, 53), (5, 48), (6, 50), (7, 45), (8, 43)]
    for bb, m in bass:
        t = gn.t(bb)
        if t < x7 - 0.1:
            pz(b, t, m, 0.62, -0.15, 0.6)
    for bb in np.arange(0.5, 9, 1.0):
        t = gn.t(bb)
        if t < x7 - 0.15 and not (5.0 < bb < 6.0):
            for m in (65, 69):
                pz(b, t, m, 0.38, 0.2, 0.4)
    for bb, m in [(0.75, 93), (2.25, 89), (3.75, 96)]:
        glk(b, gn.t(bb), m, 0.28, 0.4, 1.2)
    b.cue(gn.t(0), "THAT NIGHT (D minor 109): pizzicato tiptoe D-A, off-beat F-A plucks, glock stars (crickets are SFX)")
    lead(b, "bassoon", [(W("wobble", 1) + 0.05, 0.42, 50, 0.7, {"glide": 0.12, "shake": 60}),
                        (W("wobble", 1) + 0.47, 0.3, 53, 0.65, {"glide": 0.12, "shake": 60})] +
         [(W("zigzag", 1) + 0.04 + 0.12 * k, 0.11, (57, 50)[k % 2], 0.62, {}) for k in range(4)], -0.2, 0.75)
    lead(b, "bassoon", [(W("barely", 1), 0.2, 53, 0.62, {}), (W("barely", 1) + 0.22, 0.2, 52, 0.6, {}),
                        (W("hurt", 1), 0.22, 51, 0.6, {}), (W("anyone", 1), 0.36, 50, 0.6, {"glide": 0.25})], -0.2, 0.75)
    b.add("mute", I.brass(F(45), 0.22, 0.55, _r(), "mute", scoop=-20), W("anyone", 1) + 0.02, 0.0)
    b.add("mute", I.brass(F(44), 0.5, 0.5, _r(), "mute", scoop=-20, fall=-3.0), W("anyone", 1) + 0.27, 0.0)
    b.cue(W("wobble", 1), "the rockets 'wobble, zigzag': the bassoon wobbles (wide shake, slides), then zigzags A-D-A-D")
    b.cue(W("barely", 1), "'barely hurt anyone': bassoon creeps down F-E-Eb-D, a muted-brass 'wah-wahhh' deflates")
    for k, (dt, m) in enumerate([(0.0, 86), (0.17, 83), (0.34, 79), (0.51, 83), (0.85, 86), (1.02, 91)]):
        glk(b, W("Why", 1) + 0.1 + dt, m, 0.3, 0.3, 0.9)
    for dt, m in [(0.0, 43), (0.34, 50), (0.68, 47), (1.02, 50)]:
        pz(b, W("Why", 1) + 0.1 + dt, m, 0.45, -0.1, 0.5)
    b.cue(W("Why", 1), "'Why waste a cannonball on a firework?': a dainty tea-time glock + pizz figure (G major); the teacup clink (SFX) is the button")

    # ============ DAWN (A): drums building, nadaswaram war call, weird riser
    b.group = "A"
    x8 = X["X8"]
    bt = MK("BATTLE")
    ottu(b, x7 - 0.1, x8 + 0.2, (50, 57), 0.9, 0.5, 0.2)
    strings(b, x7, x8 + 0.05, [38, 45], 0.4, 0.8, 0.2, trem=0.6)
    nag_roll(b, x7 + 0.1, bt - 0.03, 14, 0.08, 0.5, 74, 1.5)
    b.cue(x7, "DAWN: ottu + low string tremolo, Mysore's kettledrums (nagara) roll in")
    thavil(b, gd, 0, "X", 0.25, 0.85)
    nag(b, bt, 62, 0.85)
    cym(b, bt, 0.28, 1.5)
    thavil(b, gd, 0.5, "k.t.kkD.k.t.kkX.k.t.kkD.k.tktk", 0.25, 0.5, t_end=MK("WEIRD") - 0.05)
    for bb in (2.0,):
        nag(b, gd.t(bb), 70, 0.6)
    lead(b, "nadas", [(bt + 0.02, gd.spb * 1.0, S("P"), 0.85, {"gam": (2, 5.0)}), (gd.t(1), gd.spb * 1.3, S("S'"), 0.95, {"shake": 30})], 0.05, 0.9)
    b.cue(bt, "'Then the Battle of Pollilur begins': thavil + nagara + cymbal, the nadaswaram WAR CALL P - S'")
    wd = MK("WEIRD")
    lead(b, "nadas", [(wd - 0.05, MK("ONE") - wd - 0.05, S("S'"), 0.85, {"bend": (0.0, 0.1), "gam": (1, 7.0, 0.05)})], 0.05, 0.75)
    strings(b, wd - 0.1, MK("ONE") - 0.03, [39, 46, 51], 0.42, 0.25, 0.05, trem=0.8,
            swell=np.linspace(0.3, 0.8, ns(MK("ONE") - wd + 0.1)) ** 1.5)
    timp_roll(b, wd, MK("ONE") - 0.04, 38, 16, 0.08, 0.42)
    rev_cym(b, MK("ONE") - 0.02, 0.3, 0.8, 0.6)
    b.cue(wd, "'something weird happens': an Eb-minor string tremolo swell (the weird half-step), a quivering nadaswaram, a timpani roll + reverse cymbal into 'One'")

    # ============ LADDER (B): One (S) / fifty (R) / hundreds (G), then the battle groove
    b.group = "B"
    steps = [("ONE", 0, 0.7, ["S"], 2), ("FIFTY", 2, 0.8, ["R"], 2), ("HUNDREDS", 4, 0.95, ["G"], 4)]
    for name, semis, v, toks, nb in steps:
        t = MK(name) - 0.05
        m0 = SA + semis
        for m in (m0 - 24, m0 - 12):
            brass(b, t, m, 0.9 if name != "HUNDREDS" else 1.3, v * 0.85, "horn" if m > 40 else "tuba")
        strings(b, t, t + 0.9, [m0 - 24, m0 - 12, m0], 0.55 * v, 0.03, 0.5)
        timp(b, t, m0 - 24, 0.75 * v)
        nag(b, t, 64 + 4 * semis / 2, 0.8 * v)
        b.add("thavil", I.thavil("dhi", 0.85 * v, _r()), t, 0.0)
        if name != "ONE":
            cym(b, t, 0.3 + 0.15 * (semis / 4), 1.6 if name == "FIFTY" else 2.4)
        if name == "HUNDREDS":
            bdrum(b, t, 0.8)
        b.cue(t, f"ladder step '{name.lower()}': tutti on {['Sa (D)', 'Ri (E)', 'Ga (F#)'][semis // 2]} (horns, tuba, strings, timpani, nagara, thavil)")
    lead(b, "nadas", [(MK("ONE") - 0.03, MK("FIFTY") - MK("ONE") - 0.04, S("S"), 0.8, {"gam": (1, 5.5, 0.15)}),
                      (MK("FIFTY") - 0.03, MK("HUNDREDS") - MK("FIFTY") - 0.03, S("R"), 0.85, {"gam": (2, 5.5, 0.12)}),
                      (MK("HUNDREDS") - 0.03, gb.t(2) - MK("HUNDREDS") + 0.03, S("G"), 0.95, {"gam": (1, 6.0, 0.1)})] +
         seq(gb, 2, "P - N^ - S'! - - -", 0.5, vel=0.95), 0.05, 0.95)
    b.cue(gb.t(2), "the motif keeps climbing (P, N) to HIGH SA on 'cannon' (battle grid beat 4)")
    x9, x10 = X["X9"], X["X10"]
    blow = MK("BLOW")
    thavil(b, gb, 0.5, "k.t.kkD.ktt.kkX.ktt.kkD.ktt.ktk", 0.25, 0.55, t_end=x9 + 0.05, loop=3)
    for bb in np.arange(0, 11, 1.0):
        t = gb.t(bb)
        if t < x9:
            nag(b, t, (62, 70)[int(bb) % 2], 0.6 if bb % 2 == 0 else 0.45)
            if bb % 2 == 0:
                bdrum(b, t, 0.45)
    jalra_pat(b, gb, 0, 10.5, 0.5, 0.25, 0.22)
    strings(b, MK("HUNDREDS"), x9 + 0.1, [38, 45, 50], 0.42, 0.1, 0.2, trem=0.7)
    timp(b, MK("CANNON"), 38, 0.75)
    cym(b, MK("CANNON"), 0.28, 2.0)
    lead(b, "nadas", seq(gb, 6, "S':0.9 N P G R S .N S P G R S G P N S'", 0.25, vel=0.85) +
         seq(gb, 10, "S'! - _ _", 0.5, vel=0.8), 0.05, 0.9)
    for k, bb in enumerate([6.0, 6.75, 7.25, 7.6]):
        glk(b, gb.t(bb), 98 - 2 * k, 0.3 - 0.04 * k, 0.3, 0.8)
    b.cue(gb.t(6), "'skipping across the ground like stones on a pond': the motif tumbles down in bouncing 16ths (glock skips), back up for 'pond'")
    # chaos: thinner, darker, a suspense build that STOPS for the blasts
    thavil(b, gb, np.ceil(gb.beat(x9)), "t.k.t.k.t.k.t.k.", 0.25, 0.4, t_end=blow - 0.08, loop=3)
    nb0 = np.ceil(gb.beat(x9))
    for k, bb in enumerate(np.arange(nb0, gb.beat(blow) - 0.05, 1.0)):
        nag(b, gb.t(bb), 62, 0.35 + 0.08 * k)
    strings(b, x9 - 0.05, blow - 0.05, [38, 39, 45], 0.42, 0.2, 0.02, trem=0.9,
            swell=np.linspace(0.45, 0.85, ns(blow - x9 + 0.1)) ** 1.3)
    timp_roll(b, gb.t(nb0 + 2), blow - 0.07, 38, 18, 0.1, 0.55)
    b.gates.append((blow - 0.07, MK("MID") - 0.35, 0.03))
    b.cue(x9, "'Somewhere in the chaos': the groove thins to a suspense build (thavil ta-ka, a D/Eb string tremolo, timpani roll)...")
    b.cue(blow - 0.07, "...and the music STOPS DEAD before 'blow': the tumbril blasts (SFX) play in the clear")

    # ============ SURRENDER (A): the British fife theme deflated (G minor, limp); stop for 'Wait, what?'
    b.group = "A"
    wt = MK("WAIT")
    lead(b, "fife", clip(seq(gsu, -0.25, "_ S:0.6 S:0.6 g:0.62 P:0.62 S':0.65 - P:0.58 m:0.55 g:0.55 ~R:0.55 -", 0.5, vel=0.6, sa=GF), wt - 0.08),
         0.1, 0.8, vib_depth=14.0, scoop=-55.0, drift=12.0)
    for bb in np.arange(0, 3.5, 1.0):
        t = gsu.t(bb)
        if t < wt - 0.1:
            fdrum(b, t, "tap", 0.32)
            bdrum(b, t, 0.3)
    b.add("mute", I.brass(F(43), 0.5, 0.5, _r(), "tuba", scoop=-25, fall=-2.0), MK("WAVING") + 0.02, -0.1)
    b.gates.append((wt - 0.06, MK("WHAT_E") + 0.01, 0.04))
    b.cue(gsu.t(0), "'By mid-morning... waving his handkerchief': the camp's fife tune DEFLATED (G minor, drooping pitch, limp drum, a sinking tuba)")
    b.cue(wt, "STOP: silence under 'Wait, what?'")

    # ============ CHART / KITCHEN / IRON (B): the explainer, then the motif returns
    b.group = "B"
    we = MK("WHAT_E")
    pz(b, we + 0.02, 43, 0.65, -0.1, 0.5)
    timp(b, we + 0.02, 43, 0.4)
    pz(b, we + 0.13, 79, 0.6, 0.2, 0.6)
    glk(b, we + 0.13, 91, 0.45, 0.25, 1.0)
    b.cue(we + 0.02, "the double-take STING right after 'what?': 'ba-DING' (pizz + timpani, then pizz + glock), into the cut")
    x12, x13, x14 = X["X12"], X["X13"], X["X14"]
    # chart (G major 123): pizz bass, off-beat double stops, bassoon staccato, glock 'fireworks'
    pf = MK("PFFT")
    for bb in np.arange(0, gch.beat(x12) - 0.2, 1.0):
        t = gch.t(bb)
        if -0.25 < t - pf < 0.45:
            continue
        pz(b, t, (43, 50)[int(bb) % 2], 0.62 if t < pf else 0.5, -0.15, 0.5)
        if t < MK("HOLD") - 0.1 or t > pf + 0.5:
            for m in ((59, 62) if int(bb) % 2 == 0 else (60, 64)):
                pz(b, gch.t(bb + 0.5), m, 0.4 if t < pf else 0.32, 0.2, 0.35)
    lead(b, "bassoon", seq(gch, 0, "S:0.7 _ G:0.65 P:0.7 G:0.62 _ S':0.7 _", 0.5, vel=0.68, sa=GSA - 12), -0.2, 0.8, gate=0.6)
    for k, m in enumerate((86, 91, 95, 98)):
        glk(b, W("fireworks", 2) + 0.05 + k * 0.05, m, 0.35, -0.3 + 0.2 * k, 1.0)
    lead(b, "bassoon", seq(gch, 4.5, "R:0.6 _ G:0.62 _", 0.5, vel=0.6, sa=GSA - 12), -0.2, 0.75, gate=0.6)
    b.cue(MK("YOU"), "the EXPLAINER on 'You see' (G major 123): pizz bass + off-beat plucks, bassoon staccato, a glock sparkle for 'fireworks'")
    hd = MK("HOLD")
    k = 0
    t = hd
    while t < pf - 0.05:
        pz(b, t, 55 + min(k // 2, 6), 0.4 + 0.03 * k, 0.15, 0.25)
        t += max(0.09, 0.2 - 0.012 * k)
        k += 1
    strings(b, hd - 0.05, pf, [43, 50, 55], 0.4, 0.4, 0.03, trem=0.85, swell=np.linspace(0.3, 1.0, ns(pf - hd + 0.1)) ** 1.8)
    lead(b, "bassoon", [(pf + 0.01, 0.45, 55, 0.65, {}), (pf + 0.12, 0.4, 47, 0.5, {"glide": 0.3})], -0.2, 0.8)
    pz(b, pf + 0.03, 43, 0.5, -0.1, 0.5)
    b.cue(hd, "'And paper can only': repeated pizz creeping up and speeding, a string tremolo swell... the 'pfft' on 'only': a bassoon slide down, then the plucks tiptoe on")
    # kitchen (G 126): pizz + mridangam, holes for the whistles, the heavy 'thick metal' chord, the sad 'wah'
    wh = T.EV["cooker_whistle"].times()
    for bb in np.arange(0, gk.beat(MK("PBURST")) - 0.1, 1.0):
        t = gk.t(bb)
        pz(b, t, (43, 50)[int(bb) % 2], 0.55, -0.15, 0.5)
    mri(b, gk, 0, "N.k.d.k.N.kkd.k.", 0.25, 0.42, t_end=MK("METAL") - 0.05, loop=2)
    lead(b, "bassoon", seq(gk, 0, "S:0.62 G:0.6 P:0.64 ~S':0.66 -", 0.5, vel=0.62, sa=GSA - 12), -0.2, 0.75, gate=0.7)
    mt = MK("THICK")
    for m in (31, 43):
        brass(b, mt - 0.03, m, 0.5, 0.85, "tuba")
    timp(b, mt - 0.03, 43, 0.8)
    strings(b, mt - 0.03, mt + 0.45, [31, 43, 50], 0.5, 0.02, 0.3)
    b.cue(mt, "'THICK metal': a heavy tuba + timpani + low strings G chord (sturdy), before the third whistle on 'metal'")
    ps, pbst = MK("PSWELL"), MK("PBURST")
    k, t = 0, ps
    while t < pbst - 0.05:
        pz(b, t, 62 + min(k // 2, 5), 0.38 + 0.03 * k, 0.2, 0.25)
        t += max(0.09, 0.19 - 0.012 * k)
        k += 1
    b.add("mute", I.brass(F(58), 0.25, 0.55, _r(), "mute", scoop=-20), pbst + 0.06, 0.1)
    b.add("mute", I.brass(F(57), 0.6, 0.5, _r(), "mute", scoop=-20, fall=-4.0), pbst + 0.33, 0.1)
    b.cue(pbst, "the paper cooker bursts: a sad muted-brass 'wah-wahhh' (Bb-A, falling)")
    # iron (D 125): the motif PROUD, three steps up, the launch
    ottu(b, x13, x14 + 0.25, (50, 57), 0.9, 0.2, 0.3)
    i0 = MK("IRON0")
    lead(b, "nadas", seq(gi, 0, "S R G - P N^ S'! -", 0.5, vel=0.88), 0.05, 0.9)
    thavil(b, gi, 0, "X.k.t.kkD.k.tktk", 0.25, 0.5, t_end=MK("PRESS") - 0.05, loop=2)
    nag(b, i0, 64, 0.65)
    b.cue(i0, "'Mysore's rockets were IRON': the rocket motif returns PROUD on nadaswaram + thavil (D); the iron 'clong' is SFX")
    for name, semis, v in (("PRESS", 0, 0.7), ("PUSH", 2, 0.8), ("LAUNCH", 4, 0.9)):
        t = MK(name) - 0.04
        m0 = SA + semis
        brass(b, t, m0 - 12, 0.5, 0.75 * v, "horn")
        brass(b, t, m0 - 24, 0.5, 0.75 * v, "tuba")
        b.add("thavil", I.thavil("dhi", 0.8 * v, _r()), t, 0.0)
        nag(b, t, 64 + 2 * semis, 0.6 * v)
        lead(b, "nadas", [(t + 0.01, (0.5 if name != "LAUNCH" else 0.42), m0 + 12, 0.85 * v + 0.1, {"shake": 25})], 0.05, 0.85)
    cym(b, MK("LAUNCH") - 0.04, 0.4, 2.0)
    strings(b, MK("LAUNCH") - 0.04, x14 + 0.2, [50, 54, 57, 62], 0.45, 0.05, 0.3, trem=0.6)
    b.cue(MK("PRESS"), "'more pressure, more push, more distance': the ladder's three steps again (Sa, Ri, Ga), the launch whistle (SFX) keeps climbing")

    # ============ SERINGAPATAM (A): harp time-gliss, the motif slow and dignified, a sober British drum on 'take'
    b.group = "A"
    cut3 = X["CUT3"]
    gliss(b, x14 - 0.25, "S'' N' P' G' R' S' N P G R S", 0.04, 0.4, up=True, spread=0.7)
    strings(b, x14, cut3 + 0.02, [50, 57, 62, 66], 0.38, 0.6, 0.05)
    drone(b, x14, cut3 + 0.05, 0.6, 0.3, 0.03, jaw=0.7)
    lead(b, "nadas", seq(gse, 0, "S' - - N^ - P G^ - - R - S", 1 / 3, vel=0.75), 0.05, 0.85, vib_depth=12.0)
    b.cue(x14, "SERINGAPATAM 1799: a harp gliss (nineteen years pass), golden strings, the motif slow and dignified on nadaswaram (6/8, 70)")
    tk = MK("TAKE")
    fd_roll(b, tk - 0.45, tk - 0.02, 20, 0.1, 0.4)
    fdrum(b, tk, "accent", 0.5)
    for m in (46, 50, 53):
        brass(b, tk, m, cut3 - tk + 0.02, 0.42, "horn" if m > 47 else "tuba")
    b.cue(tk, "'the British take Mysore's capital': a field-drum roll + a sober Bb horn chord")

    # ============ SEA + WOOLWICH (B): the 6/8 lilt; a proud flourish, then the pompous fanfare
    b.group = "B"
    x15, x16 = X["X15"], X["X16"]
    e8 = gsea.spb / 3
    for bb in np.arange(0, gsea.beat(x15) + 0.01, 1.0):
        t = gsea.t(bb)
        root = (50, 57)[int(bb) % 2]
        pz(b, t, root - 12, 0.6, -0.1, 0.5)
        conc(b, t + e8, t + e8 * 1.8, [66, 69, 74] if root == 50 else [64, 67, 73], 0.45, 0.1)
        conc(b, t + 2 * e8, t + e8 * 2.8, [66, 69, 74] if root == 50 else [64, 67, 73], 0.38, 0.1)
    lead(b, "whistle", seq(gsea, 0, "P' - S'' D' - P' | G' - R' S' - _".replace("|", ""), 1 / 3, vel=0.75, sa=SA), 0.15, 0.85)
    b.cue(cut3, "HARD CUT 3 -> the SEA LILT (D major 6/8, 91): concertina oom-pa-pa, pizz bass, penny whistle tune")
    nm, hm = MK("NAMES"), MK("HIMSELF")
    for bb in np.arange(np.ceil(gsea.beat(x15)), gsea.beat(nm) - 0.1, 1.0):
        t = gsea.t(bb)
        root = (50, 57)[int(bb) % 2]
        pz(b, t, root - 12, 0.6, -0.1, 0.5)
        pz(b, t + e8, root + 4 if root == 50 else root + 3, 0.4, 0.2, 0.3)
        pz(b, t + 2 * e8, root + 7, 0.4, 0.2, 0.3)
    lead(b, "bassoon", seq(gsea, np.ceil(gsea.beat(x15)), "S - G P - G S - _ R - _", 1 / 3, vel=0.62, sa=SA - 12), -0.2, 0.75, gate=0.75)
    cg = MK("CONGREVE")
    for k, m in enumerate((62, 66, 69, 74)):
        cornet(b, [(cg + 0.03 + 0.09 * k, 0.12 if k < 3 else 0.35, m, 0.6 + 0.05 * k, {})], 0.1, 0.8)
    glk(b, cg + 0.35, 98, 0.35, 0.3, 1.2)
    b.cue(x15, "WOOLWICH: the lilt as a workshop (pizz, bassoon); a proud cornet arpeggio + glock sparkle on 'Congreve'")
    fan = [(nm - 0.03, 0.13, 69, 0.75, {}), (nm + 0.12, 0.13, 69, 0.75, {}), (nm + 0.27, 0.13, 69, 0.78, {}),
           (W("after", 1), 0.16, 71, 0.8, {}), (hm - 0.03, x16 - hm + 0.45, 74, 0.9, {})]
    cornet(b, fan, 0.0, 1.0)
    cornet(b, [(t, d, hm_, v * 0.85, o) for (t, d, m, v, o), hm_ in zip(fan, (66, 66, 66, 67, 69))], -0.25, 0.75)
    for m in (38, 50):
        brass(b, hm - 0.03, m, x16 - hm + 0.4, 0.8, "tuba" if m < 45 else "horn")
    timp_roll(b, nm, hm - 0.05, 45, 16, 0.15, 0.5)
    timp(b, hm - 0.03, 38, 0.85)
    cym(b, hm - 0.03, 0.5, 2.4)
    fd_roll(b, nm + 0.05, hm - 0.04, 22, 0.15, 0.5)
    b.cue(nm, "'and names them after HIMSELF': a POMPOUS fanfare (cornets ta-ta-ta-TAAA, tuba, timpani roll + crash), ringing into the storm")

    # ============ McHENRY (A): dark rain-and-drums
    b.group = "A"
    x17 = X["X17"]
    strings(b, x16 - 0.05, x17 + 0.1, [38, 45, 50], 0.45, 0.6, 0.4, trem=0.8)
    brass(b, x16, 38, gm.t(4) - x16, 0.55, "tuba", p=-0.1)
    for bb in np.arange(0, gm.beat(MK("LAWYER")), 1.0):
        t = gm.t(bb)
        bdrum(b, t, 0.55 if bb % 2 == 0 else 0.35)
        if bb % 2 == 0:
            fd_roll(b, t, t + gm.spb * 0.72, 24, 0.2, 0.42, 1.0)
            fdrum(b, t + gm.spb * 0.75, "accent", 0.45)
        else:
            fdrum(b, t, "tap", 0.4)
            fdrum(b, t + gm.spb * 0.5, "tap", 0.3)
    fr = MK("FIRES")
    bdrum(b, fr - 0.03, 0.85)
    cym(b, fr - 0.03, 0.4, 2.0)
    for m in (50, 53, 57):
        brass(b, fr - 0.03, m, 0.45, 0.75, "horn")
    for k, m in enumerate((50, 48, 46, 45)):
        brass(b, gm.t(2.5 + 0.5 * k), m - 12, gm.spb * 0.48, 0.6, "tuba", p=-0.1)
    b.cue(x16, "FORT McHENRY (D minor 113): string tremolo, a tuba pedal, military snare rolls + bass drum; a brass stab + crash on 'fires'; a tuba walk down D-C-Bb-A")
    lw = MK("LAWYER")
    fd_roll(b, lw, x17 - 0.2, 20, 0.25, 0.1, 1.0)
    strings(b, lw - 0.05, x17 + 0.3, [53, 57, 62], 0.4, 0.6, 0.4)
    for k, m in enumerate((50, 53, 57, 62)):
        strings(b, lw + 0.45 * k, lw + 0.45 * k + 0.6, [m + 12], 0.25, 0.15, 0.4)
    b.cue(lw, "'a lawyer watching from a ship writes a poem': the drums thin away, F major strings rise gently (D-F-A-D)")

    # ============ DAWN FLAG + STADIUM (B): a dawn chord; hush; the anthem quote; the morph into the motif
    b.group = "B"
    x17b, cut4 = X["X17B"], X["CUT4"]
    strings(b, x17 - 0.1, MK("Q_GLARE") + 0.6, [50, 57, 62, 66], 0.4, 0.8, 0.6)
    choir(b, x17, x17b + 0.6, [62, 66, 69], 0.35, "a", 0.6, 0.6)
    cornet(b, [(MK("SO") + 0.05, x17b - MK("SO") + 0.3, 69, 0.45, {"scoop": -12})], 0.15, 0.6)
    b.cue(x17, "DAWN: the storm clears into a soft D-major chord (strings, choir 'aah', a distant cornet A)")
    q = [(MK("Q_THE") - 0.17, 0.15, 66, 0.62, {}), (MK("Q_THE"), 0.3, 66, 0.66, {}),
         (MK("Q_ROCK"), MK("Q_ETS") - MK("Q_ROCK") - 0.02, 66, 0.7, {}), (MK("Q_ETS"), MK("Q_RED") - MK("Q_ETS") - 0.02, 67, 0.72, {}),
         (MK("Q_RED"), MK("Q_GLARE") - MK("Q_RED") - 0.01, 69, 0.76, {}),
         (MK("Q_GLARE"), MK("MORPH") - MK("Q_GLARE") + 0.15, 69, 0.8, {"rel": 0.25})]
    cornet(b, q, 0.05, 1.0)
    b.cue(MK("Q_THE") - 0.17, "THE ANTHEM QUOTE (2 bars, solo cornet, D major: F# F# | F# G A | A) sung WITH the narrator's 'the rockets' red glare'; its A is held...")
    ottu(b, MK("Q_GLARE") + 0.3, cut4 + 0.02, (50, 57), 0.9, 0.6, 0.03)
    drone(b, MK("Q_GLARE") + 0.4, cut4 + 0.02, 0.6, 0.5, 0.03)
    thavil(b, gg, -3, "k...k...k.k.t.k.", 0.25, 0.3, t_end=MK("MORPH") - 0.03)
    mo, my = MK("MORPH"), MK("MYSORE")
    lead(b, "nadas", [(mo - 0.04, gg.spb * 0.55, S("P"), 0.85, {"gam": (2, 5.5, 0.06)})] +
         seq(gg, 0.5, "N S' N P G R", 0.4167, vel=0.9) + [(my - 0.02, cut4 - my + 0.02, S("S"), 0.95, {"shake": 25})], 0.05, 0.95)
    b.cue(mo, "...and on 'grandchild' (the pyro trail turns into a Mysore rocket) the held A BECOMES the nadaswaram: the motif comes home P N S' N P G R -> S on 'Mysore'")
    thavil(b, gg, 0, "X.k.t.kkD.k.tktkX.k.t.kk", 0.25, 0.55, t_end=my - 0.03)
    nag(b, mo - 0.04, 66, 0.7)
    strings(b, mo - 0.04, cut4 + 0.02, [50, 57, 62, 66], 0.48, 0.15, 0.03)
    for m in (38, 50, 57, 62):
        brass(b, my - 0.04, m, cut4 - my + 0.04, 0.8, "horn" if m > 45 else "tuba")
    nag(b, my - 0.04, 62, 0.9)
    b.add("thavil", I.thavil("dhi", 0.9, _r()), my - 0.04, 0.0)
    cym(b, my - 0.04, 0.45, 1.5)
    jalra(b, my - 0.03, 0.4)
    b.cue(my, "'from MYSORE.': the full band lands on Sa (horns, tuba, nagara, thavil, cymbal), cut by HARD CUT 4")

    # ============ CALLBACK (A): the drone and a sly tag; the bed -12 dB under 'firework.'
    b.group = "A"
    nt, dw, la = MK("NOT"), MK("DIWALI2"), MK("LAST_E")
    drone(b, cut4, T.DUR, 0.55, 0.02, 0.1, jaw=0.6)
    ottu(b, cut4, T.DUR, (50, 57), 0.7, 0.02, 0.1)
    lead(b, "nadas", [(nt + 0.02, 0.26, S("G"), 0.62, {"gam": (1, 6.0, 0.08)}), (nt + 0.3, 0.32, S("R"), 0.58, {"glide": 0.08})], 0.05, 0.75)
    lead(b, "nadas", [(dw - 0.02, la - dw + 0.25, S("S"), 0.6, {"gam": (2, 4.5, 0.12)})], 0.05, 0.7)
    glk(b, dw + 0.03, 98, 0.25, 0.3, 1.0)
    b.add("thavil", I.thavil("ta", 0.4, _r()), la + 0.04, 0.05)
    jalra(b, la + 0.045, 0.25)
    b.cue(nt, "CALLBACK (HARD CUT 4): the drone and a sly nadaswaram G-R wink under 'Not bad', a soft Sa with a gamaka on 'Diwali' (-12 dB under 'firework.'), a tiny thavil + jalra button")
    return b


BUS = {"hall": (1.6, 7, 1.5), "room": (0.6, 8, 1.8)}
SCENE_PRE = 0.8       # s: a bus is open again this long before its next section starts (pickups, reverse cymbals)


def scene_windows(scenes):
    """per bus group: 1 while one of its sections plays (+ tail), a cosine fade-out over its `fade` after, 0 until
    SCENE_PRE before its next section (a hard cut gets tail 0 and a 30 ms fade: the music cuts with the picture)"""
    t = np.arange(N) / SR
    win = {}
    for grp in ("A", "B"):
        own = sorted((a, z, tl, fd) for g_, a, z, tl, fd in scenes if g_ == grp)
        w = np.zeros(N)
        for k, (a, z, tl, fd) in enumerate(own):
            lo = max(0.0, a - SCENE_PRE)
            off = z + tl
            w = np.maximum(w, ((t >= lo) & (t < off)).astype(float))
            if fd > 0:
                u = np.clip((t - off) / fd, 0, 1)
                w = np.maximum(w, np.where((t >= off) & (t < off + fd), 0.5 + 0.5 * np.cos(np.pi * u), 0.0))
        win[grp] = w
    return win


def render(b, ref=-20.0):
    """normalise each instrument (all its section parts together) to its TARGET, route the parts to bus A / B, reverb
    per bus, the section windows on A and B (clean set changes, music cut on the hard cuts), then the stop-time gates"""
    irs = {k: make_ir(rt, sd, pre=0.015, hf=hf) for k, (rt, sd, hf) in BUS.items()}
    buses = {g_: np.zeros((2, N), np.float32) for g_ in ("A", "B")}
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
        send, bus = TRACKS[base]
        for k in parts:
            x = b.tr[k]
            grp = "B" if k.endswith("~B") else "A"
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
    gain = np.ones(N)
    for t0, t1, fd in b.gates:
        a, z = ns(t0), ns(t1)
        f = ns(fd)
        gain[a:a + f] = np.minimum(gain[a:a + f], np.linspace(1, 0, len(gain[a:a + f])))
        gain[a + f:z] = 0
        zz = gain[z:z + ns(0.02)]
        gain[z:z + ns(0.02)] = np.minimum(zz, np.linspace(0, 1, len(zz)))
    out *= gain[None, :].astype(np.float32)
    buses.clear()
    out = hp(out, 32, 2).astype(np.float32)
    out = shelf(out, 9000, -2.0, "high").astype(np.float32)
    return out, levels
