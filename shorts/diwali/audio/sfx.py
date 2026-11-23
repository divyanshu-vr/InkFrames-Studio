# Every sound effect + the quiet ambience beds of the Diwali short, built from the word-anchored event table in
# timeline.py and rendered into one stereo SFX stem. Levels follow the user's standard mix: each EVENT has a "naive"
# level (LU relative to the voice stem, measured as the event's max momentary loudness) and is placed SFX_DB = -6 dB
# under it; ambience BEDS (integrated loudness) are not reduced. Each cue sends to one of four reverb spaces.
import zlib
import numpy as np
from dsp import (SR, ns, tt, rng, dbg, lp, hp, bp, peq, shelf, pan, st, place, fades, widen, make_ir, convolve_st,
                 momentary_max, integrated, colored, smooth_noise)
import sfx_gen as G
import instruments as I
import timeline as T

N = T.TOTAL * T.SPF
SFX_DB = -6.0
SPACES = {"night": (1.2, 77, 1.6), "temple": (2.6, 78, 1.3), "open": (0.7, 79, 1.8), "sky": (2.2, 80, 1.2)}


class Cue:
    def __init__(self, t, name, desc, gen, naive, kind="event", p=0.0, extra=0.0, lpf=None, send=0.12, space="night",
                 anchor=None, cut=None):
        self.t, self.name, self.desc, self.gen, self.naive = t, name, desc, gen, naive
        self.kind, self.p, self.extra, self.lpf, self.send, self.space, self.cut = kind, p, extra, lpf, send, space, cut
        self.anchor = anchor
        self.applied = naive + (SFX_DB if kind == "event" else 0.0) + extra
        self.measured = None


def _seed(name, k=0):
    return rng(zlib.crc32(f"{name}:{k}".encode()))


def cues():
    E = T.EV
    C = []
    add = C.append

    def ev(name, naive, gen, **kw):
        e = E[name]
        add(Cue(e.at.t, name, e.desc, gen, naive, anchor=f"{e.at!r}" + (f" -> {e.to!r}" if e.to is not None else ""), **kw))

    span = lambda name: E[name].to.t - E[name].at.t

    # ---------------- ambience beds (quiet; not reduced by the -6 dB event rule)
    def bed(name, a, b, desc, level, fn, space="night"):
        dur = b.t - a.t
        add(Cue(a.t, name, desc, lambda: (fades(fn(dur, _seed(name)), 0.5, 0.6), 0.0), level, "bed", send=0.0, space=space,
                anchor=f"{a!r} -> {b!r}"))

    def night(dur, r, crick=0.7, crowd=0.0):
        n = ns(dur)
        x = G.breeze(dur, r, 0.35, 0.12, 600)
        x += widen(G.crickets(dur, r, 4) * 0.012 * crick, r, 9, 1.0)
        if crowd:
            m = np.zeros((2, n))
            for v in range(6):
                y = G.babble(dur, r, r.uniform(100, 230), r.uniform(0.95, 1.2), r.uniform(3.6, 4.6), 0.6, fmax=2600)
                m += pan(lp(y, 1800, 1) * r.uniform(0.3, 0.8), r.uniform(-0.9, 0.9))
            x += m * crowd
        return x

    def ghats(dur, r):
        n = ns(dur)
        x = night(dur, r, 0.4, 0.05)
        x += st(bp(colored(n, r, 0.8), 180, 1500, 1) * 0.35 * (0.7 + 0.3 * smooth_noise(n, r, 0.4)))
        x += widen(G.bubbles(dur, r, 6, 400, 1800, (0.006, 0.02)) * 0.3, r, 9, 1.0)
        return x

    def pond(dur, r):
        n = ns(dur)
        x = night(dur, r, 0.6, 0.0) * 0.8
        x += widen(G.bubbles(dur, r, 3, 500, 2000, (0.006, 0.02)) * 0.25, r, 9, 1.0)
        return x

    S_ = T.SEC
    bed("amb_courtyard", T.START, T.FLASH, "courtyard at night: soft air, crickets (hook)", -33, lambda d, r: night(d, r, 0.8))
    bed("amb_ghats", T.FLASH, S_["goa"][1], "Saryu ghats: river lapping, distant festive murmur (Ayodhya)", -30, ghats)
    bed("amb_twist", T.SCRATCH, T.JAIN, "courtyard night after the scratch: crickets only (near-silence)", -34, lambda d, r: night(d, r, 1.0))
    bed("amb_pond", T.JAIN, T.SIKH, "Jal Mandir lotus pond at night: water, crickets", -32, pond, "temple")
    bed("amb_finale", T.CALL, T.END, "courtyard night + distant celebrating town (callback)", -32, lambda d, r: night(d, r, 0.5, 0.06))

    # ---------------- HOOK
    ev("bell_open", -6, lambda: (G.bell_open(_seed("bell")), 0.0), send=0.22, space="temple")
    ev("pullback", -14, lambda: (G.pullback(span("pullback"), _seed("pull")), 0.0), send=0.1)
    step = E["plinks5"].kw["step"] / T.FPS
    ev("plinks5", -7, lambda: (G.plinks5(_seed("p5"), step), 0.0), send=0.15)
    fl = E["flash_whoosh"]
    add(Cue(fl.to.t, "flash_whoosh", fl.desc, lambda: G.flash_whoosh(_seed("flash"), max(fl.to.t - fl.at.t, 0.35)), -8,
            send=0.2, anchor=f"{fl.at!r} -> {fl.to!r}"))
    # ---------------- AYODHYA
    ev("vimana", -12, lambda: (G.vimana(span("vimana"), _seed("vim")), 0.0), send=0.3, space="sky")
    ev("crowd_cheer", -14, lambda: (G.crowd_cheer(span("crowd_cheer"), _seed("crowd")), 0.0), lpf=4000, send=0.3)
    ev("lamp_cascade", -12, lambda: (G.lamp_cascade(span("lamp_cascade"), _seed("lamps")), 0.0), send=0.2)
    ev("ignite_mass", -9, lambda: (G.ignite_mass(span("ignite_mass"), _seed("mass")), 0.0), send=0.25, space="sky")
    ev("firework_record", -5, lambda: (G.firework(_seed("fw1"), 1.25, 0.1), 0.0), send=0.28, space="sky")
    ev("crackle_record", -18, lambda: (G.crackle(span("crackle_record"), _seed("cr1")), 0.0), send=0.25, space="sky")
    # ---------------- GOA
    e = E["dawn_birds"]
    add(Cue(e.at.t, "dawn_birds", e.desc, lambda: (G.dawn_birds(span("dawn_birds"), _seed("birds")), 0.0), -26, "bed", send=0.15,
            space="open", anchor=f"{e.at!r} -> {e.to!r}"))
    ev("chakra", -7, lambda: G.chakra(_seed("chakra")), send=0.15, space="open")
    ev("impact_groan", -5, lambda: (G.impact_groan(_seed("groan")), 0.0), send=0.15, space="open")
    ev("kids_hammer", -13, lambda: (G.kids_hammer(span("kids_hammer"), _seed("kids")), 0.0), lpf=6000, send=0.2, space="open")
    ev("fire_whoosh", -5, lambda: (G.fire(span("fire_whoosh") + 0.3, _seed("fire")), 0.0), send=0.15, space="open")
    ev("rooster", -12, lambda: (G.rooster(_seed("rooster")), 0.0), lpf=5000, send=0.35, space="open", p=0.45)
    # ---------------- GUJARAT / OCEAN / BOOKS
    ev("coin_jingle", -18, lambda: (G.coin_jingle(span("coin_jingle"), _seed("coins")), 0.0), send=0.15)
    e = E["ocean"]
    add(Cue(e.at.t, "ocean", e.desc, lambda: (G.ocean(span("ocean"), _seed("ocean")), 0.0), -22, "bed", send=0.3, space="sky",
            anchor=f"{e.at!r} -> {e.to!r}"))
    ev("lotus", -11, lambda: G.lotus(_seed("lotus")), send=0.35, space="sky")
    ev("churn", -13, lambda: (G.churn(_seed("churn")), 0.0), send=0.25, space="sky")
    ev("puja_bell", -12, lambda: (G.puja_bell(_seed("puja")), 0.0), send=0.2, p=0.3)
    ev("book_thump", -8, lambda: (G.book_thump(_seed("book")), 0.0), send=0.1)
    ev("page_flip", -13, lambda: G.page_flip(_seed("page")), send=0.08)
    ev("sparkle_books", -15, lambda: (G.sparkle(span("sparkle_books"), _seed("spark")), 0.0), send=0.25)
    # ---------------- BALI
    ev("nagara", -5, lambda: (I.nagara(1.0, _seed("nagara"), f=70), 0.0), send=0.2, p=-0.15)
    ev("tiny_bell", -14, lambda: (G.tiny_bell(_seed("tiny")), 0.0), send=0.2, p=0.35)
    pl = E["plinks3"]
    ev("plinks3", -9, lambda: (G.plinks3(_seed("p3"), [0.0, (pl.f1 - pl.f) / 2 / T.FPS, (pl.f1 - pl.f) / T.FPS]), 0.0), send=0.15)
    ev("water_pour", -15, lambda: (G.water_pour(span("water_pour"), _seed("water")), 0.0), send=0.15)
    ev("ting_promise", -11, lambda: (G.ting(_seed("ting")), 0.0), send=0.25, p=0.2)
    ev("uhoh", -5, lambda: (G.uhoh(_seed("uhoh"), max(span("uhoh"), 0.25)), 0.0), send=0.12)
    mr = E["magic_rise"]
    add(Cue(mr.to.t, "magic_rise", mr.desc, lambda: G.magic_rise(mr.to.t - mr.at.t, _seed("rise")), -8, send=0.25, space="sky",
            anchor=f"{mr.at!r} -> {mr.to!r}"))
    ev("boom1", -3, lambda: (G.boom(_seed("boom1"), 1.0), 0.0), send=0.25, space="sky")
    ev("boom2", -5, lambda: (G.boom(_seed("boom2"), 1.05), 0.0), send=0.25, space="sky")
    e = E["boom2"]
    add(Cue(e.at.t, "cloud_whoosh", "cloud whoosh with boom 2 (the second stride parts the clouds)",
            lambda: G.cloud_whoosh(_seed("cloud")), -13, send=0.3, space="sky", anchor=f"{e.at!r}"))
    ev("bonk", -18, lambda: (G.bonk(_seed("bonk")), 0.0), send=0.12)
    ev("slide_whistle", -11, lambda: (G.slide_whistle(span("slide_whistle"), _seed("slide")), 0.0), send=0.15)
    # ---------------- DOORWAY / BENGAL / TWIST
    ev("aarti", -13, lambda: (G.aarti(span("aarti"), _seed("aarti")), 0.0), send=0.2)
    cn = E["conch"]
    kali_end = T.W("to [kali]", edge="e").t

    def conch_gen():
        """shankh: held back (-8 dB) under "to Kali", swelling to full right after the word, cut by the scratch"""
        x = I.conch(max(span("conch"), 0.4) + 0.3, _seed("conch"), midi=62)
        t = np.arange(len(x)) / SR + cn.at.t
        return x * np.interp(t, [cn.at.t, kali_end - 0.02, kali_end + 0.1], [0.4, 0.4, 1.0]), 0.0
    ev("conch", -7, conch_gen, send=0.3, space="night", p=0.2, cut=cn.to.t)
    ev("firework_kali", -12, lambda: (G.firework(_seed("fwk"), 0.9, 0.6), 0.0), send=0.3, space="sky", p=-0.3, cut=cn.to.t)
    ev("scratch", -4, lambda: (G.scratch(_seed("scratch")), 0.0), send=0.05)
    ev("arrivals", -15, lambda: (G.footsteps(span("arrivals"), _seed("arrive")), 0.0), send=0.15)
    # ---------------- JAIN
    ev("shimmer_up", -10, lambda: (G.shimmer_up(_seed("shup")), 0.0), send=0.35, space="temple")
    ev("shimmer_down", -16, lambda: (G.shimmer_down(span("shimmer_down"), _seed("shdn")), 0.0), send=0.35, space="temple")
    la = T.lamps18()
    ev("lamps18", -13, lambda: (G.lamps18(_seed("l18"), [(f - la[0]) / T.FPS for f in la]), 0.0), send=0.3, space="temple")
    # ---------------- SIKH
    ev("fw_distant1", -15, lambda: (G.firework(_seed("fwd1"), 0.7, 0.85, 1.2), 0.0), send=0.4, space="sky", p=-0.4)
    ev("fw_distant2", -16, lambda: (G.firework(_seed("fwd2"), 0.6, 0.9, 1.0), 0.0), send=0.4, space="sky", p=0.45)
    ev("gate_creak", -8, lambda: (G.gate_creak(_seed("gate")), 0.0), send=0.3, space="open")
    ev("chains", -15, lambda: (G.chains(span("chains"), _seed("chains")), 0.0), send=0.2, space="open")
    ev("cloth_swish", -13, lambda: G.cloth_swish(_seed("cloth")), send=0.1)
    ev("many_steps", -14, lambda: (G.many_steps(span("many_steps"), _seed("many")), 0.0), send=0.25, space="open")
    # ---------------- CALLBACK
    ev("fw_final1", -13, lambda: (G.firework(_seed("ff1"), 0.9, 0.45), 0.0), send=0.3, space="sky", p=-0.35)
    ev("fw_final2", -14, lambda: (G.firework(_seed("ff2"), 0.9, 0.5), 0.0), send=0.3, space="sky", p=0.4)
    ev("fw_final3", -5, lambda: (G.firework(_seed("ff3"), 1.3, 0.0, 1.2), 0.0), send=0.3, space="sky", p=0.0)
    return C


# ================================================================ render
def render(v_ref, on_event=None):
    """v_ref = integrated loudness of the voice stem (stereo). Returns (stereo stem, cue list with measured levels)."""
    C = cues()
    out = np.zeros((2, N), np.float32)
    sends = {k: np.zeros(N, np.float32) for k in SPACES}
    for c in C:
        x, anchor = c.gen()
        x = np.asarray(x, float)
        x = pan(x, c.p) if x.ndim == 1 else x
        if c.cut is not None:
            k = ns(c.cut - (c.t - anchor))
            if 0 < k < x.shape[1]:
                x = fades(x[:, :k], 0.0, 0.012)
        tgt = v_ref + c.applied
        cur = momentary_max(x) if c.kind == "event" else integrated(x)
        if np.isfinite(cur):
            x = x * dbg(tgt - cur)
        if c.lpf:
            x = lp(x, c.lpf, 1)
        c.measured = momentary_max(x) - v_ref if c.kind == "event" else integrated(x) - v_ref
        t0 = c.t - anchor
        place(out, x, t0)
        if on_event:
            on_event(c, x, t0)
        if c.send > 0:
            G._place_mono(sends[c.space], (c.send * x.mean(0)).astype(np.float32), t0)
    for k, (rt, sd, hf) in SPACES.items():
        if np.any(sends[k]):
            out += 0.6 * convolve_st(sends[k], make_ir(rt, sd, pre=0.012, hf=hf))
    out = hp(out, 28, 2)
    out = shelf(out, 8000, -2.5, "high")
    end = N - ns(0.12)
    out[:, end:] *= np.linspace(1, 0, N - end)[None, :] ** 2
    return out, C
