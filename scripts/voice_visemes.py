# Voice -> per-frame mouth shapes (visemes) for the cartoon lip sync (Tughlaq short, owner MOTION).
#
# usage: ./.venv/Scripts/python.exe scripts/voice_visemes.py [voice.wav] [words.json] [out.json]
#          [--fps 30] [--lead 1] [--plot out.png --from 13.0 --to 15.6]
#   defaults: public/tughlaq/voice.wav  src/videos/tughlaq/words.json  public/tughlaq/visemes.json
#   Diwali check: scripts/voice_visemes.py public/diwali/voice.wav src/videos/diwali/words.json out/tughlaq/motion/vis_diwali.json
#
# Output (JSON, one value per video frame, 0..1, two decimals):
#   open   jaw / lip opening: RMS (intensity) envelope x the first formant (F1 high = open vowel "a")
#   round  O / U lip rounding: low F2 with a not-too-open F1 (back rounded vowels) + the spelling (o, u, w, oo, ow)
#   wide   E / I spread lips: high F2 (front vowels) + the spelling (ee, ea, i, e, y)
#   fv     F / V: the lower lip under the upper teeth (spelled f / v / ph, timed to the frication burst)
#   mbp    M / B / P: lips pressed shut (spelled m / b / p, timed to the intensity dip of the closure)
# The mouth is closed between words (word timings + an energy gate); values lead the audio by `lead` frames (the
# reference mouths lead the voice by 0-1 f). scenes/anim.ts visemeAt(t) reads the file (import of public/...).
import json, os, sys

import numpy as np
import parselmouth
import soundfile as sf

args = sys.argv[1:]
opt = lambda k, d: args[args.index(k) + 1] if k in args else d
pos = [a for i, a in enumerate(args) if not a.startswith("--") and (i == 0 or not args[i - 1].startswith("--"))]
wav = pos[0] if len(pos) > 0 else "public/tughlaq/voice.wav"
wjs = pos[1] if len(pos) > 1 else "src/videos/tughlaq/words.json"
out = pos[2] if len(pos) > 2 else "public/tughlaq/visemes.json"
FPS = float(opt("--fps", "30"))
LEAD = float(opt("--lead", "1"))
STEP = 0.005  # analysis hop (s)

x, sr = sf.read(wav, dtype="float64", always_2d=True)
x = x.mean(1)
dur = len(x) / sr
words = json.load(open(wjs, encoding="utf-8")) if os.path.exists(wjs) else []
nT = int(np.ceil(dur / STEP)) + 1
tt = np.arange(nT) * STEP

# ---------------- acoustic features (Praat via parselmouth) ----------------
snd = parselmouth.Sound(x, sampling_frequency=sr)
inten = snd.to_intensity(minimum_pitch=75.0, time_step=STEP)
I = np.interp(tt, inten.xs(), inten.values[0], left=0, right=0)
form = snd.to_formant_burg(time_step=STEP, max_number_of_formants=5, maximum_formant=5000.0, window_length=0.025)
F1 = np.array([form.get_value_at_time(1, t) for t in tt])
F2 = np.array([form.get_value_at_time(2, t) for t in tt])
pitch = snd.to_pitch(time_step=STEP, pitch_floor=70.0, pitch_ceiling=400.0)
f0 = np.interp(tt, pitch.xs(), pitch.selected_array["frequency"], left=0, right=0)
voiced = f0 > 0

# band energies: frication (3-8 kHz) vs voice (100-900 Hz)
win = int(0.025 * sr); hop = int(STEP * sr); hann = np.hanning(win)
fr_hz = np.fft.rfftfreq(win, 1 / sr)
lo_b, hi_b = (fr_hz >= 100) & (fr_hz < 900), (fr_hz >= 3000) & (fr_hz < 8000)
Elo = np.zeros(nT); Ehi = np.zeros(nT)
pad = np.concatenate([np.zeros(win // 2), x, np.zeros(win)])
for i in range(nT):
    seg = pad[i * hop:i * hop + win]
    if len(seg) < win: break
    S = np.abs(np.fft.rfft(seg * hann)) ** 2
    Elo[i] = S[lo_b].sum(); Ehi[i] = S[hi_b].sum()
fric = Ehi / (Elo + Ehi + 1e-12)  # 0 = voiced vowel, 1 = pure hiss

# ---------------- word gate ----------------
gate = np.zeros(nT)
for w in words:
    a, b = int(max(0, (w["s"] - 0.02) / STEP)), int(min(nT, (w["e"] + 0.03) / STEP))
    gate[a:b] = 1
Imax = np.percentile(I[gate > 0], 96) if (gate > 0).any() else I.max()
# energy also opens the gate (transcript word ends are approximate)
gate = np.maximum(gate, (I > Imax - 14).astype(float))

# ---------------- open / round / wide ----------------
nanz = lambda a, v: np.where(np.isnan(a), v, a)
F1n = nanz(F1, 500.0); F2n = nanz(F2, 1500.0)
loud = np.clip((I - (Imax - 24)) / 24, 0, 1) ** 1.15
f1k = np.clip((F1n - 260) / (760 - 260), 0, 1)
open_ = loud * np.where(voiced, 0.42 + 0.58 * f1k, 0.32) * gate
round_ = np.where(voiced, np.clip((1350 - F2n) / 520, 0, 1) * np.clip((700 - F1n) / 220, 0, 1), 0) * (loud > 0.15)
wide_ = np.where(voiced, np.clip((F2n - 1650) / 620, 0, 1), 0) * (loud > 0.15)

# ---------------- spelling -> closures (m b p), lip tucks (f v), rounding / spreading hints ----------------
VOW = set("aeiouy")
def units(word):
    """letter groups with a viseme hint and a duration weight (vowel nuclei weigh more)"""
    w = "".join(c for c in word.lower() if c.isalpha() or c == "'")
    digr = {"ph": "fv", "th": "", "sh": "", "ch": "", "wh": "rnd", "oo": "rnd", "ou": "rnd", "ow": "rnd", "oa": "rnd", "ee": "wid", "ea": "wid",
            "ai": "wid", "ay": "wid", "ie": "wid", "ei": "wid", "igh": "wid", "qu": "rnd", "gh": "", "ck": "", "ng": "", "mb": "mbp"}
    out_, i = [], 0
    while i < len(w):
        hit = None
        for L in (3, 2):
            g = w[i:i + L]
            if g in digr: hit = (g, digr[g]); break
        if hit:
            g, k = hit
            # silent b of "climb", silent gh; word-final "mb" closes once
            out_.append((g, k, 2.0 if k in ("rnd", "wid") else 1.0)); i += len(g); continue
        c = w[i]
        k = "mbp" if c in "mbp" else "fv" if c in "fv" else "rnd" if c in "ouw" else "wid" if c in "ie" else "opn" if c == "a" else ""
        if c == "e" and i == len(w) - 1 and len(w) > 2: k, wt = "", 0.3  # silent final e
        else: wt = 2.0 if c in VOW else 1.0
        out_.append((c, k, wt)); i += 1
    return out_

mbp = np.zeros(nT); fv = np.zeros(nT); rh = np.zeros(nT); wh = np.zeros(nT)
def bump(arr, c, half, val=1.0):
    a, b = max(0, c - half), min(nT, c + half + 1)
    for j in range(a, b):
        arr[j] = max(arr[j], val * (1 - abs(j - c) / (half + 1)) ** 0.6)
for w in words:
    us = units(w["w"])
    tot = sum(u[2] for u in us) or 1
    s0, s1 = w["s"], w["e"]
    acc = 0.0
    for g, k, wt in us:
        tc = s0 + (s1 - s0) * (acc + wt / 2) / tot
        acc += wt
        c = int(round(tc / STEP))
        if k == "mbp":
            # the closure = the intensity dip near the spelled position (+-50 ms; a word-initial one sits at the onset)
            lo, hi = max(0, c - 10), min(nT, c + 11)
            if acc - wt == 0: lo, hi = max(0, int(s0 / STEP) - 8), min(nT, int(s0 / STEP) + 4)
            cc = lo + int(np.argmin(I[lo:hi])) if hi > lo else c
            bump(mbp, cc, 8)
        elif k == "fv":
            lo, hi = max(0, c - 12), min(nT, c + 13)
            cc = lo + int(np.argmax(fric[lo:hi] * (1 - voiced[lo:hi] * 0.4))) if hi > lo else c
            bump(fv, cc, 9)
        elif k == "rnd":
            bump(rh, c, 14, 0.8)
        elif k == "wid":
            bump(wh, c, 14, 0.7)
round_ = np.clip(np.maximum(round_, rh * (loud > 0.1)) * (1 - 0.5 * wh), 0, 1)
wide_ = np.clip(np.maximum(wide_, wh * (loud > 0.1)) * (1 - 0.6 * rh), 0, 1)
# a closure shuts the mouth; a lip tuck keeps it barely open
open_ = open_ * (1 - mbp) * (1 - 0.65 * fv)

# ---------------- to video frames (leading the audio), light smoothing ----------------
nF = int(np.ceil(dur * FPS)) + 1
def frames(a, how="mean"):
    r = np.zeros(nF)
    for f in range(nF):
        t0, t1 = (f + LEAD) / FPS - 0.5 / FPS, (f + LEAD) / FPS + 0.5 / FPS
        i0, i1 = int(max(0, t0 / STEP)), int(min(nT, max(t0 / STEP + 1, t1 / STEP)))
        r[f] = (a[i0:i1].max() if how == "max" else a[i0:i1].mean()) if i1 > i0 else 0
    return r
O = frames(open_); Rr = frames(round_); Wd = frames(wide_); FV = frames(fv, "max"); MB = frames(mbp, "max")
# open: fast attack, 2-frame release (no single-frame flicker); others: 1-2-1
O2 = O.copy()
for f in range(1, nF): O2[f] = max(O[f], O2[f - 1] * 0.45 + O[f] * 0.55) if O[f] < O2[f - 1] else O[f]
sm = lambda a: np.convolve(np.pad(a, 1, mode="edge"), [0.25, 0.5, 0.25], mode="valid")
Rr, Wd = sm(Rr), sm(Wd)
q = lambda a: [round(float(v), 2) for v in np.clip(a, 0, 1)]
res = {"fps": FPS, "lead": LEAD, "n": nF, "source": os.path.basename(wav), "open": q(O2), "round": q(Rr), "wide": q(Wd), "fv": q(FV), "mbp": q(MB)}
os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
json.dump(res, open(out, "w"), separators=(",", ":"))
talking = O2 > 0.08
print(f"{out}: {nF} frames, {dur:.2f} s | talking {talking.mean() * 100:.0f} % of frames | open mean (talking) {O2[talking].mean():.2f}"
      f" | round>0.4 {np.mean(Rr[talking] > 0.4) * 100:.0f} % | wide>0.4 {np.mean(Wd[talking] > 0.4) * 100:.0f} % | fv {np.sum(FV > 0.5)} f | mbp {np.sum(MB > 0.5)} f")

# ---------------- optional review plot (PIL) ----------------
plot = opt("--plot", None)
if plot:
    from PIL import Image, ImageDraw
    a, b = float(opt("--from", "0")), float(opt("--to", str(min(dur, 6))))
    fa, fb = int(a * FPS), int(b * FPS)
    Wp, Hp, rowH = 1600, 900, 150
    im = Image.new("RGB", (Wp, Hp), (250, 250, 248)); d = ImageDraw.Draw(im)
    X = lambda f: 60 + (f - fa) / max(1, fb - fa) * (Wp - 80)
    rows = [("open", O2, (200, 60, 60)), ("round", Rr, (60, 90, 200)), ("wide", Wd, (40, 150, 70)), ("fv", FV, (180, 120, 20)), ("mbp", MB, (120, 40, 140))]
    for r, (name, arr, col) in enumerate(rows):
        y0 = 40 + r * rowH
        d.text((4, y0 + rowH / 2 - 6), name, fill=(0, 0, 0))
        d.line([(60, y0 + rowH - 20), (Wp - 20, y0 + rowH - 20)], fill=(200, 200, 200))
        pts = [(X(f), y0 + rowH - 20 - arr[f] * (rowH - 30)) for f in range(fa, min(fb, nF))]
        if len(pts) > 1: d.line(pts, fill=col, width=2)
    for w in words:
        if a <= w["s"] <= b:
            xw = X(w["s"] * FPS); d.line([(xw, 30), (xw, Hp - 60)], fill=(220, 220, 220)); d.text((xw + 2, Hp - 55), w["w"], fill=(0, 0, 0))
    im.save(plot)
    print("plot", plot)
