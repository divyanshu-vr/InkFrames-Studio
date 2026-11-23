# Original score for "Birbal's Khichdi", composed here and synthesized with instruments.py (no samples, no borrowed
# melodies). A winter-evening theme in D Khamaj (S R G m P D N/n S': the komal ni gives it its sly turn) on BANSURI,
# SARANGI and TABLA over a tanpura, with a sly WALKING LINE for Birbal on pizzicato strings.
#
#   THE THEME (8ths):     _ P - m G R G m - P D n - D P -   (the question)   S' - n D P m G R | G - R - S - - -  (the answer)
#   BIRBAL'S LICK:        P n D P (a wink of komal ni)
#   THE WALKING LINE:     .S .G .P .n | .D .P .m .G  (quarters, pizzicato, low)
#
# The arc follows the picture: the theme's first statement in the hook (the pot arrives on a swarmandal glide); the dare
# on sarangi over keherwa (gold shimmer, a tip-toe for the crowd); it THINS TO ONE HELD NOTE over the lake at midnight
# (bansuri Pa; the chattering teeth are the only rhythm), lifts a step at first light and blooms toward the lamp; a
# creeping pounce, a stab on "Aha!", the sarangi deflates on "No gold."; the court's quirky pizzicato with a question
# bend on "weird" and Birbal's lick on his empty cushion; the time ladder slower and lower each time; the mocking
# stirring dance that STOPS DEAD on "dal"; the emperor's march; a pompous scoff, a hole for the cat, Birbal's walking
# line under "Give it time", the outburst; the theme calm on "Why not, Majesty?"; at the match the midnight note
# returns (the rhyme), the spark falls down the thread in santoor notes, the moon's shimmer, NEAR-SILENCE before "Wait,
# what?"; the explainer full on "bonfire", a quarter of the band on "Twice", one tiny note on "hundredth"; a slow
# question while he looks at the pot; THE THEME BURSTS on "laughs" (a run down and up to Sa' on "coin") with a tabla
# tihai in the gap; "And to this day" softly, then today; holes for the neighbour's three cooker whistles; -12 dB under
# "khichdi?" and a small button after it (the film loops into the hook).
# Every hit is a word or a picture event from timeline.py (a re-sync re-times the music with no edits).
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
SA = 62          # Sa = D4
SAB = 50         # the walking line's Sa = D3 (it walks down to D2)

R = rng(20261113)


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
    "drone": (0.2, "hall"), "bansuri": (0.22, "hall"), "sarangi": (0.2, "hall"), "tabla": (0.08, "room"),
    "pizz": (0.1, "room"), "santoor": (0.2, "hall"), "swar": (0.3, "hall"), "glock": (0.25, "hall"), "manjira": (0.15, "room"),
}
TARGET = {  # balance inside the band (LU, integrated over each track's whole part)
    "drone": -16.5, "bansuri": -3.5, "sarangi": -4.5, "tabla": -6.5, "pizz": -5.5, "santoor": -9.0, "swar": -11.5,
    "glock": -12.0, "manjira": -15.0,
}
TRK_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "_cache", "tracks")


class Band:
    def __init__(self):
        os.makedirs(TRK_DIR, exist_ok=True)      # disk-backed track buffers (low commit charge on a busy machine)
        self.tr = {}
        self.cues = []
        self.gates = []        # (t_stop, t_resume, fade_s): dead stops on the whole music bus
        self.group = "A"       # sections alternate between bus A and bus B (each with its own window), see `scenes`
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
    '_' rests; ':v' = velocity, '~' prefix = meend glide into it, '!' suffix = shake, '^' suffix = gamaka"""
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
            if tok.endswith("^"):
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
    return [(t, min(d, t_end - t), m, v, o) for (t, d, m, v, o) in notes if t < t_end - min_d]


def _ph(notes):
    return [(t, d, m, v, o) if o else (t, d, m, v) for (t, d, m, v, o) in notes]


LEADS = {"bansuri": I.bansuri, "sarangi": I.sarangi}


def lead(b, name, notes, p=0.0, gain=1.0, **kw):
    if not notes:
        return
    t0, y = LEADS[name](_ph(notes), _r(), **kw)
    b.add(name, y, t0, p, gain)


def drone(b, t0, t1, gain=1.0, fin=0.6, fout=0.8, jaw=1.0, first=0.0):
    x, s = I.tanpura(t0, t1, _r(), jaw=jaw, first=first)
    n = ns(t1 - t0 + fout)
    x = x[:, :n]
    e = env_ar(x.shape[1], fin, ns(t1 - t0), fout)
    b.add("drone", x * e[None, :], t0, 0.0, gain)


ACC = {"!": 1.35, ".": 0.55}


def tabla(b, t, bol, vel=0.5, p=0.12):
    b.add("tabla", mem(I.tabla, bol, 0.7) * vel / 0.7 * R.uniform(0.92, 1.05), t + R.normal(0, 0.003), p)


def tabla_pat(b, g, b0, pat, step=0.5, vel=0.5, t_end=None, loop=1, p=0.12):
    """bols separated by spaces ('-' rest); suffix '!' = accent, '.' = ghost"""
    toks = pat.split()
    for rep in range(loop):
        for i, tok in enumerate(toks):
            if tok == "-":
                continue
            a = 1.0
            if tok[-1] in ACC:
                a, tok = ACC[tok[-1]], tok[:-1]
            t = g.t(b0 + (rep * len(toks) + i) * step)
            if t_end is not None and t >= t_end - 0.02:
                return
            tabla(b, t, tok, vel * a, p)


def tabla_at(b, spec, vel=0.5, p=0.12):
    """free-timed bols [(t, bol[, vel_mult])]"""
    for x in spec:
        tabla(b, x[0], x[1], vel * (x[2] if len(x) > 2 else 1.0), p)


def pz(b, t, m, vel=0.6, p=-0.1, dur=0.6):
    b.add("pizz", mem(I.pizz, F(m), round(float(vel), 1), dur=dur, var=3), t + R.normal(0, 0.003), p)


def walk(b, g, b0, pat, step=1.0, vel=0.55, sa=SAB, t_end=None, dur=0.6, p=-0.12):
    """THE WALKING LINE: one pizzicato note per token ('_' rest, '-' skip)"""
    bb = b0
    for tok in pat.split():
        if tok not in ("_", "-"):
            v = vel
            if ":" in tok:
                tok, vv = tok.split(":")
                v = float(vv)
            t = g.t(bb)
            if t_end is not None and t >= t_end - 0.02:
                return
            pz(b, t, I.sw(tok, sa), v, p, dur)
        bb += step


def sant(b, t, m, vel=0.5, p=0.2, dur=1.6):
    b.add("santoor", mem(I.santoor, F(m), round(float(vel), 1), dur=dur, var=3), t, p)


def sant_run(b, t0, toks, dt=0.07, vel=0.45, sa=SA, spread=0.5):
    ms = [I.sw(x, sa) for x in toks.split()]
    for i, m in enumerate(ms):
        sant(b, t0 + i * dt, m, vel * (0.8 + 0.2 * i / max(1, len(ms) - 1)), spread * ((i / max(1, len(ms) - 1)) * 2 - 1))


def gliss(b, t0, notes, dt=0.035, vel=0.45, up=True, spread=0.8, sa=SA):
    ms = [I.sw(x, sa) for x in notes.split()]
    if not up:
        ms = ms[::-1]
    for i, m in enumerate(ms):
        p = spread * ((i / max(len(ms) - 1, 1)) * 2 - 1) * (1 if up else -1)
        b.add("swar", mem(I.swar, F(m), 0.6, var=3) * vel / 0.6 * (0.8 + 0.2 * i / len(ms)), t0 + i * dt, p)


def glk(b, t, m, vel=0.5, p=0.2, dur=1.4):
    b.add("glock", mem(I.glock, F(m), round(float(vel), 1), dur=dur, var=2), t, p)


def manj(b, t, vel=0.35, open_=True, p=0.25):
    b.add("manjira", mem(I.manjira, 0.5, open_=open_, var=4) * vel / 0.5, t, p)


# ---------------------------------------------------------------- the material
THEME_Q = "_ P - m G R G m - P D n - D P -"           # the question (16 eighths, P lands on beat 7)
THEME_A = "S' - n D P m G R G - R - S - - -"          # the answer
WALK = ".S .G .P .n .D .P .m .G"                       # Birbal's sly walking line (quarters, from D3 down)
WALK2 = ".R .m .P .N S .n .D .P"


# ================================================================ build
def build():
    b = Band()
    X = {k: MK(k) for k in ("S_2", "S_4b", "S_4c", "S_5", "S_6", "CUT1", "S_8", "S_9a", "S_9b", "S_10", "CUT2", "S_12", "S_13",
                            "S_14", "S_15", "MATCH1", "S_17a", "S_17b", "MATCH2", "CUT3", "S_18c", "S_19a", "S_19b")}
    END = T.DUR
    b.scenes = [("A", 0.0, X["S_2"], 0.45, 0.35), ("B", X["S_2"], X["S_4b"], 0.15, 0.25), ("A", X["S_4b"], X["S_6"], 0.35, 0.35),
                ("B", X["S_5"], X["S_6"], 0.35, 0.35), ("A", X["S_6"], X["CUT1"], 0.0, 0.03), ("B", X["CUT1"], X["S_8"], 0.2, 0.25),
                ("A", X["S_8"], X["S_9a"], 0.35, 0.3), ("B", X["S_9a"], X["S_9b"], 0.35, 0.3), ("A", X["S_9b"], X["S_10"], 0.3, 0.3),
                ("B", X["S_10"], X["CUT2"], 0.0, 0.03), ("A", X["CUT2"], X["S_12"], 0.35, 0.35),
                ("B", X["S_12"], X["S_15"], 0.35, 0.35), ("A", X["S_15"], X["MATCH1"], 0.5, 0.4), ("B", X["MATCH1"], MK("WHAT_E"), 0.1, 0.1),
                ("A", MK("WHAT_E") - 0.02, X["MATCH2"], 0.45, 0.4), ("B", X["MATCH2"], X["CUT3"], 0.0, 0.03),
                ("A", X["CUT3"], X["S_19a"], 0.5, 0.5), ("B", X["S_19a"], END, 0.0, 0.0)]
    gh, gd, gc, gs, gt, ga, ge, gl, gy = G["hook"], G["dare"], G["court"], G["sunset"], G["talk"], G["answer"], G["explain"], G["laugh"], G["today"]

    # ============ HOOK (A): the theme's first statement
    b.group = "A"
    s2 = X["S_2"]
    drone(b, 0.0, s2 + 0.3, 0.75, 0.02, 0.6, first=0.35)
    walk(b, gh, 0, " ".join(WALK.split()[:7]) + " .S:0.7", 1.0, 0.55)
    tabla_pat(b, gh, 0, "na. - na ti. na - dhi. na", 0.5, 0.36, t_end=MK("WAITED") - 0.03, loop=2)
    lead(b, "bansuri", seq(gh, 0, THEME_Q, 0.5, vel=0.8), 0.05, 0.9)
    b.cue(0.0, "HOOK (D Khamaj, 107 bpm): tanpura, Birbal's sly WALKING LINE (pizzicato), a light tabla, THE THEME on bansuri: P - m G R G m - P D n - D P")
    gliss(b, MK("TEN") - 0.34, ".P S R G m P D N S' R'", 0.032, 0.32)
    b.cue(MK("TEN") - 0.12, "'ten feet above': the pot slides in on a swarmandal glide up")
    wt = MK("WAITED")
    tabla_at(b, [(wt, "dhin", 1.25), (wt + gh.spb * 0.5, "na", 0.6)], 0.45)
    sant(b, wt + 0.02, S("P"), 0.42, 0.3, 2.0)
    b.cue(wt, "'and waited.': the sly cadence lands (tabla dhin, the walking line's low Sa, a santoor Pa)")

    # ============ DARE (B): the theme on sarangi over keherwa
    b.group = "B"
    s4b = X["S_4b"]
    drone(b, s2 - 0.3, s4b + 0.5, 0.8, 0.4, 0.8, first=0.6)
    dare_end = MK("POOR") - 0.05
    lead(b, "sarangi", clip(seq(gd, 0, THEME_Q[2:] + " " + THEME_A, 0.5, vel=0.8), MK("POOR") + 0.15) +
         at_notes([(MK("POOR"), s4b + 0.3 - MK("POOR"), ".P", 0.6, {"glide": 0.2})]), -0.05, 0.9)
    walk(b, gd, 0, WALK + " " + WALK2 + " .S", 1.0, 0.45, t_end=dare_end)
    kh = "dha ge na ti na ka dhi na"
    tabla_pat(b, gd, 0, kh, 0.5, 0.42, t_end=MK("ANYONE") - 0.02, loop=4)
    tabla_pat(b, gd, gd.beat(MK("ANYONE")) // 1 + 2, kh, 0.5, 0.4, t_end=dare_end, loop=3)
    b.cue(gd.t(0), "THE DARE (100 bpm): the theme on SARANGI over a keherwa tabla and the walking line")
    tabla_at(b, [(EVT("casket_land"), "ge", 0.8)], 0.45)
    gliss(b, MK("WINTER") - 0.05, "S' N D P m G R S", 0.05, 0.3, up=False, sa=SA + 12)
    b.cue(MK("WINTER"), "'winter': a cold swarmandal shiver down")
    sant_run(b, MK("GOLD") - 0.05, "S G P S' G' P'", 0.06, 0.5)
    b.cue(MK("GOLD"), "'a thousand gold coins': a santoor run up with the gold shimmer")
    cs = EVT("crowd_step")
    for k, m in enumerate(("G'", "R'", "S'")):
        pz(b, cs + 0.02 + 0.13 * k, S(m), 0.42, 0.25, 0.3)
    b.cue(cs, "'to anyone': the crowd steps back: a pizzicato tip-toe (G R S), the tabla holds its breath")
    pz(b, EVT("yelp") + 0.02, S("P'"), 0.4, 0.1, 0.25)
    b.cue(MK("POOR"), "'A poor man wades in.': the music thins: the sarangi drops to a low held Pa, the tabla and the walk stop")

    # ============ MIDNIGHT (A): ONE HELD NOTE
    b.group = "A"
    s4c, s5 = X["S_4c"], X["S_5"]
    lp5 = MK("LAMP5")
    s6 = X["S_6"]
    lead(b, "bansuri", [(s4b - 0.15, s4c + 0.1 - s4b, S("P"), 0.5, {}), (s4c + 0.1, W("tiny") - s4c - 0.1, S("D"), 0.5, {"glide": 0.35})] +
         at_notes([(W("tiny"), lp5 - W("tiny"), "D", 0.56), (lp5, W("faroff") - lp5, "S'", 0.62, {"glide": 0.12}),
                   (W("faroff"), W("palace") - W("faroff"), "R'", 0.58), (W("palace"), W("window") - W("palace"), "S'", 0.6),
                   (W("window"), s6 + 0.3 - W("window"), "S'", 0.55)]),
         0.0, 0.85, breath=0.16, vib_depth=9.0, vib_rate=4.2)
    b.cue(s4b, "MIDNIGHT: the band falls away to ONE HELD NOTE (bansuri Pa, breathy); the chattering teeth are the only rhythm")
    b.cue(s4c, "first light: the held note glides up a step (Pa -> Dha)")

    # ============ LAMP (B): the warm dot
    b.group = "B"
    drone(b, lp5 - 0.8, s6 + 0.4, 0.55, 0.8, 0.6, jaw=0.8)
    glk(b, lp5 - 0.03, S("P'"), 0.45, 0.35, 1.6)
    sant(b, lp5 - 0.02, S("P"), 0.4, 0.35, 2.0)
    b.cue(lp5, "'one tiny LAMP': a glock + santoor ting for the warm dot; the held note blooms: D -> S' (lamp) -> R' -> S' (window)")

    # ============ POUNCE (A)
    b.group = "A"
    cut1 = X["CUT1"]
    t0 = W("court", 1)
    for k, tok in enumerate((".P", ".d", ".D", ".n")):
        pz(b, t0 - 0.25 + 0.17 * k, I.sw(tok, SA), 0.5 + 0.05 * k, -0.1, 0.25)
    po = MK("POUNCES")
    tabla_at(b, [(po + 0.05 + 0.09 * k, ("ti", "re", "ki", "ta", "ti", "re", "ki", "ta")[k], 0.55 + 0.05 * k) for k in range(8)], 0.45)
    ah = MK("AHA")
    tabla_at(b, [(ah - 0.01, "dha", 1.4)], 0.55)
    pz(b, ah - 0.01, S(".S"), 0.7, -0.05, 0.6)
    lead(b, "sarangi", at_notes([(ah - 0.02, 0.3, "S'", 0.8, {"bend": (-1.0, 0.06)})]), 0.1, 0.8)
    b.cue(t0 - 0.25, "'the court pounces': a creeping pizzicato (.P .d .D .n), a tabla 'tirakita' run, a STAB on 'Aha!'")
    for w_, m in (("That", "G"), ("lamp", "R"), ("warm", "S")):
        pz(b, W(w_, 1 if w_ != "lamp" else 2), S(m), 0.42, 0.15, 0.4)
    ng = MK("NOGOLD")
    t_cl = EVT("lid_shut6") + 0.1
    lead(b, "sarangi", at_notes([(t_cl, 0.22, "P", 0.65), (t_cl + 0.22, cut1 - t_cl - 0.2, ".P", 0.55, {"glide": 0.4})]), 0.1, 0.8)
    b.gates.append((EVT("lid_shut6") - 0.03, EVT("lid_shut6") + 0.1, 0.02))
    b.cue(ng, "'No gold.': the lid's CLACK in a hole, then the sarangi DEFLATES (a slide down Pa -> low Pa); cut with the picture")

    # ============ COURT (B): morning (7), until the crossfade to Birbal at home
    b.group = "B"
    s8, s9a, s9b, s10 = X["S_8"], X["S_9a"], X["S_9b"], X["S_10"]
    drone(b, cut1, s8 + 0.3, 0.6, 0.03, 0.4, jaw=0.8, first=0.4)
    q = "P G P S' P G R G"
    for bb in range(0, 6):
        for i, tok in enumerate(q.split()):
            t = gc.t(bb * 4 + i * 0.5)
            if t < MK("BIRBAL7") - 0.1 and not (MK("WEIRD") - 0.1 < t < MK("WEIRD") + 0.6):
                pz(b, t, S(tok), 0.34 if i % 2 else 0.42, 0.2, 0.3)
    tabla_pat(b, gc, 0, "na - ti. - na - dhi. -", 0.5, 0.32, t_end=MK("BIRBAL7") - 0.05, loop=3)
    b.cue(cut1, "THE COURT (98 bpm): a quirky staccato pizzicato (P G P S' P G R G) and a light tabla in the big hall")
    wd = MK("WEIRD")
    lead(b, "sarangi", at_notes([(wd - 0.03, 0.55, "M", 0.62, {"bend": (-1.2, 0.3)}), (wd + 0.55, 0.45, "P", 0.5, {"glide": 0.1})]), 0.15, 0.8)
    b.cue(wd, "'weird': a sarangi QUESTION BEND (the sharp 4th sliding up, then Pa): the plume curls into a question mark")
    bi = MK("BIRBAL7")
    lead(b, "bansuri", at_notes([(bi - 0.02, 0.14, "P", 0.7), (bi + 0.12, 0.14, "n", 0.72), (bi + 0.26, 0.14, "D", 0.68),
                                 (bi + 0.4, 0.3, "P", 0.65, {"shake": 25})]), 0.05, 0.85)
    b.cue(bi, "'Birbal,' (the empty cushion): BIRBAL'S LICK on bansuri: P n D P")
    mr = EVH("mess_run")
    mw1 = EVT("mess_stop")
    tabla_at(b, [(mr[0] - 0.1 + 0.07 * k, ("ti", "re", "ki", "ta")[k % 4], 0.5 + 0.03 * k) for k in range(int((mw1 - mr[0] + 0.1) / 0.07))], 0.45)
    tabla_at(b, [(mw1, "dha", 1.4)], 0.5)
    b.cue(mr[0] - 0.1, "the messenger bursts in: a tabla run under his steps, a 'dha!' as he stops dead and salutes")

    # ============ HOME (A): 8, Birbal at home, his reply in his own sly theme
    b.group = "A"
    il = MK("ILL")
    drone(b, s8 - 0.3, s9a + 0.4, 0.55, 0.4, 0.5, jaw=0.8)
    gm = T.Grid("home", T.At(il, "I'll"), spb=0.5)
    lead(b, "bansuri", clip(seq(gm, 0.5, "P - m G R G m -", 0.5, vel=0.55), EVT("twig8_land") - 0.02) +
         [(EVT("twig8_land"), s9a + 0.25 - EVT("twig8_land"), S("P"), 0.5, {"glide": 0.08})], 0.05, 0.75)
    walk(b, gm, 0, ".S .G .P .n", 1.0, 0.36, t_end=s9a - 0.05)
    sant(b, EVT("twig8_land"), S("P'"), 0.32, 0.3, 1.4)
    b.cue(s8, "BIRBAL AT HOME (crossfade): 'I'll come when my khichdi is cooked.': HIS theme's first phrase on bansuri over the walking line, unhurried; a santoor Pa as the twig lands on 'cooked'")

    # ============ NOON (B): the motif again, slower and lower (lazy, sleepy)
    b.group = "B"
    gliss(b, max(s9a - 0.3, W("cooked", 1, 0.03, "e")), "S R G P D S'", 0.05, 0.3)
    drone(b, s9a - 0.2, s9b + 0.4, 0.6, 0.3, 0.6, jaw=0.7)
    gn = T.Grid("noon", T.At(s9a + 0.15, "noon"), spb=0.42)
    lead(b, "sarangi", clip(at_notes([(gn.t(0), 0.4, "P", 0.55), (gn.t(1), 0.4, "m", 0.52), (gn.t(2), 0.4, "G", 0.5),
                                      (W("cooking", 2), 0.6, "G", 0.55), (W("cooking", 2) + 0.18, 0.5, "R", 0.5, {"glide": 0.25})], transpose=-12), s9b + 0.3), 0.0, 0.85)
    for k in range(3):
        if gn.t(k * 2) < s9b:
            pz(b, gn.t(k * 2), S(".S" if k % 2 == 0 else ".P", SAB), 0.33, -0.1, 0.6)
    tabla_at(b, [(gn.t(0), "dha", 0.75), (gn.t(2), "na", 0.55)], 0.33)
    b.cue(s9a, "NOON (time dissolve): a swarmandal glide; the motif again, slower and an octave lower on sarangi (lazy); a sigh on 'still cooking'")

    # ============ SUNSET (A): slower still, lower still: one note a beat, a last sigh
    b.group = "A"
    gliss(b, s9b - 0.3, "S' D P G R S", 0.06, 0.26, up=False)
    drone(b, s9b - 0.2, s10 + 0.35, 0.55, 0.3, 0.4, jaw=0.6)
    gw = T.Grid("tired", T.At(s9b + 0.15, "sunset"), spb=0.66)
    for k, tok in enumerate((".S", ".P", ".n", ".D")):
        if gw.t(k) < s10 - 0.1:
            pz(b, gw.t(k), I.sw(tok, SAB), 0.3 - 0.03 * k, -0.1, 0.8)
    lead(b, "sarangi", at_notes([(W("still", 3), 0.5, "R", 0.46), (W("cooking", 3), 0.7, "R", 0.43, {"glide": 0.05}),
                                 (W("cooking", 3) + 0.25, s10 + 0.3 - W("cooking", 3) - 0.25, ".P", 0.4, {"glide": 0.4})], transpose=-12), 0.0, 0.8)
    b.cue(s9b, "SUNSET (time dissolve): a glide down; one tired pizzicato note a beat (slower still); the last sigh sinks to low Pa")

    # ============ MOCK (B): 10, back in court: the mocking stir, the laughing, STOP on 'dal'
    b.group = "B"
    cut2 = X["CUT2"]
    drone(b, s10 - 0.2, cut2 + 0.02, 0.55, 0.3, 0.03, jaw=0.7)
    st0 = W("court", 3) - 0.05
    dal = MK("DAL")
    lg = EVT("laugh10")
    stir = "G m G R G m G R"
    stir_notes = []
    bb = gs.beat(st0)
    k = 0
    while gs.t(bb) < dal - 0.08:
        tok = stir.split()[k % 8]
        t = gs.t(bb)
        u = min(1, max(0, (t - st0) / (dal - st0)))
        pz(b, t, S(tok), 0.36 + 0.06 * u, 0.25, 0.25)
        if t < dal - 0.1:
            stir_notes.append((t, gs.spb * 0.25, S(tok), 0.5 + 0.1 * u, {}))
        bb += 0.25
        k += 1
    lead(b, "bansuri", stir_notes, 0.1, 0.65, breath=0.06)
    tabla_pat(b, gs, np.ceil(gs.beat(st0) * 2) / 2, "dha ge ti ra ki ta dha -", 0.5, 0.45, t_end=dal - 0.05, loop=4)
    b.cue(st0, "BACK IN COURT (crossfade), 'The court is delighted.': the MOCKING STIR: bansuri and pizzicato twirling in unison (G m G R), tabla 'dha ge tirakita'")
    lead(b, "sarangi", [(lg - 0.02 + 0.12 * j, 0.11, S(tok), 0.55, {}) for j, tok in enumerate("S' n S' n S' n".split())], 0.2, 0.6)
    b.cue(lg, "'India's cleverest man': they LAUGH (a sarangi 'ha-ha' S' n S' n), thighs slapped (SFX), the emperor's eye twitches")
    tabla_at(b, [(dal - 0.01, "dha", 1.5)], 0.55)
    pz(b, dal - 0.01, S(".S"), 0.75, 0.0, 0.5)
    b.gates.append((dal + 0.1, cut2, 0.03))
    b.cue(dal, "'dal.': one stab, then the music STOPS DEAD (he stands, the plume whips, the laughing stops)")

    # ============ MARCH (A): the emperor marches over
    b.group = "A"
    s12 = X["S_12"]
    mh = EVH("march")
    for k, t in enumerate(mh):
        tabla_at(b, [(t, "dha" if k % 2 == 0 else "ghe", 1.2)], 0.55)
        pz(b, t, I.sw(".S" if k % 2 == 0 else ".P", SAB), 0.6, -0.2, 0.4)
    lead(b, "sarangi", [(mh[0], (mh[1] - mh[0]) * 0.9, S(".S"), 0.65, {}), (mh[1], (mh[2] - mh[1]) * 0.9, S(".P"), 0.6, {}),
                        (mh[2], (mh[3] - mh[2]) * 0.9, S("S"), 0.68, {}), (mh[3], 0.25, S(".P"), 0.6, {})], -0.15, 0.7)
    b.cue(mh[0], "the emperor MARCHES in: a tabla 'dha' + a low pizzicato on every stomp, the sarangi stomping S P S P")
    th = MK("THIS")
    drone(b, W("finds") - 0.1, s12 + 0.5, 0.6, 0.3, 0.5)
    gliss(b, th - 0.15, ".P S R G P D N S' R' G'", 0.08, 0.32)
    lead(b, "sarangi", [(th - 0.05, s12 + 0.4 - th, S("M"), 0.55, {"bend": (-1.0, 0.6)})], 0.1, 0.75, vib_depth=26.0)
    b.cue(MK("AND11"), "he stops dead (silence); 'finds THIS.': the reveal: a slow swarmandal rise as the pot slides in, a held, puzzled sarangi sharp-4th")

    # ============ TALK (B): the insult, the cat, Birbal's walk, the outburst
    b.group = "B"
    s15 = X["S_15"]
    drone(b, s12 - 0.2, s15 + 0.4, 0.55, 0.3, 0.5)
    bz = MK("BIRBAL12")
    tabla_at(b, [(bz - 0.02, "dha", 1.3)], 0.5)
    pz(b, bz - 0.02, S(".S"), 0.65, -0.1, 0.5)
    lead(b, "sarangi", at_notes([(bz - 0.02, 0.22, "S'", 0.72), (W("cooking", 4) - 0.02, 0.3, "D", 0.55), (W("hiding") - 0.02, 0.25, "P", 0.5),
                                 (W("cat") - 0.03, 0.2, "m", 0.5)]), 0.15, 0.75)
    for w_ in (("Are", 1), ("cooking", 4), ("it", 1), ("hiding", 1), ("from", 1)):
        pz(b, W(*w_), S(".P" if w_[0] in ("cooking", "hiding") else ".S", SAB + 12), 0.36, -0.15, 0.3)
    b.cue(bz, "'Birbal!': a pompous scoff (tabla dha, sarangi S'), pizzicato under the insult; a HOLE for the cat's 'mrrp' after 'cat?'")
    walk(b, gt, 0, WALK + " .S", 1.0, 0.5, t_end=MK("NEVER") - 0.05)
    tabla_pat(b, gt, 0, "na - ti na na - dhi na", 0.5, 0.33, t_end=MK("NEVER") - 0.05, loop=2)
    gv = MK("GIVE")
    up_e = W("up", 1, 0.0, "e")
    lead(b, "bansuri", at_notes([(up_e, 0.08, "P", 0.62), (up_e + 0.08, 0.08, "n", 0.62), (up_e + 0.16, 0.09, "D", 0.6),
                                 (up_e + 0.25, MK("NEVER") - up_e - 0.3, "P", 0.45, {"shake": 15})]), 0.05, 0.85)
    b.cue(MK("BUT13"), "'But Birbal doesn't even look up.': BIRBAL'S WALKING LINE; 'Give it time.': his lick, lazy, on bansuri (P n D . P)")
    nv = MK("NEVER")
    tabla_at(b, [(nv - 0.02 + 0.06 * k, ("ti", "re", "ki", "ta", "ti", "re", "ki", "ta")[k], 0.6 + 0.05 * k) for k in range(8)] +
             [(W("there"), "dha", 1.4)], 0.5)
    lead(b, "sarangi", [(nv - 0.02 + 0.07 * k, 0.08, S(tok), 0.7, {}) for k, tok in enumerate("R G m P D n S'".split())] +
         [(nv + 0.5, W("there", 1, 0.0, "e") - nv - 0.5 + 0.15, S("S'"), 0.75, {"shake": 45})], 0.15, 0.8)
    b.cue(nv, "'It'll NEVER cook up there!': the OUTBURST: a sarangi run up to a shaking Sa', a tabla flurry, 'dha' on 'there'")

    # ============ ANSWER (A): the theme, calm
    b.group = "A"
    m1 = X["MATCH1"]
    drone(b, s15 - 0.2, m1 + 0.6, 0.65, 0.4, 0.6)
    lead(b, "bansuri", clip(seq(ga, 0, "P - m G R G m - P - - -", 0.5, vel=0.62), m1 + 0.6), 0.0, 0.85)
    sant(b, MK("LAMP15") - 0.02, S("P'"), 0.4, 0.35, 2.0)
    glk(b, MK("LAMP15") - 0.03, S("P'"), 0.35, 0.35, 1.6)
    gliss(b, m1 - 0.35, "S R G P D S'", 0.06, 0.25)
    b.cue(ga.t(0), "'Why not, Majesty?': THE THEME, calm, on bansuri; the same santoor + glock ting on 'your LAMP' (the warm dot); a glide into MATCH 1")

    # ============ FACT (B): the rhyme; the spark; the moon; NEAR-SILENCE before 'Wait, what?'
    b.group = "B"
    sp0, spd, mo = EVT("spark_leaves"), EVT("spark_dies"), EVT("moon_settles")
    lead(b, "bansuri", [(m1 - 0.1, spd + 0.3 - m1, S("P"), 0.45, {}), (spd + 0.06, 0.5, S("P") - 1, 0.35, {"glide": 0.3})],
         0.0, 0.8, breath=0.16, vib_depth=9.0, vib_rate=4.2)
    b.cue(m1, "MATCH 1: the midnight note returns (bansuri Pa): the rhyme in sound")
    fall = "S'' N' D' P' m' G' R' S' N D"
    toks = fall.split()
    for k, tok in enumerate(toks):
        t = sp0 + 0.05 + (spd - sp0 - 0.1) * k / (len(toks) - 1)
        sant(b, t, S(tok), 0.32 - 0.015 * k, 0.4 - 0.08 * k, 1.0)
    b.cue(sp0, "the spark leaves the lamp and drifts down the thread: santoor notes falling one by one; it dies on 'less' (the 'tss'), the held note sags")
    gliss(b, mo - 0.05, "S P S' P' S''", 0.12, 0.22, sa=SA + 12)
    lead(b, "bansuri", [(mo + 0.1, MK("MOON_E") - mo - 0.05, S("S''"), 0.32, {})], 0.1, 0.6, breath=0.2, vib_depth=6.0)
    b.cue(mo, "'the full moon': a high swarmandal shimmer, a soft high bansuri Sa")
    b.gates.append((MK("MOON_E") - 0.05, MK("WHAT_E") - 0.01, 0.12))
    b.cue(MK("MOON_E"), "NEAR-SILENCE: the music stops for a beat before 'Wait, what?'")

    # ============ EXPLAIN (A): full on 'bonfire', a quarter on 'Twice', one note on 'hundredth'
    b.group = "A"
    m2 = X["MATCH2"]
    we = MK("WHAT_E")
    for k in range(int((MK("BONFIRE") - we) / (ge.spb / 2))):
        t = ge.t(k * 0.5)
        pz(b, t, S((".S", ".P", "S", ".P")[k % 4], SAB + 12), 0.3 + 0.012 * k, 0.15, 0.25)
    tabla_pat(b, ge, 0, "ge. - - - na. - - -", 0.5, 0.35, t_end=MK("BONFIRE") - 0.05, loop=3)
    ht = MK("HEAT")
    drone(b, ht - 0.3, MK("TWICE") + 0.6, 0.6, 0.6, 0.6)
    lead(b, "sarangi", [(ht, MK("BONFIRE") - ht + 0.05, S(".S"), 0.45, {}), ], -0.1, 0.75)
    b.cue(we, "THE EXPLAINER (101 bpm): a light pizzicato pulse, a soft bayan; on 'heat' a warm low sarangi swells in")
    bf = MK("BONFIRE")
    tabla_at(b, [(bf - 0.02, "dha", 1.3)], 0.5)
    pz(b, bf - 0.02, S(".S", SAB), 0.7, -0.1, 1.0)
    sant_run(b, bf - 0.04, "S G P S' G'", 0.05, 0.5)
    lead(b, "sarangi", [(bf - 0.02, MK("TWICE") - bf + 0.1, S("G"), 0.7, {})], -0.1, 0.8)
    lead(b, "bansuri", [(bf - 0.02, MK("TWICE") - bf + 0.1, S("P'") - 12, 0.7, {})], 0.1, 0.85)
    b.cue(bf, "'bonfire?': the FULL warm chord (sarangi, bansuri, santoor, pizzicato, tabla, tanpura)")
    tw, qu = MK("TWICE"), MK("QUARTER")
    lead(b, "bansuri", at_notes([(tw + 0.05, 0.6, "P", 0.45), (tw + 0.75, 0.5, "G", 0.42), (qu - 0.02, 0.35, "R", 0.4), (qu + 0.3, 0.6, "S", 0.38)]), 0.1, 0.75)
    pz(b, tw + 0.05, S(".S", SAB), 0.4, -0.1, 0.6)
    sant(b, qu - 0.02, S("G"), 0.35, 0.3, 1.2)
    b.cue(tw, "'Twice as far': a QUARTER of the band (a soft bansuri, one pizzicato); 'quarter': two small santoor notes")
    hd = MK("HUNDREDTH")
    glk(b, hd + 0.02, S("S''"), 0.3, 0.3, 1.4)
    b.cue(MK("TEN17"), "'Ten times as far': the band is gone; 'a HUNDREDTH': ONE tiny glock note (with the spark's 'tss')")
    gliss(b, m2 - 0.35, "S R G P D S'", 0.06, 0.22)

    # ============ LOOK (B): the slow question
    b.group = "B"
    cut3 = X["CUT3"]
    drone(b, m2 - 0.2, cut3 + 0.02, 0.6, 0.4, 0.03, jaw=0.8)
    lk = MK("LOOKS")
    pe = W("pot", 2, 0.0, "e")
    lead(b, "sarangi", [(lk - 0.05, pe - lk + 0.05, S("P"), 0.45, {}), (pe, cut3 - pe + 0.05, S("D"), 0.5, {"glide": 0.25})], 0.1, 0.8)
    for t in (m2 + 0.2, W("looks") + 0.02, pe + 0.02):
        if t < cut3 - 0.05:
            pz(b, t, I.sw(".S", SAB + 12), 0.33, -0.15, 0.3)
    b.cue(m2, "'Akbar looks at the pot.': a slow question (sarangi Pa -> Dha), a pizzicato tick-tock of thinking")

    # ============ LAUGH (A): THE THEME BURSTS
    b.group = "A"
    s19a = X["S_19a"]
    for k in range(2):
        pz(b, cut3 + 0.06 + 0.6 * k, I.sw(".S" if k % 2 == 0 else ".P", SAB + 12), 0.32, -0.15, 0.3)
    drone(b, cut3, s19a + 0.6, 0.7, 0.03, 0.6)
    t2 = MK("THEN2")
    sant_run(b, t2 - 0.12, ".P S R G m P D N", 0.035, 0.42)
    tabla_at(b, [(t2 - 0.02 + 0.06 * k, ("ti", "re", "ki", "ta")[k], 0.6 + 0.08 * k) for k in range(4)], 0.5)
    la = MK("LAUGHS")
    lead(b, "bansuri", seq(gl, 0, "S' n D P m G R G m P D n S' - - - - -", 0.25, vel=0.8), 0.05, 0.95)
    lead(b, "sarangi", [(gl.t(0), gl.spb * 2, S("S"), 0.62, {}), (gl.t(2), gl.spb, S("G"), 0.6, {}), (gl.t(3), gl.spb * 1.4, S("P"), 0.66, {})], -0.15, 0.8)
    walk(b, gl, 0, ".S .G .P .n", 1.0, 0.55)
    sant_run(b, la - 0.03, "S G P S'", 0.05, 0.45)
    tabla_pat(b, gl, 0, "dha! ge na ti na ka dhi na", 0.5, 0.55, t_end=gl.t(3.0))

    b.cue(la, "'laughs': THE THEME BURSTS: a bansuri run down and back up to Sa' on 'coin' (S' n D P m G R G m P D n S'), sarangi, the walking line, keherwa")
    ce = MK("COIN_E")
    tihai = [ce + 0.08 + 0.23 * k for k in range(3)]
    tabla_at(b, [(t, "dha", 1.25 if k == 2 else 1.0) for k, t in enumerate(tihai)], 0.55)
    pz(b, tihai[-1], S(".S", SAB), 0.65, -0.1, 0.8)
    lead(b, "bansuri", [(tihai[-1], 0.6, S("S'"), 0.6, {"shake": 20})], 0.05, 0.7)
    b.cue(tihai[0], "the gap after 'coin.': a TABLA TIHAI (dha - dha - dha) lands with the bansuri's Sa'")

    # ============ TODAY (B): 'And to this day' softly, then today; the button
    b.group = "B"
    s19b = X["S_19b"]
    a19 = MK("AND19")
    drone(b, s19a - 0.1, END, 0.6, 0.5, 0.05, jaw=0.7)
    lead(b, "bansuri", at_notes([(a19 - 0.02, 0.3, "P", 0.5), (W("this", 2), 0.2, "m", 0.48), (W("day"), 0.45, "G", 0.48),
                                 (W("day") + 0.4, s19b - W("day") - 0.25, "R", 0.42, {"glide": 0.2})]), 0.05, 0.8)
    b.cue(a19, "'And to this day,': the theme's first notes, softly, on bansuri")
    gliss(b, s19b - 0.35, "S R G m P D N S'", 0.07, 0.3)
    b.cue(s19b, "TODAY (time dissolve): a swarmandal glide; the same theme, a light tabla, the walking line toward 'khichdi'")
    last, last_e = MK("LAST"), MK("LAST_E")
    walk(b, gy, 0, ".S .G .P .n .D .P", 1.0, 0.45, t_end=last - 0.05)
    tabla_pat(b, gy, 0, "dha. - na ti na - dhi. na", 0.5, 0.36, t_end=last - 0.08, loop=3)
    lead(b, "bansuri", clip(seq(gy, 0.5, "m - P D n - D P - m G R G - - -", 0.5, vel=0.55), last - 0.03), 0.05, 0.8)
    b.cue(gy.t(0), "today: the theme on bansuri over the walking line; the music dips for each of the neighbour's cooker whistles (SFX)")
    tabla_at(b, [(last_e + 0.01, "dha", 1.2)], 0.5)
    pz(b, last_e + 0.01, S(".S", SAB), 0.65, -0.1, 0.7)
    lead(b, "bansuri", [(last_e + 0.02, END - last_e - 0.02, S("S'"), 0.55, {})], 0.05, 0.7)
    manj(b, last_e + 0.02, 0.32)
    b.cue(last_e, "after 'khichdi?': THE BUTTON (tabla dha, the walking line's low Sa, a bansuri Sa', a manjira ting) with a soft tail into the loop")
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
