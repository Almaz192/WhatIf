# What If 07 "Black Hole" music (voices + helpers copied from music_space.py, which stays untouched). ALL ORIGINAL, synthesized here,
# no real songs: a quiet D-minor space world: a pulsing drone for the pull, a music box for the light, wide fifths for the giant, a
# comic pizzicato for the noodle, silence at the edge, weightless glass inside, a frozen last tenth of a second, a falling music box for
# the atoms, a warm bloom for Cooper, two lonely piano notes for the empty end.
#   python tools/audio/music_hole.py   -> videos/07-black-hole/audio/music.wav (before ducking)
import hashlib
import os
import sys
import numpy as np
from dsp_ant2 import SR, TAU, ns, tt, rng, dbg, lp, hp, bp, pan, st, place, fades, make_ir, convolve_st, integrated, momentary_max, \
    smooth_noise, phase, write_wav, colored
from instruments_ant2 import pluck, vibes, glock, brush, snare, musicbox
import beats_hole

BT = beats_hole.Beats()
B = BT.B
FPS = beats_hole.FPS
N = ns(BT.DUR)
TOTAL = BT.TOTAL
SEG = BT.SEG
W = BT.W
HERE = os.path.dirname(os.path.abspath(__file__))
AUD = beats_hole.AUD
FADE0, FADE1 = BT.FADE0, BT.FADE1
LEVEL_OFFSET = 11.0


def S(f):
    return f / FPS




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
    """a stereo buffer for frames [f0, f1) (+ tail s); level = LU vs the voice; mode 'int' (integrated) or 'mom' (max momentary).
    off = frames added to every authored frame (draft 2: the draft-1 parts are authored in v1 frames and moved with MAP)"""

    def __init__(self, name, f0, f1, level, mode="int", tail=0.0, desc="", verb=0.3, off=0):
        self.off = off
        self.name, self.f0, self.f1, self.level, self.mode, self.desc, self.verb = name, f0 + off, f1 + off, level, mode, desc, verb
        self.t0 = S(self.f0)
        self.x = np.zeros((2, ns(S(f1 - f0) + tail)))

    def put(self, sig, frame, gain=1.0, p=0.0):
        sig = np.asarray(sig, float)
        sig = pan(sig, p) if sig.ndim == 1 else sig
        place(self.x, sig, S(frame + self.off) - self.t0, gain)

    def gain_curve(self, pts):
        t = self.t0 + np.arange(self.x.shape[1]) / SR
        self.x *= np.interp(t, [S(p[0] + self.off) for p in pts], [p[1] for p in pts])[None, :]


# ================================================================ helpers
def padp(P, notes, f0, f1, gain=1.0, att=1.5, rel=2.0, p=0.0, **kw):
    """a chord pad over frames [f0, f1)"""
    P.put(chord_pad(notes, S(f1 - f0), P_R[0], att=att, rel=rel, **kw), f0, gain, p)


P_R = [rng(1)]


def note(P, f, nt, kind="vibes", vel=0.3, dur=1.6, p=0.0, gain=1.0):
    r = P_R[0]
    fr = hz(nt) if isinstance(nt, str) else nt
    if kind == "vibes":
        y = vibes(fr, vel, r, dur, damp=dur * 0.7)
    elif kind == "glock":
        y = glock(fr, vel, r, dur)
    elif kind == "box":
        y = musicbox(fr, vel, r, dur)
    elif kind == "pluck":
        y = pluck(fr, vel, r, dur)
    elif kind == "piano":
        y = piano(fr, dur, r, vel=vel)
    else:
        raise ValueError(kind)
    P.put(y, f, gain, p)


def mk(name, f0, f1, level, desc, seed, mode="int", verb=0.4, tail=3.0):
    P_R[0] = rng(seed)
    return Part(name, f0, f1, level, mode=mode, tail=tail, desc=desc, verb=verb)


# ================================================================ parts (frames absolute, 30 fps)
def pull():
    P = mk("pull", 0, 210, -24, "hook + jetpack: a low D drone with a slow pulse that tightens; the pad opens on 'black hole' (46), climbs with the jet and falls back at 'backward' (186)", 31, verb=0.6)
    P.put(drone(hz("D2"), 6.6, P_R[0], att=0.4, rel=1.0), 0, 1.0)
    padp(P, ["D3", "A3", "Eb4"], 18, 85, 0.6, att=0.4, rel=1.5, warm=700)
    padp(P, ["D3", "F3", "A3", "D4"], 85, 160, 0.8, att=1.0, rel=0.8, warm=1000, trem=0.3, trem_hz=4.0)
    padp(P, ["C3", "Eb3", "G3", "C4"], 160, 206, 0.8, att=0.8, rel=1.5, warm=650)
    for k, f in enumerate(range(48, 206, 12)):
        t = tt(0.3)
        P.put(st(np.sin(TAU * 55 * t * (1 + 0.4 * np.exp(-t / 0.05))) * np.exp(-t / 0.1) * (0.35 + 0.04 * k)), f, 0.8)
    P.gain_curve([(0, 0.8), (46, 1.0), (134, 1.2), (186, 1.1), (210, 0.0)])
    return [P]


def light():
    P = mk("light", 204, 440, -25, "faster than light: a suspended wondering pad, a music-box line that climbs to 'light' (290) and then sinks when the light is swallowed (360); bare at 'black' (417)", 32, verb=0.7)
    padp(P, ["D2", "A2", "E3", "A3"], 204, 385, 0.9, att=1.5, rel=2.5, warm=700)
    padp(P, ["Bb2", "F3", "C4"], 300, 400, 0.7, att=1.5, rel=2.0, warm=800)
    for f, nt in ((212, "A4"), (232, "D5"), (252, "E5"), (272, "A5"), (290, "D6"), (326, "C6"), (344, "A5"), (358, "F5"), (372, "D5"), (386, "A4"), (404, "D4")):
        note(P, f, nt, "box", 0.2, 2.2, p=0.25 * (-1) ** (f // 20))
    P.put(drone(hz("D2"), 1.5, P_R[0], att=0.5, rel=0.5), 396, 0.6)
    P.gain_curve([(204, 0.0), (220, 1.0), (380, 1.0), (412, 0.45), (440, 0.4)])
    return [P]


def giant():
    P = mk("giant", 434, 715, -22, "the giant: wide slow organ-like fifths (D, then Bb, then F), stars of glockenspiel as the suns rush in, a warm F-major bloom on the ring (692)", 33, verb=0.8)
    padp(P, ["D2", "A2", "D3", "A3"], 434, 500, 1.0, att=0.8, rel=1.5, warm=800)
    padp(P, ["Bb1", "F2", "D3", "Bb3"], 496, 582, 1.1, att=0.8, rel=0.6, warm=900)
    padp(P, ["D2", "A2"], 582, 630, 0.8, att=0.6, rel=1.0, warm=400)
    padp(P, ["F2", "C3", "A3", "E4"], 622, 712, 0.8, att=2.0, rel=1.2, warm=900)
    padp(P, ["C4", "F4", "A4", "E5"], 684, 712, 0.7, att=0.5, rel=1.4, warm=1600)
    r = P_R[0]
    sc = ["D5", "F5", "A5", "C6", "D6", "F6"]
    for k in range(22):
        note(P, 500 + int(k * 3.4), sc[int(r.integers(0, 6))], "glock", 0.06 + 0.004 * k, 1.0, p=float(r.uniform(-0.7, 0.7)))
    for f, nt in ((644, "C5"), (660, "E5"), (676, "A5"), (692, "C6")):
        note(P, f, nt, "vibes", 0.22, 2.5, p=0.2)
    P.gain_curve([(434, 0.0), (444, 1.0), (575, 1.2), (584, 0.7), (625, 0.9), (692, 1.2), (706, 1.0), (715, 0.0)])
    return [P]


def noodle():
    P = mk("noodle", 712, 1000, -25, "the noodle: a light comic pizzicato tiptoe that stretches upward (837-910), a wobble on 'noodle', a proud little tag on the title (964)", 34, verb=0.35)
    line = ["D4", "F4", "A4", "F4", "G4", "Bb4", "A4", "E4"]
    for k, f in enumerate(range(716, 880, 11)):
        note(P, f, line[k % 8], "pluck", 0.3, 0.6, p=-0.3 + 0.2 * (k % 4))
        if k % 2 == 0:
            note(P, f, ("D3", "G2", "A2", "D3")[(k // 2) % 4], "pluck", 0.34, 0.8)
    for k, nt in enumerate(("D4", "Eb4", "E4", "F4", "F#4", "G4", "G#4", "A4")):
        note(P, 884 + int(k * 3.2), nt, "pluck", 0.26, 0.5, p=0.1 * k)
    for k, f in enumerate(range(914, 960, 11)):
        note(P, f, ("A4", "F4", "G4", "E4", "D4")[k % 5], "pluck", 0.28, 0.6)
    for f, nt in ((966, "D4"), (971, "F4"), (976, "A4"), (984, "D5")):
        note(P, f, nt, "vibes", 0.26, 1.2)
    padp(P, ["D3", "A3"], 712, 995, 0.35, att=1.0, rel=0.4, warm=500)
    P.gain_curve([(712, 1.0), (990, 1.0), (998, 0.0), (1000, 0.0)])
    return [P]


def edge():
    P = mk("edge", 997, 1156, -23, "back to the giant: the wide D pad, a calm Dmaj colour on 'the same' (1112), then it all rises into the edge and is cut at 1150", 35, verb=0.7)
    padp(P, ["D2", "A2", "D3", "F3"], 997, 1108, 1.0, att=0.8, rel=1.0, warm=750)
    padp(P, ["D2", "A2", "F#3", "A3"], 1104, 1136, 0.9, att=0.4, rel=0.8, warm=900)
    padp(P, ["D2", "Eb3", "A3", "D4", "Bb4"], 1124, 1150, 1.0, att=0.8, rel=0.1, warm=1100, trem=0.4, trem_hz=6.0)
    P.gain_curve([(997, 0.0), (1006, 1.0), (1120, 1.0), (1149, 1.6), (1152, 0.0)])
    return [P]


def inside_():
    P = mk("inside", 1200, 1418, -25, "inside: weightless glass, a slow vibes line that keeps falling back to the same note (D): every direction leads to the centre", 36, verb=0.9)
    P.put(glass([hz("D5"), hz("A5"), hz("E6")], 6.0, P_R[0], att=2.0, rel=2.0), 1202, 0.5)
    padp(P, ["D3", "A3", "E4", "F4"], 1204, 1320, 0.8, att=2.0, rel=2.0, warm=800)
    padp(P, ["Bb2", "F3", "D4", "A4"], 1318, 1412, 0.8, att=1.0, rel=2.0, warm=750)
    for f, nt in ((1226, "A4"), (1244, "F4"), (1262, "D4"), (1294, "C5"), (1308, "A4"), (1322, "D4"), (1346, "Bb4"), (1362, "F4"), (1378, "D4"), (1394, "D4")):
        note(P, f, nt, "vibes", 0.24, 2.4, p=0.2 * (-1) ** (f // 10))
    P.gain_curve([(1200, 0.0), (1222, 1.0), (1400, 1.0), (1418, 0.4)])
    return [P]


def thirty():
    P = mk("thirty", 1408, 1606, -23, "thirty seconds: a low pulse that races with the countdown and stops dead at 0:00.1 (1538); one frozen glass chord hangs in the last tenth of a second", 37, verb=0.8)
    P.put(drone(hz("D2"), 4.2, P_R[0], att=0.8, rel=0.1), 1408, 0.8)
    padp(P, ["D3", "F3", "A3"], 1412, 1500, 0.7, att=1.0, rel=0.8, warm=600, trem=0.3, trem_hz=4.0)
    padp(P, ["Bb2", "F3", "Bb3", "D4"], 1488, 1536, 0.9, att=0.8, rel=0.1, warm=1000, trem=0.4, trem_hz=7.0)
    f, k = 1429.0, 0
    while f < 1534:
        t = tt(0.26)
        P.put(st(np.sin(TAU * 55 * t * (1 + 0.4 * np.exp(-t / 0.05))) * np.exp(-t / 0.1) * (0.35 + 0.03 * k)), int(f), 0.8)
        f += 15.0 if f < 1487 else max(4.0, 12.0 - 1.1 * (k - 4)); k += 1
    P.put(glass([hz("D5"), hz("A5"), hz("Eb6")], 2.3, P_R[0], att=0.1, rel=1.0), 1539, 0.7)
    P.gain_curve([(1408, 0.0), (1428, 0.8), (1500, 1.0), (1534, 1.5), (1538, 0.0), (1540, 0.7), (1590, 0.6), (1606, 0.2)])
    return [P]


def atoms():
    P = mk("atoms", 1600, 1774, -22, "the stream of atoms: a music box that falls in endless small steps over a wide sad D-minor pad, beautiful and cold; then the giant's fifths and one tiny bright note on '+ 1'", 38, verb=0.9)
    padp(P, ["D2", "A2", "F3", "A3", "E4"], 1602, 1690, 1.0, att=0.6, rel=1.5, warm=900)
    padp(P, ["Bb1", "F2", "D3", "F3"], 1686, 1768, 0.9, att=0.5, rel=1.2, warm=700)
    sc = ["D6", "C6", "A5", "F5", "E5", "D5", "C5", "A4", "F4", "E4", "D4", "C4", "A3"]
    for k in range(24):
        note(P, 1624 + int(k * 2.7), sc[min(12, k // 2)] if k % 2 == 0 else sc[min(12, k // 2 + 2)], "box", 0.17, 1.6, p=0.6 * (-1) ** k)
    note(P, 1728, "D6", "glock", 0.2, 1.8, p=0.1)
    P.gain_curve([(1600, 0.0), (1612, 1.0), (1680, 1.1), (1700, 0.9), (1762, 0.9), (1774, 0.0)])
    return [P]


def cooper():
    P = mk("cooper", 1770, 2033, -23, "Cooper: a curious pulse, then a soft warm F-major bloom for the gentler centre, it sinks at 'not enough', rises again in fifths while the net assembles and opens wide at 'catch' (2008); cut at 2032. Original, not a film quote", 39, verb=0.8)
    padp(P, ["D3", "A3", "E4"], 1774, 1868, 0.8, att=0.8, rel=1.0, warm=800, trem=0.25, trem_hz=3.0)
    for k, f in enumerate(range(1776, 1862, 12)):
        note(P, f, ("D4", "A4", "E4", "A4")[k % 4], "pluck", 0.22, 0.8, p=0.3 * (-1) ** k)
    padp(P, ["F2", "C3", "A3", "C4", "G4"], 1866, 1930, 1.0, att=0.6, rel=1.2, warm=1200)
    for f, nt in ((1878, "C5"), (1890, "E5"), (1904, "G5")):
        note(P, f, nt, "vibes", 0.22, 2.2)
    padp(P, ["E2", "Bb2", "G3"], 1926, 1966, 0.8, att=0.6, rel=0.8, warm=500)
    padp(P, ["Bb2", "F3", "D4"], 1962, 2010, 0.9, att=0.6, rel=0.4, warm=1000)
    for f, nt in ((1967, "D5"), (1975, "F5"), (1983, "A5"), (1991, "C6"), (1999, "D6")):
        note(P, f, nt, "box", 0.2, 1.6, p=0.2)
    padp(P, ["F2", "C3", "F3", "A3", "C4", "G4"], 2006, 2031, 1.3, att=0.15, rel=0.1, warm=1700)
    P.gain_curve([(1770, 0.0), (1780, 0.9), (1864, 0.9), (1880, 1.1), (1926, 1.0), (1955, 0.7), (2006, 1.3), (2028, 1.3), (2032, 0.0)])
    return [P]


def nobody():
    P = mk("nobody", 2032, TOTAL, -27, "nobody: emptiness; one low D and two lonely piano notes, unresolved, then nothing", 40, verb=1.0)
    P.put(drone(hz("D2"), 3.8, P_R[0], att=0.6, rel=1.5), 2036, 0.7)
    note(P, 2064, "A3", "piano", 0.3, 3.0)
    note(P, 2100, "E4", "piano", 0.26, 3.0, p=0.1)
    P.gain_curve([(2032, 0.0), (2046, 1.0), (TOTAL, 1.0)])
    return [P]


PARTS = [pull, light, giant, noodle, edge, inside_, thirty, atoms, cooper, nobody]
MUFFLE = (-100, -90, 450.0)       # (no muffled shot in this video)


def source_hash():
    h = hashlib.sha1()
    for f in ("music_hole.py", "instruments_ant2.py", "dsp_ant2.py", "beats_hole.py"):
        h.update(open(os.path.join(HERE, f), "rb").read())
    h.update(open(beats_hole.CACHE, "rb").read())
    return h.hexdigest()[:12]


def render(v_ref, log=print):
    dry = np.zeros((2, N))
    send = np.zeros((2, N))
    parts = []
    for fn in PARTS:
        for p in fn():
            cur = integrated(p.x) if p.mode == "int" else momentary_max(p.x)
            g = v_ref + p.level + LEVEL_OFFSET - cur if np.isfinite(cur) else 0.0
            p.gain = g
            place(dry, p.x * dbg(g), p.t0)
            place(send, p.x * dbg(g) * p.verb, p.t0)
            parts.append(p)
        log(f"music: {fn.__name__} done")
    ir = make_ir(rt60=1.9, seed=79, pre=0.015, hf=1.2, early=[(0.021, 0.3, -0.5), (0.037, 0.25, 0.5), (0.061, 0.2, 0.0)])
    t_f = np.arange(N) / SR * FPS
    out = hp(dry + 0.5 * convolve_st(send, ir), 30, 2)
    a, b, fc = MUFFLE
    m = np.clip(np.minimum((t_f - a) / 5.0, (b - t_f) / 5.0), 0, 1)       # 1 inside the muffled shot, 5-frame ramps
    out = out * (1 - m)[None, :] + lp(out, fc, 2) * m[None, :]
    g = np.cos(np.pi / 2 * np.clip((t_f - FADE0) / (FADE1 - FADE0), 0, 1))   # fades with the picture, silence after
    return fades(out * g[None, :], 0.003, 0.003), parts


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:  # noqa
        pass
    import mix_hole
    v = st(mix_hole.load_voice())
    m, parts = render(integrated(v), print)
    os.makedirs(AUD, exist_ok=True)
    write_wav(os.path.join(AUD, "music.wav"), m)
    for p in parts:
        print(f"{p.name:<10} {p.f0:5d}-{p.f1:<5d} {p.level:+5.0f} LU ({p.mode})  {p.desc[:90]}")
    print(f"wrote {os.path.join(AUD, 'music.wav')} (before ducking)")


if __name__ == "__main__":
    main()
