# Final mix of the Mysore rockets short ("The Fireworks in America's Anthem"): the voice (gain only) + the original
# score (ducked under the speech: broadband sidechain duck + a speech-band dynamic EQ dip, per-section level relative
# to the voice, word-anchored rides) + the synthesized SFX stem. Mastered to -14 LUFS integrated with an own
# 4x-oversampled look-ahead limiter (<= -1 dBTP), EXACTLY the picture length (length.json: 2255 frames = 75.1667 s),
# 48 kHz stereo 24-bit. Writes mix.wav + stem_voice/music/sfx.wav (at mix gain incl. the limiter: voice + music + sfx
# = mix.wav), cues.md (every event / marker / section with its word anchor, levels, loudness report) and, with
# --sheets, spectrogram sheets in _check/.
#   cd shorts/rockets/audio && ../../../.venv/Scripts/python.exe -I mix.py [--sheets]
# Renders are cached by a hash of the source files + every resolved time (words.json, length.json, events.json), so
# only what changed is re-rendered.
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

# music level per section, LU relative to the voice in that section (after ducking): the template's -13 LU bed + the
# user's standard "+3 dB music" = about -10 LU; Hyder / the night / the callback softer, the battle + stadium louder.
MUSIC_TARGET = {"hook": -9.5, "camp": -10.0, "hyder": -12.0, "night": -11.5, "dawn": -9.5, "ladder": -8.5,
                "chaos": -10.0, "surrender": -11.5, "chart": -11.0, "kitchen": -11.5, "iron": -9.5, "seringa": -10.5,
                "sea": -10.5, "woolwich": -10.5, "mchenry": -10.0, "dawnflag": -11.0, "stadium": -9.5, "callback": -13.0}
SILENT_SECTIONS = ("wait",)

A, Mk = T.A, T.M
# music rides (start, end, dB): Hyder's whisper clean, the words on top of the big hits, the whistles in their holes,
# the last word clear
_WH = T.EV["cooker_whistle"]
DIPS = [(Mk("HIDE", -0.1), Mk("HIDE_E", 0.02), -9.0),                       # Hyder's whispered "Light them."
        (A("lit", 1, -0.04), A("them", 1, 0.0, "e"), -2.5),                   # the band hit on "lit them."
        (A("happens", 1, -0.03), A("happens", 1, 0.02, "e"), -4.0),           # the weird riser under "happens."
        (A("begins", 1, -0.03), A("begins", 1, 0.0, "e"), -2.0),              # the war call under "begins,"
        (A("ammunition", 1, 0.0), A("carts", 1, 0.0, "e"), -2.5),             # the suspense build under "carts"
        (A("only", 1, -0.05), A("only", 1, 0.0, "e"), -2.5),                  # the 'pfft' under "only"
        (A("distance", 1, -0.03), A("distance", 1, 0.0, "e"), -3.0),          # the launch step under "distance."
        (A("capital", 1, -0.03), A("capital", 1, 0.0, "e"), -2.5),            # the sober chord under "capital,"
        (Mk("ONE", -0.06), A("rocket", 1, 0.0, "e"), -3.0),                   # tutti under "One rocket,"
        (Mk("FIFTY", -0.06), A("fifty", 1, 0.0, "e"), -3.0),                  # tutti under "fifty,"
        (Mk("HUNDREDS", -0.06), A("hundreds", 1, 0.0, "e"), -3.5),            # tutti under "hundreds,"
        (Mk("CANNON", -0.03), A("fire", 1, 0.0, "e"), -2.5),                  # high Sa + crash under "cannon fire,"
        (A("thick", 1, -0.05), A("thick", 1, 0.0, "e"), -3.0),                # the heavy chord under "thick"
        (Mk("HIMSELF", -0.05), A("himself", 1, 0.0, "e"), -3.0),              # the fanfare's top chord under "himself."
        (A("fires", 1, -0.05), A("fires", 1, 0.0, "e"), -2.5),                # the stab under "fires"
        (Mk("MYSORE", -0.06), A("Mysore", 2, 0.0, "e"), -3.0),                # the landing on "Mysore."
        (Mk("LAST", -0.08), T.END, -12.0)]                                     # the last word: bed -12 dB
DIPS += [(T.At(t - 0.03, "whistle"), T.At(t + d + 0.05, "whistle end"), -5.0)  # the cooker whistles scream in holes
         for t, d in zip(_WH.times(), (0.5, 0.48, 0.53))]
# SFX rides: the whisper, 'Wait, what?', the last word
SFX_DIPS = [(Mk("HIDE", -0.04), Mk("HIDE_E", 0.02), -10.0),
            (Mk("WAIT", -0.03), A("what", 1, 0.03, "e"), -8.0),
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
    for lab, w in (("firework.", words[-1]), ("Light(Hide)", words[T.word_index("Hide")]), ("them#2", words[T.word_index("them", 2)]),
                   ("Wait", words[T.word_index("Wait")]), ("what", words[T.word_index("what")]), ("lit", words[T.word_index("lit")]),
                   ("One", words[T.word_index("One")]), ("hundreds", words[T.word_index("hundreds")]),
                   ("blow", words[T.word_index("blow")]), ("up#2", words[T.word_index("up", 2)]),
                   ("whistle", words[T.word_index("whistle")]), ("blast", words[T.word_index("blast")]),
                   ("glare", words[T.word_index("glare")]), ("Mysore#2", words[T.word_index("Mysore", 2)])):
        key[lab] = round(float(word_margin(gv, gm + gs, w)), 1)
    tail = slice(ns(T.mark("LAST_E") + 0.02), N)
    sting_overlap = float(20 * np.log10(np.sqrt(np.mean(gv[:, tail] ** 2)) + 1e-12))
    eb = ffmpeg_ebur(os.path.join(HERE, "mix.wav"))
    stats = dict(I=I_, TP=TP, LRA=LRA, Mmax=Mmax, Smax=Smax, G=G, gr=gr_stats, peaks=peaks, v_ref=v_ref,
                 voice_I=lufs(gv), music_I=lufs(gm), sfx_I=lufs(gs), sec_gains=sec_gains, key_words=key,
                 voice_rms_after_sting_db=sting_overlap, keeper=keep_stats)
    log(json.dumps({k: (round(v_, 2) if isinstance(v_, float) else v_) for k, v_ in stats.items() if k not in ("gr", "peaks", "sec_gains")}))
    log("GR", gr_stats, "stem peaks dBFS", {k: round(p, 2) for k, p in peaks.items()})
    for r in rows:
        log(f"{r[0]:<10} {r[1]:6.2f}-{r[2]:6.2f}s voice {r[3]:6.1f} music {r[4]:6.1f} sfx {r[5]:6.1f} bed {r[6]:6.1f} "
            f"margin {r[7]:5.1f}  speech med {r[9]:5.1f} p10 {r[8]:5.1f} min {r[10]:5.1f}")
    log("tightest words (voice - bed, 400 ms):", ", ".join(f"{w}@{t:.2f}s {d:.1f}" for d, w, t in ww))
    log("key words (voice - bed, K-weighted over the word, dB):", key)
    print(eb)
    write_cues(C, mcues, stats, rows, ww, eb, v_ref, G)
    json.dump(dict(stats=stats, rows=rows), open(os.path.join(CACHE, "last_stats.json"), "w"), default=float)
    log(f"done in {time.time() - t_start:.0f} s")
    if "--sheets" in sys.argv:
        sheets(gv, gm, gs, y, words)


SHEET_WINDOWS = [(0.0, 8.4, "hook"), (7.8, 14.6, "camp"), (14.1, 19.6, "hyder"), (17.5, 25.0, "night"),
                 (24.5, 31.0, "dawn_ladder"), (30.0, 37.4, "battle_carts"), (36.8, 41.5, "surrender_wait"),
                 (40.3, 45.7, "chart"), (45.3, 50.2, "kitchen"), (49.8, 56.3, "iron_seringa"), (55.9, 62.3, "sea_woolwich"),
                 (61.8, 68.5, "mchenry_dawn"), (68.0, 73.6, "stadium"), (73.2, T.DUR, "callback")]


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
    w("# The Fireworks in America's Anthem (Mysore rockets) - soundtrack cue sheet")
    w("")
    w("All sound is original: synthesized in numpy/scipy (`instruments.py`, `sfx_gen.py`), placed by `music.py` / `sfx.py`, "
      "mixed by `mix.py`. No samples. The one quotation (two bars of the US anthem's 'the rockets' red glare' phrase, public "
      "domain, cleared by main) is played on our own synthesized cornet. Voice = `shorts/rockets/voice/voice.wav` (LOCKED), "
      "gain only (no EQ, no compression, no pitch).")
    w("")
    w("**Every time below comes from a WORD of `shorts/rockets/voice/words.json` (word, occurrence, offset in seconds; "
      "`timeline.py`).** Re-run after any timing change: `cd shorts/rockets/audio && ../../../.venv/Scripts/python.exe -I mix.py` "
      "(`--sheets` adds spectrogram sheets in `_check/`; `qa_audio.py` checks the result and writes `qa.json`). Renders are "
      "cached by a hash of the sources + every resolved time.")
    w("")
    w("## Re-sync to the picture without code edits")
    w(f"- **Length:** `length.json` next to this file: `{{\"frames\": 2255}}` (30 fps). Current: "
      f"**{T.DUR:.4f} s = {T.TOTAL_F:.2f} frames = {N:,} samples** ({T.LENGTH_SRC}). The mix is always exactly this long.")
    w("  - `src/videos/rockets/timing.ts` TOTAL = ceil((last word end + TAIL 0.25) x 30) = "
      f"{int(np.ceil((T.WORDS[-1]['e'] + 0.25) * 30 - 1e-9))} frames for this take.")
    w("- **Picture sync:** `node shorts/rockets/audio/picture_sync.mjs` (from the project root) runs the film's own code "
      "(`src/videos/rockets/shots.ts`, the set cues, the scene modules) in node and rewrites `events.json` with the exact "
      "time of every shot boundary, set cue and staged FX event; then re-run `mix.py` and `qa_audio.py`.")
    w("- **Event times:** `events.json` maps any EVENT or MARKER name below to the absolute time of its picture frame "
      "(seconds = frame / 30): `{\"tumbril_blast\": 36.30, \"X12\": 45.5, \"cooker_whistle#3\": 47.9}`.")
    w("  - A number moves the event's start (its end keeps the same length); `[start, end]` sets both.")
    w("  - Moving a MARKER moves everything anchored to it: the music section boundaries, the tempo grids built on it and "
      "the SFX referencing it (e.g. `X2`..`X17B` = the crossfade centres, `CUT1`..`CUT4` = the hard cuts, `LIT`, `ONE`, `BLOW`, `MORPH`).")
    w("  - Multi-hit events (`cord_lash`, `night_rockets`, `skip`, `tumbril_blast`, `cooker_whistle`, `hammer`, `salvo`, `pyro`...): "
      "`name#k` moves hit k; `name#n` caps the number of hits.")
    w(f"- Overrides in use: {', '.join(sorted(T.OVERRIDES)) if T.OVERRIDES else 'none (Phase 1: every time is a word anchor)'}.")
    w("")
    w("## Files")
    w("| file | content |")
    w("|---|---|")
    w(f"| `mix.wav` | final mix, 48 kHz, stereo, 24-bit, {N:,} samples = {T.DUR:.4f} s |")
    w("| `stem_voice.wav` / `stem_music.wav` / `stem_sfx.wav` | stems at mix gain incl. the master limiter's gain curve: voice + music + sfx = mix.wav |")
    w("| `timeline.py` | THE event table: word anchors for every SFX event, marker, music section and tempo grid |")
    w("| `sfx.py` / `sfx_gen.py` | SFX cue list (levels, reverb space) / the synthesis of every effect (one shared whistle core: rocket = cooker) |")
    w("| `music.py` / `instruments.py` | the score / the synthesized instruments (nadaswaram, thavil, fife, field drum, cornet...) |")
    w("| `mix.py` / `qa_audio.py` / `analyze.py` | mix + master + this sheet / QA (`qa.json`) / spectrogram sheets |")
    w("| `picture_sync.mjs` / `events.json` / `length.json` | picture -> sound sync / the synced times / the exact length |")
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
    w(f"- Key words, voice minus bed (K-weighted over the word): " + ", ".join(f"'{k}' {v:+.1f} dB" for k, v in st_["key_words"].items()))
    kp = st_["keeper"]
    w(f"- Margin keeper (the bed dips where the voice is momentarily soft, target voice - bed >= {KEEP_MARGIN:.0f} LU in "
      f"300 ms windows; music up to {KEEP_MAX_DIP:.0f} dB, SFX up to {KEEP_SFX_DIP:.0f} dB): music dipped on "
      f"{kp['active_pct']:.1f} % of the film (mean {kp['mean_dip_when_active']:.1f} dB when active, max {kp['max_dip']:.1f} dB), "
      f"SFX on {kp['sfx_active_pct']:.1f} % (max {kp['sfx_max_dip']:.1f} dB)")
    w(f"- After the last word ends ({T.mark('LAST_E'):.2f} s) the voice stem is at {st_['voice_rms_after_sting_db']:.1f} dBFS RMS; "
      "the tiny thavil + jalra button sits there, never on 'firework.'.")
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
    w("## Music map (original score: Sa = D; the Indian motif in raga-flavoured Hamsadhwani S R G P N; the British camp and the explainer in G major; the sea lilt and the anthem quote in D)")
    w(f"Ducking: {DUCK_DB:.0f} dB broadband + {MID_DUCK_DB:.1f} dB speech-band (0.8-4 kHz) dynamic EQ while the voice speaks "
      "(keyed from words.json + the measured voice energy). Music target per section, LU under the voice (after ducking): " +
      ", ".join(f"{k} {v:+.1f}" for k, v in MUSIC_TARGET.items()) + ". Applied section gains (dB): " +
      ", ".join(f"{k} {v:+.1f}" for k, v in st_["sec_gains"].items()) + ".")
    w("")
    w("The rocket motif (8ths): `S R G . P N S' .` rising (the rocket), `N P G R S` coming down. It rises with the lashing "
      "in the hook, is Hyder's cool low phrase, the dawn war call, the three ladder steps (S / R / G on 'One' / 'fifty' / "
      "'hundreds', climbing to high Sa on 'cannon'), returns proud on 'Mysore's rockets were iron' (with the same three "
      "steps for 'more pressure, more push, more distance'), slow at Seringapatam, and comes home on 'grandchild ... "
      "Mysore' when the anthem quote's held A bends into the nadaswaram.")
    w("")
    w("| section | from (anchor) | s | to | s | music |")
    w("|---|---|---|---|---|---|")
    for name, a, b_, d in T.SECTIONS:
        w(f"| {name} | `{a!r}` | {a.t:.2f} | `{b_!r}` | {b_.t:.2f} | {d} |")
    w("")
    w("Tempo grids (from two word markers each; a new take or a marker override re-times them):")
    w("")
    for k, g in T.grids().items():
        w(f"- {k}: beat 0 = {g.d:.3f} s (frame {g.d * T.FPS:.1f}), {g.spb:.4f} s/beat = {g.bpm:.1f} bpm")
    w("")
    if mcues:
        w("| time s | frame | music event |")
        w("|---|---|---|")
        for t, d in sorted(mcues):
            w(f"| {t:.2f} | {t * T.FPS:.0f} | {d} |")
        w("")
    w("## What the picture should align to (frames at 30 fps for this take; every one moves with its word)")
    keyf = [("cord wraps (lashing)", "cord_lash"), ("the cord yanked tight", "cord_snap"), ("the fuse catches", "fuse_spark"),
            ("THE LAUNCH on 'lit' -> it comes down in the paddy", "hook_launch"), ("the paddy landing", "paddy_land"),
            ("Hyder's reed pen (to the flick)", "pen"),
            ("spyglass snaps open", "spyglass"), ("the officers burst out laughing", "laugh"), ("knee slap", "knee_slap"),
            ("Diwali bubble pops in", "bubble_pop"), ("Hyder's two-finger flick (before the whisper)", "flick"),
            ("the fuses catch (after the whisper)", "fuses_lit"), ("first-night rocket launches", "night_rockets"),
            ("the cook-pot flop (clank)", "flop"), ("teacup on its saucer", "teacup"), ("dawn kettledrums", "war_drums"),
            ("the wrong-army cheer (freezes at the end)", "cheer"), ("hero rocket launch ('One')", "rocket_one"),
            ("the hero rocket strikes the ground", "hero_land"), ("fifty launch", "rockets_fifty"), ("hundreds launch", "rockets_hundreds"), ("the cannon (kick)", "cannon"),
            ("skipper 1: launch -> bounces", "skip"), ("skipper 2: launch -> bounces", "skip2"), ("rockets whizz over the square", "whizz"),
            ("TUMBRIL BLASTS (cart 1, cart 2)", "tumbril_blast"), ("the gunner's hat pops off", "hat_pop"), ("debris", "debris"), ("handkerchief waves", "kerchief"),
            ("paper tube swells", "paper_creak"), ("paper tube 'pfft'", "paper_pfft"),
            ("THE shape match", "shape_match"), ("cooker whistles x3", "cooker_whistle"), ("paper cooker bursts", "pcooker_puff"),
            ("iron 'clong'", "iron_clang"), ("gauge swings", "gauge"), ("iron rocket launches", "iron_launch"),
            ("crate lid drops", "crate_lid"), ("hammer strikes", "hammer"), ("surf under the masula boat", "surf"),
            ("crate hoisted", "hoist"), ("the tube lifted from its velvet case", "lift"), ("the jewel moment", "jewel"), ("stencil brush", "stencil"),
            ("thunder", "thunder"), ("the hero rocket falls over the fort", "hero16"), ("the bombs bursting in air", "airburst"), ("Erebus salvo launches", "salvo"), ("Key's pen ('writes' -> 'poem')", "scribble"),
            ("the near pyro comets (launches; bursts + 1.25 s)", "pyro"), ("the pyro bed", "pyro_bed"), ("the trail turns into a Mysore rocket", "morph_rocket"), ("Hyder's pen (to the look up)", "pen2"), ("callback rocket", "far_rocket")]
    for lab, nm in keyf:
        ev = T.EV[nm]
        hs = ev.times() if ev.kw.get("times") else [ev.t]
        extra = f" -> end {ev.t1:.3f} s (frame {ev.t1 * T.FPS:.0f})" if ev.to is not None else ""
        hit_txt = f" hits at frames {[round(x * T.FPS) for x in hs]}" if len(hs) > 1 else ""
        w(f"- {lab}: **frame {ev.t * T.FPS:.0f}** ({ev.t:.3f} s){extra}{hit_txt}  `{nm}`")
    w(f"- crossfade centres X2..X17B and the hard cuts: " + ", ".join(f"{k} {round(T.mark(k) * T.FPS)}" for k in
      ("X2", "X3", "X4", "CUT1", "X6", "X7", "X8", "X9", "X10", "CUT2", "X12", "X13", "X14", "CUT3", "X15", "X16", "X17", "X17B", "CUT4")))
    w(f"- the music stops dead for the blasts from {T.mark('BLOW') - 0.07:.2f} s and for 'Wait, what?' from {T.mark('WAIT') - 0.06:.2f} s; "
      f"the anthem quote: frames {round((T.mark('Q_THE') - 0.17) * T.FPS)}-{round(T.mark('MORPH') * T.FPS)}; the music's morph into the nadaswaram: frame {round(T.mark('MORPH') * T.FPS)} ('grandchild'); the picture's comet morph: frame {round(T.mark('COMET_MORPH') * T.FPS)} ('Mysore', where the motif lands on Sa)")
    w("")
    w("## Markers (music + transitions; overridable by name in events.json)")
    w("| marker | s | frame | anchor | words | meaning |")
    w("|---|---|---|---|---|---|")
    for k, (a, d) in T.MARK_DEF.items():
        t = T.mark(k)
        w(f"| `{k}` | {t:.3f} | {t * T.FPS:.1f} | `{a!r}` | {a.ctx()} | {d} |")
    w("")
    w("## SFX events (every event name; overridable by name in events.json)")
    w(f"Level convention: every EVENT has a naive level (LU vs the voice stem, as the event's max momentary loudness); "
      f"applied = naive - 6 dB (standard mix rule). BEDS are integrated loudness, not reduced. 'mix LUFS' = the event's "
      f"max momentary loudness in the final mix (voice stem = {vI:.1f} LUFS integrated).")
    w("")
    w("| # | event | s | frame | end s | anchor | words | what | naive LU | applied LU | mix LUFS | space |")
    w("|---|---|---|---|---|---|---|---|---|---|---|---|")
    cmap = {c.name: c for c in C}
    for i, e in enumerate(sorted(T.EVENTS, key=lambda e: (e.t, e.name))):
        c = cmap.get(e.name)
        if c is None:
            continue
        kind = " (bed)" if c.kind == "bed" else ""
        meas = c.measured if c.measured is not None else c.applied
        e1 = f"{e.t1:.3f}" if e.to is not None else ""
        ov = " **[events.json]**" if e.overridden else ""
        w(f"| {i + 1} | `{e.name}`{kind}{ov} | {e.t:.3f} | {e.t * T.FPS:.0f} | {e1} | `{e.at!r}` | {e.at.ctx()} | {e.desc} | "
          f"{c.naive:+.0f} | {c.applied:+.1f} | {vI + meas:.1f} | {c.space} |")
    w("")
    w("Not an SFX event (in the voice): the scoffing 'Fireworks? Is it Diwali already?' (the officer's line, lip-synced), "
      "Hyder's whispered 'Light them.' (17.16-17.58 s: only the beds under it, the music dipped 9 dB, the flick before it and "
      "the fuses after it), the chuckling 'So every time...'.")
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
