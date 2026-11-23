# THE single editable event table of the Mysore rockets short ("The Fireworks in America's Anthem") soundtrack. Every
# SFX event, every music section boundary, every music hit and every transition is anchored to a WORD of the narration,
# never to a raw time:
#     shorts/rockets/voice/words.json   ([{w, s, e, p}] word onsets / ends in seconds; 252 tokens, the LOCKED voice)
#     shorts/rockets/voice/voice.wav    (the take itself, read by mix.py)
# so a new voice take only needs a re-run. Picture sync without code edits:
#     shorts/rockets/audio/length.json  {"frames": 2255} (30 fps): the exact mix length (= src/videos/rockets TOTAL)
#     shorts/rockets/audio/events.json  {"event or marker name": seconds} (or [start, end]) overrides any named time
#                                       below with the absolute time of the picture frame (picture_sync.mjs writes it)
#
# Anchor syntax: ("lit", 1, -0.02) = onset of the 1st "lit" in words.json, minus 0.02 s.
#   (word, occurrence, offset_s[, "e"]): "e" anchors to the word's END instead of its onset.
#   Matching ignores case and punctuation ("It's" = "its", "Mysore's" = "mysores", "-foot" = "foot"); digits stay
#   digits ("1780"). The transcript's known quirks: "Hide" = the whispered "Light", "Polilur" = "Pollilur",
#   "rocket's" (norm "rockets") = "rockets'" in "the rockets' red glare" (it is the 6th "rockets").
#   Mid(a, b) = the frame nearest the midpoint of two anchors (a crossfade centre: shots.ts gapFrame()).
#   Frames(a, k) = the anchor's frame + k frames (the hard cuts: shots.ts cutBefore = word frame - 2).
#   Ref("X1", +0.1) = another named marker / event (+ offset), so a re-synced marker drags its dependants along.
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
WORDS_PATH = os.environ.get("ROCKETS_WORDS") or os.path.join(ROOT, "shorts", "rockets", "voice", "words.json")
VOICE_PATH = os.environ.get("ROCKETS_VOICE") or os.path.join(ROOT, "shorts", "rockets", "voice", "voice.wav")
LENGTH_PATH = os.path.join(HERE, "length.json")
EVENTS_PATH = os.path.join(HERE, "events.json")

FPS = 30
SR = 48000
DEFAULT_LEN = 2255 / 30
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
TOTAL_F = DUR * FPS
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
    """the frame (30 fps) nearest the midpoint of two anchors: a crossfade centre (shots.ts gapFrame)"""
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


def jsround(x):
    """JavaScript Math.round (half up), as the picture's frame maths (shots.ts) uses it"""
    return math.floor(x + 0.5)


def hh(i, s=0.0):
    """timing.ts hh(): the engine's deterministic hash in [0, 1) (FX volleys scatter their launches with it)"""
    v = math.sin(i * 127.1 + s * 311.7) * 43758.5453
    return v - math.floor(v)


# ================================================================ markers (shots, music sections, hits)
# The picture's shot boundaries (src/videos/rockets/shots.ts): 15 crossfades centred on the shot start (gapFrame = the
# middle of the pause before a line; 17b on "crowd" - 2 f) and 4 HARD CUTS 2 frames before the first word of the new
# line ("But", "You", "and" #7, "Not"). Each is a marker, so events.json (picture_sync.mjs) can move it.
MARK_DEF = {
    "X2": (Mid(("them", 1, 0, "e"), ("Its", 1)), "crossfade into shot 2: the macro's rise -> the plain (f 124)"),
    "X3": (Mid(("British", 1, 0, "e"), ("When", 1)), "crossfade into shot 3: the British camp (f 241)"),
    "X4": (Frames(("they", 1), -2), "6 f crossfade into shot 4: the laughing faces + the Diwali bubble (2 f before 'they'; f 340)"),
    "CUT1": (Frames(("But", 1), -2), "HARD CUT 1: the British camp -> Hyder Ali on his elephant (f 429)"),
    "X6": (Mid(("them", 2, 0, "e"), ("And", 3)), "crossfade into shot 6: NIGHT at the camp (f 530)"),
    "X7": (Mid(("firework", 1, 0, "e"), ("Then", 1)), "crossfade into shot 7: DAWN, the square forms (f 741)"),
    "X8": (Mid(("happens", 1, 0, "e"), ("One", 1)), "crossfade into shot 8: the ride-along ladder (f 834)"),
    "X9": (Mid(("pond", 1, 0, "e"), ("Somewhere", 1)), "crossfade into shot 9: inside the square, the carts (f 1023)"),
    "X10": (Mid(("up", 2, 0, "e"), ("By", 1)), "crossfade into shot 10: Baillie's palanquin (f 1109)"),
    "CUT2": (Frames(("You", 1), -2), "HARD CUT 2: the white smoke -> the CHART (f 1212)"),
    "X12": (Mid(("pressure", 1, 0, "e"), ("Ever", 1)), "THE shape-match dissolve: the iron tube end -> the cooker lid (f 1365)"),
    "X13": (Mid(("first", 2, 0, "e"), ("Mysores", 2)), "crossfade back to the chart: iron (f 1498)"),
    "X14": (Mid(("distance", 1, 0, "e"), ("Nineteen", 1)), "crossfade into 14a: SERINGAPATAM 1799, golden (f 1600)"),
    "CUT3": (Frames(("and", 7), -2), "HARD CUT 3: Seringapatam -> the ship at sea (f 1683)"),
    "X15": (Mid(("England", 1, 0, "e"), ("An", 2)), "crossfade into 15: WOOLWICH (f 1735)"),
    "X16": (Mid(("himself", 1, 0, "e"), ("In", 5)), "crossfade into 16: FORT McHENRY, night rain (f 1860)"),
    "X17": (Mid(("poem", 1, 0, "e"), ("So", 2)), "crossfade into 17a: DAWN, the giant flag (f 2010)"),
    "X17B": (Frames(("crowd", 1), -2), "crossfade into 17b: the STADIUM (on 'crowd' - 2 f; f 2049)"),
    "CUT4": (Frames(("Not", 1), -2), "HARD CUT 4: the stadium -> 1780, Hyder looks up (f 2203)"),
    # ---- music hits / sync points
    "LIT": (A("lit", 1, -0.04), "the rocket man lets go: the LAUNCH on 'lit' (hook TIMES.launch; the hook's band hit)"),
    "LAUGH": (A("laugh", 1, 0.0), "the officers burst out laughing (the fife's 'ha-ha-ha')"),
    "BUBBLE": (A("Diwali", 1, -0.07), "the Diwali thought bubble pops in (camp TIMES.bubble)"),
    "HIDE": (A("Hide", 1, 0.0), "Hyder's whispered 'Light them.' starts (the bed nearly vanishes)"),
    "HIDE_E": (A("them", 2, 0.0, "e"), "end of the whisper: the soft 'dhom', the fuses catch"),
    "RIGHT": (A("right", 1, 0.0), "'the British are right': the smug fife 'ta-da'"),
    "CLINK": (A("cannonball", 1, 0.05 + 10 / 30), "the officer's cup back down on its saucer after the sip (his k -> 0.12 key + 10 f)"),
    "BATTLE": (A("Battle", 1, 0.0), "'Then the Battle of Pollilur begins': drums + nadaswaram war call"),
    "WEIRD": (A("weird", 1, 0.0), "'something weird happens': the riser into the ladder"),
    "ONE": (A("One", 1, 0.0), "ladder step 1 ('One rocket.'): Sa"),
    "FIFTY": (A("fifty", 1, 0.0), "ladder step 2 ('Then fifty.'): Ri"),
    "HUNDREDS": (A("hundreds", 1, 0.0), "ladder step 3 ('Then hundreds,'): Ga -> the battle groove"),
    "CANNON": (A("cannon", 1, -0.04), "the British cannon answers (the camera's small kick)"),
    "STONES": (A("stones", 1, 0.0), "'like stones on a pond' (battle grid beat 8)"),
    "BLOW": (A("blow", 1, 0.0), "'blow up': the music stops for the tumbril blasts"),
    "MID": (A("mid", 1, 0.0), "'By mid-morning': the deflated British fife (surrender grid beat 0)"),
    "WAVING": (A("waving", 1, 0.0), "the handkerchief waves (surrender grid beat 2)"),
    "WAIT": (A("Wait", 1, 0.0), "'Wait, what?' (no music under it)"),
    "WHAT_E": (A("what", 1, 0.0, "e"), "end of 'what?': the sting, then the explainer"),
    "YOU": (A("You", 1, 0.0), "'You see': the explainer groove (chart grid beat 0)"),
    "HOLD": (A("paper", 2, -0.12), "the paper tube starts to strain on 'And paper' (CHART_CUE.swell as explain.ts sets it)"),
    "PFFT": (A("only", 1, -2 / 30), "the paper tube BURSTS on 'only' (CHART_CUE.burst as explain.ts sets it)"),
    "EVER": (A("Ever", 1, 0.0), "kitchen grid beat 0"),
    "WHISTLE": (A("whistle", 1, -0.06), "the cooker whistle lifts and screams (KITCHEN_CUE.whistle)"),
    "THICK": (A("thick", 1, 0.0), "'THICK metal': the heavy chord (before the third whistle on 'metal')"),
    "METAL": (A("metal", 1, 0.0), "'metal.': the third whistle (KITCHEN_CUE.metal; kitchen grid beat 5)"),
    "PSWELL": (A("paper", 3, -0.1), "the paper cooker swells (KITCHEN_CUE.swell)"),
    "PBURST": (A("burst", 1, 0.04), "the paper cooker bursts (KITCHEN_CUE.burst)"),
    "IRON0": (A("Mysores", 2, 0.0), "'Mysore's rockets were iron': the Indian motif returns (iron grid beat 0)"),
    "IRON": (A("iron", 2, 0.0, "e"), "the iron case 'clong' right after 'iron.'"),
    "PRESS": (A("pressure", 3, 0.0), "step 1 'More pressure' (CHART_CUE.ironPressure: the gauge swings)"),
    "PUSH": (A("push", 1, 0.0), "step 2 'more push' (CHART_CUE.paperBar)"),
    "LAUNCH": (A("more", 3, -0.05), "step 3: the iron rocket leaps on the last 'more' (CHART_CUE.launch as explain.ts sets it)"),
    "LID": (A("later", 1, -0.15), "the crate's lid drops shut (SERINGA_CUE.lid)"),
    "TAKE": (A("take", 1, 0.0), "'the British take Mysore's capital' (a sober British drum + brass)"),
    "CONGREVE": (A("Congreve", 1, 0.0), "'William Congreve': his proud flourish"),
    "NAMES": (A("names", 1, 0.0), "'names them after himself': the pompous fanfare starts"),
    "HIMSELF": (A("himself", 1, 0.0), "the fanfare's top chord on 'himself'"),
    "FIRES": (A("fires", 1, 0.0), "'Britain fires them': the drums' accent, the salvo"),
    "LAWYER": (A("lawyer", 1, 0.0), "'a lawyer watching from a ship': the storm music softens"),
    "SO": (A("So", 2, 0.0), "'So every time': dawn, the flag"),
    "SINGS": (A("sings", 1, 0.0), "'sings about': the stadium hushes"),
    "Q_THE": (A("the", 10, 0.0), "the anthem quote: 'the' (pickup)"),
    "Q_ROCK": (A("rockets", 6, 0.0), "the anthem quote: 'rock-'"),
    "Q_ETS": (A("rockets", 6, 0.27), "the anthem quote: '-ets''"),
    "Q_RED": (A("red", 1, 0.0), "the anthem quote: 'red'"),
    "Q_GLARE": (A("glare", 1, 0.0), "the anthem quote: 'glare' (held)"),
    "MORPH": (A("grandchild", 1, -0.06), "'grandchild': the music's morph, the held cornet A becomes the nadaswaram"),
    "COMET_MORPH": (A("Mysore", 2, -2 / 30), "the picture's morph: the stadium comet turns into a Mysore iron rocket on 'Mysore' (ANTHEM_T.morph)"),
    "MYSORE": (A("Mysore", 2, 0.0), "'from Mysore.': the motif lands on Sa"),
    "NOT": (A("Not", 1, 0.0), "the callback's first word"),
    "DIWALI2": (A("Diwali", 2, 0.0), "'Diwali' in the last line: the last soft musical touch"),
    "LAST": (A("firework", 2, 0.0), "the last word 'firework.' (bed -12 dB under it, no loud SFX)"),
    "LAST_E": (A("firework", 2, 0.0, "e"), "end of the last word"),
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


def _at(t, label):
    return At(t, label)


X2, X3, X4, CUT1, X6, X7, X8, X9, X10, CUT2, X12, X13, X14, CUT3, X15, X16, X17, X17B, CUT4 = (
    M(k) for k in ("X2", "X3", "X4", "CUT1", "X6", "X7", "X8", "X9", "X10", "CUT2", "X12", "X13", "X14", "CUT3", "X15", "X16",
                   "X17", "X17B", "CUT4"))

# Phase 2: the defaults below mirror the MERGED scenes' own formulas (picture_sync.mjs pins them to the picture);
# the Phase 1 FX-ROCKETS defaults kept for reference:
#   ladder(): hero launch "One" - 0.35 (3.2 s flight), fifty "fifty" - 0.35 (1.1 s spread), hundreds "hundreds" - 0.4
#   (1.9 s spread); skipPath(B["8.skipping"] - 0.25, {hops 4, len 8, speed 26}) bounces at +0.308 / 0.554 / 0.751 /
#   0.908 s; the first night: a volley of 9 from "night" - 0.6 over 3.2 s (launch = t0 + 3.2 * hh(i, 11)), 2.2 s flights.
SKIP_T0 = A("skipping", 1, -0.25)
SKIP_B = (0.3077, 0.5538, 0.7507, 0.9083)
NIGHT_V = sorted(3.2 * hh(i, 11) for i in range(9))

EVENTS = [
    # ================= HOOK (shots 1-2, morning plain): the lashing, the ember, the fuse, the LAUNCH on "lit" =================
    Ev("amb_plain", START, X3 + 0.35, "the Pollilur plain, morning: warm breeze in the palmyras, koel + mynas + parakeets, the Mysore army's far murmur"),
    Ev("elephant", ("gunpowder", 1, 0.0), X3 + 0.2, "Hyder's elephant sways under its parasol: chain bells clink slowly, a low content rumble"),
    Ev("cord_lash", START, ("tied", 1, -0.1), "the last turns of coir cord round the iron tube and the sword: rope rasps + creaks (hook.ts lash, rate 1.5)",
       times=[START, A("tied", 1, -0.53)]),
    Ev("cord_snap", ("tied", 1, -0.1), None, "the cord YANKED tight (hook TIMES.yank): a taut 'thwip' + a fibre creak"),
    Ev("match_fizz", ("tied", 1, 0.06), ("iron", 1, -0.05), "the partner's slow-match ember comes in: a soft glowing fizz"),
    Ev("fuse_spark", ("iron", 1, -0.05), None, "the fuse CATCHES (TIMES.fuseCatch): a bright crackle burst + a hiss"),
    Ev("fuse_burn", ("iron", 1, -0.05), ("lit", 1, -0.04), "the fuse sputters in his hands until the launch"),
    Ev("hook_launch", ("lit", 1, -0.08), ("lit", 1, 3.32), "THE LAUNCH on 'lit': ignition + the ripping hiss + the RISING WHISTLE (the film's first), flying off over the plain"),
    Ev("paddy_land", ("lit", 1, 3.32), None, "it comes down far off in the empty paddy (TIMES.launchEnd): a soft wet thump"),
    Ev("pullback", ("iron", 1, -0.1), ("iron", 1, 2.17), "the slow continuous pull-back and rise (REV0, 68 f): a long soft airy swell (no whoosh hit)"),
    Ev("march_far", ("Its", 1, -0.1), X3 + 0.2, "the scarlet columns marching far below: soft footfalls, staff knocks, a far kettledrum"),
    Ev("horse_far", ("war", 1, 0.25), None, "the drift toward the British camp: a far horse whinnies"),
    # ================= CAMP (shots 3-4, the doubters) =================
    Ev("amb_camp", X3 - 0.2, CUT1, "the British camp: canvas tents flapping, a halyard pinging the flagpole, far horses, camp murmur"),
    Ev("spyglass", ("spot", 1, -0.25), None, "the brass spyglass rises and snaps open (TIMES.spyglass): two sliding draws + a clink"),
    Ev("pennants", ("soldiers", 1, -0.03), ("rockets", 1, -0.2), "the focus racks out to the far columns: pennants fluttering far away"),
    Ev("laugh", ("laugh", 1, -0.12), ("Fireworks", 1, -0.02), "the officers start laughing (TIMES.laugh; soft under 'laugh.'), the HA-HA bursts in the gap after it"),
    Ev("chuckle", ("Fireworks", 1, 0.0, "e"), ("already", 1, 0.2, "e"), "they keep chuckling under 'Is it Diwali already?' (soft)"),
    Ev("knee_slap", ("Diwali", 1, 0.056), None, "the officer's knee-slap loop (rate 1.55 / s from TIMES.kneeslap): each SLAP",
       times=[A("Diwali", 1, 0.056), A("Diwali", 1, 0.701)]),
    Ev("bubble_pop", M("BUBBLE"), None, "the Diwali thought bubble pops in: a soft 'bloop' + shimmer"),
    Ev("sparklers", M("BUBBLE", 0.12), CUT1, "inside the bubble: sparklers fizz and diyas glow (tiny, sweet)"),
    # ================= HYDER (shot 5) =================
    Ev("amb_hyder", CUT1, X6 + 0.25, "beside Hyder's elephant: its slow breath, howdah creaks, the parasol fringe in the breeze, the army far off"),
    Ev("pen", CUT1, ("Hide", 1, -0.3), "Hyder's reed pen scratching along his letter (TIMES.penRate 1.35 lines / s), until the flick"),
    Ev("flick", ("Hide", 1, -0.3), None, "the two-finger flick (TIMES.flick, before the whisper): a tiny dry flick"),
    Ev("fuses_lit", M("HIDE_E", 0.005), M("HIDE_E", 0.94), "the rocket men's fuses catch in a ripple AFTER the whisper (TIMES.fuseT0 + fuseRipple): sparks + fizzes",
       times=[M("HIDE_E", 0.005), M("HIDE_E", 0.024), M("HIDE_E", 0.043)]),
    # ================= NIGHT (shot 6) =================
    Ev("amb_night", X6 - 0.1, X7 + 0.3, "night at the camp: crickets, a frog, the cook-fire crackling, a far sentry's cough"),
    Ev("night_rockets", ("night", 1, -0.5), ("anyone", 1, 0.0, "e"), "the first night's drunk rockets: launch fizzes + WOBBLY whistles (a cork volley of 6 + one zigzag close by)",
       times=sorted([A("night", 1, -0.5 + 2.4 * hh(i, 61)) for i in range(6)] + [A("zigzag", 1, -0.45)], key=lambda a: a.t)),
    Ev("flop", ("barely", 1, -0.05), ("barely", 1, 2.12), "one flops beside the officers' cook-pot (TIMES.flopLand -> flopOut): a clank, a hop, a skid, the SAD FIZZLE"),
    Ev("teacup", M("CLINK"), None, "the officer's cup comes back down to its saucer after the sip: a porcelain clink"),
    # ================= DAWN (shot 7) =================
    Ev("amb_dawn", X7 - 0.2, X8 + 0.2, "dawn behind the palmyras: first birds (a koel), cool wind, the square forming far off"),
    Ev("war_drums", ("Then", 1, 0.0), ("One", 1, -0.05), "Mysore's kettledrum camels roll out at dawn: far nagara strokes ON the dawn grid, growing"),
    Ev("square_form", ("Then", 1, 0.25), ("weird", 1, 0.0), "the British square forms on the rise: kit rattles, boots, a far sergeant's shout"),
    Ev("cheer", ("Polilur", 1, -0.35), ("weird", 1, -0.07), "the Highlanders cheer Mysore's scarlet columns (the wrong army): a ragged 'hurrah!' that FREEZES (battle SFX.freeze)"),
    # ================= THE LADDER (shot 8) =================
    Ev("rocket_one", ("One", 1, -0.6), ("One", 1, 0.4), "ONE rocket (SFX.heroLaunch -> heroLand, a 1 s flight): ignition + the RIPPING HISS + the RISING WHISTLE"),
    Ev("hero_land", ("One", 1, 0.4), None, "the hero rocket strikes the ground: a thud + red dust"),
    Ev("rockets_fifty", ("fifty", 1, -0.75), ("fifty", 1, 2.45), "THEN FIFTY: two volleys (32 low + 18 high): a ripple of launches + hisses and whistles"),
    Ev("rockets_hundreds", ("hundreds", 1, -0.7), ("hundreds", 1, 3.8), "THEN HUNDREDS: two volleys (150 + 110): a massed ripping roar, whistles everywhere, screaming in"),
    Ev("cannon", ("cannon", 1, -0.03), None, "the British guns answer (two muzzles, the camera's small kick on the first)",
       times=[A("cannon", 1, -0.03), A("cannon", 1, 0.38)]),
    Ev("cannon_far", ("screaming", 1, 0.1), None, "more guns far off (low booms in the smoke)",
       times=[A("screaming", 1, 0.1), A("fire", 1, 0.35), A("ground", 1, 0.05)]),
    Ev("skip", ("ground", 1, -1.077), ("ground", 1, -0.03), "skipper 1 bounds through the rank: hiss, three bounces (thud + red dust), the pass, it fizzles between the Highlander's feet",
       times=[A("ground", 1, -0.648), A("ground", 1, -0.305), A("ground", 1, -0.03)]),
    Ev("skip2", ("pond", 1, -1.063), ("pond", 1, -0.05), "skipper 2 bounds 'like stones on a pond': hiss, three bounces, the pass",
       times=[A("pond", 1, -0.648), A("pond", 1, -0.316), A("pond", 1, -0.05)]),
    Ev("battle_bed", X8 - 0.1, X10 + 0.3, "the battle: musket crackle, far guns, smoke wind, distant shouts (no screams)"),
    # ================= THE CARTS (shot 9) =================
    Ev("whizz", ("Somewhere", 1, 0.03), None, "rockets of the square's volley whizz over (passes, left / right)",
       times=[A("Somewhere", 1, 0.03), A("chaos", 1, -0.06), A("two", 1, 0.04)]),
    Ev("square_tense", X9 - 0.1, ("blow", 1, 0.0), "inside the square: rattling kit, nervous murmurs, a horse stamping"),
    Ev("tumbril_blast", ("blow", 1, 0.02), None, "the TUMBRILS blow (battle SFX.blast1 / blast2: flash + 0.07 s): crack + boom + fireball roar (held down under 'blow up', blooming after)",
       times=[A("blow", 1, 0.02), A("blow", 1, 0.32)]),
    Ev("hat_pop", ("blow", 1, 0.07), None, "the gunner's hat pops off on the blast (SFX.hatPop): a cartoon 'pop' + a little flutter"),
    Ev("debris", ("up", 2, 0.0), ("By", 1, 0.9), "debris rains down: a lid clatters, a wheel rolls and falls, round-shot thuds, splinters patter"),
    # ================= SURRENDER (shot 10) =================
    Ev("amb_after", X10 - 0.1, CUT2, "after the blast: smoke, crackling embers, a far gun, the square murmuring"),
    Ev("nail_bite", ("mid", 1, 0.05), ("commander", 1, -0.05), "Baillie bites his nails in the palanquin: tiny nibble clicks (very soft)"),
    Ev("kerchief", ("waving", 1, -0.45), ("handkerchief", 1, 0.35, "e"), "the white handkerchief flutters on his sword (SFX.kerchief): cloth flaps"),
    Ev("whiteout", Frames(("You", 1), -10), CUT2, "the smoke fades to white (SFX.whiteout, 8 f before the cut): a soft airy swell up into the cut"),
    # ================= THE CHART (shot 11) =================
    Ev("amb_chart", CUT2, X12 + 0.25, "the chart: a quiet study, parchment, a soft room tone"),
    Ev("chart_rustle", CUT2 + 0.03, None, "the parchment settles: a paper rustle on the cut"),
    Ev("paper_creak", M("HOLD"), M("PFFT"), "the paper tube strains from 'And paper' (CHART_CUE.swell): paper creaks and crackles, tension rising"),
    Ev("paper_pfft", M("PFFT"), None, "the paper tube BURSTS on 'only' (CHART_CUE.burst): a sad 'pfft' + a tear"),
    Ev("shape_match", X12 - 0.3, X12 + 0.35, "THE shape match (a lock: tube end = cooker lid): a hollow iron 'tunk' rings into the lid's click + steam"),
    # ================= THE KITCHEN (shot 12) =================
    Ev("amb_kitchen", X12 - 0.1, X13 + 0.25, "a modern Indian kitchen: the gas ring's blue roar, the cooker's boil, a ceiling fan, a far street"),
    Ev("cooker_whistle", M("WHISTLE"), None, "the pressure-cooker WHISTLE x1 x2 x3 on KITCHEN_CUE.whistle / blast / metal: the weight lifts and SCREAMS (the rocket's rising whistle again)",
       times=[M("WHISTLE"), A("blast", 1, -0.04), A("metal", 1, -0.08)]),
    Ev("pcooker_creak", M("PSWELL"), M("PBURST"), "the paper cooker swells: paper creaks"),
    Ev("pcooker_puff", M("PBURST"), None, "the paper cooker bursts: a sad little puff + paper scraps fluttering down"),
    # ================= IRON (shot 13) =================
    Ev("amb_chart2", X13 - 0.1, X14 + 0.25, "back at the chart: the quiet study"),
    Ev("iron_clang", M("IRON", 0.02), None, "the iron case: a dull heavy 'clong' (iron, not chrome) as the arrows bounce off its wall"),
    Ev("gauge", M("PRESS"), M("PRESS", 0.55), "the gauge needle swings into the red: a ratcheting tick-tick-tick + a ping at the stop"),
    Ev("iron_launch", M("LAUNCH", -0.02), X14 + 0.9, "the iron rocket leaps off the chart on the last 'more': ignition + ripping hiss + the RISING WHISTLE (the cooker rhyme)"),
    # ================= SERINGAPATAM (shot 14a) =================
    Ev("amb_seringa", X14 - 0.2, CUT3, "Seringapatam 1799, golden: the Kaveri flowing past the island fort, evening birds, far soldiers"),
    Ev("crate_lid", M("LID"), None, "the pine crate's lid drops shut: a hollow wooden THUD"),
    Ev("hammer", M("LID", 0.32), CUT3, "the artilleryman nails the lid: a blow per stressed word (VOYAGE_T.hammer)",
       times=[M("LID", 0.32), A("British", 6, -2 / 30), A("later", 1, 0.62), A("take", 1, -2 / 30), A("Mysores", 3, -2 / 30), A("capital", 1, -2 / 30)]),
    # ================= THE SEA (shot 14b) =================
    Ev("amb_sea", CUT3, X15 + 0.3, "the Madras roads: surf on the beach, the open swell, wind, the Indiaman's timbers, gulls"),
    Ev("surf", CUT3 + 0.12, None, "a wave breaks under the masula boat carrying the crate"),
    Ev("hoist", ("and", 7, 0.15), ("England", 1, 0.3), "the crate clears the boat and is hoisted aboard (VOYAGE_T.pull): rope through a block, the pulley creaking"),
    Ev("gull", ("end", 1, 0.0), None, "a gull cries over the Indiaman"),
    # ================= WOOLWICH (shot 15) =================
    Ev("amb_lab", X15 - 0.2, X16 + 0.2, "the Royal Laboratory at Woolwich: a whitewashed hall, far hammering, the Thames muffled outside"),
    Ev("lab_clinks", ("William", 1, 0.25), None, "copper tools and iron cases clink on the benches",
       times=[A("William", 1, 0.25), A("builds", 1, 0.1), A("ones", 1, 0.2)]),
    Ev("lift", ("inventor", 1, 0.1), None, "Congreve lifts the Mysore tube out of its velvet case (VOYAGE_T.lift): the lid, a soft cloth slide, the iron lifted"),
    Ev("jewel", ("inventor", 1, 0.32), None, "the jewel moment: a soft shimmer 'ting' as the tube comes up"),
    Ev("stencil", ("and", 8, -2 / 30), ("after", 1), "the painter's brush through the CONGREVE ROCKETS stencil (VOYAGE_T.stencil0 -> stencil1): brush dabs"),
    # ================= FORT McHENRY (shot 16) =================
    Ev("amb_storm", X16 - 0.25, X17 + 0.35, "Fort McHenry, night storm: heavy rain on the water and the decks, wind, waves slapping the hull"),
    Ev("thunder", X16 + 0.05, None, "thunder rolls over the harbour",
       times=[X16 + 0.05, A("lawyer", 1, -0.55)]),
    Ev("hero16", X16 - 0.2, ("fort", 1, -0.05), "the hero rocket arcing down over the fort (ANTHEM_T.hero0 -> hero1): a far falling whistle"),
    Ev("airburst", ("fort", 1, -0.05), None, "the BOMBS BURSTING IN AIR over the fort (fxin firework blooms at launch + 0.55 s: 1.5 f before 'fort' and 'watching'): a deep far BOOM + crackle each",
       times=[A("fort", 1, -0.05), A("watching", 1, -0.05)]),
    Ev("salvo", ("fires", 1, -0.25), None, "the 5-round volley rising from behind Erebus's hull on 'fires': launches rippling 0.2 s apart, the Congreve hiss",
       times=[A("fires", 1, -0.25 + 0.2 * k) for k in range(5)]),
    Ev("salvo_far", X16 + 0.15, None, "more high rounds and the background salvo (far hisses)",
       times=[X16 + 0.15, A("lawyer", 1, -0.9), A("lawyer", 1, -0.6), A("writes", 1, -0.2)]),
    Ev("scribble", ("writes", 1, 0.0), ("poem", 1, 0.1), "Key's pen on the back of the letter on 'writes', until his eyes close on 'poem'"),
    # ================= DAWN FLAG (shot 17a) =================
    Ev("amb_bay", X17 - 0.2, X17B + 0.3, "dawn after the storm: calm water lapping, light wind, dripping, a far bird"),
    Ev("flag", X17 - 0.05, X17B + 0.3, "the huge garrison flag flaps in the breeze (heavy wool)"),
    # ================= STADIUM (shot 17b) =================
    Ev("crowd", X17B - 0.1, CUT4, "the stadium: a huge crowd murmur that HUSHES on 'sings about', then swells with the pyro"),
    Ev("pyro", ("rockets", 6, -0.35), None, "the NEAR pyro comets on 'the rockets' red glare': a launch fizz each, a red burst 1.25 s later",
       times=[A("rockets", 6, -0.35 + dt) for dt in (0.0, 0.18, 0.33, 0.5, 0.7, 0.86)]),
    Ev("pyro_bed", ("rockets", 6, -0.22), CUT4 + 0.3, "the set-wide pyro along the barrier and the field: a bed of far launches, crackles and pops"),
    Ev("morph_rocket", ("singing", 1, -0.25), CUT4, "the hero comet rises (ANTHEM_T.comet0)... and on 'Mysore' TURNS INTO a Mysore iron rocket (COMET_MORPH): the fizz becomes the Mysore rip + rising whistle"),
    # ================= CALLBACK (shot 18) =================
    Ev("amb_callback", CUT4, END, "back on the 1780 plain: the hook's warm breeze and birds, the elephant's breath"),
    Ev("pen2", CUT4, ("bad", 1, 0.12), "Hyder's reed pen, until he looks up and it stops (callback TIMES.penStops)"),
    Ev("far_rocket", ("Not", 1, -0.25), ("Diwali", 2, 0.25), "the trail Hyder looks up at (TIMES.trailLaunch): ONE distant rocket whistle, gone before 'firework.'"),
]
EV = {e.name: e for e in EVENTS}

# ================================================================ music: sections + tempo grids
# section: (name, start, end, description). Sections change on the 4 HARD CUTS (the music cuts with the picture) and
# overlap across the crossfades (the outgoing band rings into the dissolve, the incoming one starts soft).
SECTIONS = [
    ("hook", START, X3, "NADASWARAM + THAVIL + ottu drone (D Hamsadhwani): the rocket motif rising with the lashing, the band hit on 'lit', the plain"),
    ("camp", X3, CUT1, "the British FIFE-AND-DRUM quickstep (G major 120): spyglass peering, 'ha-ha-ha' on 'laugh', a Diwali twinkle; stops dead on the cut"),
    ("hyder", CUT1, X6, "Hyder: cool and regal: tanpura + ottu, mridangam, a low nadaswaram phrase; drone only under 'Light them.'"),
    ("night", X6, X7, "smug fife 'ta-da' on 'right', then the sly night: pizzicato tiptoe, bassoon wobbles, a deflating 'wah', a dainty tea figure"),
    ("dawn", X7, X8, "dawn drums: kettledrums + thavil building, the nadaswaram war call on 'Battle', a weird riser into 'One'"),
    ("ladder", X8, X9, "'One' (Sa) / 'fifty' (Ri) / 'hundreds' (Ga): three tutti steps up, then the battle groove (137 bpm) climbing to high Sa on 'cannon'"),
    ("chaos", X9, X10, "the groove darkens into suspense under 'two British ammunition carts', then STOPS for the tumbril blasts"),
    ("surrender", X10, M("WAIT"), "the British fife theme DEFLATED (minor, limp drum) for the handkerchief; stop"),
    ("wait", M("WAIT"), CUT2, "silence under 'Wait, what?', then a tiny double-take sting after 'what?'"),
    ("chart", CUT2, X12, "the EXPLAINER (G major 123): pizzicato, bassoon staccato, glock; tension as the paper swells, a deflating slide on the 'pfft'"),
    ("kitchen", X12, X13, "the kitchen: the explainer with a mridangam flavour, holes for the three whistles, a heavy 'thick metal' chord, a sad 'wah' for the paper cooker"),
    ("iron", X13, X14, "'Mysore's rockets were iron': the nadaswaram motif returns proud (D); three steps up 'more pressure, more push, more distance' into the launch"),
    ("seringa", X14, CUT3, "Seringapatam: a harp gliss (time), the motif slow and dignified on nadaswaram, a sober British drum and brass on 'take'"),
    ("sea", CUT3, X15, "the SEA LILT (6/8): concertina, penny whistle, pizzicato bass"),
    ("woolwich", X15, X16, "Woolwich: the lilt as a workshop (bassoon, pizz, glock), a proud flourish on 'Congreve', a POMPOUS fanfare on 'names them after himself'"),
    ("mchenry", X16, X17, "dark rain-and-drums: military snare rolls, bass drum, low brass + string tremolo (D minor); softer for the lawyer"),
    ("dawnflag", X17, X17B, "the storm clears: a soft bright D-major chord swells (strings, choir, a cornet)"),
    ("stadium", X17B, CUT4, "hush; the ANTHEM QUOTE (<= 2 bars, solo cornet) on 'the rockets' red glare'; the held note bends into the nadaswaram motif on 'grandchild', full band to 'Mysore.'"),
    ("callback", CUT4, END, "the drone + a sly two-note nadaswaram tag; the bed -12 dB under 'firework.'; a tiny button"),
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
    G["hook"] = Grid("hook", START, M("LIT"), 6, 96, 124)                               # 'An' .. 'lit' = 6 beats (~105)
    G["camp"] = Grid("camp", A("officers", 1), M("LAUGH"), 6, 108, 132)                 # quickstep (~120)
    G["hyder"] = Grid("hyder", A("Mysores", 1), A("look", 1), 3, 84, 104)               # cool (~96)
    G["night"] = Grid("night", A("night", 1), A("barely", 1), 4, 96, 124)               # sly (~109)
    G["dawn"] = Grid("dawn", M("BATTLE"), M("ONE"), 4, 90, 112)                         # 'One' = beat 4 (~98)
    G["battle"] = Grid("battle", M("HUNDREDS"), M("STONES"), 8, 124, 146)               # 'cannon' ~ beat 4 (~137)
    G["surrender"] = Grid("surrender", M("MID"), M("WAVING"), 2, 70, 92)                # limp (~80)
    G["chart"] = Grid("chart", M("YOU"), M("HOLD"), 8, 112, 132)                        # explainer (~123)
    G["kitchen"] = Grid("kitchen", M("EVER"), M("METAL"), 5, 112, 134)                  # (~126)
    G["iron"] = Grid("iron", M("IRON0"), M("LAUNCH"), 6, 112, 134)                      # (~125)
    G["seringa"] = Grid("seringa", A("Nineteen", 1), M("TAKE"), 2, 62, 80)              # dotted-quarter lilt (~70)
    G["sea"] = Grid("sea", A("and", 7), A("England", 1), 2, 80, 100)                    # 6/8 lilt (~91)
    G["woolwich"] = Grid("woolwich", A("inventor", 1), M("NAMES"), 4, 76, 96)           # dotted-quarter (~82)
    G["mchenry"] = Grid("mchenry", A("1814", 1), A("fort", 1), 4, 100, 124)             # (~113)
    G["grand"] = Grid("grand", M("MORPH"), M("MYSORE"), 3, 128, 150)                    # 'grandchild' .. 'Mysore' (~143)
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
        if e.kw.get("times"):
            s += "  hits " + ", ".join(f"{x:.2f}" for x in e.times())
        print(s + f"   {e.at!r}  {e.at.ctx()}")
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
