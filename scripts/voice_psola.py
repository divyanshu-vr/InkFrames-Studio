# Pitch-synchronous period-deletion PSOLA ("pscut"): Praat (parselmouth) pitch + glottal pulses, then time compression
# by deleting whole pitch periods in voiced speech (lag refined by waveform correlation, then a 1-2 period overlap-add,
# i.e. a TD-PSOLA pulse skip) and short chunks in unvoiced speech / silence (coherence-normalised crossfade). Everything
# between cuts is the untouched original waveform. Where to cut is chosen by dynamic programming: minimise join cost
# (waveform dissimilarity + skipped spectral change + onset protection, weighted by loudness) while the output stays
# within +-drift ms of the uniform tempo line t_out = t_src / tempo.
# Recovered 2026-11-04 from the Diwali voice-restretch workflow (shorts/diwali/voice/work/psola/pscut.py + lib.py, deleted
# in the cleanup) and made standalone. The Diwali voice the user CHOSE ("PSOLA 1.10x") was made with exactly:
#   python scripts/voice_trim.py <raw.mp3> <trim.wav>                       (pause trimming only, 0.2 / 0.1 s gaps)
#   python -I scripts/voice_psola.py <trim.wav> <voice.wav> --tempo 1.10    (defaults = the chosen recipe:
#                                                                           --drift 12 --ucost 0.003 --scost 0.006)
# usage: python -I scripts/voice_psola.py <in_48k_mono.wav> <out.wav> [--tempo 1.10] [--drift 12] [--eval]
# Writes <out.wav> (48 kHz mono float32), <out>.cuts.json (cut map in input samples) and <out>.info.json.
import argparse, json, os, sys, time

import numpy as np
from scipy.signal import fftconvolve, firwin

import soundfile as sf

SR = 48000
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def load(path):
    """48 kHz mono float64 (any other input is decoded/resampled with ffmpeg soxr, like voice_trim.py)."""
    try:
        x, sr = sf.read(path, dtype="float64")
        if sr == SR and x.ndim == 1:
            return x
    except Exception:
        pass
    import subprocess
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-af",
                          "aresample=resampler=soxr:precision=28", "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)


def fit_len(y, n):
    """Exact target length (pad / cut the last few samples of trailing silence only)."""
    y = np.asarray(y, dtype=np.float64)
    if len(y) >= n:
        return y[:n]
    return np.concatenate([y, np.zeros(n - len(y))])


def target_len(tempo, n_ref):
    return int(round(n_ref / tempo))


ap = argparse.ArgumentParser()
ap.add_argument("src", help="input voice, ideally the pause-trimmed 48 kHz mono WAV from voice_trim.py")
ap.add_argument("dst", help="output WAV")
ap.add_argument("--tempo", type=float, default=1.10, help="speed-up factor (1.10 = the Diwali choice)")
ap.add_argument("--drift", type=float, default=12.0, help="max |t_out - t_src/tempo| in ms")
ap.add_argument("--xfp", type=float, default=1.0, help="voiced crossfade length in periods")
ap.add_argument("--xfu", type=float, default=5.0, help="unvoiced crossfade length in ms")
ap.add_argument("--gci", type=float, default=0.0, help="if > 0: voiced cuts are splices AT the glottal pulse with a crossfade "
                "of this many ms (whole periods kept, no period blending); alignment window = 1 period around the pulse")
ap.add_argument("--floor", type=float, default=75.0)
ap.add_argument("--ceil", type=float, default=300.0)
ap.add_argument("--kmax", type=int, default=2, help="max periods deleted per voiced cut")
ap.add_argument("--wrho", type=float, default=1.0)
ap.add_argument("--wspec", type=float, default=0.05, help="cost per dB of skipped log-mel change")
ap.add_argument("--wtr", type=float, default=1.0, help="penalty for cutting inside an onset zone")
ap.add_argument("--wbase", type=float, default=0.02, help="cost per cut")
ap.add_argument("--wdrift", type=float, default=0.002, help="cost per ms spent at |drift| = max")
ap.add_argument("--efloor", type=float, default=0.5, help="loudness weight floor (silence)")
ap.add_argument("--ucost", type=float, default=0.003, help="extra cost per ms removed in unvoiced speech (not silence)")
ap.add_argument("--scost", type=float, default=0.006, help="extra cost per ms removed in silence")
ap.add_argument("--wst", type=float, default=0.0, help="weight of (1 - stationarity rho) at lag (k+1) periods")
ap.add_argument("--bands", type=int, default=2, help="1 = full-band crossfade gain, 2 = split at 2 kHz")
ap.add_argument("--onset_pct", type=float, default=92.0)
ap.add_argument("--eval", action="store_true", help="score the result against the input with scripts/voice_eval.py")
a = ap.parse_args()
T = a.tempo
t0 = time.time()
x = load(a.src)
N = len(x)

# ---------------------------------------------------------------- analysis (Praat)
import parselmouth  # noqa: E402
from parselmouth.praat import call  # noqa: E402
snd = parselmouth.Sound(x, SR)
pitch = call(snd, "To Pitch (ac)", 0.005, a.floor, 15, "no", 0.03, 0.45, 0.01, 0.35, 0.14, a.ceil)
pp = call([snd, pitch], "To PointProcess (cc)")
n_p = call(pp, "Get number of points")
pul = np.array([call(pp, "Get time from index", i + 1) for i in range(n_p)])
maxT = 1.25 / a.floor
runs = np.split(np.arange(len(pul)), np.flatnonzero(np.diff(pul) > maxT) + 1)
runs = [r for r in runs if len(r) >= 4]
pul_s = np.round(pul * SR).astype(int)
t_an = time.time() - t0

# log-mel features, 5 ms hop, 20 ms window, frames centred at i*HOP
HOP, WIN, NFFT = 240, 960, 1024
xp = np.pad(x, (WIN // 2, WIN // 2))
nf = N // HOP + 1
idx = np.arange(WIN)[None, :] + HOP * np.arange(nf)[:, None]
F = np.abs(np.fft.rfft(xp[idx] * np.hanning(WIN), NFFT)) ** 2
del idx
hz2mel = lambda f: 2595 * np.log10(1 + f / 700); mel2hz = lambda m: 700 * (10 ** (m / 2595) - 1)
pts = mel2hz(np.linspace(hz2mel(60), hz2mel(12000), 42)); bins = np.floor((NFFT + 1) * pts / SR).astype(int)
FB = np.zeros((40, NFFT // 2 + 1))
for i in range(40):
    lo, md, hi = bins[i], bins[i + 1], bins[i + 2]
    FB[i, lo:md] = (np.arange(lo, md) - lo) / max(1, md - lo); FB[i, md:hi] = (hi - np.arange(md, hi)) / max(1, hi - md)
Edb = 10 * np.log10(F.sum(1) + 1e-12)
Edb -= np.percentile(Edb, 99)
M = 10 * np.log10(F @ FB.T + 1e-12)
M = np.maximum(M, M.max() - 70)  # floor: silence frames compare as equal
del F
flux = np.r_[0, np.maximum(0, np.diff(M, axis=0)).mean(1)]
speech = Edb > -35
thr = np.percentile(flux[speech], a.onset_pct)
onset = np.zeros(nf)
for i in np.flatnonzero((flux > thr) & speech):  # protect -5 .. +25 ms around strong onsets (bursts, voice onsets)
    onset[max(0, i - 1): i + 6] = 1.0
loud = np.clip((Edb + 50) / 40, a.efloor, 1.0)
silent = (Edb < -40).astype(float)
# sliding-window max tables over frames (window lengths 1..W)
WMAX = 64


def maxtab(arr):
    t = [arr]
    for _ in range(WMAX - 1):
        t.append(np.maximum(t[-1], np.r_[arr[len(t):], np.full(len(t), arr.min())]))
    return np.stack(t)


TAB = {"onset": maxtab(onset), "loud": maxtab(loud), "silent_min": maxtab(-silent)}


def fr(s):
    return np.clip(np.round(np.asarray(s) / HOP).astype(int), 0, nf - 1)


def span(name, s0, s1):  # max (or min for *_min) of a frame feature over [s0, s1] samples, vectorised
    i0, i1 = fr(s0), fr(s1)
    w = np.clip(i1 - i0, 0, WMAX - 1)
    v = TAB[name][w, i0]
    return -v if name.endswith("_min") else v


def jcost(s0, s1):  # log-mel change skipped by jumping from s0 to s1 (dB, mean over bands), vectorised
    return np.abs(M[fr(s0)] - M[fr(s1)]).mean(-1)


# ---------------------------------------------------------------- candidate cuts: arrays c, d, L, cost, kind, rho
C, D_, L_, K_, R_, KIND, RST = [], [], [], [], [], [], []
vmask = np.zeros(N, bool)


def best_lag(c, L, dlo, dhi):
    """max normalised correlation of x[c:c+L] with x[c+d:c+d+L], d in [dlo, dhi]"""
    A = x[c: c + L]
    seg = x[c + dlo: c + dhi + L]
    cc = np.correlate(seg, A, "valid")
    cs = np.cumsum(np.r_[0, seg ** 2]); e2 = cs[L:] - cs[:-L]
    rho = cc / np.sqrt((np.dot(A, A) + 1e-12) * e2 + 1e-12)
    b = int(np.argmax(rho))
    return dlo + b, float(rho[b])


for r in runs:
    ps = pul_s[r]
    per = np.diff(ps)
    lo_s, hi_s = ps[0] - per[0] // 2, ps[-1] + per[-1] // 2
    vmask[max(0, lo_s): hi_s] = True
    for jj in range(2, len(ps) - 2):
        c = ps[jj]
        P = int(np.median(per[max(0, jj - 2): jj + 2]))
        L = max(int(round(a.xfp * P)), 96)
        if a.gci > 0:
            L = int(a.gci * SR / 1000)
        for k in range(1, a.kmax + 1):
            dlo, dhi = int(0.85 * k * P), int(1.15 * k * P) + 1
            if c + dhi + max(L, P) > hi_s:
                break
            if a.gci > 0:  # align the period around pulse j with the one around pulse j+k, splice at the pulse
                d, rh = best_lag(c - P // 2, P, dlo, dhi)
                cg = c - L // 2
                rst = 1.0
                if a.wst > 0 and c - P - P // 2 >= lo_s and c + d + 2 * P < hi_s:  # period j-1 vs period j+k
                    rst = best_lag(c - P - P // 2, 2 * P, d - int(0.1 * P), d + int(0.1 * P))[1]
                C.append(cg); D_.append(d); L_.append(L); R_.append(rh); KIND.append(1); RST.append(rst)
                continue
            d, rh = best_lag(c, L, dlo, dhi)
            # stationarity: after the cut, period j-1 is followed by material from (k+1) periods later
            rst = 1.0
            if a.wst > 0 and c - P >= lo_s and c + d + P + L + int(0.1 * P) < hi_s:
                rst = best_lag(c - P, P + L, d + P - int(0.1 * P), d + P + int(0.1 * P))[1]
            C.append(c); D_.append(d); L_.append(L); R_.append(rh); KIND.append(1); RST.append(rst)
C, D_, L_, R_, KIND, RST = (np.array(v) for v in (C, D_, L_, R_, KIND, RST))
vcost = (a.wrho * (1 - R_) + a.wst * (1 - RST) + a.wspec * jcost(C + L_ // 2, C + D_ + L_ // 2)
         + a.wtr * span("onset", C, C + D_ + L_))
vcost = vcost * span("loud", C, C + D_ + L_) + a.wbase
nv = len(C)
# unvoiced: grid every 2.5 ms in regions >= 4 ms away from voiced runs
Lu = int(a.xfu * SR / 1000)
margin = int(0.004 * SR)
um = ~vmask
um[: int(0.03 * SR)] = False; um[-int(0.03 * SR):] = False
edges = np.flatnonzero(np.diff(np.r_[0, um.astype(int), 0]))
uc, ud = [], []
for s0, s1 in zip(edges[::2] + margin, edges[1::2] - margin):
    g = np.arange(s0, s1 - Lu, 120)
    for dms in (2.5, 5, 7.5, 10, 12.5, 15, 20, 25, 30):
        d = int(dms * SR / 1000)
        gg = g[g + d + Lu <= s1]
        uc.append(gg); ud.append(np.full(len(gg), d))
uc, ud = np.concatenate(uc), np.concatenate(ud)
sil = span("silent_min", uc, uc + ud + Lu)  # 1 if the whole span is silence
ucost = (a.wspec * jcost(uc + Lu // 2, uc + ud + Lu // 2) + a.wtr * span("onset", uc, uc + ud + Lu))
ucost = ucost * span("loud", uc, uc + ud + Lu) + a.wbase + (a.ucost * (1 - sil) + a.scost * sil) * ud / SR * 1000
C = np.r_[C, uc]; D_ = np.r_[D_, ud]; L_ = np.r_[L_, np.full(len(uc), Lu)]; K_ = np.r_[vcost, ucost]
R_ = np.r_[R_, np.zeros(len(uc))]; KIND = np.r_[KIND, 2 - sil.astype(int)]  # 1 voiced, 2 unvoiced speech, 3 silence
KIND[len(vcost):] = np.where(sil > 0, 3, 2)
o = np.lexsort((D_, C))
C, D_, L_, K_, R_, KIND = C[o], D_[o], L_[o], K_[o], R_[o], KIND[o]
print(f"analysis {t_an:.1f}s + features/cands {time.time() - t0 - t_an:.1f}s: {len(pul)} pulses, {len(runs)} voiced runs, "
      f"{nv} voiced + {len(uc)} unvoiced cut options")

# ---------------------------------------------------------------- DP over (event, removed amount)
pos, first = np.unique(C, return_index=True)
cnt = np.diff(np.r_[first, len(C)])
E = len(pos)
q = 8
Dq = int(a.drift * SR / 1000 / q)
nb = 2 * Dq + 1
rate = 1 - 1 / T
R = pos * rate / q
base = np.floor(R).astype(int) - Dq
INF = np.float32(1e30)
cost = np.full((E, nb), INF, np.float32)
bev = np.full((E, nb), -1, np.int32)
bop = np.full((E, nb), -1, np.int32)  # option = global candidate index, -1 = no cut
k0 = -base[0]
assert 0 <= k0 < nb
cost[0, k0] = 0
kk = np.arange(nb)
gap_ms = np.r_[0, np.diff(pos)] / SR * 1000
E2 = np.searchsorted(pos, C + D_ + L_)  # first event at/after the end of each cut
DQ = np.round(D_ / q).astype(int)


def relax(e, e2, shift, kmax_src, add, tag):
    """cost[e2, k+shift] <- min(.., cost[e, k] + add) for 0 <= k <= kmax_src."""
    k_lo = max(0, -shift); k_hi = min(kmax_src, nb - 1 - shift)
    if k_hi < k_lo:
        return
    src = cost[e, k_lo: k_hi + 1] + add
    dst = cost[e2, k_lo + shift: k_hi + 1 + shift]
    m = src < dst
    if m.any():
        dst[m] = src[m]
        bev[e2, k_lo + shift: k_hi + 1 + shift][m] = e
        bop[e2, k_lo + shift: k_hi + 1 + shift][m] = tag


for e in range(E):
    if e:
        dd = (R[e] - (base[e] + kk)) / Dq
        cost[e] += (a.wdrift * gap_ms[e] * dd * dd).astype(np.float32)
    if not (cost[e] < INF).any():
        raise SystemExit(f"DP infeasible at event {e} (t={pos[e] / SR:.3f}s)")
    if e + 1 < E:
        relax(e, e + 1, base[e] - base[e + 1], nb - 1, 0, -1)
    for gi in range(first[e], first[e] + cnt[e]):
        e2 = E2[gi]
        if e2 >= E:
            continue
        relax(e, e2, DQ[gi] + base[e] - base[e2], nb - 1 - DQ[gi], np.float32(K_[gi]), gi)
Rend = (N - target_len(T, N)) / q
fin = cost[-1] + np.float32(10.0) * ((Rend - (base[-1] + kk)) / Dq) ** 2
k = int(np.argmin(fin))
sel, e = [], E - 1
while e > 0:
    pe, po = bev[e, k], bop[e, k]
    if pe < 0:
        raise SystemExit("backtrack failed")
    dq = 0
    if po >= 0:
        sel.append(po); dq = DQ[po]
    k = k + base[e] - base[pe] - dq
    e = pe
sel = np.array(sel[::-1], int)
print(f"DP {time.time() - t0:.1f}s: {len(sel)} cuts ({int((KIND[sel] == 1).sum())} voiced), total cost {fin.min():.2f}")

# ---------------------------------------------------------------- synthesis
if a.bands == 2:
    h = firwin(511, 2000, fs=SR)
    xl = fftconvolve(x, h, "same")
    parts = [xl, x - xl]
else:
    parts = [x]


def xfade(c, d, L):
    """crossfade x[c:c+L] -> x[c+d:c+d+L]; per band, gain-normalised for the measured coherence (rho = 1: plain
    amplitude crossfade, rho = 0: constant power), so incoherent (noise) components keep their level."""
    tau = (np.arange(L) + 0.5) / L
    v = np.sin(0.5 * np.pi * tau) ** 2; u = 1 - v
    out = np.zeros(L)
    for s in parts:
        A, B = s[c: c + L], s[c + d: c + d + L]
        pa, pb = np.dot(A, A) / L + 1e-14, np.dot(B, B) / L + 1e-14
        rho = float(np.clip(np.dot(A, B) / L / np.sqrt(pa * pb), 0.0, 1.0))
        got = u * u * pa + v * v * pb + 2 * u * v * rho * np.sqrt(pa * pb)
        out += np.sqrt((u * pa + v * pb) / got) * (u * A + v * B)
    return out


def refine_unvoiced(c, d, L, room, err):
    """symmetric +-r lag search (r <= 0.5 ms, limited by the room before the next cut) for the most coherent splice;
    a small preference for lags that pull the accumulated rounding/refinement error back to zero."""
    r = int(min(24, max(0, room)))
    if r == 0:
        return d
    A = x[c: c + L]
    seg = x[c + d - r: c + d + r + L]
    cc = np.correlate(seg, A, "valid")
    cs = np.cumsum(np.r_[0, seg ** 2]); e2 = cs[L:] - cs[:-L]
    rho = cc / np.sqrt(e2 * np.dot(A, A) + 1e-12)
    lag = np.arange(-r, r + 1)
    return d + int(lag[np.argmax(rho - 0.002 * np.abs(err + lag) / 24)])


out, src, mp, err, rems = [], 0, [], 0, []
cuts = [[int(C[g]), int(D_[g]), int(L_[g]), int(KIND[g]), float(R_[g]), float(K_[g])] for g in sel]
for ci, z in enumerate(cuts):
    c, d, L, kind = z[:4]
    err += d - DQ[sel[ci]] * q  # DP bookkeeping vs exact lag
    if kind != 1:
        nxt = cuts[ci + 1][0] if ci + 1 < len(cuts) else N - 1
        d2 = refine_unvoiced(c, d, L, min(nxt - (c + d + L), d - 120), err)
        err += d2 - d; d = d2; z[1] = d
    assert c >= src, (c, src)
    out.append(x[src: c])
    out.append(xfade(c, d, L))
    src = c + d + L
    mp.append((c, d, L))
out.append(x[src:])
y = np.concatenate(out)
n_out = target_len(T, N)
rem, worst, dr = 0, 0.0, []
for c, d, L in mp:
    d0 = (c - rem) - c / T
    rem += d
    d1 = (c + d + L - rem) - (c + d + L) / T
    worst = max(worst, abs(d0), abs(d1)); dr.append(d1)
dr = np.array(dr) / SR * 1000
nvc = sum(1 for z in cuts if z[3] == 1)
sil_fr = (Edb < -40)
sil_s = np.repeat(sil_fr, HOP)[:N]
tot_v, tot_s = vmask.sum() / SR, (sil_s & ~vmask).sum() / SR
tot_u = N / SR - tot_v - tot_s
rem_k = {kd: sum(z[1] for z in cuts if z[3] == kd) / SR for kd in (1, 2, 3)}
print(f"removed vs uniform: voiced {rem_k[1]:.2f}/{tot_v * rate:.2f}s  unvoiced-speech {rem_k[2]:.2f}/{tot_u * rate:.2f}s  "
      f"silence {rem_k[3]:.2f}/{tot_s * rate:.2f}s")
rem_v = sum(z[1] for z in cuts if z[3] == 1) / SR
rem_u = sum(z[1] for z in cuts if z[3] != 1) / SR
print(f"synth {time.time() - t0:.1f}s: raw len {len(y) / SR:.4f}s target {n_out / SR:.4f}s, drift max {worst / SR * 1000:.1f} ms "
      f"rms {np.sqrt(np.mean(dr ** 2)):.1f} ms; removed voiced {rem_v:.2f}s ({nvc} cuts, mean rho "
      f"{np.mean([z[4] for z in cuts if z[3] == 1]):.3f}) unvoiced {rem_u:.2f}s ({len(cuts) - nvc} cuts)")
y = fit_len(y, n_out)
info = {"method": "pscut", "src": os.path.abspath(a.src),
        "params": {k: v for k, v in vars(a).items() if k not in ("src", "dst", "eval")},
        "n_cuts": len(cuts), "max_drift_ms": round(worst / SR * 1000, 2), "removed_voiced_s": round(rem_v, 3),
        "removed_unvoiced_s": round(rem_u, 3)}
os.makedirs(os.path.dirname(os.path.abspath(a.dst)), exist_ok=True)
yy = np.asarray(y, dtype=np.float32)
peak = float(np.max(np.abs(yy)))
if peak > 0.999:
    print(f"WARNING: peak {peak:.3f} > 0.999 (float WAV keeps it, but check)")
sf.write(a.dst, yy, SR, subtype="FLOAT")
stem = os.path.splitext(a.dst)[0]
json.dump(info, open(stem + ".info.json", "w"), indent=1)
json.dump({"sr": SR, "tempo": T, "note": "cuts in source samples: crossfade start c, deleted length d, crossfade length L; "
           "output = x[:c] + xfade(x[c:c+L], x[c+d:c+d+L]) + x[c+d+L:...]",
           "cuts": [[int(c), int(d), int(L)] for c, d, L in mp],
           "detail_kind_rho_cost": [[int(z[3]), round(z[4], 4), round(z[5], 4)] for z in cuts]},
          open(stem + ".cuts.json", "w"))
print(f"wrote {a.dst}: {len(yy) / SR:.3f}s ({time.time() - t0:.1f}s)")
if a.eval:
    import subprocess
    r = subprocess.run([sys.executable, "-I", os.path.join(ROOT, "scripts", "voice_eval.py"), a.src, a.dst], capture_output=True, text=True)
    print(r.stdout[-1500:] or r.stderr[-1500:])
