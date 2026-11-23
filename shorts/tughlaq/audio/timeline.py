# THE single editable event table of "The Sultan Who Minted His Own Problem" soundtrack. Every SFX event, every music
# section boundary, every music hit and every transition is anchored to a WORD of the narration, never to a raw time:
#     shorts/tughlaq/voice/words.json   ([{w, s, e, p}] word onsets / ends in seconds)
#     shorts/tughlaq/voice/voice.wav    (the take itself, read by mix.py)
# so a new voice take only needs a re-run. Picture sync without code edits:
#     shorts/tughlaq/audio/length.json  {"seconds": 70.9} or {"frames": 2126} (30 fps): the exact mix length
#                                       (default 70.9 s when the file does not exist)
#     shorts/tughlaq/audio/events.json  {"event or marker name": seconds} (or [start, end]) overrides any named time
#                                       below with the absolute time of the picture frame (frame / 30)
#
# Anchor syntax: ("made", 1, -0.05) = onset of the 1st "made" in words.json, minus 0.05 s.
#   (word, occurrence, offset_s[, "e"]): "e" anchors to the word's END instead of its onset.
#   Matching ignores case and punctuation ("It's" = "its", "Sultan's" = "sultans"); digits stay digits ("1330").
#   Mid(a, b) = the frame nearest the midpoint of two anchors (the picture's dissolve centres: shots.ts gapFrame()).
#   Ref("X1", +0.1) = another named marker / event (+ offset), so a re-synced marker drags its dependants along.
# Run `../../../.venv/Scripts/python.exe timeline.py` for the resolved table (every anchor with its words in context).
import json
import math
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
WORDS_PATH = os.environ.get("TUGHLAQ_WORDS") or os.path.join(ROOT, "shorts", "tughlaq", "voice", "words.json")
VOICE_PATH = os.environ.get("TUGHLAQ_VOICE") or os.path.join(ROOT, "shorts", "tughlaq", "voice", "voice.wav")
LENGTH_PATH = os.path.join(HERE, "length.json")
EVENTS_PATH = os.path.join(HERE, "events.json")

FPS = 30
SR = 48000
DEFAULT_LEN = 70.9
WORDS = json.load(open(WORDS_PATH, encoding="utf-8"))
WARNINGS = []


def _length():
    """mix length in seconds and samples: length.json ({"seconds": s} | {"frames": f[, "fps": 30]} | a bare number)"""
    src = "default"
    sec = DEFAULT_LEN
    if os.path.exists(LENGTH_PATH):
        d = json.load(open(LENGTH_PATH, encoding="utf-8"))
        if isinstance(d, (int, float)):
            sec, src = float(d), "length.json"
        elif "frames" in d:
            sec, src = float(d["frames"]) / float(d.get("fps", FPS)), "length.json (frames)"
        else:
            sec, src = float(d["seconds"]), "length.json"
    return sec, int(round(sec * SR)), src


DUR, N, LENGTH_SRC = _length()
TOTAL_F = DUR * FPS                          # picture frames (may be fractional if the length is not frame-exact)
if abs(TOTAL_F - round(TOTAL_F)) > 1e-6:
    WARNINGS.append(f"length {DUR} s is not a whole number of frames ({TOTAL_F:.3f} f)")
if WORDS[-1]["e"] > DUR - 0.2:
    WARNINGS.append(f"length {DUR:.3f} s leaves only {DUR - WORDS[-1]['e']:.2f} s after the last word")

OVERRIDES = {}
if os.path.exists(EVENTS_PATH):
    OVERRIDES = json.load(open(EVENTS_PATH, encoding="utf-8"))


# ---------------------------------------------------------------- words
def norm(w):
    return re.sub(r"[^a-z0-9]", "", str(w).lower().replace("’", "'"))


_TOK = [norm(w["w"]) for w in WORDS]


def word_index(word, occ=1):
    k = norm(word)
    hits = [i for i, t in enumerate(_TOK) if t == k]
    if len(hits) >= occ:
        return hits[occ - 1]
    pre = [i for i, t in enumerate(_TOK) if t.startswith(k) and k]
    if len(pre) >= occ:
        WARNINGS.append(f"anchor {word!r} #{occ}: no exact word, prefix match {WORDS[pre[occ - 1]]['w']!r}")
        return pre[occ - 1]
    raise ValueError(f"timeline.py: word {word!r} occurrence {occ} not in words.json ({len(hits)} found)")


def context(i, k=2):
    a, b = max(0, i - k), min(len(WORDS), i + k + 1)
    return " ".join(("[" + WORDS[j]["w"] + "]") if j == i else WORDS[j]["w"] for j in range(a, b))


class A:
    """word anchor (word, occurrence, offset seconds, edge 's' | 'e') -> seconds"""
    def __init__(self, word, occ=1, off=0.0, edge="s"):
        self.word, self.occ, self.off, self.edge = word, int(occ), float(off), edge

    @property
    def i(self):
        return word_index(self.word, self.occ)

    @property
    def t(self):
        return float(WORDS[self.i][self.edge]) + self.off

    def __add__(self, d):
        return A(self.word, self.occ, self.off + d, self.edge)

    def __sub__(self, d):
        return A(self.word, self.occ, self.off - d, self.edge)

    def __repr__(self):
        e = ' "e"' if self.edge == "e" else ""
        return f'("{self.word}", {self.occ}, {self.off:+.2f}{e})'

    def ctx(self):
        return context(self.i) + (" (end)" if self.edge == "e" else "")


class Mid:
    """the frame (30 fps) nearest the midpoint of two anchors: a dissolve centre (shots.ts gapFrame)"""
    def __init__(self, a, b, off=0.0):
        self.a, self.b, self.off = anc(a), anc(b), float(off)

    @property
    def t(self):
        return round((self.a.t + self.b.t) / 2 * FPS) / FPS + self.off

    def __add__(self, d):
        return Mid(self.a, self.b, self.off + d)

    def __sub__(self, d):
        return Mid(self.a, self.b, self.off - d)

    def __repr__(self):
        o = f" {self.off:+.2f}" if self.off else ""
        return f"Mid({self.a!r}, {self.b!r}){o}"

    def ctx(self):
        return f"between {self.a.ctx()} and {self.b.ctx()}"


class Frames:
    """an anchor shifted by whole picture frames and snapped to the frame grid (the 'By lunch' hard cut)"""
    def __init__(self, a, frames):
        self.a, self.k = anc(a), int(frames)

    @property
    def t(self):
        return (round(self.a.t * FPS) + self.k) / FPS

    def __repr__(self):
        return f"{self.a!r} {self.k:+d} f"

    def ctx(self):
        return self.a.ctx()


class At:
    """absolute time (only the file's start and end)"""
    def __init__(self, t, label):
        self._t, self.label = float(t), label

    @property
    def t(self):
        return self._t

    def __add__(self, d):
        return At(self._t + d, f"{self.label} {d:+.2f}")

    def __sub__(self, d):
        return At(self._t - d, f"{self.label} {-d:+.2f}")

    def __repr__(self):
        return self.label

    def ctx(self):
        return ""


class Ref:
    """another named marker / event (override-aware) + offset"""
    def __init__(self, name, off=0.0, end=False):
        self.name, self.off, self.end = name, float(off), end

    @property
    def t(self):
        if self.name in MARKS:
            return mark(self.name) + self.off
        e = EV[self.name]
        return (e.t1 if self.end else e.t) + self.off

    def __add__(self, d):
        return Ref(self.name, self.off + d, self.end)

    def __sub__(self, d):
        return Ref(self.name, self.off - d, self.end)

    def __repr__(self):
        o = f" {self.off:+.2f}" if self.off else ""
        return f"@{self.name}{'.end' if self.end else ''}{o}"

    def ctx(self):
        if self.name in MARKS:
            return MARKS[self.name].ctx()
        e = EV[self.name]
        return (e.to if self.end else e.at).ctx()


def anc(x):
    if isinstance(x, (A, Mid, At, Ref, Frames)):
        return x
    if isinstance(x, tuple):
        return A(*x)
    raise TypeError(x)


START = At(0.0, "start")
END = At(DUR, "end")


# ================================================================ markers (music sections, hits, transitions)
# The five moving match-dissolves and the hard cut are the picture's (src/videos/tughlaq/shots.ts: gapFrame(n) for
# the place changes, CUT_LUNCH = "By" - 2 frames). Each is a marker so events.json can move it.
MARK_DEF = {
    "X1": (Mid(("happens", 1, 0, "e"), ("Every", 1)), "dissolve 1 court -> village sky (centre; frames 570-582)"),
    "X2": (Mid(("so", 2, 0, "e"), ("Imagine", 1)), "dissolve 2 village -> classroom: the EYE match (frames 1233-1245)"),
    "CUT": (Frames(("By", 1), -2), "the one hard cut: 'By lunch' time jump (frame 1337)"),
    "X3": (Mid(("scissors", 1, 0, "e"), ("Three", 1)), "dissolve 3 classroom -> fort: falling stars -> coins (1396-1406)"),
    "XT": (A("later", 1, 0.607), "the TIME dissolve young -> old Sultan, 'three years later' (frames 1426-1446)"),
    "X4": (Mid(("hills", 1, 0, "e"), ("Funny", 1)), "dissolve 4 fort -> canteen: the dive into the coins (1748-1758)"),
    "X5": (Mid(("metal", 1, 0, "e"), ("He", 5)), "dissolve 5 canteen -> fort: the coin flip to his palm (1958-1968)"),
    "CLANG": (A("made", 1, -2 / 30), "hammer strike 1 on 'made' (music downbeat 0 of the hook)"),
    "CLANG2": (A("coin", 1, -2 / 30), "hammer strike 2 on 'coin': the hot coin pops up"),
    "SILVER1": (A("silver", 1, -0.03), "first silver shimmer"),
    "COURT0": (A("It's", 1), "court grid beat 0 (hall reveal)"),
    "STAMP": (A("stamps", 1, -2 / 30), "the seal SLAM (court grid beat 8)"),
    "DREL": (A("makes", 1, -0.05), "the decree leaves his hand (the music stops for the tumble + BOOM-BOOM)"),
    "BOOM1": (A("law", 1, 0.02), "herald nagara BOOM 1"),
    "BOOM2": (A("law", 1, 0.12, "e"), "herald nagara BOOM 2"),
    "DECREE": (A("This", 1), "'this is silver now': the royal cadence"),
    "TREAS": (A("His", 2), "the treasurer's deadpan stare"),
    "SCOFF": (A("coin", 2, 0.16, "e"), "the scoff in the voice (~12.68-12.85 s): the music rests"),
    "BUT": (A("But", 1), "'But the Sultan doesn't budge'"),
    "BUDGE1": (A("doesn't", 1), "stubborn hit 1 (the weeble starts rocking)"),
    "BUDGE2": (A("budge", 1), "stubborn hit 2"),
    "FLICK1": (A("something", 1, 0.12), "the coin leaves his thumb into the sky"),
    "HAMMER0": (A("very", 1), "village grid beat 0: the hammers start (one per beat, the truck past the smithies)"),
    "SOON": (A("Soon", 1), "money-changer section (village grid end, changer grid beat 0)"),
    "CRASH": (A("ones", 1, -0.04), "the scale crashes down + avalanche (changer grid end); music stops dead"),
    "WAIT": (A("Wait", 1), "'Wait, what?' (no music, no loud SFX)"),
    "RESUME": (A("You", 1), "music resumes after 'Wait, what?'"),
    "SILVER4": (A("silver", 4), "the cradled silver coin (gentle grid beat 0)"),
    "RARE": (A("rare", 1), "'rare' (gentle grid beat 4)"),
    "SAIDSO0": (A("His", 3), "'His copper coin was only worth something' (wry grid beat 0)"),
    "SAID": (A("said", 1), "'said' (wry grid beat 4)"),
    "FLICK2": (A("so", 2, -0.02), "'so': the last mock-royal accent before the eye push"),
    "EYE": (A("said", 1, -10 / 30), "the lens pushes into the money changer's eye (into dissolve 2)"),
    "CLASS0": (A("Imagine", 1), "classroom grid beat 0"),
    "GOLDSTAR": (A("gold", 2), "'gold star' (classroom grid beat 6)"),
    "LUNCH": (A("lunch", 1, -0.02), "the lunch BELL (lunch grid beat 0)"),
    "THROW": (A("lunch", 1, 0.14), "everyone throws their stars UP (right after the bell)"),
    "LUNCH_END": (A("scissors", 1, 0.0, "e"), "end of 'scissors.' (lunch grid beat 4)"),
    "FALL": (A("lunch", 1, 1.613), "end of the fly through the storm: the stars flutter down into dissolve 3"),
    "GIVEUP": (A("up", 1), "'gives up': the deflating two-note"),
    "BRING": (A("Bring", 1), "'Bring me your copper' (payout section)"),
    "HERALD0": (A("Bring", 1, -0.03), "the herald's march stroke nearest 'Bring': payout grid beat 0 (2.3 strokes/s)"),
    "REAL": (A("real", 1), "'real gold and silver': the herald's roll, the doors"),
    "FAINT": (A("silver", 6, -0.03), "the treasurer faints on 'silver' (music stops; slide whistle + thud are SFX)"),
    "QUEUE": (A("And", 7), "the aerial reveal of the queue (queue grid beat 0)"),
    "HEAPS": (A("The", 9), "'The copper piles up': the swell starts"),
    "DIVE": (A("tall", 1, 2 / 30), "the lens dives at the treasurer on the summit, then into the coins"),
    "DIVE_TIP": (A("tall", 1, 20 / 30), "the lens tips into the coins at his feet (coin wash into dissolve 4)"),
    "HILLS": (A("hills", 1), "the copper hills climax (queue grid beat 10)"),
    "SLAP": (A("is", 5, 0.04, "e"), "coin slapped on the canteen counter (pocket grid beat 0)"),
    "DEFLATE": (A("isn't", 1, -0.04), "the 20-rupee coin deflates on 'isn't' (pocket grid end)"),
    "HERO0": (A("the", 10, -0.02), "the coin lands in the Sultan's palm: heroic grid beat 0"),
    "AGO": (A("ago", 1), "the heroic chord (heroic grid beat 3)"),
    "SIGH": (A("He", 6, -4 / 30), "the sigh: the lens drifts out, the heroic chord deflates"),
    "COPY": (A("copy", 1), "the last word"),
    "STING": (A("copy", 1, 0.1, "e"), "final comic sting + the goldsmith's wink, AFTER the last word"),
}
MARKS = {k: v[0] for k, v in MARK_DEF.items()}


def _ov(name):
    v = OVERRIDES.get(name)
    if v is None:
        return None
    return (float(v[0]), float(v[1])) if isinstance(v, (list, tuple)) else (float(v), None)


def mark(name):
    o = _ov(name)
    return o[0] if o else MARKS[name].t


def M(name, off=0.0):
    return Ref(name, off)


# ================================================================ SFX event table
class Ev:
    def __init__(self, name, at, to=None, desc="", **kw):
        self.name, self.at, self.to, self.desc, self.kw = name, anc(at), (anc(to) if to is not None else None), desc, kw

    @property
    def t(self):
        o = _ov(self.name)
        return o[0] if o else self.at.t

    @property
    def t1(self):
        o = _ov(self.name)
        if o and o[1] is not None:
            return o[1]
        if self.to is None:
            return None
        return self.to.t + ((o[0] - self.at.t) if o else 0.0)

    @property
    def dur(self):
        return (self.t1 - self.t) if self.to is not None else 0.0

    @property
    def overridden(self):
        return self.name in OVERRIDES or any(k.startswith(self.name + "#") for k in OVERRIDES)

    def times(self):
        """multi-hit events (kw times=[anchors]): absolute times; events.json can move them all ("name": s shifts
        the first hit there, the rest keep their spacing) or one by one ("name#2": s)"""
        spec = self.kw.get("times")
        if not spec:
            return [self.t]
        ts = [anc(x).t for x in spec]
        o = _ov(self.name)
        if o:
            d = o[0] - ts[0]
            ts = [x + d for x in ts]
        ks = [int(k.split("#")[1]) for k in OVERRIDES if k.startswith(self.name + "#") and k.split("#")[1].isdigit()]
        if ks:
            ts = (ts + [ts[-1]] * max(ks))[: max(len(ts), max(ks))]
            ts = [(_ov(f"{self.name}#{k + 1}") or (x, None))[0] for k, x in enumerate(ts)]
        return sorted(ts)


X1, X2, CUT, X3, X4, X5 = (M(k) for k in ("X1", "X2", "CUT", "X3", "X4", "X5"))

EVENTS = [
    # ================= SEQ 1: THE COURT (afternoon) =================
    Ev("amb_hall", START, X1 + 0.3, "audience hall room tone: big stone hall air, distant courtiers murmur, birds outside"),
    Ev("anvil_clang", M("CLANG"), None, "mint hammer strike 1 on the copper blank: CLANG + spark shower + steam"),
    Ev("anvil_clang2", M("CLANG2"), None, "strike 2 (bigger): CLANG + sparks; the hot coin pops up off the die"),
    Ev("coin_pop", M("CLANG2"), ("copper", 1, -2 / 30), "the hot coin flies up off the die (spinning whirr, the crane follows it)"),
    Ev("mint_far", ("coin", 1, 0.613), ("So", 1), "the mint worker keeps striking every 0.68 s in the background (far, soft clinks)",
       times=[("coin", 1, 0.613 + 0.68 * k) for k in range(9)]),
    Ev("sizzle_snatch", ("copper", 1, -2 / 30), ("announced", 1, -0.03), "snatched in mid-air, juggled hot (pats + sizzle + finger shakes)"),
    Ev("shimmer_silver", ("silver", 1, -0.03), None, "silver shimmer sweeps the coin with a clear 'ting' (then slowly back to copper)"),
    Ev("wink_court", ("silver", 1, 0.05, "e"), None, "the Sultan's sly wink: tiny sparkle"),
    Ev("hall_reveal", ("It's", 1, -0.067), ("It's", 1, 1.067), "fast crane up and back: airy pull-back whoosh revealing the hall"),
    Ev("whisk", ("1330", 1, 0.038), ("silver", 2), "fly-whisk bearer whisking (horsehair swishes on its 1.15 Hz cycle)",
       times=[("1330", 1, 0.038 + k / 1.15) for k in range(5)]),
    Ev("chest_creak", ("running", 1, -0.25), None, "treasure chest lid creaks open (hinge squeal), the lid thumps back (event = the thump)"),
    Ev("three_coins", ("running", 1, 0.099), None, "the three lonely silver coins HOP and rattle at the bottom of the empty chest",
       times=[("running", 1, -0.25 + 0.07 * i + k * 3.14159265 / 9) for k in (1, 2, 3) for i in range(3)]),
    Ev("moth", ("running", 1, 0.08), ("So", 1, 0.35), "a moth flutters out of the chest, onto the Sultan's nose (~7.05 s), and away"),
    Ev("seal_slam", M("STAMP"), None, "big seal SLAM onto the coin on the mattress (thud + metal chunk + dust)"),
    Ev("swirls", M("STAMP", 1 / 30), None, "the stamp flashes onto the coin: swirly chime"),
    Ev("coin_hop_catch", M("STAMP", 0.05), ("name", 1, -0.12), "the stamped coin bounces up off the mattress, spinning, into his hand"),
    Ev("decree_unroll", ("makes", 1, -0.36), ("law", 1, 0.22, "e"), "decree flung, flies, lands on the mattress and unrolls (paper)"),
    Ev("decree_release", M("DREL"), None, "the decree leaves his hand (paper flap)"),
    Ev("decree_land", ("makes", 1, 0.23), None, "the rolled decree lands on the mattress"),
    Ev("decree_bumps", ("law", 1, -0.01), None, "the roll drops off the dais steps: bump-bump-bump-bump",
       times=[("law", 1, -0.01), ("law", 1, 0.04), ("law", 1, 0.115), ("law", 1, 0.207)]),
    Ev("nagara_boomboom", M("BOOM1"), M("BOOM2"), "herald's kettledrum BOOM-BOOM on 'law' (the music stops for it)"),
    Ev("shimmer_law", ("silver", 3, -0.02), None, "the shimmer sweeps the coin again ('this is silver now')"),
    Ev("court_hmm", ("silver", 3, 0.02), None, "the attendants nod in unison: a low closed-mouth 'hmm' on 'silver' and on 'now'",
       times=[("silver", 3, 0.02), ("now", 1, 0.02)]),
    Ev("toss", ("now", 1, 0.0, "e"), ("treasurer", 1, 0.06), "he TOSSES the coin to the treasurer: flick ping, spin, the lens whips, catch"),
    Ev("pot_lift", ("make", 1, -0.05), None, "the treasurer raises a copper cooking pot beside the coin: hollow 'bong'"),
    Ev("pot_glint", ("pots", 1, 0.08), None, "coin and pot flash the same glint: twin 'ting'"),
    Ev("flipback", ("this", 2, 0.12), ("But", 1, 0.02), "he flips the coin back to the Sultan: ping, spin, catch"),
    Ev("servant_pots", ("this", 2, -0.117, "e"), ("But", 1, 0.193), "servant with a tower of copper pots walks past the lens: clanking wipe L -> R"),
    Ev("weeble", ("doesn't", 1, 0.217), None, "arms folded he rocks like a weeble and settles: soft wobbles on the extremes",
       times=[("doesn't", 1, 0.05 + x) for x in (1 / 6, 0.5, 5 / 6, 7 / 6)]),
    Ev("hmph", ("budge", 1, -0.005, "e"), None, "Sultan: 'hmph' (nasal hum + puff), in the gap after 'budge.'"),
    Ev("coin_flick", M("FLICK1"), None, "thumb flick 'ping' of the coin"),
    Ev("whoosh_sky", M("FLICK1", 0.02), X1 - 0.12, "the coin flies out between the pillars into the sky: rising whoosh + spinning ring"),
    # ================= transition 1 =================
    Ev("x1_sky", X1 - 0.55, X1 + 0.7, "TRANSITION 1 court -> village sky: airy riser into a wind gust (sky to sky)"),
    # ================= SEQ 2: THE VILLAGE OF GOLDSMITHS (midday) =================
    Ev("amb_sky", X1 - 0.15, ("in", 1, 0.3), "high above the plain: wind, a distant black kite"),
    Ev("coin_fall", X1 + 0.133, ("empire", 1, -0.04), "the coin swoops down from the sky into the lane: falling whirr"),
    Ev("coin_palm", ("empire", 1, -0.04), None, "the coin smacks into the goldsmith's palm (skin pat + tink)"),
    Ev("amb_village", ("in", 1, -0.1), X2 + 0.2, "village lane bed: neighbours, kids, sparrows and mynas, forge crackle"),
    Ev("bite_tink", ("gets", 1), None, "he bites the coin: tooth-on-metal 'tink'"),
    Ev("wink", ("very", 1, 0.06), None, "grin + wink: tiny sparkle"),
    Ev("hammers", M("HAMMER0"), M("SOON", 0.3), "goldsmith hammers in RHYTHM along the lane, ON the village grid beats (doorway after doorway joins)"),
    Ev("bellows", M("HAMMER0", 0.3), M("SOON"), "skin forge bellows puffs, on the off-beats of the village grid"),
    Ev("basket_pour", ("taxes", 1, -0.1), ("copper", 3, 0.25, "e"), "a farmer pours a basket of copper onto the tax official's sheet"),
    Ev("whip_horse", ("copper", 3, 0.033, "e"), ("copper", 3, 0.6, "e"), "the lens whips east to the horse trader: fast whoosh"),
    Ev("sack_thud", ("horses", 1, -0.05), None, "the sack of copper changes hands (heavy thump + coin crunch)"),
    Ev("horse_snort", ("copper", 4, 0.03, "e"), None, "the horse side-eyes the sack: snort"),
    Ev("villagers", ("Whole", 1, -0.1), ("Tuesday", 1, 0.3, "e"), "the crane over the roofs: villagers with baskets, murmur swell"),
    Ev("hot_coin", ("they", 1, -0.06), ("Tuesday", 1, 0.3, "e"), "the official juggles a steaming coin: sizzle, pats + tinks, vocal-free 'hot! hot!' chirps"),
    Ev("touchstone", ("Sultan's", 1), ("from", 1), "money changer rubs a coin on the touchstone (4.5 rubs/s)"),
    Ev("changer_bite", ("from", 1), None, "bites the other coin: the same 'tink' as the goldsmith's"),
    Ev("shrug", ("fakes", 1, 0.36, "e"), None, "shrug: identical (cloth rustle up / down)"),
    Ev("scale_gold", ("gold", 1, 0.02), None, "one gold coin on the brass scale pan: bright ting + pan wobble"),
    Ev("scale_creak", ("costs", 1, -0.08), M("CRASH", -0.04), "the scale beam creaks under the rising copper"),
    Ev("scale_pour", ("costs", 1, -0.08), M("CRASH", -0.03), "copper pours onto the other pan (two pourers): accelerating"),
    Ev("scale_crash", M("CRASH"), None, "the pan crashes down + copper avalanche buries him (on 'ones'; held down under the word)"),
    Ev("head_pop", ("Wait", 1, -0.05), None, "his head pops out of the pile: cartoon pop (before 'Wait')"),
    Ev("coins_slide", ("Wait", 1, -0.02), ("Wait", 1, 0.95), "coins slide off his turban: tinks placed in the gaps of 'Wait, what?'"),
    Ev("snap_zoom", ("what", 1, -2 / 30), None, "the snap-zoom onto his face: a short zip (in the gap before 'what?')"),
    Ev("dig", ("You", 1, 0.1), None, "he digs one silver coin out of the copper: coins shift + a silver tink"),
    Ev("halo", ("silver", 4, -0.12), ("His", 3, -0.15), "soft angelic shimmer on the cradled silver coin"),
    Ev("shimmer_near", ("worth", 2, -0.05), None, "next to the decree the copper coin shimmers silver"),
    Ev("dull_fwip", ("because", 2, -0.05), None, "moved away, it goes dull: descending 'fwip' + muted bunk"),
    Ev("eye_push", M("EYE"), X2 + 0.1, "the lens pushes into the money changer's eye: rising zoom whoosh into dissolve 2"),
    # ================= transition 2 =================
    Ev("x2_class", X2 - 0.15, ("teacher", 1, 0.12), "TRANSITION 2 eye -> the gold-star sticker spinning on the teacher's fingertips (sparkle + paper spin)"),
    # ================= SEQ 3: THE CLASSROOM (today) =================
    Ev("amb_class", X2 - 0.05, X3 + 0.3, "classroom: room tone, two ceiling fans, distant playground, a crow outside"),
    Ev("sticker_pat", ("teacher", 1, 0.12), None, "she SLAPS the sticker onto her notebook"),
    Ev("paper_star", ("any", 1, 0.02), None, "she waves a paper star (paper rustle)"),
    Ev("fly_back", ("counts", 1, -5 / 30), ("counts", 1, 19 / 30), "the lens flies back down the aisle: whoosh"),
    Ev("kids_giggle", ("counts", 1, 0.08), ("gold", 2, 0.35), "the kids trade sly looks: soft giggles"),
    Ev("scissors_shing", ("gold", 2, 0.255), None, "the sly kid's scissors come out: 'shiiing' peaking with the blade glint"),
    Ev("snip_chorus", M("CUT"), X3 + 0.1, "after the hard cut: a chorus of snipping scissors + paper flutter (paper blizzard)"),
    Ev("school_bell", M("LUNCH"), M("LUNCH", 1.05), "the modern electric school BELL on 'lunch' (held back under the word, blooms after)"),
    Ev("stars_throw", M("LUNCH", 0.1), M("LUNCH", 0.6), "everyone throws their stars UP right after the bell: whoosh + paper burst"),
    Ev("fly_storm", ("lunch", 1, 0.28), M("FALL"), "the lens flies through the paper storm to the buried teacher"),
    Ev("sweat_drop", ("lunch", 1, 0.33), None, "the buried teacher's sweat beads: tiny plips",
       times=[("lunch", 1, 0.33), ("class", 1), ("scissors", 1, -0.1)]),
    # ================= transition 3 =================
    Ev("x3_fort", X3 - 0.2, X3 + 0.5, "TRANSITION 3 classroom -> fort: falling paper stars become falling copper coins"),
    # ================= SEQ 4: THE FORT (golden hour -> three years later, sunset) =================
    Ev("amb_fort", X3 - 0.1, X4 + 0.1, "fort terrace at golden hour: warm wind over the battlements, distant town"),
    Ev("coin_rain", X3 - 0.13, M("XT", 0.3), "copper rains onto the young Sultan's terrace (until the time dissolve)"),
    Ev("bonks", ("later", 1, 0.22), None, "three coins BONK the young Sultan's turban (bonk + ting each)",
       times=[("later", 1, 0.22), ("later", 1, 0.42), ("later", 1, 0.62)]),
    Ev("time_swirl", M("XT", -0.45), M("XT", 0.4), "the TIME dissolve (young -> old Sultan): a magical time-lapse swirl"),
    Ev("sigh_drop", ("gives", 1, 0.02), None, "the old Sultan sighs, shoulders drop (arm bands jingle, cloth): subtle"),
    Ev("facepalm", ("up", 1, 0.1), None, "facepalm: hand-on-face 'pap'"),
    Ev("pigeon_bolt", ("up", 1, 0.03, "e"), None, "the pigeon on his turban bolts as he leaps: wing flaps flying off"),
    Ev("lap_coins", ("up", 1, 0.03, "e"), None, "the coins in his lap burst up as he springs off, and scatter on the stone"),
    Ev("rise_swish", ("up", 1, 0.01, "e"), None, "he leaps up, arms wide: cloth whoosh"),
    Ev("leap_land", ("up", 1, 0.27, "e"), None, "he lands at the parapet: thump + dust"),
    Ev("herald_drum", M("HERALD0"), None, "the herald's nagara march (2.3 strokes/s), then the big hit on 'silver'",
       times=[M("HERALD0", k / 2.3) for k in range(6)] + [("silver", 6)]),
    Ev("herald_roll", ("real", 1), ("silver", 6), "the herald's roll on 'real gold and silver'"),
    Ev("whip_doors", ("in", 3, -2 / 30), ("in", 3, 0.2), "whip-tilt down to the treasury doors"),
    Ev("treasury_doors", ("real", 1, -2 / 30), ("real", 1, 0.553), "the treasury doors swing open: timber creak, hinge squeal, boom at the stops"),
    Ev("treasure_burst", ("real", 1, 0.12), None, "gold and silver blaze out of the treasury: energy whoosh + a burst of coins"),
    Ev("glint", ("real", 1, 0.15), None, "gold and silver glints (six tings)",
       times=[("real", 1, 0.15 + 0.09 * k) for k in range(6)]),
    Ev("whip_back", ("and", 6, -0.2), ("and", 6, 0.13), "whip back up to the treasurer"),
    Ev("faint", M("FAINT"), ("silver", 6, 0.39), "the treasurer faints backwards: comic slide whistle down + body thud"),
    Ev("dizzy", M("FAINT", 0.5), M("FAINT", 1.6), "dizzy stars circling the fainted treasurer: soft twinkle"),
    Ev("aerial_whoosh", ("And", 7, -0.067), ("And", 7, 0.467), "pull back off the balcony: airy whoosh"),
    Ev("whip_west", ("And", 7, 0.467), ("And", 7, 1.067), "whip round through the west onto the plain"),
    Ev("fly_road", ("And", 7, 1.0), ("And", 7, 1.933), "fly down the road toward the queue: long whoosh"),
    Ev("queue_crowd", ("whole", 3, 0.0), M("HILLS", 0.2), "the queue: crowd murmur and many footsteps with sacks"),
    Ev("bullock_cart", ("country", 1, 0.0), ("sacks", 1, 0.3, "e"), "an overloaded bullock cart: wheel creak, axle groan, neck bells, hooves"),
    Ev("hooves", ("And", 7, 1.1), ("And", 7, 2.233), "the horse trader rides by: hooves on the dusty road"),
    Ev("whip_north", ("The", 9, -4 / 30), ("The", 9, 1.3), "whip back north and crane up over the bastions"),
    Ev("copper_heaps", M("HEAPS"), X4 - 0.2, "copper heaps grow like hills: a cascading metallic rush building to 'hills', shovels on top"),
    Ev("evening_birds", ("heaps", 1, -0.4), X4 + 0.1, "evening birds over the fort: mynas, parakeets, a distant peacock"),
    # ================= transition 4 =================
    Ev("x4_dive", M("DIVE"), X4 + 0.18, "TRANSITION 4: the lens dives at the treasurer and tips into the coins (coin wash) -> the pocket"),
    # ================= SEQ 5: YOUR POCKET (today) =================
    Ev("pocket_jingle", ("Funny", 1, -0.62), ("thing", 1, 0.12), "coins jingle in the kid's hand out of his uniform pocket"),
    Ev("amb_canteen", X4 - 0.05, X5 + 0.2, "school canteen: kids' chatter, steel plates and tumblers, a frying kadai"),
    Ev("counter_slap", M("SLAP"), None, "the scissors kid slaps the 20-rupee coin on the counter (in the gap after 'is,')"),
    Ev("coin_take", ("is", 5, 0.46, "e"), None, "the uncle's hand sweeps the coin off the counter without looking"),
    Ev("phone_six", ("pocket", 1, -0.18), ("works", 1, 0.25), "cricket on the uncle's phone: a SIX! tiny tinny crowd cheer"),
    Ev("samosa_munch", ("is", 5, 0.34, "e"), None, "the kid munches the samosa: crunches",
       times=[("is", 5, 0.34, "e"), ("is", 5, 0.64, "e"), ("pocket", 1, 0.05), ("exactly", 1, 0.2), ("his", 5, -0.05), ("metal", 1, -0.1)]),
    Ev("coin_bounce", ("twenty", 1, 0.45), None, "he bounces the coin in his palm (two catches)",
       times=[("twenty", 1, 0.45), ("coin", 7, 0.38)]),
    Ev("deflate", M("DEFLATE"), M("DEFLATE", 0.75), "the coin deflates to half its size on 'isn't': squeaky rubber squeal + hiss"),
    Ev("coin_flip", ("of", 5, 0.04), X5 + 0.3, "he flicks it toward the lens: ping + spinning whoosh into the dissolve"),
    # ================= transition 5 =================
    Ev("x5_fort", X5 - 0.25, M("HERO0"), "TRANSITION 5: the spinning coin swoops under the eave into the Sultan's palm (warm sunset swell)"),
    # ================= SEQ 6: THE PUNCH (sunset) =================
    Ev("amb_sunset", X5 - 0.1, END, "fort wall at sunset: soft wind, a few far birds (dipped under 'copy')"),
    Ev("palm_land", M("HERO0"), None, "the coin lands in the Sultan's palm (pat + tink)"),
    Ev("ting_copy", ("He", 6, 0.1), ("make", 2, 0.0), "identical-coin 'ting', ting, ting as the copiers pop up (exactly the same sound 3 x)",
       times=[("He", 6, 0.1), ("forgot", 1, 0.0), ("make", 2, 0.0)]),
    Ev("boing", ("hard", 1, 0.03), None, "the goldsmith pops up behind the battlement: cartoon 'boing' + a fan of copies"),
    Ev("final_wink", M("STING"), None, "the goldsmith's wink sparkle, with the music's final sting (after 'copy')"),
]
EV = {e.name: e for e in EVENTS}

# ================================================================ music: sections + tempo grids
# section: (name, start, end, description). Grids come from two markers that must land `beats` apart.
SECTIONS = [
    ("hook", START, M("COURT0", -0.25), "cheeky court groove from the CLANG: daf, santoor, reed hook; bright flash on 'silver', dull droop back"),
    ("court", M("COURT0", -0.25), M("TREAS"), "the hall: nagara + daf + rubab + shehnai court theme; empty-chest thin-out; SLAM on 'stamps'; stop for BOOM-BOOM; royal cadence"),
    ("treasurer", M("TREAS"), M("BUT"), "deadpan: dry rubab tick-tock for the stare, rest for the scoff, a flat descending walk"),
    ("budge", M("BUT"), X1, "stubborn 'dum - DUM' on 'doesn't budge', then 'something weird': santoor tremolo + sarangi glide up into the sky"),
    ("village", X1, M("SOON"), "village of goldsmiths: airy fall-in, then the busy Khamaj groove with the hammers ON the beat, one layer per sentence"),
    ("changer", M("SOON"), M("CRASH"), "money changer: sly detective rubab, then escalation to the crash; music stops dead for 'Wait, what?'"),
    ("wait", M("CRASH"), M("RESUME"), "silence (stop-time) for 'Wait, what?'"),
    ("silver", M("RESUME"), M("SAIDSO0"), "gentle, angelic: soft choir, santoor harp arpeggios for the cradled silver coin"),
    ("saidso", M("SAIDSO0"), X2, "wry: the court hook small and dry, mock-royal 'because he said so', spin up into the classroom"),
    ("class", X2, M("CUT"), "modern-cheeky (G major): pizzicato, glockenspiel, whistle, snaps; sneaky figure for the scissors"),
    ("lunch", M("CUT"), X3, "chaos: double-time pizzicato, glock runs, whistle trill, claps; stars thrown up on the bell; falling-glock into the fort"),
    ("giveup", X3, M("BRING", -0.12), "sunset, sad-comic: drone, sarangi sighing line, deflating two-note on 'gives up'"),
    ("payout", M("BRING", -0.12), M("QUEUE"), "royal again: karnal fanfare + march locked to the herald's drum (2.3 strokes/s); stop for the faint"),
    ("queue", M("QUEUE"), X4, "the whole country: grand march, swelling with the copper hills to a tutti on 'hills', dive down"),
    ("pocket", X4, X5, "modern-cheeky again: pizzicato groove from the slap, whistle quotes the court hook, comic deflate slide"),
    ("heroic", X5, M("SIGH"), "heroic statement: karnal brass, choir, nagara, shehnai theme in D major, chord on 'ago'"),
    ("punch", M("SIGH"), END, "the chord deflates on the sigh, sneaky pizz under the tings, bed -12 dB under 'copy', final comic sting after it"),
]
SEC = {s[0]: s for s in SECTIONS}


class Grid:
    """tempo grid: beat b -> seconds d + b * spb. From two markers `beats` apart (count adjusted into lo..hi bpm)"""
    def __init__(self, name, a, b, beats, lo=96.0, hi=124.0, unit=1, down=None, spb=None):
        ta = a.t
        if spb is None:
            span = b.t - ta
            cands = sorted({max(1, beats + k * unit) for k in range(-4, 5)}, key=lambda n: abs(n - beats))
            n = beats
            for c in cands:
                if lo <= 60.0 * c / span <= hi:
                    n = c
                    break
            if n != beats:
                WARNINGS.append(f"grid {name}: {beats} beats would be {60.0 * beats / span:.1f} bpm, using {n}")
            self.beats = n
            spb = span / n
        else:
            self.beats = None
        self.name, self.a, self.spb = name, ta, spb
        self.d = down.t if down is not None else ta
        self.bpm = 60.0 / spb

    def t(self, b):
        return self.d + b * self.spb

    def beat(self, t):
        return (t - self.d) / self.spb


def grids():
    G = {}
    G["hook"] = Grid("hook", M("CLANG"), M("SILVER1"), 4, 96, 124)
    G["court"] = Grid("court", M("COURT0"), M("STAMP"), 8, 96, 124)
    G["village"] = Grid("village", M("HAMMER0"), M("SOON"), 13, 98, 116)
    G["changer"] = Grid("changer", M("SOON"), M("CRASH"), 11, 100, 124)
    G["silver"] = Grid("silver", M("SILVER4"), M("RARE"), 4, 96, 124)
    G["saidso"] = Grid("saidso", M("SAIDSO0"), M("SAID"), 4, 96, 124)
    G["class"] = Grid("class", M("CLASS0"), M("GOLDSTAR"), 6, 120, 146)
    G["lunch"] = Grid("lunch", M("LUNCH"), M("LUNCH_END"), 4, 120, 146)
    # the payout march is phase-locked to the herald's drum on screen (2.3 strokes/s, fort.ts drumK)
    G["payout"] = Grid("payout", M("HERALD0"), None, 0, spb=1 / 2.3, down=M("HERALD0"))
    G["queue"] = Grid("queue", M("QUEUE"), M("HILLS"), 10, 100, 124)
    G["pocket"] = Grid("pocket", M("SLAP"), M("DEFLATE"), 10, 120, 146)
    G["heroic"] = Grid("heroic", M("HERO0"), M("AGO"), 3, 90, 124)
    return G


def resolve_times(spec):
    """list of anchors -> seconds"""
    return [anc(x).t for x in spec]


def words():
    return WORDS


def report():
    print(f"length {DUR:.4f} s = {N} samples = {TOTAL_F:.2f} frames ({LENGTH_SRC}); {len(WORDS)} words, last ends "
          f"{WORDS[-1]['e']:.2f} s; overrides: {sorted(OVERRIDES) or 'none'}")
    print("\nMARKERS")
    for k, (a, d) in MARK_DEF.items():
        t = mark(k)
        print(f"  {k:<9} {t:8.3f} s  f {t * FPS:7.1f}  {a!r:<44} {a.ctx()}")
    print("\nEVENTS")
    for e in EVENTS:
        s = f"  {e.name:<16} {e.t:8.3f} s  f {e.t * FPS:7.1f}"
        if e.to is not None:
            s += f" -> {e.t1:8.3f} s"
        print(s + f"   {e.at!r}  {e.at.ctx()}")
    print("\nSECTIONS")
    for n, a, b, _d in SECTIONS:
        print(f"  {n:<10} {a.t:8.3f} -> {b.t:8.3f} s")
    print("\nGRIDS")
    for k, g in grids().items():
        print(f"  {k:<8} beat0 {g.d:8.3f} s  {g.spb:.4f} s/beat = {g.bpm:6.2f} bpm  beats {g.beats}")
    for w in WARNINGS:
        print("WARNING", w)


if __name__ == "__main__":
    report()
