# THE single editable event table of the "Queen's Khichdi" soundtrack. Every SFX event, every music section boundary,
# every music hit and every transition is anchored to a WORD of the narration (or to another named marker), never to a
# raw time, so a new voice take only needs a re-run:
#     shorts/queen/audio/words_canon.json  the CANONICAL script words with the times the picture uses (timing.ts CW,
#                                           written by picture_sync.mjs). Fallback: src/videos/queen/words.json (the
#                                           raw transcript; its quirks "10" = "ten", "kichdi" = "khichdi" are mapped)
#     public/queen/voice.wav               the LOCKED take (73.89 s), read by mix.py
# Picture sync without code edits (picture_sync.mjs writes both from the film's own code):
#     shorts/queen/audio/length.json  {"frames": 2217} (30 fps): the exact mix length (= src/videos/queen TOTAL)
#     shorts/queen/audio/events.json  {"event or marker name": seconds | [start, end], "name#k": hit k} overrides any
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
RAW_WORDS_PATH = os.path.join(ROOT, "src", "videos", "queen", "words.json")
WORDS_PATH = os.environ.get("QUEEN_WORDS") or (CANON_PATH if os.path.exists(CANON_PATH) else RAW_WORDS_PATH)
VOICE_PATH = os.environ.get("QUEEN_VOICE") or os.path.join(ROOT, "shorts", "queen", "voice", "voice.wav")
LENGTH_PATH = os.path.join(HERE, "length.json")
EVENTS_PATH = os.path.join(HERE, "events.json")

FPS = 30
SR = 48000
DEFAULT_LEN = 2231 / 30
WARNINGS = []
_RAW_FIX = {}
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
# Every shot boundary of src/videos/queen/shots.ts is a marker S_<label> (its first frame; a dissolve is CENTRED on
# it). 3 HARD CUTS 2 frames before their word (CUT1 = S_7 "Next", CUT2 = S_11 "So", CUT3 = S_18b "Then"), the two
# MATCHES (MATCH1 = S_16, MATCH2 = S_18a), the time dissolves 4c / 9a / 9b / 19b, the crossfades 2 / 4b / 6 / 12 / 15 /
# 17b / 18c / 19a, and the joins (no transition). picture_sync.mjs pins every one to its frame.
MARK_DEF = {
    "IRIS1": (At(103 / 30, "iris 1"), "the opening iris (f 103)"),
    "S_2": (A("bombay", 1, -0.1), "shot 2: Bombay 1912"),
    "S_4": (A("but", 1, -0.05), "shot 4: the shutter claps (line 4)"),
    "S_5": (A("so", 1, -0.05), "shot 5: the orbit, the dancing girls"),
    "MARRIED": (A("married", 1, 0.0), "already married: the door, the stop-time sting"),
    "S_7": (A("stuck", 1, -0.05), "shot 7: the restaurant, the cook"),
    "FOUND": (A("found", 1, -0.05), "Found my queen: the motif again"),
    "S_9": (A("the", 3, -0.05), "shot 9: the cook says yes"),
    "S_10": (A("but", 3, -0.05), "shot 10: the moustache problem"),
    "S_11": (A("and", 1, -0.05), "shot 11: the father"),
    "OVER": (A("over", 1, -0.05), "Over my dead body: the full stop"),
    "BODY_E": (A("body", 1, 0.0, "e"), "end of body."),
    "S_12": (A("so", 2, -0.05), "shot 12: the cups montage"),
    "S_13": (A("off", 2, -0.1), "shot 13: the swipe"),
    "HIT": (A("hit", 1, 0.0), "a hit: the gasp and claps"),
    "S_14": (A("then", 3, -0.05), "shot 14: the cinema hall"),
    "COUGH0": (At(52.95, "cough"), "the cough starts (in the voice): music and effects stop"),
    "COUGH1": (At(53.42, "cough end"), "the cough ends"),
    "SITA": (A("sita", 1, 0.0), "Sita: the comic sting"),
    "S_16": (A("indian", 1, -0.05), "shot 16: the film strip"),
    "S_17": (A("you", 1, -0.05), "shot 17: silent films"),
    "VOICE": (A("voice", 1, 0.0), "voice: one big sad chord"),
    "S_18": (A("on", 1, -0.05), "shot 18: the stage"),
    "S_19": (A("ever", 1, -0.05), "shot 19: the boys school"),
    "IRIS2": (At(2090 / 30, "iris 2"), "the closing iris (f 2090)"),
    "S_20": (A("so", 4, -0.05), "shot 20: the finale"),
    "LAST": (A("heroine", 2, 0.0), "the last word heroine. (bed -12 dB under it)"),
    "LAST_E": (A("heroine", 2, 0.0, "e"), "end of the last word: the button"),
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


S_2, S_4, S_5, S_7, S_9, S_10, S_11, S_12, S_13, S_14, S_16, S_17, S_18, S_19, S_20 = (
    M(k) for k in ("S_2", "S_4", "S_5", "S_7", "S_9", "S_10", "S_11", "S_12", "S_13", "S_14", "S_16", "S_17", "S_18", "S_19", "S_20"))
LEAD = 2 / 30

EVENTS = [
    Ev("razor", ("shave", 1, -0.12), None, "the barber razor drawn: a bright metallic shing"),
    Ev("mous_hook", ("moustache", 1, 0.4), None, "the moustache soft pop and float away"),
    Ev("iris1", M("IRIS1"), None, "the opening iris: a soft whup"),
    Ev("amb_street", ("bombay", 1, -0.35), S_5 + 0.3, "Bombay 1912: crowd, crows, a far tram bell, bullock-cart bells, a vendor call, a faint sea"),
    Ev("crank_a", ("shooting", 1, 0.0), ("hes", 1, 0.0), "the hand-cranked camera ticks over Phalke first film"),
    Ev("shutters", ("but", 1, 0.15), None, "six shutter claps, one per woman pull (the rhythm of the shot)",
       times=[A("but", 1, 0.15), A("then", 1, 0.15), A("no", 1, 0.1), A("respectable", 1, 0.15), A("family", 1, 0.15), A("lets", 1, 0.2)]),
    Ev("door", ("married", 1, 0.12), None, "the dancers door shuts on married"),
    Ev("tin_lid", ("stops", 1, 0.3), None, "the tea tin lid snaps"),
    Ev("kettle", ("tea", 1, -0.3), ("found", 1, -0.3), "the kettle steam, soft, behind the staring"),
    Ev("coins", ("yes", 1, 0.25), None, "five coin clinks, 0.15 s apart, on five",
       times=[A("yes", 1, 0.25), A("yes", 1, 0.4), A("yes", 1, 0.55), A("yes", 1, 0.7), A("yes", 1, 0.85)]),
    Ev("cup_set", ("sits", 1, 0.15), None, "a cup set down"),
    Ev("cups_stack", ("down", 1, 0.15), None, "cups stacking", times=[A("down", 1, 0.15), A("wins", 1, 0.2), A("father", 3, -0.15)]),
    Ev("swipe", ("off", 2, -0.05), None, "the razor shing on the swipe"),
    Ev("mous_pop", ("comes", 1, 0.2), None, "the moustache soft pop and float"),
    Ev("crank_b", ("camera", 2, 0.35), ("hit", 1, -0.3), "The camera rolls: the crank ticks"),
    Ev("gasp", ("hit", 1, 0.0), None, "the audience gasp on hit"),
    Ev("claps_hit", ("hit", 1, 0.3), None, "the audience claps"),
    Ev("amb_hall", ("then", 3, -0.3), At(52.85, "before the cough"), "the hall: murmurs and the projector whirr, stopping before the cough"),
    Ev("amb_hall2", ("sita", 1, 0.4), ("wait", 1, 0.0), "the hall again after the cough: a few stifled splutters"),
    Ev("strip", ("first", 3, 0.0), None, "the film strip ticks", times=[A("first", 3, 0.0), A("role", 1, 0.1), A("husband", 1, 0.25), A("wife", 1, 0.2)]),
    Ev("flower", ("man", 1, 0.4), None, "a flower thud at the screen"),
    Ev("footlights", ("on", 1, 0.0), ("ever", 1, -0.05), "the footlights soft fizz"),
    Ev("roller", ("stage", 1, -0.1), None, "the screen roller rattle on stage"),
    Ev("beep", ("queen", 3, 0.5), None, "a parent phone-camera beep"),
    Ev("claps19", ("laughing", 1, 0.35), None, "the parents claps"),
    Ev("steps", At(586 / 30, "wife steps"), At(603 / 30, "wife steps end"), "the wifes footsteps to the dancers door (picture frames 586-603)"),
    Ev("swish", At(366 / 30, "curtain"), None, "a curtain swish (picture frame 366)"),
    Ev("yank", At(371 / 30, "girl"), None, "the little girl yanked back from a sill (frame 371)"),
    Ev("bubble_pop", At(1103 / 30, "bubble"), None, "the fathers stick pops the picture bubble (frame 1103)"),
    Ev("knee", At(1234 / 30, "knee"), None, "the fathers knee slap (frames 1232-1240)"),
    Ev("thumps", At(53.01, "thumps"), None, "the neighbours three soft back-thumps after the cough burst", times=[At(53.01, "t1"), At(53.17, "t2"), At(53.33, "t3")]),
    Ev("iris2", M("IRIS2"), None, "the closing iris: a soft whup"),
]
EV = {e.name: e for e in EVENTS}

SECTIONS = [
    ("hook", START, S_2, "a stab, then THE CASTING MOTIF (harmonium, clarinet) under the razor"),
    ("walk", S_2, S_4, "Bombay: a light walking two-step (plucked bass, block, light tabla), the clarinet lilt"),
    ("claps", S_4, S_5, "the shutter claps ARE the rhythm; the band is a thin pulse"),
    ("dancers", S_5, S_7, "the orbit swells and settles; the dancers sly sarangi lick; a stop-time sting on married"),
    ("cook", S_7, S_10, "soft and warm, steam: harmonium pad; the motif returns on Found my queen; coins"),
    ("moust", S_10, S_11, "pensive: the problem of the moustache"),
    ("father", S_11, S_12, "the father: a pompous low harmonium bass + tabla dagga; a full STOP for Over my dead body"),
    ("cups", S_12, S_13, "the cups montage, quicker: double-time block and tabla"),
    ("roll", S_13, S_14, "a shing on the swipe, a lift on The camera rolls, the band swells to hit"),
    ("hall", S_14, M("COUGH0"), "the hall: harmonium + tabla as if played live under the screen"),
    ("cough", M("COUGH0"), M("SITA"), "THE COUGH: music out; a comic sting lands on Sita"),
    ("strip", M("SITA"), S_17, "the pizzicato motif on the film strip, a projector tick"),
    ("silent", S_17, S_18, "silent films: gentle; one big sad chord on voice"),
    ("stage", S_18, S_19, "the footlights, a stage tune"),
    ("school", S_19, S_20, "the motif on a cheap school keyboard, claps"),
    ("finale", S_20, END, "THE MOTIF IN FULL, a button on heroine; loops into the hook"),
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


THEME_SPB = 60.0 / 110.0     # 110 bpm, two-step


def grids():
    G = {}
    G["hook"] = Grid("hook", START, spb=THEME_SPB, down=At(0.0, "hook"))
    G["walk"] = Grid("walk", S_2, spb=THEME_SPB)
    G["dancers"] = Grid("dancers", S_5, spb=THEME_SPB)
    G["cook"] = Grid("cook", S_7, spb=THEME_SPB)
    G["found"] = Grid("found", M("FOUND"), spb=THEME_SPB)
    G["father"] = Grid("father", S_11, spb=THEME_SPB)
    G["cups"] = Grid("cups", S_12, spb=THEME_SPB)
    G["roll"] = Grid("roll", S_13, spb=THEME_SPB)
    G["hall"] = Grid("hall", S_14, spb=THEME_SPB)
    G["strip"] = Grid("strip", S_16, spb=THEME_SPB)
    G["stage"] = Grid("stage", S_18, spb=THEME_SPB)
    G["school"] = Grid("school", S_19, spb=THEME_SPB)
    G["finale"] = Grid("finale", S_20, spb=THEME_SPB)
    return G


STRESSED = [
    ("India", "indias", 1), ("shave", "shave", 1), ("moustache", "moustache", 1), ("Bombay", "bombay", 1), ("Phalke", "phalke", 1),
    ("camera", "camera", 1), ("king", "king", 1), ("queen", "queen", 1), ("respectable", "respectable", 1), ("woman", "woman", 1),
    ("act", "act", 1), ("refuse", "refuse", 1), ("fortune", "fortune", 1), ("marry", "marry", 1), ("married", "married", 1),
    ("stuck", "stuck", 1), ("tea", "tea", 1), ("staring", "staring", 1), ("cook", "cook", 1), ("delicate", "delicate", 1),
    ("Found", "found", 1), ("queen#2", "queen", 2), ("yes", "yes", 1), ("five", "five", 1), ("rupees", "rupees", 1),
    ("son", "son", 1), ("mourn", "mourn", 1), ("alive", "alive", 1), ("Over", "over", 1), ("dead", "dead", 1), ("body", "body", 1),
    ("wins", "wins", 1), ("Off", "off", 2), ("rolls", "rolls", 1), ("hit", "hit", 1), ("weird", "weird", 1), ("Ramayana", "ramayana", 1),
    ("Rama", "rama", 1), ("Sita", "sita", 1), ("Wait", "wait", 1), ("what", "what", 1), ("Indian", "indian", 1),
    ("double", "double", 1), ("husband", "husband", 1), ("wife", "wife", 1), ("silent", "silent", 1), ("voice", "voice", 1),
    ("stage", "stage", 1), ("women", "women", 1), ("school", "school", 1), ("queen#3", "queen", 3), ("laughing", "laughing", 1),
    ("chai", "chai", 1), ("cook#4", "cook", 4), ("heroine", "heroine", 2),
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
