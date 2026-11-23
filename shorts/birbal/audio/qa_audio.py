# Audio QA of "Birbal's Khichdi" after mix.py: exact length (the picture's 2217 frames), loudness (own meter), true
# peak, clipping, DC, edges, a click scan per stem (HF spikes outside scheduled events, with frame numbers), voice
# integrity (the voice stem is the input voice x gain), VOICE INTELLIGIBILITY (per-section speech margin; every stressed
# word of timeline.STRESSED: voice - bed and, separately, voice - SFX, so no SFX masks a stressed word), the near-silence
# before 'Wait, what?', the bed under the last word ('khichdi?') and nothing loud on it, the three cooker whistles, the
# sync of every SFX cue to its event, and whether the picture changed after the last picture_sync. Writes qa.json.
#   cd shorts/birbal/audio && ../../../.venv/Scripts/python.exe -I qa_audio.py
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import glob
import json
import numpy as np
import soundfile as sf
from dsp import SR, ns, read_wav, integrated, true_peak, momentary, kfilt, bp
import analyze as A
import timeline as T

# thresholds
STRESSED_BED_MIN = 6.0       # voice - (music + sfx) over every stressed word, K-weighted (dB)
STRESSED_SFX_MIN = 10.0      # voice - sfx over every stressed word: no SFX masks a stressed word (dB)
SPEECH_P10_MIN = 4.0         # per section: the 10th percentile of the 400 ms momentary voice - bed margin over words (LU)
LAST_BED_BELOW = 12.0        # the bed under 'khichdi?' at least this far under the voice (RMS dB)
LAST_SFX_BELOW = 20.0        # ... and the SFX alone (nothing loud on the last word)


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
    fails = []
    mix, sr = read_wav(os.path.join(HERE, "mix.wav"))
    out["sample_rate"] = sr
    out["samples"] = int(mix.shape[1])
    out["expected_samples"] = T.N
    out["picture_frames"] = round(T.TOTAL_F, 3)
    out["length_ok"] = bool(mix.shape[1] == T.N and sr == 48000 and abs(T.TOTAL_F - 2217) < 1e-6)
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
    # click scan (ignore spikes within 2 frames of any scheduled event / music cue / grid sub-beat)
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
    v = stems["voice"]
    words = T.words()

    # ---- voice intelligibility: every stressed word, voice - bed and voice - SFX (K-weighted over the word)
    sw = {}
    worst_bed, worst_sfx = (99.0, ""), (99.0, "")
    for lab, wd, occ in T.STRESSED:
        w = words[T.word_index(wd, occ)]
        mb, ms = kmargin(v, bed, w["s"], w["e"]), kmargin(v, stems["sfx"], w["s"], w["e"])
        sw[lab] = [float(w["s"]), mb, ms]
        worst_bed = min(worst_bed, (mb, lab))
        worst_sfx = min(worst_sfx, (ms, lab))
    out["stressed_words"] = sw
    out["stressed_min_voice_minus_bed_db"] = {"word": worst_bed[1], "db": worst_bed[0]}
    out["stressed_min_voice_minus_sfx_db"] = {"word": worst_sfx[1], "db": worst_sfx[0]}
    out["stressed_under_bed_min"] = [k for k, (t, mb, ms) in sw.items() if mb < STRESSED_BED_MIN]
    out["stressed_masked_by_sfx"] = [k for k, (t, mb, ms) in sw.items() if ms < STRESSED_SFX_MIN]
    # ---- per section: speech margin (400 ms momentary, over spoken words)
    Mv, Mb = momentary(v), momentary(bed)
    tc = np.arange(len(Mv)) * 0.01 + 0.2
    speak = np.zeros(len(tc), bool)
    for w in words:
        speak |= (tc >= float(w["s"]) + 0.03) & (tc <= float(w["e"]) - 0.03)
    speak &= Mv > integrated(v) - 10
    secs = {}
    for name, a_, b_, _d in T.SECTIONS:
        k = speak & (tc >= a_.t) & (tc < b_.t) & np.isfinite(Mb) & (Mb > -70)
        if k.sum() > 5:
            d = Mv[k] - Mb[k]
            secs[name] = {"median": round(float(np.median(d)), 1), "p10": round(float(np.percentile(d, 10)), 1)}
    out["section_speech_margin_lu"] = secs
    out["sections_under_p10_min"] = [n for n, d in secs.items() if d["p10"] < SPEECH_P10_MIN]
    # ---- 'Wait, what?': a beat of near-silence before it (the music gated, the beds dipped)
    a, b = ns(T.mark("MOON_E") + 0.1), ns(T.mark("WAIT"))
    out["before_wait_music_rms_db"] = rms_db(stems["music"][:, a:b])
    out["before_wait_sfx_rms_db"] = rms_db(stems["sfx"][:, a:b])
    out["before_wait_mix_rms_db"] = rms_db(mix[:, a:b])
    out["mix_rms_db"] = rms_db(mix)
    a, b = ns(T.mark("WAIT")), ns(T.mark("WHAT_E"))
    out["wait_what_music_rms_db"] = rms_db(stems["music"][:, a:b])
    out["wait_what_voice_minus_bed_db"] = kmargin(v, bed, T.mark("WAIT"), T.mark("WHAT_E"))
    # ---- the last word: the bed -12 dB under 'khichdi?', no loud SFX on it
    w = words[-1]
    a, b = ns(w["s"]), ns(w["e"])
    out["last_word"] = w["w"]
    out["last_word_voice_rms_db"] = rms_db(v[:, a:b])
    out["last_word_bed_rms_db"] = rms_db(bed[:, a:b])
    out["last_word_sfx_rms_db"] = rms_db(stems["sfx"][:, a:b])
    out["last_word_margin_db"] = kmargin(v, bed, w["s"], w["e"])
    out["after_last_word_bed_rms_db"] = rms_db(bed[:, b:])
    # ---- the three cooker whistles are there (2-4 kHz energy over the 0.6 s before each)
    sx = stems["sfx"].mean(0)
    wh = []
    t_ck = T.EV["cooker"].times()
    off = bp(sx[ns(t_ck[0] - 1.0):ns(t_ck[0] - 0.15)], 2000, 4000, 2)       # the lane before the first whistle
    for t in t_ck:
        on = bp(sx[ns(t):ns(t + 0.35)], 2000, 4000, 2)
        wh.append(round(float(20 * np.log10((np.std(on) + 1e-12) / (np.std(off) + 1e-12))), 1))
    out["cooker_whistles_db_over_before"] = wh
    # ---- sync: every SFX cue re-resolved from the timeline vs the time the cue list used (a stale cache)
    import sfx as S
    drift = []
    for c_ in S.cues():
        e = T.EV[c_.name]
        t_ = e.times()[0] if e.kw.get("times") else e.t
        drift.append((abs(c_.t - t_) * T.FPS, c_.name))
    out["sync_max_frame_error"] = round(max(d for d, _ in drift), 3)
    out["events_n"] = len(drift)
    out["events_synced_to_picture"] = sum(1 for e in T.EVENTS if e.overridden)
    out["markers_synced_to_picture"] = sum(1 for k in T.MARKS if k in T.OVERRIDES)
    # ---- was the picture changed after the last picture_sync? (scene / shot / fx files newer than events.json)
    ev_m = os.path.getmtime(T.EVENTS_PATH) if os.path.exists(T.EVENTS_PATH) else 0
    src = os.path.join(T.ROOT, "src", "videos", "birbal")
    newer = [os.path.relpath(p, src) for p in glob.glob(os.path.join(src, "**", "*.ts"), recursive=True) + [os.path.join(src, "words.json")]
             if os.path.getmtime(p) > ev_m]
    out["picture_files_newer_than_events_json"] = newer[:20]
    bands = {}
    for name, a_, b_, _d in T.SECTIONS:
        sl = slice(ns(a_.t), ns(b_.t))
        bands[name] = A.bands(stems["music"][:, sl] + stems["sfx"][:, sl])
    out["bed_bands_pct"] = bands

    if not out["length_ok"]:
        fails.append("length (must be exactly 2217 frames at 48 kHz)")
    if out["TP"] > -1.0:
        fails.append("true peak")
    if abs(out["I"] - (-14.0)) > 0.3:
        fails.append("loudness")
    if out["clipped_samples"]:
        fails.append("clipping")
    if out["stems_sum_error_db"] > -60:
        fails.append("stems do not sum to the mix")
    if out["voice_correlation_with_input"] < 0.99:
        fails.append("voice altered")
    if out["stressed_under_bed_min"]:
        fails.append(f"stressed words under the bed: {out['stressed_under_bed_min']}")
    if out["stressed_masked_by_sfx"]:
        fails.append(f"stressed words masked by SFX: {out['stressed_masked_by_sfx']}")
    if out["sections_under_p10_min"]:
        fails.append(f"speech margin too small in: {out['sections_under_p10_min']}")
    if out["before_wait_music_rms_db"] > -60:
        fails.append("music before 'Wait, what?' (the near-silence)")
    if out["last_word_bed_rms_db"] > out["last_word_voice_rms_db"] - LAST_BED_BELOW:
        fails.append("bed too loud under 'khichdi?'")
    if out["last_word_sfx_rms_db"] > out["last_word_voice_rms_db"] - LAST_SFX_BELOW:
        fails.append("SFX too loud on 'khichdi?'")
    if min(wh) < 3.0:
        fails.append("a cooker whistle is missing")
    if out["sync_max_frame_error"] > 0.5:
        fails.append("event times drifted from the timeline")
    if out["hf_spikes_music_n"] + out["hf_spikes_sfx_n"] > 0:
        out["WARN_clicks"] = "HF spikes outside scheduled events: listen at the listed frames"
    if newer:
        out["WARN_picture"] = "the picture changed after the last sync: run node shorts/birbal/audio/picture_sync.mjs, then mix.py"
    out["FAILS"] = fails or "none"
    out["PASS"] = not fails
    json.dump(out, open(os.path.join(HERE, "qa.json"), "w"), indent=1, default=float)
    brief = {k: out[k] for k in ("length_ok", "samples", "frames", "I", "TP", "sample_peak", "clipped_samples", "stems_sum_error_db",
                                 "voice_correlation_with_input", "stressed_min_voice_minus_bed_db", "stressed_min_voice_minus_sfx_db",
                                 "section_speech_margin_lu", "before_wait_music_rms_db", "before_wait_mix_rms_db", "last_word_margin_db",
                                 "last_word_bed_rms_db", "last_word_voice_rms_db", "last_word_sfx_rms_db", "cooker_whistles_db_over_before",
                                 "sync_max_frame_error", "events_synced_to_picture", "hf_spikes_music_n", "hf_spikes_sfx_n",
                                 "picture_files_newer_than_events_json", "FAILS", "PASS")}
    print(json.dumps(brief, indent=1, default=float))


if __name__ == "__main__":
    main()
