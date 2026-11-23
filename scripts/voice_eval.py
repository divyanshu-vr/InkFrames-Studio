# usage: python scripts/voice_eval.py <ref_trim.wav> <cand.wav> [--json out.json] [--png out_prefix] [--asr]
# Objective degradation of a time-stretched voice vs the UNSTRETCHED pause-trimmed reference (same content, uniform
# tempo T = len(ref)/len(cand), so the time map is linear: ref t = cand t * T). Lower MCD / smaller deltas = closer.
#   mcd_db       mel-cepstral distortion (c1..c24, speech frames, best of +-2 frames around the linear map)
#   hnr_delta_db harmonics-to-noise ratio (Praat cc) of cand minus ref: phase-vocoder phasiness lowers it
#   hcontrast_db harmonic peak/valley contrast 100-4000 Hz in voiced frames, cand minus ref: smearing fills valleys
#   flux_ratio   transient sharpness (95th pct spectral flux / mean), cand / ref: smeared consonants < 1
#   hf_delta_db  5-12 kHz share of speech energy, cand minus ref (dull or fizzy sibilants)
#   f0_corr / f0_med_st  pitch contour fidelity (Praat AC pitch)
#   asr_conf     mean word probability (faster-whisper small.en), --asr only
# --png writes 3 spectrogram crops (ref above, cand below, same content) for visual artefact checks.
import json, os, sys

import numpy as np
import soundfile as sf
from scipy.fft import dct
from scipy.signal import resample_poly, stft

SR = 48000
args = sys.argv[1:]
ref_p, cand_p = args[0], args[1]
opt = lambda k: args[args.index(k) + 1] if k in args else None


def load(p):
    y, sr = sf.read(p, dtype="float32", always_2d=True)
    y = y.mean(axis=1)
    if sr != SR:
        g = np.gcd(sr, SR); y = resample_poly(y, SR // g, sr // g).astype(np.float32)
    return y


ref, cand = load(ref_p), load(cand_p)
T = len(ref) / len(cand)
HOP, WIN, NFFT = 480, 1200, 2048


def spec(y):
    _, _, Z = stft(y, fs=SR, window="hann", nperseg=WIN, noverlap=WIN - HOP, nfft=NFFT, boundary=None, padded=False)
    return np.abs(Z).T  # frames x bins


def melbank(n=40, fmin=60, fmax=12000):
    hz2mel = lambda f: 2595 * np.log10(1 + f / 700); mel2hz = lambda m: 700 * (10 ** (m / 2595) - 1)
    pts = mel2hz(np.linspace(hz2mel(fmin), hz2mel(fmax), n + 2)); bins = np.floor((NFFT + 1) * pts / SR).astype(int)
    fb = np.zeros((n, NFFT // 2 + 1))
    for i in range(n):
        a, b, c = bins[i], bins[i + 1], bins[i + 2]
        fb[i, a:b] = (np.arange(a, b) - a) / max(1, b - a); fb[i, b:c] = (c - np.arange(b, c)) / max(1, c - b)
    return fb


S_r, S_c = spec(ref), spec(cand)
FB = melbank()
M_r, M_c = np.log(S_r ** 2 @ FB.T + 1e-10), np.log(S_c ** 2 @ FB.T + 1e-10)
C_r, C_c = dct(M_r, type=2, norm="ortho", axis=1)[:, 1:25], dct(M_c, type=2, norm="ortho", axis=1)[:, 1:25]
E_r = 10 * np.log10((S_r ** 2).sum(1) + 1e-12)
speech = np.flatnonzero(E_r > E_r.max() - 35)
K = 10 / np.log(10) * np.sqrt(2)
# banded DTW (+-B frames around the linear map; steps: cand advances 0, 1 or 2 frames per ref frame), so uniform AND
# non-uniform stretches are compared on matched content; MCD = mean distortion along the path over ref speech frames
B = 40
Nr, Nc = len(C_r), len(C_c)
lo = np.clip(np.round(np.arange(Nr) / T).astype(int) - B, 0, Nc - 1)
W = 2 * B + 1
cost = np.full((Nr, W), np.inf); back = np.zeros((Nr, W), dtype=np.int8)
def rowd(i):
    js = lo[i] + np.arange(W); ok = js < Nc
    dd = np.full(W, np.inf); dd[ok] = K * np.sqrt(((C_r[i] - C_c[js[ok]]) ** 2).sum(1)); return dd
cost[0] = rowd(0)
for i in range(1, Nr):
    dd, sh = rowd(i), lo[i] - lo[i - 1]
    prev = np.full(W + 2, np.inf)  # prev[k + 2] = cost[i-1, k]
    prev[2:] = cost[i - 1]
    k = np.arange(W) + sh  # column k of row i == column k + sh of row i-1 (same cand frame)
    rows = []
    for s in (0, 1, 2):  # cand advanced s frames since the previous ref frame
        idx = k + 2 - s
        v = np.full(W, np.inf); ok = (idx >= 0) & (idx <= W + 1); v[ok] = prev[idx[ok]]; rows.append(v)
    cands = np.stack(rows)
    bi = np.argmin(cands, axis=0); cost[i] = dd + cands[bi, np.arange(W)]; back[i] = bi
k = int(np.argmin(cost[-1])); path = np.empty(Nr, dtype=int)
for i in range(Nr - 1, -1, -1):
    path[i] = lo[i] + k
    if i: k = k + (lo[i] - lo[i - 1]) - int(back[i, k])
spd = np.zeros(Nr, dtype=bool); spd[speech] = True
dist = np.array([K * np.sqrt(((C_r[i] - C_c[min(path[i], Nc - 1)]) ** 2).sum()) for i in range(Nr)])
mcd = float(dist[spd].mean())

# transient sharpness: positive log-mel flux
def flux(M):
    f = np.maximum(0, np.diff(M, axis=0)).sum(1)
    return float(np.percentile(f, 95) / (f.mean() + 1e-9))
flux_ratio = flux(M_c) / flux(M_r)

# HF share in speech frames
freqs = np.arange(NFFT // 2 + 1) * SR / NFFT
hf = (freqs >= 5000) & (freqs <= 12000)
def hfshare(S, frames): P = S[frames] ** 2; return 10 * np.log10(P[:, hf].sum() / (P.sum() + 1e-12))
cs = np.unique(np.clip(np.round(speech / T).astype(int), 0, len(S_c) - 1))
hf_delta = hfshare(S_c, cs) - hfshare(S_r, speech)

# harmonic contrast 100-4000 Hz in loud frames
band = (freqs >= 100) & (freqs <= 4000)
def hcontrast(S, frames):
    P = 20 * np.log10(S[frames][:, band] + 1e-9)
    return float(np.mean(np.percentile(P, 90, axis=1) - np.percentile(P, 15, axis=1)))
hcon_delta = hcontrast(S_c, cs) - hcontrast(S_r, speech)

out = {"cand": os.path.basename(cand_p), "dur_s": round(len(cand) / SR, 3), "tempo": round(T, 4), "mcd_db": round(mcd, 3),
       "flux_ratio": round(flux_ratio, 4), "hf_delta_db": round(float(hf_delta), 3), "hcontrast_db": round(float(hcon_delta), 3)}

try:
    import parselmouth
    sr_, sc_ = parselmouth.Sound(ref.astype(np.float64), SR), parselmouth.Sound(cand.astype(np.float64), SR)
    def hnr(s):
        h = s.to_harmonicity_cc(time_step=0.01, minimum_pitch=75).values[0]; return float(np.mean(h[h > 0]))
    out["hnr_delta_db"] = round(hnr(sc_) - hnr(sr_), 3)
    pr, pc = sr_.to_pitch_ac(time_step=0.01, pitch_floor=70, pitch_ceiling=450), sc_.to_pitch_ac(time_step=0.01, pitch_floor=70, pitch_ceiling=450)
    fr, fc = pr.selected_array["frequency"], pc.selected_array["frequency"]
    tr, tc = pr.xs(), pc.xs()
    fcm = np.interp(tr / T, tc, fc)  # cand pitch at the mapped times
    ok = (fr > 0) & (fcm > 0)
    st = 12 * np.log2(fcm[ok] / fr[ok])
    out["f0_corr"] = round(float(np.corrcoef(fr[ok], fcm[ok])[0, 1]), 4)
    out["f0_med_st"] = round(float(np.median(np.abs(st))), 3)
except Exception as e:  # noqa: BLE001
    out["praat_error"] = str(e)[:120]

if "--asr" in args:
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    os.environ.setdefault("HF_HOME", os.path.join(root, ".cache", "hf"))
    from faster_whisper import WhisperModel
    pcm = resample_poly(cand, 1, 3).astype(np.float32)
    segs, _ = WhisperModel("small.en", device="cpu", compute_type="int8").transcribe(pcm, word_timestamps=True, beam_size=5, language="en")
    probs = [w.probability for s in segs for w in s.words]
    out["asr_conf"] = round(float(np.mean(probs)), 4); out["asr_words"] = len(probs)

png = opt("--png")
if png:
    from PIL import Image
    def img(S, t0, t1):
        a, b = int(t0 * SR / HOP), int(t1 * SR / HOP)
        P = 20 * np.log10(S[a:b, : int(12000 / SR * NFFT)] + 1e-7)
        P = np.clip((P - (P.max() - 80)) / 80, 0, 1).T[::-1]
        r = np.clip(1.6 * P - 0.1, 0, 1); g = np.clip(1.8 * P - 0.75, 0, 1); bb = np.clip(np.sin(np.pi * P) * 0.9 + 0.6 * P ** 6, 0, 1)
        return Image.fromarray((np.dstack([r, g, bb]) * 255).astype(np.uint8)).resize((900, 300))
    dur = len(ref) / SR
    for k, c in enumerate([0.12, 0.5, 0.84]):
        t0 = c * dur - 1.0
        top, bot = img(S_r, t0, t0 + 2.0), img(S_c, t0 / T, (t0 + 2.0) / T)
        im = Image.new("RGB", (900, 606), (255, 255, 255)); im.paste(top, (0, 0)); im.paste(bot, (0, 306))
        im.save(f"{png}_{k}.png")
    out["png"] = [f"{png}_{k}.png" for k in range(3)]

if opt("--json"):
    json.dump(out, open(opt("--json"), "w"), indent=1)
print(json.dumps(out))
