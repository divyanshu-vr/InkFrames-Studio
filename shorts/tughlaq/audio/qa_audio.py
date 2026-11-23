# Audio QA after mix.py: exact length, loudness (own meter), true peak, clipping, DC, edges, click scan per stem (HF
# spikes outside scheduled events, with frame numbers), voice integrity (the voice stem is the input voice x gain),
# silence for 'Wait, what?', the bed under the last word, the sting after it, bed band balance per section.
#   cd shorts/tughlaq/audio && ../../../.venv/Scripts/python.exe qa_audio.py
import os
import json
import numpy as np
import soundfile as sf
from dsp import SR, ns, read_wav, integrated, true_peak
import analyze as A
import timeline as T

HERE = os.path.dirname(os.path.abspath(__file__))


def rms_db(x):
    return round(float(20 * np.log10(np.sqrt(np.mean(np.asarray(x, np.float64) ** 2)) + 1e-12)), 1)


def main():
    out = {}
    mix, sr = read_wav(os.path.join(HERE, "mix.wav"))
    out["sample_rate"] = sr
    out["samples"] = int(mix.shape[1])
    out["expected_samples"] = T.N
    out["length_ok"] = bool(mix.shape[1] == T.N and sr == 48000)
    out["seconds"] = round(mix.shape[1] / sr, 4)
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
    # voice integrity: stem = original voice x (gain curve) -> per-50 ms gain is smooth and the correlation ~1
    v0, vsr = sf.read(T.VOICE_PATH, dtype="float64", always_2d=True)
    v0 = v0.mean(1)[: T.N]
    vs = stems["voice"][0, : len(v0)]
    c = float(np.dot(v0, vs) / (np.linalg.norm(v0) * np.linalg.norm(vs) + 1e-12))
    out["voice_correlation_with_input"] = round(c, 5)
    # click scan (ignore spikes within 2 frames of any scheduled event / music cue onset)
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
    gv = T.grids()
    for g in gv.values():
        b0 = int(np.floor(g.beat(0.0)))
        for b in np.arange(b0, g.beat(T.DUR), 0.25):
            ev_t.append(g.t(b))
    ev_f = np.array(sorted(ev_t)) * T.FPS
    for k in ("music", "sfx"):
        cl = A.clicks(stems[k], thresh_db=24.0)
        cl = [(t, d) for t, d in cl if np.min(np.abs(t * T.FPS - ev_f)) > 2]
        out[f"hf_spikes_{k}"] = [(round(t * T.FPS, 1), d) for t, d in cl[:30]]
        out[f"hf_spikes_{k}_n"] = len(cl)
    # 'Wait, what?': music silent, sfx low
    a, b = ns(T.mark("CRASH") + 0.12), ns(T.A("what", 1, 0.0, "e").t)
    out["wait_what_music_rms_db"] = rms_db(stems["music"][:, a:b])
    out["wait_what_sfx_rms_db"] = rms_db(stems["sfx"][:, ns(T.mark("WAIT")):b])
    out["wait_what_voice_rms_db"] = rms_db(stems["voice"][:, ns(T.mark("WAIT")):b])
    # the last word: bed under 'copy', and the sting after it
    w = T.WORDS[-1]
    a, b = ns(w["s"]), ns(T.mark("STING"))
    out["copy_voice_rms_db"] = rms_db(stems["voice"][:, a:b])
    out["copy_bed_rms_db"] = rms_db(stems["music"][:, a:b] + stems["sfx"][:, a:b])
    out["after_sting_voice_rms_db"] = rms_db(stems["voice"][:, b:])
    out["after_sting_bed_rms_db"] = rms_db(stems["music"][:, b:] + stems["sfx"][:, b:])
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
    if out["voice_correlation_with_input"] < 0.99:
        fails.append("voice altered")
    if out["copy_bed_rms_db"] > out["copy_voice_rms_db"] - 12:
        fails.append("bed too loud under 'copy'")
    if out["wait_what_music_rms_db"] > -60:
        fails.append("music under 'Wait, what?'")
    out["FAILS"] = fails or "none"
    print(json.dumps(out, indent=1, default=float))


if __name__ == "__main__":
    main()
