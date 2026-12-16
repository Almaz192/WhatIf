# What If 09 draft 3: the user's own tracks instead of the synth score (2026-12-16). Files (not in git): videos/09-bitcoin-usb/audio/music_src/.
#   clubbed.m4a = "clubbed to death - Matrix soundtrack Remake free" (Universal Sound Machine, 102 bpm);  heist.m4a = "The Heist" (Bobby Cole, 100 bpm)
#   music(which, load, N) -> stereo, cut on bar lines so that the drops land on the story beats (video seconds below).
import numpy as np
from scipy import signal
from dsp import SR, ns, dbg, ramp

# (video s, source s, gain dB): each piece plays until the next one starts; LAYER pieces are added on top (video s, end s, source s, gain dB)
BAR = 4 * 60 / 102.0
Q = (48.93 - 2.67) / (20 * BAR)                                  # 20 bars between the gold burst and the bots; 1.7 % faster than the original
CL = [(0.0, 10.97 - 2.42 / Q, 1.0),                              # the loud string swell
      (2.42, 16.002 - 0.25 / Q, 0.0),                            # pickup, the beat drops on the gold burst (2.67)
      (2.67, 136.01, 0.0),                                       # beat + strings, 13 bars in one piece, up to the track's own break
      (2.67 + 13 * BAR * Q, 206.59, 5.0),                        # 32.74 "you don't buy anything": piano alone, 7 bars
      (48.93, 324.23, 0.0)]                                      # the bots: full beat, 5 bars, then the kick "heartbeat" at 60.5 (FBI)
CL_LAYER = [(48.93 + 5 * BAR * Q, 99.0, 364.23, 6.0)]            # piano + strings over the heartbeat
HE = [(0.0, 72.198 - 2.67, 0.0),                                 # riser, drop on the gold burst
      (7.47, 38.591, 2.0), (14.67, 76.996, 0.0),                 # sneaky groove, then full from "over a hundred million"
      (33.87, 57.14, 3.0),                                       # ticking break, riser back into
      (48.93, 96.2, 0.0),                                        # the bots
      (60.93, 59.54, 3.0), (66.54, 110.55, 0.0)]                 # ticking for the FBI; last chord on "you"


def music(which, load, N):
    pieces, layer, rate = (CL, CL_LAYER, 1 / Q) if which == "clubbed" else (HE, [], 1.0)
    x = load(which + ".m4a")
    if rate != 1.0:                                              # plain varispeed: cleaner drums than a time stretch
        n = int(round(x.shape[1] / rate))
        x = signal.resample_poly(x, 10000, int(round(10000 * rate)), axis=1)[:, :n + SR]
    y = np.zeros((2, N))
    xf = ns(0.03)

    def lay(t0, t1, s0, g, fi, fo):
        a, b, s = ns(t0) - fi // 2, min(N, ns(t1) + fo // 2), ns(s0 / rate) - fi // 2
        if a < 0:
            s, a = s - a, 0
        s = max(0, s)
        p = x[:, s: s + (b - a)] * dbg(g)
        p = p.copy()
        k = min(fi, p.shape[1])
        if t0 > 0:
            p[:, :k] *= np.sqrt(ramp(k))
        if b < N:
            p[:, -fo:] *= np.sqrt(ramp(fo))[::-1]
        y[:, a: a + p.shape[1]] += p

    for i, (t, s, g) in enumerate(pieces):
        lay(t, pieces[i + 1][0] if i + 1 < len(pieces) else 1e3, s, g, xf, xf)
    for t, e, s, g in layer:
        lay(t, e, s, g, ns(0.25), xf)
    # phone-friendly: less sub, the tune stays
    low = signal.sosfiltfilt(signal.butter(2, 110, "lp", fs=SR, output="sos"), y, axis=1)
    y = signal.sosfilt(signal.butter(2, 32, "hp", fs=SR, output="sos"), y - low * (1 - dbg(-5)), axis=1)
    k = ns(0.6)
    y[:, -k:] *= ramp(k)[::-1]
    return y


# ================================================================ "The Heist", darker (the user, 2026-12-16: picks The Heist, but its tune is too cheerful)
# The bass riff itself is A minor; the cheer comes from the brass / guitar licks, the bright swung clicks and the tempo. So: 17 % slower and lower
# (83 bpm, 3 semitones down), licks pulled down, clicks dulled, the bass growls, plus a cold drone stretched out of the track's own bass stab.
DBAR = (48.93 - 2.67) / 16                                       # video seconds per bar: 16 bars between the gold burst and the bots
DRATE = 2.4 / DBAR                                               # 0.83
_b = lambda n: 2.67 + n * DBAR
DK = [(0.0, 72.198 - 2.67 * DRATE, 1.0),                         # riser -> the gold burst
      (_b(0), 72.198, 0.0), (_b(2), 4.373, 2.0),                 # two bars of groove, then only the heavy stab
      (_b(4), 76.998, 0.0), (_b(6), 9.173, 2.0),                 # "three thousand bitcoin"; the cashier
      (_b(8), 81.798, 0.0),                                      # the coins split
      (_b(10.5), 57.18, 0.0), (_b(12.5), 63.798, 3.0),           # "you don't buy anything": last hit, ticking, riser
      (_b(16), 96.198, 0.0),                                     # the bots, the vault
      (_b(20), 59.58, 2.0),                                      # the FBI: ticking + heartbeat
      (66.54, 4.973, 3.0)]                                       # "you": one low stab
# drone level over the video, dB relative to its own -24 LUFS
DRONE = [(0, -4), (2.6, -2), (3.2, -9), (19.5, -7), (25, -9), (32.5, -8), (33.8, 0), (44, 2), (48.8, 5), (49.2, -7), (60, -6), (61, 2), (66.4, 5), (68.5, 4), (69.4, -20)]


# Draft 5: "play with the viewer's emotions": at the turns the music sinks (as if under water), real silence, one low note, then it comes back.
# (fade from, silent at, comes back from, full at), video seconds
HOLES = [(12.6, 13.5, 14.20, 14.24),                             # a held breath; the beat lands on "three thousand bitcoin"
         (22.20, 22.36, 24.10, 25.60),                           # the grate slams: the music is cut dead; back with "so you get careful"
         (34.60, 35.45, 36.90, 38.60),                           # "not even your mom"
         (44.20, 45.40, 46.90, 48.00),                           # "it's six months old"; the riser brings the bots
         (55.10, 55.60, 56.40, 57.58),                           # "forever"; the beat hits again right before "they were stolen"
         (63.50, 64.70, 99.0, 99.1)]                             # "and now...": one last heartbeat, nothing; the music never comes back
NOTES = [(22.36, -19.0), (36.28, -20.0), (45.95, -20.0), (55.70, -18.5), (66.54, -15.0)]   # the low note in the silence (s, momentary LUFS); the last one on "you"


def gate(m):
    t = np.arange(m.shape[1]) / SR
    g, u = np.ones(len(t)), np.zeros(len(t))
    for a, b, c, d in HOLES:
        dn, up = np.clip((t - a) / (b - a), 0, 1), np.clip((t - c) / (d - c), 0, 1)
        s = lambda z: z * z * (3 - 2 * z)
        w = np.where(t < (b + c) / 2, 1 - s(dn), s(up))
        g *= w ** 1.5
        u = np.maximum(u, np.where((t > a) & (t < d), np.clip(1.6 * (1 - w), 0, 1), 0))
    lo = signal.sosfilt(signal.butter(2, 260, "lp", fs=SR, output="sos"), m, axis=1)
    return (m * (1 - u) + lo * u) * g


def split(x):
    """sustained part and struck part (median filtering of the spectrogram)"""
    from scipy import ndimage
    f, _, Z = signal.stft(x, fs=SR, nperseg=4096, noverlap=3072)
    P = np.abs(Z).mean(0)
    h, p = ndimage.median_filter(P, (1, 19)), ndimage.median_filter(P, (25, 1))
    mh = h ** 2 / (h ** 2 + p ** 2 + 1e-14)
    up = np.clip(np.log2(np.maximum(f, 1) / 260) / 1.0, 0, 1)[:, None]          # 0 below 260 Hz (bass untouched) .. 1 above 520 Hz
    gh = 10 ** (-11 * up / 20)
    gp = 10 ** (-9 * np.clip(np.log2(np.maximum(f, 1) / 2500) / 1.2, 0, 1)[:, None] / 20)
    _, y = signal.istft(Z * (mh * gh + (1 - mh) * gp)[None], fs=SR, nperseg=4096, noverlap=3072)
    return y[:, :x.shape[1]]


def stretch(x, n, seed=5, w=16384):
    """a frozen cloud of the sound (random phases, very slow walk through it)"""
    r = np.random.default_rng(seed)
    win = np.hanning(w)
    y = np.zeros((2, n + w))
    hop = w // 4
    for k, o in enumerate(range(0, n, hop)):
        s = int((0.5 - 0.5 * np.cos(2 * np.pi * k / 90)) * (x.shape[1] - w))
        F = np.abs(np.fft.rfft(x[:, s: s + w] * win, axis=1))
        y[:, o: o + w] += np.fft.irfft(F * np.exp(2j * np.pi * r.random(F.shape)), axis=1) * win
    return y[:, :n]


def dark(load, heart, N, holes=False):
    """-> music; with holes=True -> (music, separate track of notes + heartbeat that stays alive in the silences)"""
    from dsp import integrated, make_ir, convolve_st, place, momentary_max
    x = load("heist.m4a")
    x = split(x)
    x = signal.resample_poly(x, 10000, int(round(10000 * DRATE)), axis=1)
    y = np.zeros((2, N))
    xf = ns(0.03)
    for i, (t, s, g) in enumerate(DK):
        e = DK[i + 1][0] if i + 1 < len(DK) else N / SR
        a, b = max(0, ns(t) - xf // 2), min(N, ns(e) + xf // 2)
        o = max(0, ns(s / DRATE) - (xf // 2 if a else 0))
        p = x[:, o: o + b - a] * dbg(g)
        if a:
            p[:, :xf] *= np.sqrt(ramp(xf))
        if b < N:
            p[:, -xf:] *= np.sqrt(ramp(xf))[::-1]
        y[:, a: a + p.shape[1]] += p
    y *= dbg(-18 - integrated(y))
    # growl: the bass gets harmonics that a phone can play
    band = lambda z, lo, hi: signal.sosfilt(signal.butter(2, [lo, hi], "bp", fs=SR, output="sos"), z, axis=1)
    low = band(y, 35, 220)
    y = y + 0.9 * band(np.tanh(low * 9) / 4, 150, 1100)
    sub = signal.sosfiltfilt(signal.butter(2, 150, "lp", fs=SR, output="sos"), y, axis=1)
    y = y - sub * (1 - dbg(-9))                                  # the weight sits in 150-900 Hz, not in the sub
    y = y + 0.16 * convolve_st(band(y, 120, 2500), make_ir(2.4, 33))             # a big cold room
    # the drone
    d = stretch(x[:, ns(14.2 / DRATE): ns(15.15 / DRATE)], N)
    d = band(band(d, 130, 800), 130, 800)
    e = np.sqrt(signal.sosfiltfilt(signal.butter(1, 0.6, "lp", fs=SR, output="sos"), (d ** 2).mean(0)).clip(1e-10))
    d = d / e                                                    # an even cloud
    d *= dbg(-24 - integrated(d))
    ts, gs = zip(*DRONE)
    sway = 1 + 0.18 * np.sin(2 * np.pi * np.arange(N) / SR / (2 * DBAR))
    y += d * (dbg(np.interp(np.arange(N) / SR, ts, gs)) * sway)[None]
    solo = np.zeros((2, N)) if holes else y
    # heartbeat under the FBI, on the half bars
    if heart is not None:
        h = band(heart, 35, 900)
        h *= dbg(-17 - momentary_max(h))
        for k in (0, 1, 2, 3) + (() if holes else (5,)):
            place(solo, h, _b(20 + k / 2))
    y = signal.sosfilt(signal.butter(2, 34, "hp", fs=SR, output="sos"), y, axis=1)
    k = ns(0.6)
    y[:, -k:] *= ramp(k)[::-1]
    if not holes:
        return y
    o = ns(4.973 / DRATE)                                        # the same stab as the last note, let ring in a big room
    n = x[:, o: o + ns(0.62)].copy()
    n[:, -ns(0.3):] *= ramp(ns(0.3))[::-1]
    n[:, :ns(0.004)] *= ramp(ns(0.004))
    n = np.pad(n, ((0, 0), (0, ns(3.0))))
    n = band(n, 60, 1400) + 0.8 * band(np.tanh(band(n, 35, 220) * 9) / 4, 150, 1100)
    n = n + 0.5 * convolve_st(n, make_ir(2.6, 41))
    n -= signal.sosfiltfilt(signal.butter(2, 120, "lp", fs=SR, output="sos"), n, axis=1) * (1 - dbg(-6))
    for s, lv in NOTES:
        z = n * np.exp(-np.maximum(0, np.arange(n.shape[1]) / SR - 0.3) / (1.5 if s > 66 else 0.75))
        z = z * dbg(lv - momentary_max(z))
        if s > 66:                                               # the last note hangs in the air until the black frame
            q = np.arange(min(z.shape[1], N - ns(s))) / SR
            c = d[:, :len(q)] * (np.clip(q / 0.15, 0, 1) * np.exp(-q / 0.95))[None]
            place(solo, c * dbg(lv - 5 - momentary_max(c)), s)
        place(solo, z, s)
    solo[:, -k:] *= ramp(k)[::-1]
    return y, solo
