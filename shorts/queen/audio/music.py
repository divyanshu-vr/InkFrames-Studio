# Original score for "The Queen Had a Moustache" (Bombay 1912), composed here and synthesized with instruments.py (no
# samples, no borrowed melodies). A bouncy, warm, witty "bioscope" two-step at 110 bpm in 2/4, G major with a bluesy Bb,
# on HARMONIUM, CLARINET (a reed), plucked BASS, TABLA, WOOD BLOCK and MANJIRA; a SARANGI lick for the dancers.
#
#   THE CASTING MOTIF (16 eighths = 4 bars of 2/4, chords G C D G):
#       G4 B4 D5 - | E5 D5 B4 - | A4 Bb4 B4 D5 | D5 B4 G4 -     (harmonium plays bars 1-2, clarinet bars 3-4)
#   It plays on the hook, on "Found my queen", pizzicato on the film strip, on a cheap school keyboard, and in full on
#   the last line "next heroine" (a button on the last word; the film loops into the hook).
#
# Every hit is a word or a picture event from timeline.py (a re-sync re-times the music with no edits). The stops
# (the dancers' door, "Over my dead body", the cough) are gates on the whole music bus.
import os
import zlib
import numpy as np
from dsp import (SR, ns, rng, pan, place, fades, dbg, make_ir, convolve_st, integrated, lp, hp, shelf, env_ar)
import instruments as I
import timeline as T

N = T.N
G = T.grids()
F = I.m2f
MK = T.mark
EVT = lambda k: T.EV[k].t
EVH = lambda k: T.EV[k].times()
W = lambda w, k=1, o=0.0, e="s": T.A(w, k, o, e).t

R = rng(20261123)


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
    "harm": (0.12, "room"), "clar": (0.16, "hall"), "bass": (0.03, "room"), "tabla": (0.08, "room"),
    "block": (0.05, "room"), "manjira": (0.15, "room"), "pizz": (0.1, "room"), "sarangi": (0.2, "hall"),
    "keys": (0.08, "room"), "clap": (0.1, "room"),
}
TARGET = {  # balance inside the band (LU, integrated over each track's whole part)
    "harm": -5.0, "clar": -4.5, "bass": -8.0, "tabla": -6.5, "block": -12.0, "manjira": -15.0, "pizz": -5.5,
    "sarangi": -6.0, "keys": -6.0, "clap": -14.0,
}
TRK_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "_cache", "tracks")


class Band:
    def __init__(self):
        os.makedirs(TRK_DIR, exist_ok=True)
        self.tr = {}
        self.cues = []
        self.gates = []        # (t_stop, t_resume, fade_s): dead stops on the whole music bus
        self.group = "A"
        self.scenes = []       # unused here: one bus

    def add(self, name, x, t, p=0.0, g=1.0):
        x = np.asarray(x, float)
        key = name + ("~B" if self.group == "B" else "")
        if key not in self.tr:
            self.tr[key] = np.lib.format.open_memmap(os.path.join(TRK_DIR, f"{key.replace('~', '_')}.npy"), mode="w+",
                                                     dtype=np.float32, shape=(2, N))
        place(self.tr[key], pan(x, p) if x.ndim == 1 else x, t, g)

    def cue(self, t, text):
        self.cues.append((float(t), text))


# ---------------------------------------------------------------- the material
G4, B4, D5, E5, A4, BB4 = 67, 71, 74, 76, 69, 70
MOTIF = [(0, 1, G4), (1, 1, B4), (2, 2, D5), (4, 1, E5), (5, 1, D5), (6, 2, B4),
         (8, 1, A4), (9, 1, BB4), (10, 1, B4), (11, 1, D5), (12, 1, D5), (13, 1, B4), (14, 2, G4)]
WALKTUNE = [(0, 1, 74), (1, 1, 71), (2, 1, 69), (3, 1, 71), (4, 2, 74), (6, 1, 76), (7, 1, 74), (8, 1, 71),
            (9, 1, 69), (10, 1, 67), (11, 1, 69), (12, 2, 71), (14, 2, 67)]
CH = {"G": [55, 59, 62], "C": [55, 60, 64], "D": [57, 62, 66], "Gm": [55, 58, 62], "Em": [52, 55, 59], "Am": [57, 60, 64]}
BR = {"G": (43, 50), "C": (48, 55), "D": (50, 57), "Gm": (43, 50), "Em": (40, 47), "Am": (45, 52)}
PROG = ["G", "C", "D", "G"]


def tune(g, b0, spec, lo=0, hi=16, transpose=0, vel=0.8, stac=1.0, t_end=None):
    """spec = [(eighth, dur_eighths, midi)] on grid g from beat b0 -> notes (t, d, m, v, {})"""
    out = []
    for e, d, m in spec:
        if not (lo <= e < hi):
            continue
        t = g.t(b0 + e / 2.0)
        if t_end is not None and t >= t_end - 0.06:
            continue
        dd = d / 2.0 * g.spb * stac
        if t_end is not None:
            dd = min(dd, t_end - t)
        out.append((t, dd, m + transpose, vel, {}))
    return out


def chord(b, t, name, dur=0.2, vel=0.5, att=0.012, rel=0.07, p=0.0, g=1.0, low=0.0, swell=None):
    ms = CH[name] if isinstance(name, str) else name
    if swell is None:
        x = mem(I.harmonium, tuple(ms), round(dur, 2), round(vel, 2), att=att, rel=rel, low=low, var=2)
    else:
        x = I.harmonium(list(ms), dur, vel, _r(), att=att, rel=rel, low=low, swell=swell)
    b.add("harm", x, t, p, g)


def swell_curve(dur, rel, lo=0.25, hi=1.0, peak=0.5):
    n = ns(dur + rel)
    u = np.linspace(0, 1, n)
    c = np.where(u < peak, lo + (hi - lo) * (u / peak), hi - (hi - lo) * 0.4 * ((u - peak) / (1 - peak)))
    return c


def harm_notes(b, notes, p=0.0, g=1.0, att=0.03, rel=0.12, low=0.25):
    for (t, d, m, v, o) in notes:
        x = mem(I.harmonium, (m,), round(max(d, 0.08), 2), round(v, 2), att=att, rel=rel, low=low, var=2)
        b.add("harm", x, t, p, g)


def _clar(notes, r, **kw):
    kw.setdefault("vib_rate", 4.8)
    kw.setdefault("vib_depth", 6.0)
    kw.setdefault("vib_delay", 0.3)
    kw.setdefault("port", 0.02)
    kw.setdefault("scoop", -14.0)
    kw.setdefault("a_att", 0.02)
    kw.setdefault("a_rel", 0.05)
    kw.setdefault("drift", 2.0)
    return I.reed_voice(notes, r, [(500, 0.5, 1.5), (1500, 0.45, 0.8), (3000, 0.4, 0.2)], slope=0.9, top=4200.0,
                        bright=0.6, buzz=0.01, lpf=5500.0, scale=2.4, **kw)


LEADS = {"clar": _clar, "sarangi": I.sarangi}


def lead(b, name, notes, p=0.0, gain=1.0, **kw):
    if not notes:
        return
    ph = [(t, d, m, v, o) if o else (t, d, m, v) for (t, d, m, v, o) in notes]
    t0, y = LEADS[name](ph, _r(), **kw)
    b.add(name, y, t0, p, gain)


def tabla(b, t, bol, vel=0.5, p=0.12):
    b.add("tabla", mem(I.tabla, bol, 0.7, sa=55) * vel / 0.7 * R.uniform(0.92, 1.05), t + R.normal(0, 0.003), p)


ACC = {"!": 1.35, ".": 0.55}


def tabla_pat(b, g, b0, pat, step=0.5, vel=0.5, t_end=None, p=0.12):
    for i, tok in enumerate(pat.split()):
        if tok == "-":
            continue
        a = 1.0
        if tok[-1] in ACC:
            a, tok = ACC[tok[-1]], tok[:-1]
        t = g.t(b0 + i * step)
        if t_end is not None and t >= t_end - 0.03:
            return
        tabla(b, t, tok, vel * a, p)


def bass_note(b, t, m, vel=0.6, dur=0.4, p=-0.05):
    b.add("bass", mem(I.bass, F(m), dur, round(vel, 1), var=3), t, p)


def pz(b, t, m, vel=0.6, p=-0.1, dur=0.4):
    b.add("pizz", mem(I.pizz, F(m), round(float(vel), 1), dur=dur, var=3), t + R.normal(0, 0.003), p)


def blk(b, t, vel=0.5, f=1450.0, p=0.2):
    b.add("block", mem(I.block, f, round(vel, 1), var=3), t, p)


def manj(b, t, vel=0.3, open_=False, p=0.25):
    b.add("manjira", mem(I.manjira, 0.5, open_=open_, var=4) * vel / 0.5, t, p)


def clapm(b, t, vel=0.4, p=0.0):
    b.add("clap", mem(I.clap, round(vel, 1), var=4), t, p)


def keyn(f, dur, vel, r):
    """a cheap school keyboard: a thin pulse wave, a short plasticky decay"""
    n = ns(dur + 0.05)
    t = np.arange(n) / SR
    ph = (f * t + r.uniform(0, 1)) % 1.0
    x = np.where(ph < 0.3, 1.0, -1.0) * 0.6 + np.sin(2 * np.pi * 2 * f * t) * 0.15
    e = np.exp(-t / (dur * 0.9 + 0.05)) * np.minimum(1, t / 0.004) * np.minimum(1, (dur + 0.05 - t) / 0.03)
    return lp(x * e * vel, 3200, 2)


def keys_notes(b, notes, p=0.0):
    for (t, d, m, v, o) in notes:
        b.add("keys", mem(keyn, F(m), round(max(d * 0.85, 0.08), 2), round(v, 1), var=2), t, p)


def bar_at(g, t):
    """first even beat of grid g at or after time t (a bar line)"""
    return int(np.ceil(g.beat(t) / 2.0 - 0.15)) * 2


def groove(b, g, b0, t_end, prog=PROG, vel=1.0, bass=2, tab=None, tstep=0.5, blk_=1, ch=1, mj=0, ch_dur=0.17):
    """the two-step, bar by bar: bass oom-pah (bass 1 = root only), chord pahs on the off-beats (ch 1) or one soft sustained
    chord per bar (ch 2), tabla pattern per bar, wood block on the last off-beat, manjira on beat 2"""
    k = 0
    while True:
        bt = b0 + 2 * k
        t = g.t(bt)
        if t >= t_end - 0.06:
            break
        name = prog[k % len(prog)]
        r_, f_ = BR[name]
        sp = g.spb
        if bass:
            bass_note(b, t, r_, 0.62 * vel, 0.42 * sp / 0.545)
            if bass >= 2 and g.t(bt + 1) < t_end - 0.06:
                bass_note(b, g.t(bt + 1), f_, 0.5 * vel, 0.36 * sp / 0.545)
        if ch == 1:
            for o in (0.5, 1.5):
                if g.t(bt + o) < t_end - 0.06:
                    chord(b, g.t(bt + o), name, ch_dur, 0.42 * vel, p=-0.1 if o < 1 else 0.1)
        elif ch == 2:
            dd = min(2 * sp * 0.95, t_end - t - 0.05)
            chord(b, t, name, dd, 0.3 * vel, att=0.1, rel=0.25)
        if tab:
            tabla_pat(b, g, bt, tab, tstep, 0.42 * vel, t_end=t_end)
        if blk_ and g.t(bt + 1.5) < t_end - 0.06:
            blk(b, g.t(bt + 1.5), 0.45 * vel, 1450.0 if k % 2 == 0 else 1250.0)
        if mj and g.t(bt + 1) < t_end - 0.06:
            manj(b, g.t(bt + 1), 0.3 * vel)
        k += 1


# ================================================================ build
def build():
    b = Band()
    S = {k: MK(k) for k in ("S_2", "S_4", "S_5", "MARRIED", "S_7", "FOUND", "S_9", "S_10", "S_11", "OVER", "BODY_E", "S_12",
                            "S_13", "HIT", "S_14", "COUGH0", "COUGH1", "SITA", "S_16", "S_17", "VOICE", "S_18", "S_19",
                            "S_20", "LAST", "LAST_E")}
    END = T.DUR
    gh = G["hook"]

    # ============ HOOK: a stab, then THE MOTIF under the razor
    chord(b, 0.0, [43 + 12, 55, 59, 62, 67], 0.4, 0.9, att=0.01, rel=0.2)
    bass_note(b, 0.0, 43, 0.8, 0.5)
    tabla(b, 0.0, "dha", 0.7)
    harm_notes(b, tune(gh, 0, MOTIF, 0, 8, vel=0.8), 0.0, 1.0)
    lead(b, "clar", tune(gh, 0, MOTIF, 8, 16, vel=0.8), 0.05, 1.0)
    b.cue(0.0, "HOOK (110 bpm, G): a harmonium stab with a tabla dha, then THE CASTING MOTIF: harmonium bars 1-2, clarinet bars 3-4")

    # ============ WALK (shots 2-3): a light walking two-step, the clarinet lilts
    wb = 6
    groove(b, gh, wb, S["S_4"], PROG, 0.75, 2, "na - ti -", 0.5, 1, 1)
    lead(b, "clar", tune(gh, 8, WALKTUNE, 0, 16, vel=0.62, t_end=S["S_4"]) +
         tune(gh, 16, WALKTUNE, 0, 16, vel=0.62, t_end=S["S_4"]), 0.05, 0.9)
    b.cue(gh.t(wb), "BOMBAY (shots 2-3): plucked bass oom-pah, off-beat harmonium, wood block, light tabla; the clarinet's walking tune")

    # ============ CLAPS (shot 4): the shutter claps are the rhythm; the band is a thin pulse
    cb = bar_at(gh, S["S_4"])
    groove(b, gh, cb, S["S_5"], PROG, 0.5, 1, None, 0.5, 0, 2)
    b.cue(S["S_4"], "SHUTTER CLAPS (shot 4): the claps (SFX) are the rhythm; a bass pulse and one soft harmonium chord per bar")

    # ============ DANCERS (shot 5): the orbit swells and settles; a sly sarangi lick; a stop-time sting on married
    gd = G["dancers"]
    mar = S["MARRIED"]
    d_end = mar - 0.02
    groove(b, gd, 0, d_end, ["G", "G", "C", "D"], 0.8, 2, "dha ge na ti na ka dhi na", 0.5, 1, 1)
    dur = d_end - S["S_5"]
    chord(b, S["S_5"], [43, 50, 55, 59, 62], dur, 0.45, att=0.3, rel=0.2, swell=swell_curve(dur, 0.2, 0.2, 1.0, 0.4))
    for bt in (5, 11):
        t = gd.t(bt)
        if t < d_end - 1.2:
            lead(b, "sarangi", [(t, 0.22, 74, 0.7, {}), (t + 0.25, 0.22, 70, 0.7, {"glide": 0.1}),
                                (t + 0.5, 0.25, 71, 0.7, {}), (t + 0.8, 0.7, 74, 0.75, {"glide": 0.08})], 0.15, 0.9)
    chord(b, mar, [55, 58, 62, 67, 70], 0.28, 0.9, att=0.008, rel=0.12)
    tabla(b, mar, "dhin", 0.8)
    bass_note(b, mar, 43, 0.8, 0.3)
    b.gates.append((mar + 0.42, S["S_7"] - 0.05, 0.05))
    b.cue(S["S_5"], "THE ORBIT (shot 5): a swelling harmonium pad, keherwa tabla, two sly sarangi licks; the swell settles")
    b.cue(mar, "ALREADY MARRIED: a stop-time sting (minor chord, tabla dhin), then a full stop until the restaurant")

    # ============ COOK (shots 7-9): soft, warm, steam; the motif returns on Found my queen
    gc = G["cook"]
    fnd = S["FOUND"]
    groove(b, gc, 0, fnd - 0.03, ["G", "Em", "C", "D"], 0.7, 1, "na - - ti.", 0.5, 0, 2)
    gf = G["found"]
    harm_notes(b, tune(gf, 0, MOTIF, 0, 8, vel=0.72), 0.0, 1.0)
    lead(b, "clar", tune(gf, 0, MOTIF, 8, 16, vel=0.72, t_end=S["S_10"] - 0.03), 0.05, 1.0)
    groove(b, gf, 0, S["S_10"] - 0.03, PROG, 0.55, 2, "na - ti -", 0.5, 1, 0)
    b.cue(S["S_7"], "THE KITCHEN (shot 7): soft and warm, one harmonium chord a bar, a ghosted tabla, the kettle (SFX) steams")
    b.cue(fnd, "FOUND MY QUEEN: THE CASTING MOTIF returns (harmonium, then clarinet) over a light two-step")

    # ============ MOUSTACHE (shot 10): pensive
    s10, s11 = S["S_10"], S["S_11"]
    chord(b, s10, "Em", s11 - s10 - 0.1, 0.32, att=0.2, rel=0.3, swell=swell_curve(s11 - s10 - 0.1, 0.3, 0.4, 1.0, 0.3))
    lead(b, "clar", [(s10 + 0.1, 1.4, 71, 0.5, {}), (s10 + 1.6, 1.6, 69, 0.45, {"glide": 0.12}),
                     (s10 + 3.4, 1.8, 67, 0.4, {"glide": 0.15})], 0.0, 0.8)
    bass_note(b, s10 + 0.02, 40, 0.5, 0.8)
    b.cue(s10, "THE MOUSTACHE PROBLEM (shot 10): pensive, an Em pad with a falling clarinet line")

    # ============ FATHER (shot 11): pompous low harmonium bass + tabla dagga; a full STOP on Over my dead body
    gf2 = G["father"]
    over = S["OVER"]
    f_end = over - 0.06
    k = 0
    while gf2.t(k) < f_end - 0.1:
        m = [43, 43, 50, 43][k % 4]
        chord(b, gf2.t(k), [m - 12, m], 0.34, 0.75, att=0.02, rel=0.1, low=0.5)
        tabla(b, gf2.t(k), "ge" if k % 2 == 0 else "dha", 0.55)
        if k % 2 == 1:
            tabla(b, gf2.t(k + 0.5), "ghe", 0.4)
        k += 1
    b.gates.append((over - 0.06, S["S_12"] - 0.05, 0.05))
    b.cue(S["S_11"], "THE FATHER (shot 11): a pompous low harmonium march and tabla dagga")
    b.cue(over, "OVER MY DEAD BODY: a full STOP on the whole bed until the cups")

    # ============ CUPS (shot 12): quicker
    gu = G["cups"]
    groove(b, gu, 0, S["S_13"] - 0.02, PROG, 0.9, 2, "na ti na ti na ti na ti", 0.25, 1, 1)
    b.cue(S["S_12"], "THE CUPS MONTAGE (shot 12): quicker, sixteenth tabla, the bass walks")

    # ============ ROLL (shot 13): a lift on The camera rolls, a run up to the HIT
    gr = G["roll"]
    cam = W("camera", 2)
    hit = S["HIT"]
    groove(b, gr, 0, cam - 0.02, PROG, 0.8, 2, "na - ti -", 0.5, 1, 1)
    sdur = hit - cam
    chord(b, cam, [43, 55, 59, 62, 67], sdur, 0.5, att=0.2, rel=0.2, swell=swell_curve(sdur, 0.2, 0.3, 1.0, 0.95))
    sc = [67, 69, 71, 72, 74, 76, 78, 79]
    t0 = W("rolls") + 0.45
    dt = (hit - 0.12 - t0) / len(sc)
    for i, m in enumerate(sc):
        chord(b, t0 + i * dt, [m], dt * 0.9, 0.5, att=0.01, rel=0.05)
    chord(b, hit, [43, 55, 59, 62, 67, 71], 0.5, 0.9, att=0.008, rel=0.2)
    tabla(b, hit, "dha", 0.8)
    bass_note(b, hit, 43, 0.8, 0.5)
    b.cue(cam, "THE CAMERA ROLLS: a swelling chord and a rising harmonium scale lift to the hit")
    b.cue(hit, "THE HIT: a big G stab with tabla dha")

    # ============ HALL (shots 14-15): the band thins to harmonium and tabla, played live under the screen
    gl = G["hall"]
    c0 = S["COUGH0"]
    groove(b, gl, 0, c0 - 0.03, ["G", "Am", "D", "G"], 0.65, 0, "dha - na ti", 0.5, 0, 1, ch_dur=0.3)
    b.gates.append((c0 - 0.03, S["COUGH1"] + 0.01, 0.03))
    b.cue(S["S_14"], "THE HALL (shots 14-15): harmonium and tabla only, as if played live under the screen")
    b.cue(c0, "THE COUGH: the whole music bus drops out until the cough ends")

    # ============ SITA sting (comic) and the cough's aftermath
    st = S["SITA"]
    lead(b, "clar", [(st, 0.12, 74, 0.6, {}), (st + 0.13, 0.12, 73, 0.6, {"glide": 0.04}), (st + 0.26, 0.12, 72, 0.6, {"glide": 0.04}),
                     (st + 0.39, 0.3, 71, 0.65, {"glide": 0.05, "shake": 40})], 0.0, 0.9)
    pz(b, st, 55, 0.6, -0.1, 0.4)
    tabla(b, st, "dha", 0.55)
    b.cue(st, "SITA: a comic sting (a clarinet slide down, a pizzicato, a tabla dha); only small splutters (SFX) follow")

    # ============ STRIP (shot 16): the motif, pizzicato
    gs = G["strip"]
    for (t, d, m, v, o) in tune(gs, 0, MOTIF, 0, 16, vel=0.72, t_end=S["S_17"] + 0.1):
        pz(b, t, m, v, 0.1, min(0.5, d))
    groove(b, gs, 0, S["S_17"] + 0.05, PROG, 0.5, 1, None, 0.5, 0, 0)
    b.cue(S["S_16"], "THE FILM STRIP (shot 16): the motif, pizzicato, over a soft bass and wood block; the projector ticks (SFX)")

    # ============ SILENT (shot 17): gentle; one big sad chord on voice
    s17, voi, s18 = S["S_17"], S["VOICE"], S["S_18"]
    chord(b, s17 + 0.05, "Em", voi - s17 - 0.15, 0.3, att=0.2, rel=0.25)
    sdur = s18 - voi - 0.02
    chord(b, voi + 0.02, [43, 50, 55, 58, 62, 67], sdur, 0.75, att=0.1, rel=0.4, low=0.5,
          swell=swell_curve(sdur, 0.4, 0.5, 1.0, 0.25))
    lead(b, "clar", [(voi + 0.1, sdur - 0.1, 70, 0.5, {"glide": 0.1})], 0.0, 0.7)
    b.cue(s17, "SILENT FILMS (shot 17): gentle, an Em pad")
    b.cue(voi, "VOICE: one big sad harmonium chord (G minor, low reed) with a held clarinet Bb")

    # ============ STAGE (shot 18): a stage tune
    gg = G["stage"]
    harm_notes(b, tune(gg, 0, MOTIF, 0, 8, vel=0.66, stac=0.7, t_end=S["S_19"] - 0.02), 0.0, 1.0, att=0.015, rel=0.06)
    groove(b, gg, 0, S["S_19"] - 0.02, ["G", "C"], 0.6, 2, None, 0.5, 1, 0)
    b.cue(S["S_18"], "THE STAGE (shot 18): a perky stage tune on the motif's first half; the footlights fizz (SFX)")

    # ============ SCHOOL (shot 19): the motif on a cheap keyboard, with claps
    gsc = G["school"]
    s19, s20 = S["S_19"], S["S_20"]
    keys_notes(b, tune(gsc, 0, MOTIF, 0, 16, vel=0.8, stac=0.8, t_end=s20 - 0.05), 0.0)
    keys_notes(b, [(gsc.t(8 + k), 0.4, 55 + 12, 0.5, {}) for k in range(0, 3, 2) if gsc.t(8 + k) < s20 - 0.1], 0.0)
    kk = 1
    while gsc.t(kk) < s20 - 0.1:
        clapm(b, gsc.t(kk), 0.4, 0.1)
        kk += 2
    b.cue(s19, "THE BOYS' SCHOOL (shot 19): the motif on a thin school keyboard, backbeat claps; the parents clap (SFX)")

    # ============ FINALE (shot 20): the motif in full, a button on heroine; it loops into the hook
    gn = G["finale"]
    last, last_e = S["LAST"], S["LAST_E"]
    harm_notes(b, tune(gn, 0, MOTIF, 0, 16, vel=0.85, t_end=last_e), 0.0, 1.0)
    lead(b, "clar", tune(gn, 0, MOTIF, 0, 16, vel=0.8, t_end=last_e), 0.05, 1.0)
    groove(b, gn, 0, last_e, PROG, 1.0, 2, "dha - na ti", 0.5, 1, 1)
    chord(b, last_e + 0.01, [43, 55, 59, 62, 67], 0.16, 0.9, att=0.006, rel=0.15)
    tabla(b, last_e + 0.01, "dha", 0.85)
    bass_note(b, last_e + 0.01, 43, 0.8, 0.2)
    manj(b, last_e + 0.01, 0.4, True)
    b.cue(s20, "THE FINALE (shot 20): THE MOTIF IN FULL (harmonium and clarinet) over the full band")
    b.cue(last, "'heroine.': the bed dips 12 dB under the last word (mix.py DIPS)")
    b.cue(last_e, "THE BUTTON on the last chord (harmonium G, tabla dha, bass, manjira); the film loops into the hook stab")
    return b


BUS = {"hall": (1.6, 7, 1.5), "room": (0.6, 8, 1.8)}
SCENE_PRE = 0.8       # s: a bus is open again this long before its next section starts (pickups, glides)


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
