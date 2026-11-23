# Final mix of "Why Do We Really Celebrate Diwali?": the voice (gain only) + original festive score (ducked under
# speech: broadband sidechain duck + a speech-band dynamic EQ dip, per-section level relative to the voice) +
# synthesized SFX stem. Master to -14 LUFS integrated with an own 4x-oversampled look-ahead limiter (<= -1 dBTP),
# exactly TOTAL frames long (48 kHz, stereo, 24-bit). Writes mix.wav + stem_voice/music/sfx.wav (at mix gain,
# pre-limiter), cues.md (anchors, music map, every SFX event, loudness report) and analysis sheets in _check/.
# Re-run after any timing change / new voice take:  ../../../.venv/Scripts/python.exe mix.py   (renders are cached
# by a hash of words.json + the source files, so only what changed is re-rendered).
import os
import sys
import time
import json
import hashlib
import subprocess
import numpy as np
from scipy import ndimage, signal
from dsp import (SR, ns, st, dbg, read_wav, write_wav, integrated, momentary, momentary_max, short_term, lra, true_peak,
                 fades, tp_env)
import timeline as T

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HERE, "_cache")
CHECK = os.path.join(HERE, "_check")
N = T.TOTAL * T.SPF
TARGET_LUFS = -14.0
CEIL_DBTP = -1.3                 # limiter ceiling (spec: true peak <= -1 dBTP; 0.3 dB margin for other meters)
DUCK_DB = -3.0                   # broadband music dip while the voice speaks (key = words.json, not the audio)
MID_DUCK_DB = -2.5               # extra dip of the music's 0.8-4 kHz speech band while the voice speaks

# music level per section, LU relative to the voice in that section (after ducking). User standard mix "+3 dB music"
# = these targets (template -10 LU bed instead of the old -13). Jain / Sikh deliberately softer (reverent).
MUSIC_TARGET = {"hook": -9.5, "ayodhya": -9.0, "goa": -9.5, "gujarat": -10.0, "ocean": -10.5, "books": -10.0,
                "bali_intro": -11.0, "bali": -9.5, "rise": -9.5, "trivikrama": -10.5, "doorway": -11.0, "bengal": -10.0,
                "jain": -12.0, "sikh": -11.5, "callback": -9.5}
SILENT_SECTIONS = ("twist",)

# music rides (start anchor, end anchor, dB): keep the words on top of the big hits (anchored like everything else)
DIPS = [(T.W("different [answers]"), T.W("different [answers]", edge="e") + 2, -3.0),   # hook fill under "answers."
        (T.WORLD - 1, T.W("world [record]", edge="e") + 2, -4.5),     # Ayodhya hit under "world record."
        (T.W("before [sunrise]"), T.W("before [sunrise]", edge="e") + 1, -3.0),     # fire lift under "sunrise."
        (T.W("lakshmis [night]"), T.W("lakshmis [night]", edge="e") + 2, -5.0),     # garba under "night,"
        (T.W("account [books]"), T.W("account [books]", edge="e") + 2, -3.0),       # garba under "books."
        (T.W("was [vishnu]"), T.W("was [vishnu]", edge="e"), -3.0),                 # the rise under "Vishnu."
        (T.BOOM1 - 2, T.W("covered [earth]", edge="e"), -3.0),       # giant step 1 under "earth"
        (T.SKY - 2, T.W("and [sky]", edge="e") + 4, -3.5),           # giant step 2 under "sky."
        (T.W("a [cloak] with"), T.W("with [fiftytwo] tassels") + 2, -3.0),          # hope under "a cloak with"
        (T.W("fiftytwo [tassels]"), T.W("fiftytwo [tassels]", edge="e"), -3.5),     # swell blooms after "tassels."
        (T.KALI_TO - 1, T.W("to [kali]", edge="e"), -3.0),           # dhak accent under "to Kali."
        (T.W("seven [answers]"), T.W("seven [answers]", edge="e"), -2.0),   # comic fill landing under "answers."
        (T.HEAD - 1, T.W("own [head]", edge="e") + 1, -4.0),          # soft "head." (foot lands): keep the word clear
        (T.W("[tell] you") - 3, T.LAST + 1, -12.0)]                   # stop-time under the soft "tell you?", then the final hit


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
    """every number the renders read from timeline.py (resolved frames, grids, total), so comment / description edits
    to timeline.py do not force a re-render, while any timing change does"""
    d = {"TOTAL": T.TOTAL, "events": [(e.name, e.f, e.f1, sorted(e.kw.items())) for e in T.EVENTS],
         "sections": [(n, a.f, b.f) for n, a, b, _ in T.SECTIONS],
         "mh": {k: ([x.f for x in v] if isinstance(v, tuple) else v.f) for k, v in T.MH.items()},
         "grids": {k: (g.d, g.fpb) for k, g in T.grids().items()}, "lamps": T.lamps18(),
         "anchors": {k: v.f for k, v in vars(T).items() if isinstance(v, (T.W, T.At))}}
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
        shutil.rmtree(music.TRK_DIR, ignore_errors=True)       # the 512 MB of disk-backed track buffers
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
        r = subprocess.run([sys.executable, os.path.abspath(__file__), "--stage", name], cwd=HERE)
        if r.returncode != 0 or not os.path.exists(p):
            raise SystemExit(f"stage {name} failed")
    else:
        log("cache hit", name, os.path.basename(p))
    return np.load(p).astype(np.float32)


# ================================================================ voice
def load_voice():
    """voice.wav (any rate / channels / PCM or float) -> stereo float32 at 48 kHz, exactly the picture length"""
    try:
        x, sr = read_wav(T.VOICE_PATH)
    except Exception as e:  # noqa  (e.g. 32-bit float WAV): let ffmpeg convert it
        os.makedirs(CACHE, exist_ok=True)
        tmp = os.path.join(CACHE, "voice_48k_s24.wav")
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", T.VOICE_PATH, "-ar", str(SR), "-ac", "1", "-c:a", "pcm_s24le", tmp], check=True)
        log(f"voice converted with ffmpeg ({e})")
        x, sr = read_wav(tmp)
    v = x[0] if x.shape[0] == 1 else x.mean(0)
    if sr != SR:
        from math import gcd
        g = gcd(SR, sr)
        v = signal.resample_poly(v, SR // g, sr // g)
        log(f"voice resampled {sr} -> {SR} Hz")
    out = np.zeros((2, N), np.float32)
    out[:, : min(N, len(v))] = v[:N]
    if len(v) > N:
        log(f"WARNING voice is {len(v) / SR:.3f} s, longer than the picture ({N / SR:.3f} s): tail cut")
    return out


def speech_spans(words, merge=0.3):
    sp = []
    for w in words:
        s, e = float(w["s"]), float(w["e"])
        if sp and s - sp[-1][1] < merge:
            sp[-1][1] = max(sp[-1][1], e)
        else:
            sp.append([s, e])
    return sp


def voice_activity(spans, pre=0.08, post=0.12, att=0.07, rel=0.45, ctrl=1000):
    nc = int(T.DUR * ctrl) + 2
    va = np.zeros(nc)
    for s, e in spans:
        va[max(0, int((s - pre) * ctrl)): int((e + post) * ctrl)] = 1.0
    ka, kr = 1 - np.exp(-1 / (att * ctrl)), 1 - np.exp(-1 / (rel * ctrl))
    out = np.zeros(nc)
    e = 0.0
    for i in range(nc):                                     # asymmetric: fast attack, slow release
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
    k = ((1 - dbg(MID_DUCK_DB)) * a).astype(np.float32)
    mid *= k[None, :]
    m -= mid
    del mid
    m *= dbg(g).astype(np.float32)[None, :]
    return m, g


# ================================================================ music level automation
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
    for a, b, db in DIPS:
        d = np.zeros(N)
        d[ns(a.t): ns(b.t)] = db
        curve += ndimage.uniform_filter1d(d, ns(0.08), mode="nearest")
    return curve, gains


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
        rows.append((name, a.f, b.f, Lv, Lm, Ls, Lb, Lv - Lb, p10, med, mn))
    return rows


def worst_words(v, m, s, words, n=12):
    """words whose 400 ms momentary margin (voice - bed) is smallest"""
    Mv, Mb = momentary(v), momentary(m + s)
    out = []
    for w in words:
        c = (float(w["s"]) + float(w["e"])) / 2
        i = int(round((c - 0.2) / 0.01))
        if 0 <= i < len(Mv) and np.isfinite(Mb[i]):
            out.append((float(Mv[i] - Mb[i]), w["w"], round(float(w["s"]) * T.FPS)))
    return sorted(out)[:n]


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
        return chr(10).join(l for l in out if l)
    except Exception as e:  # noqa
        return f"ffmpeg check failed: {e}"


# ================================================================ main
def main():
    t_start = time.time()
    words = T.words()
    for w in T.WARNINGS:
        log("TIMELINE WARNING", w)
    spans = speech_spans(words)
    v = load_voice()
    v_ref = integrated(v)
    log(f"voice: {v_ref:.2f} LUFS (as stereo), TP {true_peak(v):.2f} dBTP, picture {T.TOTAL} f = {N} samples")

    m_raw = cached("music")
    s_st = cached("sfx")

    class _Cues:
        cues = []
    b_holder = {"b": _Cues()}
    try:
        b_holder["b"].cues = [tuple(x) for x in json.load(open(os.path.join(CACHE, "music_cues.json")))]
    except Exception:  # noqa
        pass
    log("music", f"{lufs(m_raw):.2f} LUFS raw")
    m, dk = duck(m_raw, spans)
    del m_raw
    sec_curve, sec_gains = section_db(m, v)
    m *= dbg(sec_curve).astype(np.float32)[None, :]
    end = N - ns(0.06)
    m[:, end:] *= np.linspace(1, 0, N - end).astype(np.float32)[None, :]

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
    edge[:ns(0.005)] = np.linspace(0, 1, ns(0.005))
    edge[N - ns(0.02):] = np.linspace(1, 0, ns(0.02))
    y *= edge[None, :]
    assert y.shape == (2, N), y.shape
    write_wav(os.path.join(HERE, "mix.wav"), y)
    # stems carry the master gain AND the limiter's gain curve: voice + music + sfx = mix.wav (no stem can clip)
    gg = (dbg(G) * g3).astype(np.float32) * edge
    v *= gg[None, :]
    m *= gg[None, :]
    s_st *= gg[None, :]
    gv, gm, gs = v, m, s_st
    write_wav(os.path.join(HERE, "stem_voice.wav"), gv)
    write_wav(os.path.join(HERE, "stem_music.wav"), gm)
    write_wav(os.path.join(HERE, "stem_sfx.wav"), gs)
    log("wrote mix + stems")

    # ---------------- measure
    I_, TP, LRA = lufs(y), true_peak(y), lra(y)
    Mmax, Smax = float(np.max(momentary(y))), float(np.max(short_term(y)))
    grdb = -20 * np.log10(g3)
    gr_stats = dict(max=float(grdb.max()), pct_over_0_5=float((grdb > 0.5).mean() * 100), pct_over_0_1=float((grdb > 0.1).mean() * 100))
    peaks = {k: 20 * np.log10(np.abs(x).max() + 1e-12) for k, x in (("voice", gv), ("music", gm), ("sfx", gs))}
    rows = section_table(gv, gm, gs, words)
    ww = worst_words(gv, gm, gs, words)
    eb = ffmpeg_ebur(os.path.join(HERE, "mix.wav"))
    stats = dict(I=I_, TP=TP, LRA=LRA, Mmax=Mmax, Smax=Smax, G=G, gr=gr_stats, peaks=peaks, v_ref=v_ref,
                 voice_I=lufs(gv), music_I=lufs(gm), sfx_I=lufs(gs), sec_gains=sec_gains)
    log(json.dumps({k: (round(v_, 2) if isinstance(v_, float) else v_) for k, v_ in stats.items() if k not in ("gr", "peaks", "sec_gains")}))
    log("GR", gr_stats, "stem peaks dBFS", {k: round(p, 2) for k, p in peaks.items()})
    for r in rows:
        log(f"{r[0]:<11} f{r[1]:5.0f}-{r[2]:5.0f} voice {r[3]:6.1f} music {r[4]:6.1f} sfx {r[5]:6.1f} bed {r[6]:6.1f} "
            f"margin {r[7]:5.1f}  speech med {r[9]:5.1f} p10 {r[8]:5.1f} min {r[10]:5.1f}")
    log("tightest words (voice - bed, 400 ms):", ", ".join(f"{w}@f{f} {d:.1f}" for d, w, f in ww))
    print(eb)
    write_cues(C, b_holder.get("b"), stats, rows, ww, eb, v_ref, G)
    json.dump(dict(stats=stats, rows=rows), open(os.path.join(CACHE, "last_stats.json"), "w"), default=float)
    log(f"done in {time.time() - t_start:.0f} s")
    if "--sheets" in sys.argv:
        sheets(gv, gm, gs, y, words)


def sheets(gv, gm, gs, y, words):
    import analyze as A
    os.makedirs(CHECK, exist_ok=True)
    marks = [(e.f, e.name) for e in T.EVENTS]
    secs = [(0, 130, "hook"), (115, 370, "ayodhya"), (360, 550, "goa"), (540, 745, "gujarat_ocean_books"), (735, 960, "bali1"),
            (930, 1200, "bali2"), (1150, 1340, "bengal_twist"), (1320, 1525, "jain"), (1510, 1845, "sikh"), (1830, 2000, "callback")]
    for f0, f1, nm in secs:
        A.sheet(os.path.join(CHECK, f"sheet_{nm}.png"), [("voice", gv), ("music", gm), ("sfx", gs), ("mix", y)], f0 / T.FPS, min(f1, T.TOTAL) / T.FPS,
                words=words, marks=[mk for mk in marks if f0 <= mk[0] <= f1], W=1400, H=150, title=f"{nm}: frames {f0}-{f1}")
    log("sheets written to _check/")


def write_cues(C, b, st_, rows, ww, eb, v_ref, G):
    vI = v_ref + G
    L = []
    w = L.append
    w("# Why Do We Really Celebrate Diwali? - soundtrack cue sheet")
    w("")
    w("All sound is original: synthesized in numpy/scipy (`instruments.py`, `sfx_gen.py`), placed by `music.py` / `sfx.py`, "
      "mixed by `mix.py`. Voice = `shorts/diwali/voice/voice.wav`, gain only (no EQ, no compression, no pitch).")
    w("")
    w("**Every event below is anchored to a word of `src/videos/diwali/words.json` plus a frame offset (`timeline.py`).** "
      "After a new voice take or any timing change: `cd shorts/diwali/audio && ../../../.venv/Scripts/python.exe mix.py` "
      "(add `--sheets` for spectrogram sheets in `_check/`). Renders are cached by a hash of words.json + sources.")
    w("")
    w("## Files")
    w("| file | content |")
    w("|---|---|")
    w(f"| `mix.wav` | final mix, 48 kHz, stereo, 24-bit, {N:,} samples = {T.TOTAL} frames = {T.DUR:.4f} s |")
    w("| `stem_voice.wav` / `stem_music.wav` / `stem_sfx.wav` | stems at mix gain incl. the master limiter's gain curve: voice + music + sfx = mix.wav |")
    w("| `timeline.py` | THE event table: word anchors for every SFX event, music section and music hit, tempo grids |")
    w("")
    w("## Master loudness (own BS.1770-4 meter)")
    w(f"- Integrated **{st_['I']:.1f} LUFS**, true peak **{st_['TP']:.1f} dBTP**, LRA {st_['LRA']:.1f} LU, "
      f"max momentary {st_['Mmax']:.1f} LUFS, max short-term {st_['Smax']:.1f} LUFS")
    w(f"- Stems: voice {st_['voice_I']:.1f} LUFS, music {st_['music_I']:.1f} LUFS, sfx {st_['sfx_I']:.1f} LUFS "
      f"(voice gain {G:+.2f} dB, same gain on every stem)")
    gr = st_["gr"]
    w(f"- Master limiter (4x oversampled look-ahead, ceiling {CEIL_DBTP} dBTP): max gain reduction {gr['max']:.2f} dB, "
      f"active (>0.1 dB) on {gr['pct_over_0_1']:.2f} % of samples, >0.5 dB on {gr['pct_over_0_5']:.2f} %")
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
    w("| section | frames | voice | music | sfx | bed | margin LU | speech median | speech p10 | speech min |")
    w("|---|---|---|---|---|---|---|---|---|---|")
    for r in rows:
        f = lambda x: "-" if (x <= -98 or not np.isfinite(x)) else f"{x:.1f}"
        w(f"| {r[0]} | {r[1]:.0f}-{r[2]:.0f} | {f(r[3])} | {f(r[4])} | {f(r[5])} | {f(r[6])} | {r[7]:.1f} | {f(r[9])} | {f(r[8])} | {f(r[10])} |")
    w("")
    w("Tightest words (voice - bed, 400 ms window): " + ", ".join(f"'{wd}' f{fr_} {d:.1f} LU" for d, wd, fr_ in ww))
    w("")
    w("## Music map (original score in D: Khamaj / Bilawal, Bhairavi colour for Kali)")
    w(f"Ducking: {DUCK_DB:.0f} dB broadband + {MID_DUCK_DB:.1f} dB speech-band (0.8-4 kHz) dynamic EQ while the voice speaks "
      "(keyed from words.json). Music target per section, LU under the voice (after ducking): " +
      ", ".join(f"{k} {v:+.1f}" for k, v in MUSIC_TARGET.items()) + ". Applied section gains (dB): " +
      ", ".join(f"{k} {v:+.1f}" for k, v in st_["sec_gains"].items()) + ".")
    w("")
    w("| section | from (anchor) | frame | to | frame | music |")
    w("|---|---|---|---|---|---|")
    for name, a, b_, d in T.SECTIONS:
        w(f"| {name} | {a!r} | {a.f:.0f} | {b_!r} | {b_.f:.0f} | {d} |")
    w("")
    w("Tempo grids (from two word anchors each; a new take re-times them):")
    w("")
    for k, g in T.grids().items():
        w(f"- {k}: beat 0 = frame {g.d:.1f}, {g.fpb:.3f} frames/beat = {g.bpm:.1f} bpm")
    w("")
    if b is not None:
        w("| time s | frame | music event |")
        w("|---|---|---|")
        for t, d in sorted(b.cues):
            w(f"| {t:.2f} | {t * T.FPS:.0f} | {d} |")
        w("")
    w("## What the picture must match (frames for the current take; all move with their words)")
    keyf = [("white flash (music hit + whoosh end)", T.FLASH), ("Ayodhya hit + firework ('world')", T.WORLD),
            ("fire WHOOSH ('burn')", T.MH["burn"]), ("royal fanfare + nagara ('King')", T.KING), ("stop-time + uh-oh ('Unluckily')", T.UNLUCKY),
            ("magical rise lands / reveal ('Two')", T.TWO), ("giant step 1 BOOM ('earth' -1 f)", T.BOOM1),
            ("giant step 2 BOOM + clouds ('sky' -2 f)", T.SKY), ("bonk ('head')", T.HEAD),
            ("conch ('to' +1 f)", T.KALI_TO + 1), ("record scratch ('And')", T.SCRATCH), ("callback hit ('So')", T.CALL), ("final hit ('you?' end +3 f)", T.FINAL)]
    for lab, a in keyf:
        w(f"- {lab}: frame **{a.f:.0f}** ({a!r})")
    w(f"- 18 lamps (bell pluck + fwip each): frames {[round(x) for x in T.lamps18()]}")
    w(f"- five plinks: frames {[T.EV['plinks5'].f + k * T.EV['plinks5'].kw['step'] for k in range(5)]}; three plinks: "
      f"{[round(T.EV['plinks3'].f + k * (T.EV['plinks3'].f1 - T.EV['plinks3'].f) / 2) for k in range(3)]}")
    w("")
    w("## SFX events")
    w(f"Level convention: every EVENT has a naive level (LU vs the voice stem, as the event's max momentary loudness); "
      f"applied = naive - 6 dB (standard mix rule). BEDS are integrated loudness, not reduced. 'mix LUFS' = the event's "
      f"max momentary loudness in the final mix (voice stem = {vI:.1f} LUFS integrated).")
    w("")
    w("| # | frame | time s | cue | anchor | what | naive LU | applied LU | mix LUFS | space |")
    w("|---|---|---|---|---|---|---|---|---|---|")
    for i, c in enumerate(sorted(C, key=lambda c: (c.t, c.name))):
        kind = " (bed)" if c.kind == "bed" else ""
        meas = c.measured if c.measured is not None else c.applied
        w(f"| {i + 1} | {c.t * T.FPS:.0f} | {c.t:.3f} | {c.name}{kind} | {c.anchor or ''} | {c.desc} | {c.naive:+.0f} | {c.applied:+.1f} | {vI + meas:.1f} | {c.space} |")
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
