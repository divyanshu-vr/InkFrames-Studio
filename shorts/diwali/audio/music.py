# Original festive score for "Why Do We Really Celebrate Diwali?", composed and synthesized here (instruments.py).
# Key D (Sa = D): Khamaj / Bilawal colours, Bhairavi colour for Kali. Every section sits on a tempo grid built from
# two word anchors in timeline.py (so a new voice take re-times the music, no edits):
#   hook 112 bpm groove that rests for the five plinks | Ayodhya 99 bpm shehnai rising theme -> hit on "world" |
#   Goa 104 bpm playful (Krishna bansuri flourish, stop for the demon impact, fire lift on "burn") | Gujarat garba
#   12/8 (dandiya, manjira, ghungroo) | cosmic ocean (choir pad, harmonium, swarmandal glisses) | books garba button |
#   dhol-tasha build -> royal baraat band, karnal fanfare on "King", stop-time on "Unluckily" | magical rise -> giant
#   boom hits on "Two" / "sky", gentle, descending under the slide whistle | warm doorway | Bengal dhak + kashi,
#   accent on "to Kali" | tape-stop with the record scratch | Jain: tanpura + temple bells only, 18 ascending bell
#   plucks on the lamps | Sikh kirtan: harmonium + soft tabla, solemn at the fort, hopeful, tihai into the callback |
#   callback full band, comic fill on "seven", final hit after the question.
import os
import zlib
import numpy as np
from dsp import (SR, ns, rng, pan, place, fades, dbg, make_ir, convolve_st, integrated, lp, hp, bp, peq, shelf, st,
                 varispeed, env_ar, widen)
import instruments as I
import timeline as T

N = T.TOTAL * T.SPF
G = T.grids()
F = I.m2f
S = I.sw
fr = T.fr

R = rng(20261108)


def _r():
    return rng(int(R.integers(1 << 30)))


_MEMO = {}


def mem(fn, *args, var=5, **kw):
    """memoised instrument render (strokes / plucks repeat): `var` deterministic variants per argument set"""
    v = int(R.integers(var))
    key = (fn.__name__, args, tuple(sorted(kw.items())), v)
    if key not in _MEMO:
        _MEMO[key] = fn(*args, r=rng(zlib.crc32(repr(key).encode())), **kw)
    return _MEMO[key]


# ---------------------------------------------------------------- band
TRACKS = {  # name: (reverb send, bus)
    "tanpura": (0.20, "temple"), "tabla": (0.10, "room"), "dhol": (0.07, "room"), "dhak": (0.12, "room"),
    "kashi": (0.15, "room"), "nagara": (0.20, "hall"), "tasha": (0.08, "room"), "bansuri": (0.22, "hall"),
    "shehnai": (0.18, "hall"), "harmonium": (0.15, "hall"), "sitar": (0.16, "hall"), "swar": (0.30, "hall"),
    "bells": (0.35, "temple"), "manjira": (0.16, "room"), "ghungroo": (0.12, "room"), "dandiya": (0.10, "room"),
    "choir": (0.45, "temple"), "bass": (0.03, "room"), "brass": (0.14, "hall"), "cymbal": (0.15, "hall"),
}
TARGET = {  # balance inside the band (LU, integrated on each track's active span)
    "tanpura": -7.0, "tabla": -3.5, "dhol": -4.5, "dhak": -2.5, "kashi": -10.0, "nagara": -5.0, "tasha": -10.0,
    "bansuri": -3.0, "shehnai": -3.5, "harmonium": -5.0, "sitar": -4.5, "swar": -7.5, "bells": -6.0, "manjira": -13.0,
    "ghungroo": -15.0, "dandiya": -9.0, "choir": -5.0, "bass": -5.5, "brass": -4.0, "cymbal": -12.0,
}


TRK_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "_cache", "tracks")


class Band:
    def __init__(self):
        os.makedirs(TRK_DIR, exist_ok=True)      # disk-backed track buffers (no commit charge on a busy machine)
        self.tr = {k: np.lib.format.open_memmap(os.path.join(TRK_DIR, f"{k}.npy"), mode="w+", dtype=np.float32, shape=(2, N))
                   for k in TRACKS}
        self.cues = []
        self.gates = []        # (t_stop, t_resume, fade_s): dead stops on the whole music bus

    def add(self, name, x, t, p=0.0, g=1.0):
        x = np.asarray(x, float)
        place(self.tr[name], pan(x, p) if x.ndim == 1 else x, t, g)

    def cue(self, t, text):
        self.cues.append((t, text))


# ---------------------------------------------------------------- helpers
CH = {"D": [50, 57, 62, 66], "G": [55, 59, 62, 67], "A": [52, 57, 61, 64], "C": [52, 55, 60, 64], "Bm": [54, 59, 62, 66],
      "Em": [52, 55, 59, 64], "A7": [55, 57, 61, 64], "Dsus": [50, 57, 62, 64], "D5": [50, 57, 62], "Gm": [55, 58, 62],
      "Eb": [51, 55, 58, 63], "F#m": [54, 57, 61, 66], "Dhi": [62, 66, 69, 74]}
BASS = {"D": 38, "G": 43, "A": 45, "C": 36, "Bm": 47, "Em": 40, "A7": 45, "Dsus": 38, "D5": 38, "Gm": 43, "Eb": 39, "F#m": 42,
        "Dhi": 38}


def seq(g, b0, pat, step=0.5, transpose=0, vel=0.9):
    """sargam string -> [(t, dur, midi, vel)] on grid g from beat b0; each token = `step` beats; '-' holds, '_' rests;
    a token may carry ':v' (velocity 0-1) or '~' prefix (meend glide into it)"""
    out = []
    b = b0
    for tok in pat.split():
        if tok == "-":
            if out:
                t, d, m, v, o = out[-1]
                out[-1] = (t, d + step * g.beat_s, m, v, o)
        elif tok != "_":
            o = {}
            if tok.startswith("~"):
                o["glide"] = 0.12
                tok = tok[1:]
            v = vel
            if ":" in tok:
                tok, vv = tok.split(":")
                v = float(vv)
            out.append((g.t(b), step * g.beat_s, S(tok) + transpose, v, o))
        b += step
    return out


def clip(notes, t_end, min_d=0.08):
    """drop / shorten notes so a phrase never runs past t_end (new voice takes can shorten a section)"""
    out = []
    for (t, d, m, v, o) in notes:
        if t >= t_end - min_d:
            continue
        out.append((t, min(d, t_end - t), m, v, o))
    return out


def lead(b, name, notes, p=0.0, gain=1.0, **kw):
    if not notes:
        return
    fn = I.shehnai if name == "shehnai" else I.bansuri
    t0, y = fn([(t, d, m, v, o) if o else (t, d, m, v) for (t, d, m, v, o) in notes], _r(), **kw)
    b.add(name, y, t0, p, gain)


def tabla_pat(b, g, b0, bols, step=0.5, vel=0.7, acc=None, p=0.05, hum=0.004, fb=96.0):
    """space-separated bols (one per `step` beats), '-' = rest; acc = velocity multipliers cycled per step"""
    for i, bol in enumerate(bols.split()):
        if bol in ("-", "_"):
            continue
        v = vel * (acc[i % len(acc)] if acc else 1.0) * R.uniform(0.9, 1.06)
        x = mem(I.tabla, bol, 0.8, fb=fb) if bol not in ("ghe",) else I.tabla("ghe", 0.8, _r(), fb=fb, ghe=0.45)
        b.add("tabla", x * v / 0.8, g.t(b0 + i * step) + R.normal(0, hum), p)


def dhol_pat(b, g, b0, pat, step=0.25, vel=0.7, p=-0.05, hum=0.003):
    """D = dagga (bass), t = tilli, B = both, r = rim, '.' = rest; lowercase-ish velocity via accents in pattern"""
    kinds = {"D": "dagga", "t": "tilli", "B": "both", "r": "rim", "T": "tilli"}
    for i, c in enumerate(pat.replace(" ", "")):
        if c not in kinds:
            continue
        v = vel * (1.25 if c in "BT" else 1.0) * R.uniform(0.88, 1.05)
        b.add("dhol", mem(I.dhol, kinds[c], 0.8) * v / 0.8, g.t(b0 + i * step) + R.normal(0, hum), p)


def dhak_pat(b, g, b0, pat, kpat=None, step=0.25, vel=0.75, hum=0.003):
    """O = dhaa (thick stick), k = tak (thin stick), '.' rest; kpat: x = kashi strike"""
    for i, c in enumerate(pat.replace(" ", "")):
        if c in "Ok":
            v = vel * (1.0 if c == "O" else 0.62) * R.uniform(0.85, 1.06)
            b.add("dhak", mem(I.dhak, "dhaa" if c == "O" else "tak", 0.8) * v / 0.8, g.t(b0 + i * step) + R.normal(0, hum), -0.1)
    if kpat:
        for i, c in enumerate(kpat.replace(" ", "")):
            if c == "x":
                b.add("kashi", mem(I.kashi, 0.5) * vel * R.uniform(0.8, 1.0), g.t(b0 + i * step) + R.normal(0, hum), 0.35)


def harm(b, g, b0, b1, name, vel=0.5, low=0.3, p=0.0, att=0.06, rel=0.25, **kw):
    t0, t1 = g.t(b0), g.t(b1)
    b.add("harmonium", I.harmonium(CH[name], t1 - t0, vel, _r(), att=att, rel=rel, low=low, **kw), t0, p)


def bassn(b, g, beat, m, dur_beats=0.9, vel=0.7):
    b.add("bass", mem(I.bass, F(m), dur_beats * g.beat_s, 0.7) * vel / 0.7, g.t(beat), -0.02)


def gliss(b, t0, notes, dt=0.035, vel=0.45, up=True, spread=0.8):
    ms = [S(x) for x in notes.split()]
    if not up:
        ms = ms[::-1]
    for i, m in enumerate(ms):
        p = spread * ((i / max(len(ms) - 1, 1)) * 2 - 1) * (1 if up else -1)
        b.add("swar", mem(I.swar, F(m), 0.6, var=3) * vel / 0.6 * (0.8 + 0.2 * i / len(ms)), t0 + i * dt, p)


def cym(b, t, vel=0.4, dur=2.0, p=0.0):
    b.add("cymbal", I.cymbal(vel, _r(), dur=dur), t, p)


def manj(b, t, vel=0.4, open_=True):
    b.add("manjira", mem(I.manjira, 0.5, open_=open_) * vel / 0.5, t, 0.3)


def tanpura_bed(b, t0, t1, gain=1.0, fin=0.8, fout=1.0, jaw=1.0):
    x, s = I.tanpura(t0, t1, _r(), jaw=jaw)
    n = ns(t1 - t0 + fout)
    x = x[:, :n]
    e = env_ar(x.shape[1], fin, ns(t1 - t0), fout)
    b.add("tanpura", x * e[None, :], t0, 0.0, gain)


HOOK_MOTIF = "S' - n D P - m G R G m P G - - -"          # festive Khamaj line (sitar / shehnai / bansuri)
AYO_1, AYO_2, AYO_3 = "_ S R G m - - -", "_ G m P D - - -", "P D N S' R' S' N S'"
BARAAT = "P P D P m G R G m - m P m G R -"


# ================================================================ build
def build():
    b = Band()
    gh, ga, gg, gj, gb, gbi = G["hook"], G["ayodhya"], G["goa"], G["gujarat"], G["books"], G["bali"]
    gt, gk, gs, gc = G["trivikrama"], G["bengal"], G["sikh"], G["callback"]
    FL = T.FLASH.t

    # ============ HOOK (0 -> flash): bell (SFX) + tanpura + bright swarmandal, sitar call, tabla pickup, groove,
    # rest for the five plinks, fill into the flash
    tanpura_bed(b, 0.0, T.SEC["ayodhya"][2].t + 0.4, gain=1.0, fin=1.2, fout=1.2)
    gliss(b, fr(3), "S R G m P D n S' R' G' m' P' D' S''", 0.032, 0.42)
    b.cue(0.0, "hook: tanpura (Sa-Pa) fades in under the Sa bell; bright swarmandal gliss up")
    for bb, tok in [(-6.0, "S'"), (-5.5, "P"), (-5.0, "m")]:
        b.add("sitar", mem(I.sitar, F(S(tok)), 1.4, 0.6, var=3), gh.t(bb), 0.15, 0.85)
    tabla_pat(b, gh, -5.0, "ti re ki ta ti re ki ta", 0.125, 0.45, acc=[1, .7, .8, .7])
    b.cue(gh.t(-6), "sitar call S'-P-m, tabla 'tirakita' pickup")
    gb0 = -4.0
    tabla_pat(b, gh, gb0, "dha ge na ti na ke dhi na", 0.25, 0.7, acc=[1.15, .7, .9, .7, .9, .7, 1.0, .75])
    dhol_pat(b, gh, gb0, "D..t..t.D.t.t...", 0.125, 0.55)
    harm(b, gh, gb0, -2.0, "D", 0.42)
    bassn(b, gh, gb0, 38, 0.9)
    bassn(b, gh, gb0 + 1, 45, 0.9)
    for i, tok in enumerate(["S'", "n", "D", "P"]):
        b.add("sitar", mem(I.sitar, F(S(tok)), 1.0, 0.7, var=3), gh.t(gb0 + i * 0.5), 0.15)
    manj(b, gh.t(gb0), 0.35)
    manj(b, gh.t(gb0 + 1), 0.3, False)
    b.cue(gh.t(gb0), "groove in on 'Diwali': tabla keherwa, dhol, harmonium D, bass, sitar motif S'-n-D-P")
    p1 = T.EV["plinks5"].f
    b.cue(fr(p1), "band rests: only drone + harmonium tail under the five plinks (SFX)")
    tabla_pat(b, gh, -1.0, "ti re ki ta ti re ki ta dha ti dha ti", 1 / 12, 0.42, acc=[.7, .8, .9, 1.0])
    dhol_pat(b, gh, -0.5, "t t t t", 0.125, 0.45)
    gliss(b, gh.t(-0.75), "S R G m P D N S'", 0.03, 0.35)
    b.cue(gh.t(-1), "tabla fill + swarmandal run into the flash")

    # ============ AYODHYA (flash -> 'world' hit -> Goa): flash hit, vimana glide, shehnai rising theme, swell, HIT
    dhol_pat(b, ga, 0, "B", 1, 0.85)
    cym(b, FL, 0.42, 2.2)
    harm(b, ga, 0, 0.9, "D", 0.55, low=0.5, att=0.01, rel=0.4)
    bassn(b, ga, 0, 38, 1.2, 0.9)
    b.add("bells", I.ghanta(F(62), 0.4, _r(), dur=4.0, size=0.8), FL, 0.2)
    b.cue(FL, "FLASH hit: dhol both + jhanjh + harmonium D + bass + bell")
    gliss(b, ga.t(0.4), "S G P N S' G' P' N' S''", 0.05, 0.3)
    harm(b, ga, 1, 4, "D", 0.32, low=0.3, att=0.5)
    harm(b, ga, 4, 6, "G", 0.36, low=0.3, att=0.2)
    harm(b, ga, 6, 8, "A", 0.38, low=0.3, att=0.2)
    harm(b, ga, 8, 10, "D", 0.42, low=0.35, att=0.15)
    harm(b, ga, 10, 11, "G", 0.46, low=0.35, att=0.1)
    harm(b, ga, 11, 12, "A", 0.5, low=0.4, att=0.1)
    for bb, m in [(1, 38), (2, 45), (3, 38), (4, 43), (5, 43), (6, 45), (7, 45), (8, 38), (8.5, 38), (9, 47), (9.5, 47), (10, 43), (10.5, 43), (11, 45), (11.5, 45)]:
        bassn(b, ga, bb, m, 0.45 if bb % 1 else 0.9, 0.7 + 0.02 * bb)
    lead(b, "shehnai", seq(ga, 0, AYO_1, 0.5, vel=0.75) + seq(ga, 4, AYO_2, 0.5, vel=0.85) + seq(ga, 8, AYO_3, 0.5, vel=0.95)
         + [(ga.t(12), 0.7, S("S'"), 0.85, {"shake": 22})], -0.12)
    b.cue(ga.t(0.5), "Ayodhya: vimana glide, harmonium D, shehnai rising theme bar 1 (S R G m)")
    dhol_pat(b, ga, 2, "D...D...", 0.25, 0.42)
    dhol_pat(b, ga, 4, "D..t..t.D..t.tt.", 0.25, 0.5)
    tabla_pat(b, ga, 4, "dha ge na ti na ke dhi na dha ge na ti na ke dhi na", 0.25, 0.42)
    b.cue(ga.t(4), "bar 2: shehnai G m P D, dhol + tabla keherwa, harmonium G - A")
    dhol_pat(b, ga, 8, "D.tt.tD.D.tt.tDt", 0.25, 0.62)
    for i, (t_, v) in enumerate(I.roll_times(ga.t(10.5), ga.t(12) - 0.02, 16, 0.15, 0.8, R)):
        b.add("dhol", mem(I.dhol, "tilli", 0.8) * v, t_, 0.05)
    tabla_pat(b, ga, 8, "dha ti dha ge na ti na ke dhi na dha ti dha ge na ka", 0.25, 0.5)
    gliss(b, ga.t(8), "S R G m P D N S'", 0.04, 0.3)
    gliss(b, ga.t(11.4), "S R G m P D N S' R' G' m' P'", 0.028, 0.4)
    swell = I.cymbal(0.5, _r(), dur=1.6)[::-1].copy()
    b.add("cymbal", swell * np.linspace(0, 1, len(swell)) ** 2, ga.t(12) - len(swell) / SR, 0.0, 0.8)
    b.cue(ga.t(8), "bar 3 (crane up): full dhol chaal, shehnai P D N S' R', tabla, dhol roll + reverse cymbal into the hit")
    # the HIT on 'world'
    dhol_pat(b, ga, 12, "B", 1, 1.0)
    b.add("nagara", I.nagara(0.95, _r(), f=73), ga.t(12), -0.1)
    cym(b, ga.t(12), 0.45, 2.6)
    harm(b, ga, 12, 13.2, "Dhi", 0.55, low=0.6, att=0.01, rel=0.6)
    bassn(b, ga, 12, 38, 1.4, 1.0)
    for m in (62, 69, 74):
        b.add("brass", I.brass(F(m), 0.5, 0.5, _r(), "karnal", scoop=-40), ga.t(12), (m - 68) / 20)
    gliss(b, ga.t(12) + 0.05, "S'' N' D' P' m' G' R' S' N D P", 0.05, 0.25, up=True)
    b.cue(T.WORLD.t, "HIT on 'world': dhol both + nagara + jhanjh + karnal D-A-D + harmonium D + shehnai high Sa shake")

    # ============ GOA: playful (bass bounce, staccato sitar, tabla bounce), Krishna flourish, stop for the demon,
    # build motif, fire lift on 'burn', button on 'sunrise'
    g0 = 0
    goa_end_b = gg.beat(T.SEC["goa"][2].f)
    dstop = gg.beat(T.MH["demon_stop"].f)
    play = "S' - P G m P G R"
    for bar in range(0, 3):
        for k in range(8):
            bb = bar * 4 + k * 0.5
            if bb >= goa_end_b - 0.6 or (dstop - 0.6 <= bb < dstop + 0.9):
                continue
            if bb >= 8 and bb < 9:
                continue
            # bass bounce: D A D A / G A
            if k % 2 == 0:
                m = [38, 45, 38, 45][k // 2] if bar != 1 else [38, 40, 42, 43][k // 2]
                bassn(b, gg, bb, m, 0.4, 0.75)
            bol = "dha na ti na dha dha ti na".split()[k]
            tabla_pat(b, gg, bb, bol, 0.5, 0.55 if k % 2 else 0.68)
        if bar < 2:
            for k, tok in enumerate(play.split()):
                bb = bar * 4 + k * 0.5
                if tok == "-" or (dstop - 0.6 <= bb < dstop + 0.9):
                    continue
                b.add("sitar", mem(I.sitar, F(S(tok)), 0.45, 0.55, var=3, symp=0.05), gg.t(bb), 0.25, 0.8)
    b.cue(gg.t(0), "Goa: playful bounce (pizz bass D-A, tabla 'dha na ti na', staccato sitar S'-P-G-m)")
    kt = T.MH["krishna_flute"].t
    flour = [(kt, 0.05, S("S'"), 0.7), (kt + 0.05, 0.05, S("R'"), 0.75), (kt + 0.1, 0.05, S("G'"), 0.8), (kt + 0.15, 0.05, S("m'"), 0.85),
             (kt + 0.2, 0.05, S("P'"), 0.9), (kt + 0.25, 0.06, S("D'"), 0.9), (kt + 0.31, 0.3, S("S''"), 1.0, {"shake": 35}),
             (kt + 0.62, 0.12, S("D'"), 0.8), (kt + 0.74, 0.35, S("P'"), 0.85, {"glide": 0.08})]
    t0, y = I.bansuri(flour, _r(), breath=0.12)
    b.add("bansuri", y, t0, 0.15)
    b.cue(kt, "Krishna's bansuri flourish (run S'-S'' + shake, falls to P')")
    b.cue(T.MH["demon_stop"].t - 0.3, "band rests around the chakra impact + demon groan (SFX)")
    harm(b, gg, 4, 8, "D", 0.26, low=0.0, att=0.2)
    lead(b, "bansuri", seq(gg, 5, "S' - n D", 0.5, vel=0.7) + seq(gg, 7, "P D n S'", 0.25, vel=0.75), 0.15, 0.85)
    b.cue(gg.t(4), "'so Goans build giant demons': walking bass climbs D-E-F#-G (the effigy grows), bansuri answer")
    # fire lift
    burn = gg.t(8)
    dhol_pat(b, gg, 8, "B..t..t.D.tt.tD.", 0.125, 0.6)
    cym(b, burn, 0.5, 2.0)
    harm(b, gg, 8, 10, "D", 0.45, low=0.4, att=0.03)
    lead(b, "shehnai", clip(seq(gg, 8, "S' - n D P m P n", 0.25, vel=0.85), T.MH["sunrise_end"].t), -0.1, 0.75)
    for bb, m in [(8, 38), (8.5, 38), (9, 45), (9.5, 45)]:
        bassn(b, gg, bb, m, 0.45, 0.85)
    b.cue(burn, "FIRE LIFT on 'burn': dhol chaal, jhanjh, harmonium D, shehnai S'-n-D-P-m-P-D-n-S'")
    btn = gg.beat(T.MH["sunrise_end"].f + 1)          # button in the gap right after "sunrise." (not on the word)
    dhol_pat(b, gg, btn, "B", 1, 0.8)
    harm(b, gg, btn, btn + 0.6, "Dhi", 0.5, low=0.4, att=0.01, rel=0.3)
    bassn(b, gg, btn, 38, 0.6, 0.9)
    manj(b, gg.t(btn), 0.5)
    b.cue(gg.t(btn), "button on 'sunrise.'")

    # ============ GUJARAT: light garba 12/8 (dandiya, dholak, manjira, ghungroo), then the cosmic ocean
    trip = 1 / 3
    for beat in range(4):
        for k in range(3):
            bb = beat + k * trip
            if k in (0, 2):
                b.add("dandiya", mem(I.dandiya, 0.6) * (0.75 if k == 0 else 0.55) * (1.15 if beat % 2 == 0 and k == 0 else 1), gj.t(bb) + R.normal(0, 0.003), 0.3 if k else -0.3)
        tabla_pat(b, gj, beat, "dha - ge" if beat % 2 == 0 else "na - ge", trip, 0.55, fb=110)
        b.add("ghungroo", mem(I.ghungroo, 0.4), gj.t(beat) - 0.02, 0.4, 0.8)
        if beat % 2 == 1:
            manj(b, gj.t(beat), 0.32)
        bassn(b, gj, beat, [38, 45, 38, 45][beat], 0.5, 0.6)
    harm(b, gj, 0, 4, "D", 0.28, low=0.0, att=0.1)
    lead(b, "bansuri", seq(gj, 1.67, "P D S'", trip, vel=0.6) + [(gj.t(2.67), 0.3, S("D"), 0.55, {"glide": 0.1})], 0.2, 0.7)
    b.cue(gj.t(0), "Gujarat: light garba 12/8 - dandiya clicks, dholak dha-ge, ghungroo, manjira, bass D-A")
    oc0, oc1 = T.SEC["ocean"][1].t, T.SEC["ocean"][2].t
    gliss(b, oc0 - 0.05, "S R G m P D n S' R' G' m' P' D' n' S''", 0.045, 0.45)
    b.add("choir", I.choir([62, 66, 69, 76], oc1 - oc0 + 0.1, 0.55, _r(), "a", voices=3, att=0.45, rel=0.6), oc0, 0.0)
    harm(b, gj, 4, gj.beat(T.SEC["ocean"][2].f) + 0.3, "D5", 0.22, low=0.3, att=0.4)
    tanpura_bed(b, oc0 - 0.2, oc1 + 0.2, 0.7, 0.4, 0.6, jaw=0.8)
    gliss(b, T.EV["churn"].at.t - 0.1, "S'' n' D' P' m' G' R' S' n D P", 0.05, 0.3, up=True)
    b.cue(oc0, "cosmic ocean: swarmandal gliss up, choir 'aah' D-F#-A-E, harmonium Sa-Pa, tanpura; gliss down on 'churning'")

    # ============ BOOKS: garba returns, button on 'books.'
    bt_end = gb.beat(T.MH["books_end"].f + 2)          # button right after "books."
    for beat in range(0, int(np.ceil(bt_end - 0.35))):
        for k in range(3):
            if k in (0, 2):
                b.add("dandiya", mem(I.dandiya, 0.6) * (0.7 if k == 0 else 0.5), gb.t(beat + k * trip) + R.normal(0, 0.003), 0.3 if k else -0.3)
        tabla_pat(b, gb, beat, "dha - ge" if beat % 2 == 0 else "na - ge", trip, 0.5, fb=110)
        b.add("ghungroo", mem(I.ghungroo, 0.4), gb.t(beat) - 0.02, 0.4, 0.7)
        bassn(b, gb, beat, [38, 45, 38][beat % 3], 0.5, 0.55)
    harm(b, gb, 0, bt_end, "D", 0.26, low=0.0, att=0.1)
    tabla_pat(b, gb, bt_end, "dha", 1, 0.6, fb=110)
    b.add("dandiya", mem(I.dandiya, 0.6) * 0.7, gb.t(bt_end), 0.0)
    harm(b, gb, bt_end, bt_end + 0.45, "Dhi", 0.34, low=0.3, att=0.01, rel=0.25)
    bassn(b, gb, bt_end, 38, 0.5, 0.6)
    manj(b, gb.t(bt_end), 0.35)
    b.cue(gb.t(0), "account books: garba back, button on 'books.'")

    # ============ BALI intro: dhol-tasha build into the royal fanfare on 'King'
    b_in = gbi.beat(T.SEC["bali_intro"][1].f)
    first = np.ceil(b_in + 0.1)
    for bb in np.arange(first, 0, 1.0):
        dhol_pat(b, gbi, bb, "D", 1, 0.45 + 0.08 * (bb - first))
    for t_, v in I.roll_times(gbi.t(first), gbi.t(0) - 0.02, 14, 0.12, 0.55, R, 1.6):
        b.add("tasha", mem(I.tasha, 0.5, var=6) * v / 0.5, t_, 0.25)
    b.cue(gbi.t(first), "Maharashtra: dhol-tasha build (tasha roll crescendo, dhol on the beats) into the fanfare")
    # fanfare
    kf = gbi.t(0)
    for m, dl in [(50, 0.0), (57, 0.01), (62, 0.02), (69, 0.0)]:
        b.add("brass", I.brass(F(m), 0.55, 0.85, _r(), "karnal", scoop=-50), kf + dl, (m - 60) / 25)
    for m in (57, 62, 69):
        b.add("brass", I.brass(F(m), 0.16, 0.72, _r(), "stab", scoop=-30), kf + gbi.beat_s * 1.0, (m - 60) / 25)
        b.add("brass", I.brass(F(m), 0.4, 0.8, _r(), "karnal", scoop=-30), kf + gbi.beat_s * 1.5, (m - 60) / 25)
    lead(b, "shehnai", [(kf + 0.02, 0.45, S("P"), 1.0, {"shake": 40}), (kf + gbi.beat_s * 1.5, 0.55, S("S'"), 1.0, {"shake": 30})], 0.12, 0.8)
    dhol_pat(b, gbi, 0, "B.......B...B...", 0.125, 0.85)
    cym(b, kf, 0.5, 2.0)
    b.cue(kf, "ROYAL FANFARE on 'King': karnal D-A-D-A + stabs, shehnai shake, dhol, jhanjh (+ SFX nagara)")
    # royal baraat groove b2.5 .. stop (with a rest for the three plinks)
    th0, th1 = gbi.beat(T.THREE.f) - 0.35, gbi.beat(T.STEPS.f) + 0.45
    stop_b = 8.0
    for bb in np.arange(np.ceil(th1 * 2) / 2, stop_b, 0.5):
        rest = False
        k = int(round(bb * 2)) % 2
        if k == 0:
            b.add("brass", I.brass(F([38, 33][int(bb) % 2]), 0.22, 0.6, _r(), "tuba", scoop=-25), gbi.t(bb), -0.1)
        else:
            for j, m in enumerate([57, 62, 66]):
                b.add("brass", I.brass(F(m), 0.12, 0.38, _r(), "horn", scoop=-10), gbi.t(bb) + 0.004 * j, 0.3 - 0.15 * j)
        if not rest:
            dhol_pat(b, gbi, bb, "D.t." if k == 0 else "t.tt", 0.125, 0.5)
    bar_notes = seq(gbi, 4.0, BARAAT, 0.25, vel=0.8)
    lead(b, "shehnai", clip(bar_notes, gbi.t(stop_b - 0.3)), -0.1, 0.85)
    b.cue(gbi.t(np.ceil(th1 * 2) / 2), "baraat-band royal march: tuba oom-pah, horn after-beats, dhol, shehnai tune (rests for the three plinks)")
    b.gates.append((T.UNLUCKY.t, T.MH["rise"][0].t - 0.05, 0.012))
    b.cue(T.UNLUCKY.t, "STOP-TIME on 'Unluckily' (band cut dead, SFX 'uh-oh' sting)")

    # ============ RISE -> booms (trivikrama grid)
    r0, r1 = T.MH["rise"][0].t, T.MH["rise"][1].t
    for t_, v in I.roll_times(r0, r1 - 0.03, 18, 0.08, 0.75, R, 2.0):
        b.add("nagara", mem(I.nagara, 0.5, f=86, dur=0.6, var=6) * v / 0.5, t_, 0.0)
    sw_ = np.ones(ns(r1 - r0 + 0.3))
    sw_[:] = np.linspace(0.2, 1.0, len(sw_)) ** 1.5
    b.add("harmonium", I.harmonium([50, 57, 62, 64, 69], r1 - r0, 0.55, _r(), att=0.4, rel=0.05, low=0.4, swell=sw_), r0, 0.0)
    for k, tt_ in enumerate(np.linspace(r0, r1 - 0.45, 3)):
        gliss(b, tt_, "S R G m P D N S' R' G' m' P'", 0.024 - 0.004 * k, 0.28 + 0.06 * k)
    swell = I.cymbal(0.55, _r(), dur=1.4)[::-1].copy()
    b.add("cymbal", swell * np.linspace(0, 1, len(swell)) ** 2, r1 - len(swell) / SR, 0.0, 0.8)
    b.cue(r0, "magical rise: nagara roll crescendo, harmonium swell (D sus), three accelerating swarmandal runs, reverse cymbal")
    # reveal on 'Two': bright stab (no low drums), then a held low chord + soft roll until the first footstep
    tw, b1 = T.TWO.t, T.MH["boom1"].t
    b.add("harmonium", I.harmonium(CH["Dhi"], 0.35, 0.5, _r(), att=0.008, rel=0.35, low=0.0), tw, 0.0)
    b.add("bells", I.ghanta(F(74), 0.35, _r(), dur=2.5, size=0.7), tw, 0.25)
    gliss(b, tw + 0.02, "S' R' G' m' P' D' N' S''", 0.02, 0.32)
    hold = max(b1 - tw, 0.2)
    b.add("harmonium", I.harmonium([38, 45, 50, 57], hold + 0.05, 0.42, _r(), att=0.12, rel=0.06, low=0.5,
                                   swell=np.linspace(0.6, 1.0, ns(hold + 0.2))), tw + 0.05, 0.0)
    for t_, v in I.roll_times(tw + 0.1, b1 - 0.03, 16, 0.05, 0.4, R, 1.5):
        b.add("nagara", mem(I.nagara, 0.5, f=74, dur=0.6, var=6) * v / 0.5, t_, 0.0)
    b.cue(tw, "the rise lands on 'Two': bright reveal stab (harmonium, bell, swarmandal), low held chord + soft nagara roll to the first step")
    for bb, chd, bm in [(0, "D", 26), (1, "A", 33)]:
        t_ = gt.t(bb)
        b.add("nagara", I.nagara(1.0, _r(), f=62 if bb == 0 else 70), t_, -0.05)
        dhol_pat(b, gt, bb, "B", 1, 1.0)
        cym(b, t_, 0.38, 2.4)
        harm(b, gt, bb, bb + (1.0 if bb == 0 else 1.8), chd, 0.5, low=0.7, att=0.01, rel=0.5)
        b.add("bass", I.bass(F(bm + 12), 1.0, 1.0, _r()), t_, 0.0)
        for m in ([50, 57, 62] if bb == 0 else [52, 57, 64]):
            b.add("brass", I.brass(F(m), 0.8, 0.55, _r(), "karnal", scoop=-45), t_, (m - 57) / 15)
    b.cue(T.MH["boom1"].t, "GIANT BOOM 1 on 'earth': nagara + dhol + jhanjh + low karnal D + harmonium (with SFX footstep)")
    b.cue(T.SKY.t, "GIANT BOOM 2 on 'sky': same, on A (with SFX footstep + cloud whoosh)")
    third = gt.beat(T.MH["third"].f)
    sh0 = gt.t(1.3)
    if T.MH["third"].t - sh0 > 0.25:
        lead(b, "shehnai", [(sh0, T.MH["third"].t - sh0 - 0.05, S("S'"), 0.8, {"shake": 22})], -0.1, 0.7)
    desc0, desc1 = T.MH["descend"][0].f, T.MH["descend"][1].f
    harm(b, gt, third, gt.beat(desc0), "G", 0.25, low=0.0, att=0.3)
    lead(b, "bansuri", clip(seq(gt, third + 1, "G - R G m G R S", 0.5, vel=0.6), T.MH["descend"][0].t), 0.2, 0.8)
    nb = int(max(0, (gt.beat(desc0) - (third + 1)) // 0.5))
    tabla_pat(b, gt, third + 1, " ".join((["dhin", "-", "na", "-"] * 8)[:nb]), 0.5, 0.45)
    b.cue(T.MH["third"].t, "'For the third...': gentle - harmonium G, tender bansuri, soft tabla (bonk is SFX)")
    d0, d1 = gt.beat(desc0), gt.beat(desc1)
    for k, (m, chd) in enumerate([(38, "D"), (36, "C"), (35, "G"), (33, "A")]):
        bb = d0 + k * (d1 - d0) / 4
        bassn(b, gt, bb, m, (d1 - d0) / 4 * 0.95, 0.6)
        harm(b, gt, bb, bb + (d1 - d0) / 4, chd, 0.2, low=0.0, att=0.08, rel=0.15)
    b.cue(T.MH["descend"][0].t, "'Now he lives below the earth': descending bass D-C-B-A under the slide whistle (SFX)")

    # ============ DOORWAY: warm (harmonium, bansuri, soft tabla), leads into Bengal
    dw0 = T.SEC["doorway"][1].t
    db0 = gk.beat(T.SEC["doorway"][1].f)
    tanpura_bed(b, dw0 - 0.2, T.SEC["bengal"][1].t + 0.2, 0.6, 0.3, 0.5)
    b.add("harmonium", I.harmonium(CH["D"], T.SEC["bengal"][1].t - dw0, 0.34, _r(), att=0.25, rel=0.3, low=0.3), dw0, 0.0)
    lead(b, "bansuri", seq(gk, np.ceil(db0 * 2) / 2, "G m P - G R S -", 0.25, vel=0.7), 0.2, 0.8)
    tabla_pat(b, gk, np.ceil(db0 * 2) / 2, " ".join((["dhin", "-", "dhin", "na"] * 4)[: int(-np.ceil(db0 * 2) / 2 / 0.25)]), 0.25, 0.42)
    b.cue(dw0, "doorway visit: warm harmonium D, bansuri G-m-P-G-R-S, soft tabla, tanpura")

    # ============ BENGAL: dhak + kashi, Bhairavi colour, accent on 'to Kali'; tape-stop at the scratch
    k_end = gk.beat(T.SCRATCH.f)
    DHAK = ["O..O..O.k.kOk.k.", "O..O..O.kkk.O.kk", "O.kkO.kkOkOkOkOk"]
    KAS = "..x...x...x...x."
    for bar in range(0, int(np.ceil(k_end / 4)) + 1):
        if bar * 4 >= k_end:
            break
        dhak_pat(b, gk, bar * 4, DHAK[min(bar, 2)], KAS, 0.25, 0.72 if bar else 0.62)
    tanpura_bed(b, T.SEC["bengal"][1].t, T.SCRATCH.t + 0.3, 0.55, 0.2, 0.2, jaw=1.2)
    harm(b, gk, 0, k_end + 0.5, "D5", 0.24, low=0.5, att=0.2)
    lead(b, "shehnai", seq(gk, 1.25, "r' S' n S'", 0.25, vel=0.7) + [(gk.t(2.25), 0.6, S("S'"), 0.75, {"shake": 20})], 0.15, 0.7)
    kal = gk.t(4)
    b.add("dhak", I.dhak("dhaa", 1.0, _r()), kal, -0.1, 1.1)
    b.add("bells", I.ghanta(F(57), 0.3, _r(), dur=3.0, size=0.7), kal, 0.3)
    harm(b, gk, 4, k_end + 0.5, "Eb", 0.2, low=0.3, att=0.05)
    b.cue(T.SEC["bengal"][1].t, "Bengal: dhak (dhaa / tak rolls) + kashi on the offbeats, tanpura, harmonium Sa-Pa, shehnai komal re")
    b.cue(kal, "accent on 'to Kali' (dhak + jhanjh + bell, Eb colour) with the SFX conch")
    b.cue(T.SCRATCH.t, "TAPE-STOP with the record scratch: music slows to a halt in 0.3 s, then silence")

    # ============ JAIN: tanpura + temple bells only (serene), shimmer on 'nirvana', light fades, 18 bell plucks
    j0, j1 = T.JAIN.t, T.SIKH.t
    tanpura_bed(b, j0 - 0.6, j1 + 0.3, 0.9, 1.0, 0.8, jaw=0.6)
    b.add("bells", I.ghanta(F(50), 0.55, _r(), dur=6.0, size=1.3, strike=0.5), j0, -0.1)
    b.add("bells", I.ghanta(F(57), 0.35, _r(), dur=5.0, size=1.1, strike=0.4), T.MH["nirvana"].t, 0.2)
    b.add("bells", I.ghanta(F(62), 0.22, _r(), dur=5.0, size=1.0, strike=0.3), T.MH["nirvana"].t + 0.45, -0.25)
    b.cue(j0, "Jain: tanpura (soft jawari) + deep temple bell on 'For Jains'; bells on 'nirvana'")
    lf0, lf1 = T.MH["light_fade"][0].t, T.MH["light_fade"][1].t
    b.add("bells", I.ghanta(F(45), 0.25, _r(), dur=5.0, size=1.2, strike=0.2), lf0, 0.0)
    b.cue(lf0, "the light fades: low bell, drone dims (level ride in mix)")
    lam = T.lamps18()
    scale = "S R G m P D N S' R' G' m' P' D' N' S'' R'' G'' P''".split()
    for k, f in enumerate(lam):
        m = S(scale[k])
        b.add("bells", I.glock(F(m), 0.45 + 0.012 * k, _r(), dur=2.2), fr(f), -0.6 + 1.2 * k / 17, 0.85)
        b.add("bells", mem(I.swar, F(m), 0.6, var=2) * 0.25, fr(f) + 0.004, -0.6 + 1.2 * k / 17)
    b.cue(fr(lam[0]), f"18 gentle ascending bell plucks (D4 -> A6), one per lamp, frames {[round(x) for x in lam]}")

    # ============ SIKH: kirtan (harmonium + soft tabla), solemn at the fort, hopeful, tihai into the callback
    s_fort = gs.beat(T.MH["fort"].f)
    s_hope = gs.beat(T.MH["hope"].f)
    s_sw = gs.beat(T.MH["swell"][0].f)
    tanpura_bed(b, j1 - 0.1, gs.t(16) + 0.2, 0.45, 0.6, 0.5, jaw=0.6)
    # Golden Temple: kirtan melody on harmonium + chords, soft tabla keherwa
    harm(b, gs, 0, s_fort, "D", 0.3, low=0.3, att=0.3)
    kirtan = clip(seq(gs, 0.5, "S - R G m - G R S - - -", 0.25, vel=0.8), gs.t(s_fort) - 0.1)
    for (t, d, m, v, o) in kirtan:
        b.add("harmonium", I.harmonium([m + 12], d * 0.95, 0.32 * v, _r(), att=0.05, rel=0.12, low=0.0), t, 0.15)
    for bar in range(int(np.ceil(s_fort / 4))):
        if bar * 4 + 4 > s_fort + 0.5:
            tabla_pat(b, gs, bar * 4, "dha ge na ti", 0.5, 0.38)
        else:
            tabla_pat(b, gs, bar * 4, "dha ge na ti na ke dhi na", 0.5, 0.38)
    b.cue(j1, "Sikh: kirtan - harmonium melody S-R-G-m-G-R-S over D, soft tabla keherwa, tanpura")
    # the fort: solemn chords, heartbeat bayan
    chords = [("Bm", 0), ("G", 1), ("A", 2)]
    span = (s_hope - s_fort) / 3
    for chd, k in chords:
        harm(b, gs, s_fort + k * span, s_fort + (k + 1) * span, chd, 0.3, low=0.35, att=0.2, rel=0.3)
        bassn(b, gs, s_fort + k * span, BASS[chd] - 12 if BASS[chd] > 40 else BASS[chd], span * 0.9, 0.55)
    for bb in np.arange(np.ceil(s_fort), s_hope - 0.5, 2.0):
        tabla_pat(b, gs, bb, "ge - ke -", 0.5, 0.35, fb=88)
    b.cue(T.MH["fort"].t, "Gwalior Fort: solemn harmonium Bm-G-A, heartbeat bayan (gate creak / chains are SFX)")
    # hope -> swell -> tihai
    hope_ch = [("D", 0), ("G", 1), ("A", 2), ("D", 3)]
    hs = (s_sw - s_hope) / 4
    for chd, k in hope_ch:
        harm(b, gs, s_hope + k * hs, s_hope + (k + 1) * hs, chd, 0.32, low=0.3, att=0.2)
        bassn(b, gs, s_hope + k * hs, BASS[chd] if BASS[chd] < 44 else BASS[chd] - 12, hs * 0.9, 0.55)
    for bb in np.arange(np.ceil(s_hope), s_sw - 0.4, 4.0):
        tabla_pat(b, gs, bb, "dha ge na ti na ke dhi na", 0.5, 0.42)
    lead(b, "bansuri", clip(seq(gs, np.ceil(s_hope) + 0.5, "S - R G P - G - m - G R S - - -", 0.5, vel=0.7), gs.t(s_sw)), 0.2, 0.8)
    sw0, sw1 = gs.t(s_sw), gs.t(16)
    sw_ = np.linspace(0.35, 1.0, ns(sw1 - sw0 + 0.2)) ** 1.6
    b.add("harmonium", I.harmonium([50, 57, 62, 66, 69], sw1 - sw0, 0.62, _r(), att=0.3, rel=0.05, low=0.5, swell=sw_), sw0, 0.0)
    lead(b, "bansuri", clip(seq(gs, s_sw + 0.5, "P D N S' R' G' - -", 0.5, vel=0.8), gs.t(16) - 0.05), 0.2, 0.68)
    tih = "dha ti dha - dha ti dha - dha ti dha"
    tabla_pat(b, gs, 16 - 10 * 0.25, tih, 0.25, 0.62, acc=[1, .7, 1.1, 1])
    for t_, v in I.roll_times(gs.t(s_sw), gs.t(16) - 0.03, 6, 0.1, 0.35, R):
        b.add("bells", mem(I.ghanti, 1900.0, 0.4, var=4) * v, t_, 0.4, 0.6)
    b.cue(T.MH["hope"].t, "hope: harmonium D-G-A-D, keherwa returns, bansuri S-R-G-P-G")
    b.cue(sw0, "hopeful swell under the kings walking out: harmonium crescendo, bansuri rising P-D-N-S'-R'-G', soft bells, tabla tihai landing on the callback")

    # ============ CALLBACK: full band, comic fill on 'seven', lighter under the question, final hit
    c_end = 9
    seven0 = gc.beat(T.MH["seven"][0].f)
    q = gc.beat(T.MH["question"].f)
    dhol_pat(b, gc, 0, "B", 1, 1.0)
    cym(b, gc.t(0), 0.55, 2.4)
    harm(b, gc, 0, 1, "Dhi", 0.5, low=0.5, att=0.01, rel=0.3)
    bassn(b, gc, 0, 38, 0.9, 1.0)
    b.add("bells", I.ghanta(F(62), 0.35, _r(), dur=3.0, size=0.8), gc.t(0), 0.25)
    tanpura_bed(b, gc.t(0), T.DUR + 0.2, 0.5, 0.2, 0.3)
    b.cue(T.CALL.t, "CALLBACK hit: dhol + jhanjh + harmonium + bell; full festive band")
    progression = ["D", "D", "G", "A", "D", "D", "C", "A", "D"]
    for beat in range(1, c_end):
        rest = seven0 - 0.2 <= beat < seven0 + 0.6
        light = beat >= q - 0.1
        chd = progression[beat]
        if not rest:
            harm(b, gc, beat, beat + 1, chd, 0.36 if not light else 0.26, low=0.3)
            bassn(b, gc, beat, BASS[chd] if BASS[chd] < 44 else BASS[chd] - 12, 0.45, 0.8)
            bassn(b, gc, beat + 0.5, BASS[chd] + 7 if BASS[chd] < 40 else BASS[chd] - 5, 0.4, 0.6)
            if not light:
                dhol_pat(b, gc, beat, "D.t.tDt.", 0.125, 0.62)
            tabla_pat(b, gc, beat, "dha ge na ti" if beat % 2 else "na ke dhi na", 0.25, 0.5 if not light else 0.42)
            if beat % 2 == 0 and not light:
                manj(b, gc.t(beat), 0.3)
    for i, tok in enumerate(HOOK_MOTIF.split()):
        bb = 1 + i * 0.5
        if tok == "-" or bb >= seven0 - 0.2:
            continue
        b.add("sitar", mem(I.sitar, F(S(tok)), 0.9, 0.65, var=3), gc.t(bb), 0.2)
    lead(b, "shehnai", seq(gc, 2, "_ S R G m - - -", 0.5, vel=0.7), -0.15, 0.7)
    b.cue(gc.t(1), "callback groove: hook motif on sitar, dhol + tabla + bass + harmonium D-G-A, shehnai S R G m")
    # comic fill on 'seven'
    s7 = T.MH["seven"][0].t
    s7e = T.MH["seven"][1].t
    nf = 4
    for k in range(nf):
        tk = s7 + k * (s7e - s7) / nf
        b.add("tabla", mem(I.tabla, ["te", "re", "ke", "te"][k], 0.8) * 0.8, tk, 0.05)
        b.add("dhol", mem(I.dhol, "rim", 0.8) * 0.5, tk + 0.01, -0.2)
    b.add("tabla", I.tabla("ghe", 0.9, _r(), fb=92, ghe=0.6), s7e, 0.0)
    b.add("dhol", mem(I.dhol, "both", 0.8) * 0.45, s7e, 0.0)
    b.cue(s7, "comic drum fill on 'seven' (te-re-ke-te + dhol rims) landing on a tabla 'ghe' swoop on 'answers'")
    b.cue(T.MH["question"].t, "lighter under 'Which one did your family tell you?' (no dhol)")
    # build + final hit
    fh = T.FINAL.t
    for t_, v in I.roll_times(gc.t(c_end - 0.6), fh - 0.03, 16, 0.08, 0.5, R):
        b.add("dhol", mem(I.dhol, "tilli", 0.8) * v, t_, 0.05)
    dhol_pat(b, gc, c_end, "B", 1, 1.0)
    b.add("nagara", I.nagara(0.9, _r(), f=73), fh, -0.1)
    cym(b, fh, 0.6, 2.0)
    harm(b, gc, c_end, c_end + 1.5, "Dhi", 0.6, low=0.6, att=0.01, rel=0.4)
    b.add("bass", I.bass(F(38), 0.8, 1.0, _r()), fh, 0.0)
    for m in (62, 69, 74):
        b.add("brass", I.brass(F(m), 0.6, 0.8, _r(), "karnal", scoop=-40), fh, (m - 68) / 20)
    b.add("bells", I.ghanta(F(74), 0.35, _r(), dur=2.0, size=0.6), fh, 0.3)
    gliss(b, fh + 0.03, "S R G m P D N S' R' G'", 0.022, 0.35)
    b.cue(fh, "FINAL HIT after 'you?': dhol + nagara + jhanjh + karnal D-A-D + harmonium + bass + bell + swarmandal run; ring-out to the end")
    return b


BUS = {"hall": (1.7, 7, 1.5), "temple": (3.2, 9, 1.3), "room": (0.75, 8, 1.8)}


def render(b, ref=-20.0):
    irs = {k: make_ir(rt, sd, pre=0.015, hf=hf) for k, (rt, sd, hf) in BUS.items()}
    out = np.zeros((2, N), np.float32)
    wet = {k: np.zeros(N, np.float32) for k in BUS}
    levels = {}
    C = 480000
    for k, x in b.tr.items():
        if not np.any(x[:, ::64]) and not np.any(x):
            continue
        L = integrated(x)
        if not np.isfinite(L):
            continue
        g = np.float32(dbg(ref + TARGET.get(k, -8) - L))
        levels[k] = (round(L, 1), round(ref + TARGET.get(k, -8), 1))
        send, bus = TRACKS[k]
        for a in range(0, N, C):
            seg = np.asarray(x[:, a:a + C]) * g
            out[:, a:a + C] += seg
            wet[bus][a:a + C] += np.float32(send) * seg.mean(0)
        b.tr[k] = None
    for k in BUS:
        out += convolve_st(wet[k], irs[k]) * np.float32(0.75)
        wet[k] = None
    out = hp(out, 32, 2)
    out = shelf(out, 9000, -2.0, "high")
    # dead stops (stop-time) on the whole bus
    gain = np.ones(N)
    for t0, t1, fd in b.gates:
        a, z = ns(t0), ns(t1)
        f = ns(fd)
        gain[a:a + f] = np.minimum(gain[a:a + f], np.linspace(1, 0, f))
        gain[a + f:z] = 0
        gain[z:z + ns(0.02)] = np.minimum(gain[z:z + ns(0.02)], np.linspace(0, 1, len(gain[z:z + ns(0.02)])))
    out *= gain[None, :]
    # tape-stop with the record scratch: speed 1 -> 0 over 0.3 s (pitch dives), then silence until the Jain bed
    i0 = T.SCRATCH.f * T.SPF
    L = ns(0.3)
    sp = np.linspace(1, 0, L) ** 1.4
    ts = varispeed(out, sp, i0)
    ts *= np.linspace(1, 0, L)[None, :] ** 0.5
    j0 = ns(T.JAIN.t - 0.65)
    out[:, i0:i0 + L] = ts
    out[:, i0 + L:j0] = 0.0
    return out, levels
