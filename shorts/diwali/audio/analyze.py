# Listen-check by analysis (no matplotlib: numpy STFT -> PIL): log-frequency spectrogram sheets with frame ticks,
# word strip and event markers; click / discontinuity detector; band balance (harshness) and level reports.
import os
import numpy as np
from scipy import signal
from PIL import Image, ImageDraw, ImageFont
from dsp import SR, st, hp, momentary

_ANCH = [(0.0, (0, 0, 4)), (0.15, (28, 16, 68)), (0.35, (99, 26, 128)), (0.55, (183, 55, 121)), (0.72, (241, 96, 93)),
         (0.87, (254, 175, 119)), (1.0, (252, 253, 191))]
_LUT = np.zeros((256, 3), np.uint8)
for i in range(256):
    u = i / 255
    for (a, ca), (b, cb) in zip(_ANCH[:-1], _ANCH[1:]):
        if a <= u <= b:
            k = (u - a) / (b - a)
            _LUT[i] = [int(ca[j] + (cb[j] - ca[j]) * k) for j in range(3)]
            break


def _font(sz=12):
    for p in ("C:/Windows/Fonts/consola.ttf", "C:/Windows/Fonts/arial.ttf"):
        if os.path.exists(p):
            return ImageFont.truetype(p, sz)
    return ImageFont.load_default()


def spec_img(x, t0, t1, W=1400, H=260, fmin=40.0, fmax=16000.0, floor=-80.0, ref=None):
    """mono/stereo -> (H, W, 3) uint8 log-frequency spectrogram of [t0, t1] s; dB relative to ref (or the max)"""
    x = st(x).mean(0)
    a, b = int(t0 * SR), int(t1 * SR)
    seg = np.zeros(b - a)
    lo, hi = max(a, 0), min(b, len(x))
    if hi > lo:
        seg[lo - a: hi - a] = x[lo:hi]
    nper = 4096
    hop = max(64, int(len(seg) / W))
    f, t, Z = signal.stft(seg, fs=SR, window="hann", nperseg=nper, noverlap=nper - hop, boundary="zeros", padded=True)
    P = 20 * np.log10(np.abs(Z) + 1e-9)
    ref = ref if ref is not None else P.max()
    P = np.clip((P - ref - floor) / (-floor), 0, 1)
    ys = np.exp(np.linspace(np.log(fmax), np.log(fmin), H))
    rows = np.interp(ys, f, np.arange(len(f)))
    i0 = np.floor(rows).astype(int)
    k = rows - i0
    i1 = np.minimum(i0 + 1, len(f) - 1)
    img = P[i0] * (1 - k[:, None]) + P[i1] * k[:, None]
    cols = np.linspace(0, img.shape[1] - 1, W)
    img = np.stack([np.interp(cols, np.arange(img.shape[1]), r) for r in img])
    return _LUT[(img * 255).astype(np.uint8)], ref


def sheet(path, tracks, t0, t1, words=None, marks=(), fps=30, W=1400, H=200, title=""):
    """tracks = [(label, signal)]; marks = [(frame, label)]; writes a PNG with one spectrogram row per track"""
    pad_l, pad_t, gap = 90, 30, 18
    rows = []
    ref = None
    for i, (lab, x) in enumerate(tracks):
        im, r_ = spec_img(x, t0, t1, W, H, ref=None)
        rows.append((lab, im))
    word_h = 34 if words else 0
    total_h = pad_t + len(rows) * (H + gap) + word_h + 30
    img = Image.new("RGB", (pad_l + W + 20, total_h), (18, 18, 22))
    d = ImageDraw.Draw(img)
    fnt, fs = _font(13), _font(11)
    d.text((pad_l, 6), title, fill=(230, 230, 230), font=fnt)
    xf = lambda t: pad_l + (t - t0) / (t1 - t0) * W
    for i, (lab, im) in enumerate(rows):
        y0 = pad_t + i * (H + gap)
        img.paste(Image.fromarray(im), (pad_l, y0))
        d.text((6, y0 + H // 2 - 7), lab, fill=(230, 230, 230), font=fnt)
        for fq in (100, 300, 1000, 3000, 10000):
            yy = y0 + H * (np.log(16000) - np.log(fq)) / (np.log(16000) - np.log(40))
            d.line([(pad_l - 5, yy), (pad_l, yy)], fill=(200, 200, 200))
            d.text((pad_l - 48, yy - 6), f"{fq if fq < 1000 else str(fq // 1000) + 'k'}", fill=(170, 170, 170), font=fs)
    yb = pad_t + len(rows) * (H + gap)
    f0, f1 = int(np.ceil(t0 * fps)), int(t1 * fps)
    step = 10 if (f1 - f0) < 300 else (30 if (f1 - f0) < 900 else 60)
    for f in range(f0 - f0 % step + step, f1 + 1, step):
        xx = xf(f / fps)
        d.line([(xx, pad_t), (xx, yb - gap)], fill=(60, 60, 70))
        d.text((xx - 10, yb - gap + 2), str(f), fill=(200, 200, 200), font=fs)
    for f, lab in marks:
        if t0 <= f / fps <= t1:
            xx = xf(f / fps)
            d.line([(xx, pad_t), (xx, yb - gap)], fill=(80, 220, 120))
            d.text((xx + 2, pad_t - 13), lab, fill=(120, 240, 150), font=fs)
    if words:
        for w in words:
            if w["e"] < t0 or w["s"] > t1:
                continue
            xa, xb = xf(max(w["s"], t0)), xf(min(w["e"], t1))
            d.rectangle([xa, yb + 4, max(xa + 1, xb - 1), yb + 16], fill=(70, 110, 190))
            d.text((xa, yb + 18), w["w"], fill=(210, 210, 230), font=fs)
    img.save(path)
    return path


def clicks(x, thresh_db=18.0, win=0.001, ctx=0.02):
    """isolated HF spikes: 1 ms energy of the >8 kHz band that jumps > thresh_db over the local median (+-20 ms).
    returns [(t, jump dB)]"""
    x = st(x).mean(0)
    h = hp(x, 8000, 4)
    w = int(win * SR)
    n = len(h) // w
    e = 10 * np.log10(np.mean(h[: n * w].reshape(n, w) ** 2, axis=1) + 1e-14)
    k = int(ctx / win)
    from scipy.ndimage import median_filter
    med = median_filter(e, size=2 * k + 1, mode="nearest")
    lvl = 10 * np.log10(np.mean(x ** 2) + 1e-14)
    idx = np.where((e - med > thresh_db) & (e > lvl - 45))[0]
    out, last = [], -1e9
    for i in idx:
        t = i * win
        if t - last > 0.05:
            out.append((round(t, 3), round(float(e[i] - med[i]), 1)))
            last = t
    return out


def bands(x):
    """energy share per band (%), for a harshness / mud check"""
    x = st(x).mean(0)
    f, P = signal.welch(x, SR, nperseg=8192)
    tot = P.sum() + 1e-20
    out = {}
    for lo, hi, nm in [(20, 120, "sub/low"), (120, 400, "low-mid"), (400, 2000, "mid"), (2000, 6000, "presence"), (6000, 20000, "air")]:
        m = (f >= lo) & (f < hi)
        out[nm] = round(100 * P[m].sum() / tot, 2)
    return out


def level_curve(x, hop=0.1):
    return momentary(st(x), hop)
