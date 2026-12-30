# THE SOUND OF THE PROOF FILM. Everything the picture does arrives as numbers in cues.json (scripts/cine-check.mjs writes
# it: every foot landing, breath, creak, with its distance and side as the camera hears it). This file gives each cue a
# body, puts it into the air of the place, and mixes. No samples: the house engine (shorts/queen/audio) plus the layers
# a real film has and the cartoons did not: breath, cloth, bare feet, a room, distance, a passing machine, silence.
#   python shorts/cine/audio/sound.py [picture.mp4 out.mp4]     -> shorts/cine/audio/mix.wav, and the film with sound
#   python shorts/cine/audio/sound.py solo                       -> each sound alone in solo/, for scripts/hear_film.py
import json, subprocess, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / "queen" / "audio"))
import numpy as np
import instruments as I
import sfx_gen as G
from dsp import (SR, TAU, bp, colored, convolve_st, dbg, fades, hp, integrated, lp, make_ir, modal, ns, norm_to, pan,
                 phase, place, resbank, rng, shape, smooth_noise, softclip, st, true_peak, tt, widen, write_wav)

J = json.loads((HERE / "cues.json").read_text(encoding="utf-8"))
FPS, DUR, BLACK = J["fps"], J["frames"] / J["fps"], J["black"] / J["fps"]
N, T = ns(DUR), np.arange(ns(DUR)) / SR
R = rng(11)
sec = lambda f: f / FPS
line = lambda *p: np.interp(T * FPS, [q[0] for q in p], [q[1] for q in p])   # an automation curve in frames
unit = lambda x: x / (np.max(np.abs(x)) + 1e-9)
BUS = {k: np.zeros((2, N)) for k in ("air", "body", "train", "score")}
ROOM, FAR = np.zeros((2, N)), np.zeros((2, N))                                   # reverb sends: tin roof, open night


# ---------------- distance: a sound far away is quieter, duller, and mostly echo ----------------
def hear(x, f, dist=1.5, side=0.0, db=0.0, bus="body", room=0.16):
    g = dbg(db) * (1.5 / max(dist, 1.0)) ** 0.85
    y = lp(np.asarray(x, float), min(17000, 26000 / (1 + dist / 6)), 1)
    y = pan(y, side * 0.7) if y.ndim == 1 else y
    place(BUS[bus], y, sec(f), g)
    place(ROOM, y, sec(f), g * (room + min(0.5, dist * 0.035)))


# ---------------- the human layer ----------------
def breath(dur, inhale=False, kid=False, size=1.0):
    """air through a real mouth: two soft resonances that move, no tone. In = brighter and rising, out = darker, falling"""
    n = ns(dur + 0.05); t = np.arange(n) / SR; u = np.clip(t / dur, 0, 1); k = 1.32 if kid else 1.0
    a, b = ((1150, 1500), (2700, 3300)) if inhale else ((820, 560), (1750, 1350))
    f1, f2 = k * (a[0] + (a[1] - a[0]) * u), k * (b[0] + (b[1] - b[0]) * u)
    def g(tm, F):
        F = np.maximum(F[:, None], 30); p, q = np.interp(tm, t, f1)[None, :], np.interp(tm, t, f2)[None, :]
        return np.exp(-0.5 * (np.log2(F / p) / 0.34) ** 2) + 0.6 * np.exp(-0.5 * (np.log2(F / q) / 0.3) ** 2) + 0.05 * (F > 3000)
    env = (np.sin(np.pi * np.clip(t / dur, 0, 1) ** (1.5 if inhale else 0.6)) ** 1.3) * (1 + 0.12 * smooth_noise(n, R, 30))
    return fades(unit(shape(R.standard_normal(n), g, 512, 128) * env) * size, 0.01, 0.03)


def bare(v):
    """a child's bare foot on stone: a slap of skin, a small body, a breath of dust; the ball a moment after the heel"""
    t = tt(0.2); z = R.standard_normal(len(t))
    y = bp(z, 900, 5200, 1) * np.exp(-t / 0.0045) * 0.8 + lp(z, 700, 2) * np.exp(-t / 0.014) + np.sin(phase(150 * (1 + 0.5 * np.exp(-t / 0.008)))) * np.exp(-t / 0.018) * 0.5
    y[ns(0.035):] += 0.4 * (bp(z, 700, 3600, 1) * np.exp(-t / 0.007))[:-ns(0.035)]
    return fades(unit(y), 0.0004, 0.04) * (0.55 + 0.13 * v) * R.uniform(0.8, 1.0)


def boot():
    """a heavy boot: heel, then sole 60 ms later, a little grit under it"""
    y = np.zeros(ns(0.4)); a = G.step_one(R, "stone", 1.25); b = G.step_one(R, "stone", 0.7) * 0.5
    y[:len(a)] += a; y[ns(0.06):ns(0.06) + len(b)] += b; t = tt(0.4)
    return y + bp(R.standard_normal(len(t)), 1800, 7000, 1) * np.exp(-t / 0.05) * 0.07 * (R.random(len(t)) > 0.6)


def cloth(v):
    n = ns(0.55); e = np.sin(np.pi * np.linspace(0, 1, n) ** 0.7) ** 2 * (0.6 + 0.4 * np.abs(smooth_noise(n, R, 26)))
    return bp(colored(n, R, 0.5), 700, 5200, 1) * e * v * 2.2


def handle():
    """the wire handle of the lantern turns in its two eyes: a thin dry squeak"""
    m = [(1480, 26, 1.0), (2350, 30, 0.7), (3900, 34, 0.4)]
    return unit(G.creak(R.uniform(0.2, 0.3), R, R.uniform(70, 90), R.uniform(120, 150), m, None, 0.25, 0.04)) * 0.6


# ---------------- the machine: one distance curve drives all of it ----------------
C = 343.0
front = np.interp(T * FPS, np.arange(len(J["train"])) * 5, J["train"]); V = float(np.median(np.diff(J["train"]))) / 5 * FPS
ear = (0.6, -2.6)                                                               # x, z of the listener: beside the man
gap = np.maximum(ear[1] - front, 0.0); lateral = ear[0] + 1.76 - 1.3; D = np.hypot(lateral, gap)
near = (lateral / D) ** 0.92                                                    # 0 far away .. 1 beside us
lead = ear[1] - (front - 1.4); cosv = lead / np.hypot(lateral + 1.3, lead); dop = 1 / (1 - V / C * cosv)   # pitch bends as it passes


def train():
    spd, rev = V, V / (TAU * 0.85); ph = np.cumsum(rev * dop) / SR                  # turns of the driving wheels
    close = np.clip((near - 0.12) / 0.5, 0, 1)
    rumble = lp(colored(N, R, 1.4), 95, 2); rumble = unit(rumble) * (1 + 0.35 * np.cos(TAU * ph)) * near * 1.15
    beat = (ph * 4) % 1; acc = np.array([1.0, 0.72, 0.86, 0.68])[(np.floor(ph * 4) % 4).astype(int)]
    puff = np.exp(-beat * 4.2) * np.minimum(beat / 0.05, 1) * acc
    nz = R.standard_normal(N); chuff = (bp(nz, 130, 900, 1) * 0.9 + bp(nz, 900, 3800, 1) * 0.35 * close) * puff * near * 0.9
    roar = (bp(colored(N, R, 0.4), 220, 1400, 1) * 0.7 + hp(colored(N, R, 0.3), 1400, 1) * 0.55 * close) * near ** 1.25 * 1.2
    hiss = hp(R.standard_normal(N), 2600, 1) * line((372, 0), (396, 0.32), (402, 0.3), (424, 0.02), (440, 0)) * (0.8 + 0.2 * smooth_noise(N, R, 9))
    y = widen(chuff, R, 9, 0.7) + st(rumble) + widen(roar, R, 13, 1.0) + widen(hiss, R, 7, 0.9)
    side = line((0, -0.1), (384, 0.1), (396, 0.55), (420, 0.35), (452, 0.15)); y = y * np.stack([np.cos((side + 1) * np.pi / 4), np.sin((side + 1) * np.pi / 4)]) * np.sqrt(2)
    # every axle over the rail joint beside us, and over the next joint 13 m on: ta-tack ... ta-tack
    ax = [0.9, 3.0, 5.2, 6.8, 8.4, 11.4, 13.0, 14.4] + [15.6 + 0.9 + c * 17.1 + q for c in range(4) for q in (1.7, 3.9, 12.3, 14.5)]
    for joint, g in ((0.0, 1.0), (13.0, 0.34), (-13.0, 0.3)):
        for a in ax:
            t0 = sec(398 + (a + joint) / (V / FPS)); t = tt(0.22)
            hit = np.sin(phase(74 * (1 + 0.6 * np.exp(-t / 0.012)))) * np.exp(-t / 0.05) + 0.5 * resbank(R.standard_normal(len(t)) * np.exp(-t / 0.0025), [(620, 14, 1.0), (1310, 18, 0.7), (2480, 22, 0.4)]) / 3
            if 0 < t0 < DUR: place(y, pan(fades(hit, 0.0004, 0.05), R.uniform(0.0, 0.5)), t0, 0.62 * g * R.uniform(0.75, 1.0))
    # the wall of air it pushes: felt more than heard
    place(y, widen(unit(G.whoosh(1.1, R, 0.34, 90, 900, 1.0, 0.3, 0.1)), R, 14, 1.0), sec(387), 0.75)
    return y


def rails():
    """long before the train the rails begin to sing"""
    z = R.standard_normal(N) * (0.4 + 0.6 * np.abs(smooth_noise(N, R, 40)))
    tone = resbank(z, [(1870, 90, 1.0), (2790, 110, 0.8), (4310, 120, 0.55), (6120, 130, 0.3)])
    return widen(unit(tone), R, 5, 1.0) * line((324, 0), (331, 0.1), (383, 0.42), (384, 0.05), (400, 0))


def whistle(f0, f1, close):
    """three pipes of brass with steam in them; the pitch climbs in as the pressure comes and bends down as it passes us"""
    a, b = ns(sec(f0)), min(N, ns(sec(f1))); n = b - a; t = np.arange(n) / SR; d = n / SR; y = np.zeros(n)
    env = np.clip(t / 0.07, 0, 1) ** 1.5 * np.clip((d - t) / 0.13, 0, 1); slide = (1 - 0.09 * np.exp(-t / 0.06)) * (1 - 0.05 * np.clip((t - d + 0.13) / 0.13, 0, 1)) * dop[a:b]
    for k, (f, g) in enumerate(((349.2, 1.0), (415.3, 0.85), (523.3, 0.8))):
        w = f * slide * (1 + 0.0022 * smooth_noise(n, R, 7)); p = np.cumsum(w) / SR * TAU
        for h, q in ((1, 1.0), (2, 0.34), (3, 0.42), (4, 0.12), (5, 0.16), (7, 0.06)): y += g * q * np.sin(h * p + k)
    steam = bp(R.standard_normal(n), 700, 5200, 1); y = unit(y) * (1 + 0.16 * smooth_noise(n, R, 45)) + 0.32 * steam * (0.8 + 0.2 * smooth_noise(n, R, 20))
    return softclip(y * env * 1.2, 1.4) if close else y * env


# ---------------- each sound alone, for scripts/hear_film.py ----------------
def run(make, gaps, tail=0.6):
    """several of one kind in a row, as the film plays them: one click of a foot is hard to know, a run is not"""
    t = np.cumsum([0.05, *gaps]); y = np.zeros(ns(t[-1] + tail))
    for a in t: x = np.asarray(make(), float); x = x.mean(0) if x.ndim == 2 else x; b = y[ns(a):ns(a) + len(x)]; b += x[:len(b)]
    return y


def solo():
    wind = G.breeze(5, R, 1.0, 0.25, 700); fl = lp(colored(ns(4), R, 0.8), 420, 2) * (0.35 + np.abs(smooth_noise(ns(4), R, 11)) ** 1.6)
    cut = lambda x, a, b: x[:, ns(sec(a)):ns(sec(b))]
    return {
        "kid_run": ("bare feet running on stone", run(lambda: bare(3.5), [0.27] * 8)),
        "boots": ("heavy boots walking slowly on a stone floor", run(boot, [0.62] * 4)),
        "kid_pant": ("a child panting, out of breath after running", run(lambda: np.concatenate([breath(0.27, True, True, 0.62), breath(0.3, False, True)]), [0.64] * 4)),
        "man_breath": ("a man breathing slowly", run(lambda: np.concatenate([breath(1.0, True, False, 0.62), breath(1.1)]), [2.3])),
        "gasp": ("a short frightened gasp", run(lambda: breath(0.42, True), [])),
        "cloth": ("rustling of a heavy cloth coat", run(lambda: cloth(1.0), [0.7, 0.8])),
        "handle": ("a small rusty metal handle squeaking", run(handle, [0.6, 0.7])),
        "knob": ("a small metal knob clicking as it is turned", run(lambda: unit(G.clink(R, 3100, 0.05)), [0.087] * 4)),
        "paper": ("a sheet of paper being unfolded", G.crinkle(0.55, R, 0.8)),
        "crush": ("paper being crumpled in a fist", G.crinkle(0.5, R, 2.4)),
        "whistle": ("a steam train whistle", whistle(384, 452, True)),
        "train": ("a steam train rushing past", cut(train(), 372, 452)),
        "rails": ("metal rails humming and ringing before a train comes", cut(rails(), 331, 384)),
        "crickets": ("crickets at night", G.crickets(5, R, 4)),
        "wind": ("a soft night wind", wind),
        "flame": ("a small flame fluttering", fl),
    }


if sys.argv[1:] == ["solo"]:
    out = HERE / "solo"; out.mkdir(exist_ok=True); S = solo()
    for k, (_, x) in S.items(): write_wav(str(out / f"{k}.wav"), st(unit(x) * 0.8) if np.ndim(x) == 1 else unit(x) * 0.8)
    (out / "want.json").write_text(json.dumps({k: w for k, (w, _) in S.items()}, indent=1), encoding="utf-8"); sys.exit(print("wrote", len(S), "sounds to", out))

# ---------------- the place ----------------
air = G.breeze(DUR, R, 1.0, 0.25, 700); BUS["air"] += air / np.std(air) * dbg(-34) * line((0, 0.35), (30, 0.4), (46, 1), (262, 1), (270, 0.6), (330, 0.7), (384, 1.3), (452, 1.6))
crick = G.crickets(DUR, R, 4); BUS["air"] += widen(crick / np.std(crick), R, 9, 1.0) * dbg(-40) * line((0, 0.25), (30, 0.3), (48, 1), (286, 1), (300, 0.12), (316, 0))   # they stop before anyone hears the train
flame = lp(colored(N, R, 0.8), 420, 2) * (0.35 + np.abs(smooth_noise(N, R, 11)) ** 1.6); BUS["body"] += st(flame / np.std(flame)) * dbg(-27) * line((0, 1), (24, 0.9), (50, 0.28), (74, 0), (258, 0), (266, 0.3), (326, 0.4), (330, 0))

for c in J["cues"]:
    k, f, d, p, v = c["k"], c["f"], c.get("dist", 1.5), c.get("pan", 0.0), c.get("v", 1.0)
    if k == "step": hear(bare(v) if c["who"] == "kid" else boot(), f, d, p, -4 if c["who"] == "kid" else -9)
    elif k == "breath":
        kid = c["who"] == "kid"; L = c["d"] / FPS; hear(breath(L, False, kid, v), f, d, p, -8 if kid else -10); hear(breath(L * 0.9, True, kid, v * 0.62), f - c["d"] * 1.02, d, p, -10)
    elif k == "gasp": hear(breath(0.42, True), f, 1.2, p, -8)
    elif k == "cloth": hear(cloth(v), f - 3, d, p, -18)
    elif k == "creak": hear(handle(), f, d, p, -19 if f < 300 else -17)
    elif k == "knob":
        for i in range(5): hear(unit(G.clink(R, 2900 + 160 * i, 0.05)) * 0.5, f + i * 2.6, 1.0, p, -27)
        hear(unit(G.fwip(R)[0] if G.fwip(R).ndim == 2 else G.fwip(R)), f + 9, 1.0, p, -26)
    elif k == "paper": place(BUS["body"], G.crinkle(0.55, R, 0.8 * v), sec(f), dbg(-13) * (1.5 / max(d, 1)))
    elif k == "crush": place(BUS["body"], G.crinkle(0.5, R, 2.4), sec(f), dbg(-8)); hear(unit(G.pat(R, "cloth", 1.0)), f, 1.2, p, -16)
    elif k == "whistle":
        far = v < 0.6; w = whistle(f, f + c["d"] + (0 if far else 12), not far); w = lp(w, 1500 if far else 9000, 2)
        g = dbg(-21 if far else -9) * (1 if far else np.clip(near[ns(sec(f)):ns(sec(f)) + len(w)] * 1.6 + 0.25, 0, 1.1)); place(BUS["train"], pan(w * g, p), sec(f)); place(FAR, pan(w * g, -p), sec(f), 1.5 if far else 0.8)
    elif k in ("pass", "black"): pass                                               # the train layer and the last cut below
    else: raise SystemExit(f"cue without a sound: {k}")

t_ = train(); BUS["train"] += t_ * 0.42 + rails() * dbg(-14); FAR += lp(t_, 900, 1) * 0.1
for f, g in ((80, -25), (420, -21)): place(BUS["air"], G.whip(0.5, R, 260, 1700, 0.45, 0.1), sec(f - 7), dbg(g))   # the camera itself, barely

# ---------------- the score: one held breath under the picture ----------------
low = sum(np.sin(TAU * f * T + q) * a for f, a, q in ((36.7, 1.0, 0), (55.0, 0.75, 1), (73.4, 0.5, 2), (73.9, 0.45, 0.4), (110.3, 0.3, 1.7), (146.9, 0.18, 0.9)))
BUS["score"] += st(low) * dbg(-31) * line((0, 0.2), (200, 0.35), (262, 0.75), (330, 1.0), (384, 1.5), (450, 2.2))
bow = lambda m, a, b, v: (sec(a), sec(b - a), m, v)
t0, s = I.sarangi([bow(62, 206, 262, 0.35), (sec(262), sec(46), 63, 0.55, {"glide": 0.5}), (sec(308), sec(26), 62, 0.6, {"glide": 0.3})], R, 0.75, 0.3)   # Sa .. komal Re .. Sa: the news arrives
wet = pan(s / (np.max(np.abs(s)) + 1e-9), -0.15); place(BUS["score"], wet, t0, dbg(-29)); place(FAR, wet, t0, dbg(-25))
rise = np.zeros(N)                                                               # a rise with no top, from the rails to the black
for q in range(5):
    u = np.clip((T * FPS - 330) / 122, 0, 1); f = 73.4 * 2 ** ((q + u * 1.6) % 5 * 0.8); rise += np.sin(np.cumsum(f) / SR * TAU + q) * np.sin(np.pi * ((q + u * 1.6) % 5) / 5) ** 2
BUS["score"] += widen(rise, R, 11, 0.9) * dbg(-33) * line((330, 0), (384, 0.7), (450, 2.0))
for f, g in ((262, -19), (312, -15), (330, -13), (384, -10)): h = I.nagara(0.9, R, 49.0, 1.8); place(BUS["score"], st(lp(h, 900, 2)), sec(f), dbg(g)); place(FAR, st(h), sec(f), dbg(g - 6))

# ---------------- rooms, the cut to black, level ----------------
roof = make_ir(0.55, 5, pre=0.006, hf=1.4, early=((0.011, 0.5, -0.5), (0.019, 0.4, 0.6), (0.031, 0.3, 0.1)), density_lp=5200); night = make_ir(2.4, 9, pre=0.045, hf=2.2, density_lp=2600)
gate = np.where(T < BLACK - 0.004, 1.0, np.clip(1 - (T - BLACK + 0.004) / 0.012, 0, 1))   # picture and world end on the same frame
mix = sum(BUS.values()) + convolve_st(ROOM, roof) * 0.5; mix = mix * gate
last = I.nagara(1.0, R, 41.0, 1.6); FAR = FAR * gate; place(FAR, st(last), BLACK, dbg(-9)); place(mix, st(lp(last, 300, 2)), BLACK, dbg(-11))
mix = mix + hp(convolve_st(FAR, night), 45, 2) * 0.55 * line((0, 1), (451, 1), (453, 0.5), (465, 0.35)); mix = fades(mix, 0.02, 0.12)
env = np.sqrt(lp(np.mean(mix ** 2, 0), 6, 1).clip(1e-9)); duck = np.minimum(1, (dbg(-13) / env) ** 0.4); mix = mix * duck    # a film mix breathes: quiet things stay quiet, the train is held
mix = norm_to(mix, -14.0, "integrated")
pk = true_peak(mix); lim = dbg(-1.2) / 1.0
if np.max(np.abs(mix)) > lim: from scipy.ndimage import maximum_filter1d, uniform_filter1d; g = np.minimum(1, lim / (maximum_filter1d(np.max(np.abs(mix), 0), ns(0.006)) + 1e-9)); mix = mix * uniform_filter1d(g, ns(0.004))
write_wav(str(HERE / "mix.wav"), mix)
part = lambda x, a, b: 20 * np.log10(np.sqrt(np.mean((x * gate)[:, ns(sec(a)):ns(sec(b))] ** 2)) + 1e-9)
for k, x in BUS.items(): print(f"  {k:6}" + "".join(f"{n} {part(x, a, b):4.0f}  " for n, a, b in (("lamp", 0, 30), ("run", 90, 170), ("pant", 182, 250), ("reading", 262, 305), ("rails", 330, 383), ("pass", 396, 420), ("last", 430, 451))))
lv = lambda a, b: 20 * np.log10(np.sqrt(np.mean(mix[:, ns(sec(a)):ns(sec(b))] ** 2)) + 1e-9)
print(f"mix.wav {DUR:.2f} s  loudness {float(integrated(mix)):.1f} LUFS  peak {20 * np.log10(np.max(np.abs(mix))):.1f} dB  | level: lamp {lv(0, 30):.0f}  run {lv(90, 170):.0f}  reading {lv(262, 305):.0f}  rails {lv(330, 383):.0f}  pass {lv(396, 420):.0f}  black {lv(456, 465):.0f} dB")
assert lv(396, 420) - lv(262, 305) > 9, "the train must be far louder than the silence before it"
if len(sys.argv) == 3:
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", sys.argv[1], "-i", str(HERE / "mix.wav"), "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "320k", "-shortest", "-movflags", "+faststart", sys.argv[2]], check=True); print("film with sound:", sys.argv[2])
