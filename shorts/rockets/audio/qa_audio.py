# Audio QA after mix.py: exact length, loudness (own meter), true peak, clipping, DC, edges, click scan per stem (HF
# spikes outside scheduled events, with frame numbers), voice integrity (the voice stem is the input voice x gain),
# Hyder's whispered "Light them." kept clean, silence for 'Wait, what?', the bed under the last word ('firework.'),
# the tumbril blasts' headroom, bed band balance per section, sync of every event to its word (re-resolved from
# words.json). Writes qa.json next to this file.
#   cd shorts/rockets/audio && ../../../.venv/Scripts/python.exe -I qa_audio.py
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import json
import numpy as np
import soundfile as sf
from dsp import SR, ns, read_wav, integrated, true_peak, momentary, kfilt
import analyze as A
import timeline as T


def rms_db(x):
    return round(float(20 * np.log10(np.sqrt(np.mean(np.asarray(x, np.float64) ** 2)) + 1e-12)), 1)


def kmargin(v, b, t0, t1):
    """voice - bed (dB, K-weighted energy) over [t0, t1]"""
    a, z = ns(t0), max(ns(t1), ns(t0) + 1)
    pad = min(a, ns(0.1))
    kv = kfilt(np.asarray(v[:, a - pad:z], np.float64))[:, pad:]
    kb = kfilt(np.asarray(b[:, a - pad:z], np.float64))[:, pad:]
    return round(float(10 * np.log10((np.mean(kv ** 2) + 1e-20) / (np.mean(kb ** 2) + 1e-20))), 1)


def main():
    out = {}
    mix, sr = read_wav(os.path.join(HERE, "mix.wav"))
    out["sample_rate"] = sr
    out["samples"] = int(mix.shape[1])
    out["expected_samples"] = T.N
    out["length_ok"] = bool(mix.shape[1] == T.N and sr == 48000)
    out["seconds"] = round(mix.shape[1] / sr, 4)
    out["frames"] = round(mix.shape[1] / sr * T.FPS, 3)
    out["I"] = round(float(integrated(mix)), 2)
    out["TP"] = round(float(true_peak(mix)), 2)
    out["sample_peak"] = round(float(20 * np.log10(np.abs(mix).max())), 2)
    out["clipped_samples"] = int((np.abs(mix) >= 0.9999).sum())
    out["dc"] = [round(float(x), 6) for x in mix.mean(1)]
    out["first_last_10ms_rms_db"] = [rms_db(mix[:, :480]), rms_db(mix[:, -480:])]
    stems = {}
    for k in ("voice", "music", "sfx"):
        x, _ = read_wav(os.path.join(HERE, f"stem_{k}.wav"))
        stems[k] = x
    out["stems_sum_error_db"] = rms_db(stems["voice"] + stems["music"] + stems["sfx"] - mix)
    # voice integrity: stem = original voice x (gain curve) -> correlation ~1
    v0, vsr = sf.read(T.VOICE_PATH, dtype="float64", always_2d=True)
    v0 = v0.mean(1)[: T.N]
    vs = stems["voice"][0, : len(v0)]
    c = float(np.dot(v0, vs) / (np.linalg.norm(v0) * np.linalg.norm(vs) + 1e-12))
    out["voice_correlation_with_input"] = round(c, 5)
    # click scan (ignore spikes within 2 frames of any scheduled event / music cue onset / grid sub-beat)
    ev_t = []
    for e in T.EVENTS:
        ev_t += e.times() if e.kw.get("times") else [e.t]
        if e.t1 is not None:
            ev_t.append(e.t1)
    ev_t += [T.mark(k) for k in T.MARKS]
    try:
        ev_t += [t for t, _ in json.load(open(os.path.join(HERE, "_cache", "music_cues.json")))]
    except Exception:  # noqa
        pass
    for g in T.grids().values():
        b0 = int(np.floor(g.beat(0.0)))
        for b in np.arange(b0, g.beat(T.DUR), 0.125):
            ev_t.append(g.t(b))
    ev_f = np.array(sorted(ev_t)) * T.FPS
    for k in ("music", "sfx"):
        cl = A.clicks(stems[k], thresh_db=24.0)
        cl = [(t, d) for t, d in cl if np.min(np.abs(t * T.FPS - ev_f)) > 2]
        out[f"hf_spikes_{k}"] = [(round(t * T.FPS, 1), d) for t, d in cl[:30]]
        out[f"hf_spikes_{k}_n"] = len(cl)
    bed = stems["music"] + stems["sfx"]
    # Hyder's whisper "Light them." (transcript: "Hide them."): clean, nothing loud on it
    h0, h1 = T.mark("HIDE"), T.mark("HIDE_E")
    out["whisper_voice_rms_db"] = rms_db(stems["voice"][:, ns(h0):ns(h1)])
    out["whisper_music_rms_db"] = rms_db(stems["music"][:, ns(h0):ns(h1)])
    out["whisper_sfx_rms_db"] = rms_db(stems["sfx"][:, ns(h0):ns(h1)])
    out["whisper_margin_db"] = kmargin(stems["voice"], bed, h0, h1)
    # 'Wait, what?': music silent, sfx low
    a, b = ns(T.mark("WAIT")), ns(T.mark("WHAT_E"))
    out["wait_what_music_rms_db"] = rms_db(stems["music"][:, a:b])
    out["wait_what_sfx_rms_db"] = rms_db(stems["sfx"][:, a:b])
    out["wait_what_voice_rms_db"] = rms_db(stems["voice"][:, a:b])
    # the last word: bed under 'firework.', and what follows it
    w = T.WORDS[-1]
    a, b = ns(w["s"]), ns(w["e"])
    out["firework_voice_rms_db"] = rms_db(stems["voice"][:, a:b])
    out["firework_bed_rms_db"] = rms_db(bed[:, a:b])
    out["firework_sfx_rms_db"] = rms_db(stems["sfx"][:, a:b])
    out["firework_margin_db"] = kmargin(stems["voice"], bed, w["s"], w["e"])
    out["after_last_word_bed_rms_db"] = rms_db(bed[:, b:])
    # the tumbril blasts: their peak and the words under them
    tb = T.EV["tumbril_blast"].times()
    out["blast_window_TP_dbtp"] = round(float(true_peak(mix[:, ns(tb[0] - 0.05):ns(tb[-1] + 1.0)])), 2)
    out["blow_up_margin_db"] = kmargin(stems["voice"], bed, T.A("blow", 1).t, T.A("up", 2, 0, "e").t)
    # sync: every SFX event re-resolved from words.json vs the time the cue list used (detects a stale cache)
    import sfx as S
    drift = []
    for c_ in S.cues():
        e = T.EV[c_.name]
        t_ = e.times()[0] if e.kw.get("times") else e.t
        drift.append((abs(c_.t - t_) * T.FPS, c_.name))
    out["sync_max_frame_error"] = round(max(d for d, _ in drift), 3)
    out["events_n"] = len(drift)
    bands = {}
    for name, a_, b_, _d in T.SECTIONS:
        sl = slice(ns(a_.t), ns(b_.t))
        bands[name] = A.bands(stems["music"][:, sl] + stems["sfx"][:, sl])
    out["bed_bands_pct"] = bands
    fails = []
    if not out["length_ok"]:
        fails.append("length")
    if out["TP"] > -1.0:
        fails.append("true peak")
    if abs(out["I"] - (-14.0)) > 0.3:
        fails.append("loudness")
    if out["clipped_samples"]:
        fails.append("clipping")
    if out["voice_correlation_with_input"] < 0.99:
        fails.append("voice altered")
    if out["firework_bed_rms_db"] > out["firework_voice_rms_db"] - 12:
        fails.append("bed too loud under 'firework.'")
    if out["wait_what_music_rms_db"] > -60:
        fails.append("music under 'Wait, what?'")
    if out["whisper_margin_db"] < 12:
        fails.append("bed too loud under the whisper 'Light them.'")
    if out["sync_max_frame_error"] > 0.5:
        fails.append("event times drifted from words.json")
    out["FAILS"] = fails or "none"
    json.dump(out, open(os.path.join(HERE, "qa.json"), "w"), indent=1, default=float)
    print(json.dumps(out, indent=1, default=float))


if __name__ == "__main__":
    main()
