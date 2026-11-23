# Every sound effect + the quiet ambience beds of "Birbal's Khichdi", built from the word-anchored, picture-synced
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
import timeline as T

N = T.N
SFX_DB = -6.0
SPACES = {"yard": (0.55, 71, 1.7), "lake": (0.9, 72, 1.6), "night": (1.2, 73, 1.5), "hall": (1.5, 74, 1.4),
          "today": (0.6, 75, 1.6), "sky": (1.8, 76, 1.2)}


class Cue:
    def __init__(self, t, name, desc, gen, naive, kind="event", p=0.0, extra=0.0, lpf=None, send=0.12, space="yard",
                 anchor=None, cut=None):
        self.t, self.name, self.desc, self.gen, self.naive = t, name, desc, gen, naive
        self.kind, self.p, self.extra, self.lpf, self.send, self.space, self.cut = kind, p, extra, lpf, send, space, cut
        self.anchor = anchor
        self.applied = naive + (SFX_DB if kind == "event" else 0.0) + extra
        self.measured = None


def _seed(name, k=0):
    return rng(zlib.crc32(f"birbal:{name}:{k}".encode()))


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
    MK = T.mark

    # ---------------- ambience beds (integrated level vs the voice; not reduced by the -6 dB event rule)
    bed("amb_morning", -34, G.morning_air, "yard", 0.02, 0.4)
    bed("fire_twig1", -29, G.twig_fire, "yard", 0.02, 0.4, send=0.05)
    bed("amb_dusk", -30, G.dusk_air, "lake", 0.4, 0.4)
    bed("amb_night", -30, G.night_lake, "night", 0.4, 0.5)
    bed("bonfire1", -33, lambda d, r: G.bonfire(d, r, 0.8), "night", 0.4, 0.5, send=0.1, p=0.0)
    bed("dawn_birds", -36, G.first_light, "night", 0.5, 0.4)
    bed("amb_sunrise", -31, G.sunrise_air, "lake", 0.3, 0.03)
    bed("drips6", -36, lambda d, r: G.drips(d, r, 2.0), "lake", 0.05, 0.03)
    bed("amb_court7", -31, G.court_air, "hall", 0.02, 0.3)
    bed("murmur7", -31, lambda d, r: G.murmur(d, r, 8, 0.0, 1500, 1.0), "hall", 0.3, 0.3, send=0.3)
    bed("amb_home8", -34, G.morning_air, "yard", 0.3, 0.3)
    bed("fire_home", -29, G.twig_fire, "yard", 0.3, 0.3, send=0.05)
    bed("amb_noon9a", -33, G.winter_noon, "yard", 0.3, 0.3)
    bed("amb_eve9b", -33, G.evening_hush, "yard", 0.3, 0.3)
    bed("amb_court10", -31, G.court_air, "hall", 0.3, 0.03)
    bed("amb_blue", -32, G.blue_air, "yard", 0.02, 0.4)
    bed("fire_twig2", -29, G.twig_fire, "yard", 0.02, 0.4, send=0.05)
    bed("amb_night2", -30, G.night_lake, "night", 0.4, 0.4)
    bed("amb_blue2", -32, G.blue_air, "yard", 0.4, 0.6)
    bed("fire_twig3", -29, G.twig_fire, "yard", 0.4, 0.6, send=0.05)
    bed("guest_coins", -33, lambda d, r: G.coin_jingles(d, r, 1.1), "yard", 0.3, 0.4, send=0.08, p=0.35)
    bed("amb_today", -31, G.today_air, "today", 0.5, 0.05)
    bed("stove", -34, G.stove_hiss, "today", 0.5, 0.05)

    def bonfire2():
        """the guards' bonfire in 16 / 17a (the NIGHT master: low-centre), close and big in the tile view (17b)"""
        e = E["bonfire"]
        x = G.bonfire(span("bonfire"), _seed("bonfire2"), 1.0)
        tb = T.mark("S_17b") - e.t
        x = held(x, [(0, 0.0), (0.4, 0.6), (tb - 0.15, 0.6), (tb + 0.15, 1.0), (span("bonfire") - 0.4, 1.0), (span("bonfire"), 0.0)])
        return x
    ev("bonfire", -27, bonfire2, kind="bed", space="night", send=0.1)

    # ---------------- 1 HOOK
    ev("twig1_toss", -24, lambda: G.twig_flick(_seed("tw1t")), space="yard", send=0.05, p=0.1)
    ev("twig1_land", -10, lambda: G.twig_flare(_seed("tw1l")), space="yard", send=0.08, p=0.0)
    ev("pot_in", -20, lambda: G.rope_creak(0.9, _seed("pot"), 30, 48, 1.0), space="yard", send=0.15, p=0.05)
    ev("drum1", -24, lambda: G.finger_drums(_seed("drum1"), hits("drum1")), space="yard", send=0.03, p=0.15)

    # ---------------- 2-4a THE LAKE AT DUSK
    ev("casket_lower", -20, lambda: G.rope_creak(span("casket_lower") + 0.1, _seed("cklow"), 40, 70), space="lake", send=0.1, p=0.3)
    ev("casket_land", -10, lambda: G.casket_thud(_seed("ckland")), space="lake", send=0.15, p=0.3)
    ev("pole_drop", -17, lambda: G.pole_clatter(_seed("pole")), space="lake", send=0.15, p=0.35)
    ev("emp_walk3", -26, lambda: G.steps(_seed("ew3"), hits("emp_walk3"), "stone", (1.0, 0.8), 0.0, -0.1), space="lake", send=0.08)

    def lid3():
        out = np.zeros((2, ns(2.4)))
        G._put(out, G.lid_open(_seed("lid3o")) * 0.35, 0.0, 0.3)
        g, a = G.gold_shimmer(_seed("lid3g"), 1.5)
        G._put(out, g, 0.05)
        return out
    ev("lid_lift3", -12, lid3, space="lake", send=0.25, p=0.3)
    ev("crowd_step", -18, lambda: G.crowd_shuffle(_seed("crowdstep"), 10), space="lake", send=0.12, p=-0.35)
    ev("emp_stepdown", -24, lambda: G.steps(_seed("estep"), hits("emp_stepdown"), "wet", (1.0, 0.8)), space="lake", send=0.08, p=0.05)
    ev("dip_touch", -19, lambda: G.plip(_seed("plip")), space="lake", send=0.15, p=0.05)
    ev("yelp", -19, lambda: G.yelp(_seed("yelp")), space="lake", send=0.12, p=0.05)
    ev("plume_yelp", -13, lambda: G.spring_boing(_seed("boing1"), 215, 0.65, 11, 0.24, 0.22), space="lake", send=0.08, p=0.05)
    ev("emp_stepback", -25, lambda: G.steps(_seed("eback"), hits("emp_stepback"), "wet", (1.0, 0.8)), space="lake", send=0.08, p=0.0)
    ev("pm_breath", -21, lambda: G.breath_in(_seed("pmb"), 0.6), space="lake", send=0.05, p=-0.25)
    ev("pm_shawl", -23, lambda: G.cloth_flop(_seed("shawl")), space="lake", send=0.05, p=-0.25)
    ev("wade", -15, lambda: G.wade(_seed("wade"), hits("wade")), space="lake", send=0.15, p=-0.1)

    # ---------------- 4b-5 NIGHT
    ev("teeth_night", -11, lambda: G.teeth_chatter(_seed("teeth1"), hits("teeth_night")), space="night", send=0.12, p=-0.3)
    ev("guard_wakes", -21, lambda: G.snort(_seed("snort")), space="night", send=0.1, p=0.15)

    # ---------------- 6 SUNRISE
    ev("emp_flick6", -22, lambda: G.finger_flick(_seed("flick6")), space="lake", send=0.05, p=0.1)
    ev("lid_shut6", -4, lambda: G.lid_clack(_seed("clack"), 0.25), space="lake", send=0.2, p=0.2)

    # ---------------- 7-10 THE COURT
    ev("mess_pant", -21, lambda: G.pant(span("mess_pant"), _seed("mpant"), 2.4), space="hall", send=0.2, p=-0.3)
    ev("mess_run", -19, lambda: G.steps(_seed("mrun"), hits("mess_run"), "carpet", (0.8, 1.0, 0.9), -0.7, -0.35), space="hall", send=0.2)
    ev("mess_stop", -18, lambda: G.skid(_seed("skid")), space="hall", send=0.2, p=-0.3)
    ev("mess_salute", -24, lambda: G.cloth_swish(_seed("salute")), space="hall", send=0.12, p=-0.3)
    # 8-9b: Birbal at home
    ev("twig8_toss", -24, lambda: G.twig_flick(_seed("tw8t")), space="yard", send=0.05, p=0.1)
    ev("twig8_land", -10, lambda: G.twig_flare(_seed("tw8l")), space="yard", send=0.08, p=0.0)
    ev("fan9a", -22, lambda: G.fan_strokes(_seed("fan9a"), hits("fan9a"), 0.9), space="yard", send=0.04, p=0.2)
    # 10: back in court
    ev("drum_court", -23, lambda: G.finger_drums(_seed("drumc"), hits("drum_court")), space="hall", send=0.1, p=0.2)

    def court_laugh():
        """the rivals: giggles over the stirring mime, then (from 'India's') they laugh outright; dead stop on 'dal'"""
        e = E["giggle"]
        x = G.giggles_men(span("giggle") + 0.3, _seed("gig"), 4, stop=span("giggle"))
        lg = E["laugh10"].t - e.t
        lv = np.zeros_like(x)
        G._put(lv, G.laughs(max(0.3, span("giggle") - lg), _seed("laugh10")) * 1.6, lg)
        k = ns(span("giggle"))
        lv[:, k:] = 0.0
        return x + lv
    ev("giggle", -17, court_laugh, space="hall", send=0.25, p=0.2)
    ev("rival_slaps", -18, lambda: G.knee_slap(_seed("rslap"), hits("rival_slaps")), space="hall", send=0.2, p=0.15)
    ev("twitch", -17, lambda: _hits(lambda d, r: G.dink(r, 560), hits("twitch"), _seed("twitch"), 0.2, None, (1.0, 0.8, 0.9, 0.75)), space="hall", send=0.1, p=0.1)
    ev("emp_stand", -14, lambda: G.robe_whoosh(_seed("stand"), 1.2), space="hall", send=0.15, p=0.15)
    ev("plume_dal", -10, lambda: G.spring_boing(_seed("boing2"), 190, 0.75, 10, 0.3, 0.26), space="hall", send=0.12, p=0.15)

    # ---------------- 11-15 THE ARGUMENT
    def march():
        x = G.steps(_seed("march"), hits("march"), "stone", (0.8, 0.9, 1.0, 1.0), -0.7, -0.35, 1.3)
        return x
    ev("march", -16, march, space="yard", send=0.1)
    def stop11():
        out = np.zeros((2, ns(0.8)))
        G._put(out, G.stomp(_seed("stop11"), 1.2), 0.0, -0.3)
        G._put(out, G.sash_jangle(_seed("sash")) * 0.4, 0.02, -0.3)
        return out
    ev("march_stop", -14, stop11, space="yard", send=0.1)
    ev("fan_slow", -25, lambda: G.fan_strokes(_seed("fans"), hits("fan_slow"), 0.8), space="yard", send=0.04, p=0.2)
    ev("mrrp", -11, lambda: G.cat_mrrp(_seed("mrrp")), space="yard", send=0.08, p=-0.1)
    ev("twig13_toss", -24, lambda: G.twig_flick(_seed("tw13t")), space="yard", send=0.05, p=0.15)
    ev("twig13_land", -12, lambda: G.twig_flare(_seed("tw13l"), 0.8), space="yard", send=0.08, p=0.05)
    ev("fan3", -18, lambda: G.fan_strokes(_seed("fan3"), hits("fan3"), 1.0), space="yard", send=0.05, p=0.15)
    ev("arms_up14", -17, lambda: G.robe_whoosh(_seed("arms"), 0.9), space="yard", send=0.08, p=-0.2)
    ev("stamp14", -14, lambda: G.stomp(_seed("stamp"), 1.3), space="yard", send=0.1, p=-0.2)
    ev("plume14", -15, lambda: G.plume_vibrate(span("plume14"), _seed("vib")), space="yard", send=0.06)
    ev("fan_point", -24, lambda: G.fan_strokes(_seed("fpt"), hits("fan_point"), 0.7), space="yard", send=0.05, p=0.25)

    # ---------------- 16-17 THE EXPLANATION
    ev("spark_leaves", -21, lambda: G.spark_tick(_seed("sp0")), space="night", send=0.2, p=0.45)
    ev("spark_trail", -27, lambda: G.spark_trail(span("spark_trail"), _seed("trail")), space="night", send=0.2)
    ev("spark_dies", -12, lambda: G.tss(_seed("tss1")), space="night", send=0.1, p=-0.3)
    ev("moon_settles", -18, lambda: G.moon_shimmer(_seed("moon"), 1.3), space="sky", send=0.25, p=-0.1)
    ev("teeth_explain", -12, lambda: G.teeth_chatter(_seed("teeth2"), hits("teeth_explain")), space="night", send=0.12, p=-0.2)
    ev("ray_lean", -15, lambda: G.warm_whoosh(_seed("lean"), 1.1), space="night", send=0.1)
    ev("phew", -16, lambda: G.phew(_seed("phew")), space="night", send=0.1, p=0.3)
    ev("fan_flutter", -20, lambda: G.fan_strokes(_seed("flut"), hits("fan_flutter"), 1.0), space="night", send=0.05, p=0.3)
    ev("sigh", -21, lambda: G.content_sigh(_seed("sigh")), space="night", send=0.1, p=-0.3)
    ev("ray_spark0", -21, lambda: G.spark_tick(_seed("sp1")), space="night", send=0.15, p=0.0)
    ev("ray_spark_dies", -13, lambda: G.tss(_seed("tss2")), space="night", send=0.1, p=0.35)

    # ---------------- 18-19 THE PAYOFF
    ev("plume_wide", -12, lambda: G.spring_boing(_seed("boing3"), 240, 0.55, 12, 0.22, 0.2), space="yard", send=0.08, p=0.0)

    def laugh():
        """the belly laugh: it bursts in the first frames ('laughs'), then stays well under the narration"""
        e = E["laugh"]
        x = G.belly_laugh(span("laugh") + 0.4, _seed("laugh"))
        we = T.A("laughs", 1, 0, "e").t - e.t
        return held(x, [(0, 1.0), (0.12, 1.0), (0.2, 0.5), (we, 0.5), (span("laugh") + 0.4, 0.3)])
    ev("laugh", -12, laugh, space="yard", send=0.1, p=0.0)
    ev("knee_slap", -13, lambda: G.knee_slap(_seed("slap"), hits("knee_slap")), space="yard", send=0.08)

    def lid18():
        out = np.zeros((2, ns(2.2)))
        G._put(out, G.lid_open(_seed("lid18o")) * 0.35, 0.0, 0.0)
        g, a = G.gold_shimmer(_seed("lid18g"), 1.3)
        G._put(out, g, 0.05)
        return out
    ev("lid_lift18", -14, lid18, space="yard", send=0.2, p=0.0)
    ev("take", -16, lambda: G.take_casket(_seed("take")), space="yard", send=0.1, p=0.2)

    # ---------------- 19b TODAY
    ev("sip19", -21, lambda: G.slurp(_seed("slurp"), 0.55), space="today", send=0.05, p=0.25)
    ev("foot_tap", -25, lambda: _hits(lambda d, r: G.sandal_tap(r), hits("foot_tap"), _seed("tap"), 0.15, None, (1.0, 0.8, 0.9)), space="today", send=0.05, p=-0.35)
    ev("fan_today", -27, lambda: G.fan_strokes(_seed("fant"), hits("fan_today"), 0.8), space="today", send=0.04, p=0.25)
    ev("cooker", -9, lambda: G.far_cooker(_seed("cooker"), hits("cooker"), (0.3, 0.38, 0.42)), space="today", send=0.45, p=0.6,
       cut=T.mark("LAST") - 0.05)

    # ---------------- the transitions: soft air (never loud)
    ev("air_cut1", -22, lambda: G.air_puff(_seed("ac1")), space="sky", send=0.15)
    ev("air_cut2", -22, lambda: G.air_puff(_seed("ac2")), space="sky", send=0.15)
    ev("air_match1", -21, lambda: G.air_swell(_seed("am1"), 1.0), space="sky", send=0.2)
    ev("air_match2", -21, lambda: G.air_swell(_seed("am2"), 1.0), space="sky", send=0.2)
    ev("air_cut3", -22, lambda: G.air_puff(_seed("ac3"), 0.35), space="sky", send=0.15)

    # multi-hit cues sit at their first hit (events.json may move single hits)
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
