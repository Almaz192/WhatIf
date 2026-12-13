# What If 08 "Infinite Luck" music (helpers copied from music_sleep.py / music_hole.py, which stay untouched; the instruments of
# instruments_ant2.py are imported read-only). ALL ORIGINAL, synthesized here, no real songs or melodies. The story in sound
# DRAFT 3 (the picture got silent windows, timeline.ts EXT: aplus 591-636, car 1041-1131, case 1307-1427, bus 1561-1636, photos 1747-1777): the frames in the section list
# below are the OLD (v1) frames; every part is moved to the new video (Part off / explicit T); the groove is re-anchored after each window and the windows have their
# own music: a light groove in aplus + bus, a celebration lift in car, a tension -> cash-burst lift in case, the Fm pad carried through photos. Lengths are all multiples of a beat (15 frames).
# (C major, 120 bpm: one beat = 15 frames, one bar = 60 frames; every section starts on a picture event and re-anchors its own grid):
#   intro     0-232    the wet night street: a barely-there warm pad + a few glints, nothing at frame 0 (the loop), a held breath before the coin
#   groove1   232-478  the coin is picked up (232): a light playful groove (bouncy pizz bass, brushed kit, vibes stabs); thins to sneaky pizz on the
#                      test + sweat (250-357), a silly tiptoe on the smiley (357-478)
#   groove2   478-738  "A+" (492 / WINS 1 at 494): a bright fanfare, the full groove with a vibes motif; the arena: a snare build to the spotlight (738)
#   suspense  738-858  the spotlight: a held glass chord + a heartbeat that tightens; cut on the throw (842-858): silence for the slow-mo (863-908)
#   groove3   908-1172 THE BANG (908): a full-band hit + a glock run, the brightest groove (WINS 2); a lighter pizz for the garage sale (996); a glock cascade on
#                      the painting (1134, WINS 3)
#   montage   1172-1306 the montage: the groove at full speed, a snare build, the WINS counter spin to 1,000 (1184-1210), a resolving run into "perfect"
#   perfect   1306-1417 "Life is perfect": warm sweet Cmaj7 pad + a slow motif; slips to Fm on "photos" (1396); cut dead at 1417
#   tense     1417-1540 the turn: no groove; a low tense pad, a slow pulse, one thin glass note
#   sad       1540-1690 sad piano (A minor), WINS turns red (1566)
#   hush      1690-1803 the coin goes back (1715): almost nothing, a low A ghost + two lonely notes
#   (rain only 1803-1895)
#   lift      1895-1925 "...and you laugh": a warm, free, happy lift (C major plucks, vibes, a warm pad)
#   soft      1925-2053 the split screen: the same motif, soft and slow on a music box + warm pad
#   settle    2053-TOTAL the loop shot: a quiet C add9 pad, two last notes, faded to nothing by the last frame (the s1 ambience carries the cut)
#   python tools/audio/music_luck.py   -> videos/08-infinite-luck/audio/music.wav (before ducking) + part levels
import hashlib
import os
import sys
import numpy as np
from dsp_ant2 import SR, TAU, ns, tt, rng, dbg, lp, hp, bp, pan, st, place, fades, make_ir, convolve_st, integrated, momentary_max, \
    smooth_noise, phase, write_wav, colored
from instruments_ant2 import pluck, vibes, glock, brush, snare, musicbox, cymbal
import beats_luck

BT = beats_luck.Beats()
B = BT.B
FPS = beats_luck.FPS
N = ns(BT.DUR)
TOTAL = BT.TOTAL                  # NEW (2518 frames = 83.933 s)
TOTAL_OLD = BT.TOTAL_OLD          # the v1 frame count (the parts after the windows are authored in v1 frames and moved by Part.off)
SEG = BT.SEG_OLD
W = BT.W_OLD
E = BT.EV
T = BT.toNew
HERE = os.path.dirname(os.path.abspath(__file__))
AUD = beats_luck.AUD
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


# ================================================================ the grid + the kit
O, BEAT, BAR = 0, 15, 60           # 120 bpm: one beat = 15 frames, one bar = 60 frames, bars from frame 0
GRID = [O]


def bar(k, beat=0.0):
    return GRID[0] + BAR * k + BEAT * beat


def e8(k, i, swing=0.0):
    """the i-th eighth (0..7) of bar k (7.5 frames), off-beats swung late by `swing` frames"""
    return bar(k) + 7.5 * i + (swing if i % 2 else 0.0)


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
PROG = ["C", "Am", "F", "G"]
BASSN = {"C": ("C2", "G2", "E2", "C3"), "Am": ("A1", "E2", "C2", "A2"), "F": ("F1", "C2", "A1", "F2"), "G": ("G1", "D2", "B1", "G2"),
         "Em": ("E1", "B1", "G1", "E2"), "D": ("D2", "A2", "F#2", "D3")}
STAB = {"C": ["E4", "G4", "C5", "E5"], "Am": ["E4", "A4", "C5", "E5"], "F": ["F4", "A4", "C5", "F5"], "G": ["D4", "G4", "B4", "D5"],
        "Em": ["E4", "G4", "B4", "E5"], "D": ["D4", "F#4", "A4", "D5"]}


def play_bars(Pb, Pk, Pv, k0, k1, r, vel=1.0, kick_=True, start=None, until=None, stabs=True, prog=PROG, dens=1.0):
    """the playful groove over bars [k0, k1): bouncy pizz (root, fifth, octave, third), felt kick on 1 + 3, brush swishes + snaps
    on 2 + 4, swung hat ticks, vibes stabs on the off-beats"""
    for k in range(k0, k1):
        ch = prog[k % len(prog)]
        n1, n5, n3, n8 = BASSN[ch]
        pat = [(0, n1, 0.62), (3, n5, 0.5), (4, n8, 0.55), (6, n3, 0.48), (7, n5, 0.4)]
        for i, nt, v in pat:
            f = e8(k, i, 1.0)
            if (start is None or f >= start) and (until is None or f < until):
                Pb.put(bass(hz(nt), r, v * vel, mute=True), f)
        for i in range(8):
            f = e8(k, i, 1.0)
            if (start is not None and f < start) or (until is not None and f >= until):
                continue
            Pk.put(hat(r, (0.22 if i % 2 == 0 else 0.14) * vel * dens), f, p=0.35)
            if i == 0 or (i == 4 and kick_):
                Pk.put(kick(r, 0.5 * vel), f)
            if i in (2, 6):
                Pk.put(brush(0.5 * vel, r, 0.2, swish=True), f - 2)
                Pk.put(snap(r, 0.28 * vel), f, p=-0.3)
        if stabs:
            for i, p_ in ((3, 0.2), (7, -0.2)):
                f = e8(k, i, 1.0)
                if (start is None or f >= start) and (until is None or f < until):
                    stab(Pv, STAB[ch], f, r, 0.16 * vel, damp=0.3, p=p_)




# ================================================================ the motif (original, C-major pentatonic): beats (4/4, 1 beat = 15 frames) from the section start, 2 bars
MOTIF = [(0, "E5"), (0.75, "G5"), (1.5, "A5"), (2, "G5"), (2.75, "E5"), (3.25, "D5"),
         (4, "C5"), (4.75, "D5"), (5.5, "E5"), (6, "G5"), (6.75, "E5"), (7.25, "D5"), (7.5, "C5")]
PROG2 = ["C", "G", "Am", "F"]               # the brighter loop of the winning groove


def motif(P, f0, bars2, r, vel=0.22, kind="vib", gain=1.0, dur=1.0, shift=0.0, p=0.15, until=None):
    """the motif `bars2` x 2 bars from frame f0 (notes at or after `until` are dropped)"""
    for rep in range(bars2):
        for b_, nt in MOTIF:
            f = f0 + BAR * 2 * rep + BEAT * b_ + (0.8 if (b_ * 4) % 2 else 0.0)
            if until is not None and f >= until:
                continue
            if kind == "vib":
                P.put(vib(nt, r, vel, dur, 0.5 * dur), f, gain, p=p * (1 if rep % 2 else -1))
            elif kind == "box":
                P.put(musicbox(hz(nt), vel, r, dur * 1.6), f, gain, p=p)
            elif kind == "pluck":
                P.put(pluck(hz(nt), vel, r, dur), f, gain, p=p)


def snare_build(P, r, f0, f1, v0=0.1, v1=0.5, gap0=15.0, gap1=3.5, p=0.0):
    f, k = float(f0), 0
    while f < f1:
        u = (f - f0) / max(1.0, f1 - f0)
        P.put(snare(v0 + (v1 - v0) * u, r, 0.2, tune=1.15, snappy=0.7), f, p=p)
        f += gap0 + (gap1 - gap0) * u ** 0.8
        k += 1


def sparkle_run(P, r, f0, notes, step=2.2, v0=0.22, dv=0.015, kind="glock", p0=-0.4, dp=0.15):
    for j, nt in enumerate(notes):
        if kind == "glock":
            P.put(glock(hz(nt), v0 + dv * j, r, 1.8), f0 + step * j, p=p0 + dp * j)
        else:
            P.put(vib(nt, r, v0 + dv * j, 1.6), f0 + step * j, p=p0 + dp * j)


# ================================================================ the parts
def intro():
    r = rng(71)
    P = Part("intro", 0, 236, -33, desc="the wet night street: a barely-there Cmaj9 / Fmaj7 pad (nothing at frame 0: the video loops), a few quiet vibes glints on the coin, a held suspended chord into the pick-up (232)", verb=0.8, tail=3.0)
    P.put(chord_pad(["C3", "G3", "E4", "B4", "D5"], 4.2, r, att=2.0, rel=2.0, warm=600), 8, 0.9)
    P.put(chord_pad(["F2", "C3", "A3", "E4"], 3.0, r, att=1.5, rel=1.5, warm=600), 110, 0.8)
    P.put(chord_pad(["G2", "D3", "G3", "C4", "D4"], 1.8, r, att=1.0, rel=1.0, warm=700), 188, 0.9)       # the held breath before the pick-up
    for f, nt, v in ((52, "E6", 0.1), (66, "B5", 0.08), (92, "G6", 0.09), (150, "D6", 0.1), (206, "B5", 0.11), (214, "E6", 0.1)):
        P.put(vib(nt, r, v, 2.0), f, p=0.3 * (-1) ** (f // 10))
    P.gain_curve([(0, 0.0), (26, 0.5), (70, 1.0), (214, 1.0), (230, 1.3), (236, 0.0)])
    return [P]


def groove():
    r = rng(73)
    F1 = T(1312)                       # the groove parts run to 1642 (the bus window ends at 1636)
    Pb = Part("bass", 232, F1, -24, desc="bouncy pizzicato bass (C - Am - F - G, later C - G - Am - F) from the coin: the groove that grows with each win; breathes through the windows (light in aplus + bus, a lift in car + case)", verb=0.15, tail=1.0)
    Pk = Part("kit", 232, F1, -28, desc="soft brushed kit: felt kick, brush swishes + snaps on 2 / 4, swung hats, snare builds before the spotlight (783), the cash burst (1357) and the montage", verb=0.2, tail=2.0)
    Pv = Part("vibes", 232, F1, -25, desc="vibraphone stabs + the lucky motif (from the A+, 478), fanfare runs on each win (492, 953, 1269) and in the windows (car 1043, case 1357)", verb=0.45, tail=3.0)
    Pd = Part("groove_pad", 232, F1, -29, desc="warm pad hits under the fanfares (492 A+, 953 the bang, 1043 the confetti, 1269 the painting, 1357 the cash, the montage)", verb=0.5, tail=3.0)
    # ---- 232-292 the coin: the groove walks in (grid 232)
    GRID[0] = 232
    play_bars(Pb, Pk, Pv, 0, 1, r, vel=0.8, dens=0.7, stabs=False)
    Pv.put(vib("E5", r, 0.24, 1.6), 236, p=0.2)
    Pv.put(vib("G5", r, 0.2, 1.6), 243.75, p=-0.2)
    Pv.put(vib("C6", r, 0.2, 1.6), 251.25, p=0.1)
    # ---- 292-357 the test: sneaky pizz, rim ticks, a sweat plink
    for k, (f, nt) in enumerate(((292, "C2"), (307, "C2"), (322, "Eb2"), (337, "E2"), (347, "G1"))):
        Pb.put(bass(hz(nt), r, 0.5, mute=True), f)
        Pk.put(rim(r, 0.16, 1500 + 40 * k), f + 1, p=0.3)
    Pv.put(vib("Bb5", r, 0.12, 0.8, 0.3), 331, p=0.3)
    Pv.put(vib("E6", r, 0.1, 1.4, 0.3), 340, p=-0.3)
    # ---- 357-478 the smiley: the groove comes back, silly and bright (grid 357)
    GRID[0] = 357
    play_bars(Pb, Pk, Pv, 0, 2, r, vel=0.9, dens=0.9, start=357, until=478)
    Pk.put(rim(r, 0.2, 1700), 472, p=0.3)
    # ---- 478-591 "A+": the fanfare (492 the slap, 494 WINS 1), then the full groove with the motif (grid 478)
    GRID[0] = 478
    for j_, nt in enumerate(["C5", "E5", "G5", "C6", "E6", "G6"]):
        Pv.put(glock(hz(nt), 0.28 + 0.02 * j_, r, 2.0), 489 + 2.6 * j_, p=-0.4 + 0.16 * j_)
    Pd.put(chord_pad(["C3", "G3", "C4", "E4", "G4", "C5"], 1.2, r, att=0.05, rel=1.2, warm=1700, air=0.03), 492, 1.0)
    Pk.put(cymbal(0.38, r, 1.8), 492)
    Pk.put(kick(r, 0.7), 492)
    play_bars(Pb, Pk, Pv, 0, 2, r, vel=1.0, dens=1.0, start=496, until=591)
    motif(Pv, 502, 1, r, vel=0.2, dur=1.0)                       # the first phrase plays on into the aplus window (to 622)
    # ---- WINDOW aplus 591-636: the A+ afterglow: the groove carries on lightly (a 3-beat Am bar), the motif's tail rings on
    GRID[0] = 591
    play_bars(Pb, Pk, Pv, 0, 1, r, vel=1.0, dens=1.0, prog=["Am"], start=591, until=636)
    Pv.put(glock(hz("E6"), 0.18, r, 1.6), 607, p=0.3)
    # ---- 636-743 the arena screen: the groove again (grid 636), F - G, the second phrase of the motif (old 622 -> 667)
    GRID[0] = 636
    play_bars(Pb, Pk, Pv, 0, 2, r, vel=1.0, dens=1.0, prog=["F", "G"], start=636, until=743)
    motif(Pv, 667, 1, r, vel=0.2, dur=1.0, until=741)
    # ---- 743-783 the arena: the groove drops out, a snare build to the spotlight (783)
    Pb.put(bass(hz("C2"), r, 0.55, 3.0), 741)
    snare_build(Pk, r, 745, 781, 0.1, 0.5)
    for f in (745, 760, 772):
        Pk.put(kick(r, 0.45), f)
    Pd.put(chord_pad(["C3", "G3", "C4"], 1.5, r, att=1.0, rel=0.3, warm=500), 743, 0.5)
    # ---- 783 THE SPOTLIGHT: one big low hit; the suspense (783-903) is its own part
    Pk.put(kick(r, 0.9), 783)
    Pb.put(bass(hz("C1") * 2, r, 0.8, 1.4), 783)
    # ---- 953 THE BANG: a full-band hit + a glock run, the brightest groove (grid 953)
    GRID[0] = 953
    Pk.put(cymbal(0.7, r, 2.4), 953)
    Pk.put(kick(r, 0.9), 953)
    Pb.put(bass(hz("C2"), r, 0.8, 0.8), 953)
    Pd.put(chord_pad(["C3", "G3", "C4", "E4", "G4", "C5", "E5"], 1.6, r, att=0.03, rel=1.4, warm=2000, air=0.04), 953, 1.3)
    sparkle_run(Pv, r, 954, ["C5", "E5", "G5", "C6", "E6", "G6", "C7", "E7"], step=2.5, v0=0.3, dv=0.012)
    play_bars(Pb, Pk, Pv, 0, 2, r, vel=1.08, dens=1.1, prog=PROG2, start=965, until=1041)
    motif(Pv, 965, 1, r, vel=0.22, dur=1.1, until=1041)
    # ---- WINDOW car 1041-1131: the celebration lift: confetti pop (1043) = a tutti hit + glock run, the full groove at its brightest (C then G), the motif up top,
    #      a glock accent on the high five (1066) and a tutti stab at the crowd's peak (1100)
    GRID[0] = 1041
    Pk.put(cymbal(0.55, r, 2.2), 1043)
    Pk.put(kick(r, 0.9), 1043)
    Pb.put(bass(hz("C2"), r, 0.8, 0.8), 1043)
    Pd.put(chord_pad(["C3", "G3", "C4", "E4", "G4", "C5", "E5"], 1.8, r, att=0.03, rel=1.4, warm=2000, air=0.04), 1043, 1.2)
    sparkle_run(Pv, r, 1044, ["C5", "E5", "G5", "C6", "E6", "G6", "C7"], step=2.6, v0=0.28, dv=0.012)
    play_bars(Pb, Pk, Pv, 0, 2, r, vel=1.15, dens=1.25, prog=["C", "G"], start=1047, until=1131)
    motif(Pv, 1050, 1, r, vel=0.24, dur=1.1, until=1131)
    Pv.put(glock(hz("G6"), 0.26, r, 1.2), 1066, p=0.3)
    Pk.put(cymbal(0.3, r, 1.6), 1099)
    stab(Pv, STAB["C"], 1101, r, 0.24, damp=0.3)
    # ---- 1131-1247 the garage sale: lighter, bargain-hunting pizz (grid 1131, re-anchored after the window)
    GRID[0] = 1131
    play_bars(Pb, Pk, Pv, 0, 2, r, vel=0.82, dens=0.75, prog=PROG2, start=1131, until=1247)
    motif(Pv, 1131, 2, r, vel=0.22, dur=1.0, until=1295)
    # ---- 1247-1307 the workshop: back to the full groove; 1269 WINS 3: a glock cascade
    play_bars(Pb, Pk, Pv, 1, 4, r, vel=1.0, dens=1.0, prog=PROG2, start=1247, until=1307)
    sparkle_run(Pv, r, 1269, ["G5", "B5", "D6", "G6", "B6", "D7", "G7"], step=2.2, v0=0.26, dv=0.012, p0=-0.5, dp=0.17)
    Pd.put(chord_pad(["F3", "A3", "C4", "F4", "A4", "C5"], 1.2, r, att=0.04, rel=1.2, warm=1700, air=0.03), 1269, 1.0)
    Pk.put(cymbal(0.35, r, 1.6), 1269)
    # ---- WINDOW case 1307-1427: 1307-1356 sneaky pizz + rim ticks + a thin snare build (the appraiser leans in, the case is set down, the latches snap),
    #      1357 THE CASH BURST = a full-band hit + a big glock cascade, then the bright groove (C - G) into the montage (1427)
    for k, (f, nt) in enumerate(((1312, "C2"), (1327, "C2"), (1342, "Db2"))):
        Pb.put(bass(hz(nt), r, 0.65, mute=True), f)
        Pk.put(rim(r, 0.2, 1500 + 40 * k), f + 1, p=0.3)
    Pv.put(vib("Bb5", r, 0.14, 0.8, 0.3), 1330, p=0.3)
    Pv.put(vib("E6", r, 0.12, 1.2, 0.3), 1349, p=-0.3)
    Pd.put(chord_pad(["C3", "Gb3", "Bb3"], 2.2, r, att=1.2, rel=0.3, warm=520, trem=0.2, trem_hz=4.0), 1316, 0.9)
    snare_build(Pk, r, 1344, 1356, 0.08, 0.3, 6.0, 3.0)
    GRID[0] = 1357
    Pk.put(cymbal(0.7, r, 2.4), 1357)
    Pk.put(kick(r, 0.95), 1357)
    Pb.put(bass(hz("C2"), r, 0.8, 0.8), 1357)
    Pd.put(chord_pad(["C3", "G3", "C4", "E4", "G4", "C5", "E5"], 1.8, r, att=0.03, rel=1.4, warm=2000, air=0.04), 1357, 1.3)
    sparkle_run(Pv, r, 1358, ["C5", "E5", "G5", "C6", "E6", "G6", "C7", "E7", "G7"], step=2.3, v0=0.3, dv=0.012, p0=-0.5, dp=0.12)
    play_bars(Pb, Pk, Pv, 0, 2, r, vel=1.12, dens=1.2, prog=PROG2[:2], start=1365, until=1427)
    motif(Pv, 1365, 1, r, vel=0.22, dur=1.1, until=1427)
    # ---- 1427-1559 the montage: the groove at full speed (grid 1427), the counter spin, a snare build, a resolving run
    GRID[0] = 1427
    play_bars(Pb, Pk, Pv, 0, 3, r, vel=1.15, dens=1.4, prog=PROG2, start=1427, until=1559)
    motif(Pv, 1427, 1, r, vel=0.22, dur=1.0)
    sparkle_run(Pv, r, 1439, ["C5", "D5", "E5", "G5", "A5", "C6", "D6", "E6", "G6", "A6", "C7"], step=2.3, v0=0.2, dv=0.012, p0=-0.4, dp=0.08)
    # a build to the BUS DOORS OPENING (1521: the hero's win); the friend's doors closing (1551-1559) get no accent
    snare_build(Pk, r, 1487, 1519, 0.12, 0.55, 12.0, 3.2)
    Pk.put(kick(r, 0.8), 1521)
    Pk.put(cymbal(0.3, r, 1.4), 1521)
    Pd.put(chord_pad(["C3", "G3", "C4", "E4", "B4"], 0.5, r, att=0.04, rel=1.3, warm=1500), 1521, 0.9)
    Pv.put(vib("E6", r, 0.26, 2.0), 1523, p=0.2)
    # ---- WINDOW bus 1561-1636: the bus pulls away, the friend runs: the groove carries on very lightly (Am - F), no accents, thinning out into "perfect"
    GRID[0] = 1561
    play_bars(Pb, Pk, Pv, 0, 2, r, vel=0.95, dens=0.8, prog=["Am", "F"], start=1561, until=1636, stabs=False)
    for f, nt, v in ((1566, "E5", 0.12), (1596, "C5", 0.1), (1618, "A4", 0.1)):
        Pv.put(vib(nt, r, v, 1.6, 0.8), f, p=0.2)
    # curves: the groove grows with each win; silent for the slow-mo 903-953; breathes through the windows
    gb = [(232, 0.0), (236, 0.72), (292, 0.72), (357, 0.8), (478, 0.85), (496, 1.0), (743, 1.0), (783, 1.1), (786, 0.0), (950, 0.0), (953, 1.25),
          (1041, 1.2), (1043, 1.3), (1100, 1.38), (1128, 1.3), (1131, 1.1), (1247, 1.1), (1307, 1.15), (1355, 1.15), (1357, 1.3), (1427, 1.3), (1559, 1.3), (1561, 1.0), (1610, 0.9), (1636, 0.0)]
    for P in (Pb, Pk, Pv):
        P.gain_curve(gb)
    Pd.gain_curve([(232, 0.0), (236, 1.0), (1636, 1.0), (1642, 0.0)])
    return [Pb, Pk, Pv, Pd]


def suspense():
    r = rng(75)
    P = Part("suspense", 738, 862, -27, off=45, desc="the spotlight and the throw: a held Csus glass chord + a slow heartbeat that tightens; cut on the throw (842-858): silence for the slow-mo", verb=0.7, tail=0.0)
    P.put(chord_pad(["C3", "G3", "D4", "F4"], 4.0, r, att=0.25, rel=0.2, warm=900, trem=0.28, trem_hz=5.0), 738, 0.9)
    P.put(glass([hz("G5"), hz("D6")], 4.0, r, att=0.8, rel=0.2), 744, 0.35)
    f, k = 744.0, 0
    while f < 840:
        t = tt(0.3)
        P.put(st(np.sin(TAU * 52 * t * (1 + 0.5 * np.exp(-t / 0.05))) * np.exp(-t / 0.11) * (0.3 + 0.012 * k)), f, 0.9)
        f += max(14.0, 30.0 - 0.9 * k)
        k += 1
    P.gain_curve([(738, 0.6), (748, 1.0), (840, 1.0), (858, 0.0)])
    return [P]


def perfect():
    r = rng(77)
    P = Part("perfect", 1300, 1452, -27, off=330, desc="'Life is perfect' (1636): a warm, sweet Cmaj7 pad + a slow vibes / music-box motif; on 'photos' (1726) it slips to Fm and the Fm pad rings on, thinning, through the photos window (1747-1777) into the tense pad", verb=0.3, tail=0.0)
    P.put(chord_pad(["C3", "G3", "B3", "E4", "G4"], 2.6, r, att=0.4, rel=0.8, warm=1100, air=0.03), 1304, 0.9)
    P.put(chord_pad(["A2", "E3", "G3", "C4", "E4"], 2.0, r, att=0.4, rel=0.8, warm=1000), 1350, 0.8)
    P.put(chord_pad(["F2", "C3", "A3", "C4", "E4"], 1.6, r, att=0.3, rel=0.6, warm=1000), 1376, 0.8)
    P.put(chord_pad(["F2", "C3", "Ab3", "C4", "F4"], 2.4, r, att=0.2, rel=0.8, warm=800), 1394, 1.0)            # "photos": the iv minor, held through the photos window (new 1747-1777)
    motif(P, 1316, 1, r, vel=0.2, kind="box", dur=1.2, p=0.1)
    P.put(vib("E5", r, 0.22, 1.6), 1346, p=0.1)
    P.put(vib("G5", r, 0.2, 1.6), 1361, p=-0.1)
    P.put(vib("A5", r, 0.18, 1.6), 1376, p=0.1)
    P.put(vib("Ab5", r, 0.2, 1.6), 1396, p=0.0)                                                                  # the slip
    P.put(vib("G5", r, 0.13, 1.8), 1422, p=-0.15)                                                                # the photos window: two slow, thinning notes
    P.put(vib("Eb5", r, 0.1, 1.8), 1436, p=0.15)
    P.put(vib("Ab5", r, 0.17, 1.8), 1417, p=0.1)
    P.put(vib("C6", r, 0.14, 1.8), 1427, p=-0.1)
    P.put(chord_pad(["F2", "C3", "Ab3", "C4"], 1.6, r, att=0.4, rel=0.8, warm=700), 1420, 0.8)
    P.put(bass(hz("C2"), r, 0.5, 1.0), 1306)
    P.put(bass(hz("F1") * 2, r, 0.5, 0.9), 1376)
    P.gain_curve([(1300, 0.0), (1306, 1.0), (1416, 1.0), (1438, 0.85), (1449, 0.0)])
    return [P]


def tense():
    r = rng(79)
    P = Part("tense", 1417, 1542, -27, off=360, desc="the turn (1777): the music stops, a quiet tense pad: a low C drone, a diminished Cdim7 cluster, a slow pulse like a pulse in the ears, one thin glass note", verb=0.6, tail=2.0)
    P.put(drone(hz("C2"), 4.4, r, att=0.6, rel=1.0, beat=0.2), 1419, 0.9)
    P.put(chord_pad(["C3", "Eb3", "Gb3", "A3"], 4.0, r, att=0.8, rel=1.0, warm=520, trem=0.2, trem_hz=3.0), 1422, 0.8)
    P.put(glass([hz("B5"), hz("Gb6")], 3.6, r, att=1.0, rel=0.6), 1436, 0.3)
    f, k = 1428.0, 0
    while f < 1536:
        t = tt(0.3)
        P.put(st(np.sin(TAU * 48 * t * (1 + 0.5 * np.exp(-t / 0.05))) * np.exp(-t / 0.11) * (0.22 + 0.008 * k)), f, 0.8)
        f += max(18.0, 32.0 - 0.6 * k)
        k += 1
    P.gain_curve([(1417, 0.0), (1428, 0.8), (1500, 1.0), (1536, 1.0), (1542, 0.0)])
    return [P]


def sad():
    r = rng(81)
    Ps = Part("sad_piano", 1540, 1700, -26, off=360, desc="sad A-minor piano: Am - Fmaj7 - Dm - E, single notes with wide gaps, a low A on 'free' (1566)", verb=0.55, tail=2.5)
    Pd = Part("sad_pad", 1536, 1700, -31, off=360, desc="a thin low A-minor pad under the piano", verb=0.6, tail=2.5)
    for f, nt, v in ((1542, "A2", 0.3), (1546, "E4", 0.2), (1558, "A4", 0.22), (1566, "A2", 0.34), (1572, "C5", 0.2), (1586, "F2", 0.28), (1590, "C4", 0.17),
                     (1598, "A4", 0.19), (1610, "F4", 0.16), (1628, "D3", 0.26), (1634, "A3", 0.16), (1642, "F4", 0.18), (1654, "D5", 0.17),
                     (1668, "E2", 0.28), (1672, "B3", 0.16), (1680, "G#4", 0.16), (1688, "E5", 0.14)):
        Ps.put(piano(hz(nt), 2.6, r, vel=v), f, p=0.12 * (-1) ** (f // 6))
    Pd.put(chord_pad(["A2", "E3", "A3", "C4"], 2.0, r, att=0.6, rel=1.0, warm=600), 1540, 0.8)
    Pd.put(chord_pad(["F2", "C3", "A3", "E4"], 1.6, r, att=0.6, rel=1.0, warm=600), 1584, 0.8)
    Pd.put(chord_pad(["D3", "A3", "D4", "F4"], 1.6, r, att=0.6, rel=1.0, warm=600), 1626, 0.8)
    Pd.put(chord_pad(["E2", "B2", "E3", "G#3"], 2.0, r, att=0.6, rel=1.0, warm=600), 1666, 0.8)
    Ps.gain_curve([(1540, 0.0), (1543, 1.0), (1690, 1.0), (1698, 0.0)])
    Pd.gain_curve([(1536, 0.0), (1550, 1.0), (1690, 1.0), (1698, 0.0)])
    return [Ps, Pd]


def hush():
    r = rng(83)
    P = Part("hush", 1690, 1806, -34, off=360, desc="the coin goes back (1715): almost nothing: a low A ghost, two lonely high notes, gone before the rain (1804)", verb=0.8, tail=1.5)
    P.put(piano(hz("A2"), 3.0, r, vel=0.22), 1694)
    P.put(chord_pad(["A2", "E3", "A3"], 2.4, r, att=1.0, rel=1.2, warm=450), 1696, 0.6)
    P.put(piano(hz("E5"), 2.8, r, vel=0.12), 1742, p=0.2)
    P.put(piano(hz("A4"), 3.0, r, vel=0.11), 1781, p=-0.2)
    P.gain_curve([(1690, 0.0), (1698, 1.0), (1770, 0.9), (1802, 0.0)])
    return [P]


def lift():
    r = rng(85)
    Pl = Part("lift", 1893, 2056, -26, off=360, desc="'...and you laugh' (1895): a warm, free, happy lift: C - G - Am - F fingerpicked plucks, vibes motif, a warm pad; softer, a music box for the split screen (1925-2053)", verb=0.5, tail=3.0)
    Pb = Part("lift_bass", 1893, 2056, -29, off=360, desc="a round, warm bass for the lift", verb=0.2, tail=1.0)
    GRID[0] = 1895
    pr = ["C", "G", "Am", "F"]
    ARP = {"C": ["C3", "G3", "C4", "E4", "G4", "E4", "C4", "G3"], "G": ["G2", "D3", "G3", "B3", "D4", "B3", "G3", "D3"],
           "Am": ["A2", "E3", "A3", "C4", "E4", "C4", "A3", "E3"], "F": ["F2", "C3", "F3", "A3", "C4", "A3", "F3", "C3"]}
    ROOT = {"C": "C2", "G": "G1", "Am": "A1", "F": "F1"}
    for k in range(3):
        ch = pr[k]
        for i, nt in enumerate(ARP[ch]):
            f = bar(k) + 7.5 * i
            if f < 2058:
                Pl.put(pluck(hz(nt), 0.3 if k < 1 else 0.22, r, 0.9, bright=0.45), f, p=0.2 * (-1) ** i)
        for q in (0, 2):
            f = bar(k) + 15 * q
            if f < 2056:
                Pb.put(bass(hz(ROOT[ch]), r, 0.55, 0.7), f)
        Pl.put(chord_pad({"C": ["C3", "G3", "E4", "B4"], "G": ["G2", "D3", "B3", "D4", "A4"], "Am": ["A2", "E3", "C4", "G4"]}[ch], 2.0, r, att=0.5, rel=1.0, warm=1200, air=0.03), bar(k), 0.6 if k < 1 else 0.5)
    Pl.put(chord_pad(["C3", "G3", "E4", "G4", "C5"], 1.6, r, att=0.25, rel=1.0, warm=1500, air=0.04), 1893, 0.9)
    motif(Pl, 1895, 1, r, vel=0.22, kind="vib", dur=1.2, p=0.15)
    motif(Pl, 1955, 1, r, vel=0.12, kind="box", dur=1.2, p=0.1)
    # the free lift: sparkles on "laugh" and a bright note when the bird flies off is the SFX's job; here only a warm run up
    sparkle_run(Pl, r, 1897, ["E5", "G5", "C6", "E6"], step=3.0, v0=0.2, dv=0.01, kind="vib", p0=-0.2, dp=0.15)
    Pl.gain_curve([(1893, 0.0), (1897, 1.0), (1925, 1.0), (1935, 0.62), (2040, 0.6), (2056, 0.0)])
    Pb.gain_curve([(1893, 0.0), (1897, 1.0), (1925, 1.0), (1935, 0.55), (2040, 0.55), (2056, 0.0)])
    return [Pl, Pb]


def settle():
    r = rng(87)
    P = Part("settle", 2046, TOTAL_OLD, -31, off=360, desc="the loop shot: F -> C add9 pad, two last notes; faded to nothing by the last frame (the s1 ambience carries the cut)", verb=0.8, tail=0.0)
    P.put(chord_pad(["F2", "C3", "A3", "E4"], 1.2, r, att=0.8, rel=1.0, warm=700), 2048, 0.8)
    P.put(chord_pad(["C3", "G3", "D4", "E4", "G4"], 3.6, r, att=0.9, rel=2.0, warm=800, air=0.02), 2072, 0.9)
    P.put(vib("E5", r, 0.18, 2.4), 2086, p=0.2)
    P.put(vib("G5", r, 0.14, 2.4), 2106, p=-0.2)
    P.put(vib("D5", r, 0.1, 2.4), 2128, p=0.1)
    P.gain_curve([(2046, 0.0), (2064, 1.0), (2100, 0.9), (TOTAL_OLD - 20, 0.5), (TOTAL_OLD - 2, 0.0)])
    return [P]


PARTS = [intro, groove, suspense, perfect, tense, sad, hush, lift, settle]


def source_hash():
    h = hashlib.sha1()
    for f in ("music_luck.py", "instruments_ant2.py", "dsp_ant2.py", "beats_luck.py"):
        h.update(open(os.path.join(HERE, f), "rb").read())
    h.update(open(beats_luck.CACHE, "rb").read())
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
    ir = make_ir(rt60=1.7, seed=79, pre=0.015, hf=1.2, early=[(0.021, 0.3, -0.5), (0.037, 0.25, 0.5), (0.061, 0.2, 0.0)])
    t_f = np.arange(N) / SR * FPS
    out = hp(dry + 0.5 * convolve_st(send, ir), 30, 2)
    g = np.cos(np.pi / 2 * np.clip((t_f - FADE0) / (FADE1 - FADE0), 0, 1))     # faded by the last frame (the loop does not jump)
    return fades(out * g[None, :], 0.003, 0.003), parts


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:  # noqa
        pass
    import mix_luck
    v = st(mix_luck.load_voice())
    m, parts = render(integrated(v), print)
    os.makedirs(AUD, exist_ok=True)
    write_wav(os.path.join(AUD, "music.wav"), m)
    for p in parts:
        print(f"{p.name:<16} {p.f0:5d}-{p.f1:<5d} {p.level:+5.0f} LU ({p.mode})  {p.desc[:100]}")
    print(f"wrote {os.path.join(AUD, 'music.wav')} (before ducking)")


if __name__ == "__main__":
    main()
