# What If 05 "No Sleep" music (helpers copied from music_ten.py, which stays untouched; the instruments of instruments_ant2.py
# are imported read-only). ALL ORIGINAL, synthesized here, no real songs or melodies. The story in sound:
#   play      0-598    a light playful groove in C major (walking pizzicato bass, brushed kit, vibes stabs, a glock motif): the hook
#                      with the burglar (sneaky tiptoe notes, a freeze, a comic scramble), then the nights montage at full energy
#   hush      338-411  "eight free hours": a soft pad + pizzicato quarter notes
#   warm      598-750  the 4 AM diner and the wedding: a warm G major - felt piano, soft bass, brushes, a glock sparkle on the cheer
#   lullaby   750-900  the baby: an original music-box lullaby in F major over a warm pad and soft felt piano
#   sad       900-1360 the turn ("See you tomorrow", 967): sparse A-minor piano + a low drone; lonelier through the window (993),
#                      the dawn (1064: a slow brightening pad), Monday / Tuesday (1135 / 1169: two low notes), the streetlight
#                      (1186: a few high bell notes), the doorway (1269); a gentle sunrise swell at 1325 (F major)
#   old       1360-1609 very quiet and tender for the old couple (1360-1472: a slow felt-piano motif), then the empty bed
#                      and the lonely window (1472-1609: a drone and single notes)
#   long day  1609-1734 a slow build: a rising pad over a soft growing pulse, peaking on "years" (1711), a cut at 1734
#   button    1734-end a light playful button under the final question (pizz + glock), YES / NO answers, a last plink
# Grid: 120 bpm, one beat = 15 frames, one bar = 60 frames, bars from frame 0. Every section edge is a SEG / W anchor.
#   python tools/audio/music_sleep.py   -> videos/05-no-sleep/audio/music.wav (before ducking) + part levels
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
from instruments_ant2 import pluck, vibes, glock, brush, snare, musicbox
import beats_sleep

BT = beats_sleep.Beats()
B = BT.B
FPS = beats_sleep.FPS
N = ns(BT.DUR)
TOTAL = BT.TOTAL
SEG = BT.SEG
HERE = os.path.dirname(os.path.abspath(__file__))
AUD = beats_sleep.AUD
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


def play():
    r = rng(51)
    Pb = Part("bass", 0, 600, -24, desc="bouncy pizzicato bass (C - Am - F - G): the hook's pulse, the sneaky tiptoe notes, a chromatic run, the montage groove", verb=0.15)
    Pk = Part("kit", 0, 600, -28, desc="soft brushed kit: felt kick, brush swishes + finger snaps on 2 and 4, swung hat ticks, rim clicks, a snare roll on the scramble", verb=0.2)
    Pv = Part("vibes", 0, 600, -25, desc="vibraphone stabs + a playful glock / vibes motif; '3 AM' hits (68, 75), a jolt on the freeze (250), sparkles on '+8 HOURS' and the books", verb=0.45)
    Pd = Part("hush_pad", 90, 420, -29, desc="soft pads: the parents' sleeping room (95-128), the freeze (188-250), 'eight free hours' (338-411)", verb=0.5)
    # ---- hook 0-95: the TV on the couch: a soft pulse building toward "3 AM"
    for i in range(2, 16):
        f = 3 + 7.5 * i
        Pb.put(bass(hz("C2"), r, 0.22 + 0.014 * i, mute=True), f)
        Pk.put(hat(r, 0.06 + 0.006 * i), f, p=0.35)
    for f in (22.5, 52.5):
        Pk.put(rim(r, 0.18), f, p=-0.3)
    Pb.put(bass(hz("G2"), r, 0.5, 0.6), 60)
    Pv.put(vib("C6", r, 0.34, 1.6), 68, p=-0.15)          # "3"
    Pv.put(vib("G6", r, 0.3, 1.6), 75, p=0.2)             # "AM"
    Pv.put(vib("E6", r, 0.2, 1.6), 82, p=0.0)
    # ---- 95-128 the parents' room: a sleepy low pad, a lazy bass note
    Pd.put(chord_pad(["C3", "G3", "E4"], 1.2, r, att=0.4, rel=0.5, warm=500), 95, 0.5)
    for f, nt in ((100, "C2"), (112, "G1")):
        Pb.put(bass(hz(nt), r, 0.35, 0.5), f)
    # ---- 128-188 the burglar climbs in and tiptoes: sneaky staccato pizz (one note per step), rim ticks
    for f, nt in ((132, "E2"), (144, "F2"), (155, "F#2"), (166, "G2"), (172, "Ab2"), (185, "A2")):
        Pb.put(bass(hz(nt), r, 0.42, mute=True), f)
        Pk.put(rim(r, 0.16, 1500), f + 1, p=0.3)
    for f, nt in ((172, "E5"), (185, "G5")):
        Pv.put(vib(nt, r, 0.14, 0.8, 0.2), f, p=0.3)
    # ---- 188-250 he finds you: a long held breath (a suspended chord), the burglar freezes
    Pb.put(bass(hz("G1"), r, 0.55, 1.0), 189)
    Pd.put(chord_pad(["G3", "C4", "D4"], 2.2, r, att=0.3, rel=0.7, warm=800), 190, 0.45)
    for f in (203, 218, 233):
        Pk.put(rim(r, 0.12, 1900), f, p=0.2)
    # the jolt (250) and the sack (257): a comic cluster, then a wave plink (261)
    for j, nt in enumerate(["C#5", "D5", "F5", "Ab5"]):
        Pv.put(vib(nt, r, 0.32, 0.7, 0.35), 250 + j, p=-0.3 + 0.2 * j)
    Pb.put(bass(hz("C2"), r, 0.7, 0.4), 250)
    Pk.put(brush(0.45, r, 0.25), 250)
    Pv.put(glock(hz("E6"), 0.26, r, 1.2), 261, p=-0.1)
    Pv.put(glock(hz("G6"), 0.22, r, 1.2), 266, p=0.1)
    # ---- 283 he runs: a comic scramble (a snare roll, a fast chromatic bass), the chase out over the grass to 338
    for j in range(12):
        Pb.put(bass(hz(["C2", "Db2", "D2", "Eb2", "E2", "F2", "F#2", "G2", "Ab2", "A2", "Bb2", "B2"][j]), r, 0.4 + 0.02 * j, mute=True), 283 + 2.2 * j)
    for j in range(10):
        Pk.put(snare(0.15 + 0.03 * j, r, 0.1), 283 + 2.4 * j, p=-0.2)
    Pv.put(vib("C6", r, 0.3, 1.0), 305, p=0.2)
    play_bars(Pb, Pk, Pv, 5, 6, r, vel=0.95, start=305, until=338)
    GRID[0] = O
    # ---- s2 (338-411): eight free hours - soft pad + pizz quarter notes, a warm sparkle on "+8 HOURS" (369) and "eight" (371)
    Pd.put(chord_pad(["C3", "G3", "E4", "B4"], 3.0, r, att=0.9, rel=1.0, warm=900), 338, 0.6)
    for k_, nt in enumerate(["C2", "G2", "E2", "G2", "A1", "E2"]):
        Pb.put(bass(hz(nt), r, 0.34, 0.5), 345 + 12 * k_)
    for j, nt in enumerate(["E5", "G5", "C6", "E6"]):
        Pv.put(vib(nt, r, 0.24, 1.6), 369 + 2.5 * j, p=-0.3 + 0.2 * j)
    Pd.put(chord_pad(["F3", "C4", "A4", "E5"], 1.4, r, att=0.4, rel=0.8, warm=900), 392, 0.5)
    # ---- s3 (411-598): the nights montage: the full groove, with the picture's stops
    play_bars(Pb, Pk, Pv, 6, 7, r, vel=1.0, start=411)
    play_bars(Pb, Pk, Pv, 7, 8, r, vel=1.0, until=447)
    # guitar (447-481): leave the room for the strums - bass + hat only
    play_bars(Pb, Pk, Pv, 7, 9, r, vel=0.85, stabs=False, kick_=False, dens=0.6, start=447, until=481)
    Pv.put(vib("G5", r, 0.22, 1.2), 481, p=0.2)
    play_bars(Pb, Pk, Pv, 8, 10, r, vel=1.0, start=481, until=517)         # the books: the groove is back
    for j, nt in enumerate(["C5", "E5", "G5", "C6"]):
        Pv.put(glock(hz(nt), 0.24 + 0.03 * j, r, 1.4), 499 + 3 * j - 4, p=-0.2 + 0.15 * j)    # the tallest book (499)
    # the flop (517-526): a stop; then the binge groove; the cooking (547-598) builds to the flame (565)
    Pb.put(bass(hz("G1"), r, 0.5, 0.4), 517)
    play_bars(Pb, Pk, Pv, 8, 10, r, vel=0.95, start=526, until=547)
    for j in range(6):
        Pk.put(snare(0.14 + 0.04 * j, r, 0.1), 553 + 2.2 * j, p=-0.2)
    play_bars(Pb, Pk, Pv, 9, 10, r, vel=1.0, start=547, until=598)
    Pv.put(glock(hz("C6"), 0.3, r, 1.5), 565, p=0.0)
    Pv.put(glock(hz("G6"), 0.26, r, 1.5), 568, p=0.2)
    Pb.put(bass(hz("C2"), r, 0.7, 0.5), 592)
    Pk.put(kick(r, 0.5), 592)
    for P in (Pb, Pk, Pv):
        P.gain_curve([(0, 0.0), (2, 1.0), (338, 1.0), (342, 0.55), (405, 0.55), (414, 1.0), (594, 1.0), (600, 0.0)])
    Pd.gain_curve([(90, 1.0), (411, 1.0), (418, 0.0)])
    return [Pb, Pk, Pv, Pd]


def warm():
    r = rng(53)
    GRID[0] = O
    s4, s5, s6 = SEG["s4"], SEG["s5"], SEG["s6"]
    Pw = Part("warm", s4 - 6, s6 + 6, -26, desc="the 4 AM diner (G - Em - C - D, half-time): soft felt piano chords, a slow upright bass, brushes, vibes dings on the bell (611) "
                                                 "and her laugh (705); the wedding (715): a pad swell and glock sparkles on the cheer (721)", verb=0.45)
    prog = ["G", "Em", "C", "D"]
    CH = {"G": ["G3", "B3", "D4", "G4"], "Em": ["E3", "G3", "B3", "E4"], "C": ["C3", "E3", "G3", "C4"], "D": ["D3", "F#3", "A3", "D4"]}
    ROOT = {"G": "G1", "Em": "E1", "C": "C2", "D": "D2"}
    FIFTH = {"G": "D2", "Em": "B1", "C": "G2", "D": "A2"}
    k0 = int(np.ceil((s4 - 4) / BAR))
    for k in range(k0, int(np.ceil(s5 / BAR)) + 1):
        ch = prog[k % 4]
        f0 = bar(k)
        for q, (dt, nt) in enumerate(((0, ROOT[ch]), (2, FIFTH[ch]))):
            f = f0 + BEAT * dt
            if s4 - 4 <= f < s5 + 4:
                Pw.put(bass(hz(ROOT[ch] if q == 0 else FIFTH[ch]), r, 0.5, 0.8), f)
        for q in range(4):
            f = f0 + BEAT * q + (1.0 if q % 2 else 0.0)
            if s4 - 4 <= f < s5 + 4:
                Pw.put(brush(0.26 if q % 2 else 0.14, r, 0.22, swish=True), f - 2)
        for q, dt in enumerate((0, 1.5, 2, 3.5)):
            f = f0 + BEAT * dt
            if s4 - 4 <= f < s5 + 8:
                nts = CH[ch]
                for j, nt in enumerate(nts[: 3 if q else 4]):
                    Pw.put(piano(hz(nt), 1.2, r, vel=0.26 - 0.03 * (q % 2)), f + 0.4 * j, p=-0.15 + 0.1 * j)
    Pw.put(vib("D6", r, 0.3, 1.6), 611, p=0.4)                  # the bell over the door
    Pw.put(vib("B5", r, 0.22, 1.6), 614, p=0.3)
    Pw.put(vib("G5", r, 0.22, 1.6), 671, p=0.0)               # "nurse": she is clearly visible
    Pw.put(vib("B5", r, 0.2, 1.6), 678, p=0.1)
    Pw.put(vib("E6", r, 0.26, 1.6), 705, p=0.2)               # her laugh
    Pw.put(vib("B5", r, 0.2, 1.6), 709, p=-0.2)
    # the wedding: a pad swell and a glock sparkle on the cheer
    Pw.put(chord_pad(["G3", "D4", "B4", "G5"], 1.6, r, att=0.5, rel=1.0, warm=1400, air=0.04), s5 - 4, 0.8)
    for j, nt in enumerate(["D5", "G5", "B5", "D6", "G6"]):
        Pw.put(glock(hz(nt), 0.26 + 0.02 * j, r, 1.8), 719 + 3.2 * j, p=-0.4 + 0.2 * j)
    Pw.put(chord_pad(["G2", "D3", "G3", "B3", "D4"], 1.2, r, att=0.4, rel=1.0, warm=900), 736, 0.9)
    Pw.gain_curve([(s4 - 6, 0.0), (s4 + 6, 1.0), (s5, 1.0), (s6 + 2, 0.8), (s6 + 6, 0.0)])
    return [Pw]


# the lullaby (F major, original): one note per beat over four bars, repeated
LULL = [("A4", 0), ("C5", 1), ("F5", 2), ("E5", 3), ("D5", 4), ("C5", 5), ("D5", 6), ("A4", 7),
        ("Bb4", 8), ("D5", 9), ("G5", 10), ("F5", 11), ("E5", 12), ("D5", 13), ("C5", 15),
        ("A4", 16), ("C5", 17), ("F5", 18), ("A5", 19), ("G5", 20), ("F5", 21), ("E5", 22), ("C5", 23),
        ("D5", 24), ("C5", 26), ("Bb4", 27), ("A4", 28), ("G4", 30), ("F4", 32)]


def lullaby():
    r = rng(55)
    s6, s7 = SEG["s6"], SEG["s7"]
    Pm = Part("music_box", s6 - 2, s7 + 30, -25, desc="an original music-box lullaby in F major (the nursery at 3 AM, 750-805), under the crying (774-830), calming "
                                                     "as he rocks her (822-845) and dying away as he walks past the bedroom (853-900)", verb=0.55)
    Pp = Part("lull_piano", s6, s7 + 20, -29, desc="warm F - Dm - Bb - C felt piano under the lullaby, a held chord when she calms (845)", verb=0.45)
    Pd = Part("lull_pad", s6 - 4, s7 + 40, -28, desc="a warm F-major pad that opens when he lifts her (808) and thins to a single note as the bedroom comes into view", verb=0.5)
    GRID[0] = O
    beat = SEG["s6"] + 4
    for k_, (nt, q) in enumerate(LULL):
        f = beat + q * 15
        if f < 880:
            Pm.put(musicbox(hz(nt), 0.4 - 0.12 * max(0, (f - 830) / 70), r, 1.8), f, p=0.15 * ((-1) ** k_))
    chords = [("F", ["F3", "A3", "C4"], 750), ("Dm", ["D3", "F3", "A3"], 810), ("Bb", ["Bb2", "D3", "F3"], 840), ("C", ["C3", "E3", "G3"], 870)]
    for nm_, nts, f0 in chords:
        for j, nt in enumerate(nts):
            Pp.put(piano(hz(nt), 1.6, r, vel=0.22), f0 + 3 * j, p=-0.2 + 0.2 * j)
    Pp.put(piano(hz("F2"), 2.4, r, vel=0.3), 752)
    Pd.put(chord_pad(["F3", "C4", "A4"], 2.5, r, att=1.0, rel=1.2, warm=800), 756, 0.5)
    Pd.put(chord_pad(["F3", "A3", "C4", "F4", "A4"], 2.0, r, att=0.6, rel=1.5, warm=1000), 806, 0.8)      # he lifts her
    Pd.put(chord_pad(["Bb2", "F3", "D4"], 1.6, r, att=0.6, rel=1.0, warm=700), 845, 0.6)                   # she calms
    Pd.put(chord_pad(["A2", "E3"], 1.6, r, att=0.5, rel=1.8, warm=500), 880, 0.5)                          # into the turn
    Pm.gain_curve([(s6 - 2, 0.0), (s6 + 6, 1.0), (832, 0.8), (868, 0.45), (892, 0.2), (s7 + 28, 0.0)])
    Pd.gain_curve([(s6 - 4, 0.0), (s6 + 10, 1.0), (880, 1.0), (s7 + 38, 0.0)])
    Pp.gain_curve([(s6, 0.0), (s6 + 8, 1.0), (880, 0.7), (s7 + 18, 0.0)])
    return [Pm, Pp, Pd]


def sad():
    r = rng(57)
    S_ = SEG
    s7, s8, s9, s10, s11, s12 = S_["s7"], S_["s8"], S_["s9"], S_["s10"], S_["s11"], S_["s12"]
    Ps = Part("sad_piano", s7 - 2, s12 + 4, -27, desc="sparse A-minor felt piano: single notes, wide gaps; lonelier at the window (993), a bare low A on Monday / Tuesday "
                                                      "(1135 / 1169), a few high notes in the street (1186), the doorway (1269)", verb=0.5)
    Pd = Part("sad_pad", s7 - 2, s12 + 14, -30, desc="a low A drone + slow pad chords: the turn (904), 'See you tomorrow' (967: a held Fmaj7, then the doors close and it drops "
                                                     "away at 987), the dawn's slowly brightening pad (1064-1130), the empty street, the sunrise swell (1325: F major) "
                                                     "that holds through 'tomorrow' (1341) into the old couple", verb=0.55)
    Pb = Part("bell", s7 - 2, s12 + 10, -27, mode="mom", desc="soft glock / vibes bell notes: the streetlight (1186-1269), the dawn glints, the sunrise sparkle (1325)", verb=0.65)
    # the turn: "But every night at eleven, they say 'See you tomorrow'"
    for f, nt, v in ((s7 + 1, "A2", 0.3), (918, "E3", 0.24), (934, "A3", 0.26), (948, "C4", 0.24), (960, "E4", 0.2)):
        Ps.put(piano(hz(nt), 2.4, r, vel=v), f, p=-0.1)
    Pd.put(drone(hz("A1"), S(1060 - s7), r, att=2.0, rel=2.0, beat=0.2), s7 + 4, 0.55)
    # "See you tomorrow" (967-985): a held, bittersweet Fmaj7
    Pd.put(chord_pad(["F3", "A3", "C4", "E4"], 1.0, r, att=0.4, rel=0.8, warm=900), 966, 0.75)
    Ps.put(piano(hz("A4"), 2.0, r, vel=0.2), 972, p=0.1)
    Ps.put(piano(hz("G4"), 2.0, r, vel=0.17), 981, p=-0.1)
    # the doors close (987-992): the music holds its breath; then the window (993): lonely single notes
    seq = [(1002, "E4", 0.24), (1026, "A4", 0.2), (1048, "E5", 0.16)]
    for f, nt, v in seq:
        Ps.put(piano(hz(nt), 2.6, r, vel=v), f, p=0.1)
    Pb.put(vib("A5", r, 0.1, 2.5), 1016, p=0.3)
    # the dawn (1064-1130): a slow brightening pad (Am - C - F), no flashing
    for f, nts, g in ((1064, ["A2", "E3", "A3", "C4"], 0.4), (1086, ["C3", "G3", "C4", "E4"], 0.55), (1108, ["F3", "A3", "C4", "F4"], 0.7), (1128, ["F3", "A3", "C4", "E4"], 0.7)):
        Pd.put(chord_pad(nts, 1.1, r, att=0.9, rel=1.4, warm=700 + (f - 1064) * 8), f, g)
    Ps.put(piano(hz("C5"), 2.4, r, vel=0.14), 1098, p=0.2)
    # Monday (1135) / Tuesday (1169): two bare low A's, the calendar page, then one thin note
    Ps.put(piano(hz("A2"), 2.6, r, vel=0.34), 1136, p=0.0)
    Ps.put(piano(hz("E3"), 2.4, r, vel=0.2), 1143, p=-0.1)
    Ps.put(piano(hz("A2"), 2.6, r, vel=0.32), 1170, p=0.0)
    Ps.put(piano(hz("G3"), 2.4, r, vel=0.18), 1180, p=0.1)
    # the streetlight (1186-1269): the dawn is gone, the street is dark: a drone and a few high notes
    Pd.put(chord_pad(["A2", "E3", "A3"], 2.8, r, att=0.9, rel=1.5, warm=500), 1186, 0.5)
    for f, nt in ((1194, "E5"), (1212, "A5"), (1228, "G5"), (1244, "E5"), (1258, "D5")):
        Pb.put(glock(hz(nt), 0.2, r, 2.4), f, p=0.3 * (1 if f % 2 else -1))
    Ps.put(piano(hz("A3"), 2.4, r, vel=0.16), 1206, p=-0.1)
    Ps.put(piano(hz("C4"), 2.4, r, vel=0.14), 1236, p=0.1)
    # "They're the only ones awake" (1232-1269) ... "Sleep wasn't stealing your time" (1273): the doorway
    Pd.put(chord_pad(["A2", "E3", "A3", "C4"], 1.6, r, att=0.8, rel=1.2, warm=700), 1270, 0.55)
    for f, nt, v in ((1280, "E4", 0.18), (1296, "A4", 0.16), (1310, "C5", 0.16)):
        Ps.put(piano(hz(nt), 2.4, r, vel=v), f, p=0.1)
    # the sunrise (1325): a gentle swell (F major) with a glock sparkle, held through "tomorrow" (1341) into the old couple
    Pd.put(chord_pad(["F2", "C3", "F3", "A3", "C4"], 1.3, r, att=1.2, rel=1.6, warm=1100, air=0.05), 1318, 1.0)
    Pd.put(chord_pad(["F3", "A3", "C4", "E4", "G4"], 1.4, r, att=0.8, rel=2.0, warm=1400, air=0.05), 1338, 1.0)
    for j, nt in enumerate(["C5", "F5", "A5", "C6", "E6"]):
        Pb.put(glock(hz(nt), 0.2 + 0.02 * j, r, 2.2), 1327 + 4 * j, p=-0.3 + 0.15 * j)
    Ps.put(piano(hz("F3"), 2.6, r, vel=0.2), 1326, p=0.0)
    Ps.put(piano(hz("C4"), 2.6, r, vel=0.17), 1345, p=0.0)
    Pd.gain_curve([(s7 - 2, 0.0), (s7 + 10, 1.0), (984, 1.0), (988, 0.12), (996, 0.5), (1060, 0.6), (1120, 1.0), (1186, 0.8), (1266, 0.7), (1318, 1.0), (1350, 1.0), (s12 + 12, 0.0)])
    Ps.gain_curve([(s7 - 2, 0.0), (s7 + 2, 1.0), (984, 1.0), (987, 0.0), (993, 1.0), (1355, 1.0), (s12 + 2, 0.0)])
    return [Ps, Pd, Pb]


def old():
    r = rng(59)
    S_ = SEG
    s12, s13, s14 = S_["s12"], S_["s13"], S_["s14"]
    Po = Part("old_piano", s12 - 2, s14 + 6, -34, desc="very quiet and tender: a slow two-note felt-piano motif for the old couple (1360-1472), a held chord as she falls asleep "
                                                      "(1451-1466), then single low notes in the empty room (1472-1609): '+23 YEARS' (1511) a low D, 'alone' (1565) a high one", verb=0.6)
    Pa = Part("old_pad", s12 - 2, s14 + 10, -33, desc="a thin, warm F-major pad for the couple, thinning to a Dm drone in the empty room, a faint swell on 'alone' leading into the long day", verb=0.6)
    for f, nt, v in ((1364, "F3", 0.2), (1374, "A3", 0.17), (1392, "C4", 0.2), (1404, "A3", 0.15), (1420, "D4", 0.2), (1434, "C4", 0.17),
                     (1446, "Bb3", 0.15), (1458, "A3", 0.12)):
        Po.put(piano(hz(nt), 2.6, r, vel=v), f, p=-0.1 + 0.2 * ((f // 10) % 2))
    Pa.put(chord_pad(["F2", "C3", "A3", "F4"], 3.0, r, att=1.5, rel=2.0, warm=700), 1362, 0.8)
    Pa.put(chord_pad(["D3", "A3", "F4", "C5"], 2.2, r, att=1.0, rel=2.0, warm=700), 1422, 0.7)
    Pa.put(chord_pad(["Bb2", "F3", "D4", "F4"], 1.6, r, att=0.8, rel=1.4, warm=600), 1450, 0.7)             # "See you tomorrow": almost nothing
    Pa.put(chord_pad(["F2", "C3", "A3", "C4"], 1.0, r, att=0.5, rel=1.5, warm=600), 1462, 0.8)
    # the empty bed (1472): one low D, the pad thins to a drone
    Po.put(piano(hz("D2"), 3.2, r, vel=0.3), 1474, p=0.0)
    Pa.put(drone(hz("D2"), S(1565 - 1474), r, att=2.0, rel=2.0, beat=0.15), 1476, 0.5)
    for f, nt, v in ((1496, "A3", 0.14), (1530, "F3", 0.14), (1548, "D4", 0.12)):
        Po.put(piano(hz(nt), 2.6, r, vel=v), f, p=0.1)
    Po.put(piano(hz("D2"), 3.4, r, vel=0.34), 1512, p=0.0)       # "+23 YEARS"
    Po.put(piano(hz("A2"), 3.0, r, vel=0.24), 1519, p=0.0)
    Po.put(piano(hz("D5"), 3.0, r, vel=0.18), 1566, p=0.2)      # "alone"
    Po.put(piano(hz("A4"), 3.0, r, vel=0.15), 1590, p=-0.2)
    Pa.put(chord_pad(["D3", "A3", "D4", "F4"], 1.6, r, att=1.2, rel=1.8, warm=800), 1566, 0.7)
    Pa.put(chord_pad(["Bb2", "F3", "Bb3", "D4"], 1.2, r, att=1.0, rel=1.6, warm=900), 1596, 0.9)
    Po.gain_curve([(s12 - 2, 0.0), (s12 + 6, 1.0), (1608, 1.0), (s14 + 2, 0.0)])
    Pa.gain_curve([(s12 - 2, 0.0), (s12 + 10, 1.0), (1608, 1.0), (s14 + 6, 0.0)])
    return [Po, Pa]


def longday():
    r = rng(61)
    S_ = SEG
    s14, s15 = S_["s14"], S_["s15"]
    cut = s15 - 2
    Pu = Part("long_pad", s14 - 4, cut + 24, -26, desc="the long day: a slow rising pad (Dm - Bb - F - C - Dm9) that opens up as the sky cycles, swelling on 'seventy years' (1694-1711), a cut at 1733", verb=0.6)
    Pt = Part("long_pulse", s14, cut + 8, -30, desc="a soft felt tick on every beat that quietly grows (the clock never stops), a low D pedal; both stop dead at 1733", verb=0.35)
    chords = [(1609, ["D3", "A3", "F4", "A4"]), (1636, ["Bb2", "F3", "D4", "F4"]), (1664, ["F3", "C4", "A4", "C5"]), (1688, ["C3", "G3", "E4", "G4"]), (1704, ["D3", "A3", "F4", "A4", "E5"])]
    for i, (f0, nts) in enumerate(chords):
        f1 = chords[i + 1][0] if i + 1 < len(chords) else cut + 4
        Pu.put(chord_pad(nts, S(f1 - f0) + 0.6, r, att=1.2, rel=1.0, warm=700 + 250 * i, air=0.03 * i), f0 - 12, 0.7 + 0.1 * i)
    Pt.put(bass(hz("D1") * 2, r, 0.5, 6.0), s14 + 2)
    f = s14 + 4
    while f < cut:
        u = (f - s14) / (cut - s14)
        Pt.put(felt(hz("D4") if int((f - s14) / 15) % 2 else hz("A3"), r, 0.1 + 0.28 * u ** 1.2, 0.6), f, p=0.3 * (1 if int((f - s14) / 15) % 2 else -1))
        f += 15
    for j, nt in enumerate(["D5", "F5", "A5", "D6"]):
        Pu.put(vib(nt, r, 0.14 + 0.03 * j, 2.4), 1694 + 5 * j, p=-0.3 + 0.2 * j)       # "seventy years": a glimmer
    Pu.gain_curve([(s14 - 4, 0.0), (s14 + 20, 0.55), (1690, 0.95), (1711, 1.2), (cut - 2, 1.0), (cut + 1, 0.0), (cut + 24, 0.0)])
    Pt.gain_curve([(s14, 0.0), (s14 + 16, 1.0), (cut - 1, 1.0), (cut + 1, 0.0), (cut + 8, 0.0)])
    return [Pu, Pt]


def button():
    r = rng(63)
    S_ = SEG
    s15 = S_["s15"]
    Pb = Part("bt_bass", s15 - 2, TOTAL, -25, desc="the light playful button under the final question: bouncy pizz bass (C - Am - F - G), a low comic drop on NO (1801)", verb=0.15)
    Pk = Part("bt_kit", s15 - 2, TOTAL, -29, desc="soft hat ticks, a brush swish and snaps - very light", verb=0.2)
    Pv = Part("bt_vibes", s15 - 2, TOTAL, -25, desc="glock / vibes: a rising question on 'sleep?' (1767), a bright major stab on YES (1788), a wry two-note answer on NO (1801), the closing plink", verb=0.5)
    GRID[0] = O
    k0 = int(np.ceil((s15 + 4) / BAR))
    # the question: sparse pizz + hat while the question is read (1735-1788)
    for f, nt in ((1738, "C2"), (1753, "G2"), (1768, "C2"), (1783, "G2")):
        Pb.put(bass(hz(nt), r, 0.4, 0.5, mute=True), f)
    for f in range(1740, 1790, 15):
        Pk.put(hat(r, 0.12), f, p=0.35)
        Pk.put(rim(r, 0.1, 1900), f + 7, p=-0.3)
    Pv.put(glock(hz("E6"), 0.22, r, 1.4), 1738, p=-0.2)
    for j, nt in enumerate(["C5", "E5", "G5", "C6"]):                                   # "sleep?": a rising question
        Pv.put(vib(nt, r, 0.2 + 0.02 * j, 1.4), 1762 + 2.5 * j, p=-0.3 + 0.2 * j)
    for j, nt in enumerate(["C5", "E5", "G5", "C6", "E6"]):                              # YES: a bright major stab
        Pv.put(glock(hz(nt), 0.26 + 0.01 * j, r, 1.6), 1788 + 1.5 * j, p=-0.3 + 0.15 * j)
    Pb.put(bass(hz("C2"), r, 0.6, 0.5), 1788)
    for j, nt in enumerate(["Bb4", "E4"]):                                              # NO: a wry descending answer
        Pv.put(vib(nt, r, 0.22, 1.2), 1801 + 6 * j, p=0.2)
    Pb.put(bass(hz("Eb2"), r, 0.5, 0.5), 1801)
    Pb.put(bass(hz("C2"), r, 0.45, 0.7), 1809)
    # "Follow for more": the groove comes back lightly (1815-1840), a closing plink on the last word
    play_bars(Pb, Pk, Pv, 30, 31, r, vel=0.8, start=1815, until=1836)
    play_bars(Pb, Pk, Pv, 31, 32, r, vel=0.7, start=1815, until=1836)
    for j, nt in enumerate(["C5", "E5", "G5", "C6"]):
        Pv.put(glock(hz(nt), 0.2 + 0.03 * j, r, 2.6), 1832 + 3 * j, p=-0.3 + 0.2 * j)
    Pb.put(bass(hz("C2"), r, 0.55, 1.2), 1832)
    Pv.put(glock(hz("G6"), 0.2, r, 2.6), 1844, p=0.2)
    for P in (Pb, Pk, Pv):
        P.gain_curve([(s15 - 2, 0.0), (s15 + 2, 1.0), (FADE0, 1.0), (FADE1, 0.0)])
    return [Pb, Pk, Pv]


PARTS = [play, warm, lullaby, sad, old, longday, button]


def source_hash():
    h = hashlib.sha1()
    for f in ("music_sleep.py", "instruments_ant2.py", "dsp_ant2.py", "beats_sleep.py"):
        h.update(open(os.path.join(HERE, f), "rb").read())
    h.update(open(beats_sleep.CACHE, "rb").read())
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
    g = np.cos(np.pi / 2 * np.clip((t_f - FADE0) / (FADE1 - FADE0), 0, 1))   # fades with the picture, silence after
    return fades(out * g[None, :], 0.003, 0.003), parts


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:  # noqa
        pass
    import mix_sleep
    v = st(mix_sleep.load_voice())
    m, parts = render(integrated(v), print)
    os.makedirs(AUD, exist_ok=True)
    write_wav(os.path.join(AUD, "music.wav"), m)
    for p in parts:
        print(f"{p.name:<16} {p.f0:5d}-{p.f1:<5d} {p.level:+5.0f} LU ({p.mode})  {p.desc}")
    print(f"wrote {os.path.join(AUD, 'music.wav')} (before ducking)")


if __name__ == "__main__":
    main()
