# Sound generators for What If video 01 "Ant" v2 (copied from sfx_ant_gen.py, which stays untouched; new v2
# generators are appended at the end, "v2" section): own numpy / scipy synthesis + the REAL ElevenLabs Sound Effects of
# assets/sfx (street_ground, garden_insects, cold_crickets loops, giant_footstep one-shot, centipede_legs loop).
# v2 adds: the shrink fall (whoosh DOWN in pitch), bee passes, far giant traffic, antenna taps on skin, tiny laugh /
# sigh / yelp / yawn / snore / "mmh", the dog (sniffs, ear flaps, collar jingle, leash tug, padded paws), thunder,
# ant-scale rain (falling drops, heavy slow-motion impacts + crowns + spray, leaf drumming, rain wash, puddles
# filling, wet steps, body splat, belly slide), the camera going into / out of water, lip smack, water touch / blob
# pull / shake, the ant's antenna unsticking, blade grab, foot gloop, windmilling arms, centipede leg clatter, the
# 500 km/h bolt whoosh + dust blast + wind gust + skid, crawling pats, heat wisps, crumb crunch + chewing, frost glints.
import os
import shutil
import subprocess
import numpy as np
from scipy import signal
from dsp_ant2 import (SR, TAU, ns, tt, lp, hp, bp, peq, shelf, reson, colored, smooth_noise, fades, shape, phase, modal, pan, st,
                 widen, place)

HERE = os.path.dirname(os.path.abspath(__file__))
ASSET_DIR = os.path.join(os.path.dirname(os.path.dirname(HERE)), "assets", "sfx")
FFMPEG = shutil.which("ffmpeg") or os.path.join("G:" + os.sep, "Generations", "tools", "bin", "ffmpeg.exe")


# ================================================================ helpers (from sfx_onoda_gen.py)
def per_sample(n, vals, t0=0.0, fps=30.0):
    vals = np.asarray(vals, float)
    return np.interp(t0 + np.arange(n) / SR, np.arange(len(vals)) / fps, vals)


def pan_t(x, p):
    """constant-power pan of mono x with a per-sample pan curve p (-1..1); stereo in -> balance"""
    th = (np.clip(p, -1, 1) + 1) * np.pi / 4
    if x.ndim == 1:
        return np.stack([x * np.cos(th), x * np.sin(th)]) * np.sqrt(2)
    return np.stack([x[0] * np.cos(th), x[1] * np.sin(th)]) * np.sqrt(2)


def addm(*xs):
    xs = [np.asarray(x, float) for x in xs if not np.isscalar(x)]
    n = max(x.shape[-1] for x in xs)
    stereo = any(x.ndim == 2 for x in xs)
    out = np.zeros((2, n)) if stereo else np.zeros(n)
    for x in xs:
        if stereo:
            out[:, :x.shape[-1]] += st(x)
        else:
            out[:x.shape[-1]] += x
    return out


def put1(buf, x, t, gain=1.0):
    i = ns(t)
    a, b = max(0, i), min(len(buf), i + len(x))
    if b > a:
        buf[a:b] += gain * x[a - i: b - i]


def events(n, r, rate):
    p = np.broadcast_to(np.asarray(rate, float), (n,)) / SR
    return np.flatnonzero(r.random(n) < p)


def texture(n, r, rate, kernels, amp=None, sigma=0.5):
    """Poisson grains (rate = events / s, scalar or per-sample) -> sum of random kernels with lognormal amplitudes"""
    idx = events(n, r, rate)
    y = np.zeros(n)
    if len(idx) == 0:
        return y
    k = r.integers(0, len(kernels), len(idx))
    a = np.minimum(r.lognormal(0, sigma, len(idx)), np.exp(2.2 * sigma))
    if amp is not None:
        a = a * np.broadcast_to(np.asarray(amp, float), (n,))[idx]
    for j, ker in enumerate(kernels):
        sel = k == j
        if sel.any():
            imp = np.zeros(n)
            np.add.at(imp, idx[sel], a[sel])
            y += signal.oaconvolve(imp, ker)[:n]
    return y


def grain(r, dur, lo, hi, tau=None, att=0.0004, order=1):
    t = tt(dur)
    e = np.exp(-t / (tau or dur / 4)) * np.clip(t / att, 0, 1)
    return bp(r.standard_normal(len(t)), lo, hi, order) * e


def ring(r, dur, freqs, tau, noise=0.0):
    t = tt(dur)
    y = sum(np.exp(-t / tau) * np.sin(TAU * f * t + r.uniform(0, TAU)) for f in freqs)
    if noise:
        y = y + noise * r.standard_normal(len(t)) * np.exp(-t / (tau * 0.3))
    return y


def stereo_noise(n, r, slope=1.0, corr=0.3):
    a, b, c = colored(n, r, slope), colored(n, r, slope), colored(n, r, slope)
    return np.stack([a * (1 - corr) + c * corr, b * (1 - corr) + c * corr])


def band_sweep(n, r, f_of_t, width=0.8, slope=0.9, nper=1024):
    """noise through a moving log-gaussian band (f_of_t(T) -> centre Hz per STFT frame)"""
    return shape(colored(n, r, slope), lambda T, F: np.exp(-0.5 * (np.log2(np.maximum(F[:, None], 20) / np.maximum(f_of_t(T), 30)[None, :]) / width) ** 2), nper, nper // 4)


def crush(x, bits=6, hold=4):
    q = 2 ** (bits - 1)
    y = np.round(x * q) / q
    idx = (np.arange(len(y)) // hold) * hold
    return y[np.minimum(idx, len(y) - 1)]


def tick(r, f=3200.0, g=1.0, dur=0.035):
    t = tt(dur)
    y = np.sin(TAU * f * t) * np.exp(-t / 0.006) + 0.3 * r.standard_normal(len(t)) * np.exp(-t / 0.0015)
    return fades(hp(y, 900) * g, 0.0003, 0.01)


def leaf_kernels(r, k=8, lo=1200, hi=8000):
    return [grain(r, r.uniform(0.006, 0.03), lo * r.uniform(0.7, 1.3), hi, tau=r.uniform(0.003, 0.012)) for _ in range(k)]


def leaves(n, r, rate, lo=1200, hi=8000, crunch=0.0):
    y = texture(n, r, rate, leaf_kernels(r, 10, lo, hi), sigma=0.6)
    if crunch:
        y += crunch * texture(n, r, np.asarray(rate) * 0.6, [ring(r, 0.004, [r.uniform(2500, 6500)], 0.0008, 1.0) for _ in range(6)], sigma=0.7)
    return y


def cloth(r, dur=0.4, g=1.0, bright=1.0, heavy=0.0):
    n = ns(dur)
    t = np.arange(n) / SR
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.2 * (0.7 + 0.3 * smooth_noise(n, r, 6.0))
    sw = bp(colored(n, r, 0.6), 500 - 250 * heavy, 4200 * bright, 1) * e
    fib = texture(n, r, 300 * e + 10, [grain(r, 0.006, 1500, 6000, 0.002) for _ in range(4)], sigma=0.5) * 0.25
    return fades((sw + fib) * g, 0.005, 0.03)


def turn_air(r, dur=0.7, lo=300, hi=1500):
    """a soft camera-move air movement"""
    n = ns(dur)
    t = np.arange(n) / SR
    e = np.sin(np.pi * t / dur) ** 2
    y = band_sweep(n, r, lambda T: lo + (hi - lo) * np.sin(np.pi * np.clip(T / dur, 0, 1)), 0.9)
    return widen(y * e, r, 11, 0.9)


def low_hit(r, f=43.6, g=1.0, dur=2.4):
    n = ns(dur)
    t = np.arange(n) / SR
    fq = f * (1 + 0.6 * np.exp(-t / 0.05))
    sub = np.sin(phase(fq)) * np.exp(-t / 0.6) * np.clip(t / 0.004, 0, 1)
    body = lp(r.standard_normal(n), 300, 2) * np.exp(-t / 0.06) * 0.7
    oct_ = np.sin(TAU * 2 * f * t) * np.exp(-t / 0.5) * 0.3
    air = lp(colored(n, r, 1.5), 600, 2) * np.exp(-t / 0.8) * 0.15
    return widen(fades(sub + body + oct_ + air, 0.0005, 0.5) * g, r, 9, 0.5)


VOWELS = {"a": (750, 1200, 2500), "o": (480, 850, 2500), "u": (330, 800, 2300), "e": (500, 1750, 2500), "i": (300, 2250, 3000), "ae": (660, 1700, 2400)}


def formant_voice(r, dur, f0_pts, vowel_pts, breath=0.08, jitter=0.012, tilt=1.2, fscale=1.0, fmax=9000.0):
    """wordless voice: harmonic source on a pitch contour [(t, f0)], formants (x fscale) following [(t, vowel)]"""
    n = ns(dur)
    t = np.arange(n) / SR
    f0 = np.interp(t, [p[0] for p in f0_pts], [p[1] for p in f0_pts]) * (1 + jitter * smooth_noise(n, r, 9.0))
    ph = phase(f0)
    src = np.zeros(n)
    K = int(min(40, fmax / max(f0.min(), 60)))
    for k in range(1, K + 1):
        src += np.sin(k * ph) / k ** tilt
    src += breath * colored(n, r, 0.5)
    vt = [p[0] for p in vowel_pts]
    Fk = [np.array([VOWELS[p[1]][j] for p in vowel_pts], float) * fscale for j in range(3)]
    Bw = [90.0 * fscale, 130.0 * fscale, 200.0 * fscale]
    Ag = [1.0, 0.6, 0.3]

    def g(T, F):
        G = np.zeros((len(F), len(T)))
        for j in range(3):
            fj = np.interp(T, vt, Fk[j])
            G += Ag[j] * np.exp(-0.5 * ((F[:, None] - fj[None, :]) / Bw[j]) ** 2)
        return G
    return shape(src, g, 1024, 256)


# ================================================================ the real recorded-sounding assets (assets/sfx)
_A = {}


def asset(name):
    """decode assets/sfx/<name>.mp3 -> stereo float at SR (cached); garden_insects' one loud close call (8.0-8.9 s,
    ~15 dB over the bed) is tamed so the loop can sit as a bed"""
    if name not in _A:
        r = subprocess.run([FFMPEG, "-v", "error", "-i", os.path.join(ASSET_DIR, name + ".mp3"), "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"],
                           capture_output=True, check=True)
        x = np.frombuffer(r.stdout, np.float32).reshape(-1, 2).T.astype(np.float64)
        if name in ("garden_insects", "cold_crickets", "street_ground"):
            x = tame(x, 7.0 if name == "garden_insects" else 9.0)
        _A[name] = x
    return _A[name]


def tame(x, above=8.0, ratio=4.0, win=0.08):
    """slow compressor above `above` dB over the loop's median level (no single moment pokes out of a bed)"""
    m = x.mean(0)
    k = max(1, ns(win))
    env = np.sqrt(np.convolve(m ** 2, np.ones(k) / k, mode="same")) + 1e-9
    db = 20 * np.log10(env)
    thr = np.median(db) + above
    gdb = -np.maximum(db - thr, 0) * (1 - 1 / ratio)
    gdb = np.convolve(gdb, np.ones(ns(0.15)) / ns(0.15), mode="same")
    return x * (10 ** (gdb / 20))[None, :]


def _seamless(x, xfade):
    L = x.shape[1]
    X = min(ns(xfade), L // 3)
    u = np.linspace(0, 1, X)
    z = x[:, :L - X].copy()
    z[:, :X] = x[:, :X] * np.sqrt(u)[None, :] + x[:, L - X:] * np.sqrt(1 - u)[None, :]
    return z


def loop(name, n, r, xfade=1.2, rate=1.0, start=None):
    """n samples of a seamless loop of an asset (tail equal-power cross-faded into the head, random start offset);
    rate = playback speed, scalar or per-sample curve (varispeed: < 1 slower + deeper)"""
    z = _seamless(asset(name), xfade)
    Lz = z.shape[1]
    s0 = float(r.integers(0, Lz)) if start is None else float(ns(start) % Lz)
    if np.isscalar(rate) and rate == 1.0:
        idx = (int(s0) + np.arange(n)) % Lz
        return z[:, idx]
    rt = np.broadcast_to(np.asarray(rate, float), (n,))
    pos = s0 + np.concatenate([[0.0], np.cumsum(rt[:-1])])
    i0 = np.floor(pos).astype(np.int64)
    fr_ = pos - i0
    a, b = i0 % Lz, (i0 + 1) % Lz
    return z[:, a] * (1 - fr_)[None, :] + z[:, b] * fr_[None, :]


def oneshot(name, rate=1.0, tail=0.0):
    """a whole asset at playback speed `rate` (resampled: < 1 = deeper + longer)"""
    x = asset(name)
    if rate == 1.0:
        y = x
    else:
        n = int(x.shape[1] / rate)
        pos = np.arange(n) * rate
        i0 = np.floor(pos).astype(np.int64)
        fr_ = pos - i0
        i1 = np.minimum(i0 + 1, x.shape[1] - 1)
        y = x[:, i0] * (1 - fr_)[None, :] + x[:, i1] * fr_[None, :]
    if tail:
        y = np.pad(y, ((0, 0), (0, ns(tail))))
    return y


# ================================================================ beds
def macro_air(n, r, wind=None):
    """close ground air at ant height: a soft low breath of wind, a faint hiss, now and then a grain ticking past"""
    w = np.ones(n) if wind is None else wind
    g = (0.7 + 0.3 * smooth_noise(n, r, 0.3)) * w
    out = lp(stereo_noise(n, r, 1.6, 0.25), 900, 1) * 0.5 * g[None, :]
    out += 0.08 * bp(stereo_noise(n, r, 0.5, 0.2), 2500, 9000, 1) * g[None, :]
    gr = texture(n, r, 1.8 * w, [ring(r, 0.004, [r.uniform(3000, 7500)], 0.0008, 0.8) for _ in range(6)], sigma=0.6) * 0.25
    return out + pan(gr, 0.3) * 0.7 + pan(np.roll(gr, ns(0.21)), -0.4) * 0.5


def deep_rumble(n, r, k=None):
    """the giant world far around: a slow deep rumble (traffic heard by an ant), sub + low body, slow swells"""
    kk = np.ones(n) if k is None else k
    sw = 0.65 + 0.35 * smooth_noise(n, r, 0.12)
    out = lp(stereo_noise(n, r, 2.0, 0.5), 140, 2) * 1.0 * (sw * kk)[None, :]
    out += bp(stereo_noise(n, r, 1.2, 0.4), 120, 420, 1) * 0.25 * (sw * kk)[None, :]
    return out


def sand_air(n, r):
    """warm still air over golden dirt: soft breeze + very sparse grain ticks"""
    g = 0.75 + 0.25 * smooth_noise(n, r, 0.2)
    out = lp(stereo_noise(n, r, 1.4, 0.3), 1400, 1) * 0.4 * g[None, :]
    gr = texture(n, r, 2.5, [grain(r, 0.01, 1500, 7000, 0.002) for _ in range(5)], sigma=0.6) * 0.3
    return out + pan(gr, -0.25)


def crater_trickles(n, r, rate=0.5):
    """the crater's own small trickles: now and then a few grains roll down the slope somewhere (stereo)"""
    out = np.zeros((2, n))
    tm = r.uniform(0.2, 1.0)
    while tm < n / SR - 0.5:
        x = sand_trickle(r, r.uniform(0.4, 0.9), r.uniform(0.3, 0.7))
        place(out, pan(x, r.uniform(-0.8, 0.8)) * r.uniform(0.4, 1.0), tm)
        tm += r.exponential(1 / rate) + 0.3
    return out


def air_tone(n, r, f=46.0):
    """the planned 'silence': a low air tone (soft sub hum + darkened air), never empty"""
    t = np.arange(n) / SR
    y = (np.sin(TAU * f * t) + 0.3 * np.sin(TAU * 2 * f * t + 0.7)) * (0.85 + 0.15 * smooth_noise(n, r, 0.3))
    air = lp(stereo_noise(n, r, 1.8, 0.4), 420, 2) * 0.5
    return st(y * 0.35) + air


def train_rumble(n, r, near, speed):
    """the centipede pouring over the slot: a train-like rumble (low body + rail clacks 'ta-dum' at the gait rate);
    near / speed per-sample 0..1"""
    t = np.arange(n) / SR
    k = near * speed
    body = lp(stereo_noise(n, r, 1.6, 0.4), 260, 2) * (k ** 1.2)[None, :]
    mid = bp(stereo_noise(n, r, 1.0, 0.3), 180, 900, 1) * 0.35 * (k ** 1.5)[None, :]
    # rail clacks: pairs (ta-dum) at ~4.6 pairs/s scaled by speed, each a short low knock + metallic chitin tick
    rate = 1.2 + 3.4 * speed
    ph = np.cumsum(rate) / SR
    beats = np.flatnonzero(np.diff(np.floor(ph), prepend=0) > 0)
    y = np.zeros(n)
    for b in beats:
        for dt, a in ((0.0, 1.0), (0.085, 0.75)):
            i = b + ns(dt)
            if i < n:
                kn = lp(r.standard_normal(ns(0.06)), 500, 2) * np.exp(-tt(0.06) / 0.012) * 1.2
                kn += ring(r, 0.06, [r.uniform(1400, 2600), r.uniform(3200, 4800)], 0.006, 0.4) * 0.35
                put1(y, kn * a * k[i], i / SR)
    return body + mid + pan(y, 0.0)


def cold_wind(n, r, w):
    """cold evening wind over the ground: hollow low gusts + a thin high whistle; w per-sample 0..1"""
    g = np.clip(0.55 + 0.45 * smooth_noise(n, r, 0.18), 0, 1.3) * w
    out = band_sweep(n, r, lambda T: 380 * 2 ** (0.8 * np.interp(T, np.arange(n) / SR, smooth_noise(n, r, 0.1))), 1.0, 1.2, 2048)
    out = np.stack([out, np.roll(out, ns(0.013))]) * g[None, :]
    wf = 1450 * (1 + 0.12 * smooth_noise(n, r, 0.2))
    whistle = np.sin(phase(wf)) * 0.035 * g ** 2
    return out + pan(whistle, -0.3) + lp(stereo_noise(n, r, 2.0, 0.5), 200, 2) * 0.5 * g[None, :]


def thermal_hum(n, r):
    """the thermal camera view: a faint sensor hum + soft electronic hiss + slow scan flutter"""
    t = np.arange(n) / SR
    hum = (np.sin(TAU * 120 * t) * 0.3 + np.sin(TAU * 240 * t + 0.3) * 0.12 + np.sin(TAU * 360 * t) * 0.05) * (0.8 + 0.2 * np.sin(TAU * 0.7 * t))
    hiss = bp(colored(n, r, 0.2), 3000, 11000, 1) * 0.12 * (1 + 0.3 * np.sin(TAU * 6.0 * t))
    return widen(hum + hiss, r, 7, 0.6)


def glow_hum(n, r):
    """the warm glow of your body heat: a soft low chorus hum (two detuned sines + warm noise)"""
    t = np.arange(n) / SR
    y = np.sin(TAU * 110 * t) + 0.7 * np.sin(TAU * 110.6 * t + 1.0) + 0.3 * np.sin(TAU * 220.4 * t) + 0.12 * np.sin(TAU * 330 * t)
    y += bp(colored(n, r, 1.0), 200, 900, 1) * 0.15
    return widen(y, r, 13, 0.8)


def bird_chirp(r, kind="robin"):
    """a small far songbird phrase (dawn)"""
    out = np.zeros(ns(1.2))
    tm = 0.0
    for k in range(r.integers(2, 5)):
        d = r.uniform(0.05, 0.12)
        tl = tt(d)
        f0 = r.uniform(2600, 3800) if kind == "robin" else r.uniform(3800, 5200)
        f = f0 * (1 + r.uniform(-0.25, 0.25) * tl / d) * (1 + 0.04 * np.sin(TAU * r.uniform(30, 60) * tl))
        c = np.sin(phase(f)) * np.sin(np.pi * tl / d) ** 1.5
        put1(out, c * r.uniform(0.5, 1.0), tm)
        tm += d + r.uniform(0.03, 0.12)
    return lp(hp(out, 1500), 7000, 1)


def dawn_air(n, r, birds=1.0):
    """the sunrise end card: soft morning air, the last cold crickets far off and a few far birds waking"""
    g = 0.8 + 0.2 * smooth_noise(n, r, 0.2)
    out = lp(stereo_noise(n, r, 1.5, 0.3), 1800, 1) * 0.35 * g[None, :]
    tm = 0.9
    while tm < n / SR - 1.0 and birds > 0:
        place(out, pan(bird_chirp(r, "robin" if r.uniform() < 0.6 else "wren"), r.uniform(-0.8, 0.8)) * r.uniform(0.4, 0.9) * birds, tm)
        tm += r.uniform(0.7, 1.6)
    return out


# ================================================================ steps
def step(r, size=0.0, surface="grit", weight=1.0):
    """one footfall (anchor = heel strike at ~0.004 s). size 1 = a person on a concrete sidewalk, 0 = ant size: every
    frequency x ~5, durations ~/3, so the step becomes a tiny crisp tick + micro scrape. surfaces: concrete, grit,
    sand, leaf, stone"""
    m = 1 + 4.2 * (1 - size)                      # frequency multiplier
    dm = 1.0 / m ** 0.65                          # duration multiplier
    d = 0.32 * dm + 0.03
    n = ns(d)
    t = np.arange(n) / SR
    heel = lp(r.standard_normal(n), 170 * m, 2) * np.exp(-t / (0.022 * dm)) * np.clip(t / 0.003, 0, 1) * 1.3
    heel += np.sin(TAU * r.uniform(70, 95) * m * t) * np.exp(-t / (0.028 * dm)) * 0.55
    e = np.clip((t - 0.004) / (0.006 * dm), 0, 1) * np.exp(-np.maximum(t - 0.01 * dm, 0) / (r.uniform(0.04, 0.07) * dm))
    scuff = bp(colored(n, r, 0.7), min(350 * m, 4000), min(3200 * m, 14000), 1) * e * 0.45
    if surface in ("grit", "concrete", "stone"):
        cr = texture(n, r, (500 + 900 * (1 - size)) * e + 10, [ring(r, 0.004, [r.uniform(1800, 6500) * min(m, 2.2)], 0.0007, 1.0) for _ in range(6)], sigma=0.7) * e
        y = heel * (1.0 if surface != "stone" else 0.8) + scuff * (0.7 if surface == "concrete" else 1.0) + cr * (0.25 if surface == "concrete" else 0.5)
    elif surface == "sand":
        cr = texture(n, r, 1600 * e + 20, [grain(r, 0.003, 600 * min(m, 3), 6000 * min(m, 1.8), 0.0008) for _ in range(5)], sigma=0.6) * e
        y = heel * 0.6 + scuff * 0.5 + cr * 0.6
    else:  # leaf: a soft springy membrane 'tup' + a little rustle
        tup = np.sin(TAU * r.uniform(420, 620) * min(m, 2.0) * t * (1 + 0.3 * np.exp(-t / 0.01))) * np.exp(-t / (0.02 * dm)) * 0.7
        y = heel * 0.35 + tup + scuff * 0.35
    if size < 0.4:
        y = hp(y, 220)
    return fades(y * weight, 0.0008, 0.02)


def scrape(r, dur=0.3, g=1.0, lo=2500, hi=9000):
    """tiny hands / shoes scraping grit (climbing): a rough short scrape with grain ticks"""
    n = ns(dur)
    t = np.arange(n) / SR
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.8 * (0.6 + 0.4 * smooth_noise(n, r, 25.0))
    y = bp(colored(n, r, 0.4), lo, hi, 1) * e * 0.6
    y += texture(n, r, 220 * e + 5, [ring(r, 0.003, [r.uniform(3000, 8000)], 0.0006, 1.0) for _ in range(5)], sigma=0.7) * e * 0.5
    return fades(y * g, 0.003, 0.02)


def pebble_fall(r, drops=4, g=1.0, depth=0.5):
    """a few grains falling into a crack: ticks bouncing off the walls, each darker and later"""
    y = np.zeros(ns(1.4))
    tm, a = 0.0, 1.0
    f0 = r.uniform(3500, 6500)
    for k in range(drops):
        put1(y, ring(r, 0.02, [f0 * r.uniform(0.8, 1.2), f0 * 1.7 * r.uniform(0.9, 1.1)], 0.002, 0.6) * a, tm)
        tm += r.uniform(0.06, 0.16) * (1 + depth)
        a *= r.uniform(0.5, 0.75)
        f0 *= 0.85
    return fades(lp(y, 9000, 1) * g, 0.0005, 0.05)


# ================================================================ shot 1: the shrink, the street, the giant
def shrink_riser(r, dur):
    """the shrink (anchor = the landing at ant size): a rising whoosh (noise band 300 Hz -> 9 kHz) + a pitch-up glide
    (thin bright tone 220 Hz -> 5.2 kHz with a fast flutter), then a tiny high 'pip' as he lands at ant size. Its top
    end climbs above the speech band, so it stays audible while the voice is on top"""
    n = ns(dur + 0.45)
    t = np.arange(n) / SR
    u = np.clip(t / dur, 0, 1)
    env = (u ** 1.6) * (t < dur + 0.02) + (t >= dur + 0.02) * np.exp(-(t - dur - 0.02) / 0.05)
    wh = band_sweep(n, r, lambda T: 300 * (9000 / 300) ** np.clip(T / dur, 0, 1) ** 1.3, 0.7, 0.6)
    f = 220 * (5200 / 220) ** (u ** 1.5) * (1 + 0.012 * np.sin(TAU * 13 * t))
    tone = (np.sin(phase(f)) + 0.25 * np.sin(2 * phase(f) + 0.4)) * u ** 2.2 * (t < dur + 0.03)
    pip = np.sin(TAU * 6200 * t * (1 + 0.15 * np.exp(-(t - dur) / 0.02))) * np.exp(-np.maximum(t - dur, 0) / 0.04) * (t >= dur) * 0.5
    y = wh * env * 1.0 + tone * 0.28 + pip
    return widen(fades(y, 0.05, 0.08), r, 9, 0.8), dur


def world_swell(r, dur):
    """the world swelling around him while he shrinks (anchor = its peak, the landing): a deep growing 'whoom' (sub
    falling 90 -> 38 Hz + a low body that opens up), slowly settling"""
    n = ns(dur + 1.6)
    t = np.arange(n) / SR
    u = np.clip(t / dur, 0, 1)
    env = np.where(t < dur, u ** 2.0, np.exp(-(t - dur) / 0.55))
    env_b = np.where(t < dur, u ** 2.0, np.exp(-(t - dur) / 0.2))           # the audible body settles fast (the word follows)
    sub = np.sin(phase(90 * (38 / 90) ** u)) * env
    body = band_sweep(n, r, lambda T: 600 * (110 / 600) ** np.clip(T / dur, 0, 1), 0.9, 1.4, 2048) * env_b * 1.6
    drive = np.tanh(2.0 * (sub * 0.8 + body * 0.6)) * 0.6          # harmonics so it also reads on a phone
    return widen(fades(sub * 0.7 + body + 0.4 * bp(drive, 120, 900, 1), 0.05, 0.2), r, 13, 0.7), dur


def shoe_swing(r, dur=0.45):
    """the giant sneaker coming down (anchor = the impact): a deep descending air push, rising to the hit"""
    n = ns(dur + 0.05)
    t = np.arange(n) / SR
    u = np.clip(t / dur, 0, 1)
    env = u ** 2.5 * (t < dur) + (t >= dur) * np.exp(-(t - dur) / 0.015)
    y = band_sweep(n, r, lambda T: 520 * (95 / 520) ** np.clip(T / dur, 0, 1), 0.9, 1.3, 2048) * env * 1.4
    y += lp(colored(n, r, 2.0), 120, 2) * env ** 1.5 * 0.8
    return widen(fades(y, 0.02, 0.01), r, 15, 0.8), dur


def giant_stomp(r, power=1.0, rate=0.82):
    """one giant footfall (anchor = impact): the REAL giant_footstep at playback rate `rate` (deeper + slower),
    a saturated low-mid body so it reads on phone speakers, a ground crack and a grit spray"""
    x = oneshot("giant_footstep", rate, tail=0.3)
    on = int(0.022 * SR / rate)
    x = x[:, on:]
    n = x.shape[1]
    t = np.arange(n) / SR
    m = x.mean(0)
    body = np.tanh(3.0 * lp(m, 260, 2) / (np.abs(m).max() + 1e-9)) * np.exp(-t / 0.35)
    body = bp(body, 90, 700, 1) * 0.7 * np.abs(m).max()
    crack = (bp(r.standard_normal(n), 700, 4000, 1) * np.exp(-t / 0.04) * 0.16 + bp(r.standard_normal(n), 200, 1200, 1) * np.exp(-t / 0.12) * 0.2) * np.abs(m).max()
    spray = texture(n, r, 900 * np.exp(-t / 0.25) + 10, [ring(r, 0.006, [r.uniform(1500, 6000)], 0.001, 0.8) for _ in range(6)], sigma=0.7) * np.exp(-t / 0.5) * 0.06 * power * np.abs(m).max()
    return fades(x * power + st(body + crack) * power + pan(spray, 0.1), 0.0005, 0.4)


def debris_rain(r, dur=2.2, g=1.0, density=60.0):
    """after a stomp: grit and dust raining down around the camera (pebble ticks + soft sand patter, thinning)"""
    n = ns(dur)
    t = np.arange(n) / SR
    e = np.clip(t / 0.15, 0, 1) * np.exp(-t / (dur * 0.35))
    out = np.zeros((2, n))
    for ch in range(2):
        pk = texture(n, r, density * e + 2, [ring(r, 0.008, [r.uniform(1800, 7000), r.uniform(3000, 9000)], 0.0012, 0.7) for _ in range(8)], sigma=0.8) * 0.35
        pt = texture(n, r, density * 6 * e + 5, [grain(r, 0.004, 1500, 9000, 0.001) for _ in range(5)], sigma=0.6) * 0.15
        out[ch] = pk + pt
    dust = bp(stereo_noise(n, r, 0.8, 0.4), 1500, 8000, 1) * 0.06 * e[None, :]
    return fades((out + dust) * g, 0.005, 0.2)


def sole_lift(r, dur=0.5):
    """the giant sole peeling off the ground: a deep rubbery 'schlrrp' + grit dropping off the tread"""
    n = ns(dur + 1.2)
    t = np.arange(n) / SR
    u = np.clip(t / dur, 0, 1)
    env = np.sin(np.pi * u) ** 0.8 * (t < dur)
    rate = 18 + 25 * u
    ph = np.cumsum(rate) / SR
    pulses = (np.diff(np.floor(ph), prepend=0) > 0).astype(float) * r.uniform(0.5, 1.0, n)
    peel = (reson(pulses, 140, 6) + 0.6 * reson(pulses, 310, 8) + 0.3 * reson(pulses, 620, 10)) * env * 0.25
    whoom = band_sweep(n, r, lambda T: 120 * (380 / 120) ** np.clip(T / dur, 0, 1), 0.8, 1.4, 2048) * env * 0.8
    drops = np.zeros(n)
    tm = dur * 0.6
    while tm < dur + 1.0:
        put1(drops, ring(r, 0.01, [r.uniform(2000, 6000)], 0.0015, 0.6) * r.uniform(0.2, 0.6), tm)
        tm += r.exponential(0.07)
    return fades(st(peel + whoom) + pan(drops, r.uniform(-0.5, 0.5)) * 0.4, 0.01, 0.2)


def tilt_air(r, dur):
    """the camera tilts up a 600 m tall leg into the sky and back: deep air rising into high thin wind (0..1..0)"""
    n = ns(dur)
    t = np.arange(n) / SR
    u = np.clip(t / dur, 0, 1)
    h = np.sin(np.pi * u) ** 1.2
    low = band_sweep(n, r, lambda T: 140 * 2 ** (2.2 * np.sin(np.pi * np.clip(T / dur, 0, 1))), 1.0, 1.4, 2048)
    high = bp(colored(n, r, 0.6), 1500, 7000, 1) * h ** 2 * 0.35
    whistle = np.sin(phase(700 + 500 * h)) * 0.04 * h ** 2
    return widen(fades(low * (0.4 + 0.6 * h) + high + whistle, 0.2, 0.4), r, 15, 0.9)


def squeak(r, dur=0.42, f0=1250.0, bend=1.25, vowel=("a", "e")):
    """your tiny scream: a thin, high, squeaky 'eee!' (a wordless yell with its pitch and formants ~2.7x up, so it
    sounds like a tiny voice; fundamental ~1.1-1.6 kHz, little body)"""
    pts = [(0.0, f0 * 0.82), (dur * 0.18, f0 * bend), (dur * 0.7, f0 * bend * 0.95), (dur, f0 * 0.72)]
    v = formant_voice(r, dur, pts, [(0.0, vowel[0]), (dur, vowel[1])], breath=0.04, jitter=0.02, tilt=1.35, fscale=2.7, fmax=12000)
    t = np.arange(len(v)) / SR
    v *= 1 + 0.12 * np.sin(TAU * 11.0 * t)                 # nervous fast vibrato
    e = np.clip(t / 0.03, 0, 1) * np.clip((dur - t) / 0.08, 0, 1)
    return fades(hp(v * e, 900, 2), 0.003, 0.02)


# ================================================================ shot 2: the crater
def sand_trickle(r, dur=0.9, g=1.0, density=1.0):
    """a trickle of grains rolling down the sand slope: a soft granular hiss + single grains bouncing, receding"""
    n = ns(dur + 0.3)
    t = np.arange(n) / SR
    e = np.clip(t / 0.06, 0, 1) * np.exp(-t / (dur * 0.6))
    hiss = band_sweep(n, r, lambda T: 4200 * (1800 / 4200) ** np.clip(T / dur, 0, 1), 0.6, 0.5) * e * 0.25
    gr = texture(n, r, 260 * density * e + 4, [grain(r, 0.003, 1500, 9000, 0.0008) for _ in range(6)], sigma=0.7) * e * 0.5
    bnc = texture(n, r, 30 * density * e + 1, [ring(r, 0.006, [r.uniform(2500, 7000)], 0.001, 0.7) for _ in range(5)], sigma=0.6) * e * 0.3
    return fades((hiss + gr + bnc) * g, 0.005, 0.08)


def sand_slide(r, dur=2.2, g=1.0):
    """a whole sheet of sand sliding down to the bottom of the pit: a rising then thinning granular rush (stereo)"""
    n = ns(dur)
    t = np.arange(n) / SR
    u = np.clip(t / dur, 0, 1)
    e = np.clip(t / 0.25, 0, 1) ** 1.5 * (1 - u) ** 1.3
    out = np.zeros((2, n))
    for ch in range(2):
        hiss = band_sweep(n, r, lambda T: 3800 * (1200 / 3800) ** np.clip(T / dur, 0, 1), 0.8, 0.6) * 0.35
        gr = texture(n, r, 1400 * e + 10, [grain(r, 0.003, 1200, 8000, 0.0008) for _ in range(6)], sigma=0.6) * 0.5
        out[ch] = (hiss + gr) * e
    rum = lp(stereo_noise(n, r, 1.5, 0.5), 300, 1) * 0.25 * e[None, :]
    return fades((out + rum) * g, 0.02, 0.2)


def chitin_creak(r, dur, rise, open_):
    """the antlion jaws rising out of the sand: slow stick-slip chitin creaks + sand pouring off them; rise / open =
    per-sample 0..1 progress (creaks follow their speed)"""
    n = ns(dur)
    t = np.arange(n) / SR
    v = np.abs(np.gradient(rise)) * SR + 1.5 * np.abs(np.gradient(open_)) * SR
    v = np.convolve(v, np.ones(ns(0.05)) / ns(0.05), mode="same")
    v = v / (v.max() + 1e-9)
    rate = 25 + 90 * v
    ph = np.cumsum(rate) / SR
    pulses = (np.diff(np.floor(ph), prepend=0) > 0).astype(float) * r.uniform(0.4, 1.0, n) * (v > 0.04)
    cr = (reson(pulses, r.uniform(420, 520), 14) * 1.0 + reson(pulses, r.uniform(950, 1150), 18) * 0.6 + reson(pulses, r.uniform(2300, 2700), 22) * 0.3) * (0.3 + v)
    hiss = band_sweep(n, r, lambda T: 3000 + 1500 * np.interp(T, t, rise), 0.7, 0.4) * (0.15 + 0.6 * v) * 0.4 * np.clip(rise * 4, 0, 1)
    pour = texture(n, r, 600 * v + 40 * np.clip(rise * 4, 0, 1), [grain(r, 0.003, 1500, 8000, 0.0008) for _ in range(5)], sigma=0.6) * 0.35
    return fades(cr * 0.08 + hiss + pour, 0.05, 0.2)


def jaw_click(r, g=1.0, big=1.0):
    """a hard chitin click of the jaws (two hollow knocks close together)"""
    n = ns(0.18)
    y = np.zeros(n)
    for k, dt in enumerate((0.0, r.uniform(0.018, 0.035))):
        put1(y, ring(r, 0.08, [r.uniform(800, 1100) / big, r.uniform(2100, 2700) / big, r.uniform(4200, 5200)], 0.008, 0.5) * (1.0 if k == 0 else 0.6), dt)
    return fades(y * g, 0.0003, 0.04)


def gasp(r, dur=0.25, f0=900.0):
    """a tiny frightened in-breath ('hh!') of a 5 mm person: high, thin, airy"""
    n = ns(dur)
    t = np.arange(n) / SR
    e = np.clip(t / 0.03, 0, 1) * np.exp(-np.maximum(t - 0.05, 0) / 0.06)
    y = band_sweep(n, r, lambda T: 2600 + 2400 * np.clip(T / dur, 0, 1), 0.5, 0.3) * e
    y += formant_voice(r, dur, [(0, f0), (dur, f0 * 1.2)], [(0, "a"), (dur, "e")], 0.3, 0.02, 1.6, 2.6, 9000) * e * 0.25
    return fades(hp(y, 1200), 0.002, 0.03)


def grass_brush(r, dur=0.5, g=1.0):
    """a grass blade sweeping across the lens / brushing past: long fibrous swish with a soft slap in the middle"""
    n = ns(dur)
    t = np.arange(n) / SR
    u = np.clip(t / dur, 0, 1)
    e = np.sin(np.pi * u) ** 1.5
    sw = band_sweep(n, r, lambda T: 900 + 2600 * np.sin(np.pi * np.clip(T / dur, 0, 1)), 0.9, 0.7) * e
    fib = leaves(n, r, 600 * e + 10, 1800, 9000) * e * 0.5
    slap = lp(r.standard_normal(n), 1800, 2) * np.exp(-np.abs(t - dur * 0.5) / 0.012) * 0.5
    return widen(fades((sw + fib + slap) * g, 0.01, 0.05), r, 9, 0.8)


# ================================================================ shot 3: the dew drop
def glass_ring(r, dur=2.2, f0=1760.0, g=1.0):
    """the dew drop as a glass ball: a clear glassy ring (sphere-like inharmonic partials, slow beating), soft attack"""
    n = ns(dur)
    t = np.arange(n) / SR
    y = np.zeros(n)
    for m, a, tau in ((1.0, 1.0, 0.9), (2.32, 0.45, 0.6), (3.86, 0.25, 0.4), (5.12, 0.12, 0.3), (1.003, 0.6, 1.1)):
        y += a * np.sin(TAU * f0 * m * t + r.uniform(0, TAU)) * np.exp(-t / tau)
    att = np.clip(t / 0.03, 0, 1)
    sh = bp(colored(n, r, 0.3), 5000, 12000, 1) * np.exp(-t / 0.3) * 0.08
    return widen(fades((y * att * 0.4 + sh) * g, 0.002, 0.3), r, 9, 0.8)


def water_sip(r, g=1.0):
    """a tiny sip at the drop: a small high 'plip' + a soft bubbly lap (water at this size is thick and slow)"""
    n = ns(0.3)
    t = np.arange(n) / SR
    f = r.uniform(1700, 2300) * (1 + 0.8 * np.exp(-t / 0.012))
    plip = np.sin(phase(f)) * np.exp(-t / 0.025) * 0.6
    lap = np.zeros(n)
    for k in range(r.integers(1, 3)):
        tk = r.uniform(0.04, 0.15)
        tl = tt(0.05)
        fk = r.uniform(900, 1500) * (1 + 0.6 * tl / 0.05)
        put1(lap, np.sin(phase(fk)) * np.exp(-tl / 0.015) * 0.4, tk)
    return fades(hp(plip + lap, 400) * g, 0.001, 0.04)


def water_stretch(r, dur):
    """the drop clinging to his fringe: a slow sticky, gooey stretch (creaky wet strand rising in pitch as it thins)"""
    n = ns(dur)
    t = np.arange(n) / SR
    u = np.clip(t / dur, 0, 1)
    f = 260 * (900 / 260) ** (u ** 1.4)
    vib = 1 + 0.05 * np.sin(TAU * (6 + 10 * u) * t)
    y = np.sin(phase(f * vib)) * 0.5 + 0.3 * np.sin(2 * phase(f * vib) + 0.5)
    y *= 0.6 + 0.4 * np.abs(smooth_noise(n, r, 18.0))
    rate = 30 + 60 * u
    ph = np.cumsum(rate) / SR
    pulses = (np.diff(np.floor(ph), prepend=0) > 0).astype(float) * r.uniform(0.3, 1.0, n)
    crk = reson(pulses, 1400 + 1200 * u.mean(), 10) * 0.25
    e = np.clip(t / 0.15, 0, 1) * (0.5 + 0.5 * u)
    return fades(lp(y * e + crk * e, 5000, 1), 0.05, 0.02)


def strand_snap(r, g=1.0):
    """the water strand snaps: a wet, bright 'plik!' + a tiny splash spray"""
    n = ns(0.35)
    t = np.arange(n) / SR
    f = 2400 * (1 + 1.2 * np.exp(-t / 0.006))
    plik = np.sin(phase(f)) * np.exp(-t / 0.018) * 0.8
    tr = hp(r.standard_normal(n), 2500) * np.exp(-t / 0.002) * 0.5
    spray = texture(n, r, 300 * np.exp(-t / 0.05), [grain(r, 0.004, 2500, 10000, 0.001) for _ in range(4)], sigma=0.6) * 0.3
    return fades((plik + tr + spray) * g, 0.0003, 0.05)


def drop_wobble(r, dur=1.6, f0=330.0, g=1.0):
    """the drop wobbling after the snap: a round glassy 'wub-wub' (a low-mid tone with a decaying 7 Hz wobble) +
    a thin glass shimmer on top"""
    n = ns(dur)
    t = np.arange(n) / SR
    w = np.exp(-t / 0.45)
    f = f0 * (1 + 0.08 * w * np.sin(TAU * 7.2 * t))
    y = (np.sin(phase(f)) + 0.3 * np.sin(2 * phase(f) + 0.3)) * w * (0.75 + 0.25 * np.sin(TAU * 7.2 * t))
    y += glass_ring(r, dur, 2210.0, 0.25).mean(0)
    return widen(fades(y * g, 0.004, 0.2), r, 9, 0.7)


def moss_rustle(r, dur=1.0, g=1.0):
    """pushing through a moss cushion: dense soft fibrous rustle with a damp, spongy low body"""
    n = ns(dur)
    t = np.arange(n) / SR
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.1
    out = np.zeros((2, n))
    for ch in range(2):
        fib = leaves(n, r, 900 * e + 20, 900, 6000) * 0.45
        soft = bp(colored(n, r, 1.0), 250, 2500, 1) * 0.35
        out[ch] = (fib + soft) * e
    squish = lp(r.standard_normal(n), 600, 2) * (0.6 + 0.4 * smooth_noise(n, r, 8)) * e * 0.12
    return fades((out + st(squish)) * g, 0.02, 0.1)


# ================================================================ shot 4: the monster
def cloud_swell(r, dur=2.0):
    """a cloud slides over the sun: a soft low wind swell, a hush (anchor = start)"""
    n = ns(dur)
    t = np.arange(n) / SR
    u = np.clip(t / dur, 0, 1)
    e = np.sin(np.pi * u) ** 1.5
    y = band_sweep(n, r, lambda T: 600 * (180 / 600) ** np.clip(T / dur, 0, 1), 1.0, 1.4, 2048) * e
    return widen(fades(y, 0.1, 0.3), r, 17, 0.9)


def antenna_taste(r, g=1.0):
    """an antenna flicking / tasting the air: a soft airy whisper + two or three tiny dry ticks"""
    n = ns(0.35)
    t = np.arange(n) / SR
    d = r.uniform(0.15, 0.28)
    e = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 2
    wh = band_sweep(n, r, lambda T: 2500 + 3500 * np.sin(np.pi * np.clip(T / d, 0, 1)), 0.6, 0.3) * e * 0.5
    y = wh
    for k in range(r.integers(2, 4)):
        put1(y, ring(r, 0.006, [r.uniform(3500, 7000)], 0.0008, 0.8) * r.uniform(0.3, 0.8), r.uniform(0.01, d))
    return fades(y * g, 0.002, 0.04)


def centi_shuffle(r, n_legs=4, g=1.0):
    """a few centipede legs shifting while it stands: small dry chitin taps in a ripple"""
    y = np.zeros(ns(0.6))
    tm = 0.0
    for k in range(n_legs):
        put1(y, ring(r, 0.02, [r.uniform(1500, 2600), r.uniform(3800, 5600)], 0.0025, 0.6) * r.uniform(0.4, 1.0), tm)
        tm += r.uniform(0.03, 0.07)
    return fades(y * g, 0.0005, 0.05)


def body_slide(r, dur=1.2, g=1.0):
    """the long armoured body sliding out over the ground: a dry chitin scrape with plate ticks"""
    n = ns(dur)
    t = np.arange(n) / SR
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.7
    y = bp(colored(n, r, 0.8), 500, 4000, 1) * e * 0.4 * (0.7 + 0.3 * smooth_noise(n, r, 12))
    y += texture(n, r, 40 * e + 2, [ring(r, 0.01, [r.uniform(1200, 2500), r.uniform(3000, 5000)], 0.0015, 0.5) for _ in range(5)], sigma=0.6) * e * 0.3
    return fades(y * g, 0.02, 0.1)


def fang_click(r, g=1.0):
    """the venom fangs (forcipules) clicking shut: a sharp wet chitin snap with a short hiss"""
    n = ns(0.4)
    t = np.arange(n) / SR
    y = ring(r, 0.4, [r.uniform(1100, 1400), r.uniform(2900, 3400), r.uniform(5200, 6200)], 0.006, 0.8)
    hiss = bp(r.standard_normal(n), 3000, 9000, 1) * np.exp(-t / 0.12) * np.clip(t / 0.01, 0, 1) * 0.25
    return fades((y + hiss) * g, 0.0003, 0.08)


def fang_hiss(r, dur=0.9, g=1.0):
    """a dry menacing hiss of the fangs opening (chitin rasp + air)"""
    n = ns(dur)
    t = np.arange(n) / SR
    e = np.clip(t / 0.08, 0, 1) * np.exp(-np.maximum(t - 0.25, 0) / 0.25)
    y = bp(colored(n, r, 0.3), 2200, 9000, 1) * e * 0.6
    rate = 70 + 40 * np.sin(np.pi * np.clip(t / dur, 0, 1))
    ph = np.cumsum(rate) / SR
    pulses = (np.diff(np.floor(ph), prepend=0) > 0).astype(float) * r.uniform(0.3, 1.0, n)
    y += reson(pulses, 1700, 12) * e * 0.15
    return fades(y * g, 0.005, 0.1)


def dive_whoosh(r, dur=0.3):
    """the hero's head-first dive (anchor = the landing): a short tight whoosh"""
    n = ns(dur + 0.05)
    t = np.arange(n) / SR
    u = np.clip(t / dur, 0, 1)
    e = u ** 2 * (t < dur) + (t >= dur) * np.exp(-(t - dur) / 0.01)
    y = band_sweep(n, r, lambda T: 1800 * (700 / 1800) ** np.clip(T / dur, 0, 1), 0.7, 0.8) * e
    return widen(fades(y, 0.01, 0.01), r, 7, 0.6), dur


def body_land(r, g=1.0):
    """a tiny body landing on stone (the chockstone): a small soft thump + grit spray + cloth"""
    n = ns(0.5)
    t = np.arange(n) / SR
    th = lp(r.standard_normal(n), 900, 2) * np.exp(-t / 0.02) * 1.0 + np.sin(TAU * 420 * t) * np.exp(-t / 0.02) * 0.4
    gr = texture(n, r, 900 * np.exp(-t / 0.08) + 5, [ring(r, 0.004, [r.uniform(3000, 8000)], 0.0007, 0.9) for _ in range(5)], sigma=0.7) * 0.35
    cl = cloth(r, 0.3, 0.4, 1.3)
    return fades(addm(hp(th, 200), gr, cl * 0.5) * g, 0.0005, 0.08)


def slot_drop(r, dur=0.6):
    """the camera drops into the dark slot after him: a soft hollow downward air (anchor = start)"""
    n = ns(dur)
    t = np.arange(n) / SR
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.5
    y = band_sweep(n, r, lambda T: 900 * (260 / 900) ** np.clip(T / dur, 0, 1), 0.8, 1.0) * e
    return widen(fades(y, 0.03, 0.08), r, 11, 0.8)


# ================================================================ shot 5: the cold
def lapse_swirl(r, dur=1.4):
    """the time-lapse dissolve to sunset: a soft swirling air that rises and falls (anchor = start)"""
    n = ns(dur)
    t = np.arange(n) / SR
    u = np.clip(t / dur, 0, 1)
    e = np.sin(np.pi * u) ** 1.6
    a = band_sweep(n, r, lambda T: 500 * 2 ** (2.0 * np.sin(np.pi * np.clip(T / dur, 0, 1))), 0.6, 1.0, 2048)
    b = band_sweep(n, r, lambda T: 1600 * 2 ** (-1.4 * np.sin(np.pi * np.clip(T / dur, 0, 1))), 0.6, 1.0, 2048)
    return fades(np.stack([a * 0.8 + b * 0.4, b * 0.8 + a * 0.4]) * e[None, :], 0.05, 0.2)


def teeth_chatter(r, dur=0.6, g=1.0):
    """tiny teeth chattering: a fast irregular burst (~16 clicks/s) of very small high clicks"""
    n = ns(dur)
    t = np.arange(n) / SR
    y = np.zeros(n)
    tm = 0.0
    f0 = r.uniform(2900, 3700)                              # (below the crickets' 4-10 kHz chirps)
    while tm < dur - 0.02:
        put1(y, ring(r, 0.008, [f0 * r.uniform(0.92, 1.08), f0 * 1.63], 0.0009, 0.7) * r.uniform(0.5, 1.0), tm)
        tm += r.uniform(0.05, 0.075)
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.6
    return fades(hp(y * e, 1500) * g, 0.002, 0.02)


def shiver_cloth(n, r, k):
    """a fine fast tremor in the clothes while he shivers (k per-sample 0..1)"""
    trem = 0.5 + 0.5 * np.sin(TAU * 9.0 * np.arange(n) / SR + 2 * smooth_noise(n, r, 1.0))
    y = bp(colored(n, r, 0.6), 800, 5000, 1) * trem * k * 0.4
    return y


def frosty_breath(r, dur=1.1, amount=1.0):
    """a frosty breath puff: a soft airy exhale with a faint crystalline sparkle (anchor = start)"""
    n = ns(dur)
    t = np.arange(n) / SR
    e = np.clip(t / 0.12, 0, 1) ** 1.5 * np.exp(-np.maximum(t - 0.15, 0) / (0.32 * amount))
    y = band_sweep(n, r, lambda T: 1800 + 800 * np.exp(-T / 0.3), 0.8, 0.6) * e
    sp = texture(n, r, 90 * e + 1, [ring(r, 0.01, [r.uniform(6000, 11000)], 0.002, 0.3) for _ in range(5)], sigma=0.5) * 0.12
    return widen(fades((y + sp) * amount, 0.01, 0.15), r, 9, 0.6)


def ant_feet(n, r, speed):
    """an ant walking: six legs in a tripod gait, tiny dry ticks on grit (rate follows its speed, per-sample)"""
    rate = 4.0 * speed + 0.0
    k = np.clip(speed / 3.0, 0, 1)
    y = texture(n, r, rate * 3.0, [ring(r, 0.004, [r.uniform(4500, 9000)], 0.0006, 0.6) for _ in range(6)], amp=0.4 + 0.6 * k, sigma=0.5)
    y += texture(n, r, rate * 0.8, [grain(r, 0.01, 2500, 9000, 0.002) for _ in range(4)], amp=k, sigma=0.5) * 0.4
    return y


def thermal_switch(r):
    """the thermal camera switching on (anchor = the flash): a soft electronic shift - a quick filtered noise sweep
    down + a falling sine chirp, a gentle low 'bwomm' and a faint digital crackle"""
    n = ns(1.2)
    t = np.arange(n) / SR
    pre = 0.12
    u = t - pre
    sw = band_sweep(n, r, lambda T: 6000 * (400 / 6000) ** np.clip((T - pre + 0.08) / 0.5, 0, 1), 0.6, 0.4) * np.where(u < 0, np.clip(t / pre, 0, 1) ** 2, np.exp(-np.maximum(u, 0) / 0.18)) * 0.6
    ch = np.sin(phase(2400 * (300 / 2400) ** np.clip(u / 0.35, 0, 1))) * np.where(u > 0, np.exp(-u / 0.15), 0) * 0.25
    bw = np.sin(phase(110 * (1 + 0.4 * np.exp(-np.maximum(u, 0) / 0.08)))) * np.where(u > 0, np.clip(u / 0.02, 0, 1) * np.exp(-u / 0.5), 0) * 0.6
    cr = crush(bp(r.standard_normal(n), 2000, 9000, 1), 5, 6) * np.where(u > 0, np.exp(-u / 0.06), 0) * 0.15
    return widen(fades(sw + ch + bw + cr, 0.005, 0.2), r, 9, 0.7), pre


def tag_pop(r, g=1.0, out=False):
    """a scale tag popping in: a light bubbly 'pop' (pitch-down sine blip) + tiny air swish; out = softer reverse"""
    n = ns(0.25)
    t = np.arange(n) / SR
    if not out:
        f = 1300 * (1 + 1.4 * np.exp(-t / 0.012))
        y = np.sin(phase(f)) * np.exp(-t / 0.035) * 0.7 + hp(r.standard_normal(n), 3000) * np.exp(-t / 0.003) * 0.25
        y += band_sweep(n, r, lambda T: 2500 + 3000 * np.clip(T / 0.08, 0, 1), 0.7, 0.6) * np.exp(-t / 0.05) * 0.3
    else:
        f = 900 * (1 + 0.8 * np.clip(t / 0.08, 0, 1))
        e = np.clip(t / 0.06, 0, 1) ** 2 * np.exp(-np.maximum(t - 0.06, 0) / 0.02)
        y = np.sin(phase(f)) * e * 0.35 + band_sweep(n, r, lambda T: 1800 + 2500 * np.clip(T / 0.07, 0, 1), 0.7, 0.6) * e * 0.3
    return widen(fades(y * g, 0.0005, 0.03), r, 5, 0.5)


def sunrise_sting(r):
    """the SUBSCRIBE sunrise sting (anchor = the text pop): a soft rising swish into a warm bright chime chord
    (glassy bell partials on C E G D) with a sparkle tail"""
    pre = 0.35
    n = ns(pre + 3.0)
    t = np.arange(n) / SR
    u = t - pre
    sw = band_sweep(n, r, lambda T: 400 * (5000 / 400) ** np.clip(T / pre, 0, 1), 0.7, 0.8) * np.where(u < 0, (t / pre) ** 2, np.exp(-np.maximum(u, 0) / 0.08)) * 0.5
    ch = np.zeros(n)
    for k, fq in enumerate((1046.5, 1318.5, 1568.0, 2349.3)):
        tk = np.maximum(u - 0.03 * k, 0)
        on = (u >= 0.03 * k)
        ch += (np.sin(TAU * fq * tk) + 0.3 * np.sin(TAU * fq * 2.76 * tk) * np.exp(-tk / 0.3)) * np.exp(-tk / 1.4) * on * 0.3
    sp = texture(n, r, 30 * np.where(u > 0, np.exp(-u / 0.8), 0), [ring(r, 0.05, [r.uniform(5000, 10000)], 0.01, 0.0) for _ in range(6)], sigma=0.5) * 0.15
    return widen(fades(sw + ch + sp, 0.01, 0.4), r, 11, 0.9), pre


# ================================================================ v2: new generators (What If 01 "Ant" v2)
def shrink_fall(r, dur):
    """the shrink (anchor = the landing at ant size): a whoosh falling in pitch (noise band 7 kHz -> 260 Hz) + a
    bright tone gliding DOWN 2.6 kHz -> 150 Hz with a fast flutter, the world opening up under it, ending in a soft
    low 'bwomp' as he lands at ant size. Returns (stereo, anchor)."""
    n = ns(dur + 0.6)
    t = np.arange(n) / SR
    u = np.clip(t / dur, 0, 1)
    env = (0.25 + 0.75 * np.sin(np.pi * np.clip(u * 0.62, 0, 0.5)) ** 1.2) * (t < dur + 0.02) + (t >= dur + 0.02) * np.exp(-(t - dur - 0.02) / 0.07)
    env *= np.clip(t / 0.08, 0, 1)
    wh = band_sweep(n, r, lambda T: 7000 * (260 / 7000) ** np.clip(T / dur, 0, 1) ** 0.9, 0.7, 0.6)
    f = 2600 * (150 / 2600) ** (u ** 0.8) * (1 + 0.015 * np.sin(TAU * 11 * t))
    tone = (np.sin(phase(f)) + 0.3 * np.sin(2 * phase(f) + 0.4)) * (1 - 0.6 * u) * (t < dur + 0.03)
    land = np.sin(phase(95 * (1 + 0.5 * np.exp(-np.maximum(t - dur, 0) / 0.03)))) * np.exp(-np.maximum(t - dur, 0) / 0.12) * (t >= dur) * np.clip((t - dur) / 0.004, 0, 1)
    y = wh * env + tone * 0.22 * env + land * 0.8
    return widen(fades(y, 0.04, 0.1), r, 9, 0.8), dur


def bee_pass(r, dur, p0=-0.8, p1=0.8, f0=210.0):
    """a bee flying past (anchor = start): a buzzing wing tone (~210 Hz, rich harmonics, AM flutter), a soft doppler
    dip in the middle, panned across"""
    n = ns(dur)
    t = np.arange(n) / SR
    u = np.clip(t / dur, 0, 1)
    f = f0 * (1 + 0.06 * np.tanh((0.5 - u) * 6)) * (1 + 0.02 * smooth_noise(n, r, 4.0))
    ph = phase(f)
    y = sum(np.sin(k * ph + r.uniform(0, TAU)) / k ** 1.1 for k in range(1, 14))
    y *= 1 + 0.35 * np.sin(TAU * 31 * t) * smooth_noise(n, r, 2.0)
    y = bp(y, 180, 4000, 1)
    e = np.sin(np.pi * u) ** 1.6
    return fades(pan_t(y * e, p0 + (p1 - p0) * u), 0.05, 0.1)


def far_traffic(n, r, cars=0.22):
    """the giant street far around: deep slow passes of cars / buses heard from the ground (low doppler whooshes) at
    a random rate, over a soft city rumble (stereo)"""
    out = deep_rumble(n, r) * 0.6
    tm = r.uniform(0.3, 1.5)
    while tm < n / SR:
        d = r.uniform(2.5, 4.5)
        m = ns(d)
        tl = np.arange(m) / SR
        u = tl / d
        e = np.exp(-((u - 0.5) / 0.22) ** 2)
        y = band_sweep(m, r, lambda T, d=d: 520 * (140 / 520) ** np.clip(T / d, 0, 1), 0.9, 1.4, 2048) * e
        y = y + np.sin(phase(70 * (1.2 - 0.4 * u))) * e * 0.3
        p0 = float(r.choice([-1, 1]) * r.uniform(0.5, 0.9))
        place(out, pan_t(y, p0 - 2 * p0 * u) * r.uniform(0.5, 1.0), tm)
        tm += r.exponential(1 / cars) + 1.5
    return out


def antenna_taps(r, n_taps=3, g=1.0, gap=(0.07, 0.13)):
    """an ant's antennae tapping (on a hand, a head): soft tiny taps (a dry tick + a little skin thump) + a whisper"""
    y = np.zeros(ns(0.12 + n_taps * gap[1] + 0.2))
    tm = 0.005
    for k in range(n_taps):
        tl = tt(0.03)
        tap = ring(r, 0.03, [r.uniform(2600, 4200), r.uniform(5200, 7600)], 0.0018, 0.6) * 0.6
        tap = tap + lp(r.standard_normal(len(tl)), 1400, 2) * np.exp(-tl / 0.004) * 0.5
        put1(y, tap * r.uniform(0.6, 1.0), tm)
        tm += r.uniform(*gap)
    wl = len(y)
    tl = np.arange(wl) / SR
    y += band_sweep(wl, r, lambda T: 3500 + 1500 * np.sin(np.pi * np.clip(T / (wl / SR), 0, 1)), 0.6, 0.3) * np.sin(np.pi * np.clip(tl / (wl / SR), 0, 1)) ** 2 * 0.12
    return fades(y * g, 0.001, 0.04)


def tiny_laugh(r, n_syl=4, f0=1150.0, g=1.0):
    """a tiny person's delighted giggle ('he-he-he-ha'): short pitched breathy bursts (formants x2.6 up)"""
    rate = 7.0
    dur = n_syl / rate + 0.12
    pts = [(0.0, f0 * 1.15), (dur * 0.5, f0), (dur, f0 * 0.85)]
    v = formant_voice(r, dur, pts, [(0.0, "e"), (dur * 0.7, "e"), (dur, "a")], breath=0.18, jitter=0.02, tilt=1.4, fscale=2.6, fmax=12000)
    t = np.arange(len(v)) / SR
    gate = np.clip(np.sin(np.pi * ((t * rate) % 1.0)) * 1.4, 0, 1) ** 1.5 * (t < n_syl / rate)
    gate *= np.exp(-t / (dur * 1.2))
    return fades(hp(v * gate, 800, 2) * g, 0.003, 0.03)


def tiny_exhale(r, dur=0.5, g=1.0, f=2200.0):
    """a tiny relieved exhale / 'phew' (soft airy breath, high and small)"""
    n = ns(dur)
    t = np.arange(n) / SR
    e = np.clip(t / 0.05, 0, 1) * np.exp(-np.maximum(t - 0.08, 0) / (dur * 0.35))
    y = band_sweep(n, r, lambda T: f * (1 - 0.35 * np.clip(T / dur, 0, 1)), 0.6, 0.3) * e
    return fades(hp(y, 900) * g, 0.004, 0.05)


def tiny_voice(r, dur, f0, vowels=("a", "o"), bend=0.9, g=1.0, breath=0.12):
    """a tiny wordless vocalisation (a yelp, a stretch, a sleepy murmur): formant voice pitched x2.6"""
    pts = [(0.0, f0 * 0.9), (dur * 0.25, f0), (dur, f0 * bend)]
    v = formant_voice(r, dur, pts, [(0.0, vowels[0]), (dur, vowels[1])], breath=breath, jitter=0.02, tilt=1.4, fscale=2.6, fmax=12000)
    t = np.arange(len(v)) / SR
    e = np.clip(t / 0.03, 0, 1) * np.clip((dur - t) / 0.08, 0, 1)
    return fades(hp(v * e, 700, 2) * g, 0.003, 0.02)


def yawn(r, dur=0.9, f0=900.0, g=1.0):
    """a tiny yawn: an airy rising 'aaah' that opens up and sighs down, breathy, small and high"""
    pts = [(0.0, f0 * 0.85), (dur * 0.35, f0 * 1.25), (dur * 0.7, f0 * 1.05), (dur, f0 * 0.7)]
    v = formant_voice(r, dur, pts, [(0.0, "o"), (dur * 0.3, "a"), (dur * 0.75, "a"), (dur, "u")], breath=0.45, jitter=0.015, tilt=1.6, fscale=2.4, fmax=11000)
    t = np.arange(len(v)) / SR
    e = np.clip(t / 0.12, 0, 1) ** 1.5 * np.clip((dur - t) / 0.25, 0, 1)
    air = band_sweep(len(v), r, lambda T: 1800 + 900 * np.sin(np.pi * np.clip(T / dur, 0, 1)), 0.7, 0.3) * e * 0.25
    return fades(hp(v * e * 0.8 + air, 500, 2) * g, 0.01, 0.06)


def snore(r, g=1.0):
    """a tiny sleepy snore: a soft buzzy inhale and a whistly exhale (small, high)"""
    n = ns(1.3)
    t = np.arange(n) / SR
    ein = np.sin(np.pi * np.clip(t / 0.55, 0, 1)) ** 1.5 * (t < 0.55)
    buzz = np.sin(phase(np.full(n, 95.0))) * (1 + np.sin(TAU * 38 * t)) * 0.5
    inh = (bp(colored(n, r, 0.6), 1200, 4500, 1) * 0.5 + bp(buzz, 300, 2500, 1) * 0.25) * ein
    eout = np.sin(np.pi * np.clip((t - 0.65) / 0.55, 0, 1)) ** 2 * (t > 0.65)
    wh = band_sweep(n, r, lambda T: 2600 - 600 * np.clip((T - 0.65) / 0.55, 0, 1), 0.35, 0.2) * eout * 0.6
    return fades(hp(inh + wh, 600) * g, 0.01, 0.05)


def lip_smack(r, g=1.0):
    """a tiny lip lick / smack: a wet click pair and a soft tongue slurp"""
    n = ns(0.3)
    t = np.arange(n) / SR
    y = np.zeros(n)
    for dt, a in ((0.0, 1.0), (r.uniform(0.09, 0.13), 0.7)):
        put1(y, ring(r, 0.02, [r.uniform(2200, 3000), r.uniform(4500, 6000)], 0.0015, 0.8) * a, dt)
    y += band_sweep(n, r, lambda T: 1500 + 1500 * np.clip(T / 0.2, 0, 1), 0.5, 0.3) * np.sin(np.pi * np.clip(t / 0.2, 0, 1)) ** 2 * 0.3
    return fades(hp(y, 900) * g, 0.001, 0.03)


def metal_hum(r, dur=2.2, f0=118.0, g=1.0):
    """the coin as a wall: a deep soft metallic resonance swelling in (as if the huge coin hums in the wind)"""
    n = ns(dur)
    t = np.arange(n) / SR
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.4
    y = sum(a * np.sin(TAU * f0 * m * t + r.uniform(0, TAU)) for m, a in ((1.0, 1.0), (2.76, 0.5), (5.40, 0.25), (8.93, 0.12), (1.004, 0.6)))
    y = y * (0.7 + 0.3 * np.sin(TAU * 0.9 * t))
    return widen(fades(y * e * g, 0.1, 0.3), r, 13, 0.8)


# ---------------------------------------------------------------- the dog (giant, in slow motion)
def jingle(r, n_hits=4, slow=1.0, g=1.0, spread=0.12):
    """collar tags clinking: inharmonic metal rings at random small intervals; slow < 1 = slow motion (deeper, longer)"""
    dur = n_hits * spread / slow + 0.8 / slow
    y = np.zeros(ns(dur))
    tm = 0.0
    for k in range(n_hits):
        f = r.uniform(2400, 3600) * slow ** 0.6
        put1(y, ring(r, 0.5 / slow, [f, f * 1.47, f * 2.31, f * 3.06], 0.05 / slow, 0.3) * r.uniform(0.5, 1.0), tm)
        tm += r.uniform(0.3, 1.0) * spread / slow
    return fades(hp(y, 700) * g, 0.0005, 0.05)


def dog_sniff(r, n_sniffs=3, slow=0.55, g=1.0):
    """the giant dog's nose sniffing at him: quick nasal inhales (air rushing toward the nose, a nostril flutter);
    slow < 1 = slow motion (deeper, longer). Anchor = start"""
    per = 0.22 / slow
    dur = n_sniffs * per + 0.5
    n = ns(dur)
    y = np.zeros(n)
    for k in range(n_sniffs):
        m = ns(per * 0.85)
        tl = np.arange(m) / SR
        u = tl / (per * 0.85)
        e = np.clip(u / 0.15, 0, 1) * (1 - u) ** 1.2
        x = band_sweep(m, r, lambda T: (700 + 1500 * np.clip(T / (per * 0.85), 0, 1)) * slow ** 0.5, 0.8, 0.4) * e
        x = x + reson(r.standard_normal(m), 420 * slow ** 0.5, 6) * e * 0.08 * (1 + np.sin(TAU * 55 * slow * tl))
        put1(y, x * r.uniform(0.7, 1.0), k * per)
    tn = np.arange(n) / SR
    rush = band_sweep(n, r, lambda T: 300 * slow ** 0.3 + 200 * np.sin(np.pi * np.clip(T / dur, 0, 1)), 1.0, 1.2, 2048) * np.sin(np.pi * np.clip(tn / dur, 0, 1)) * 0.5
    return widen(fades((y + rush) * g, 0.01, 0.1), r, 11, 0.6)


def ear_flap(r, slow=0.5, g=1.0):
    """the dog pricking up its ears: two soft floppy flaps (leathery 'flup-flup') in slow motion"""
    n = ns(0.9 / slow)
    y = np.zeros(n)
    for k, dt in enumerate((0.0, r.uniform(0.05, 0.09) / slow)):
        m = ns(0.12 / slow)
        tl = np.arange(m) / SR
        e = np.clip(tl / (0.008 / slow), 0, 1) * np.exp(-tl / (0.03 / slow))
        x = (reson(r.standard_normal(m), 260 * slow ** 0.4, 3) * 0.5 + bp(r.standard_normal(m), 500, 3000, 1) * 0.3) * e
        put1(y, x * (1.0 if k == 0 else 0.7), dt)
    return fades(y * g, 0.002, 0.06)


def paw_step(r, g=1.0, slow=0.5):
    """a giant padded paw coming down (slow motion): a deep soft thump + a little grit"""
    n = ns(1.2)
    t = np.arange(n) / SR
    th = lp(r.standard_normal(n), 220, 2) * np.exp(-t / (0.05 / slow)) * np.clip(t / 0.01, 0, 1)
    th = th + np.sin(phase(58 * (1 + 0.4 * np.exp(-t / 0.05)))) * np.exp(-t / (0.12 / slow)) * 0.7
    gr = texture(n, r, 300 * np.exp(-t / 0.2) + 2, [ring(r, 0.006, [r.uniform(1500, 5000)], 0.001, 0.8) for _ in range(5)], sigma=0.7) * 0.08
    return fades(st(th) + pan(gr, r.uniform(-0.4, 0.4)), 0.001, 0.2) * g


def leash_tug(r, g=1.0):
    """the leash pulled taut and the dog tugged away: a leather stretch creak, a taut 'thwip', the collar jerking"""
    n = ns(1.2)
    t = np.arange(n) / SR
    d = 0.22
    v = np.clip(t / d, 0, 1)
    rate = 60 + 160 * v
    ph = np.cumsum(rate) / SR
    pulses = (np.diff(np.floor(ph), prepend=0) > 0).astype(float) * r.uniform(0.4, 1.0, n) * (t < d)
    creak = (reson(pulses, 380, 12) + 0.6 * reson(pulses, 900, 14) + 0.3 * reson(pulses, 1900, 16)) * 0.15
    thwip = band_sweep(n, r, lambda T: 600 + 3500 * np.clip((T - d) / 0.06, 0, 1), 0.5, 0.4) * np.exp(-np.maximum(t - d, 0) / 0.05) * (t >= d - 0.01) * 0.6
    thump = lp(r.standard_normal(n), 300, 2) * np.exp(-np.maximum(t - d, 0) / 0.04) * (t >= d) * 0.6
    j = np.zeros(n)
    put1(j, jingle(r, 5, 0.7, 1.0, 0.05), d)
    return fades(creak + thwip + thump + j * 0.7, 0.002, 0.1) * g


def thunder(r, dur=4.0, g=1.0):
    """far rolling thunder over the grey sky: a dark brown rumble with a slow crackling roll (anchor = start)"""
    n = ns(dur)
    t = np.arange(n) / SR
    e = np.clip(t / 0.35, 0, 1) ** 1.2 * np.exp(-np.maximum(t - 0.6, 0) / (dur * 0.33))
    roll = 0.55 + 0.45 * np.abs(smooth_noise(n, r, 3.0))
    y = lp(stereo_noise(n, r, 2.0, 0.6), 180, 2) * (e * roll)[None, :]
    y = y + lp(bp(stereo_noise(n, r, 1.2, 0.5), 150, 900, 1), 700, 1) * (e * roll ** 2 * 0.35)[None, :]
    return fades(y * g, 0.05, 0.6)


# ---------------------------------------------------------------- rain at ant scale
def drop_fall(r, dur, big=1.0):
    """a giant raindrop falling (anchor = the impact): air tearing past a water balloon - a low wobbling 'whooo'
    descending + a hiss rising to the hit. Returns (stereo, anchor)."""
    n = ns(dur + 0.03)
    t = np.arange(n) / SR
    u = np.clip(t / dur, 0, 1)
    e = u ** 2.2 * (t < dur)
    y = band_sweep(n, r, lambda T: (1400 - 900 * np.clip(T / dur, 0, 1)) / big, 0.8, 0.9) * e
    f = 240 / big * (1 - 0.35 * u) * (1 + 0.05 * np.sin(TAU * 7 * t))
    y = y + np.sin(phase(f)) * e ** 1.3 * 0.25
    return widen(fades(y, 0.05, 0.01), r, 9, 0.6), dur


def drop_impact(r, size=1.0, near=1.0, slow=1.0):
    """a raindrop bigger than him hitting the ground in slow motion (anchor = the hit): a deep 'thoom' (sub + low
    body), a splash crown bursting up (bright splash noise + bubbly 'blop' resonances), then the falling spray
    pattering down; size 0.3..1.4, near 0..1 (far = darker, no spray detail), slow < 1 = more slow-motion"""
    L = (1.4 + 1.0 * size) / slow
    n = ns(L)
    t = np.arange(n) / SR
    f0 = 62 / (0.7 + 0.5 * size)
    sub = np.sin(phase(f0 * (1 + 0.8 * np.exp(-t / 0.04)))) * np.exp(-t / (0.16 * size / slow + 0.05)) * np.clip(t / 0.003, 0, 1)
    body = lp(r.standard_normal(n), 420, 2) * np.exp(-t / (0.05 * size / slow + 0.02)) * 0.9
    tc = 0.02
    crown = band_sweep(n, r, lambda T: 5000 - 3000 * np.clip(T / (0.5 / slow), 0, 1), 0.9, 0.5) * np.clip((t - tc) / 0.03, 0, 1) * np.exp(-np.maximum(t - tc, 0) / (0.18 * size / slow + 0.05)) * 0.7
    blops = np.zeros(n)
    for k in range(int(2 + 3 * size)):
        tk = r.uniform(0.03, 0.35) / slow
        m = ns(0.08 / slow)
        tl = np.arange(m) / SR
        fk = r.uniform(350, 900) / (0.6 + 0.5 * size) * (1 + 0.9 * tl / (0.08 / slow))
        put1(blops, np.sin(phase(fk)) * np.exp(-tl / (0.02 / slow)) * r.uniform(0.3, 0.8), tk)
    spray = texture(n, r, (500 * size) * np.exp(-np.maximum(t - 0.25 / slow, 0) / (0.4 / slow)) * np.clip((t - 0.15 / slow) / 0.1, 0, 1) + 1,
                    [grain(r, 0.008, 1500, 9000, 0.002) for _ in range(6)], sigma=0.7) * 0.35 * near
    patter = texture(n, r, 60 * size * np.exp(-np.maximum(t - 0.4 / slow, 0) / (0.5 / slow)) * (t > 0.3 / slow) + 0.5,
                     [ring(r, 0.04, [r.uniform(500, 1400)], 0.008, 0.6) for _ in range(6)], sigma=0.6) * 0.3 * near
    y = sub * 1.0 + body + crown * (0.4 + 0.6 * near) + blops * 0.4 + spray + patter
    y = np.tanh(1.3 * y) / 1.3
    if near < 0.6:
        y = lp(y, 900 + 5000 * near, 1)
    return widen(fades(y, 0.0005, 0.3), r, 9, 0.6)


def leaf_drum(r, g=1.0, big=1.0):
    """a raindrop drumming on the curled dry leaf over him: a papery membrane 'dum' (low-mid resonant thud), the
    leaf crackling, a splatter off it"""
    n = ns(0.9)
    t = np.arange(n) / SR
    f = r.uniform(130, 170) / big ** 0.4
    dm = np.sin(phase(f * (1 + 0.25 * np.exp(-t / 0.02)))) * np.exp(-t / (0.07 * big)) + 0.5 * np.sin(phase(2.3 * f)) * np.exp(-t / 0.04)
    hit = lp(r.standard_normal(n), 1500, 2) * np.exp(-t / 0.008) * 0.8
    crk = leaves(n, r, 900 * np.exp(-t / 0.06) + 5, 1500, 7000, crunch=0.5) * 0.25
    spl = texture(n, r, 300 * big * np.exp(-t / 0.15) * np.clip((t - 0.02) / 0.02, 0, 1), [grain(r, 0.006, 2000, 9000, 0.0015) for _ in range(5)], sigma=0.6) * 0.3
    return fades((dm * 0.9 + hit + crk + spl) * g, 0.0005, 0.15)


def rain_wash(n, r, dens):
    """the rain all around at ant scale (dens per-sample 0..1): a steady wash of far drops (dark thudding texture +
    splash hiss), stereo"""
    out = np.zeros((2, n))
    kern_t = [lp(r.standard_normal(ns(0.18)), 300, 2) * np.exp(-tt(0.18) / 0.04) for _ in range(5)]
    kern_s = [grain(r, 0.05, 1200, 7000, 0.015) for _ in range(6)]
    for ch in range(2):
        out[ch] = texture(n, r, 2 + 90 * dens, kern_t, sigma=0.6) * 0.5 + texture(n, r, 5 + 220 * dens, kern_s, sigma=0.6) * 0.2
    out += bp(stereo_noise(n, r, 0.8, 0.3), 1500, 9000, 1) * (0.03 + 0.12 * dens)[None, :]
    out += lp(stereo_noise(n, r, 1.8, 0.5), 250, 2) * (0.1 + 0.35 * dens)[None, :]
    return out


def puddle_fill(n, r, k):
    """puddles filling around him (k per-sample 0..1): trickling water, small bubbly gurgles, a soft flow"""
    out = np.zeros((2, n))
    tm = 0.05
    while tm < n / SR - 0.1:
        i = min(n - 1, ns(tm))
        if k[i] > 0.02:
            m = ns(0.06)
            tl = np.arange(m) / SR
            fk = r.uniform(380, 1300) * (1 + r.uniform(0.4, 1.2) * tl / 0.06)
            x = np.sin(phase(fk)) * np.exp(-tl / 0.015) * r.uniform(0.3, 1.0) * k[i]
            place(out, pan(x, r.uniform(-0.8, 0.8)), tm)
        tm += r.exponential(1 / (3 + 14 * k[min(n - 1, ns(tm))]))
    out += bp(stereo_noise(n, r, 0.9, 0.3), 400, 3000, 1) * (0.12 * k)[None, :]
    return out


def wet_step(r, g=1.0):
    """a tiny running footstep through wet ground: a soft slap + a little splash"""
    n = ns(0.25)
    t = np.arange(n) / SR
    slap = lp(r.standard_normal(n), 2500, 2) * np.exp(-t / 0.006) * 0.8
    spl = texture(n, r, 900 * np.exp(-t / 0.04), [grain(r, 0.005, 2500, 10000, 0.0012) for _ in range(5)], sigma=0.6) * 0.5
    blop = np.sin(phase(r.uniform(900, 1500) * (1 + 0.8 * t / 0.05))) * np.exp(-t / 0.02) * 0.25
    return fades(hp(slap + spl + blop, 300) * g, 0.0005, 0.03)


def body_splat(r, g=1.0):
    """he is knocked onto his seat in the wet: a small soft thump, a splash, cloth"""
    n = ns(0.7)
    t = np.arange(n) / SR
    th = lp(r.standard_normal(n), 800, 2) * np.exp(-t / 0.025) + np.sin(TAU * 310 * t) * np.exp(-t / 0.03) * 0.4
    spl = texture(n, r, 1400 * np.exp(-t / 0.06), [grain(r, 0.006, 2000, 10000, 0.0015) for _ in range(5)], sigma=0.6) * 0.5
    return fades(addm(hp(th + spl, 180), cloth(r, 0.35, 0.5, 1.4) * 0.6) * g, 0.0005, 0.1)


def belly_slide(r, dur=0.45, g=1.0):
    """the dive ends sliding on his belly over wet dirt: a squelchy friction rush + a little water spray"""
    n = ns(dur + 0.2)
    t = np.arange(n) / SR
    e = np.clip(t / 0.02, 0, 1) * np.clip((dur - t) / (dur * 0.6), 0, 1)
    y = band_sweep(n, r, lambda T: 2600 - 1200 * np.clip(T / dur, 0, 1), 0.7, 0.4) * e * 0.5
    sq = reson((r.random(n) < 120 / SR).astype(float), 700, 8) * e * 0.4
    spr = texture(n, r, 500 * e + 2, [grain(r, 0.005, 2500, 10000, 0.0012) for _ in range(5)], sigma=0.6) * 0.3
    return fades(hp(y + sq + spr, 300) * g, 0.002, 0.08)


def water_pass(r, dur=0.6, into=True):
    """the camera going into (or coming out of) water: a muffled whoosh with a bubbly 'bloop' - into = darkening
    (lowpass closing), out = opening; anchor = the surface. Returns (stereo, anchor)."""
    n = ns(dur * 2)
    t = np.arange(n) / SR
    u = np.clip(t / (2 * dur), 0, 1)
    e = np.sin(np.pi * u) ** 1.3
    if into:
        fc = lambda T: 3500 * (300 / 3500) ** np.clip(T / (2 * dur), 0, 1)
    else:
        fc = lambda T: 300 * (3500 / 300) ** np.clip(T / (2 * dur), 0, 1)
    y = band_sweep(n, r, fc, 0.9, 1.0, 2048) * e
    bl = np.zeros(n)
    for k in range(5):
        tk = dur + r.uniform(-0.15, 0.25)
        m = ns(0.07)
        tl = np.arange(m) / SR
        put1(bl, np.sin(phase(r.uniform(250, 700) * (1 + tl / 0.07))) * np.exp(-tl / 0.02) * r.uniform(0.3, 0.8), tk)
    sub = np.sin(TAU * 55 * t) * np.exp(-np.abs(t - dur) / 0.15) * 0.4
    return widen(fades(y + bl * 0.5 + sub, 0.02, 0.1), r, 11, 0.8), dur


def water_touch(r, g=1.0):
    """a fingertip touching the big drop: a soft wet 'plip' with a tiny surface-tension squeak"""
    n = ns(0.3)
    t = np.arange(n) / SR
    f = r.uniform(1300, 1700) * (1 + 0.5 * np.exp(-t / 0.01))
    y = np.sin(phase(f)) * np.exp(-t / 0.03) * 0.6 + hp(r.standard_normal(n), 3000) * np.exp(-t / 0.003) * 0.2
    return fades(y * g, 0.0005, 0.04)


def blob_pull(r, dur=0.4, g=1.0):
    """a ball of water coming away with his hand: a gloopy suction 'shlup' (resonant tone rising, a wet pop)"""
    n = ns(dur + 0.2)
    t = np.arange(n) / SR
    u = np.clip(t / dur, 0, 1)
    f = 380 * (1300 / 380) ** u ** 1.3
    y = np.sin(phase(f)) * np.sin(np.pi * u) ** 0.8 * (t < dur) * 0.5
    y = y * (0.6 + 0.4 * np.abs(smooth_noise(n, r, 25.0)))
    pop = np.sin(phase(2200 * (1 + np.exp(-np.maximum(t - dur, 0) / 0.006)))) * np.exp(-np.maximum(t - dur, 0) / 0.02) * (t >= dur) * 0.5
    return fades(lp(y + pop, 6000, 1) * g, 0.01, 0.05)


def blob_shake(r, n_shakes=6, rate=7.0, g=1.0):
    """shaking the hand: quick air flicks + the blob of water wobbling and sloshing but staying on"""
    dur = n_shakes / rate + 0.5
    n = ns(dur)
    y = np.zeros(n)
    for k in range(n_shakes):
        m = ns(0.12)
        tl = np.arange(m) / SR
        fl = band_sweep(m, r, lambda T: 900 + 2500 * np.sin(np.pi * np.clip(T / 0.12, 0, 1)), 0.6, 0.6) * np.sin(np.pi * tl / 0.12) ** 2 * 0.5
        f = r.uniform(330, 470) * (1 + 0.15 * np.sin(TAU * 18 * tl))
        sl = np.sin(phase(f)) * np.exp(-tl / 0.04) * 0.5
        put1(y, fl + sl, k / rate)
    return fades(y * g, 0.005, 0.1)


def antenna_unstick(r, dur=1.4, g=1.0):
    """the ant's antenna stuck in a little drop: a thin sticky strain (creaky rising squeak), then a jerk free with a
    tiny wet 'plik' at the end (anchor = start; the pop at dur)"""
    n = ns(dur + 0.4)
    t = np.arange(n) / SR
    u = np.clip(t / dur, 0, 1)
    rate = 20 + 50 * u
    ph = np.cumsum(rate) / SR
    pulses = (np.diff(np.floor(ph), prepend=0) > 0).astype(float) * r.uniform(0.3, 1.0, n) * (t < dur)
    cr = reson(pulses, 3200, 14) * 0.2 * (0.3 + 0.7 * u)
    tone = np.sin(phase(1400 * (2600 / 1400) ** u)) * 0.05 * u * (t < dur)
    y = cr + tone
    put1(y, strand_snap(r, 0.5) * 0.8, dur)
    return fades(y * g, 0.02, 0.05)


def blade_grab(r, g=1.0):
    """he grabs a grass blade: a fibrous squeaky bend + a rustle running up the blade"""
    n = ns(0.8)
    t = np.arange(n) / SR
    e = np.clip(t / 0.01, 0, 1) * np.exp(-t / 0.25)
    rate = 90 + 60 * np.exp(-t / 0.1)
    ph = np.cumsum(rate) / SR
    pulses = (np.diff(np.floor(ph), prepend=0) > 0).astype(float) * r.uniform(0.3, 1.0, n)
    sq = (reson(pulses, 1100, 10) + 0.5 * reson(pulses, 2600, 12)) * e * 0.15
    ru = leaves(n, r, 700 * e + 5, 1500, 8000) * e * 0.6
    slap = lp(r.standard_normal(n), 2000, 2) * np.exp(-t / 0.006) * 0.5
    return fades(sq + ru + slap, 0.0005, 0.08) * g


def foot_gloop(r, g=1.0):
    """his foot sliding into the drop: a wet slip squeak + a deep gooey 'gloop' as the water swallows it"""
    n = ns(0.9)
    t = np.arange(n) / SR
    slip = band_sweep(n, r, lambda T: 1800 + 1600 * np.clip(T / 0.12, 0, 1), 0.4, 0.3) * np.sin(np.pi * np.clip(t / 0.14, 0, 1)) ** 2 * 0.4
    tg = 0.1
    f = 210 * (1 + 1.2 * np.exp(-np.maximum(t - tg, 0) / 0.05))
    gl = np.sin(phase(f)) * np.exp(-np.maximum(t - tg, 0) / 0.12) * (t >= tg) * 0.8
    gl = gl + np.sin(phase(f * 2.1)) * np.exp(-np.maximum(t - tg, 0) / 0.06) * (t >= tg) * 0.3
    return fades(slip + gl, 0.002, 0.1) * g


def windmill(r, dur=0.6, rate=3.4, g=1.0):
    """arms windmilling: fast swishing cloth whooshes"""
    n = ns(dur)
    t = np.arange(n) / SR
    e = (0.5 + 0.5 * np.sin(TAU * rate * t)) ** 2 * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.5
    y = band_sweep(n, r, lambda T: 1200 + 1600 * (0.5 + 0.5 * np.sin(TAU * rate * T)), 0.7, 0.6) * e
    return widen(fades(y * g, 0.01, 0.05), r, 7, 0.7)


# ---------------------------------------------------------------- the centipede
def leg_clatter(n, r, rate, amp=None):
    """many chitin legs stepping (rate per-sample = steps / s; amp per-sample): dry hard clicks with a hollow knock"""
    kers = []
    for _ in range(8):
        k = ring(r, 0.03, [r.uniform(900, 1600), r.uniform(2400, 3600), r.uniform(4800, 6500)], 0.003, 0.7)
        k[:ns(0.012)] += lp(r.standard_normal(ns(0.012)), 900, 2) * np.exp(-tt(0.012) / 0.003) * 0.6
        kers.append(k)
    y = texture(n, r, rate, kers, amp=amp, sigma=0.45)
    y = y + texture(n, r, np.asarray(rate) * 1.5, [grain(r, 0.004, 2500, 9000, 0.001) for _ in range(4)], amp=amp, sigma=0.5) * 0.15
    return y


def bolt_whoosh(r, dur=0.9):
    """the 500 km/h bolt (anchor = the launch): a huge fast doppler pass - a roaring noise band sweeping high -> low,
    a tonal 'neeeoww' drop, a sub push, then the wake"""
    n = ns(dur + 0.8)
    t = np.arange(n) / SR
    u = np.clip(t / dur, 0, 1)
    e = np.clip(t / 0.04, 0, 1) * np.exp(-np.maximum(t - 0.12, 0) / (dur * 0.5))
    y = band_sweep(n, r, lambda T: 6500 * (220 / 6500) ** np.clip(T / dur, 0, 1) ** 0.7, 0.9, 0.5) * e * 1.2
    f = 900 * (160 / 900) ** u ** 0.6
    y = y + np.sin(phase(f)) * e * 0.18
    y = y + lp(colored(n, r, 2.0), 110, 2) * np.exp(-t / 0.25) * np.clip(t / 0.02, 0, 1) * 0.9
    p = np.clip(-0.2 + 1.4 * u, -1, 1)
    return fades(pan_t(y, p), 0.003, 0.2)


def dust_blast(r, dur=1.8, g=1.0):
    """a dust cloud blown over him: a gritty hiss burst rolling and settling, grains spraying, a low gust"""
    n = ns(dur)
    t = np.arange(n) / SR
    e = np.clip(t / 0.06, 0, 1) * np.exp(-t / (dur * 0.35))
    out = np.zeros((2, n))
    for ch in range(2):
        hiss = band_sweep(n, r, lambda T: 3500 * (1200 / 3500) ** np.clip(T / dur, 0, 1), 1.0, 0.6) * 0.45
        gr = texture(n, r, 1600 * e + 10, [grain(r, 0.003, 1500, 9000, 0.0008) for _ in range(6)], sigma=0.6) * 0.45
        out[ch] = (hiss + gr) * e
    out += lp(stereo_noise(n, r, 1.8, 0.5), 200, 2) * 0.6 * (e ** 0.7)[None, :]
    return fades(out * g, 0.003, 0.2)


def wind_gust(r, dur=1.6, g=1.0, lo=250, hi=1100):
    """a gust of wind (the long body passing like a bus: the air it pushes ruffles his hair)"""
    n = ns(dur)
    t = np.arange(n) / SR
    u = np.clip(t / dur, 0, 1)
    e = np.sin(np.pi * u) ** 1.3 * (0.75 + 0.25 * smooth_noise(n, r, 4.0))
    y = band_sweep(n, r, lambda T: lo + (hi - lo) * np.sin(np.pi * np.clip(T / dur, 0, 1)) ** 1.5, 1.0, 1.0, 2048) * e
    fl = bp(colored(n, r, 0.6), 2000, 7000, 1) * e ** 2 * 0.15 * (0.5 + 0.5 * np.sin(TAU * 13 * t))
    return widen(fades((y + fl) * g, 0.05, 0.15), r, 15, 0.9)


def skid_stop(r, g=1.0):
    """the centipede braking hard: a scrabble of legs + a gritty skid sliding to a stop, a dust puff"""
    n = ns(1.0)
    t = np.arange(n) / SR
    e = np.clip(t / 0.02, 0, 1) * np.exp(-t / 0.22)
    sk = band_sweep(n, r, lambda T: 3200 * (900 / 3200) ** np.clip(T / 0.4, 0, 1), 0.8, 0.5) * e * 0.6
    cl = leg_clatter(n, r, 80 * e + 1, 0.6 + 0.4 * e) * 0.5
    return fades(addm(st(sk + cl), dust_blast(r, 1.0, 0.4)) * g, 0.002, 0.15)


def crawl_pat(r, g=1.0, surface="grit"):
    """a hand / knee coming down while crawling: a tiny soft pat + a scuff on the grit"""
    n = ns(0.16)
    t = np.arange(n) / SR
    pat = lp(r.standard_normal(n), 2400, 2) * np.exp(-t / 0.005) * 0.7
    sc = bp(colored(n, r, 0.5), 2500, 9000, 1) * np.clip(t / 0.01, 0, 1) * np.exp(-t / 0.04) * 0.35
    y = pat + sc
    if surface != "soft":
        y = y + texture(n, r, 400 * np.exp(-t / 0.04), [ring(r, 0.004, [r.uniform(3500, 8000)], 0.0006, 0.9) for _ in range(4)], sigma=0.7) * 0.3
    return fades(hp(y, 400) * g, 0.0005, 0.02)


# ---------------------------------------------------------------- the cold night
def heat_wisps(n, r, k):
    """his body heat leaking away in the thermal view (k per-sample 0..1): soft rising airy hisses curling up"""
    out = np.zeros((2, n))
    tm = 0.1
    while tm < n / SR - 0.2:
        i = min(n - 1, ns(tm))
        d = r.uniform(0.5, 0.9)
        m = ns(d)
        tl = np.arange(m) / SR
        x = band_sweep(m, r, lambda T, d=d: 1500 * (4200 / 1500) ** np.clip(T / d, 0, 1), 0.5, 0.4) * np.sin(np.pi * tl / d) ** 2
        place(out, pan(x * k[i] * r.uniform(0.5, 1.0), r.uniform(-0.5, 0.5)), tm)
        tm += r.uniform(0.25, 0.5)
    return out


def crumb_crunch(r, g=1.0, size=1.0):
    """biting / grabbing a bread crumb as big as him: a dry crusty crackle burst + a soft bready body"""
    n = ns(0.45 * size + 0.1)
    t = np.arange(n) / SR
    e = np.clip(t / 0.004, 0, 1) * np.exp(-t / (0.08 * size))
    kers = [ring(r, 0.003, [r.uniform(2000, 7500)], 0.0006, 1.0) for _ in range(6)] + [grain(r, 0.004, 1200, 6000, 0.001) for _ in range(3)]
    cr = texture(n, r, 2200 * e + 5, kers, sigma=0.8) * 0.7
    body = lp(r.standard_normal(n), 900, 2) * np.exp(-t / 0.03) * 0.4
    return fades((cr + body) * g, 0.0005, 0.03)


def chew(n, r, rate, amp):
    """munching a bread crumb (rate per-sample chews / s, amp per-sample): each chew a soft moist crunch"""
    out = np.zeros(n)
    ph = np.cumsum(np.asarray(rate, float)) / SR
    idx = np.flatnonzero(np.diff(np.floor(ph), prepend=0) > 0)
    for i in idx:
        a = amp[i]
        if a < 0.02:
            continue
        m = ns(0.12)
        tl = np.arange(m) / SR
        e = np.clip(tl / 0.005, 0, 1) * np.exp(-tl / 0.035)
        x = texture(m, r, 1200 * e + 2, [ring(r, 0.003, [r.uniform(1800, 6000)], 0.0006, 1.0) for _ in range(3)], sigma=0.7) * 0.5
        x = x + bp(r.standard_normal(m), 400, 2500, 1) * e * 0.25
        put1(out, x * a * r.uniform(0.6, 1.0), i / SR)
    return out


def frost_glint(r, dur=1.6, g=1.0):
    """frost glinting in the first sun: a sparse tinkling shimmer of tiny high crystal pings"""
    n = ns(dur)
    t = np.arange(n) / SR
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.2
    y = texture(n, r, 25 * e + 0.5, [ring(r, 0.3, [r.uniform(5000, 11000), r.uniform(7000, 12000)], 0.06, 0.0) for _ in range(8)], sigma=0.5) * 0.25
    return widen(fades(y * g, 0.02, 0.2), r, 13, 0.9)


def stone_air(n, r):
    """the quiet stone area in the shade: still, hushed air, a faint hollow tone off the big stone, a few distant
    insect ticks"""
    g = 0.75 + 0.25 * smooth_noise(n, r, 0.15)
    out = lp(stereo_noise(n, r, 1.6, 0.35), 700, 1) * 0.45 * g[None, :]
    hollow = reson(colored(n, r, 1.0), 310, 6) * 0.05 * (0.7 + 0.3 * smooth_noise(n, r, 0.2))
    out += widen(hollow, r, 17, 0.9)
    tk = texture(n, r, 1.2, [ring(r, 0.005, [r.uniform(4000, 8000)], 0.0008, 0.6) for _ in range(5)], sigma=0.5) * 0.15
    return out + pan(tk, -0.4) + pan(np.roll(tk, ns(0.37)), 0.5) * 0.7


def riser_whoosh(r, dur=0.55, lo=350.0, hi=6500.0, thump=0.6):
    """a crash zoom / rush INTO something (anchor = the end, the cut): a noise band rising lo -> hi and getting
    denser, cut off on the anchor with a low 'whump'. Returns (stereo, anchor)."""
    n = ns(dur + 0.5)
    t = np.arange(n) / SR
    u = np.clip(t / dur, 0, 1)
    e = u ** 1.8 * (t < dur) + (t >= dur) * np.exp(-(t - dur) / 0.03)
    y = band_sweep(n, r, lambda T: lo * (hi / lo) ** np.clip(T / dur, 0, 1) ** 1.2, 0.7, 0.6) * e
    wh = np.sin(phase(80 * (1 + 0.6 * np.exp(-np.maximum(t - dur, 0) / 0.03)))) * np.exp(-np.maximum(t - dur, 0) / 0.15) * (t >= dur) * thump
    wh = wh + lp(r.standard_normal(n), 250, 2) * np.exp(-np.maximum(t - dur, 0) / 0.05) * (t >= dur) * thump * 0.6
    return widen(fades(y + wh, 0.02, 0.1), r, 9, 0.8), dur


def dew_drips(n, r, rate=0.7):
    """the wet garden after the rain: now and then a drop of water falls off a blade somewhere (a small 'plink' into
    wet ground / a puddle), stereo"""
    out = np.zeros((2, n))
    tm = r.uniform(0.2, 1.0)
    while tm < n / SR - 0.3:
        m = ns(0.12)
        tl = np.arange(m) / SR
        f = r.uniform(900, 2200) * (1 + 0.8 * np.exp(-tl / 0.01))
        x = np.sin(phase(f)) * np.exp(-tl / 0.025) * r.uniform(0.4, 1.0)
        if r.uniform() < 0.4:
            x = x + np.sin(phase(f * 0.55 * (1 + 0.6 * tl / 0.12))) * np.exp(-tl / 0.03) * 0.4
        place(out, pan(x, r.uniform(-0.9, 0.9)), tm)
        tm += r.exponential(1 / rate) + 0.15
    return out


def heartbeat_thump(r, g=1.0):
    """his tiny heart pounding (felt, not heard: a soft low double thump)"""
    n = ns(0.5)
    t = np.arange(n) / SR
    y = np.zeros(n)
    for dt, a in ((0.0, 1.0), (0.14, 0.6)):
        tl = tt(0.25)
        put1(y, np.sin(phase(52 * (1 + 0.5 * np.exp(-tl / 0.02)))) * np.exp(-tl / 0.06) * a, dt)
    return fades(y * g, 0.001, 0.05)
