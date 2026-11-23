# Every sound effect + the quiet ambience beds of "The Sultan Who Minted His Own Problem", built from the word-anchored
# event table in timeline.py (names, anchors, events.json overrides) and rendered into one stereo SFX stem.
# Levels follow the user's standard mix: each EVENT has a "naive" level (LU relative to the voice stem, measured as
# the event's max momentary loudness) and is placed SFX_DB = -6 dB under it; ambience BEDS (integrated loudness)
# are not reduced. Each cue sends to one of five synthetic reverb spaces (hall, open village, room, fort, sky).
import zlib
import numpy as np
from dsp import SR, ns, rng, dbg, lp, hp, shelf, pan, fades, make_ir, convolve_st, momentary_max, integrated
import sfx_gen as G
import instruments as I
import timeline as T

N = T.N
SFX_DB = -6.0
SPACES = {"hall": (1.5, 71, 1.5), "open": (0.6, 72, 1.8), "room": (0.45, 73, 1.9), "fort": (0.9, 74, 1.6), "sky": (2.0, 75, 1.2)}


class Cue:
    def __init__(self, t, name, desc, gen, naive, kind="event", p=0.0, extra=0.0, lpf=None, send=0.12, space="hall",
                 anchor=None, cut=None):
        self.t, self.name, self.desc, self.gen, self.naive = t, name, desc, gen, naive
        self.kind, self.p, self.extra, self.lpf, self.send, self.space, self.cut = kind, p, extra, lpf, send, space, cut
        self.anchor = anchor
        self.applied = naive + (SFX_DB if kind == "event" else 0.0) + extra
        self.measured = None


def _seed(name, k=0):
    return rng(zlib.crc32(f"tughlaq:{name}:{k}".encode()))


def anchor_txt(e):
    s = f"{e.at!r}" + (f" -> {e.to!r}" if e.to is not None else "")
    return s + (" [events.json]" if e.overridden else "")


def cues():
    E = T.EV
    C = []
    add = C.append

    def ev(name, naive, gen, kind="event", **kw):
        e = E[name]
        add(Cue(e.t, name, e.desc, gen, naive, kind, anchor=anchor_txt(e), **kw))

    def bed(name, level, fn, space, fin=0.5, fout=0.6):
        e = E[name]
        dur = max(e.dur, 0.2)
        add(Cue(e.t, name, e.desc, lambda: fades(fn(dur, _seed(name)), fin, fout), level, "bed", send=0.0, space=space,
                anchor=anchor_txt(e)))

    span = lambda name: max(E[name].dur, 0.05)
    rel = lambda name, mk: T.mark(mk) - E[name].t
    hits = lambda name: [x - E[name].times()[0] for x in E[name].times()]
    gv, gl = T.grids()["village"], T.grids()["lunch"]

    # ---------------- ambience beds (quiet, integrated level vs the voice; not reduced by the -6 dB event rule)
    bed("amb_hall", -31, G.hall_air, "hall", 0.05, 0.5)
    bed("amb_sky", -30, G.wind_sky, "sky", 0.3, 0.4)
    bed("amb_village", -31, G.village_air, "open", 0.4, 0.6)
    bed("villagers", -29, lambda d, r: G.murmur(d, r, 10, 0.3, 2400, 1.0), "open", 0.5, 0.5)
    bed("amb_class", -32, G.room_tone, "room", 0.15, 0.3)
    bed("amb_fort", -32, G.fort_air, "fort", 0.3, 0.4)
    bed("queue_crowd", -27, G.queue_crowd, "fort", 0.3, 0.5)
    bed("evening_birds", -28, G.evening_birds, "fort", 0.4, 0.3)
    bed("amb_canteen", -31, G.canteen, "room", 0.2, 0.3)
    bed("amb_sunset", -33, G.sunset_wind, "fort", 0.3, 0.3)

    # ---------------- COURT
    ev("anvil_clang", -5, lambda: G.anvil_clang(_seed("clang")), space="hall", send=0.25)
    ev("anvil_clang2", -3, lambda: G.anvil_clang(_seed("clang2")), space="hall", send=0.25)
    ev("coin_pop", -12, lambda: G.whoosh_up(span("coin_pop"), _seed("pop0")), space="hall", send=0.2)
    ev("mint_far", -24, lambda: G.mint_far(_seed("mint"), hits("mint_far")), space="hall", send=0.35)
    ev("sizzle_snatch", -13, lambda: G.juggle_hot(span("sizzle_snatch"), _seed("snatch")), space="hall", send=0.1)
    ev("shimmer_silver", -8, lambda: G.shimmer_sweep(_seed("shim1"), 0.75, 98, False), space="hall", send=0.25)
    ev("wink_court", -16, lambda: G.sparkle_ting(_seed("winkc"), 101), space="hall", send=0.2, p=0.2)
    ev("hall_reveal", -14, lambda: G.pullback(span("hall_reveal"), _seed("reveal")), space="hall", send=0.2)
    ev("whisk", -22, lambda: G.whisk(span("whisk") if E["whisk"].to is not None else 3.5, _seed("whisk"), hits("whisk")), space="hall", send=0.15, p=0.4)
    ev("chest_creak", -10, lambda: (G.chest_creak(_seed("chest")), 0.64), space="hall", send=0.2)
    ev("three_coins", -9, lambda: G.coin_hops(_seed("coins3"), hits("three_coins"), [1, 1, 1, 0.4, 0.4, 0.4, 0.17, 0.17, 0.17]), space="hall", send=0.25)
    ev("moth", -15, lambda: G.moth(span("moth"), _seed("moth")), space="hall", send=0.1)
    ev("seal_slam", -4, lambda: G.seal_slam(_seed("seal")), space="hall", send=0.25)
    ev("swirls", -16, lambda: G.swirls(_seed("swirls")), space="hall", send=0.3)
    ev("coin_hop_catch", -14, lambda: G.coin_hop_catch(span("coin_hop_catch"), _seed("hopc")), space="hall", send=0.15)
    ev("decree_unroll", -13, lambda: G.paper_fling(span("decree_unroll"), _seed("decree")), space="hall", send=0.2)
    ev("decree_release", -15, lambda: G.paper_flap(_seed("dflap")), space="hall", send=0.15)
    ev("decree_land", -14, lambda: G.paper_land(_seed("dland")), space="hall", send=0.15)
    ev("decree_bumps", -11, lambda: G.rod_bumps(_seed("bumps"), hits("decree_bumps")), space="hall", send=0.25)

    def boomboom():
        e = E["nagara_boomboom"]
        gap = max(e.t1 - e.t, 0.15)
        out = np.zeros((2, ns(gap + 2.0)))
        G._put(out, I.nagara(0.85, _seed("boom1"), f=72, dur=1.6), 0.0, -0.15)
        G._put(out, I.nagara(1.0, _seed("boom2"), f=64, dur=1.8), gap, -0.1)
        return out
    ev("nagara_boomboom", -4, boomboom, space="hall", send=0.3)
    ev("shimmer_law", -11, lambda: G.shimmer_sweep(_seed("shim2"), 0.55, 98, False), space="hall", send=0.25)
    ev("court_hmm", -12, lambda: G.court_hmms(_seed("hmm"), hits("court_hmm")), space="hall", send=0.25)
    ev("toss", -10, lambda: G.toss_catch(span("toss"), _seed("toss")), space="hall", send=0.15)
    ev("pot_lift", -14, lambda: G.pot_bong(_seed("pot"), 440.0, 1.0, 1.4), space="hall", send=0.2, p=0.2)
    ev("pot_glint", -13, lambda: G.twin_ting(_seed("potg"), 93), space="hall", send=0.2)
    ev("flipback", -11, lambda: G.toss_catch(span("flipback"), _seed("flipb"), whip=False), space="hall", send=0.15)
    ev("servant_pots", -9, lambda: G.pots_tower(span("servant_pots"), _seed("pots")), space="hall", send=0.15)
    ev("weeble", -13, lambda: G.weeble(_seed("weeble"), hits("weeble")), space="hall", send=0.1)
    ev("hmph", -8, lambda: G.hmph(_seed("hmph")), space="hall", send=0.12, p=-0.1)
    ev("coin_flick", -8, lambda: G.coin_flick(_seed("flick")), space="hall", send=0.25)
    ev("whoosh_sky", -10, lambda: G.whoosh_up(span("whoosh_sky"), _seed("wsky")), space="sky", send=0.2)
    ev("x1_sky", -10, lambda: G.riser_gust(span("x1_sky"), rel("x1_sky", "X1"), _seed("x1")), space="sky", send=0.25)

    # ---------------- VILLAGE
    ev("coin_fall", -16, lambda: G.coin_fall(span("coin_fall"), _seed("fall")), space="sky", send=0.2)
    ev("coin_palm", -10, lambda: G.palm_catch(_seed("palm1")), space="open", send=0.1)
    ev("bite_tink", -11, lambda: G.bite(_seed("bite")), space="open", send=0.1)
    ev("wink", -15, lambda: G.sparkle_ting(_seed("wink"), 98), space="open", send=0.15)

    def hammer_gen():
        """doorway after doorway joins, every hammer ON the village music grid (beats / off-beats)"""
        e = E["hammers"]
        t0, t1 = e.t, e.t1
        b_end = gv.beat(t1)
        spec = [(0, 1.0, 0.0, G.SMITH_PITCH[0], -0.1, 1.0, True),
                (1, 1.0, 0.0, G.SMITH_PITCH[1], 0.45, 0.72, False),
                (2, 1.0, 0.5, G.SMITH_PITCH[2], -0.55, 0.62, False),
                (4, 2.0, 0.0, G.SMITH_PITCH[3], 0.7, 0.55, False),
                (6, 1.0, 0.5, G.SMITH_PITCH[4], -0.75, 0.42, False),
                (8, 2.0, 1.0, G.SMITH_PITCH[5], 0.8, 0.38, False)]
        b0 = np.ceil(gv.beat(t0) - 1e-6)
        fade = lambda tt_: float(np.interp(tt_, [T.A("Merchants", 1).t, t1], [1.0, 0.55]))
        out = np.zeros((2, ns(t1 - t0 + 1.0)))
        r = _seed("hammers")
        for first, step, ph, m, p, g, dbl in spec:
            ts, gs = [], []
            b = b0 + first + ph
            while b < b_end - 1e-6:
                tt_ = gv.t(b)
                ts.append(tt_ - t0)
                gs.append(fade(tt_))
                if dbl and (b - b0) % 2 == 0:
                    ts.append(gv.t(b + 0.25) - t0)
                    gs.append(fade(tt_) * 0.6)
                b += step
            bank = [G.smith_hit(r, G.F(m) * r.uniform(0.997, 1.003), 1.0, r.uniform(0.3, 0.7)) for _ in range(4)]
            for k, (tm, ga) in enumerate(sorted(zip(ts, gs))):
                G._put(out, bank[k % 4] * g * ga * r.uniform(0.85, 1.0), tm + r.normal(0, 0.003), p)
        return out
    ev("hammers", -9, hammer_gen, space="open", send=0.18)

    def bellows_gen():
        e = E["bellows"]
        bs = np.arange(np.ceil(gv.beat(e.t)) + 0.5, gv.beat(e.t1), 2.0)
        return G.bellows(_seed("bellows"), [gv.t(b) - e.t for b in bs] or [0.0])
    ev("bellows", -16, bellows_gen, space="open", send=0.1)
    ev("basket_pour", -10, lambda: G.basket_pour(span("basket_pour"), _seed("basket")), space="open", send=0.12, p=-0.2)
    ev("whip_horse", -13, lambda: G.whip(span("whip_horse"), _seed("whiph")), space="open", send=0.1)
    ev("sack_thud", -10, lambda: G.sack_thud(_seed("sack")), space="open", send=0.12, p=0.2)
    ev("horse_snort", -11, lambda: G.horse_snort(_seed("horse")), space="open", send=0.12, p=0.35)
    ev("hot_coin", -9, lambda: G.hot_coin(span("hot_coin"), _seed("hot")), space="open", send=0.1)
    ev("touchstone", -12, lambda: G.touchstone(span("touchstone"), _seed("touch"), max(3, int(round(span("touchstone") * 9)))), space="open", send=0.08, p=-0.15)
    ev("changer_bite", -11, lambda: G.bite(_seed("bite")), space="open", send=0.1, p=0.15)   # same seed: identical tink

    def shrug():
        r = _seed("shrug")
        out = np.zeros((2, ns(0.6)))
        G._put(out, G.whoosh(0.14, r, 0.05, 800, 3500, 0.8, 0.05, 0.2), 0.0, -0.1)
        G._put(out, G.whoosh(0.16, r, 0.06, 700, 3000, 0.8, 0.06, 0.2) * 0.7, 0.17, 0.1)
        return out
    ev("shrug", -16, shrug, space="open", send=0.05)
    ev("scale_gold", -8, lambda: G.scale_ting(_seed("gold")), space="open", send=0.2, p=0.1)
    ev("scale_creak", -14, lambda: G.scale_creak(span("scale_creak"), _seed("beam")), space="open", send=0.1)
    ev("scale_pour", -8, lambda: G.scale_pour(span("scale_pour"), _seed("pour")), space="open", send=0.15, p=0.15)
    # the crash lands ON "ones" (picture-locked): the transient hits, the avalanche body is pulled down 0.06 s later
    def crash():
        """the CLANG + avalanche lands on "ones": transient, held down under the word, a short swell of the burial in
        the gap after it, down again before "Wait" (all relative to the crash)"""
        c0 = E["scale_crash"].t
        w_end, w8 = T.A("ones", 1, 0.07, "e").t - c0, T.A("Wait", 1).t - c0
        pts = [(0, 1.0), (0.05, 1.0), (0.1, 0.28), (w_end, 0.28), (w_end + 0.04, 0.75), (w8 - 0.09, 0.6), (w8 - 0.03, 0.1), (1.4, 0.05)]
        return G.scale_crash(_seed("crash"), 0.1, pts, whump=min(0.29, w_end))
    ev("scale_crash", -3, crash, space="open", send=0.12)
    ev("head_pop", -8, lambda: G.head_pop(_seed("pop")), space="open", send=0.08)

    def slide_gaps():
        """coins sliding off his turban, placed in the gaps of 'Wait, what?' (picture: they start at the pop)"""
        e = E["coins_slide"]
        r = _seed("slide")
        w1e, w2s, w2e = T.A("Wait", 1, 0, "e").t, T.A("what", 1).t, T.A("what", 1, 0.0, "e").t
        slots = [w1e + 0.01, w1e + 0.05, w2e + 0.06, w2e + 0.12, w2e + 0.2, w2e + 0.31, w2e + 0.45]
        out = np.zeros((2, ns(span("coins_slide") + 1.0)))
        G._put(out, G.whoosh(0.2, r, 0.05, 1500, 6000, 0.8, 0.08, 0.3) * 0.25, 0.0)
        f = 4200.0
        for k, ts in enumerate(slots):
            G._put(out, G._n(G.coin(r, "copper", f0=f, dur=0.25, ring=0.5)) * (0.7 - 0.06 * k), ts - e.t, r.uniform(-0.4, 0.4))
            f *= 0.93
        return out
    ev("coins_slide", -15, slide_gaps, space="open", send=0.1)
    ev("snap_zoom", -14, lambda: G.snap_zip(_seed("snap")), space="open", send=0.05)
    ev("dig", -12, lambda: G.dig(_seed("dig")), space="open", send=0.1)
    ev("halo", -16, lambda: G.halo(span("halo"), _seed("halo")), space="sky", send=0.3)
    ev("shimmer_near", -11, lambda: G.shimmer_sweep(_seed("shim3"), 0.45, 93, False), space="open", send=0.2)
    ev("dull_fwip", -10, lambda: G.dull_fwip(_seed("dull")), space="open", send=0.1)
    ev("eye_push", -10, lambda: G.eye_push(span("eye_push"), _seed("eye")), space="sky", send=0.2)
    ev("x2_class", -14, lambda: G.sticker_spin(span("x2_class"), _seed("x2")), space="room", send=0.15)

    # ---------------- CLASSROOM
    ev("sticker_pat", -8, lambda: G.sticker_slap(_seed("sticker")), space="room", send=0.1)
    ev("paper_star", -17, lambda: G.crinkle(0.35, _seed("pstar"), 0.8), space="room", send=0.08)
    ev("fly_back", -13, lambda: G.flight_whoosh(span("fly_back"), _seed("flyb")), space="room", send=0.1)
    ev("kids_giggle", -18, lambda: G.giggles(span("kids_giggle"), _seed("giggle")), space="room", send=0.12)
    ev("scissors_shing", -7, lambda: G.shing(_seed("shing")), space="room", send=0.15, p=0.25)

    def snips():
        e = E["snip_chorus"]
        kid = [gl.t(b) - e.t for b in np.arange(np.ceil(gl.beat(e.t) * 2) / 2, gl.beat(e.t1), 0.5)]
        return G.snip_chorus(span("snip_chorus"), _seed("snips"), kid)
    ev("snip_chorus", -7, snips, space="room", send=0.1)
    ev("school_bell", -5, lambda: G.school_bell(span("school_bell"), _seed("bell"),
                                                (0.0, T.A("lunch", 1, 0.0, "e").t - E["school_bell"].t), -8.0),
       space="room", send=0.25, p=-0.3)
    ev("stars_throw", -10, lambda: G.flight_whoosh(span("stars_throw") + 0.3, _seed("throw"), 1.3), space="room", send=0.15)
    ev("fly_storm", -12, lambda: G.flight_whoosh(span("fly_storm"), _seed("storm"), 1.0), space="room", send=0.12)
    ev("sweat_drop", -16, lambda: G.plips(_seed("sweat"), hits("sweat_drop")), space="room", send=0.1, p=0.35)
    ev("x3_fort", -11, lambda: G.stars_to_coins(span("x3_fort"), rel("x3_fort", "X3"), _seed("x3")), space="fort", send=0.2)

    # ---------------- FORT
    ev("coin_rain", -11, lambda: G.coin_rain(span("coin_rain"), _seed("rain")), space="fort", send=0.2)
    ev("bonks", -9, lambda: G.bonks(_seed("bonks"), hits("bonks")), space="fort", send=0.15)
    ev("time_swirl", -10, lambda: G.time_swirl(span("time_swirl"), rel("time_swirl", "XT"), _seed("swirl")), space="sky", send=0.3)
    ev("sigh_drop", -17, lambda: G.sigh_drop(_seed("sighdrop")), space="fort", send=0.1)
    ev("facepalm", -12, lambda: G.pat(_seed("facepalm"), "face", 1.0), space="fort", send=0.1)
    ev("pigeon_bolt", -13, lambda: G.wing_flaps(_seed("pigeon")), space="fort", send=0.15)
    ev("lap_coins", -11, lambda: G.coin_burst(_seed("lap")), space="fort", send=0.2)
    ev("rise_swish", -15, lambda: G.cloth_swish(_seed("rise")), space="fort", send=0.1)
    ev("leap_land", -11, lambda: G.land_thump(_seed("land")), space="fort", send=0.12)
    ev("herald_drum", -7, lambda: G.herald_strokes(_seed("herald"), hits("herald_drum")), space="fort", send=0.3)
    ev("herald_roll", -12, lambda: G.drum_roll(span("herald_roll"), _seed("roll")), space="fort", send=0.3)
    ev("whip_doors", -12, lambda: G.whip(span("whip_doors"), _seed("whipd"), 300, 2600), space="fort", send=0.1)
    ev("treasury_doors", -9, lambda: G.treasury_doors(span("treasury_doors"), _seed("doors")), space="fort", send=0.35, p=0.1)
    ev("treasure_burst", -10, lambda: G.coin_burst(_seed("treasure"), ("gold", "silver"), 1.4, 1.2, 50), space="fort", send=0.25)
    ev("glint", -10, lambda: G.glints(_seed("glint"), hits("glint")), space="fort", send=0.25)
    ev("whip_back", -12, lambda: G.whip(span("whip_back"), _seed("whipb"), 400, 3000), space="fort", send=0.1)
    ev("faint", -7, lambda: G.faint(span("faint"), _seed("faint")), space="fort", send=0.15, p=-0.2)
    ev("dizzy", -20, lambda: G.dizzy_twinkle(span("dizzy"), _seed("dizzy")), space="fort", send=0.2, p=0.3)
    ev("aerial_whoosh", -11, lambda: G.aerial(span("aerial_whoosh"), _seed("aerial")), space="sky", send=0.2)
    ev("whip_west", -11, lambda: G.whip(span("whip_west"), _seed("whipw"), 250, 2400, 0.4), space="sky", send=0.15)
    ev("fly_road", -12, lambda: G.flight_whoosh(span("fly_road"), _seed("road")), space="sky", send=0.15)
    ev("bullock_cart", -13, lambda: G.bullock_cart(span("bullock_cart"), _seed("cart")), space="fort", send=0.15, p=0.3)
    ev("hooves", -17, lambda: G.hooves_walk(span("hooves"), _seed("hooves")), space="fort", send=0.15)
    ev("whip_north", -12, lambda: G.flight_whoosh(span("whip_north"), _seed("north")), space="sky", send=0.15)
    ev("copper_heaps", -7, lambda: G.copper_heaps(span("copper_heaps"), _seed("heaps"), rel("copper_heaps", "HILLS") + 0.15), space="fort", send=0.25)
    ev("x4_dive", -7, lambda: G.dive_tip(span("x4_dive"), rel("x4_dive", "DIVE_TIP"), rel("x4_dive", "X4"), _seed("dive")), space="sky", send=0.15)

    # ---------------- POCKET
    ev("pocket_jingle", -12, lambda: G.pocket_jingle(span("pocket_jingle"), _seed("pocket")), space="room", send=0.08)
    ev("counter_slap", -5, lambda: G.counter_slap(_seed("slap")), space="room", send=0.12)
    ev("coin_take", -15, lambda: G.coin_take(_seed("take")), space="room", send=0.08, p=0.25)
    ev("phone_six", -18, lambda: G.phone_six(span("phone_six"), _seed("six")), space="room", send=0.05, p=0.3)
    ev("samosa_munch", -17, lambda: G.munches(_seed("munch"), hits("samosa_munch")), space="room", send=0.05)
    ev("coin_bounce", -12, lambda: G.coin_bounce(_seed("bounce"), hits("coin_bounce")), space="room", send=0.1, p=0.15)
    ev("deflate", -8, lambda: G.deflate(span("deflate"), _seed("deflate")), space="room", send=0.08, p=0.1)
    ev("coin_flip", -9, lambda: G.flick_spin(span("coin_flip"), _seed("flip"), "steel", rel("coin_flip", "X5"), 3900), space="room", send=0.15)
    ev("x5_fort", -10, lambda: G.swoop_land(span("x5_fort"), _seed("x5")), space="fort", send=0.25)

    # ---------------- PUNCH
    ev("palm_land", -10, lambda: G.palm_catch(_seed("palm2")), space="fort", send=0.12)
    ev("ting_copy", -9, lambda: G.tings(_seed("tings"), hits("ting_copy")), space="fort", send=0.2)
    ev("boing", -7, lambda: G.boing(_seed("boing")), space="fort", send=0.12, p=0.35)
    ev("final_wink", -10, lambda: G.sparkle_ting(_seed("wink2"), 98), space="fort", send=0.2, p=0.3)
    # multi-hit cues sit at their first hit (events.json may move single hits)
    for c in C:
        if E[c.name].kw.get("times"):
            c.t = E[c.name].times()[0]
    return C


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
        G._put(out, x.astype(np.float32), t0)
        if on_event:
            on_event(c, x, t0)
        if c.send > 0:
            G._place_mono(sends[c.space], (c.send * x.mean(0)).astype(np.float32), t0)
    for k, (rt, sd, hf) in SPACES.items():
        if np.any(sends[k]):
            out += 0.6 * convolve_st(sends[k], make_ir(rt, sd, pre=0.012, hf=hf))
    out = hp(out, 28, 2)
    out = shelf(out, 8000, -2.5, "high")
    end = N - ns(0.08)
    out[:, end:] *= np.linspace(1, 0, N - end)[None, :] ** 2
    return out.astype(np.float32), C
