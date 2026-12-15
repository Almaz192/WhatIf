# What If 09 draft 2: the new score (original, synthesized here). The user: "there is no music" in draft 1 -> a real tune in the mid range that a
# phone speaker plays: 120 bpm (a beat = 15 frames), D minor: Dm Bb Gm A; F major on the two happy spots. Frames here = the NEW (voice v2) frames.
#   music(M, N) -> stereo;  M(old draft 1 frame) -> new frame
import numpy as np
from dsp import SR, TAU, ns, tt, rng, lp, hp, bp, fades, phase, pan, st, place, make_ir, convolve_st, ramp

FPS, BEAT = 30, 15
hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)
_n = {}


def tone(m, d, kind):
    """additive notes (cached): 'pluck' bright short string, 'bass' audible on a phone, 'stab' string section, 'lead' soft whistle-synth, 'bell'"""
    k = (m, round(d, 3), kind)
    if k in _n:
        return _n[k]
    f, t = hz(m), tt(d + 0.12)
    y = np.zeros(len(t))
    if kind == "lead":
        vib = 1 + 0.0045 * np.sin(TAU * 5.4 * t) * np.clip(t / 0.25, 0, 1)
        ph = phase(f * vib)
        for h, g in ((1, 1), (2, 0.42), (3, 0.3), (4, 0.1), (5, 0.1), (7, 0.04)):
            y += g * np.sin(h * ph)
        env = np.clip(t / 0.018, 0, 1) * (0.72 + 0.28 * np.exp(-t / 0.12))
    elif kind == "bell":
        for h, g, q in ((1, 1, 0.9), (2.0, 0.5, 0.6), (3.01, 0.35, 0.35), (5.4, 0.16, 0.12)):
            y += g * np.sin(TAU * f * h * t) * np.exp(-t / (q * d + 0.05))
        env = np.clip(t / 0.002, 0, 1)
    else:
        H = int(min(28, 6500 / f))
        a, b = {"pluck": (4.5, 0.9), "bass": (3.2, 1.1), "stab": (1.2, 0.16)}[kind]
        for h in range(1, H + 1):
            c = (0.35 if kind == "bass" and h == 1 else 1) * (1.0 if h % 2 or kind != "pluck" else 0.55)
            for det in ((-0.0025, 0.0025) if kind == "stab" else (0,)):
                y += c / h ** (0.85 if kind != "stab" else 1) * np.sin(TAU * f * (1 + det) * h * t + 0.7 * h) * np.exp(-t * (a + b * h))
        env = np.clip(t / (0.02 if kind == "stab" else 0.002), 0, 1)
    y = y * env * np.clip((d + 0.1 - t) / 0.1, 0, 1)
    _n[k] = y / (np.abs(y).max() + 1e-9)
    return _n[k]


def music(M, N):
    r = rng(92)
    dry, wet = np.zeros((2, N)), np.zeros((2, N))

    def put(x, f, g=1.0, rev=0.12, p=0.0):
        x = pan(x, p) if np.ndim(x) == 1 else x
        if f / FPS * SR + x.shape[1] > N:
            x = x[:, : max(0, int(N - f / FPS * SR) - 1)]
        if x.shape[1] < 50:
            return
        place(dry, x, f / FPS, g)
        if rev:
            place(wet, x, f / FPS, g * rev)

    # ---- drums
    t = tt(0.3)
    KICK = fades(np.sin(phase(55 * (1 + 2.6 * np.exp(-t / 0.016)))) * np.exp(-t / 0.11) + bp(r.standard_normal(len(t)), 1500, 5000) * np.exp(-t / 0.004) * 0.35, 0.0004, 0.05)
    t = tt(0.24)
    CLAP = fades(bp(r.standard_normal(len(t)), 900, 4200) * (np.exp(-t / 0.055) + 0.7 * np.exp(-np.abs(t - 0.011) / 0.004) + 0.6 * np.exp(-np.abs(t - 0.022) / 0.004)), 0.0005, 0.05)
    t = tt(0.06)
    HAT = fades(hp(r.standard_normal(len(t)), 6500) * np.exp(-t / 0.014), 0.0003, 0.01)
    t = tt(0.07)
    SNAP = fades(bp(r.standard_normal(len(t)), 1600, 3600) * np.exp(-t / 0.011) + np.sin(TAU * 1900 * t) * np.exp(-t / 0.009) * 0.5, 0.0003, 0.015)
    t = tt(1.5)
    TOM = fades(np.sin(phase(68 * (1 + 0.9 * np.exp(-t / 0.05)))) * np.exp(-t / 0.4) + lp(r.standard_normal(len(t)), 900) * np.exp(-t / 0.07) * 0.6, 0.0006, 0.2)
    for x in (KICK, CLAP, HAT, SNAP, TOM):
        x /= np.abs(x).max()
    t = tt(2.2)
    BOOM = fades(np.sin(phase(43 * (1 + 1.6 * np.exp(-t / 0.035)))) * np.exp(-t / 0.6) + bp(r.standard_normal(len(t)), 120, 1400) * np.exp(-t / 0.12) * 0.8, 0.0006, 0.3)
    BOOM /= np.abs(BOOM).max()
    rise = lambda d, g, f: put(fades(bp(r.standard_normal(ns(d)), 500, 5200) * np.linspace(0, 1, ns(d)) ** 2.4 * g, 0.02, 0.012), f - d * FPS, 1, 0.1)

    CH = {"Dm": (50, 57, 62, 65), "Bb": (46, 58, 62, 65), "Gm": (43, 58, 62, 67), "A": (45, 57, 61, 64), "F": (41, 57, 60, 65), "C": (48, 55, 60, 64), "D": (50, 57, 62, 66), "Eb": (39, 58, 63, 67)}
    MIN = ("Dm", "Bb", "Gm", "A")
    grid = lambda a, b, step: np.arange(np.ceil(a / step) * step, b - 2, step)      # one global grid: the pulse never jumps at a cut

    def drums(a, b, k=0.5, clap=0.3, hat=0.12, snap=0.0, four=True):
        for f in grid(a, b, BEAT):
            i = int(round(f / BEAT))
            if k and (four or i % 2 == 0):
                put(KICK, f, k, 0)
            if i % 2:
                if clap:
                    put(CLAP, f, clap, 0.25)
                if snap:
                    put(SNAP, f, snap, 0.3, 0.2)
        if hat:
            for f in grid(a, b, BEAT / 2):
                off = int(round(f / (BEAT / 2))) % 2
                put(HAT, f, hat * (1 if off else 0.5), 0.05, 0.3)

    def bassline(a, b, seq, g=0.4, pat=(0, 1.5, 2.5, 3)):
        for f in grid(a, b, 4 * BEAT):
            c = CH[seq[int(round(f / (4 * BEAT))) % len(seq)]][0]
            for j, x in enumerate(pat):
                if a - 1 <= f + x * BEAT < b - 3:
                    put(tone(c - 12 if c > 43 else c, 0.3, "bass"), f + x * BEAT, g, 0.04)

    def arp(a, b, seq, g0, g1, step=BEAT / 4 * 2, kind="pluck", order=(1, 2, 3, 2), up=12):
        fs = grid(a, b, step)
        for i, f in enumerate(fs):
            c = CH[seq[int(f // (4 * BEAT)) % len(seq)]]
            m = c[order[i % len(order)]] + up + (12 if i % 8 == 7 else 0)
            put(tone(m, 0.28, kind), f, g0 + (g1 - g0) * i / max(1, len(fs)), 0.3, 0.45 * np.sin(i * 0.8))

    def chords(a, b, seq, g, up=0, d=None):
        for f in grid(a, b, 4 * BEAT):
            for j, m in enumerate(CH[seq[int(round(f / (4 * BEAT))) % len(seq)]][1:]):
                put(tone(m + up, d or min(2.0, (b - f) / FPS), "stab"), f, g, 0.3, 0.3 * (j - 1))

    def tune(a, notes, g, kind="lead", up=0):
        """notes = [(beat, midi, beats long)] from frame a (snapped to the half-beat grid)"""
        a = round(a / (BEAT / 2)) * BEAT / 2
        for b, m, d in notes:
            put(tone(m + up, d * BEAT / FPS * 0.95, kind), a + b * BEAT, g, 0.35)

    s = {k: M(v) for k, v in dict(s2=113, s3=315, open=422, s5=531, s6=583, grate=641, s7=691, split=738, swap=805, race=850, calm=935, s8=956, mom=1041, s9=1056, s10=1135, woke=1280,
                                  s11=1301, die=1385, flash=1406, s12=1442, relight=1543, pub=1613, fore=1643, s13=1653, stolen=1718, s14=1798, dot=1894, s15=1911, you=1961, s16=1972, wallet=82).items()}
    # ---- 0:00 the hook: a curious tune at once, then the golden bloom on "wallet"
    put(BOOM, 0, 0.55, 0.2)
    drums(0, s["wallet"] - 3, 0.5, 0, 0.12, 0.28)
    bassline(0, s["wallet"] - 3, ("Dm",), 0.42)
    tune(0, [(0, 74, 0.5), (0.5, 77, 0.5), (1, 81, 1), (2.5, 80, 0.5), (3, 81, 1), (4, 77, 0.5), (4.5, 74, 0.5)], 0.3, "pluck")
    rise(0.8, 0.5, s["wallet"])
    put(BOOM, s["wallet"], 0.75, 0.3)
    for j, m in enumerate((50, 57, 62, 66, 69, 74)):
        put(tone(m, 1.15, "stab"), s["wallet"], 0.2, 0.4, 0.15 * (j - 2.5))
    for j, m in enumerate((74, 78, 81, 86, 90, 93, 98, 93, 90)):
        put(tone(m, 0.9, "bell"), s["wallet"] + j * 3.75, 0.24, 0.6, -0.6 + 0.15 * j)
    # ---- the find, the password: the sneaky riff
    drums(s["s2"], s["open"] - 18, 0.4, 0, 0.1, 0.26, four=False)
    bassline(s["s2"], s["open"] - 10, MIN, 0.42)
    arp(s["s2"], s["open"] - 10, MIN, 0.14, 0.2, BEAT, order=(1, 3, 2, 3))
    tune(s["s2"] + 8, [(0, 74, 1), (1.5, 77, 0.5), (2, 76, 1), (4, 74, 1), (5.5, 70, 0.5), (6, 69, 1.5), (8, 70, 1), (9.5, 74, 0.5), (10, 73, 1.6)], 0.15, "lead")
    rise(1.0, 0.6, s["open"])
    # ---- 3,000 BTC / $100,000,000: the jackpot
    put(BOOM, s["open"], 0.8, 0.3)
    drums(s["open"], s["s5"] - 4, 0.6, 0.34, 0.16)
    bassline(s["open"], s["s5"] - 4, ("Bb", "F", "C", "F"), 0.5)
    chords(s["open"], s["s5"] - 4, ("Bb", "F", "C", "F"), 0.12)
    arp(s["open"], s["s5"] - 4, ("Bb", "F", "C", "F"), 0.2, 0.24, BEAT / 2, "bell")
    tune(s["open"], [(0, 77, 0.5), (0.5, 81, 0.5), (1, 84, 1.5), (3, 82, 0.5), (3.5, 81, 0.5), (4, 84, 1), (5, 86, 1.8)], 0.2)
    # ---- nobody knows; cash it out: sly, finger snaps; the grate cuts it for a beat
    drums(s["s5"], s["s6"], 0, 0, 0, 0.34)
    bassline(s["s5"], s["grate"] - 4, MIN, 0.48, (0, 0.5, 1.5, 2, 3))
    tune(s["s5"] + 4, [(0, 69, 0.5), (0.75, 70, 0.5), (1.5, 69, 0.5), (2.25, 65, 1)], 0.2, "pluck", 12)
    drums(s["s6"], s["grate"] - 4, 0.45, 0, 0.12, 0.3)
    put(BOOM, s["grate"], 0.5, 0.2)
    bassline(s["grate"] + 12, s["s7"], MIN, 0.46, (0, 0.5, 1.5, 2, 3))
    drums(s["grate"] + 12, s["s7"], 0.3, 0, 0.1, 0.3)
    # ---- the plan: the full groove, the arpeggio climbs through the montage and dissolves at "follow"
    drums(s["s7"], s["calm"], 0.62, 0.36, 0.17)
    bassline(s["s7"], s["calm"], MIN, 0.52, (0, 0.5, 1.5, 2, 2.5, 3.5))
    arp(s["s7"], s["split"], MIN, 0.16, 0.22, BEAT / 2)
    chords(s["split"], s["calm"], MIN, 0.10)
    arp(s["split"], s["calm"] + 10, MIN, 0.22, 0.26, BEAT / 4 * 1, order=(1, 2, 3, 2, 3, 2))
    put(BOOM, s["split"], 0.6, 0.25)
    tune(s["split"], [(0, 81, 1), (1.5, 79, 0.5), (2, 77, 1), (3, 74, 1), (4, 77, 1), (5.5, 74, 0.5), (6, 70, 2), (8, 74, 1), (9.5, 77, 0.5), (10, 79, 1), (11, 82, 1), (12, 81, 2.5)], 0.19)
    rise(0.9, 0.4, s["calm"])
    put(BOOM, s["calm"], 0.45, 0.5)
    # ---- you don't tell anyone: tiptoe, silence on "mom"
    bassline(s["s8"], s["mom"] - 4, ("Dm",), 0.4, (0, 2))
    drums(s["s8"], s["mom"] - 4, 0, 0, 0, 0.26)
    tune(s["s8"], [(0, 74, 0.4), (1, 73, 0.4), (2, 74, 0.4), (3, 70, 0.4), (4, 69, 0.4)], 0.2, "pluck")
    # ---- six months later: sunny, whistling
    F4 = ("F", "Bb", "C", "F")
    drums(s["s9"], s["woke"] - 4, 0.42, 0, 0.14, 0.34, four=False)
    bassline(s["s9"], s["woke"] - 4, F4, 0.46, (0, 2, 3))
    arp(s["s9"], s["woke"] - 4, F4, 0.2, 0.2, BEAT, order=(1, 3, 2, 3), up=0)
    arp(s["s9"] + BEAT / 2, s["woke"] - 4, F4, 0.12, 0.12, BEAT, order=(3, 2, 3, 2), up=12)
    tune(s["s9"], [(0, 77, 1), (1, 81, 0.5), (1.5, 84, 1.5), (3.5, 82, 0.5), (4, 81, 1), (5, 77, 1), (6, 79, 1.8), (8, 81, 1), (9, 79, 0.5), (9.5, 77, 1.4), (11.5, 76, 0.5), (12, 77, 2)], 0.19)
    # ---- "just woke up": the record stops; the pulse of dread
    put(BOOM, s["woke"], 0.8, 0.4)
    for j, m in enumerate((50, 51, 56)):
        put(tone(m, 1.6, "stab"), s["woke"], 0.16, 0.5, 0.3 * (j - 1))
    for f in grid(s["s11"] - 8, s["s12"], BEAT / 2):
        u = (f - s["s11"]) / (s["s12"] - s["s11"])
        put(tone(38 if int(f // (2 * BEAT)) % 2 else 39, 0.2, "bass"), f, 0.3 + 0.2 * u, 0.06)
    for f in grid(s["s11"], s["s12"], 2 * BEAT):
        put(KICK, f, 0.5, 0.05)
        put(KICK, f + 5, 0.32, 0.05)
    tune(s["s11"] + 6, [(0, 74, 1.5), (2, 75, 1.8), (4, 74, 1.5), (6, 80, 2.4)], 0.17)
    rise(1.1, 0.6, s["s12"])
    # ---- the bots, public, forever: string stabs and a drive
    drums(s["s12"], s["s13"], 0.6, 0.26, 0.15)
    for i, f in enumerate(grid(s["s12"], s["s13"], BEAT / 2)):
        c = CH[("Dm", "Eb")[int(f // (4 * BEAT)) % 2]]
        for m in c[1:]:
            put(tone(m, 0.16, "stab"), f, (0.085 + 0.05 * (f - s["s12"]) / (s["s13"] - s["s12"])) * (1.4 if i % 4 == 0 else 1), 0.15)
    bassline(s["s12"], s["s13"], ("Dm", "Eb"), 0.5, (0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5))
    tune(s["relight"], [(0, 81, 1), (1, 82, 0.5), (1.5, 81, 1), (3, 77, 1), (4, 79, 1.5)], 0.19)
    for f, g in ((s["pub"], 0.75), (s["fore"], 0.9)):
        put(BOOM, f, g, 0.35)
        for m in (50, 57, 62, 68):
            put(tone(m, 0.7, "stab"), f, 0.16, 0.4)
    # ---- 2016, stolen: big drums and a wide theme
    for i, f in enumerate(grid(s["s13"], s["s14"] - 6, BEAT)):
        if i % 4 in (0, 2, 3):
            put(TOM, f, 0.55 if i % 4 else 0.75, 0.35, -0.2 + 0.2 * (i % 3))
    drums(s["stolen"], s["s14"] - 6, 0.5, 0.3, 0.14, four=True)
    chords(s["s13"], s["s14"], MIN, 0.16)
    bassline(s["s13"], s["s14"], MIN, 0.5, (0, 1, 2, 3))
    put(BOOM, s["stolen"], 0.85, 0.35)
    tune(s["s13"], [(0, 74, 1.5), (1.5, 77, 0.5), (2, 76, 1), (3, 74, 1), (4.5, 81, 2), (6.5, 79, 0.5), (7, 77, 1), (8, 79, 1.8)], 0.22)
    # ---- ten years: a ticking wait that tightens to the dot
    for i, f in enumerate(grid(s["s14"], s["dot"], BEAT / 2)):
        put(SNAP, f, 0.14 if i % 2 else 0.24, 0.5, 0.35 * (-1) ** i)
    bassline(s["s14"], s["dot"], ("Dm", "Bb"), 0.42, (0, 1.5, 3))
    arp(s["s14"], s["dot"], ("Dm", "Bb"), 0.12, 0.24, BEAT / 2, order=(1, 2, 3, 3))
    rise(1.2, 0.7, s["dot"])
    put(BOOM, s["dot"], 0.8, 0.35)
    # ---- "And now... the hacker is you": a held note, the hit, then only a low heart under the red / blue light
    for m in (50, 57):
        put(tone(m, (s["you"] - s["s15"]) / FPS, "stab"), s["s15"], 0.13, 0.4)
    tune(s["s15"] + 8, [(0, 74, 1), (1.5, 73, 1)], 0.16, "bell")
    put(BOOM, s["you"], 1.0, 0.45)
    for j, m in enumerate((38, 50, 56, 62, 63)):
        put(tone(m, 2.3, "stab"), s["you"], 0.2, 0.5, 0.2 * (j - 2))
    for f in (s["s16"] + 12, s["s16"] + 40):
        put(KICK, f, 0.5, 0.1)
        put(KICK, f + 6, 0.32, 0.1)
    out = dry + convolve_st(wet, make_ir(1.4, 7)) * 0.8
    out = hp(out, 32)
    out = np.tanh(out * 1.15) / 1.15
    k = ns(12 / FPS)
    out[:, -k:] *= ramp(k)[::-1]
    return out
