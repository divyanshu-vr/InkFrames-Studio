# THE single editable event table of the "Birbal's Khichdi" soundtrack. Every SFX event, every music section boundary,
# every music hit and every transition is anchored to a WORD of the narration (or to another named marker), never to a
# raw time, so a new voice take only needs a re-run:
#     shorts/birbal/audio/words_canon.json  the CANONICAL script words with the times the picture uses (timing.ts CW,
#                                           written by picture_sync.mjs). Fallback: src/videos/birbal/words.json (the
#                                           raw transcript; its quirks "10" = "ten", "kichdi" = "khichdi" are mapped)
#     public/birbal/voice.wav               the LOCKED take (73.89 s), read by mix.py
# Picture sync without code edits (picture_sync.mjs writes both from the film's own code):
#     shorts/birbal/audio/length.json  {"frames": 2217} (30 fps): the exact mix length (= src/videos/birbal TOTAL)
#     shorts/birbal/audio/events.json  {"event or marker name": seconds | [start, end], "name#k": hit k} overrides any
#                                      named time below with the time of its picture frame
#
# Anchor syntax: ("hung", 1, -0.06) = onset of the 1st "hung", minus 0.06 s.
#   (word, occurrence, offset_s[, "e"]): "e" anchors to the word's END instead of its onset.
#   Matching ignores case and punctuation ("It'll" = "itll", "ice-cold" = "icecold", "khichdi?" = "khichdi").
#   Mid(a, b) = the frame nearest the midpoint of two anchors (a dissolve centre: shots.ts gapFrame()).
#   Frames(a, k) = the anchor's frame + k frames (the hard cuts: shots.ts cutBefore = word frame - 2).
#   M("S_6", +0.1) = another named marker / event (+ offset), so a re-synced marker drags its dependants along.
# Run `../../../.venv/Scripts/python.exe -I timeline.py` for the resolved table (every anchor with its words in context).
import json
import math
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
CANON_PATH = os.path.join(HERE, "words_canon.json")
RAW_WORDS_PATH = os.path.join(ROOT, "src", "videos", "birbal", "words.json")
WORDS_PATH = os.environ.get("BIRBAL_WORDS") or (CANON_PATH if os.path.exists(CANON_PATH) else RAW_WORDS_PATH)
VOICE_PATH = os.environ.get("BIRBAL_VOICE") or os.path.join(ROOT, "public", "birbal", "voice.wav")
LENGTH_PATH = os.path.join(HERE, "length.json")
EVENTS_PATH = os.path.join(HERE, "events.json")

FPS = 30
SR = 48000
DEFAULT_LEN = 2217 / 30
WARNINGS = []
_RAW_FIX = {"10": "ten", "kichdi?": "khichdi?", "kichdi": "khichdi"}
WORDS = json.load(open(WORDS_PATH, encoding="utf-8"))
if WORDS_PATH == RAW_WORDS_PATH:
    WARNINGS.append("words_canon.json missing (run picture_sync.mjs): using the raw transcript")
    WORDS = [dict(w, w=_RAW_FIX.get(w["w"], w["w"])) for w in WORDS]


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
TOTAL_F = DUR * FPS
if abs(TOTAL_F - round(TOTAL_F)) > 1e-6:
    WARNINGS.append(f"length {DUR} s is not a whole number of frames ({TOTAL_F:.3f} f)")
if WORDS[-1]["e"] > DUR - 0.1:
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
    raise ValueError(f"timeline.py: word {word!r} occurrence {occ} not in the words ({len(hits)} found)")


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


def jsround(x):
    """JavaScript Math.round (half up), as the picture's frame maths (shots.ts) uses it"""
    return math.floor(x + 0.5)


class Mid:
    """the frame (30 fps) nearest the midpoint of two anchors: a dissolve centre (shots.ts gapFrame / gapBefore)"""
    def __init__(self, a, b, off=0.0):
        self.a, self.b, self.off = anc(a), anc(b), float(off)

    @property
    def t(self):
        return jsround((self.a.t + self.b.t) / 2 * FPS) / FPS + self.off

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
    """an anchor shifted by whole picture frames and snapped to the frame grid (the hard cuts: word frame - 2)"""
    def __init__(self, a, frames, off=0.0):
        self.a, self.k, self.off = anc(a), int(frames), float(off)

    @property
    def t(self):
        return (jsround(self.a.t * FPS) + self.k) / FPS + self.off

    def __add__(self, d):
        return Frames(self.a, self.k, self.off + d)

    def __sub__(self, d):
        return Frames(self.a, self.k, self.off - d)

    def __repr__(self):
        o = f" {self.off:+.2f}" if self.off else ""
        return f"{self.a!r} {self.k:+d} f{o}"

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


def hh(i, s=0.0):
    """timing.ts hh(): the engine's deterministic hash in [0, 1)"""
    v = math.sin(i * 127.1 + s * 311.7) * 43758.5453
    return v - math.floor(v)


# ================================================================ markers (shots, music sections, hits)
# Every shot boundary of src/videos/birbal/shots.ts is a marker S_<label> (its first frame; a dissolve is CENTRED on
# it). 3 HARD CUTS 2 frames before their word (CUT1 = S_7 "Next", CUT2 = S_11 "So", CUT3 = S_18b "Then"), the two
# MATCHES (MATCH1 = S_16, MATCH2 = S_18a), the time dissolves 4c / 9a / 9b / 19b, the crossfades 2 / 4b / 6 / 12 / 15 /
# 17b / 18c / 19a, and the joins (no transition). picture_sync.mjs pins every one to its frame.
MARK_DEF = {
    "S_2": (Mid(("waited", 1, 0, "e"), ("The", 2)), "crossfade 1 -> 2: the courtyard -> the lake at dusk (f 132)"),
    "S_3": (Mid(("dare", 1, 0, "e"), ("One", 1)), "join: the same BANK push (line 3)"),
    "S_4a": (Mid(("sunrise", 1, 0, "e"), ("poor", 1, -0.12)), "join: the poor man steps out (line 4)"),
    "S_4b": (Mid(("in", 2, 0, "e"), ("At", 1)), "crossfade to NIGHT: midnight (f 429)"),
    "S_4c": (Mid(("shivering", 1, 0, "e"), ("By", 1)), "TIME dissolve: midnight -> first light (f 473)"),
    "S_5": (Mid(("standing", 1, 0, "e"), ("How", 1)), "join: the push toward the lamp (line 5)"),
    "S_6": (Mid(("window", 1, 0, "e"), ("And", 2)), "crossfade to BANK at sunrise (f 661)"),
    "CUT1": (Frames(("Next", 1), -2), "HARD CUT 1: the lake -> the COURT, next morning (f 787)"),
    "S_8": (Mid(("court", 2, 0, "e"), ("Ill", 1)), "join: the messenger's message (line 8)"),
    "S_9a": (Mid(("cooked", 1, 0, "e"), ("At", 3)), "TIME dissolve: noon (f 980)"),
    "S_9b": (Mid(("cooking", 2, 0, "e"), ("At", 4)), "TIME dissolve: sunset (f 1028)"),
    "S_10": (Mid(("cooking", 3, 0, "e"), ("court", 3, -0.14)), "join: the push onto the gloating court (line 10)"),
    "CUT2": (Frames(("So", 1), -2), "HARD CUT 2: the court -> the courtyard at blue hour (f 1196)"),
    "S_12": (Mid(("this", 1, 0, "e"), ("Birbal", 2)), "crossfade TALL -> TALK (f 1275)"),
    "S_13": (Mid(("cat", 1, 0, "e"), ("But", 2)), "join (line 13)"),
    "S_14": (Mid(("time", 1, 0, "e"), ("Itll", 1)), "join (line 14)"),
    "S_15": (Mid(("there", 1, 0, "e"), ("Why", 1)), "crossfade TALK -> TALL (f 1485)"),
    "MATCH1": (Mid(("was", 1, 0, "e"), ("Hes", 3)), "MATCH 1 (12 f): TALL -> NIGHT, the rhyme (f 1577)"),
    "S_17a": (Mid(("what", 1, 0, "e"), ("You", 4)), "join (line 17)"),
    "S_17b": (Mid(("thin", 1, 0, "e"), ("Ever", 1)), "crossfade to the tile view: THE FADING FAN (f 1752)"),
    "MATCH2": (Mid(("hundredth", 1, 0, "e"), ("Akbar", 2)), "MATCH 2 (12 f): the bonfire -> the twig fire (f 1911)"),
    "CUT3": (Frames(("Then", 1), -2), "HARD CUT 3: the emperor's face, the laugh (f 1948)"),
    "S_18c": (Frames(("pays", 1), -2), "crossfade to the payment two-shot (f 2001)"),
    "S_19a": (Mid(("coin", 1, 0, "e"), ("And", 5)), "crossfade back to TALL at blue hour (f 2057)"),
    "S_19b": (Mid(("day", 1, 0, "e"), ("when", 2)), "TIME dissolve (30 f) to TODAY (f 2095)"),
    # ---- music hits / sync points
    "TEN": (A("ten", 1, 0.0), "'ten feet above the fire': the pot slides in at the top"),
    "WAITED": (A("waited", 1, 0.0), "'and waited.': chin on fist, the sly cadence"),
    "DARE": (A("dare", 1, 0.0), "'a dare.': the casket lands"),
    "WINTER": (A("winter", 1, 0.0), "'One North Indian winter': the cold"),
    "GOLD": (A("thousand", 1, 0.0), "'a thousand gold coins': the lid lifts, gold light"),
    "ANYONE": (A("anyone", 1, 0.0), "'to anyone': the crowd steps back"),
    "ICE": (A("icecold", 1, 0.0), "'ice-cold': the finger, the yelp"),
    "POOR": (A("poor", 1, 0.0), "'A poor man wades in.': the music thins"),
    "LAMP5": (A("lamp", 1, 0.0), "'one tiny lamp': the warm dot"),
    "WINDOW": (A("window", 1, 0.0, "e"), "end of line 5"),
    "POUNCES": (A("pounces", 1, 0.0), "'the court pounces'"),
    "AHA": (A("Aha", 1, 0.0), "'Aha!': the stab"),
    "NOGOLD": (A("No", 1, 0.0), "'No gold.': the lid's clack"),
    "WEIRD": (A("weird", 1, 0.0), "'something weird happens': the question bend"),
    "BIRBAL7": (A("Birbal", 1, 0.0), "'Birbal,': his sly lick (the empty cushion)"),
    "ILL": (A("Ill", 1, 0.0), "'I'll come when my khichdi is cooked.'"),
    "NOON": (A("noon", 1, 0.0), "'At noon'"),
    "SUNSET": (A("sunset", 1, 0.0), "'At sunset'"),
    "DELIGHTED": (A("delighted", 1, 0.0), "'The court is delighted.': the mocking stir"),
    "DAL": (A("dal", 1, 0.0), "'dal.': he stands, the music stops dead"),
    "AND11": (A("And", 3, 0.0), "'And finds this.': the march stops dead"),
    "THIS": (A("this", 1, 0.0), "'this.': the reveal, the pot slides in"),
    "BIRBAL12": (A("Birbal", 2, 0.0), "'Birbal!': the emperor's scoff"),
    "BUT13": (A("But", 2, 0.0), "'But Birbal doesn't even look up.': his walking line"),
    "GIVE": (A("Give", 1, 0.0), "'Give it time.'"),
    "NEVER": (A("Itll", 1, 0.0), "'It'll never cook up there!': the outburst"),
    "WHY": (A("Why", 1, 0.0), "'Why not, Majesty?': the theme, calm"),
    "LAMP15": (A("lamp", 3, 0.0), "'than your lamp was.'"),
    "WAS": (A("was", 1, 0.0), "'was.'"),
    "MOON": (A("moon", 1, 0.0), "'the full moon.'"),
    "MOON_E": (A("moon", 1, 0.0, "e"), "end of 'moon.': the near-silence starts"),
    "WAIT": (A("Wait", 1, 0.0), "'Wait, what?'"),
    "WHAT_E": (A("what", 1, 0.0, "e"), "end of 'what?'"),
    "HEAT": (A("heat", 1, 0.0), "'heat spreads thin.': the warm lean"),
    "BONFIRE": (A("bonfire", 1, 0.0), "'bonfire?': the full warm chord"),
    "TWICE": (A("Twice", 1, 0.0), "'Twice as far': a quarter of the band"),
    "QUARTER": (A("quarter", 1, 0.0), "'a quarter'"),
    "TEN17": (A("Ten", 2, 0.0), "'Ten times as far': one instrument"),
    "HUNDREDTH": (A("hundredth", 1, 0.0), "'a hundredth.': one tiny note"),
    "LOOKS": (A("looks", 1, 0.0), "'Akbar looks at the pot.'"),
    "THEN2": (A("Then", 2, 0.0), "'Then he': the eyes go wide"),
    "LAUGHS": (A("laughs", 1, 0.0), "'laughs': THE THEME BURSTS"),
    "COIN": (A("coin", 1, 0.0), "'every coin.': the cadence"),
    "COIN_E": (A("coin", 1, 0.0, "e"), "end of 'coin.': the flourish in the gap"),
    "AND19": (A("And", 5, 0.0), "'And to this day'"),
    "WHEN19": (A("when", 2, 0.0), "'when a job drags on forever'"),
    "ASK": (A("ask", 1, 0.0, "e"), "end of 'ask:'"),
    "ARE19": (A("are", 2, 0.0), "'are you cooking Birbal ki khichdi?'"),
    "LAST": (A("khichdi", 2, 0.0), "the last word 'khichdi?' (bed -12 dB under it, no loud SFX)"),
    "LAST_E": (A("khichdi", 2, 0.0, "e"), "end of the last word: the button"),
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
        the first hit there, the rest keep their spacing) or one by one ("name#2": s); "name#n" past the table's
        count ADDS hits (picture_sync.mjs writes every hit it finds)"""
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
            kmax = max(ks)
            ts = (ts + [ts[-1]] * kmax)[: max(len(ts), kmax)]
            ts = [(_ov(f"{self.name}#{k + 1}") or (x, None))[0] for k, x in enumerate(ts)]
            n_ = OVERRIDES.get(self.name + "#n")
            if n_ is not None:
                ts = ts[: int(n_)]
        return sorted(ts)


S_2, S_4b, S_4c, S_5, S_6, CUT1, S_9a, S_9b, CUT2, S_12, S_15, MATCH1, S_17b, MATCH2, CUT3, S_18c, S_19a, S_19b = (
    M(k) for k in ("S_2", "S_4b", "S_4c", "S_5", "S_6", "CUT1", "S_9a", "S_9b", "CUT2", "S_12", "S_15", "MATCH1", "S_17b",
                   "MATCH2", "CUT3", "S_18c", "S_19a", "S_19b"))
LEAD = 2 / 30   # a reaction lands 2 f before its word (fx_beats LEAD)

# The defaults below mirror the scenes' own formulas (word + offset); picture_sync.mjs pins every one to the picture
# (events.json). Multi-hit events list ONE default hit: the picture's hit list (name#1..name#n) replaces it.
EVENTS = [
    # ================= 1 HOOK: the courtyard, winter morning =================
    Ev("amb_morning", START, S_2 + 0.3, "the courtyard, winter morning: thin cold air, sparrows and a parakeet on the red stone, a far peacock"),
    Ev("fire_twig1", START, S_2 + 0.3, "THE TWIG FIRE's crackle (the warm dot in sound): small, close, never loud"),
    Ev("twig1_toss", ("hung", 1, -0.13), None, "the twig leaves his fingers (hook HOOK_T.twig - 2 f): a tiny dry flick"),
    Ev("twig1_land", ("hung", 1, 0.05), None, "the twig lands in the flame (courtyard_cast twigFlare): a crackle burst, the flames jump"),
    Ev("pot_in", ("ten", 1, -0.1), None, "the pot slides in at the top on its rope sling: a slow rope creak, a soft sway"),
    Ev("drum1", ("waited", 1, 0.28), None, "'and waited.': his fingers drum once on his knee (pose chin)", times=[A("waited", 1, 0.28)]),
    # ================= 2-4a THE LAKE AT DUSK =================
    Ev("amb_dusk", S_2 - 0.2, S_4b + 0.3, "the lake at dusk: water lapping the ghat, the townsfolk murmuring, evening birds, a cold breeze"),
    Ev("casket_lower", ("dare", 1, -0.62), ("dare", 1, -LEAD), "the bearers lower the casket on its pole: the rope sling creaks under the weight"),
    Ev("casket_land", ("dare", 1, -LEAD), None, "the CASKET lands on the stand (dust puff): a heavy wooden thud + the coins inside chink"),
    Ev("pole_drop", ("dare", 1, 0.75), None, "the bare carrying pole hits the sand (lake.ts PL_DROP + 0.16 s): a wooden knock, a bounce 0.1 s later"),
    Ev("emp_walk3", ("Emperor", 1, -0.35), None, "the emperor strides down off his platform to the ghat: soft boots on stone", times=[A("Emperor", 1, -0.35)]),
    Ev("lid_lift3", ("thousand", 1, -LEAD), None, "the lid lifts on 'thousand': a hinge creak + THE GOLD SHIMMER as the light spills"),
    Ev("crowd_step", ("anyone", 1, 0.08), None, "on 'anyone' the crowd steps back together: a shuffle of feet on sand"),
    Ev("emp_stepdown", ("icecold", 1, -0.74), None, "one step down the ghat (two footfalls on wet stone)", times=[A("icecold", 1, -0.74), A("icecold", 1, -0.51)]),
    Ev("dip_touch", ("icecold", 1, -LEAD), None, "his fingertip touches the water: a tiny plip and two rings"),
    Ev("yelp", ("icecold", 1, 0.06), None, "the emperor's YELP at the cold: a short high 'yip!' (small, under the word)"),
    Ev("plume_yelp", ("icecold", 1, 0.06), None, "THE PLUME SHOOTS UP: the plume's 'boing' spring"),
    Ev("emp_stepback", ("lake", 1, 0.05), None, "he hops back up onto the landing", times=[A("lake", 1, 0.05), A("lake", 1, 0.28)]),
    Ev("pm_breath", ("sunrise", 1, -0.32), None, "the poor man takes ONE deep breath"),
    Ev("pm_shawl", ("sunrise", 1, 0.22), None, "his shawl falls on the top step: a soft cloth flop"),
    Ev("wade", ("poor", 1, -0.1), ("in", 2, 0.1, "e"), "he wades down the ghat, deeper with each step: water sloshing round his legs", times=[A("poor", 1, -0.1)]),
    # ================= 4b-5 NIGHT: one held note, the chattering teeth =================
    Ev("amb_night", S_4b - 0.3, S_6 + 0.3, "the lake at midnight: crickets, a far frog, still water lapping, the guards' bonfire crackling across the sand"),
    Ev("teeth_night", ("At", 1, 0.0), None, "CHATTERING TEETH as a wood-block rhythm: the jaw clapping shut every 4 frames in bursts (anim.ts chatterVis)",
       times=[A("At", 1, 0.0)]),
    Ev("bonfire1", S_4b - 0.3, S_6 + 0.3, "the guards' bonfire across the sand at midnight (they toast their hands): a low roar and crackle"),
    Ev("dawn_birds", S_4c, S_6 + 0.3, "first light: the crickets thin, two early birds"),
    Ev("guard_wakes", ("How", 1, -0.02), None, "'How?': the dozing guard wakes with a start: a little snort"),
    # ================= 6 SUNRISE: "No gold" =================
    Ev("amb_sunrise", S_6 - 0.2, CUT1, "sunrise by the lake: peach fog, morning birds, water lapping, the crowd's low murmur"),
    Ev("drips6", S_6, CUT1, "water dripping off the poor man: small plips onto the stone"),
    Ev("emp_flick6", ("No", 1, -LEAD - 0.2), None, "the emperor flicks two fingers: a tiny dry flick"),
    Ev("lid_shut6", ("No", 1, -LEAD + 0.1), None, "THE LID's CLACK on 'No gold': it falls from FX.T.shut6 and hits closed 3 f later (wood on wood, a coin chink), bounces, lands again 0.25 s later"),
    # ================= 7 THE COURT (morning) =================
    Ev("amb_court7", CUT1, M("S_8", 0.2), "the emperor's hall: big sandstone air, glowing braziers ticking, sparrows in the jali (cut with the picture)"),
    Ev("murmur7", ("Next", 1, 0.1), M("S_8", 0.2), "the courtiers murmur at the empty cushion (whispering pairs)"),
    Ev("mess_run", ("Birbal", 1, 0.1), ("court", 2, 0.02), "the messenger bursts in at a run: quick sandal steps on the carpet", times=[A("Birbal", 1, 0.2)]),
    Ev("mess_pant", ("Birbal", 1, 0.1), M("S_8", 0.15), "the messenger PANTS, winded, until the crossfade"),
    Ev("mess_stop", ("court", 2, 0.02), None, "he stops DEAD: a sandal skid"),
    Ev("mess_salute", ("court", 2, 0.02), None, "the court salute (palm to the forehead, about f 919-925): a quick sleeve swish"),
    # ================= 8, 9a, 9b BIRBAL AT HOME (v2.4) =================
    Ev("amb_home8", M("S_8", -0.15), M("S_9a", 0.3), "Birbal's courtyard, morning: thin cold air, sparrows on the red stone"),
    Ev("fire_home", M("S_8", -0.15), M("S_10", 0.2), "his twig fire, close (the hook's close frame)"),
    Ev("twig8_toss", ("cooked", 1, -0.03), None, "on 'cooked' he flicks the twig in (home HOME_T.twig - 2 f)"),
    Ev("twig8_land", ("cooked", 1, 0.23), None, "it lands: a crackle burst, the flames jump"),
    Ev("amb_noon9a", M("S_9a", -0.2), M("S_9b", 0.3), "a WINTER noon (no cicadas in a North Indian January): a spotted dove's soft coo, a black kite whistling high and far, sparrows"),
    Ev("fan9a", ("noon", 1, 0.1), None, "he fans the tiny fire lazily: a slow palm-leaf whoosh", times=[A("noon", 1, 0.1)]),
    Ev("amb_eve9b", M("S_9b", -0.2), M("S_10", 0.3), "sunset at home: the evening hush, mynas and parakeets going to roost far off"),
    # ================= 10 THE COURT (sunset) =================
    Ev("amb_court10", M("S_10", -0.2), CUT2, "the hall at sunset: big sandstone air, braziers, candles (cut with the picture)"),
    Ev("drum_court", ("delighted", 1, 0.0), None, "the emperor's fingers drum on his knee (chin on fist)", times=[A("delighted", 1, 0.0)]),
    Ev("giggle", ("court", 3, -0.05), ("dal", 1, 0.08), "the rivals giggle over their stirring mime, then laugh outright (they stop dead on 'dal')"),
    Ev("laugh10", ("Indias", 1, 0.0), None, "'India's cleverest man': the rivals burst out laughing"),
    Ev("rival_slaps", ("Indias", 1, 0.35), None, "the laughing rivals slap their thighs (court_act pose kneeslap)", times=[A("Indias", 1, 0.35)]),
    Ev("twitch", ("cleverest", 1, 0.04), None, "the emperor's EYE TWITCH: a tiny comic spring 'dink' on each",
       times=[A("cleverest", 1, 0.04), A("man", 2, 0.1), A("beaten", 1, 0.02), A("beaten", 1, 0.3)]),
    Ev("emp_stand", ("dal", 1, 0.0), None, "on 'dal' he STANDS so fast: a robe whoosh, the bolster creaks"),
    Ev("plume_dal", ("dal", 1, 0.03), None, "the plume WHIPS bolt upright: the big 'boing'"),
    # ================= 11-15 THE ARGUMENT (courtyard, blue hour) =================
    Ev("amb_blue", CUT2, MATCH1 + 0.2, "the courtyard at blue hour: first crickets, a far dog, the city settling, the cold air"),
    Ev("fire_twig2", CUT2, MATCH1 + 0.2, "the twig fire crackling (louder in TALK, where it is close)"),
    Ev("march", ("So", 1, 0.0), ("And", 3, 0.05), "the emperor MARCHES in: boot stomps on stone", times=[A("So", 1, 0.0)]),
    Ev("march_stop", ("And", 3, 0.05), None, "he stops DEAD: a stomp, a jangle of his sash"),
    Ev("fan_slow", ("So", 1, 0.3), None, "Birbal's palm-leaf fan, slow strokes at the fire", times=[A("So", 1, 0.3)]),
    Ev("mrrp", ("cat", 1, 0.0, "e"), None, "the cat's one offended 'mrrp' (with its look, ARGUE_T.catLook; just after the word 'cat?')"),
    Ev("twig13_toss", ("doesnt", 1, 0.05), None, "Birbal flicks one twig into the fire"),
    Ev("twig13_land", ("doesnt", 1, 0.35), None, "it lands: a crackle burst, the flames jump"),
    Ev("fan3", ("even", 1, 0.3), None, "quick fan strokes at the flame", times=[A("even", 1, 0.3), A("even", 1, 0.63)]),
    Ev("arms_up14", ("Itll", 1, 0.0), None, "'It'll never cook up there!': both arms thrown up (robe whoosh)"),
    Ev("stamp14", ("never", 1, 0.0), None, "a stamp on 'never'"),
    Ev("plume14", ("Itll", 1, 0.0), ("there", 1, 0.45), "the plume VIBRATES bolt upright: a quivering spring"),
    Ev("fan_point", ("My", 2, 0.0), None, "the fan points: the fire, the pot, the lamp (three soft swishes)",
       times=[A("My", 2, 0.0), A("is", 3, 0.0), A("than", 1, 0.0)]),
    # ================= 16-17 THE EXPLANATION (the lake, last night) =================
    Ev("amb_night2", MATCH1 - 0.2, MATCH2 + 0.25, "the lake at night again: crickets, a far frog, still water"),
    Ev("bonfire", MATCH1 - 0.2, MATCH2 + 0.25, "the guards' BONFIRE: a low roar + crackle (close and big in the tile view)"),
    Ev("spark_leaves", ("across", 1, -0.15), None, "one dim spark leaves the lamp: a tiny crackle"),
    Ev("spark_trail", ("across", 1, -0.15), ("less", 1, -LEAD), "the spark drifts down the gold thread: a faint fizzing sparkle"),
    Ev("spark_dies", ("less", 1, -LEAD), None, "it dies in his palm: the small 'tss'"),
    Ev("moon_settles", ("moon", 1, -0.4), None, "the moon's silver glow settles on him: a soft glassy shimmer"),
    Ev("teeth_explain", ("Hes", 3, 0.0), None, "chattering teeth (the man in 16 / 17a, guard 3 in 17b)", times=[A("Hes", 3, 0.0)]),
    Ev("ray_lean", ("heat", 1, -LEAD), None, "'heat': the first warm strokes lean out of the flames: a warm whoosh"),
    Ev("phew", ("bonfire", 1, 0.0, "e"), None, "the bundle reaches guard 1 (one pace, fx T.rayReach1): 'phew!', too hot (just after the word 'bonfire?')"),
    Ev("fan_flutter", ("bonfire", 1, 0.15), None, "guard 1 fans himself hard: a palm-leaf flutter", times=[A("bonfire", 1, 0.15)]),
    Ev("sigh", ("away", 1, -0.4), None, "the rays reach guard 2 (two paces): a content sigh"),
    Ev("ray_spark0", ("Ten", 2, -LEAD), None, "the lone spark leaves the fire: a tiny crackle"),
    Ev("ray_spark_dies", ("hundredth", 1, -LEAD), None, "it dies in guard 3's palm: the same 'tss' as shot 16"),
    # ================= 18-19 THE PAYOFF =================
    Ev("amb_blue2", MATCH2 - 0.2, S_19b + 0.5, "the courtyard at blue hour again"),
    Ev("fire_twig3", MATCH2 - 0.2, S_19b + 0.5, "the twig fire crackling"),
    Ev("plume_wide", ("Then", 2, -LEAD), None, "'Then he': the eyes go wide, the plume shoots up: boing"),
    Ev("laugh", ("laughs", 1, -LEAD), ("pays", 1, 0.0), "THE LAUGH: a big belly laugh, held under the narration (it bursts in the cut's first frames)"),
    Ev("knee_slap", ("laughs", 1, 0.3), None, "the knee slap", times=[A("laughs", 1, 0.3)]),
    Ev("lid_lift18", ("pays", 1, -LEAD), None, "the lid lifts on 'pays': hinge creak + THE GOLD SHIMMER"),
    Ev("take", ("every", 1, -0.04), None, "the casket into the poor man's arms: the coins shift, a soft 'oof' as he sags"),
    Ev("guest_coins", S_19a, S_19b + 0.5, "19a: the guest hugs his casket and rocks: soft coin jingles"),
    # ================= 19b TODAY =================
    Ev("amb_today", S_19b - 0.5, END, "TODAY: a far city by day (traffic, a scooter, a crow, a far horn), the scaffolding's net in the breeze"),
    Ev("stove", S_19b - 0.5, END, "the chai stove's soft blue-flame hiss"),
    Ev("sip19", ("drags", 1, 0.35), None, "the contractor's long slurp of chai (the glass at his lips: PAYOFF_T.sip + 0.35 s)"),
    Ev("foot_tap", ("job", 1, 0.0), None, "the owner's tapping foot", times=[A("job", 1, 0.0)]),
    Ev("fan_today", ("when", 2, 0.3), None, "the contractor fans the stove", times=[A("when", 2, 0.3)]),
    Ev("cooker", ("on", 1, -0.02), None, "a NEIGHBOUR'S PRESSURE COOKER WHISTLES THREE TIMES (far, through a wall): someone's khichdi is done",
       times=[A("on", 1, -0.02), A("speakers", 1, -0.05), A("ask", 1, 0.0, "e")]),
    # ================= the transitions: soft air, never loud =================
    Ev("air_cut1", CUT1, None, "HARD CUT 1: a soft air puff"),
    Ev("air_cut2", CUT2, None, "HARD CUT 2: a soft air puff"),
    Ev("air_match1", MATCH1, None, "MATCH 1: a soft airy swell through the 12 f dissolve"),
    Ev("air_match2", MATCH2, None, "MATCH 2: a soft airy swell"),
    Ev("air_cut3", CUT3, None, "HARD CUT 3: a soft air puff"),
]
EV = {e.name: e for e in EVENTS}

# ================================================================ music: sections + tempo grids
# section: (name, start, end, description). Sections change on the 3 HARD CUTS (the music cuts with the picture) and
# overlap across the dissolves (the outgoing part rings into the dissolve, the incoming one starts soft).
SECTIONS = [
    ("hook", START, S_2, "THE THEME's first statement (D Khamaj): tanpura, the sly walking line (pizzicato), light tabla, bansuri; the pot's swarmandal glide on 'ten'"),
    ("dare", S_2, S_4b, "the lake at dusk: the theme on sarangi over a keherwa tabla; gold shimmer on 'thousand', a tip-toe on 'anyone', a sting on 'ice-cold'; thins as he wades"),
    ("midnight", S_4b, S_5, "ONE HELD NOTE over the lake at midnight (bansuri Pa, breathy), the teeth chattering as the rhythm; first light lifts it a step"),
    ("lamp", S_5, S_6, "'one tiny lamp': a tiny ting for the warm dot, the held note blooms into a hopeful bansuri phrase"),
    ("pounce", S_6, CUT1, "'the court pounces': a creeping pizzicato, a stab on 'Aha!', the sarangi deflates on 'No gold.'; cut with the picture"),
    ("court", CUT1, M("S_8"), "the court, morning: a quirky pizzicato + tabla; a question bend on 'weird', Birbal's lick on 'Birbal', a tabla run under the messenger"),
    ("home", M("S_8"), S_9a, "Birbal at home: his reply in his own theme (bansuri over the walking line), a santoor Pa as the twig lands on 'cooked'"),
    ("noon", S_9a, S_9b, "noon (time dissolve, at home): the motif again, slower and lower on sarangi, a sigh on 'still cooking'"),
    ("sunset", S_9b, M("S_10"), "sunset (time dissolve, at home): slower still, one tired note a beat, the sigh sinks"),
    ("mock", M("S_10"), CUT2, "back in court: the mocking stir in unison, the laughing; it STOPS DEAD on 'dal'"),
    ("march", CUT2, S_12, "the march (tabla on every stomp), stop dead on 'And', the reveal swell on 'this'"),
    ("talk", S_12, S_15, "TALK: a pompous scoff on 'Birbal!', a hole for the cat, Birbal's sly walking line + a lazy bansuri on 'Give it time', the outburst"),
    ("answer", S_15, MATCH1, "'Why not, Majesty?': the theme, calm, on bansuri; it lifts toward the lamp and holds into MATCH 1"),
    ("fact", MATCH1, M("WHAT_E"), "the rhyme: the held note returns; the spark's descent; the moon's shimmer; NEAR-SILENCE before 'Wait, what?'"),
    ("explain", M("WHAT_E"), MATCH2, "the explainer: full and warm on 'bonfire', a quarter of the band on 'Twice', one tiny note on 'hundredth'"),
    ("look", MATCH2, CUT3, "'Akbar looks at the pot.': a slow question (sarangi rising), the tick-tock of thinking"),
    ("laugh", CUT3, S_19a, "the laugh: THE THEME BURSTS, full and warm, through the payment; a tabla tihai in the gap after 'coin.'"),
    ("today", S_19a, END, "'And to this day': the theme softly, then today; holes for the three cooker whistles; -12 dB under 'khichdi?'; the button"),
]
SEC = {s[0]: s for s in SECTIONS}


class Grid:
    """tempo grid: beat b -> seconds d + b * spb. From two markers `beats` apart (count adjusted into lo..hi bpm), or a
    fixed spb with the downbeat on an anchor"""
    def __init__(self, name, a, b=None, beats=None, lo=96.0, hi=124.0, unit=1, down=None, spb=None):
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


THEME_SPB = 0.6     # the theme's tempo: 100 bpm


def grids():
    G = {}
    G["hook"] = Grid("hook", START, M("WAITED"), 7, 96, 112)                               # 'An' .. 'waited' (~107)
    G["dare"] = Grid("dare", A("legend", 1), spb=THEME_SPB)                                 # the theme from 'legend'
    G["court"] = Grid("court", A("Next", 1), A("Birbal", 1), 6, 90, 112)                   # (~98)
    G["sunset"] = Grid("sunset", A("delighted", 1), M("DAL"), 5, 92, 128)                  # the mocking stir
    G["march"] = Grid("march", M("CUT2"), M("AND11"), 3, 110, 150)                         # a stomp a beat (~138)
    G["talk"] = Grid("talk", M("BUT13"), M("GIVE"), 3, 84, 110)                            # Birbal's walk (~94)
    G["answer"] = Grid("answer", M("WHY"), spb=THEME_SPB)
    G["explain"] = Grid("explain", M("WHAT_E"), M("BONFIRE"), 4, 90, 124)                  # (~100)
    G["laugh"] = Grid("laugh", M("LAUGHS"), spb=THEME_SPB, down=M("LAUGHS"))               # the theme bursts on 'laughs'
    G["today"] = Grid("today", M("WHEN19"), M("LAST"), 6, 90, 120)                         # the last walk to 'khichdi'
    return G


# THE STRESSED WORDS (the words a listener must catch: the nouns and verbs that carry each line, every punch word):
# qa_audio.py checks that no SFX masks any of them and that the bed stays under each; mix.py reports them in cues.md.
# (label, word, occurrence)
STRESSED = [
    ("Indian", "Indian", 1), ("hung", "hung", 1), ("pot", "pot", 1), ("ten", "ten", 1), ("fire#1", "fire", 1), ("waited", "waited", 1),
    ("legend", "legend", 1), ("dare", "dare", 1), ("Akbar", "Akbar", 1), ("thousand", "thousand", 1), ("gold", "gold", 1),
    ("anyone", "anyone", 1), ("ice-cold", "icecold", 1), ("sunrise", "sunrise", 1), ("poor", "poor", 1), ("wades", "wades", 1),
    ("midnight", "midnight", 1), ("shivering", "shivering", 1), ("dawn", "dawn", 1), ("blue", "blue", 1), ("standing", "standing", 1),
    ("staring", "staring", 1), ("lamp#1", "lamp", 1), ("window", "window", 1), ("pounces", "pounces", 1), ("Aha", "Aha", 1),
    ("warm", "warm", 1), ("No", "No", 1), ("gold#2", "gold", 2), ("Next", "Next", 1), ("weird", "weird", 1), ("smartest", "smartest", 1),
    ("Birbal#1", "Birbal", 1), ("skips", "skips", 1), ("khichdi#1", "khichdi", 1), ("cooked", "cooked", 1), ("noon", "noon", 1),
    ("cooking#2", "cooking", 2), ("sunset", "sunset", 1), ("cooking#3", "cooking", 3), ("delighted", "delighted", 1),
    ("cleverest", "cleverest", 1), ("beaten", "beaten", 1), ("dal", "dal", 1), ("marches", "marches", 1), ("finds", "finds", 1),
    ("this", "this", 1), ("Birbal!", "Birbal", 2), ("cooking#4", "cooking", 4), ("hiding", "hiding", 1), ("cat", "cat", 1),
    ("look", "look", 1), ("Give", "Give", 1), ("time", "time", 1), ("never", "never", 1), ("cook", "cook", 1), ("there", "there", 1),
    ("Majesty", "Majesty", 1), ("fire#2", "fire", 2), ("closer", "closer", 1), ("lamp#3", "lamp", 3), ("right", "right", 1),
    ("across", "across", 1), ("lamp#4", "lamp", 4), ("less", "less", 1), ("moon", "moon", 1), ("Wait", "Wait", 1), ("what", "what", 1),
    ("heat#1", "heat", 1), ("thin", "thin", 1), ("bonfire", "bonfire", 1), ("Twice", "Twice", 1), ("quarter", "quarter", 1),
    ("Ten", "Ten", 2), ("hundredth", "hundredth", 1), ("looks", "looks", 1), ("pot#2", "pot", 2), ("fire#3", "fire", 3),
    ("laughs", "laughs", 1), ("pays", "pays", 1), ("coin", "coin", 1), ("day", "day", 1), ("job", "job", 1), ("drags", "drags", 1),
    ("forever", "forever", 1), ("Hindi", "Hindi", 1), ("ask", "ask", 1), ("cooking#5", "cooking", 5), ("Birbal#4", "Birbal", 4),
    ("khichdi?", "khichdi", 2),
]


def resolve_times(spec):
    """list of anchors -> seconds"""
    return [anc(x).t for x in spec]


def words():
    return WORDS


def report():
    print(f"length {DUR:.4f} s = {N} samples = {TOTAL_F:.2f} frames ({LENGTH_SRC}); {len(WORDS)} words ({os.path.basename(WORDS_PATH)}), "
          f"last ends {WORDS[-1]['e']:.2f} s; overrides: {len(OVERRIDES)}")
    print("\nMARKERS")
    for k, (a, d) in MARK_DEF.items():
        t = mark(k)
        ov = " [events.json]" if k in OVERRIDES else ""
        print(f"  {k:<10} {t:8.3f} s  f {t * FPS:7.1f}  default {a.t:8.3f}{ov}  {a!r:<44} {a.ctx()}")
    print("\nEVENTS")
    for e in EVENTS:
        s = f"  {e.name:<15} {e.t:8.3f} s  f {e.t * FPS:7.1f}  default {e.at.t:8.3f}"
        if e.to is not None:
            s += f" -> {e.t1:8.3f} s"
        if e.kw.get("times"):
            ts = e.times()
            s += f"  {len(ts)} hits " + ", ".join(f"{x:.2f}" for x in ts[:8]) + (" ..." if len(ts) > 8 else "")
        print(s + f"   {e.at!r}  {e.at.ctx()}" + ("  [events.json]" if e.overridden else ""))
    print("\nSECTIONS")
    for n, a, b, _d in SECTIONS:
        print(f"  {n:<10} {a.t:8.3f} -> {b.t:8.3f} s   (f {a.t * FPS:6.1f} -> {b.t * FPS:6.1f})")
    print("\nGRIDS")
    for k, g in grids().items():
        print(f"  {k:<9} beat0 {g.d:8.3f} s  {g.spb:.4f} s/beat = {g.bpm:6.2f} bpm  beats {g.beats}")
    for w in WARNINGS:
        print("WARNING", w)


if __name__ == "__main__":
    report()
