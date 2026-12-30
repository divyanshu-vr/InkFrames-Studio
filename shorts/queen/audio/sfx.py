# Every sound effect + the quiet ambience beds of "Queen's Khichdi", built from the word-anchored, picture-synced
# event table in timeline.py (names, anchors, events.json overrides) and rendered into one stereo SFX stem.
# Levels follow the user's standard mix: each EVENT has a "naive" level (LU relative to the voice stem, measured as the
# event's max momentary loudness) and is placed SFX_DB = -6 dB under it; ambience BEDS (integrated loudness) are not
# reduced. Each cue sends to one synthetic reverb space (yard, lake, night, hall, today, sky).
# Loud things never sit on a stressed word: the cat's 'mrrp' and the guard's 'phew' land just after their words, the
# boings and the 'tss' are short and sit under the -6 dB rule, and nothing louder than the beds touches 'khichdi?'.
import zlib
import numpy as np
from dsp import SR, ns, rng, dbg, lp, hp, shelf, pan, fades, make_ir, convolve_st, momentary_max, integrated, curve
import sfx_gen as G
import sfx_queen as Q
import timeline as T

N = T.N
SFX_DB = -6.0
SPACES = {"street": (0.55, 71, 1.7), "room": (0.6, 75, 1.6), "hall": (1.5, 74, 1.4)}


class Cue:
    def __init__(self, t, name, desc, gen, naive, kind="event", p=0.0, extra=0.0, lpf=None, send=0.12, space="yard",
                 anchor=None, cut=None):
        self.t, self.name, self.desc, self.gen, self.naive = t, name, desc, gen, naive
        self.kind, self.p, self.extra, self.lpf, self.send, self.space, self.cut = kind, p, extra, lpf, send, space, cut
        self.anchor = anchor
        self.applied = naive + (SFX_DB if kind == "event" else 0.0) + extra
        self.measured = None


def _seed(name, k=0):
    return rng(zlib.crc32(f"queen:{name}:{k}".encode()))


def anchor_txt(e):
    s = f"{e.at!r}" + (f" -> {e.to!r}" if e.to is not None else "")
    return s + (" [events.json]" if e.overridden else "")


def held(x, pts, anchor=0.0):
    """apply a gain envelope pts = [(t_rel_to_the_event, gain)] to a sound whose event time sits `anchor` s in"""
    x = np.asarray(x, float)
    n = x.shape[-1]
    g = curve(n, [(a + anchor, b) for a, b in pts])
    from scipy import ndimage
    g = ndimage.uniform_filter1d(g, ns(0.012), mode="nearest")
    return x * g[None, :] if x.ndim == 2 else x * g


def cues():
    E = T.EV
    C = []
    add = C.append

    def ev(name, naive, gen, kind="event", **kw):
        e = E[name]
        add(Cue(e.t, name, e.desc, gen, naive, kind, anchor=anchor_txt(e), **kw))

    def bed(name, level, fn, space, fin=0.5, fout=0.6, send=0.0, **kw):
        e = E[name]
        dur = max(e.dur, 0.2)
        add(Cue(e.t, name, e.desc, lambda: fades(fn(dur, _seed(name)), fin, fout), level, "bed", send=send, space=space,
                anchor=anchor_txt(e), **kw))

    span = lambda name: max(E[name].dur, 0.05)
    hits = lambda name: [x - E[name].times()[0] for x in E[name].times()]

    def multi(name, fn, tail=0.6):
        """one sound per hit time of a multi-hit event"""
        rel = hits(name)
        out = np.zeros((2, ns(max(rel) + tail)))
        for k, tm in enumerate(rel):
            G._put(out, fn(_seed(name, k), k), tm, 0.0)
        return out

    # ---------------- ambience
    bed("amb_street", -33, lambda d, r: Q.street(d, r, (3.4, 8.4)), "street", 0.3, 0.8, send=0.0)
    bed("crank_a", -36, lambda d, r: Q.crank(d, r), "room", 0.05, 0.2)
    bed("crank_b", -36, lambda d, r: Q.crank(d, r, 8.5), "room", 0.05, 0.2)
    bed("kettle", -38, lambda d, r: Q.steam(d, r), "room", 0.6, 0.6, send=0.08)
    bed("amb_hall", -33, lambda d, r: 0.5 * G.murmur(d, r, 9, 0.0, 1400, 1.0) + Q.projector(d, r) * 0.35, "hall", 0.4, 0.04, send=0.25)
    bed("footlights", -40, lambda d, r: G.fizz(d, r, 0.5), "hall", 0.1, 0.3, send=0.1)

    # ---------------- 1 HOOK
    ev("razor", -12, lambda: Q.razor_shing(_seed("razor")), space="room", send=0.12, p=0.1)
    ev("mous_hook", -22, lambda: Q.mous_pop(_seed("mh")), space="room", send=0.15, p=0.25)
    ev("iris1", -17, lambda: Q.iris_whup(_seed("iris1")), space="room", send=0.1)
    # ---------------- 4 SHUTTERS
    ev("shutters", -10, lambda: multi("shutters", lambda r, k: Q.clapper(r, 1.0 - 0.08 * (k % 3)), 0.4), space="room", send=0.1, p=0.0)
    # ---------------- 5-9
    ev("door", -13, lambda: Q.door_shut(_seed("door")), space="room", send=0.15, p=0.2)
    ev("tin_lid", -22, lambda: G.lid_clack(_seed("tin"), 0.1), space="room", send=0.08, p=-0.2)
    ev("coins", -21, lambda: multi("coins", lambda r, k: G.coin(r, "silver") * (0.8 + 0.2 * (k % 2)), 0.5), space="room", send=0.12, p=0.15)
    # ---------------- 12-13
    ev("cup_set", -19, lambda: G.teacup(_seed("cup")), space="room", send=0.08, p=-0.2)
    ev("cups_stack", -19, lambda: multi("cups_stack", lambda r, k: G.teacup(r) * 0.9, 0.5), space="room", send=0.08, p=0.1)
    ev("swipe", -14, lambda: Q.razor_shing(_seed("swipe")), space="room", send=0.12, p=-0.1)
    ev("mous_pop", -23, lambda: Q.mous_pop(_seed("mpop")), space="room", send=0.15, p=0.2)
    ev("gasp", -22, lambda: Q.gasp(_seed("gasp")), space="hall", send=0.3, p=0.0)
    ev("claps_hit", -20, lambda: G.applause(1.2, _seed("claps"), 24), space="hall", send=0.3)
    # ---------------- 14-15 THE HALL (nothing across the cough)
    ev("amb_hall2", -26, lambda: Q.splutter(_seed("spl")), space="hall", send=0.3)
    # ---------------- 16-18
    ev("strip", -23, lambda: multi("strip", lambda r, k: Q.filmstrip_ticks(r, [0.0, 0.08, 0.16]), 0.3), space="room", send=0.05)
    ev("flower", -22, lambda: G.land_thump(_seed("flower")), space="hall", send=0.2, p=0.0)
    ev("roller", -24, lambda: G.rattle(0.9, _seed("roller"), 44, None, False), space="hall", send=0.2)
    # ---------------- 19-20
    ev("beep", -23, lambda: Q.beep(_seed("beep")), space="room", send=0.04, p=0.4)
    ev("claps19", -22, lambda: Q.school_clap(_seed("c19"), 8, 1.4), space="room", send=0.12)
    ev("steps", -26, lambda: G.footsteps(span("steps"), _seed("steps"), walkers=((2.2, 0.1, 0.8),), surface="stone"), space="room", send=0.05)
    ev("swish", -25, lambda: G.cloth_swish(_seed("swish")), space="room", send=0.05, p=-0.2)
    ev("yank", -26, lambda: G.pullback(0.3, _seed("yank")), space="room", send=0.05, p=0.2)
    ev("bubble_pop", -21, lambda: Q.mous_pop(_seed("bpop")), space="room", send=0.12, p=0.1)
    ev("knee", -25, lambda: G.land_thump(_seed("knee")), space="room", send=0.05)
    ev("thumps", -27, lambda: multi("thumps", lambda r, k: G.land_thump(r) * (0.8 + 0.1 * k), 0.4), space="hall", send=0.1, p=0.3)
    ev("iris2", -17, lambda: Q.iris_whup(_seed("iris2")), space="room", send=0.1)

    # multi-hit cues sit at their first hit
    for c in C:
        if E[c.name].kw.get("times"):
            c.t = E[c.name].times()[0]
    return C



def _hits(fn, rel, r, dur, arg, gain=(1.0,), p=0.0):
    """render fn(dur, r[, arg]) at each relative hit time (gains cycle); fn may return mono or stereo"""
    xs = []
    for k, tm in enumerate(rel):
        x = fn(dur, r, arg) if arg else fn(dur, r)
        xs.append((tm, np.asarray(x, float) * gain[k % len(gain)]))
    L = max(tm + x.shape[-1] / SR for tm, x in xs)
    out = np.zeros((2, ns(L) + 1))
    for tm, x in xs:
        G._put(out, x, tm, p)
    return out


# ================================================================ render
def render(v_ref, on_event=None):
    """v_ref = integrated loudness of the voice stem (stereo). Returns (stereo stem, cue list with measured levels)."""
    C = cues()
    out = np.zeros((2, N), np.float32)
    sends = {k: np.zeros(N, np.float32) for k in SPACES}
    for c in C:
        res = c.gen()
        x, anchor = res if isinstance(res, tuple) else (res, 0.0)
        x = np.asarray(x, float)
        if x.ndim == 1:
            x = pan(x, c.p)
        elif c.p:
            # a stereo sound placed as a whole: a balance toward c.p (the far side down, the near side kept)
            x = x * np.array([[min(1.0, 1.0 - c.p)], [min(1.0, 1.0 + c.p)]])
        if c.cut is not None:
            k = ns(c.cut - (c.t - anchor))
            if 0 < k < x.shape[1]:
                x = fades(x[:, :k], 0.0, 0.05)
        tgt = v_ref + c.applied
        cur = momentary_max(x) if c.kind == "event" else integrated(x)
        if np.isfinite(cur):
            x = x * dbg(tgt - cur)
        if c.lpf:
            x = lp(x, c.lpf, 1)
        c.measured = momentary_max(x) - v_ref if c.kind == "event" else integrated(x) - v_ref
        t0 = c.t - anchor
        G._put(out, x.astype(np.float32), t0)
        if on_event:
            on_event(c, x, t0)
        if c.send > 0:
            G._place_mono(sends[c.space], (c.send * x.mean(0)).astype(np.float32), t0)
    for k, (rt, sd, hf) in SPACES.items():
        if np.any(sends[k]):
            out += 0.6 * convolve_st(sends[k], make_ir(rt, sd, pre=0.012, hf=hf))
    out = hp(out, 28, 2)
    out = shelf(out, 8000, -2.0, "high")
    end = N - ns(0.06)
    out[:, end:] *= np.linspace(1, 0, N - end)[None, :] ** 2
    return out.astype(np.float32), C
