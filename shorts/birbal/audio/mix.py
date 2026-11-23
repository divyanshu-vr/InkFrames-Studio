# Final mix of "Birbal's Khichdi": the voice (gain only) + the original score (ducked under the speech: broadband
# sidechain duck + a speech-band dynamic EQ dip, per-section level relative to the voice, word-anchored rides) + the
# synthesized SFX stem. The user's standard mix: music +3 dB (the template's -13 LU bed -> about -10 LU under the voice),
# SFX -6 dB (sfx.py), voice unchanged. Mastered to -14 LUFS integrated with an own 4x-oversampled look-ahead limiter
# (<= -1 dBTP), EXACTLY the picture length (length.json: 2217 frames = 73.9 s), 48 kHz stereo 24-bit. Writes mix.wav +
# stem_voice/music/sfx.wav (at mix gain incl. the limiter: voice + music + sfx = mix.wav), cues.md (every event / marker /
# section with its word anchor, levels, loudness report) and, with --sheets, spectrogram sheets in _check/.
#   cd shorts/birbal/audio && ../../../.venv/Scripts/python.exe -I mix.py [--sheets]
#
# PICTURE SYNC AND CACHING. Every time comes from timeline.py: a word anchor, overridden by events.json (picture_sync.mjs
# runs the film's own scene code and writes the exact frame of every event, marker and shot boundary); length.json sets
# the exact length. The two stems (music, sfx) are rendered in their own processes and cached by a hash of their source
# files + EVERY resolved time (timeline_signature: the words, the length, every event / marker / section / grid), so a
# picture change that moves one event re-renders only what depends on it, and a stale cache is impossible.
# After any picture change:  node shorts/birbal/audio/picture_sync.mjs  ->  mix.py  ->  qa_audio.py
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import time
import json
import hashlib
import subprocess
import numpy as np
import soundfile as sf
from scipy import ndimage, signal
from dsp import SR, ns, dbg, write_wav, integrated, momentary, short_term, lra, true_peak, tp_env, kfilt, _blocks
import timeline as T

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HERE, "_cache")
CHECK = os.path.join(HERE, "_check")
N = T.N
TARGET_LUFS = -14.0
CEIL_DBTP = -1.3                 # limiter ceiling (spec: true peak <= -1 dBTP; 0.3 dB margin for other meters)
DUCK_DB = -3.0                   # broadband music dip while the voice speaks
MID_DUCK_DB = -2.5               # extra dip of the music's 0.8-4 kHz speech band while the voice speaks
KEEP_MARGIN = 4.0                # margin keeper: voice - bed kept >= this (LU, 300 ms K-weighted windows) during speech
KEEP_MAX_DIP = 5.0               # ... by dipping the music by at most this much
KEEP_SFX_DIP = 3.0               # ... and the SFX stem by at most this much (never the voice)
GUARD_MARGIN = 8.0               # stressed-word guard: voice - bed over every timeline.STRESSED word kept >= this (dB, K-w.)
GUARD_MAX_DIP = 8.0              # ... by dipping the music by at most this much under the word
GUARD_SFX_MARGIN = 12.0          # ... and voice - SFX kept >= this (the SFX dipped by at most GUARD_MAX_DIP)

# music level per section, LU relative to the voice in that section (after ducking): the template's -13 LU bed + the
# user's standard "+3 dB music" = about -10 LU; midnight and the fact softer (one held note), the laugh warm and full.
MUSIC_TARGET = {"hook": -9.5, "dare": -10.0, "midnight": -14.5, "lamp": -12.0, "pounce": -10.0, "court": -10.5,
                "home": -11.0, "noon": -11.5, "sunset": -12.0, "mock": -10.0, "march": -9.5, "talk": -10.5, "answer": -11.0, "fact": -14.0,
                "explain": -10.5, "look": -11.5, "laugh": -8.5, "today": -10.5}
SILENT_SECTIONS = ()

A, Mk = T.A, T.M
# music rides (start, end, dB): the stressed words on top of the hits, holes for the cat and the cooker whistles, the
# near-silence before "Wait, what?", the last word clear
_CK = T.EV["cooker"]
DIPS = [(A("dare", 1, -0.05), A("dare", 1, 0.0, "e"), -3.5),                    # the casket lands on 'dare.'
        (A("Aha", 1, -0.04), A("Aha", 1, 0.0, "e"), -2.5),                      # the stab under 'Aha!'
        (Mk("BIRBAL12", -0.04), A("Birbal", 2, 0.0, "e"), -2.5),                # the scoff hit under 'Birbal!'
        (A("never", 1, -0.05), A("there", 1, 0.0, "e"), -2.5),                  # the outburst under 'never cook up there!'
        (A("bonfire", 1, -0.05), A("bonfire", 1, 0.0, "e"), -3.0),              # the full chord under 'bonfire?'
        (A("laughs", 1, -0.05), A("coin", 1, -0.05), -2.0),                    # the theme's burst under 'laughs ... every'
        (A("coin", 1, -0.05), A("coin", 1, 0.0, "e"), -3.5),                    # Sa' on 'coin.' under the word
        (A("ten", 1, -0.05), A("feet", 1, 0.0, "e"), -2.0),                     # the pot's glide into 'ten feet'
        (A("Give", 1, -0.05), A("time", 1, 0.0, "e"), -2.5),                    # 'Give it time.' (Birbal's line)
        (A("beaten", 1, -0.05), A("dal", 1, -0.02), -2.5),                      # the mocking stir under 'beaten by'
        (A("cooked", 1, -0.05), A("cooked", 1, 0.0, "e"), -3.0),                # the end of the message
        (A("pot", 2, -0.05), A("pot", 2, 0.0, "e"), -3.0),                      # 'Akbar looks at the pot.'
        (Mk("LAST", -0.08), T.END, -12.0)]                                       # the last word: bed -12 dB
DIPS += [(T.At(t - 0.05, "whistle"), T.At(t + d + 0.08, "whistle end"), -5.0)  # the cooker whistles in holes
         for t, d in zip(_CK.times(), (0.3, 0.38, 0.42))]
# SFX rides: the near-silence before 'Wait, what?' (the beds dip), the last word
SFX_DIPS = [(Mk("MOON_E", -0.05), Mk("WHAT_E", 0.05), -9.0),
            (Mk("LAST", -0.08), T.END, -12.0)]


def write_atomic(path, x):
    """write a WAV next to its final path, then rename it over (a reader never sees a half-written file; the review
    render muxes whatever mix.wav exists when its chunks finish). Retries if another process holds the old file."""
    tmp = path + ".tmp"
    write_wav(tmp, x)
    for k in range(60):
        try:
            os.replace(tmp, path)
            return
        except PermissionError:
            time.sleep(0.5)
    raise SystemExit(f"could not replace {path} (held open by another process); the new file is {tmp}")


def log(*a):
    print(f"[{time.strftime('%H:%M:%S')}]", *a, flush=True)


def _hash(files):
    h = hashlib.sha1()
    for f in files:
        h.update(open(os.path.join(HERE, f) if not os.path.isabs(f) else f, "rb").read())
    return h.hexdigest()[:12]


STAGE_FILES = {"music": ["timeline.py", "music.py", "instruments.py", "dsp.py"],
               "sfx": ["timeline.py", "sfx.py", "sfx_gen.py", "instruments.py", "dsp.py"]}


def timeline_signature():
    """every number the renders read from timeline.py (resolved times, grids, length, overrides): comment / text
    edits do not force a re-render, any timing change does"""
    d = {"N": T.N, "events": [(e.name, e.t, e.t1, e.times(), sorted((k, repr(v)) for k, v in e.kw.items())) for e in T.EVENTS],
         "marks": {k: T.mark(k) for k in T.MARKS}, "sections": [(n, a.t, b.t) for n, a, b, _ in T.SECTIONS],
         "grids": {k: (g.d, g.spb) for k, g in T.grids().items()}, "ov": T.OVERRIDES}
    return json.dumps(d, sort_keys=True, default=str)


def cache_path(name):
    files = [f for f in STAGE_FILES[name] if f != "timeline.py"] + ([T.VOICE_PATH] if name == "sfx" else [])
    h = hashlib.sha1((_hash(files) + timeline_signature()).encode()).hexdigest()[:12]
    return os.path.join(CACHE, f"{name}_{h}.npy")


def stage(name):
    """render one stem in its own process (keeps the peak memory low) and cache it as float32"""
    os.makedirs(CACHE, exist_ok=True)
    p = cache_path(name)
    for old in os.listdir(CACHE):
        if old.startswith(name + "_") and old.endswith(".npy") and os.path.join(CACHE, old) != p:
            os.remove(os.path.join(CACHE, old))
    if name == "music":
        import music
        b = music.build()
        json.dump(b.cues, open(os.path.join(CACHE, "music_cues.json"), "w"))
        log("music built")
        out, levels = music.render(b, ref=-20.0)
        log("music levels (measured, target)", {k: (float(a), float(c)) for k, (a, c) in levels.items()})
        import gc
        import shutil
        b.tr.clear()
        gc.collect()
        shutil.rmtree(music.TRK_DIR, ignore_errors=True)
    else:
        import sfx
        v_ref = integrated(load_voice())
        out, C = sfx.render(v_ref)
        json.dump({c.name + f"@{c.t:.3f}": c.measured for c in C}, open(os.path.join(CACHE, "sfx_levels.json"), "w"))
    np.save(p, np.asarray(out, np.float32))
    log(f"stage {name} cached -> {os.path.basename(p)}")


def cached(name):
    p = cache_path(name)
    if not os.path.exists(p):
        log(f"rendering {name} (subprocess) ...")
        r = subprocess.run([sys.executable, "-I", os.path.abspath(__file__), "--stage", name], cwd=HERE)
        if r.returncode != 0 or not os.path.exists(p):
            raise SystemExit(f"stage {name} failed")
    else:
        log("cache hit", name, os.path.basename(p))
    return np.load(p).astype(np.float32)


# ================================================================ voice
def load_voice():
    """voice.wav (any rate / channels / PCM or float) -> stereo float32 at 48 kHz, exactly the mix length. Gain only."""
    x, sr = sf.read(T.VOICE_PATH, dtype="float64", always_2d=True)
    v = x.mean(1)
    if sr != SR:
        from math import gcd
        g = gcd(SR, sr)
        v = signal.resample_poly(v, SR // g, sr // g)
        log(f"voice resampled {sr} -> {SR} Hz")
    out = np.zeros((2, N), np.float32)
    out[:, : min(N, len(v))] = v[:N]
    if len(v) > N:
        tail = v[N:]
        if np.max(np.abs(tail)) > 1e-3:
            log(f"WARNING voice is {len(v) / SR:.3f} s, longer than the mix ({N / SR:.3f} s) and the cut tail is not silent")
    return out


def speech_spans(words, v=None, merge=0.3):
    """spans where the voice speaks: words.json word spans UNION the measured voice energy (catches the scoff,
    chuckle, sigh and word ends the transcript times cut short)"""
    sp = [[float(w["s"]), float(w["e"])] for w in words]
    if v is not None:
        hop = ns(0.01)
        m = v.mean(0)
        nfr = len(m) // hop
        e = 10 * np.log10(np.mean(m[: nfr * hop].reshape(nfr, hop) ** 2, axis=1) + 1e-12)
        ref = np.percentile(e[e > -60], 90)
        act = e > ref - 30
        k = 0
        while k < nfr:
            if act[k]:
                j = k
                while j < nfr and act[j]:
                    j += 1
                sp.append([k * 0.01, j * 0.01])
                k = j
            else:
                k += 1
    sp.sort()
    out = []
    for s, e_ in sp:
        if out and s - out[-1][1] < merge:
            out[-1][1] = max(out[-1][1], e_)
        else:
            out.append([s, e_])
    return out


def voice_activity(spans, pre=0.08, post=0.12, att=0.07, rel=0.45, ctrl=1000):
    nc = int(T.DUR * ctrl) + 2
    va = np.zeros(nc)
    for s, e in spans:
        va[max(0, int((s - pre) * ctrl)): int((e + post) * ctrl)] = 1.0
    ka, kr = 1 - np.exp(-1 / (att * ctrl)), 1 - np.exp(-1 / (rel * ctrl))
    out = np.zeros(nc)
    e = 0.0
    for i in range(nc):
        tgt = va[i]
        e += (tgt - e) * (ka if tgt > e else kr)
        out[i] = e
    return np.arange(nc) / ctrl, out


def duck(m, spans):
    """broadband sidechain duck + speech-band dynamic EQ (parallel bell: m - k * bandpass(m), k from the voice key)"""
    tc, env = voice_activity(spans)
    a = np.interp(np.arange(N) / SR, tc, env)
    g = DUCK_DB * a
    mid = signal.sosfilt(signal.butter(1, [800, 4000], btype="bandpass", fs=SR, output="sos"), m, axis=-1).astype(np.float32)
    mid *= ((1 - dbg(MID_DUCK_DB)) * a).astype(np.float32)[None, :]
    m -= mid
    del mid
    m *= dbg(g).astype(np.float32)[None, :]
    return m, g


def ride_curve(dips, smooth=0.08):
    curve = np.zeros(N)
    for a, b, db in dips:
        d = np.zeros(N)
        d[max(0, ns(a.t)): max(0, ns(b.t))] = db
        curve += ndimage.uniform_filter1d(d, ns(smooth), mode="nearest")
    return curve


def section_db(m_ducked, v):
    gains = {}
    for name, a, b, _d in T.SECTIONS:
        if name in SILENT_SECTIONS:
            continue
        seg = slice(ns(a.t), ns(b.t))
        Lm, Lv = integrated(m_ducked[:, seg]), integrated(v[:, seg])
        gains[name] = (Lv + MUSIC_TARGET[name] - Lm) if (np.isfinite(Lm) and np.isfinite(Lv)) else 0.0
    curve = np.zeros(N)
    t = np.arange(N) / SR
    prev = None
    for name, a, b, _d in T.SECTIONS:
        g = gains.get(name, prev if prev is not None else 0.0)
        curve[t >= a.t] = g
        prev = g
    curve = ndimage.uniform_filter1d(curve, ns(0.3), mode="nearest")
    return curve + ride_curve(DIPS), gains


def margin_keeper(v, m, s, spans, win=0.3, hop=0.01):
    """extra bed dip where the voice is momentarily soft (phrase tails, asides): keeps voice - (music + sfx) >=
    KEEP_MARGIN LU in 300 ms K-weighted windows during speech. The SFX stem gives up to KEEP_SFX_DIP dB, the music
    the rest (up to KEEP_MAX_DIP dB); hold 60 ms, attack 30 ms, release 220 ms. The voice is never touched.
    -> (music dB curve, sfx dB curve, stats)"""
    Lv, _ = _blocks(v, win, hop)
    Lm, _ = _blocks(m, win, hop)
    Ls, _ = _blocks(s, win, hop)
    n = min(len(Lv), len(Lm), len(Ls))
    Lv, Lm, Ls = Lv[:n], Lm[:n], Ls[:n]
    tc = np.arange(n) * hop + win / 2
    speech = np.zeros(n, bool)
    for a, b in spans:
        speech |= (tc >= a) & (tc <= b)
    speech &= Lv > integrated(v) - 25
    tgt = Lv - KEEP_MARGIN
    Lb = 10 * np.log10(10 ** (Lm / 10) + 10 ** (Ls / 10))
    d_s = np.where(speech, np.clip(tgt - Lb, -KEEP_SFX_DIP, 0.0), 0.0)
    pv = 10 ** (tgt / 10) - 10 ** ((Ls + d_s) / 10)
    need = np.where(pv > 0, 10 * np.log10(np.maximum(pv, 1e-30)), -200.0)
    d_m = np.where(speech, np.clip(need - Lm, -KEEP_MAX_DIP, 0.0), 0.0)

    def smooth(dip):
        mag = ndimage.maximum_filter1d(-dip, size=int(round(0.12 / hop)) + 1)
        out = np.zeros(n)
        e = 0.0
        ka, kr = 1 - np.exp(-hop / 0.03), 1 - np.exp(-hop / 0.22)
        for i, x in enumerate(mag):
            e += (x - e) * (ka if x > e else kr)
            out[i] = e
        return out
    om, os_ = smooth(d_m), smooth(d_s)
    tt_ = np.arange(N) / SR
    act = om > 0.5
    stats = dict(active_pct=float(act.mean() * 100), max_dip=float(om.max()),
                 mean_dip_when_active=float(om[act].mean()) if act.any() else 0.0,
                 sfx_active_pct=float((os_ > 0.5).mean() * 100), sfx_max_dip=float(os_.max()))
    return -np.interp(tt_, tc, om), -np.interp(tt_, tc, os_), stats


def _klev(x, a, b):
    """K-weighted energy level (dB) of x over [a, b] s"""
    i, j = ns(a), max(ns(b), ns(a) + 1)
    pad = min(i, ns(0.1))
    k = kfilt(np.asarray(x[:, i - pad:j], np.float64))[:, pad:]
    return 10 * np.log10(np.mean(k ** 2) + 1e-20)


def word_guard(v, m, s, words):
    """THE STRESSED-WORD GUARD: for every timeline.STRESSED word, if voice - bed < GUARD_MARGIN (K-weighted over the
    word), the music dips under that word by the deficit (<= GUARD_MAX_DIP, 60 ms ramps); if voice - SFX < GUARD_SFX_MARGIN
    the SFX dips too. The voice is never touched. -> (music dB curve, sfx dB curve, list of the rides it made)"""
    cm, cs = np.zeros(N), np.zeros(N)
    log_ = []
    for lab, wd, occ in T.STRESSED:
        w = words[T.word_index(wd, occ)]
        a, b = float(w["s"]), float(w["e"])
        lv, lm, ls = _klev(v, a, b), _klev(m, a, b), _klev(s, a, b)
        ds = min(0.0, max(-GUARD_MAX_DIP, (lv - GUARD_SFX_MARGIN) - ls))
        need = lv - GUARD_MARGIN
        rest = 10 ** (need / 10) - 10 ** ((ls + ds) / 10)
        dm = min(0.0, max(-GUARD_MAX_DIP, (10 * np.log10(rest) if rest > 0 else -99.0) - lm))
        if dm < -0.05 or ds < -0.05:
            i, j = ns(max(0.0, a - 0.06)), ns(min(T.DUR, b + 0.05))
            cm[i:j] = np.minimum(cm[i:j], dm)
            cs[i:j] = np.minimum(cs[i:j], ds)
            log_.append((lab, round(a, 2), round(dm, 1), round(ds, 1)))
    sm = lambda c: ndimage.uniform_filter1d(ndimage.minimum_filter1d(c, ns(0.06)), ns(0.06))
    return sm(cm), sm(cs), log_


# ================================================================ limiter
def limiter_gain(pk, ceil_db=CEIL_DBTP, look=0.003, rel=0.03):
    """gain curve from a 4x-oversampled peak envelope: look-ahead min filter, release one-pole, centred smoothing"""
    c = dbg(ceil_db)
    n = len(pk)
    gr = np.minimum(1.0, c / np.maximum(pk, 1e-12))
    La = max(1, ns(look))
    g1 = ndimage.minimum_filter1d(gr, 2 * La + 1, mode="nearest")
    g2 = g1.copy()
    idx = np.flatnonzero(g1 < 1.0)
    if len(idx):
        kr = 1 - np.exp(-1 / (rel * SR))
        gap = ns(rel * 8)
        brk = np.flatnonzero(np.diff(idx) > gap)
        starts = np.concatenate([[idx[0]], idx[brk + 1]])
        ends = np.concatenate([idx[brk], [idx[-1]]])
        for a, b_ in zip(starts, ends):
            e = min(n, b_ + gap)
            seg = g1[a:e]
            out = np.empty(len(seg))
            g = 1.0
            for k in range(len(seg)):
                g = min(seg[k], g + (1 - g) * kr)
                out[k] = g
            g2[a:e] = out
    g3 = ndimage.uniform_filter1d(g2, 2 * La + 1, mode="nearest")
    return np.minimum(g3, 1.0)


# ================================================================ report helpers
def lufs(x):
    v = integrated(x)
    return v if np.isfinite(v) else -99.0


def section_table(v, m, s, words):
    Mv, Mb = momentary(v), momentary(m + s)
    tc = np.arange(len(Mv)) * 0.01 + 0.2
    speak = np.zeros(len(tc), bool)
    for w in words:
        speak |= (tc >= float(w["s"]) + 0.03) & (tc <= float(w["e"]) - 0.03)
    speak &= Mv > lufs(v) - 10
    rows = []
    for name, a, b, _d in T.SECTIONS:
        seg = slice(ns(a.t), ns(b.t))
        Lv, Lm, Ls, Lb = lufs(v[:, seg]), lufs(m[:, seg]), lufs(s[:, seg]), lufs(m[:, seg] + s[:, seg])
        k = speak & (tc >= a.t) & (tc < b.t) & np.isfinite(Mb) & (Mb > -70)
        p10 = float(np.percentile(Mv[k] - Mb[k], 10)) if k.sum() > 5 else float("nan")
        med = float(np.median(Mv[k] - Mb[k])) if k.sum() > 5 else float("nan")
        mn = float(np.min(Mv[k] - Mb[k])) if k.sum() > 5 else float("nan")
        rows.append((name, a.t, b.t, Lv, Lm, Ls, Lb, Lv - Lb, p10, med, mn))
    return rows


def worst_words(v, m, s, words, n=14):
    """words whose 400 ms momentary margin (voice - bed) is smallest"""
    Mv, Mb = momentary(v), momentary(m + s)
    out = []
    for w in words:
        c = (float(w["s"]) + float(w["e"])) / 2
        i = int(round((c - 0.2) / 0.01))
        if 0 <= i < len(Mv) and np.isfinite(Mb[i]):
            out.append((float(Mv[i] - Mb[i]), w["w"], float(w["s"])))
    return sorted(out)[:n]


def word_margin(v, b, w):
    """voice - bed (dB, K-weighted energy as in BS.1770) over one word's span"""
    a, z = ns(float(w["s"])), max(ns(float(w["e"])), ns(float(w["s"])) + 1)
    pad = min(a, ns(0.1))
    kv = kfilt(np.asarray(v[:, a - pad:z], np.float64))[:, pad:]
    kb = kfilt(np.asarray(b[:, a - pad:z], np.float64))[:, pad:]
    return 10 * np.log10((np.mean(kv ** 2) + 1e-20) / (np.mean(kb ** 2) + 1e-20))


def ffmpeg_ebur(path):
    try:
        r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"],
                           capture_output=True, text=True, timeout=300)
        txt = r.stderr
        i = txt.rfind("Summary:")
        if i < 0:
            return txt[-1500:]
        out = []
        for line in txt[i:].splitlines():
            out.append(line.rstrip())
            if line.strip().startswith("Peak:"):
                break
        return "\n".join(l for l in out if l)
    except Exception as e:  # noqa
        return f"ffmpeg check failed: {e}"




# ================================================================ main
def main():
    t_start = time.time()
    words = T.words()
    for w in T.WARNINGS:
        log("TIMELINE WARNING", w)
    v = load_voice()
    spans = speech_spans(words, v)
    v_ref = integrated(v)
    log(f"voice: {v_ref:.2f} LUFS (as stereo), TP {true_peak(v):.2f} dBTP; mix {T.DUR:.4f} s = {N} samples ({T.LENGTH_SRC})")

    m_raw = cached("music")
    s_st = cached("sfx")
    try:
        mcues = [tuple(x) for x in json.load(open(os.path.join(CACHE, "music_cues.json")))]
    except Exception:  # noqa
        mcues = []
    log("music", f"{lufs(m_raw):.2f} LUFS raw")
    m, dk = duck(m_raw, spans)
    del m_raw
    sec_curve, sec_gains = section_db(m, v)
    m *= dbg(sec_curve).astype(np.float32)[None, :]
    end = N - ns(0.06)
    m[:, end:] *= np.linspace(1, 0, N - end).astype(np.float32)[None, :]
    s_st *= dbg(ride_curve(SFX_DIPS)).astype(np.float32)[None, :]
    kg, ks, keep_stats = margin_keeper(v, m, s_st, spans)
    m *= dbg(kg).astype(np.float32)[None, :]
    s_st *= dbg(ks).astype(np.float32)[None, :]
    del kg, ks
    log("margin keeper", {k: round(x, 2) for k, x in keep_stats.items()})
    gm_, gs_, guard_log = word_guard(v, m, s_st, words)
    m *= dbg(gm_).astype(np.float32)[None, :]
    s_st *= dbg(gs_).astype(np.float32)[None, :]
    log("stressed-word guard rides (word, s, music dB, sfx dB):", guard_log)

    import sfx
    C = sfx.cues()
    try:
        lv = json.load(open(os.path.join(CACHE, "sfx_levels.json")))
    except Exception:  # noqa
        lv = {}
    for c in C:
        c.measured = lv.get(c.name + f"@{c.t:.3f}")
    log("sfx", f"{lufs(s_st):.2f} LUFS")

    # ---------------- master (peak envelope computed once: peaks scale with the gain)
    mix0 = v + m
    mix0 += s_st
    pk0 = tp_env(mix0)
    G = TARGET_LUFS - lufs(mix0)
    for it in range(8):
        g3 = limiter_gain(pk0 * dbg(G))
        y = mix0 * (dbg(G) * g3).astype(np.float32)[None, :]
        L = lufs(y)
        log(f"master iter {it}: gain {G:+.2f} dB -> {L:.2f} LUFS, max GR {-20 * np.log10(g3.min()):.2f} dB")
        if abs(L - TARGET_LUFS) < 0.02:
            break
        G += TARGET_LUFS - L
        del y
    del mix0, pk0
    edge = np.ones(N, np.float32)
    edge[:ns(0.004)] = np.linspace(0, 1, ns(0.004))
    edge[N - ns(0.02):] = np.linspace(1, 0, ns(0.02))
    y *= edge[None, :]
    assert y.shape == (2, N), y.shape
    write_atomic(os.path.join(HERE, "mix.wav"), y)
    gg = (dbg(G) * g3).astype(np.float32) * edge
    v *= gg[None, :]
    m *= gg[None, :]
    s_st *= gg[None, :]
    gv, gm, gs = v, m, s_st
    write_atomic(os.path.join(HERE, "stem_voice.wav"), gv)
    write_atomic(os.path.join(HERE, "stem_music.wav"), gm)
    write_atomic(os.path.join(HERE, "stem_sfx.wav"), gs)
    log("wrote mix + stems")

    # ---------------- measure
    I_, TP, LRA = lufs(y), true_peak(y), lra(y)
    Mmax, Smax = float(np.max(momentary(y))), float(np.max(short_term(y)))
    grdb = -20 * np.log10(g3)
    vmask = np.zeros(N, bool)
    for s_, e_ in spans:
        vmask[ns(s_): ns(e_)] = True
    gr_stats = dict(max=float(grdb.max()), pct_over_0_5=float((grdb > 0.5).mean() * 100), pct_over_0_1=float((grdb > 0.1).mean() * 100),
                    max_on_speech=float(grdb[vmask].max()) if vmask.any() else 0.0,
                    pct_speech_over_1=float((grdb[vmask] > 1.0).mean() * 100) if vmask.any() else 0.0)
    peaks = {k: 20 * np.log10(np.abs(x).max() + 1e-12) for k, x in (("voice", gv), ("music", gm), ("sfx", gs))}
    rows = section_table(gv, gm, gs, words)
    ww = worst_words(gv, gm, gs, words)
    key = {}
    for lab, wd, occ in T.STRESSED:
        w = words[T.word_index(wd, occ)]
        key[lab] = (round(float(word_margin(gv, gm + gs, w)), 1), round(float(word_margin(gv, gs, w)), 1))
    tail = slice(ns(T.mark("LAST_E") + 0.02), N)
    sting_overlap = float(20 * np.log10(np.sqrt(np.mean(gv[:, tail] ** 2)) + 1e-12))
    eb = ffmpeg_ebur(os.path.join(HERE, "mix.wav"))
    stats = dict(I=I_, TP=TP, LRA=LRA, Mmax=Mmax, Smax=Smax, G=G, gr=gr_stats, peaks=peaks, v_ref=v_ref,
                 voice_I=lufs(gv), music_I=lufs(gm), sfx_I=lufs(gs), sec_gains=sec_gains, key_words=key,
                 voice_rms_after_last_word_db=sting_overlap, keeper=keep_stats, guard=guard_log)
    log(json.dumps({k: (round(v_, 2) if isinstance(v_, float) else v_) for k, v_ in stats.items() if k not in ("gr", "peaks", "sec_gains", "key_words")}))
    log("GR", gr_stats, "stem peaks dBFS", {k: round(p, 2) for k, p in peaks.items()})
    for r in rows:
        log(f"{r[0]:<10} {r[1]:6.2f}-{r[2]:6.2f}s voice {r[3]:6.1f} music {r[4]:6.1f} sfx {r[5]:6.1f} bed {r[6]:6.1f} "
            f"margin {r[7]:5.1f}  speech med {r[9]:5.1f} p10 {r[8]:5.1f} min {r[10]:5.1f}")
    log("tightest words (voice - bed, 400 ms):", ", ".join(f"{w}@{t:.2f}s {d:.1f}" for d, w, t in ww))
    log("stressed words (voice - bed, voice - sfx; K-weighted over the word, dB):", key)
    print(eb)
    write_cues(C, mcues, stats, rows, ww, eb, v_ref, G)
    json.dump(dict(stats=stats, rows=rows), open(os.path.join(CACHE, "last_stats.json"), "w"), default=float)
    log(f"done in {time.time() - t_start:.0f} s")
    if "--sheets" in sys.argv:
        sheets(gv, gm, gs, y, words)


SHEET_WINDOWS = [(0.0, 6.4, "hook_dare"), (5.8, 14.6, "dare"), (14.0, 22.4, "midnight_lamp"), (21.8, 27.2, "pounce"),
                 (26.0, 32.0, "court_home"), (31.5, 36.4, "noon_sunset"), (35.6, 40.4, "mock"), (39.6, 46.0, "march_talk"), (45.2, 52.8, "talk_answer"),
                 (52.4, 58.6, "fact"), (56.4, 64.0, "explain"), (63.5, 69.2, "laugh"), (68.4, T.DUR, "today")]


def sheets(gv, gm, gs, y, words):
    import analyze as A_
    os.makedirs(CHECK, exist_ok=True)
    marks = [(e.t * T.FPS, e.name) for e in T.EVENTS]
    for t0, t1, nm in SHEET_WINDOWS:
        A_.sheet(os.path.join(CHECK, f"sheet_{nm}.png"), [("voice", gv), ("music", gm), ("sfx", gs), ("mix", y)], t0, min(t1, T.DUR),
                 words=words, marks=[mk for mk in marks if t0 <= mk[0] / T.FPS <= t1], W=1400, H=150,
                 title=f"{nm}: {t0:.1f}-{min(t1, T.DUR):.1f} s (ticks = frames at 30 fps)")
    log("sheets written to _check/")


def write_cues(C, mcues, st_, rows, ww, eb, v_ref, G):
    vI = v_ref + G
    L = []
    w = L.append
    fmt = lambda x: "-" if (x <= -98 or not np.isfinite(x)) else f"{x:.1f}"
    w("# Birbal's Khichdi - soundtrack cue sheet")
    w("")
    w("All sound is original: synthesized in numpy/scipy (`instruments.py`, `sfx_gen.py`), placed by `music.py` / `sfx.py`, "
      "mixed by `mix.py`. No samples, no downloaded music or SFX, no borrowed melodies (no CC0 material is used, so there "
      "is nothing to credit). Voice = `public/birbal/voice.wav` (LOCKED), gain only (no EQ, no compression, no pitch).")
    w("")
    w("**Every time below is a WORD of the narration (word, occurrence, offset in seconds; `timeline.py`), pinned to "
      "its picture frame by `events.json`** (`picture_sync.mjs` runs the film's own scene code). The canonical words "
      "with the picture's times are `words_canon.json` (timing.ts CW: the transcript aligned to the script).")
    w("")
    w("## Re-sync after a picture change (from the project root)")
    w("```")
    w("node shorts/birbal/audio/picture_sync.mjs")
    w("cd shorts/birbal/audio && ../../../.venv/Scripts/python.exe -I mix.py && ../../../.venv/Scripts/python.exe -I qa_audio.py")
    w("```")
    w(f"- **Length:** `length.json` = `{{\"frames\": {round(T.TOTAL_F)}, \"fps\": 30}}` (timing.ts TOTAL = ceil((last word end + "
      f"TAIL 0.25) x 30)). The mix is always exactly **{T.DUR:.4f} s = {T.TOTAL_F:.2f} frames = {N:,} samples** ({T.LENGTH_SRC}).")
    w("- **Event times:** `events.json` maps every EVENT or MARKER name below to the absolute time (s) of its picture "
      "frame; a number moves the start (the end keeps its length), `[start, end]` sets both; multi-hit events take "
      "`name#k` (hit k) and `name#n` (the count). Keys the sound does not use are informational (`fx_*`, `lake_*`, "
      "`argue_*`, `payoff_*`, `court_*`: the scenes' raw named times).")
    w("- **What picture_sync reads:** shots.ts (SHOTS / XFADE / XKIND / JOIN: every boundary), fx_beats `T` (the spark, the "
      "moon, the fading fan, the lids, the bubble), court_act `T7`..`T10`, `MW0` / `MW1`, `FAINT`, `TWITCH`, `BUBBLE_OFF`, "
      "court `PUSH_END`, court_fall `ROLL` / `TIP` / `LAND` / `TWITCH_M`, hook `HOOK_T`, argue `ARGUE_T`, payoff "
      "`PAYOFF_T`, lake `LAKE_T`; and it runs every scene's `stage()` over every frame with the real camera, recording "
      "`act()` (walk phases -> footsteps, pose cycles -> fan strokes / knee slap / finger drums / the tapping foot, "
      "`Act.shiver` -> the chattering teeth exactly as anim.ts `chatterVis` draws the jaw), `catCue`, `twigToss` / "
      "`twigFlare`, `dipSplash`, `dustPuff` (the casket and the pole), `wader`.")
    w(f"- Overrides in use: {len(T.OVERRIDES)} keys.")
    w("")
    w("## Files")
    w("| file | content |")
    w("|---|---|")
    w(f"| `mix.wav` | final mix, 48 kHz, stereo, 24-bit, {N:,} samples = {T.DUR:.4f} s |")
    w("| `stem_voice.wav` / `stem_music.wav` / `stem_sfx.wav` | stems at mix gain incl. the master limiter's gain curve: voice + music + sfx = mix.wav |")
    w("| `timeline.py` | THE event table: word anchors for every SFX event, marker, music section and tempo grid |")
    w("| `sfx.py` / `sfx_gen.py` | SFX cue list (levels, reverb space, pan) / the synthesis of every effect |")
    w("| `music.py` / `instruments.py` | the score / the synthesized instruments (bansuri, sarangi, tabla, tanpura, pizzicato, santoor, swarmandal, glock, manjira) |")
    w("| `mix.py` / `qa_audio.py` / `analyze.py` | mix + master + this sheet / QA (`qa.json`) / spectrogram sheets (`--sheets`) |")
    w("| `picture_sync.mjs` / `events.json` / `length.json` / `words_canon.json` | picture -> sound sync / the synced times / the exact length / the words |")
    w("")
    w("## Master loudness (own BS.1770-4 meter)")
    w(f"- Integrated **{st_['I']:.1f} LUFS**, true peak **{st_['TP']:.1f} dBTP**, LRA {st_['LRA']:.1f} LU, "
      f"max momentary {st_['Mmax']:.1f} LUFS, max short-term {st_['Smax']:.1f} LUFS")
    w(f"- Stems: voice {st_['voice_I']:.1f} LUFS, music {st_['music_I']:.1f} LUFS, sfx {st_['sfx_I']:.1f} LUFS "
      f"(master gain {G:+.2f} dB, the same on every stem)")
    gr = st_["gr"]
    w(f"- Master limiter (4x oversampled look-ahead, ceiling {CEIL_DBTP} dBTP): max gain reduction {gr['max']:.2f} dB "
      f"({gr['max_on_speech']:.2f} dB on speech, >1 dB on {gr['pct_speech_over_1']:.2f} % of speech), active (>0.1 dB) on "
      f"{gr['pct_over_0_1']:.2f} % of samples")
    kp = st_["keeper"]
    w(f"- Margin keeper (the bed dips where the voice is momentarily soft, target voice - bed >= {KEEP_MARGIN:.0f} LU in "
      f"300 ms windows; music up to {KEEP_MAX_DIP:.0f} dB, SFX up to {KEEP_SFX_DIP:.0f} dB): music dipped on "
      f"{kp['active_pct']:.1f} % of the film (mean {kp['mean_dip_when_active']:.1f} dB when active, max {kp['max_dip']:.1f} dB), "
      f"SFX on {kp['sfx_active_pct']:.1f} % (max {kp['sfx_max_dip']:.1f} dB)")
    w(f"- Stressed-word guard (voice - bed >= {GUARD_MARGIN:.0f} dB and voice - SFX >= {GUARD_SFX_MARGIN:.0f} dB over every "
      f"stressed word, K-weighted; the bed dips under the word, never the voice): " +
      (", ".join(f"'{lab}' {t:.2f} s music {dm:+.1f} sfx {ds:+.1f}" for lab, t, dm, ds in st_["guard"]) or "no rides needed"))
    w(f"- After the last word ends ({T.mark('LAST_E'):.2f} s) the voice stem is at {st_['voice_rms_after_last_word_db']:.1f} dBFS RMS; "
      "the small button (tabla dha, pizzicato Sa, bansuri Sa', manjira) sits there, never on 'khichdi?'.")
    w("")
    w("Stressed words, voice minus bed / voice minus SFX alone (K-weighted over the word, dB): " +
      ", ".join(f"'{k}' {a:+.1f} / {b:+.1f}" for k, (a, b) in st_["key_words"].items()))
    w("")
    w("ffmpeg ebur128 cross-check:")
    w("```")
    w(eb)
    w("```")
    w("")
    w("## Voice on top: per-section loudness (LUFS, integrated per stem, at mix gain)")
    w("bed = music + sfx. margin = voice - bed (integrated over the section). speech median / p10 / min = of the 400 ms "
      "momentary margin (voice - bed) over windows centred on spoken words.")
    w("")
    w("| section | from s | to s | voice | music | sfx | bed | margin LU | speech median | speech p10 | speech min |")
    w("|---|---|---|---|---|---|---|---|---|---|---|")
    for r_ in rows:
        w(f"| {r_[0]} | {r_[1]:.2f} | {r_[2]:.2f} | {fmt(r_[3])} | {fmt(r_[4])} | {fmt(r_[5])} | {fmt(r_[6])} | {r_[7]:.1f} | {fmt(r_[9])} | {fmt(r_[8])} | {fmt(r_[10])} |")
    w("")
    w("Tightest words (voice - bed, 400 ms window): " + ", ".join(f"'{wd}' {t:.2f} s {d:.1f} LU" for d, wd, t in ww))
    w("")
    w("## Music map (original score, D Khamaj: Sa = D; bansuri, sarangi, tabla over a tanpura; Birbal's walking line on pizzicato)")
    w(f"Ducking: {DUCK_DB:.0f} dB broadband + {MID_DUCK_DB:.1f} dB speech-band (0.8-4 kHz) dynamic EQ while the voice speaks "
      "(keyed from the words + the measured voice energy). Music target per section, LU under the voice (after ducking): " +
      ", ".join(f"{k} {v:+.1f}" for k, v in MUSIC_TARGET.items()) + ". Applied section gains (dB): " +
      ", ".join(f"{k} {v:+.1f}" for k, v in st_["sec_gains"].items()) + ".")
    w("")
    w("THE THEME (8ths): `_ P - m G R G m - P D n - D P -` (the question) / `S' - n D P m G R G - R - S - - -` (the answer). "
      "BIRBAL'S LICK: `P n D P`. THE WALKING LINE (quarters, pizzicato, D3 down to D2): `.S .G .P .n | .D .P .m .G`. All "
      "composed for this film.")
    w("")
    w("| section | from (anchor) | s | to | s | music |")
    w("|---|---|---|---|---|---|")
    for name, a, b_, d in T.SECTIONS:
        w(f"| {name} | `{a!r}` | {a.t:.2f} | `{b_!r}` | {b_.t:.2f} | {d} |")
    w("")
    w("Tempo grids (from word markers; a new take or an events.json re-sync re-times them):")
    w("")
    for k, g in T.grids().items():
        w(f"- {k}: beat 0 = {g.d:.3f} s (frame {g.d * T.FPS:.1f}), {g.spb:.4f} s/beat = {g.bpm:.1f} bpm")
    w("")
    w("Music rides (dB): " + "; ".join(f"{a.t:.2f}-{b_.t:.2f} s {db:+.1f}" for a, b_, db in DIPS))
    w("")
    if mcues:
        w("| time s | frame | music cue |")
        w("|---|---|---|")
        for t, d in sorted(mcues):
            w(f"| {t:.2f} | {t * T.FPS:.0f} | {d} |")
        w("")
    w("## Shot boundaries and markers (overridable by name in events.json)")
    w("| marker | s | frame | default anchor | words | meaning |")
    w("|---|---|---|---|---|---|")
    for k, (a, d) in T.MARK_DEF.items():
        t = T.mark(k)
        ov = " **[events.json]**" if k in T.OVERRIDES else ""
        w(f"| `{k}`{ov} | {t:.3f} | {t * T.FPS:.1f} | `{a!r}` | {a.ctx()} | {d} |")
    w("")
    w("## SFX events (every cue: time, anchor, level)")
    w(f"Level convention: every EVENT has a naive level (LU vs the voice stem, as the event's max momentary loudness); "
      f"applied = naive - 6 dB (standard mix rule). BEDS are integrated loudness, not reduced. 'mix LUFS' = the event's "
      f"max momentary loudness in the final mix (voice stem = {vI:.1f} LUFS integrated). Hits = the picture's hit list.")
    w("")
    w("| # | event | s | frame | end s | hits | default anchor | words | what | naive LU | applied LU | mix LUFS | space |")
    w("|---|---|---|---|---|---|---|---|---|---|---|---|---|")
    cmap = {c.name: c for c in C}
    for i, e in enumerate(sorted(T.EVENTS, key=lambda e: (e.t, e.name))):
        c = cmap.get(e.name)
        e1 = f"{e.t1:.3f}" if e.to is not None else ""
        ov = " **[events.json]**" if e.overridden else ""
        hs = e.times() if e.kw.get("times") else []
        htxt = (f"{len(hs)}: " + ", ".join(f"{x:.2f}" for x in hs[:6]) + (" ..." if len(hs) > 6 else "")) if hs else ""
        if c is None:
            w(f"| {i + 1} | `{e.name}`{ov} | {e.t:.3f} | {e.t * T.FPS:.0f} | {e1} | {htxt} | `{e.at!r}` | {e.at.ctx()} | {e.desc} (no cue of its own) | | | | |")
            continue
        kind = " (bed)" if c.kind == "bed" else ""
        meas = c.measured if c.measured is not None else c.applied
        w(f"| {i + 1} | `{e.name}`{kind}{ov} | {e.t:.3f} | {e.t * T.FPS:.0f} | {e1} | {htxt} | `{e.at!r}` | {e.at.ctx()} | {e.desc} | "
          f"{c.naive:+.0f} | {c.applied:+.1f} | {vI + meas:.1f} | {c.space} |")
    w("")
    w("Signature sounds: the twig fire's crackle (`fire_twig1..3`, `twig1_land`, `twig13_land`); the chattering teeth as a "
      "tuned wood-block rhythm (`teeth_night`, `teeth_explain`: one clack per picture jaw-clap); the lid's clack on 'No gold' "
      "(`lid_shut6`); the spark's 'tss' (`spark_dies`, `ray_spark_dies`); the plume's spring (`plume_yelp`, `plume_dal`, "
      "`plume14`, `plume_wide`); the cat's one 'mrrp' (`mrrp`); the neighbour's pressure cooker, three whistles (`cooker`).")
    w("")
    w("Not an SFX event (in the voice): every spoken line, including 'Aha!' and the emperor's and Birbal's lines.")
    w("")
    if T.WARNINGS:
        w("## Timeline warnings")
        for x in T.WARNINGS:
            w(f"- {x}")
        w("")
    open(os.path.join(HERE, "cues.md"), "w", encoding="utf-8").write("\n".join(L))


if __name__ == "__main__":
    if "--stage" in sys.argv:
        stage(sys.argv[sys.argv.index("--stage") + 1])
    else:
        main()
