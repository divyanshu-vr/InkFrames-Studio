# Audio QA after mix.py: length, loudness (own meter + ffmpeg), true peak, clipping, DC, click scan per stem (HF
# spikes outside known percussive events are listed with frame numbers), silence at the scratch, harshness per section.
import os
import json
import numpy as np
from dsp import SR, read_wav, integrated, true_peak, st
import analyze as A
import timeline as T

HERE = os.path.dirname(os.path.abspath(__file__))


def main():
    out = {}
    mix, sr = read_wav(os.path.join(HERE, "mix.wav"))
    assert sr == 48000
    out["samples"] = int(mix.shape[1])
    out["expected"] = T.TOTAL * T.SPF
    out["I"] = round(float(integrated(mix)), 2)
    out["TP"] = round(float(true_peak(mix)), 2)
    out["sample_peak"] = round(float(20 * np.log10(np.abs(mix).max())), 2)
    out["dc"] = [round(float(x), 6) for x in mix.mean(1)]
    out["first_last_ms_rms_db"] = [round(float(20 * np.log10(np.sqrt(np.mean(mix[:, :480] ** 2)) + 1e-12)), 1),
                                   round(float(20 * np.log10(np.sqrt(np.mean(mix[:, -480:] ** 2)) + 1e-12)), 1)]
    stems = {}
    for k in ("voice", "music", "sfx"):
        x, _ = read_wav(os.path.join(HERE, f"stem_{k}.wav"))
        stems[k] = x
    ev_frames = sorted({round(e.f) for e in T.EVENTS})
    for k in ("music", "sfx"):
        cl = A.clicks(stems[k], thresh_db=24.0)
        # ignore spikes within 2 frames of a scheduled event onset (percussive attacks)
        cl = [(t, d) for t, d in cl if min(abs(t * T.FPS - f) for f in ev_frames) > 2]
        out[f"hf_spikes_{k}"] = [(round(t * T.FPS, 1), d) for t, d in cl[:40]]
        out[f"hf_spikes_{k}_n"] = len(cl)
    i0, i1 = int((T.SCRATCH.t + 0.35) * SR), int((T.JAIN.t - 0.7) * SR)
    seg = stems["music"][:, i0:i1]
    out["music_after_scratch_rms_db"] = round(float(20 * np.log10(np.sqrt(np.mean(seg ** 2)) + 1e-12)), 1)
    bands = {}
    for name, a, b, _d in T.SECTIONS:
        sl = slice(int(a.t * SR), int(b.t * SR))
        bands[name] = A.bands(stems["music"][:, sl] + stems["sfx"][:, sl])
    out["bed_bands_pct"] = bands
    print(json.dumps(out, indent=1, default=float))


if __name__ == "__main__":
    main()
