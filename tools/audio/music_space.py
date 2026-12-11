# What If 06 "No Spacesuit" music (helpers copied from music_sleep.py, which stays untouched; instruments_ant2 imported read-only).
# ALL ORIGINAL, synthesized here, no real songs. A VERY quiet, tense-curious D-minor world: glass pads, a low drone, a few sparse
# vibes / music-box / piano notes. The idea (owner): music is the one thing that "plays" in the silence of vacuum, so it stays small.
# v3 (2026-12-11): the parts that were authored for v2 keep their v2 frames and are moved with `off` (127-1203 +198, 1306-2019 +95);
# NEW: myths 126-246 (a light pizzicato / vibes ragtime tiptoe for the black-and-white gags, a hard stop at the cut), nasa 246-335 (a clean
# silence, then a small warm Dmaj pad), lab 2114-end (the 1960s chamber: drone, tension, then a warm resolve when the air comes back);
# GONE: blood (sB), the rescue's winch + air resolve (s10), the final loop.
#   inside 0-70 (a low rising drone, cut by the hatch) | [A1b blow-out 70-126: no music, the heart] | myths 126-246 | nasa 246-335 |
#   scale (v2 100-275) | breath hold (v2 262-445) | ears/belly/burp | X-ray | balloon skin | bubbles | thermos | sun | window |
#   blackout (out from ~1790 v2) | hope (v2 rescue 1888-2019, cut at the 1960s) | the 1960s chamber with the warm resolve on the air.
#   python tools/audio/music_space.py   -> videos/06-no-spacesuit/audio/music.wav (before ducking)
import hashlib
import os
import sys
import numpy as np
from dsp_ant2 import SR, TAU, ns, tt, rng, dbg, lp, hp, bp, pan, st, place, fades, make_ir, convolve_st, integrated, momentary_max, \
    smooth_noise, phase, write_wav, colored
from instruments_ant2 import pluck, vibes, glock, brush, snare, musicbox
import beats_space

BT = beats_space.Beats()
B = BT.B
FPS = beats_space.FPS
N = ns(BT.DUR)
TOTAL = BT.TOTAL
SEG = BT.SEG
W = BT.W
HERE = os.path.dirname(os.path.abspath(__file__))
AUD = beats_space.AUD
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


def mk(name, f0, f1, level, desc, seed, mode="int", verb=0.4, tail=3.0, off=0):
    P_R[0] = rng(seed)
    return Part(name, f0, f1, level, mode=mode, tail=tail, desc=desc, verb=verb, off=off)


# ================================================================ parts (frames absolute, 30 fps)
def inside():
    P = mk("inside", 0, 70, -30, "inside the airlock: a very low D drone + a thin fifth that rises until the hatch bangs (cut at 63)", 11)
    P.put(drone(hz("D2"), 2.4, P_R[0], att=1.2, rel=0.2), 0, 1.0)
    P.put(drone(hz("A2"), 2.2, P_R[0], att=1.8, rel=0.2), 6, 0.5)
    P.gain_curve([(0, 0.0), (20, 0.7), (55, 1.0), (62, 1.0), (64, 0.0), (70, 0.0)])
    return [P]


def scale():
    P = mk("scale", 100, 275, -21, "THE scale shot (silence + heartbeat + this): a wide suspended D pad, a glass shimmer, lone slow notes (A4, F5, E5, D5) as the camera pulls back", 12, verb=0.7, off=198)
    padp(P, ["D2", "A2", "E3", "A3"], 100, 270, 1.0, att=3.0, rel=2.5, warm=650)
    padp(P, ["D4", "A4", "E5"], 126, 270, 0.45, att=3.5, rel=2.5, warm=1200)
    P.put(glass([hz("A5"), hz("E6")], 5.0, P_R[0], att=3.5, rel=2.0), 135, 0.35)
    for f, nt, v in ((140, "A4", 0.22), (170, "F5", 0.2), (200, "E5", 0.2), (228, "D5", 0.22)):
        note(P, f, nt, "vibes", v, 3.0, p=0.15)
    P.gain_curve([(100, 0.0), (128, 1.0), (256, 1.0), (275, 0.0)])
    return [P]


def hold():
    P = mk("hold", 262, 445, -25, "breath hold: a D-minor tremolo pad + a low drone that tighten as the chest swells (335) and the lungs tear (359), "
           "a cut at the blow-out (398) and a falling ice shimmer after it", 13, verb=0.5, off=198)
    padp(P, ["D2", "A2", "D3", "F3"], 262, 396, 0.9, att=1.8, rel=0.4, warm=500, trem=0.35, trem_hz=4.2)
    P.put(glass([hz("A5"), hz("Bb5"), hz("E6")], 4.4, P_R[0], att=3.6, rel=0.3), 262, 0.4)
    P.put(glass([hz("C#6"), hz("Eb6")], 2.2, P_R[0], att=1.6, rel=0.2), 345, 0.35)
    P.gain_curve([(262, 0.0), (292, 0.7), (335, 1.0), (362, 1.4), (395, 1.5), (397, 0.0), (445, 0.0)])
    r = P_R[0]
    for k, nt in enumerate(("D6", "A6", "F6", "E6", "C6", "A5", "F5")):
        note(P, 399 + k * 5, nt, "glock", 0.12 - 0.012 * k, 1.8, p=((-1) ** k) * 0.4)
    padp(P, ["D3", "A3", "E4"], 402, 445, 0.6, att=1.2, rel=1.5, warm=600)
    return [P]


def comic():
    P = mk("comic", 443, 585, -27, "ears pop / belly / burp: a light curious D-minor pizzicato tiptoe over a soft pad (a descending plink on the ear pop 458, "
           "a low comic bwomp on the burp 557, a tiny plink on the puff 563)", 14, verb=0.4, off=198)
    padp(P, ["D3", "F3", "A3", "C4"], 443, 583, 0.6, att=1.5, rel=1.2, warm=700)
    steps = ["D4", "F4", "A4", "G4", "F4", "E4", "D4", "A3"]
    for k, f in enumerate(range(456, 556, 12)):
        note(P, f, steps[k % len(steps)], "pluck", 0.28, 0.7, p=-0.3 + 0.1 * (k % 6))
    note(P, 458, "A5", "glock", 0.18, 1.2, p=-0.5)
    note(P, 461, "E5", "glock", 0.16, 1.2, p=0.5)
    note(P, 557, "D2", "pluck", 0.5, 0.9)
    note(P, 563, "A5", "glock", 0.12, 0.8, p=0.3)
    P.gain_curve([(443, 0.0), (456, 1.0), (572, 1.0), (585, 0.0)])
    return [P]


def xray():
    P = mk("xray", 583, 760, -25, "X-ray: eerie curious glass pad (Dm9) + a slow music-box arpeggio D5-F5-A5-C6; at 'pull' (717) the blood goes blue: Gb/Bb colours, the pad darkens", 15, verb=0.6, off=198)
    padp(P, ["D3", "F3", "A3", "C4", "E4"], 583, 720, 0.9, att=2.5, rel=1.5, warm=800)
    padp(P, ["Bb2", "F3", "Gb3", "Db4"], 716, 760, 0.9, att=1.2, rel=2.0, warm=600)
    arp = ["D5", "F5", "A5", "C6", "A5", "F5"]
    for k, f in enumerate(range(592, 716, 18)):
        note(P, f, arp[k % len(arp)], "box", 0.22, 1.8, p=0.3 * (-1) ** k)
    for k, f in enumerate((720, 738)):
        note(P, f, ("Gb5", "Db5")[k], "box", 0.2, 2.0, p=0.2)
    P.gain_curve([(583, 0.0), (600, 1.0), (730, 1.0), (760, 0.0)])
    return [P]


def balloon():
    P = mk("balloon", 757, 947, -26, "bracing + balloon skin: a held low D (bracing), playful rising vibes bloops as the skin puffs (830-880), then a warm Bb pad on the relieved nod (900-934)", 16, verb=0.4, off=198)
    P.put(drone(hz("D2"), 1.2, P_R[0], att=0.5, rel=0.5), 757, 0.8)
    padp(P, ["D3", "A3", "F4"], 757, 830, 0.5, att=1.0, rel=0.6, warm=600)
    for k, nt in enumerate(("D4", "E4", "F4", "A4", "Bb4", "D5", "F5")):
        note(P, 832 + k * 7, nt, "vibes", 0.2 + 0.015 * k, 1.0, p=0.2 * (-1) ** k)
    padp(P, ["Bb2", "F3", "D4", "Bb4"], 896, 947, 0.9, att=0.9, rel=2.0, warm=900)
    note(P, 912, "D5", "box", 0.15, 1.5)
    note(P, 931, "F5", "box", 0.15, 1.5)
    P.gain_curve([(757, 0.0), (770, 1.0), (940, 1.0), (947, 0.0)])
    return [P]


def bubbles():
    P = mk("bubbles", 945, 1205, -27, "spit / tears / water boil: a quiet Am-Dm pad with tiny random glock sparkles (pentatonic D) that thicken toward the boil (1138), vapour thinning out to 1203", 17, verb=0.5, off=198)
    padp(P, ["A2", "E3", "A3", "C4"], 945, 1060, 0.7, att=2.0, rel=1.5, warm=700)
    padp(P, ["G2", "D3", "G3", "Bb3", "D4"], 1060, 1205, 0.8, att=2.0, rel=3.0, warm=700)
    r = P_R[0]
    notes_ = ["D5", "F5", "G5", "A5", "C6", "D6"]
    for f in sorted(r.integers(950, 1190, 26)):
        dens = 0.25 + 0.75 * min(1.0, (f - 950) / 190.0)
        note(P, int(f), notes_[int(r.integers(0, len(notes_)))], "glock", 0.08 * dens + 0.04, 1.2, p=float(r.uniform(-0.6, 0.6)))
    P.gain_curve([(945, 0.0), (965, 1.0), (1150, 1.0), (1205, 0.0)])
    return [P]


def thermos():
    P = mk("thermos", 1306, 1392, -26, "no freeze, the thermos: a calm wondering Gadd9 pad + three soft vibes notes (A4 1330, D5 1352, E5 1373 on the catch)", 19, verb=0.6, off=95)
    padp(P, ["G2", "D3", "A3", "B3"], 1306, 1392, 0.9, att=1.5, rel=2.0, warm=800)
    for f, nt in ((1330, "A4"), (1352, "D5"), (1373, "E5")):
        note(P, f, nt, "vibes", 0.2, 2.0, p=0.25)
    P.gain_curve([(1306, 0.0), (1325, 1.0), (1385, 1.0), (1392, 0.0)])
    return [P]


def sun():
    P = mk("sun", 1388, 1515, -23, "sunlight: a warm bright swell (Dmaj9, 1390-1420) as the shadow edge sweeps off him, then the burn (1448-1512): a tight D/Eb cluster tremolo that rises and stops at 1512", 20, verb=0.7, off=95)
    padp(P, ["D3", "A3", "E4", "F#4", "A4"], 1389, 1450, 1.0, att=1.0, rel=2.0, warm=1400)
    P.put(glass([hz("A5"), hz("E6"), hz("F#6")], 2.8, P_R[0], att=0.9, rel=1.4), 1396, 0.4)
    padp(P, ["D3", "Eb3", "A3", "D4", "Eb4"], 1448, 1512, 0.8, att=1.4, rel=0.15, warm=900, trem=0.5, trem_hz=6.5)
    P.gain_curve([(1388, 0.0), (1400, 1.0), (1446, 0.8), (1480, 0.8), (1510, 1.3), (1513, 0.0)])
    return [P]


def window():
    P = mk("window", 1512, 1646, -30, "the window: hushed inside (a low pad), nearly nothing outside (1560-1600, a muffled drone), a lone piano A3 / E4 on the thumps in the glass room", 21, verb=0.5, off=95)
    padp(P, ["D3", "A3", "C4"], 1512, 1562, 0.6, att=1.2, rel=1.0, warm=600)
    P.put(drone(hz("D2"), 1.5, P_R[0], att=0.4, rel=0.4), 1560, 0.5)
    note(P, 1612, "A3", "piano", 0.2, 3.0)
    note(P, 1632, "E4", "piano", 0.17, 3.0)
    P.gain_curve([(1512, 0.0), (1526, 1.0), (1558, 1.0), (1562, 0.15), (1598, 0.15), (1603, 0.0), (1608, 1.0), (1646, 0.8)])
    return [P]


def blackout():
    P = mk("blackout", 1644, 1860, -26, "blackout: a sad slow descent: sparse piano D4-C4-Bb3-A3-G3 (one per ~35 frames), a thinning Dm pad; the music is OUT from ~1790 (the blackout 1812-1853 is silence + the ringing)", 22, verb=0.8, off=95)
    padp(P, ["D2", "A2", "D3", "F3"], 1644, 1800, 0.8, att=2.0, rel=1.5, warm=500)
    for k, (f, nt) in enumerate(((1660, "D4"), (1695, "C4"), (1730, "Bb3"), (1765, "A3"), (1792, "G3"))):
        note(P, f, nt, "piano", 0.24 - 0.02 * k, 3.0, p=0.1)
    P.gain_curve([(1644, 0.0), (1664, 1.0), (1760, 1.0), (1792, 0.0), (1860, 0.0)])
    return [P]


def hope():
    P = mk("hope", 1888, 2019, -25, "the friend sees him (C9b, v2 rescue 1888-2019): from the 3rd heart beat a soft F-major pad that slowly rises with two music-box notes; it stops with the cut to the 1960s "
          "(the winch pulse and the air resolve of v2 are gone with the rescue)", 23, verb=0.7, off=95)
    padp(P, ["F2", "C3", "F3", "A3"], 1888, 2019, 0.7, att=3.0, rel=1.0, warm=650)
    padp(P, ["F2", "C3", "A3", "C4", "E4"], 1990, 2019, 0.9, att=0.8, rel=0.2, warm=800)
    for f, nt in ((1925, "C5"), (1985, "A4")):
        note(P, f, nt, "box", 0.15, 2.5, p=0.3)
    P.gain_curve([(1888, 0.0), (1905, 1.0), (2012, 1.1), (2019, 0.0)])
    return [P]


def myths():
    a, b = int(B["m_start"]), int(B["m_cut"])
    P = mk("myths", a, b, -23, "the three black-and-white myths (126-246): a light pizzicato / vibes ragtime tiptoe (Dm - A7, oom-pah), a plink on the eye pop, a rising run to the "
           "balloon bang, a major sparkle with the confetti, a HARD STOP at the cut to silence", 31, verb=0.15, tail=0.5)
    beat = 30 * 60.0 / 126
    pop, bang = int(B["m_pop"]), int(B["m_bang"])
    for k in range(0, 20):
        fb = int(a + k * beat)
        if fb >= bang - 14:
            break
        dm = (k // 4) % 2 == 0
        if k % 2 == 0:
            note(P, fb, ("D2" if dm else "A2") if k % 4 in (0, 1) else ("A2" if dm else "D2"), "pluck", 0.42, 0.5)
            note(P, fb, ("A4", "D5", "F5", "E5")[(k // 2) % 4] if dm else ("C#5", "E5", "A4", "G4")[(k // 2) % 4], "vibes", 0.2, 0.5, p=0.25 * (-1) ** (k // 2))
        else:
            for nt in (("D4", "F4", "A4") if dm else ("E4", "G4", "C#5")):
                note(P, fb, nt, "pluck", 0.2, 0.35, p=0.1)
    note(P, pop, "A5", "glock", 0.2, 1.0, p=-0.3)
    note(P, pop + 2, "E6", "glock", 0.16, 1.0, p=0.3)
    kon = int(B["m_kettle_on"])
    for k, nt in enumerate(("A4", "Bb4", "B4", "C5", "Db5", "D5", "Eb5", "E5", "F5", "Gb5", "G5")):          # the kettle's rising run into the bang
        f = bang - 14 + k * 1.2
        if f < bang - 1:
            note(P, int(f), nt, "pluck", 0.2 + 0.02 * k, 0.3)
    for nt in ("D4", "F#4", "A4", "D5", "F#5"):                                                      # the bang's major 'ta-da' (a hair after it)
        note(P, bang + 1, nt, "vibes", 0.22, 1.6, p=0.2)
    for k, nt in enumerate(("A6", "F#6", "D6", "A5", "F#5", "D5", "A4")):                          # confetti sparkle falling
        note(P, bang + 5 + k * 3, nt, "glock", 0.1, 1.0, p=(-0.4, 0.0, 0.4)[k % 3])
    P.gain_curve([(a, 0.0), (a + 2, 1.0), (b - 3, 1.0), (b - 1, 0.0), (b, 0.0)])
    return [P]


def nasa():
    a = int(B["m_cut"])
    P = mk("nasa", a, a + 100, -30, "NASA says no (246-335): clean silence first, then a small warm Dmaj pad as he checks himself, two soft vibes notes; it melts into the scale shot's pad", 32, verb=0.9, tail=3.0)
    padp(P, ["D3", "A3", "D4", "F#4"], a + 14, a + 100, 0.8, att=1.8, rel=2.5, warm=900)
    note(P, a + 22, "F#5", "vibes", 0.16, 2.5, p=-0.2)
    note(P, a + 56, "A5", "vibes", 0.14, 2.5, p=0.2)
    P.gain_curve([(a, 0.0), (a + 12, 0.0), (a + 36, 1.0), (a + 80, 1.0), (a + 100, 0.0)])
    return [P]


def lab():
    a, la, ca = int(SEG["s11"]), int(W["lost"]), int(B["c_air"])
    lv = int(B["c_lever"])
    P = mk("lab", a, TOTAL, -28, "the 1960s chamber (2114-end): a low D drone + a slow Dm pad, tension from the hose pop (W.lost) to the lever, a warm Bbmaj7 -> Dmaj resolve with the air coming back "
           "(c_air), two vibes notes + a glock, holds and fades with the picture", 24, verb=0.6, tail=3.0)
    P.put(drone(hz("D2"), 7.0, P_R[0], att=1.5, rel=1.5), a, 0.7)
    padp(P, ["D3", "A3", "D4", "F4"], a + 1, la, 0.6, att=2.5, rel=1.0, warm=600)
    padp(P, ["D3", "Eb3", "A3", "Bb3", "D4"], la - 2, ca, 0.8, att=1.4, rel=0.3, warm=800, trem=0.35, trem_hz=5.5)
    P.put(thump_note(), lv, 0.6)
    padp(P, ["Bb2", "F3", "D4", "A4"], ca + 1, ca + 34, 1.0, att=0.6, rel=2.0, warm=1100)
    padp(P, ["D3", "A3", "D4", "F#4", "A4"], ca + 30, FADE1, 0.95, att=1.8, rel=2.5, warm=1200)
    note(P, ca + 5, "F5", "vibes", 0.22, 2.5, p=0.2)
    note(P, ca + 20, "D5", "vibes", 0.2, 2.5, p=-0.2)
    note(P, ca + 36, "A5", "glock", 0.12, 2.0, p=0.3)
    P.gain_curve([(a, 0.0), (a + 18, 1.0), (FADE0, 1.0), (FADE1, 0.0)])
    return [P]


def thump_note():
    t = tt(0.5)
    return st(np.sin(TAU * 50 * t * (1 + 0.3 * np.exp(-t / 0.05))) * np.exp(-t / 0.15) * 0.5)


PARTS = [inside, myths, nasa, scale, hold, comic, xray, balloon, bubbles, thermos, sun, window, blackout, hope, lab]
MUFFLE = (1560 + 95, 1604 + 95, 450.0)       # B7b: the bed is muffled (the pane of glass / a body-conducted world): low-passed blend


def source_hash():
    h = hashlib.sha1()
    for f in ("music_space.py", "instruments_ant2.py", "dsp_ant2.py", "beats_space.py"):
        h.update(open(os.path.join(HERE, f), "rb").read())
    h.update(open(beats_space.CACHE, "rb").read())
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
    import mix_space
    v = st(mix_space.load_voice())
    m, parts = render(integrated(v), print)
    os.makedirs(AUD, exist_ok=True)
    write_wav(os.path.join(AUD, "music.wav"), m)
    for p in parts:
        print(f"{p.name:<10} {p.f0:5d}-{p.f1:<5d} {p.level:+5.0f} LU ({p.mode})  {p.desc[:90]}")
    print(f"wrote {os.path.join(AUD, 'music.wav')} (before ducking)")


if __name__ == "__main__":
    main()
