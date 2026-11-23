# THE single editable event table of the Diwali soundtrack. Everything (every SFX event, every music section
# boundary, every music hit) is anchored to a WORD of the narration plus an offset in frames (30 fps), never to an
# absolute frame, so a new voice take only needs a re-run (no edits):
#     src/videos/diwali/words.json   (word onsets/ends in seconds; frame = round(s * 30), like timing.ts wf())
#     shorts/diwali/voice/voice.wav  (the take itself, read by mix.py)
# Total length = ceil(last word end * 30) + 14 frames (2000 f = 66.667 s = 3,200,000 samples for the current take).
#
# Anchor syntax: W("city [lit] lamps", off=0) = onset frame of "lit" in the phrase "city lit lamps" (+ off frames).
#   - the [bracketed] word is the anchor (default: the first word); edge="e" anchors to the word's END
#   - "a|b" = alternatives (first that matches wins); occ=k = k-th occurrence of the phrase
#   - matching ignores case/punctuation, maps digits to words (14 -> fourteen, 52 -> fiftytwo) and is tolerant of
#     tokens being split or merged ("fifty-two" / "fifty two" / "52"); an unmatched phrase falls back to the best
#     fuzzy match (warning printed) and only fails if nothing is close.
import json
import math
import os
import difflib

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
WORDS_PATH = os.environ.get("DIWALI_WORDS") or os.path.join(ROOT, "src", "videos", "diwali", "words.json")
VOICE_PATH = os.environ.get("DIWALI_VOICE") or os.path.join(ROOT, "shorts", "diwali", "voice", "voice.wav")

FPS = 30
SPF = 1600                                   # 48 kHz samples per frame
WORDS = json.load(open(WORDS_PATH, encoding="utf-8"))
TOTAL = math.ceil(WORDS[-1]["e"] * FPS - 1e-9) + 14
DUR = TOTAL / FPS
fr = lambda f: f / FPS                       # frame -> seconds
jsround = lambda x: int(math.floor(x + 0.5))  # JS Math.round (timing.ts wf())

# ---------------------------------------------------------------- word matching
_ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen " \
        "seventeen eighteen nineteen".split()
_TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()


def _num(n):
    if n < 20:
        return _ONES[n]
    if n < 100:
        return _TENS[n // 10] + (_ONES[n % 10] if n % 10 else "")
    if n < 1000:
        return _ONES[n // 100] + "hundred" + (_num(n % 100) if n % 100 else "")
    return str(n)


def norm(w):
    w = w.lower().replace("’", "'")
    out, num = "", ""
    for ch in w + " ":
        if ch.isdigit():
            num += ch
            continue
        if num:
            out += _num(int(num)) if len(num) < 4 else num
            num = ""
        if ch.isalnum():
            out += ch
    return out


_TOK = [norm(w["w"]) for w in WORDS]
_STARTS = []
_pos = 0
for _t in _TOK:
    _STARTS.append(_pos)
    _pos += len(_t)
_JOINED = "".join(_TOK)
WARNINGS = []


def _tok_at(ch):
    lo = 0
    for i, s in enumerate(_STARTS):
        if s <= ch:
            lo = i
        else:
            break
    return lo


def find(phrase, occ=1):
    """index of the anchor word of `phrase` (see header)"""
    for alt in phrase.split("|"):
        parts = alt.split()
        focus = next((i for i, p in enumerate(parts) if p.startswith("[")), 0)
        toks = [norm(p.strip("[]")) for p in parts]
        P = "".join(toks)
        fch = sum(len(t) for t in toks[:focus])
        hits, k = [], _JOINED.find(P)
        while k >= 0:
            if k in _STARTS:
                hits.append(k)
            k = _JOINED.find(P, k + 1)
        if len(hits) >= occ:
            return _tok_at(hits[occ - 1] + fch)
    # fuzzy fallback on the token stream (first alternative)
    parts = phrase.split("|")[0].split()
    focus = next((i for i, p in enumerate(parts) if p.startswith("[")), 0)
    toks = [norm(p.strip("[]")) for p in parts]
    best, bi = 0.0, None
    seen = 0
    for i in range(len(_TOK)):
        for L in (len(toks) - 1, len(toks), len(toks) + 1):
            if L < 1 or i + L > len(_TOK):
                continue
            r = difflib.SequenceMatcher(None, "".join(toks), "".join(_TOK[i:i + L])).ratio()
            if r > best + 1e-9:
                best, bi = r, i
    if bi is None or best < 0.72:
        raise ValueError(f"timeline.py: anchor phrase not found in words.json: {phrase!r} (best fuzzy {best:.2f})")
    WARNINGS.append(f"anchor {phrase!r}: no exact match, fuzzy {best:.2f} -> word {bi + focus} {WORDS[bi + focus]['w']!r}")
    return min(bi + focus, len(WORDS) - 1)


class W:
    """word anchor -> frame. W(...) + 3 / - 3 shift it."""
    def __init__(self, phrase, off=0, edge="s", occ=1):
        self.phrase, self.off, self.edge, self.occ = phrase, off, edge, occ

    def __add__(self, d):
        return W(self.phrase, self.off + d, self.edge, self.occ)

    def __sub__(self, d):
        return W(self.phrase, self.off - d, self.edge, self.occ)

    @property
    def i(self):
        return find(self.phrase, self.occ)

    @property
    def f(self):
        return jsround(WORDS[self.i][self.edge] * FPS) + self.off

    @property
    def t(self):
        return self.f / FPS

    def __repr__(self):
        e = " (end)" if self.edge == "e" else ""
        o = f" {self.off:+d} f" if self.off else ""
        occ = f" #{self.occ}" if self.occ != 1 else ""
        ph = self.phrase.split("|")[0]
        return '"' + ph + '"' + occ + e + o


class At:
    """absolute frame (only for the file's start / end)"""
    def __init__(self, f, label):
        self.f, self.label = f, label

    @property
    def t(self):
        return self.f / FPS

    def __add__(self, d):
        return At(self.f + d, f"{self.label} {d:+d} f")

    def __sub__(self, d):
        return At(self.f - d, f"{self.label} {-d:+d} f")

    def __repr__(self):
        return self.label


START = At(0, "start")
END = At(TOTAL, "end")

# ================================================================ key anchors shared by music + SFX
FLASH = W("[ask] in ayodhya") - 4            # white flash after the hook (story.ts FLASH_AT)
PLINK5 = W("five [different] answers")       # first of the five comic plinks (4 f apart)
WORLD = W("a [world] record")                # Ayodhya hit
KING = W("its [king] bali|and [king] bali")  # royal fanfare + nagara
THREE, STEPS = W("boy [three] steps"), W("three [steps] of")
UNLUCKY = W("[unluckily]")                   # stop-time + comic sting
TWO = W("[two] steps covered")               # the magical rise lands here (Vamana is a giant)
BOOM1 = W("covered [earth]") - 1             # giant footstep 1 (picture: foot lands ~1 f before "earth")
SKY = W("and [sky]") - 2                     # giant footstep 2 + cloud whoosh (foot lands ~2 f before "sky")
HEAD = W("own [head]")                       # soft bonk
KALI_TO = W("belongs [to] kali")             # Bengal bar 2 / conch
SCRATCH = W("[and] those are only")          # record scratch (right after "Kali.")
JAIN = W("[for] jains")
SIKH = W("[for] sikhs")
CALL = W("[so] ask five")                    # callback
LAST = W("tell [you]", edge="e")             # end of the last word
FINAL = LAST + 3                             # final hit
LAMP_A, LAMP_B = W("so [eighteen] kings"), W("lamps [instead]")


def lamps18():
    """the 18 lamps lit by the 18 kings: frames (evenly spread over 'eighteen' .. 'instead'); music bell plucks and
    SFX ignites both use this list, the picture should light lamp k at frame lamps18()[k]"""
    a, b = LAMP_A.f, LAMP_B.f
    return [a + k * (b - a) / 17 for k in range(18)]


# ================================================================ SFX event table
class Ev:
    def __init__(self, name, at, to=None, desc="", **kw):
        self.name, self.at, self.to, self.desc, self.kw = name, at, to, desc, kw

    @property
    def f(self):
        return self.at.f

    @property
    def f1(self):
        return self.to.f if self.to is not None else None


EVENTS = [
    # ---- HOOK (courtyard, night)
    Ev("bell_open", W("[ask] five indians"), None, "soft temple bell (tuned to Sa) + shimmer: opens on the diya flame"),
    Ev("pullback", W("[ask] five indians"), W("celebrate [diwali]"), "gentle pull-back whoosh off the flame"),
    Ev("plinks5", PLINK5, None, "five quick comic plinks, five different timbres (five different answers), 4 f apart", step=4, n=5),
    Ev("flash_whoosh", FLASH - 5, FLASH, "reverse swell into the white flash"),
    # ---- AYODHYA (ghats, night)
    Ev("vimana", W("in [ayodhya]") - 1, W("fourteen [years]") + 3, "Pushpaka vimana: magic chimes + soft glide L->R"),
    Ev("crowd_cheer", W("[ram] came|[rama] came"), W("[after] fourteen") + 4, "festive crowd cheer/murmur on the ghats (distant, tasteful)"),
    Ev("lamp_cascade", W("city [lit] lamps"), W("to [guide] him"), "lamp-ignite 'fwip' cascade along the ghat"),
    Ev("ignite_mass", W("over [two] and a half|over [twentyfive]|over [twopointfive]"), W("[a] world record"),
       "massive ignition shimmer cascade, rising (2.5 million diyas)"),
    Ev("firework_record", WORLD, None, "firework burst on 'world'"),
    Ev("crackle_record", W("world [record]"), W("[ask] in goa"), "firework crackle tail"),
    # ---- GOA (street, pre-dawn)
    Ev("dawn_birds", W("[ask] in goa"), W("[so] goans"), "dawn birds: koel calls, mynas/sparrows"),
    Ev("chakra", W("krishna [killed]"), None, "Sudarshana chakra spinning whoosh"),
    Ev("impact_groan", W("the [demon] narakasura") + 3, None, "impact thud + comic demon groan"),
    Ev("kids_hammer", W("goans [build]"), W("giant [demons]"), "kids cheering + bamboo hammering (effigy building)"),
    Ev("fire_whoosh", W("[burn] them"), W("[ask] a merchant"), "big fire WHOOSH + fire crackle to the next scene"),
    Ev("rooster", W("before [sunrise]") - 3, None, "rooster crow (sunrise), distant"),
    # ---- GUJARAT / OCEAN / ACCOUNT BOOKS
    Ev("coin_jingle", W("its [lakshmis] night"), W("lakshmis [night]"), "coin jingle (Lakshmi)"),
    Ev("ocean", W("[the] goddess of wealth"), W("[so] they worship"), "cosmic milk ocean swell"),
    Ev("lotus", W("who [rose] from"), None, "lotus bloom chime"),
    Ev("churn", W("the [churning] ocean"), None, "low churning rumble"),
    Ev("puja_bell", W("they [worship]"), None, "small puja bell"),
    Ev("book_thump", W("worship [brand]"), None, "account book thump on the desk"),
    Ev("page_flip", W("worship [brand]") + 6, None, "page flip"),
    Ev("sparkle_books", W("[account] books"), W("account [books]"), "sparkle on the new books"),
    # ---- BALI (palace, golden -> sky)
    Ev("nagara", KING, None, "royal nagara drum hit (with the music fanfare)"),
    Ev("tiny_bell", W("a [little] boy"), None, "tiny bell (the little boy)"),
    Ev("plinks3", THREE, STEPS, "three soft plinks on 'three steps' (evenly spread)", n=3),
    Ev("water_pour", W("[bali] never broke") - 4, W("a [promise]", edge="e") - 1, "water poured from the kamandalu (promise ritual)"),
    Ev("ting_promise", W("a [promise]") - 3, None, "'ting': the promise is sealed"),
    Ev("uhoh", UNLUCKY, W("[unluckily]", edge="e"), "comic 'uh-oh' sting: 'uh' on the word, 'oh~' in the gap after it (music stops dead)"),
    Ev("magic_rise", W("[the] boy was vishnu"), TWO, "magical rising whoosh + growing rumble (Vamana grows)"),
    Ev("boom1", BOOM1, None, "giant footstep BOOM 1 (earth)"),
    Ev("boom2", SKY, None, "giant footstep BOOM 2 + cloud whoosh (sky)"),
    Ev("bonk", HEAD, None, "soft bonk: foot on Bali's head (gentle, Bali is honoured)"),
    Ev("slide_whistle", W("[he] lives below") + 2, W("below the [earth]") + 3, "slide whistle down + little rumble (Bali sinks)"),
    # ---- DOORWAY VISIT
    Ev("aarti", W("but [visits]") - 2, W("[ask] in bengal"), "aarti bell ringing + sparkler fizz + small happy cheer"),
    # ---- BENGAL (dhak rhythm itself is in the MUSIC stem)
    Ev("conch", KALI_TO + 1, SCRATCH, "conch (shankh) blast, cut by the record scratch"),
    Ev("firework_kali", W("to [kali]") + 2, None, "firework over the Kali lane"),
    # ---- TWIST
    Ev("scratch", SCRATCH, None, "RECORD SCRATCH (the music tape-stops with it)"),
    Ev("arrivals", W("the [hindu] answers") - 4, W("hindu [answers]", edge="e") - 2, "two sets of footsteps arriving (Jain woman, Sikh man)"),
    # ---- JAIN (serene: no comedy)
    Ev("shimmer_up", W("attained [nirvana]"), None, "ethereal rising shimmer (nirvana)"),
    Ev("shimmer_down", W("[the] light of knowledge"), W("left the [world]"), "reverse shimmer down: the light fades"),
    Ev("lamps18", LAMP_A, LAMP_B, "18 gentle lamp ignites (the 18 kings), with the music's 18 bell plucks", n=18),
    # ---- SIKH (reverent: no comedy)
    Ev("fw_distant1", W("its [bandi]|its [bundi]|its [bandhi]") - 2, None, "distant firework over the Golden Temple (soft)"),
    Ev("fw_distant2", W("[divas]|[diwas]|[dibas]") - 1, None, "distant firework (soft)"),
    Ev("gate_creak", W("was [freed]"), None, "Gwalior Fort gate creak"),
    Ev("chains", W("without [fiftytwo] imprisoned"), W("imprisoned [kings]"), "muted chains"),
    Ev("cloth_swish", W("his [cloak] could"), None, "cloth swish (the cloak)"),
    Ev("many_steps", W("with [fiftytwo] tassels"), CALL, "footsteps of many: 52 kings walking out (with the music's hopeful swell)"),
    # ---- CALLBACK (comic drum fill on 'seven' is in the MUSIC stem)
    Ev("fw_final1", W("your [family]") - 2, None, "finale firework 1"),
    Ev("fw_final2", LAST + 1, None, "finale firework 2 (after the last word, never on it)"),
    Ev("fw_final3", LAST + 5, None, "finale firework 3 (with the final music hit)"),
]
EV = {e.name: e for e in EVENTS}

# ================================================================ music: sections + tempo grids
# section: (name, start anchor, end anchor, style)
SECTIONS = [
    ("hook", START, FLASH, "bright: Sa bell, tanpura, then tabla/dholak groove + sitar riff, rests for the plinks"),
    ("ayodhya", FLASH, W("[ask] in goa"), "grand, rising: shehnai ascending theme, dhol, harmonium, swell to the hit on 'world'"),
    ("goa", W("[ask] in goa"), W("[ask] a merchant"), "playful: bansuri (Krishna), staccato sitar, bouncy tabla, fire lift on 'burn'"),
    ("gujarat", W("[ask] a merchant"), W("[the] goddess of wealth"), "light, jingling: garba 12/8 with dandiya clicks, manjira, ghungroo"),
    ("ocean", W("[the] goddess of wealth"), W("[so] they worship"), "dreamy: choir-like pad, harmonium, swarmandal (harp) gliss"),
    ("books", W("[so] they worship"), W("[ask] in maharashtra"), "back to the light garba, button on 'books'"),
    ("bali_intro", W("[ask] in maharashtra"), KING, "dhol-tasha build into the fanfare"),
    ("bali", KING, UNLUCKY, "royal baraat band: karnal fanfare on 'King', tuba-ish bass, shehnai, comic"),
    ("rise", UNLUCKY, TWO, "stop-time on 'Unluckily', then the magical rise (tremolo, glisses, nagara roll)"),
    ("trivikrama", TWO, W("[but] visits once"), "reveal chord on 'Two', giant boom hits on 'earth' and 'sky', then soft and descending"),
    ("doorway", W("[but] visits once"), W("[ask] in bengal"), "warm: harmonium, bansuri, soft tabla"),
    ("bengal", W("[ask] in bengal"), SCRATCH, "dhak + kashi driven, Kali (dark Bhairavi colour), accent on 'to Kali'"),
    ("twist", SCRATCH, JAIN, "record scratch tape-stop, near silence"),
    ("jain", JAIN, SIKH, "serene: tanpura drone + temple bells only, 18 ascending bell plucks"),
    ("sikh", SIKH, CALL, "reverent kirtan: harmonium + soft tabla, solemn at the fort, hopeful swell + tihai into the callback"),
    ("callback", CALL, END, "full festive band, comic fill on 'seven', final hit after the question, ring-out"),
]
SEC = {s[0]: s for s in SECTIONS}

# music hits / spans inside the sections (word-anchored like everything else)
MH = {
    "krishna_flute": W("[krishna] killed"),                          # bansuri flourish (Krishna)
    "demon_stop": W("the [demon] narakasura") + 3,                   # band rests for the SFX impact + groan
    "burn": W("[burn] them"),                                        # fire lift (grid bar)
    "sunrise_end": W("before [sunrise]", edge="e"),                  # Goa button (nearest beat)
    "books_end": W("account [books]", edge="e"),                     # books button (nearest beat)
    "fanfare": KING,
    "three_steps": (THREE, STEPS),                                   # band thins for the three plinks
    "stop": UNLUCKY,                                                 # stop-time (sting is SFX)
    "rise": (W("[the] boy was vishnu") - 2, TWO),                    # magical rise
    "giant": TWO, "boom1": BOOM1, "boom2": SKY,
    "third": W("for the [third]"),                                   # music turns gentle
    "descend": (W("[now] he lives"), W("below the [earth]", edge="e")),  # descending line under the slide whistle
    "kali": KALI_TO,                                                 # dhak accent (with the SFX conch)
    "tape_stop": SCRATCH,
    "nirvana": W("attained [nirvana]"),
    "light_fade": (W("[the] light of knowledge"), W("left the [world]")),
    "fort": W("[guru] hargobind"),
    "hope": W("[told] only"),
    "swell": (W("with [fiftytwo] tassels"), CALL),
    "seven": (W("might get [seven]"), W("seven [answers]")),         # comic drum fill
    "question": W("[which] one did"),
    "final": FINAL,
}


class Grid:
    """tempo grid: beat b -> frame anchor + b * fpb. Built from two anchors that must land `beats` apart."""
    def __init__(self, name, a, b, beats, lo=86.0, hi=124.0, unit=4, down=None, fpb=None):
        fa = a.f
        if fpb is None:
            span = b.f - fa
            cands = sorted({max(1, beats + k * unit) for k in range(-3, 4)}, key=lambda n: abs(n - beats))
            n = beats
            for c in cands:
                if lo <= 1800.0 * c / span <= hi:
                    n = c
                    break
            if n != beats:
                WARNINGS.append(f"grid {name}: {beats} beats would be {1800.0 * beats / span:.1f} bpm, using {n}")
            self.beats = n
            fpb = span / n
        else:
            self.beats = None
        self.name, self.a, self.fpb = name, fa, fpb
        self.d = (down.f if down is not None else fa)
        self.bpm = 1800.0 / fpb

    def f(self, b):
        return self.d + b * self.fpb

    def t(self, b):
        return self.f(b) / FPS

    def beat(self, f):
        return (f - self.d) / self.fpb

    @property
    def beat_s(self):
        return self.fpb / FPS


def grids():
    G = {}
    G["hook"] = Grid("hook", PLINK5, FLASH, 2, 96, 126, 1, down=FLASH)
    G["ayodhya"] = Grid("ayodhya", FLASH, WORLD, 12)
    G["goa"] = Grid("goa", SEC["goa"][1], W("[burn] them"), 8)
    G["gujarat"] = Grid("gujarat", SEC["gujarat"][1], SEC["ocean"][1], 4, 86, 124, 1)
    G["books"] = Grid("books", SEC["books"][1], None, 0, fpb=G["gujarat"].fpb)
    G["bali"] = Grid("bali", KING, UNLUCKY, 8)
    G["trivikrama"] = Grid("trivikrama", BOOM1, SKY, 1, 88, 132, 1)     # one beat = one giant stride
    G["bengal"] = Grid("bengal", SEC["bengal"][1], KALI_TO, 4, 90, 128, 1)
    G["sikh"] = Grid("sikh", SIKH, CALL, 16, 76, 112, 4)
    G["callback"] = Grid("callback", CALL, FINAL, 9, 92, 124, 1)
    return G


def words():
    return WORDS


def report():
    print(f"TOTAL {TOTAL} frames = {DUR:.4f} s = {TOTAL * SPF} samples; {len(WORDS)} words, last ends {WORDS[-1]['e']:.2f} s")
    for e in EVENTS:
        s = f"{e.name:<16} {e.at!r:<26} f {e.f:7.1f}"
        if e.to is not None:
            s += f"  ->  {e.to!r:<24} f {e.f1:7.1f}"
        print(s)
    print()
    for n, a, b, _d in SECTIONS:
        print(f"section {n:<11} {a!r:<24} f {a.f:7.1f}  ->  {b!r:<24} f {b.f:7.1f}")
    print()
    for k, g in grids().items():
        print(f"grid {k:<11} beat0 f {g.d:7.1f}  {g.fpb:6.3f} f/beat = {g.bpm:6.2f} bpm  beats {g.beats}")
    print("lamps18:", [round(x, 1) for x in lamps18()])
    for w in WARNINGS:
        print("WARNING", w)


if __name__ == "__main__":
    report()
