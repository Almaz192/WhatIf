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
