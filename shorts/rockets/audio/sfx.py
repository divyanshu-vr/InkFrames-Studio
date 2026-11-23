# Every sound effect + the quiet ambience beds of the Mysore rockets short, built from the word-anchored event table in
# timeline.py (names, anchors, events.json overrides) and rendered into one stereo SFX stem.
# Levels follow the user's standard mix: each EVENT has a "naive" level (LU relative to the voice stem, measured as the
# event's max momentary loudness) and is placed SFX_DB = -6 dB under it; ambience BEDS (integrated loudness) are not
# reduced. Each cue sends to one synthetic reverb space (plain, camp, battle, room, kitchen, river, sea, lab, storm,
# stadium, sky). Hyder's whispered "Light them." is kept clean: nothing but the beds sits on it (QA checks it).
import zlib
import numpy as np
from dsp import SR, ns, rng, dbg, lp, hp, shelf, pan, fades, make_ir, convolve_st, momentary_max, integrated, curve
import sfx_gen as G
import instruments as I
import timeline as T

N = T.N
SFX_DB = -6.0
SPACES = {"plain": (0.7, 71, 1.7), "camp": (0.6, 72, 1.7), "night": (0.9, 73, 1.6), "battle": (1.3, 74, 1.4),
          "room": (0.45, 75, 1.9), "kitchen": (0.6, 76, 1.3), "river": (0.8, 77, 1.6), "sea": (1.0, 78, 1.5),
          "lab": (1.3, 79, 1.5), "storm": (1.2, 80, 1.6), "stadium": (2.2, 81, 1.2), "sky": (2.0, 82, 1.2)}


class Cue:
    def __init__(self, t, name, desc, gen, naive, kind="event", p=0.0, extra=0.0, lpf=None, send=0.12, space="plain",
                 anchor=None, cut=None):
        self.t, self.name, self.desc, self.gen, self.naive = t, name, desc, gen, naive
        self.kind, self.p, self.extra, self.lpf, self.send, self.space, self.cut = kind, p, extra, lpf, send, space, cut
        self.anchor = anchor
        self.applied = naive + (SFX_DB if kind == "event" else 0.0) + extra
        self.measured = None


def _seed(name, k=0):
    return rng(zlib.crc32(f"rockets:{name}:{k}".encode()))


def anchor_txt(e):
    s = f"{e.at!r}" + (f" -> {e.to!r}" if e.to is not None else "")
    return s + (" [events.json]" if e.overridden else "")


def held(x, pts, anchor=0.0):
    """apply a gain envelope pts = [(t_rel_to_the_event, gain)] to a stereo sound whose event time sits `anchor` s in"""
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

    def bed(name, level, fn, space, fin=0.5, fout=0.6, send=0.0):
        e = E[name]
        dur = max(e.dur, 0.2)
        add(Cue(e.t, name, e.desc, lambda: fades(fn(dur, _seed(name)), fin, fout), level, "bed", send=send, space=space,
                anchor=anchor_txt(e)))

    span = lambda name: max(E[name].dur, 0.05)
    hits = lambda name: [x - E[name].times()[0] for x in E[name].times()]
    W = lambda w, k=1, o=0.0, e="s": T.A(w, k, o, e).t
    MK = T.mark

    # ---------------- ambience beds (integrated level vs the voice; not reduced by the -6 dB event rule)
    bed("amb_plain", -30, G.plain_air, "plain", 0.05, 0.6)
    bed("elephant", -33, G.elephant, "plain", 0.6, 0.5)
    bed("march_far", -34, G.march_far, "plain", 0.6, 0.4)
    bed("amb_camp", -31, G.camp_air, "camp", 0.3, 0.05)
    bed("pennants", -31, lambda d, r: lp(G.cloth_flutter(d, r, 11.0, 2, 0.0, 0.1), 3000, 2), "camp", 0.15, 0.25)
    bed("sparklers", -26, G.sparklers, "camp", 0.1, 0.03)
    bed("amb_hyder", -31, G.hyder_air, "plain", 0.02, 0.4)
    bed("amb_night", -28, G.night_air, "night", 0.3, 0.4)
    bed("amb_dawn", -30, G.dawn_air, "plain", 0.3, 0.3)
    bed("square_form", -32, G.square_form, "battle", 0.4, 0.15)
    bed("battle_bed", -28, G.battle_air, "battle", 0.4, 0.5)
    bed("square_tense", -31, G.square_tense, "battle", 0.3, 0.1)
    bed("amb_after", -30, G.after_air, "battle", 0.4, 0.04)
    bed("amb_chart", -38, lambda d, r: G.room_tone(d, r, 1.0, 1200), "room", 0.02, 0.4)
    bed("amb_kitchen", -31, G.kitchen_air, "kitchen", 0.15, 0.3)
    bed("amb_chart2", -38, lambda d, r: G.room_tone(d, r, 1.0, 1200), "room", 0.15, 0.3)
    bed("amb_seringa", -30, G.river_air, "river", 0.25, 0.02)
    bed("amb_sea", -27, G.sea_air, "sea", 0.02, 0.35)
    bed("amb_lab", -33, G.lab_air, "lab", 0.25, 0.3)
    bed("amb_storm", -25, G.storm_air, "storm", 0.3, 0.4)
    bed("amb_bay", -31, G.bay_air, "river", 0.3, 0.3)
    bed("amb_callback", -31, lambda d, r: G.plain_air(d, r, 1.0, 0.7), "plain", 0.02, 0.05)

    # ---------------- HOOK
    ev("cord_lash", -12, lambda: G.cord_lash(_seed("lash"), hits("cord_lash")), space="plain", send=0.05, p=-0.1)
    ev("cord_snap", -8, lambda: G.cord_snap(_seed("snap")), space="plain", send=0.08, p=-0.05)
    ev("match_fizz", -17, lambda: G.match_fizz(span("match_fizz"), _seed("match")), space="plain", send=0.05, p=0.1)
    ev("fuse_spark", -8, lambda: G.fuse_spark(_seed("spark")), space="plain", send=0.12, p=0.1)
    ev("fuse_burn", -17, lambda: G.fuse_burn(span("fuse_burn"), _seed("burn")), space="plain", send=0.1, p=0.1)
    ev("pullback", -19, lambda: G.pullback(span("pullback"), _seed("pull")), space="sky", send=0.15)

    def hook_launch():
        """the launch on 'lit': held a little under 'lit them.', free in the gap after it, then flying off"""
        e = E["hook_launch"]
        te, ti = W("them", 1, 0, "e") - e.t, W("Its", 1) - e.t
        return held(G.hook_launch(span("hook_launch"), _seed("hooklaunch")),
                    [(0, 0.75), (te, 0.75), (te + 0.05, 1.0), (ti, 0.85), (span("hook_launch") + 1, 0.7)])
    ev("hook_launch", -6, hook_launch, space="sky", send=0.2)
    ev("paddy_land", -19, lambda: G.paddy_land(_seed("paddy")), space="plain", send=0.35, p=-0.45)
    ev("horse_far", -22, lambda: G.horse_whinny(_seed("horse")), space="camp", send=0.3, p=-0.6)

    # ---------------- CAMP
    ev("spyglass", -10, lambda: _spyglass(_seed("spy")), space="camp", send=0.08, p=-0.3)
    def laugh():
        """the officers start laughing on 'laugh' (soft under the word), the HA-HA-HA bursts in the gap after it"""
        e = E["laugh"]
        we = W("laugh", 1, 0, "e") - e.t
        x = G.laughs(span("laugh"), _seed("laugh"))
        return held(x, [(0, 0.25), (max(we - 0.02, 0.0), 0.3), (we + 0.04, 1.0), (span("laugh") + 1.0, 1.0)])
    ev("laugh", -6, laugh, space="camp", send=0.12)
    ev("chuckle", -16, lambda: G.chuckles(span("chuckle"), _seed("chuckle")), space="camp", send=0.1)
    ev("knee_slap", -8, lambda: G.knee_slap(_seed("knee"), hits("knee_slap")), space="camp", send=0.1)
    ev("bubble_pop", -9, lambda: G.bubble_pop(_seed("bubble")), space="camp", send=0.15, p=0.2)

    # ---------------- HYDER (the whisper stays clean: the letter rustles before it, the flick in the gap before it,
    # the fuses AFTER it)
    ev("pen", -19, lambda: G.pen_strokes(span("pen"), _seed("pen"), 1.35, True), space="plain", send=0.05)
    ev("flick", -19, lambda: G.flick(_seed("flick")), space="plain", send=0.05, p=0.1)
    def fuses():
        """the fuses catch AFTER the whisper: any hit the picture puts inside 'Light them.' waits for its end"""
        e = E["fuses_lit"]
        clean = T.mark("HIDE_E") + 0.003
        hs = sorted(max(h, clean + 0.02 * k) for k, h in enumerate(e.times()))
        return G.fuses_lit(max(e.t1 - hs[0], 0.6), _seed("fuses"), [h - hs[0] for h in hs]), 0.0
    ev("fuses_lit", -12, fuses, space="plain", send=0.1)

    # ---------------- NIGHT
    def night():
        hs = hits("night_rockets")
        zig = T.OVERRIDES.get("night_zig", T.A("zigzag", 1, -0.45).t) - E["night_rockets"].times()[0]
        kinds = ["zig" if abs(h - zig) < 0.01 else ("cork", "loop", "cork", "dud", "cork", "loop")[k % 6] for k, h in enumerate(hs)]
        return G.night_rockets(_seed("nightr"), hs, 2.4, kinds)
    ev("night_rockets", -11, night, space="night", send=0.2)
    ev("flop", -9, lambda: G.flop(span("flop"), _seed("flop")), space="night", send=0.15, p=0.25)
    ev("teacup", -10, lambda: G.teacup(_seed("teacup")), space="night", send=0.08, p=0.2)

    # ---------------- DAWN
    gd = T.grids()["dawn"]

    def drums():
        e = E["war_drums"]
        b0 = np.ceil(gd.beat(e.t) * 2) / 2
        ts = [gd.t(b) - e.t for b in np.arange(b0, gd.beat(e.t1) - 0.01, 0.5)]
        return G.war_drums(_seed("wardrums"), ts or [0.0])
    ev("war_drums", -12, drums, space="battle", send=0.25)
    ev("cheer", -15, lambda: G.cheer_freeze(span("cheer"), _seed("cheer"), span("cheer")), space="battle", send=0.25)

    # ---------------- THE LADDER
    ev("rocket_one", -6, lambda: held(G.rocket_scream(span("rocket_one"), _seed("one"), rise=min(0.9, span("rocket_one") * 0.8), whistle=1.0, rip_g=1.0, ignite=1.0,
                                                      dist=0.0, pan0=-0.15, pan1=0.25, tail=0.08),
                                       [(0, 0.55), (max(W("happens", 1, 0, "e") - E["rocket_one"].t, 0.0), 0.55),
                                        (max(W("happens", 1, 0, "e") - E["rocket_one"].t, 0.0) + 0.08, 1.0), (9.0, 1.0)]), space="sky", send=0.15)
    ev("hero_land", -9, lambda: G.hero_land(_seed("heroland")), space="battle", send=0.15, p=0.1)
    ev("rockets_fifty", -5, lambda: G.volley_mass(span("rockets_fifty"), _seed("fifty"), T.OVERRIDES.get("fifty_spread", 0.9) + 0.2, 9, 16, 0.8, 1.8),
       space="battle", send=0.2)
    ev("rockets_hundreds", -4, lambda: G.volley_mass(span("rockets_hundreds"), _seed("hundreds"), T.OVERRIDES.get("hundreds_spread", 2.2) + 0.1, 16, 28, 1.25, 2.2),
       space="battle", send=0.22)
    ev("cannon", -7, lambda: _hits(lambda d, r: G.cannon(r, 1.0, 0.0), hits("cannon"), _seed("cannon"), 0.0, 0.0, gain=(1.0, 0.7), p=None),
       space="battle", send=0.25)
    ev("cannon_far", -12, lambda: _hits(lambda d, r: G.cannon(r, 1.0, 0.8), hits("cannon_far"), _seed("cfar"), 0.0, 0.0, gain=(1.0, 0.8, 0.7), p=None),
       space="battle", send=0.3)
    def skipper(name):
        """the hiss starts at the LAUNCH (the event's own time); the bounces are its hits; the pass is its doppler"""
        def gen():
            e = E[name]
            hs = e.times()
            launch = e.t
            ps = T.OVERRIDES.get(name + "_pass")
            x = G.skipper(max(e.t1 - launch, hs[-1] - launch + 0.15), _seed(name), [h - launch for h in hs],
                          (ps - launch) if ps is not None else None)
            return x, hs[0] - launch
        return gen
    ev("skip", -6, skipper("skip"), space="battle", send=0.12)
    ev("skip2", -7, skipper("skip2"), space="battle", send=0.12)

    # ---------------- THE CARTS
    ev("whizz", -10, lambda: G.whizzes(_seed("whizz"), hits("whizz")), space="battle", send=0.15)

    def blasts():
        """the two blasts; the bodies are held DOWN under 'blow up' and bloom in the gap after 'up.' (held down again
        under 'By')"""
        e = E["tumbril_blast"]
        hs = hits("tumbril_blast")
        c0 = e.times()[0]
        up_e, by = W("up", 2, 0, "e") - c0, W("By", 1) - c0
        b2 = hs[1] if len(hs) > 1 else 0.3
        pts = [(0, 1.0), (0.05, 1.0), (0.1, 0.38), (b2 - 0.01, 0.38), (b2 + 0.01, 0.85), (b2 + 0.05, 0.85), (b2 + 0.11, 0.38),
               (up_e, 0.38), (up_e + 0.04, 1.0), (by - 0.07, 0.85), (by - 0.02, 0.35), (by + 1.0, 0.25), (6.0, 0.2)]
        return held(G.tumbril_blasts(_seed("tumbril"), hs), sorted(pts))
    ev("tumbril_blast", -2, blasts, space="battle", send=0.2)
    ev("hat_pop", -12, lambda: G.hat_pop(_seed("hat")), space="battle", send=0.1, p=0.35)
    ev("debris", -10, lambda: held(G.debris(span("debris"), _seed("debris")),
                                   [(0, 0.5), (W("up", 2, 0, "e") - E["debris"].t + 0.02, 1.0), (W("By", 1) - E["debris"].t - 0.03, 0.9),
                                    (W("By", 1) - E["debris"].t + 0.03, 0.45), (5, 0.4)]), space="battle", send=0.18)

    # ---------------- SURRENDER
    ev("nail_bite", -22, lambda: G.nail_bite(span("nail_bite"), _seed("nails")), space="battle", send=0.05)
    ev("kerchief", -12, lambda: G.cloth_flutter(span("kerchief"), _seed("kerchief"), 7.5, 3, 0.0, 0.25), space="battle", send=0.1, p=0.2)
    ev("whiteout", -15, lambda: G.whiteout(span("whiteout"), _seed("white")), space="sky", send=0.2)

    # ---------------- CHART / KITCHEN / IRON
    ev("chart_rustle", -16, lambda: G.crinkle(0.4, _seed("chartr"), 0.8), space="room", send=0.08)
    ev("paper_creak", -12, lambda: G.paper_creak(span("paper_creak"), _seed("pcreak")), space="room", send=0.08, p=-0.2)
    ev("paper_pfft", -7, lambda: G.pfft(_seed("pfft"), 1.0, 0.55), space="room", send=0.1, p=-0.2)
    ev("shape_match", -10, lambda: G.shape_match(span("shape_match"), T.mark("X12") - E["shape_match"].t, _seed("match")), space="kitchen", send=0.15)

    def whistles():
        d = float(T.OVERRIDES.get("whistle_dur", 0.5))
        x, a = G.cooker_whistles(_seed("cooker"), hits("cooker_whistle"), (d, d * 0.95, d * 1.05))
        return x, a
    ev("cooker_whistle", -10, whistles, space="kitchen", send=0.15, p=-0.15)
    ev("pcooker_creak", -13, lambda: G.paper_creak(span("pcooker_creak"), _seed("pccreak")), space="kitchen", send=0.08, p=0.25)
    ev("pcooker_puff", -8, lambda: G.paper_cooker_puff(_seed("pcpuff")), space="kitchen", send=0.12, p=0.25)
    ev("iron_clang", -7, lambda: G.iron_clang(_seed("clang")), space="room", send=0.15, p=0.2)
    ev("gauge", -13, lambda: G.gauge(span("gauge"), _seed("gauge")), space="room", send=0.08)
    ev("iron_launch", -6, lambda: held(G.rocket_scream(span("iron_launch"), _seed("ironl"), rise=0.8, whistle=1.0, rip_g=0.9, ignite=1.0,
                                                       pan0=0.1, pan1=0.6, tail=0.6),
                                       [(0, 0.55), (W("distance", 1, 0, "e") - E["iron_launch"].t, 0.55),
                                        (W("distance", 1, 0, "e") - E["iron_launch"].t + 0.06, 1.0), (W("Nineteen", 1) - E["iron_launch"].t + 0.05, 0.85),
                                        (5, 0.6)]), space="sky", send=0.15)

    # ---------------- SERINGAPATAM / SEA / WOOLWICH
    ev("crate_lid", -9, lambda: G.crate_lid(_seed("lid")), space="river", send=0.15, p=0.2)
    ev("hammer", -13, lambda: G.hammers(_seed("hammer"), hits("hammer")), space="river", send=0.15)
    ev("surf", -11, lambda: G.wave_crash(_seed("surf"), 1.0), space="sea", send=0.15)
    ev("hoist", -12, lambda: G.hoist(span("hoist"), _seed("hoist")), space="sea", send=0.12)
    ev("gull", -17, lambda: G.gull(_seed("gull"), 3), space="sea", send=0.25, p=0.55)
    ev("lab_clinks", -18, lambda: G.lab_clinks(_seed("clinks"), hits("lab_clinks")), space="lab", send=0.2)
    ev("lift", -14, lambda: G.velvet_lift(_seed("lift")), space="lab", send=0.12, p=-0.15)
    ev("jewel", -12, lambda: G.sparkle_ting(_seed("jewel"), 98, 0.8), space="lab", send=0.2, p=-0.15)
    ev("stencil", -15, lambda: G.stencil(span("stencil"), _seed("stencil")), space="lab", send=0.1)

    # ---------------- McHENRY / DAWN FLAG / STADIUM
    ev("thunder", -8, lambda: _hits(lambda d, r: G.thunder(r, 3.6, 0.35), hits("thunder"), _seed("thunder"), 0.0, 0.0, gain=(1.0, 0.6), p=None),
       space="storm", send=0.2)
    ev("hero16", -16, lambda: G.falling_whistle(span("hero16"), _seed("hero16")), space="storm", send=0.3, p=0.1)
    def booms():
        """the two air-bursts bloom on 'fort' and 'watching': each crack intact, the boom's body held a little under its
        word, back up after it"""
        e = E["airburst"]
        hs = hits("airburst")
        c0 = e.times()[0]
        pts = [(-0.05, 1.0)]
        for h, (w, k) in zip(hs, (("fort", 1), ("watching", 1))):
            we = W(w, k, 0, "e") - c0
            pts += [(h, 1.0), (h + 0.06, 1.0), (h + 0.12, 0.62), (max(we, h + 0.13), 0.62), (max(we, h + 0.13) + 0.06, 0.85)]
        pts.append((hs[-1] + 4.0, 0.85))
        return held(G.airbursts(_seed("airburst"), hs), sorted(pts))
    ev("airburst", -5, booms, space="storm", send=0.3)
    ev("salvo", -8, lambda: G.salvos(_seed("salvo"), hits("salvo"), 0.45), space="storm", send=0.2)
    ev("salvo_far", -14, lambda: G.salvos(_seed("salvofar"), hits("salvo_far"), 0.75), space="storm", send=0.3)
    ev("scribble", -16, lambda: G.pen_strokes(span("scribble"), _seed("scribble"), 2.2, False), space="storm", send=0.05)
    ev("flag", -17, lambda: G.cloth_flutter(span("flag"), _seed("flag"), 4.2, 2, 0.65, 0.3), space="river", send=0.15)

    def crowd():
        e = E["crowd"]
        return G.stadium_crowd(span("crowd"), _seed("crowd"), T.mark("SINGS") - 0.5 - e.t, T.mark("SINGS") - e.t,
                               T.mark("Q_GLARE") + 0.45 - e.t)
    ev("crowd", -24, crowd, kind="bed", space="stadium", send=0.25)
    ev("pyro", -12, lambda: G.near_comets(_seed("pyro"), hits("pyro")), space="stadium", send=0.3)
    bed("pyro_bed", -29, lambda d, r: G.pyro_bed(d, r, float(T.OVERRIDES.get("pyro_bed_density", 8.0))), "stadium", 0.4, 0.05, send=0.3)
    ev("morph_rocket", -8, lambda: G.morph_rocket(span("morph_rocket"), T.mark("COMET_MORPH") - E["morph_rocket"].t, _seed("morph")),
       space="sky", send=0.2)

    # ---------------- CALLBACK (nothing loud on 'firework.': the far rocket is gone before it)
    ev("pen2", -20, lambda: G.pen_strokes(span("pen2"), _seed("pen2"), 1.35, True), space="plain", send=0.05)
    ev("far_rocket", -15, lambda: G.far_rocket(span("far_rocket"), _seed("farrocket")), space="sky", send=0.3,
       cut=T.mark("LAST") - 0.02)
    # multi-hit cues sit at their first hit (events.json may move single hits)
    for c in C:
        if E[c.name].kw.get("times"):
            c.t = E[c.name].times()[0]
        if c.name == "fuses_lit":
            c.t = max(c.t, T.mark("HIDE_E") + 0.003)
    return C


def _spyglass(r):
    """the brass spyglass snaps open: two sliding draws ('shhk-shhk') + a clink at full extension"""
    out = np.zeros((2, ns(0.8)))
    for k, (dt, L) in enumerate([(0.0, 0.09), (0.12, 0.08)]):
        t = np.arange(ns(L)) / SR
        y = G.bp(r.standard_normal(len(t)), 1500, 6500, 1) * np.sin(np.pi * t / L) ** 0.8
        y += G.modal(L, [(2150 * r.uniform(.97, 1.03), .3, .02), (3450, .2, .015)], r)
        G._put(out, y * (0.7 + 0.2 * k), dt, -0.2)
    cl = G.modal(0.5, [(2600, 1.0, .18), (4150, .6, .1), (6300, .3, .06)], r)
    G._put(out, G._n(cl) * 0.6, 0.22, -0.2)
    return out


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
        x = pan(x, c.p) if x.ndim == 1 else x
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
