# What If 04 "Ten Million" music (helpers copied from music_last.py, which stays untouched; the instruments of
# instruments_ant2.py are imported read-only). ALL ORIGINAL, synthesized here: a sneaky low "heist" groove - a
# pizzicato / muted upright bass riff, a soft brushed kit (felt kick, brush swishes, hi-hat ticks, finger snaps), light
# clicks, vibraphone stabs - then a sunny F-major turn, a sudden cut, a tense low pulse and a soft "oh no" sting. No real
# songs or melodies; the riffs and chord moves are generic (D minor: Dm9 - Gm - Bbmaj7 - A7; F major: I - vi - ii - V).
# Grid: 100 bpm, one beat = 18 frames, one bar = 72 frames, bars from frame 6 (so the groove lands on the motel at 150);
# v4 (2026-12-07): from groove 2 on the grid moves with the picture (s4-s9 = v3 + SHIFT = 60 frames). Every section edge
# is a SEG / W / beats_ten.EVENTS anchor, so a retimed edit moves the score with it.
#   hook        0-150    the truck hit, a muted bass pulse that builds (ticks, rim clicks, the riff, a chromatic run up
#                        and a brush roll) into ...
#   groove      150-595  the full sneaky groove (motel, mirror, the gas station); a stop-time break + a plink on the ten
#                        on the tray / his glance up at the camera (524), back in until the till drawer shuts (595)
#   groove2     606-1060 back with the new passport (s4 + 7); stop-time breaks on the bank's warning (866) and the
#                        pulled-back finger (961)
#   sunny      1060-1391 the car wash and "two years later": relaxed F major (walking pizz, brushes, vibes, a glock
#                        sparkle on "beach"), thinner at the airport - CUT on the red scan (1391): near-silence, a
#                        barely-there low drone to s10
#   pulse      1482-1744 the flashback: a low heartbeat pulse + dark pad through the bank (the machine stops on his ten
#                        1618: a swell, rim ticks), 8th pulses over the gas station footage (1650) building to the
#                        freeze on his face (1705: the hit), a suspended chord held on "ten million dollars" (1744-1800)
#   sting      1800-1920 two last soft pulses into the first cuff (1812), the "oh no" sting on "caught" (1817),
#                        decaying into the fade (1894-1914)
#   python tools/audio/music_ten.py   -> videos/04-ten-million/audio/music.wav (before ducking) + part levels
import hashlib
import os
import sys
import numpy as np
from dsp_ant2 import SR, TAU, ns, tt, rng, dbg, lp, hp, bp, pan, st, place, fades, make_ir, convolve_st, integrated, momentary_max, \
    smooth_noise, phase, write_wav, colored
from instruments_ant2 import pluck, vibes, glock, brush, snare
import beats_ten

BT = beats_ten.Beats()
B = BT.B
FPS = beats_ten.FPS
N = ns(BT.DUR)
TOTAL = BT.TOTAL
SEG = BT.SEG
HERE = os.path.dirname(os.path.abspath(__file__))
AUD = beats_ten.AUD
FADE0, FADE1 = BT.FADE0, BT.FADE1
LEVEL_OFFSET = 11.0


def S(f):
    return f / FPS


def b(name, default, off=0):
    return BT.beat(name, default, off)


# ---------------------------------------------------------------- voices + part container (copied from music_ant2.py)
def m2f(m):
    return 440.0 * 2 ** ((m - 69) / 12.0)


NOTE = {"C": 0, "C#": 1, "Db": 1, "D": 2, "D#": 3, "Eb": 3, "E": 4, "F": 5, "F#": 6, "Gb": 6, "G": 7, "G#": 8, "Ab": 8, "A": 9, "A#": 10, "Bb": 10, "B": 11}


def nm(s):
    return 12 * (int(s[-1]) + 1) + NOTE[s[:-1]]


def hz(s):
    return m2f(nm(s))


# ================================================================ voices (from music_onoda.py)
_TABLES = {}


def wt_osc(f, weights, r, ph0=None):
    key = tuple(np.round(weights, 5))
    tab = _TABLES.get(key)
    if tab is None:
        x = np.arange(4096) / 4096
        tab = sum(w * np.sin(TAU * (k + 1) * x) for k, w in enumerate(weights))
        tab = np.append(tab, tab[0])
        _TABLES[key] = tab
    ph = np.cumsum(f) / SR + (r.uniform() if ph0 is None else ph0)
    idx = (ph % 1.0) * 4096
    return np.interp(idx, np.arange(4097), tab)


def pad_note(f0, dur, r, att=1.5, rel=2.0, warm=900.0, detune=6.0, voices=3, air=0.0, trem=0.0, trem_hz=6.5):
    n = ns(dur + rel)
    t = np.arange(n) / SR
    K = max(1, int(min(28, 5000 / f0)))
    w = np.array([(1 / k) / (1 + (k * f0 / warm) ** 2) for k in range(1, K + 1)])
    out = np.zeros((2, n))
    for vi in range(voices):
        dc = (vi - (voices - 1) / 2) * detune * 2 / max(1, voices - 1)
        cents = dc + 2.5 * np.sin(TAU * r.uniform(0.1, 0.3) * t + r.uniform(0, TAU))
        y = wt_osc(f0 * 2 ** (cents / 1200), w, r)
        out += pan(y, (vi - (voices - 1) / 2) * 0.55)
    if air:
        out += air * bp(np.stack([colored(n, r, 0.8), colored(n, r, 0.8)]), f0 * 2, f0 * 8, 1)
    e = np.ones(n)
    a = ns(att)
    e[:a] = (0.5 - 0.5 * np.cos(np.pi * np.arange(a) / a))
    d = ns(dur)
    e[d:] *= np.exp(-np.arange(n - d) / SR / (rel / 4))
    if trem:
        e *= 1 - trem * (0.5 + 0.5 * np.sin(TAU * trem_hz * t + r.uniform(0, TAU)))
    return out * e[None, :] / voices


def chord_pad(notes, dur, r, **kw):
    ys = [pad_note(hz(x) if isinstance(x, str) else x, dur, r, **kw) for x in notes]
    n = max(y.shape[1] for y in ys)
    out = np.zeros((2, n))
    for y in ys:
        out[:, :y.shape[1]] += y
    return out / np.sqrt(len(ys))


def drone(f, dur, r, att=2.0, rel=2.5, beat=0.15):
    n = ns(dur + rel)
    t = np.arange(n) / SR
    y = np.sin(TAU * f * t) + 0.5 * np.sin(TAU * (f + beat) * t + 1.0) + 0.25 * np.sin(TAU * 2 * f * t + 0.3) + 0.06 * np.sin(TAU * 3 * f * t)
    e = np.clip(t / att, 0, 1) ** 2 * np.clip((dur + rel - t) / rel, 0, 1) ** 1.5
    return st(y * e)


def glass(freqs, dur, r, att=2.5, rel=1.5):
    n = ns(dur + rel)
    t = np.arange(n) / SR
    out = np.zeros((2, n))
    for f in freqs:
        tr = 0.65 + 0.35 * np.sin(TAU * r.uniform(0.15, 0.5) * t + r.uniform(0, TAU))
        y = (np.sin(TAU * f * t) + 0.15 * np.sin(TAU * 2.01 * f * t)) * tr
        out += pan(y, r.uniform(-0.6, 0.6))
    e = np.clip(t / att, 0, 1) ** 2 * np.clip((dur + rel - t) / rel, 0, 1)
    return out * e[None, :] / np.sqrt(len(freqs))


def felt(f, r, vel=0.5, dur=1.6):
    t = tt(dur)
    y = sum((1 / k ** 1.6) * np.exp(-t / (0.5 / k)) * np.sin(TAU * k * f * t + r.uniform(0, TAU)) for k in range(1, 7))
    y += lp(r.standard_normal(len(t)), 400, 2) * np.exp(-t / 0.01) * 0.25
    return fades(lp(y, 1200, 1) * vel * np.clip(t / 0.006, 0, 1), 0.0005, 0.3)


def piano(f, dur, r, vel=0.45, rel=0.35):
    n = ns(dur + rel + 0.05)
    t = np.arange(n) / SR
    Bc = 0.00012 * (f / 261.6) ** 0.9 + 0.00003
    K = int(min(26, 6500 / f))
    y = np.zeros(n)
    bright = 0.42 - 0.3 * vel
    nstr = 1 if f < 90 else (2 if f < 260 else 3)
    for k in range(1, K + 1):
        fk = k * f * np.sqrt(1 + Bc * k * k)
        if fk > SR * 0.42:
            break
        ak = (1 / k ** 0.9) * abs(np.sin(np.pi * k / 7.3)) * np.exp(-k * bright)
        t1 = 0.55 * (261.6 / f) ** 0.55 / (1 + 0.09 * k)
        t2 = 4.5 * (261.6 / f) ** 0.6 / (1 + 0.06 * k)
        env = 0.72 * np.exp(-t / t1) + 0.28 * np.exp(-t / t2)
        for s in range(nstr):
            dt = (s - (nstr - 1) / 2) * r.uniform(0.15, 0.35)
            y += ak / nstr * env * np.sin(TAU * fk * 2 ** (dt / 1200) * t + r.uniform(0, TAU))
    knock = lp(r.standard_normal(n), 1200 + 3000 * vel, 2) * np.exp(-t / 0.004) * 0.12 + np.sin(TAU * 90 * t) * np.exp(-t / 0.02) * 0.05
    y = (y + knock) * np.clip(t / 0.002, 0, 1)
    d = ns(dur)
    if d < n:
        y[d:] *= np.exp(-np.arange(n - d) / SR / (rel / 5))
    return fades(y * vel, 0.0005, 0.02)


# ================================================================ part container
class Part:
    """a stereo buffer for frames [f0, f1) (+ tail s); level = LU vs the voice; mode 'int' (integrated) or 'mom' (max momentary)"""

    def __init__(self, name, f0, f1, level, mode="int", tail=0.0, desc="", verb=0.3):
        self.name, self.f0, self.f1, self.level, self.mode, self.desc, self.verb = name, f0, f1, level, mode, desc, verb
        self.t0 = S(f0)
        self.x = np.zeros((2, ns(S(f1 - f0) + tail)))

    def put(self, sig, frame, gain=1.0, p=0.0):
        sig = np.asarray(sig, float)
        sig = pan(sig, p) if sig.ndim == 1 else sig
        place(self.x, sig, S(frame) - self.t0, gain)

    def gain_curve(self, pts):
        t = self.t0 + np.arange(self.x.shape[1]) / SR
        self.x *= np.interp(t, [S(p[0]) for p in pts], [p[1] for p in pts])[None, :]



# ================================================================ the grid + the kit
O, BEAT, BAR = 6, 18, 72          # bars from frame 6; 100 bpm
# v4 (2026-12-07): s4-s9 are the v3 picture moved later by exactly SHIFT frames (the v3 score's s4 started at 539), so
# from groove 2 on the bar grid moves with them (GRID = the current origin; heist() switches it after the gas station)
SHIFT = SEG["s4"] - 539
GRID = [O]


def bar(k, beat=0.0):
    return GRID[0] + BAR * k + BEAT * beat


def e8(k, i, swing=1.0):
    """the i-th eighth (0..7) of bar k, off-beats swung late by `swing` frames"""
    return bar(k) + 9 * i + (swing if i % 2 else 0.0)


def kick(r, vel=0.6):
    """a soft felt kick: a round 55 Hz thump with a short pitch drop and a muffled click"""
    t = tt(0.32)
    y = np.sin(phase(52 * (1 + 0.9 * np.exp(-t / 0.018)))) * np.exp(-t / 0.13) * np.clip(t / 0.002, 0, 1)
    y += lp(r.standard_normal(len(t)), 1500, 2) * np.exp(-t / 0.004) * 0.25
    return fades(y * vel, 0.0003, 0.04)


def hat(r, vel=0.3, open_=False):
    """a closed hi-hat tick (or a short open one): bright metallic noise"""
    d = 0.18 if open_ else 0.05
    t = tt(d)
    y = hp(r.standard_normal(len(t)), 7000, 2) * np.exp(-t / (0.06 if open_ else 0.012))
    y += sum(np.sin(TAU * f * t + r.uniform(0, TAU)) for f in (5410, 7930, 9870)) * 0.05 * np.exp(-t / 0.01)
    return fades(y * vel, 0.0002, 0.01)


def snap(r, vel=0.4):
    """a finger snap: a sharp mid-band crack + a tiny skin tick"""
    t = tt(0.08)
    y = bp(r.standard_normal(len(t)), 1200, 3800, 2) * np.exp(-t / 0.009) * np.clip(t / 0.0004, 0, 1)
    y += np.sin(TAU * 2100 * t) * np.exp(-t / 0.004) * 0.3
    return fades(y * vel, 0.0002, 0.01)


def rim(r, vel=0.4, f=1650.0):
    """a rim click / woodblock tick (the 'light clicks')"""
    t = tt(0.06)
    y = (np.sin(TAU * f * t) + 0.4 * np.sin(TAU * 2.7 * f * t)) * np.exp(-t / 0.008) + hp(r.standard_normal(len(t)), 3000) * np.exp(-t / 0.0008) * 0.5
    return fades(y * vel, 0.0002, 0.01)


def bass(f, r, vel=0.6, dur=0.42, mute=False):
    """the upright bass, pizzicato (mute = palm-muted short note): a plucked string + a round sub under it"""
    d = 0.2 if mute else dur
    y = pluck(f, vel, r, d + 0.15, bright=0.28 if mute else 0.4, pos=0.2)
    t = np.arange(len(y)) / SR
    y = y + np.sin(TAU * f * t) * np.exp(-t / (0.09 if mute else 0.22)) * 0.45 * vel
    y *= np.clip((d + 0.12 - t) / 0.08, 0, 1) ** 1.5
    return fades(lp(y, 2400 if mute else 3500, 1), 0.0005, 0.03)


def vib(nt, r, vel=0.35, dur=1.2, damp=None):
    return vibes(hz(nt), vel, r, dur, damp=damp, trem=4.8, trem_depth=0.2)


def stab(P, notes_, f, r, vel=0.22, damp=0.28, p=0.0):
    for k, nt in enumerate(notes_):
        P.put(vib(nt, r, vel, 1.0, damp), f + 0.3 * k, p=p + 0.12 * (k - len(notes_) / 2))


# ================================================================ the score
RIFF = {   # the bass riff, eighths (None = rest), D minor; the chromatic walk-ups are generic heist idiom
    "A": ["D2", None, "D2", "F2", None, "G2", "Ab2", "A2"],
    "B": ["D2", None, "A1", "C2", None, "D2", None, "F2"],
    "C": ["Bb1", None, "Bb1", "D2", None, "A1", "C#2", "E2"],
}
ORDER = "ABAC"
STOPS = []                         # (from, to) frames where the groove rests (stop-time)


def stopped(f):
    return any(a <= f < b_ for a, b_ in STOPS)


def groove_bars(Pb, Pk, Pv, k0, k1, r, until=None, kick3=True, snaps=True, vel=1.0, stabs=True, start=None):
    """the sneaky groove over bars [k0, k1): riff A B A C, felt kick on 1 (+3), brush swishes + snaps on 2 and 4, swung
    hat ticks, vibes stabs (Dm9 / Gm9 / Bbmaj7 - A7)"""
    for k in range(k0, k1):
        rf = RIFF[ORDER[k % 4]]
        for i, nt in enumerate(rf):
            f = e8(k, i)
            if nt and (until is None or f < until) and (start is None or f >= start) and not stopped(f):
                nxt = rf[(i + 1) % 8]
                Pb.put(bass(hz(nt), r, (0.62 if i in (0, 3) else 0.5) * vel, mute=nxt is not None), f)
        for i in range(8):
            f = e8(k, i)
            if (until is not None and f >= until) or (start is not None and f < start) or stopped(f):
                continue
            Pk.put(hat(r, (0.26 if i % 2 == 0 else 0.17) * vel), f, p=0.35)
            if i == 0 or (i == 4 and kick3):
                Pk.put(kick(r, 0.55 * vel), f)
            if i in (2, 6):
                Pk.put(brush(0.55 * vel, r, 0.22, swish=True), f - 2)
                if snaps:
                    Pk.put(snap(r, 0.32 * vel), f, p=-0.3)
        if not stabs:
            continue
        kind = ORDER[k % 4]
        f = e8(k, 3)
        if (until is None or f < until) and (start is None or f >= start) and not stopped(f):
            if kind == "A":
                stab(Pv, ["F4", "A4", "C5", "E5"], f, r, 0.2 * vel, p=0.2)
            elif kind == "B":
                stab(Pv, ["F4", "Bb4", "D5", "A5"], e8(k, 5), r, 0.18 * vel, p=-0.2)
            else:
                stab(Pv, ["D4", "F4", "A4", "C5"], e8(k, 1), r, 0.18 * vel, p=0.2)
                stab(Pv, ["C#4", "G4", "Bb4", "E5"], e8(k, 5), r, 0.2 * vel, p=-0.2)


def heist():
    r = rng(41)
    cut = b("d_alert", 1393) - 2                     # the red scan at the airport: everything stops dead
    end = cut + 10
    GRID[0] = O
    Pb = Part("bass", 0, end, -23, desc="pizzicato / palm-muted upright bass: the sneaky D-minor riff (hook build, groove, stop-time breaks), "
                                           f"a walking line in the sunny F-major part; cut dead on the red scan ({cut})", verb=0.15)
    Pk = Part("kit", 0, end, -27, desc="soft brushed kit: felt kick, brush swishes + finger snaps on 2 and 4, swung hi-hat ticks, rim clicks; "
                                           "a brush roll into the motel", verb=0.2)
    Pv = Part("vibes", 0, end, -25, desc="vibraphone stabs (Dm9, Gm9, Bbmaj7, A7) in the groove; sunny comping + a simple own melody in F "
                                             "major, a glock sparkle on 'beach'", verb=0.45)
    glance = b("g_glance", 524)                      # the gas station: the ten on the tray + his glance up at the camera
    shut = b("g_shut1", 595)                         # the till drawer shut: the end of the first groove
    g2 = SEG["s4"] + 7                               # groove 2 comes back 7 frames into s4 (v3: 546 = 539 + 7)
    STOPS[:] = [(glance - 1, glance + 16), (b("c_icon", 866) + 1, b("c_icon", 866) + 17), (b("c_pull", 961), b("c_pull", 961) + 13), (shut - 2, g2)]
    # ---- the hook (0-150): the truck hit, then a pulse that builds
    Pb.put(bass(hz("D2"), r, 0.8, 0.9), 1)
    Pb.put(bass(hz("D1") * 2, r, 0.5, 0.9), 1)
    Pk.put(brush(0.7, r, 0.3), 1)
    for i in range(1, 8):                                   # bar 0: muted D pulse, growing
        Pb.put(bass(hz("D2"), r, 0.32 + 0.04 * i, mute=True), e8(0, i))
    for i in range(4, 8):
        Pk.put(hat(r, 0.12 + 0.02 * i), e8(0, i), p=0.35)
    for f in (bar(0, 1), bar(0, 3)):
        Pk.put(rim(r, 0.3), f, p=-0.3)
    rf = RIFF["A"]                                           # bar 1: the riff + 16th ticks
    for i, nt in enumerate(rf[:4]):
        if nt:
            Pb.put(bass(hz(nt), r, 0.6, mute=rf[i + 1] is not None), e8(1, i))
    for j in range(16):
        f = bar(1) + 4.5 * j
        if f < bar(1, 2):
            Pk.put(hat(r, 0.14 + (0.08 if j % 4 == 0 else 0.0)), f, p=0.35)
    Pk.put(kick(r, 0.5), bar(1))
    Pk.put(rim(r, 0.35), bar(1, 1), p=-0.3)
    for j, nt in enumerate(["D3", "Eb3", "E3", "F3", "F#3", "G3", "G#3", "A3"]):     # the chromatic run up (114-150)
        Pb.put(bass(hz(nt), r, 0.42 + 0.04 * j, mute=True), bar(1, 2) + 4.5 * j)
    for j in range(15):                                                              # brush roll swell
        Pk.put(brush(0.18 + 0.035 * j, r, 0.12), bar(1, 2) + 2.3 * j)
    Pk.put(snare(0.35, r, 0.25), bar(1, 3) + 9, p=-0.2)
    # ---- the groove: motel, mirror, the gas station (150 - the till shut); a stop-time break + a plink on the ten
    # on the tray and his glance up at the camera, then back in until the drawer shuts
    groove_bars(Pb, Pk, Pv, 2, int(np.ceil((shut - O) / BAR)), r, until=shut - 2)
    Pv.put(vib("A5", r, 0.3, 1.6), glance + 1, p=0.2)
    Pb.put(bass(hz("A1"), r, 0.55, 0.6), glance - 1)       # the stop: one low note on the glance
    Pb.put(bass(hz("D2"), r, 0.55, 0.4), shut)             # the drawer shut: a last low D + a soft kick
    Pk.put(kick(r, 0.4), shut)
    # ---- groove 2: the passport, the town, the rules (s4 + 7 - the car wash), on the grid moved with the picture
    GRID[0] = O + SHIFT
    groove_bars(Pb, Pk, Pv, 7, 13, r, start=g2, kick3=False, vel=0.9)
    Pv.put(vib("D6", r, 0.3, 1.4), b("c_icon", 866) + 1, p=0.3)   # stop-time hits
    Pv.put(vib("Ab5", r, 0.22, 1.2), b("c_icon", 866) + 1, p=0.3)
    Pb.put(bass(hz("D2"), r, 0.6, 0.3), b("c_icon", 866) + 1)
    Pb.put(bass(hz("A1"), r, 0.5, 0.3), b("c_pull", 961))
    # bar 13 (942-1014): the turn to the sunny part - the riff thins out, a vibes run up into the car wash
    for i, nt in enumerate(["D2", None, "A1", None, "C2", None, "C2", "E2"]):
        if nt:
            Pb.put(bass(hz(nt), r, 0.5, mute=True), e8(13, i))
    for i in range(8):
        Pk.put(hat(r, 0.16 - 0.01 * i), e8(13, i), p=0.35)
    for j, nt in enumerate(["C5", "D5", "E5", "F5", "G5", "A5", "C6"]):
        Pv.put(vib(nt, r, 0.16 + 0.02 * j, 1.0), SEG["s7"] - 14 + 2 * j, p=-0.3 + 0.1 * j)
    # ---- sunny F major (1014-1332): car wash, two years later, the airport
    walk = [["F2", "A2", "C3", "E3"], ["D2", "F2", "A2", "C3"], ["G2", "Bb2", "D3", "F3"], ["C2", "E2", "G2", "Bb2"]]
    comp = [["E4", "A4", "C5"], ["F4", "A4", "C5"], ["F4", "Bb4", "D5"], ["E4", "Bb4", "D5"]]
    mel = [[("A5", 0), ("G5", 2), ("F5", 3)], [("D5", 0), ("F5", 2)], [("G5", 0), ("F5", 1), ("D5", 2)], [("C5", 0), ("E5", 2.5)],
           [("F5", 0), ("A5", 1.5), ("G5", 3)], [("F5", 0), ("D5", 2)], [("Bb5", 0), ("A5", 1), ("G5", 2)], [("A5", 0)]]
    for k in range(14, 19):
        kk = (k - 14) % 4
        thin = bar(k) >= SEG["s9"] + 30
        for q, nt in enumerate(walk[kk]):
            f = bar(k, q)
            if f < cut:
                Pb.put(bass(hz(nt), r, 0.5 if q else 0.58, 0.5), f)
        for i in range(8):
            f = e8(k, i, 1.5)
            if f >= cut:
                continue
            Pk.put(hat(r, 0.16 if i % 2 == 0 else 0.11), f, p=0.35)
            if i == 0 and not thin:
                Pk.put(kick(r, 0.42), f)
            if i in (2, 6):
                Pk.put(brush(0.42, r, 0.26, swish=True), f - 2)
        for f in (bar(k), e8(k, 3, 1.5)):
            if f < cut:
                stab(Pv, comp[kk], f, r, 0.15, damp=0.5, p=-0.15)
        if not thin:
            for nt, q in mel[(k - 14) % len(mel)]:
                f = bar(k, q)
                if f < cut:
                    Pv.put(vib(nt, r, 0.27, 1.8), f, p=0.15)
    bc = b("a_shades", 1319)
    for j, nt in enumerate(["F5", "A5", "C6", "F6"]):          # 'beach': a glock sparkle
        Pv.put(glock(hz(nt), 0.25 + 0.04 * j, r, 1.6), bc + 2.5 * j, p=-0.2 + 0.15 * j)
    # the red scan: everything stops dead
    for P in (Pb, Pk, Pv):
        P.gain_curve([(0, 1.0), (cut - 0.5, 1.0), (cut + 0.4, 0.0), (P.f1, 0.0)])
    return [Pb, Pk, Pv]


def tension():
    r = rng(43)
    S_ = SEG
    al = b("d_alert", 1393)
    # the near-silence at the airport: a barely-there low drone
    Dr = Part("airport_drone", al, S_["s10"] + 10, -36, desc="after the cut: near-silence - a barely-there low D drone under the officer", verb=0.3)
    Dr.put(drone(hz("D1") * 2, S(S_["s10"] - al), r, att=1.5, rel=0.5, beat=0.2), al + 4, 1.0)
    Dr.gain_curve([(al, 0.0), (al + 30, 0.7), (S_["s10"] - 6, 1.0), (S_["s10"] + 10, 0.0)])
    # the flashback pulse: the bank (s10) building to the freeze on his face, held on "ten million dollars" (s11a)
    p0, p1 = S_["s10"], S_["s11a"]
    stp, red1 = b("g_stop", 1618), b("g_red1", 1624)  # the counting machine stops on his ten, its row turns red
    foot = b("g_shop", 1650)                         # the security footage on the gas station's counter monitor
    pt = b("g_point1", 1682)                         # the cashier points at the screen
    fz = b("g_freeze", 1705)                         # the footage freezes on his face: the hit
    c0 = b("d_cuff0", 1812)
    Pp = Part("pulse", p0 - 4, TOTAL, -24, desc=f"the flashback: a low heartbeat pulse (pizz D + felt kick on every beat, rim ticks from the machine's "
                                              f"stop ({stp}), 8ths over the security footage ({foot})), building to the freeze on his face ({fz}); "
                                              f"two last soft pulses into the first cuff ({c0})", verb=0.2)
    k0 = int(np.ceil((p0 + 6 - GRID[0]) / BEAT))
    f = GRID[0] + BEAT * k0
    while f < fz - 4:
        u = (f - p0) / (fz - p0)
        Pp.put(bass(hz("D2"), r, 0.45 + 0.25 * u, mute=True), f)
        Pp.put(kick(r, 0.3 + 0.25 * u), f)
        if f >= foot and f + 9 < fz - 2:
            Pp.put(bass(hz("D2"), r, 0.35 + 0.2 * u, mute=True), f + 9)
        if f >= stp and f + 9 < fz - 2:
            Pp.put(rim(r, 0.08 + 0.1 * u, 2300), f + 9, p=0.4)
        f += BEAT
    Pp.put(bass(hz("D1") * 2, r, 0.85, 1.2), fz)               # the freeze: a hit
    Pp.put(kick(r, 0.7), fz)
    Pp.put(bass(hz("D1") * 2, r, 0.5, 1.6), p1)                # the cut to the evidence bag: one soft low D, held under "ten million"
    for f in (c0 - BEAT, c0):                                    # two last soft pulses into the first cuff
        Pp.put(bass(hz("D2"), r, 0.42, mute=True), f)
        Pp.put(kick(r, 0.3), f)
    Pp.gain_curve([(p0 - 4, 1.0), (FADE0, 1.0), (FADE1, 0.0)])
    # the dark pad under it
    Pd = Part("dark_pad", p0 - 4, TOTAL, -27, desc="a dark low pad: Dm - Bb ('truck') - Gm/D (the machine stops) - A (the dominant over the footage), "
                                                    "a suspended chord from the freeze held on 'ten million dollars...', D minor into the fade", verb=0.5)
    seq = [(p0, ["D2", "A2", "F3"]), (W_("truck", 1562), ["Bb1", "F2", "D3"]), (stp, ["G1", "D2", "Bb2"]), (foot, ["A1", "E2", "C#3", "G3"]),
           (fz, ["D2", "A2", "E3", "G3"]), (S_["s11b"], ["D2", "A2", "F3"])]
    for i, (f0, nts) in enumerate(seq):
        f1 = seq[i + 1][0] if i + 1 < len(seq) else TOTAL
        Pd.put(chord_pad(nts, S(f1 - f0) + 1.2, r, att=0.6, rel=1.0, warm=700, trem=0.25 if f0 >= foot else 0.0, trem_hz=6.0), f0 - 18, 0.6)
    Pd.gain_curve([(p0 - 4, 0.0), (p0 + 20, 0.8), (foot, 0.9), (fz - 2, 1.1), (fz + 10, 0.85), (p1 - 6, 0.85), (p1 + 6, 1.1), (S_["s11b"] - 8, 1.0), (S_["s11b"] + 6, 0.6), (FADE0, 0.6), (FADE1, 0.0)])
    # stings: the machine stopping on his ten, the cashier pointing at the camera, the freeze, "ten million"
    St = Part("stings", p0, TOTAL, -18, mode="mom", desc=f"soft vibes stings: the machine stops on his ten ({stp}, a swell into the red row), the "
                                                         f"cashier points at the camera ({pt}), the freeze on his face ({fz}), 'ten million'", verb=0.55)
    St.put(chord_pad(["A4", "Bb4", "D5"], S(red1 - stp) + 0.5, r, att=0.35, rel=0.9, warm=1800, air=0.06), stp, 0.5)
    stab(St, ["A4", "Bb4"], red1, r, 0.26, damp=None, p=0.1)
    St.put(vib("D6", r, 0.3, 1.6), pt, p=0.2)
    St.put(vib("A5", r, 0.22, 1.6), pt + 6, p=-0.1)
    stab(St, ["D4", "F4", "A4", "D5"], fz, r, 0.3, damp=None)
    St.put(vib("E5", r, 0.24, 2.2), W_("tenMillion", 1748) + 2, p=0.2)
    St.put(vib("A4", r, 0.2, 2.2), W_("tenMillion", 1748) + 20, p=-0.2)
    St.gain_curve([(p0, 1.0), (FADE0, 1.0), (FADE1, 0.0)])
    c1 = b("d_cuff1", 1817)
    Oh = Part("oh_no", c1 - 2, TOTAL, -16, mode="mom", desc=f"'caught' ({c1}): the soft 'oh no' sting - vibes A - Ab - G falling onto a D-minor "
                                                           "chord + a low pizz D, ringing out into the fade", verb=0.6)
    for j, nt in enumerate(["A4", "Ab4", "G4"]):
        Oh.put(vib(nt, r, 0.34 - 0.03 * j, 1.8), c1 + 1 + 6 * j, p=0.15 - 0.15 * j)
    stab(Oh, ["D4", "F4", "A4"], c1 + 20, r, 0.26, damp=None, p=-0.1)
    Oh.put(bass(hz("D2"), r, 0.7, 2.5), c1 + 20)
    Oh.put(chord_pad(["D3", "A3", "F4"], S(FADE1 - c1 - 18), r, att=0.5, rel=0.6, warm=900), c1 + 18, 0.25)
    Oh.gain_curve([(c1 - 2, 1.0), (FADE0, 1.0), (FADE1, 0.0)])
    return [Dr, Pp, Pd, St, Oh]


def W_(k, d):
    return BT.W.get(k, d)


PARTS = [heist, tension]


def source_hash():
    h = hashlib.sha1()
    for f in ("music_ten.py", "instruments_ant2.py", "dsp_ant2.py", "beats_ten.py"):
        h.update(open(os.path.join(HERE, f), "rb").read())
    h.update(open(beats_ten.CACHE, "rb").read())
    return h.hexdigest()[:12]


HEIST = ("bass", "kit", "vibes")


def render(v_ref, log=print):
    dry = np.zeros((2, N))
    send = {"heist": np.zeros((2, N)), "rest": np.zeros((2, N))}
    parts = []
    for fn in PARTS:
        for p in fn():
            cur = integrated(p.x) if p.mode == "int" else momentary_max(p.x)
            g = v_ref + p.level + LEVEL_OFFSET - cur if np.isfinite(cur) else 0.0
            p.gain = g
            place(dry, p.x * dbg(g), p.t0)
            place(send["heist" if p.name in HEIST else "rest"], p.x * dbg(g) * p.verb, p.t0)
            parts.append(p)
        log(f"music: {fn.__name__} done")
    ir = make_ir(rt60=1.8, seed=78, pre=0.015, hf=1.25, early=[(0.021, 0.3, -0.5), (0.037, 0.25, 0.5), (0.061, 0.2, 0.0)])
    t_f = np.arange(N) / SR * FPS
    cut = b("d_alert", 1393) - 2
    wet_h = convolve_st(send["heist"], ir) * (1 - np.clip((t_f - cut) / 8, 0, 1))[None, :]   # the red scan: even the room goes dead
    out = hp(dry + 0.5 * (wet_h + convolve_st(send["rest"], ir)), 30, 2)
    g = np.cos(np.pi / 2 * np.clip((t_f - FADE0) / (FADE1 - FADE0), 0, 1))   # fades with the picture, silence after
    return fades(out * g[None, :], 0.003, 0.003), parts


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:  # noqa
        pass
    import mix_ten
    v = st(mix_ten.load_voice())
    m, parts = render(integrated(v), print)
    os.makedirs(AUD, exist_ok=True)
    write_wav(os.path.join(AUD, "music.wav"), m)
    for p in parts:
        print(f"{p.name:<16} {p.f0:5d}-{p.f1:<5d} {p.level:+5.0f} LU ({p.mode})  {p.desc}")
    print(f"wrote {os.path.join(AUD, 'music.wav')} (before ducking)")


if __name__ == "__main__":
    main()
