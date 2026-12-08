# What If video 01 "Ant" music: ALL ORIGINAL, synthesized here (pizzicato plucks, vibes, music box, glock from
# instruments.py; wavetable pads, drones, bowed glass, felt pulses and an additive piano adapted from
# <ROOT>/GlitchHistory/tools/audio/music_onoda.py). No real songs, melodies or samples: every line is written here, the
# chord moves are generic. Parts are timed to the edit (beats_ant.py) and levelled against the voice; mix_ant.py ducks
# them under the voice.
#   hook      0-90       'What if...': a music-box figure, then a glissando run UP the box while he shrinks
#   street    70-395     curious / playful tension: pizzicato ostinato (Dm C Bb A, 100 BPM), vibes line on the crane,
#                        a music-box 'clock' on 'forty minutes'; cut out just before the first stomp
#   giants    392-592    low tension under the stomps, tremolo cluster on the scream, a vast open fifth + rising glass
#                        on the tilt up the 600 m leg, a small sad pluck line when he gives up, down into the crack
#   crater    587-880    golden curious tension (vibes ostinato, bass pluck), thinning at the rim; the antlion: low
#                        drone + cluster + glass creeping in, felt pulses on 'antlion / hides / sand / waiting'
#   dew       850-1172   wonder pad (Fmaj7 Bbmaj7 C6/9 Dm7 ...), music-box arpeggios + glass on the drop; A7sus on
#                        'sticks like glue', a glock 'plink' on the snap, darker (Dm Bb Gm) into the moss
#   monster   1186-1590  (after the planned silence) a dark tense low pulse: heartbeat lub-dub 60 -> 80 -> 100 ->
#                        132 BPM, low cluster pad, dissonant glass on the fangs, drone under the train, release
#   cold      1566-2253  cold sparse piano + thin high pad in A minor (Fmaj7#11 on the thermal switch, a warm C on
#                        'but you do'), slowly widening while the camera rises, darkening on 'the cold would get you'
#   sunrise   2240-end   hopeful soft swell: C(add9) -> Fmaj7/C -> C, a piano arpeggio + glock on SUBSCRIBE, ringing out
#   python tools/audio/music_ant.py   -> videos/01-ant/audio/music.wav (before ducking) + part levels
import hashlib
import os
import sys
import numpy as np
from dsp import SR, TAU, ns, tt, rng, dbg, lp, hp, bp, pan, st, place, fades, make_ir, convolve_st, integrated, momentary_max, colored, \
    smooth_noise, shape, phase, write_wav
from instruments import pluck, vibes, glock, musicbox
import beats_ant

BT = beats_ant.Beats()
B = BT.B
FPS = beats_ant.FPS
N = ns(BT.DUR)
TOTAL = BT.TOTAL
SEG = BT.SEG
HERE = os.path.dirname(os.path.abspath(__file__))
AUD = beats_ant.AUD
END_FADE = 1.5
LEVEL_OFFSET = 11.0         # dB on every part level below (the score sits this much closer to the voice)


def S(f):
    return f / FPS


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


def chords_into(P, seq, end, r, gain=1.0, x=0.6, **kw):
    """seq = [(frame, [notes])]: each chord fades in over 2x s centred on its change and holds x s past the next one"""
    kw.pop("att", None)
    for i, (f, notes) in enumerate(seq):
        f1 = seq[i + 1][0] if i + 1 < len(seq) else end
        P.put(chord_pad(notes, S(f1 - f) + 2 * x, r, att=2 * x, **kw), f - x * FPS, gain)


def grid(f0, f1, step):
    out = []
    f = float(f0)
    while f < f1:
        out.append(f)
        f += step
    return out


# ================================================================ the parts
def hook():
    r = rng(1)
    fs, f1 = B["s1_fs"], B["s1_f1"]
    P = Part("hook", 0, 96, -15, mode="mom", desc="'What if...': music-box D-F-A figure, then a glissando run UP the box while he shrinks (pitch-up), a glock ping on landing")
    for k, (d, nt) in enumerate(((0, "D5"), (4, "F5"), (8, "A5"))):
        P.put(musicbox(hz(nt), 0.5, r, 1.6), d, p=-0.2 + 0.2 * k)
    run = ["D5", "E5", "F5", "G5", "A5", "C6", "D6", "E6", "F6", "G6", "A6", "C7", "D7"]
    tms = fs + 4 + (f1 - fs - 12) * (1 - (1 - np.linspace(0, 1, len(run))) ** 1.7)    # accelerating up the box (ends in the pause before 'ant')
    for k, (f, nt) in enumerate(zip(tms, run)):
        P.put(musicbox(hz(nt), 0.35 + 0.02 * k, r, 1.0), f, p=-0.5 + k / len(run))
    P.put(glock(hz("A6"), 0.5, r, 2.0), f1 - 9, p=0.15)
    P.put(chord_pad(["D3", "A3", "E4", "F4"], S(96), r, att=0.4, rel=1.0, warm=1400, air=0.1), 0, 0.5)
    P.gain_curve([(0, 1.0), (f1 - 8, 1.0), (f1 + 2, 0.45), (96, 0.35)])                # out of the way of 'ant?'

    return [P]


def street():
    r = rng(2)
    a, cut = B["s1_f1"] + 6, B["s1_stomp"] - 3
    beat = 18.0
    P = Part("street", a - 6, cut + 30, -24, desc="curious / playful tension: pizzicato ostinato Dm C Bb A at 100 BPM, bass plucks, a soft pad; stops before the first stomp")
    bars = [("D", ["D4", None, "A3", "D4", None, "F4", "E4", None], "D2", ["D3", "F3", "A3"]),
            ("C", ["C4", None, "G3", "C4", None, "E4", "D4", None], "C2", ["C3", "E3", "G3"]),
            ("Bb", ["Bb3", None, "F3", "Bb3", None, "D4", "C4", None], "Bb1", ["Bb2", "D3", "F3"]),
            ("A", ["A3", None, "E3", "A3", None, "C#4", "E4", None], "A1", ["A2", "C#3", "E3"])]
    f = a + 18
    k = 0
    seq = []
    while f < cut - 2:
        name, riff, bass, ch = bars[k % 4]
        seq.append((int(f), ch))
        for j, nt in enumerate(riff):
            fj = f + j * beat / 2
            if nt and fj < cut - 2:
                P.put(pluck(hz(nt), 0.42 if j % 4 == 0 else 0.32, r, 0.5, 0.45), fj, p=0.25)
        for j in (0, 2):
            fj = f + j * beat
            if fj < cut - 2:
                P.put(pluck(hz(bass), 0.6, r, 1.0, 0.35), fj, p=-0.2)
        f += 4 * beat
        k += 1
    P.put(pluck(hz("D2"), 0.7, r, 1.2, 0.3), a, p=-0.2)
    chords_into(P, seq, cut + 10, r, gain=0.45, att=0.8, rel=0.8, warm=900)
    # vibes line on the crane ('five hundred steps') and on 'crossing the street'
    for f_, nt in ((B["s1_wide"], "F5"), (B["s1_wide"] + 36, "E5"), (B["s1_wide"] + 72, "D5"), (B["s1_street"] - 2, "C#5"), (B["s1_street"] + 34, "E5")):
        P.put(vibes(hz(nt), 0.5, r, 2.2), f_, p=0.35)
    # a music-box 'clock' ticking on 'forty minutes'
    for f_ in grid(B["s1_street"] + 36, cut - 4, beat):
        P.put(musicbox(hz("A6"), 0.22, r, 0.4), f_, p=-0.35)
    P.gain_curve([(a - 6, 0.0), (a + 6, 1.0), (B["s1_wide"], 1.0), (B["s1_street"], 1.05), (cut - 10, 1.0), (cut, 0.0)])
    return [P]


def giants():
    r = rng(3)
    a, end = B["s1_stomp"] - 2, SEG["crater"] + 6
    P = Part("giants", a, end, -24, desc="low tension under the giant: D drone + D/Eb/A cluster with tremolo on the scream, a sad pluck line on 'giveUp', down into the crack")
    P.put(drone(hz("D2"), S(end - a), r, att=0.4, rel=0.3), a)
    P.put(drone(hz("D1"), S(end - a), r, att=0.6, rel=0.3, beat=0.09), a, 0.6)
    P.put(chord_pad(["D2", "Eb2", "A2"], S(B["s1_giveUp"] - a), r, att=1.2, rel=0.8, warm=600, trem=0.35, trem_hz=7.0), a + 6, 0.8)
    for k, (f_, nt) in enumerate(((B["s1_giveUp"], "A4"), (B["s1_giveUp"] + 7, "G4"), (B["s1_giveUp"] + 14, "F4"), (B["s1_giveUp"] + 22, "E4"))):
        P.put(pluck(hz(nt), 0.4, r, 1.0, 0.4), f_, p=0.2)
    P.put(chord_pad(["D3", "F3", "A3"], S(B["s1_climb"] - B["s1_giveUp"]), r, att=0.6, rel=0.8, warm=800), B["s1_giveUp"], 0.6)
    for f_, nt in ((B["s1_climb"], "D3"), (B["s1_plunge"], "A2"), (B["s1_plunge"] + 12, "D2")):
        P.put(felt(hz(nt), r, 0.7, 2.0), f_)
    P.gain_curve([(a, 0.0), (B["s1_stomp"] + 4, 0.5), (B["s1_scream"], 0.9), (B["s1_giveUp"], 1.0), (SEG["crater"], 0.8), (end, 0.0)])
    t0, t1 = B["s1_tilt"], B["s1_down"] + 20
    V = Part("vast", t0 - 4, t1 + 30, -19, mode="mom", desc="the tilt up the 600 m leg: a vast open fifth (D A E) + glass rising into the sky")
    V.put(chord_pad(["D3", "A3", "E4", "A4"], S(t1 - t0), r, att=0.8, rel=1.0, warm=1500, air=0.12), t0 - 4)
    V.put(glass([hz("A5"), hz("E6"), hz("A6")], S(t1 - t0), r, att=0.9, rel=0.8), t0, 0.5)
    V.gain_curve([(t0 - 4, 0.0), (t0 + 20, 0.8), (B["s1_down"], 1.0), (t1, 0.4), (t1 + 30, 0.0)])
    return [P, V]


def crater():
    r = rng(4)
    a, end = SEG["crater"] + 4, SEG["dew"] + 20
    beat = 18.0
    P = Part("crater", a, B["s23_bottom"] + 20, -25, desc="golden curious tension: damped vibes ostinato (Dm9 / Gm9) + bass pluck, thinning at the rim")
    riffs = [(["D4", "F4", "A4", "E4", "F4", "A4", "C5", "A4"], "D2", ["D3", "F3", "A3", "C4"]), (["G3", "Bb3", "D4", "A4", "Bb3", "D4", "F4", "D4"], "G1", ["G2", "Bb2", "D3", "F3"])]
    f = a + 6
    k = 0
    seq = []
    stop = B["s23_bottom"]
    while f < stop:
        riff, bass, ch = riffs[k % 2]
        seq.append((int(f), ch))
        for j, nt in enumerate(riff):
            fj = f + j * beat / 2
            thin = fj > B["s23_stay"] and j % 2 == 1
            if fj < stop and not thin:
                P.put(vibes(hz(nt), 0.42 if j % 4 == 0 else 0.3, r, 0.6, damp=0.22, trem_depth=0.0), fj, p=0.3)
        for j in (0, 2):
            fj = f + j * beat
            if fj < stop:
                P.put(pluck(hz(bass), 0.55, r, 1.0, 0.35), fj, p=-0.2)
        f += 4 * beat
        k += 1
    chords_into(P, seq, stop + 10, r, gain=0.45, att=0.8, rel=0.8, warm=1100)
    P.gain_curve([(a, 0.0), (a + 14, 1.0), (B["s23_stay"], 0.9), (stop - 10, 0.6), (stop + 10, 0.0)])
    j0 = B["s23_because"]
    T = Part("antlion", j0, end, -21, desc="the antlion: low D drone + D/Eb cluster, high glass creeping in, felt pulses on 'antlion / hides / sand / waiting', tremolo; lifts into the grass")
    T.put(drone(hz("D1"), S(end - j0), r, att=1.5, rel=0.5, beat=0.1), j0)
    T.put(drone(hz("D2"), S(end - j0), r, att=1.8, rel=0.5), j0, 0.6)
    T.put(chord_pad(["D2", "Eb2", "A2", "D3"], S(B["s23_slide"] - j0), r, att=1.6, rel=0.6, warm=650, trem=0.3, trem_hz=6.0), j0 + 10, 0.9)
    T.put(glass([hz("D6"), hz("Eb6"), hz("A6")], S(B["s23_slide"] - B["s23_antlion"]), r, att=1.8, rel=0.8), B["s23_antlion"], 0.4)
    for f_, v in ((B["s23_antlion"], 0.7), (B["s23_hides"], 0.6), (B["s23_sand"], 0.9), (B["s23_waiting"], 0.8), (B["s23_slide"], 0.6)):
        T.put(felt(hz("D1"), r, v, 2.0), f_)
        T.put(felt(hz("D2"), r, v * 0.5, 1.6), f_)
    T.put(chord_pad(["G2", "D3", "A3", "C4"], S(end - B["s23_slide"]) + 0.3, r, att=0.6, rel=0.8, warm=1000), B["s23_slide"] + 2, 0.7)
    T.gain_curve([(j0, 0.0), (B["s23_antlion"], 0.6), (B["s23_sand"], 1.0), (B["s23_waiting"] + 10, 1.0), (B["s23_slide"] + 4, 0.6), (end, 0.0)])
    return [P, T]


def dew():
    r = rng(5)
    a, end = SEG["dew"] - 6, SEG["monster"] + 8
    P = Part("dew", a, end, -24, desc="wonder pad: Fmaj7 Bbmaj7 C6/9 Dm7 Bbmaj7 A7sus ('glue') Dm Bb Gm; fades into the moss", verb=0.4)
    b = B
    seq = [(a, ["F2", "C3", "E3", "A3"]), (b["s23_water"], ["Bb1", "F2", "D3", "A3"]), (b["s23_whole"], ["C2", "G2", "D3", "E3", "A3"]),
           (b["s23_but"], ["D2", "A2", "C3", "F3"]), (b["s23_size"], ["Bb1", "F2", "A2", "E3"]), (b["s23_sticks"], ["A1", "E2", "G2", "D3"]),
           (b["s23_fall"], ["D2", "A2", "F3"]), (b["s23_get"] - 16, ["Bb1", "F2", "D3"]), (b["s23_get"] + 8, ["G1", "D2", "Bb2"])]
    chords_into(P, seq, end, r, att=2.0, rel=1.2, warm=1100, air=0.06)
    P.gain_curve([(a, 0.0), (a + 30, 0.8), (b["s23_drop"], 1.0), (b["s23_glue"], 1.0), (b["s23_get"], 0.7), (end, 0.0)])
    W = Part("wonder", b["s23_drop"] - 6, b["s23_careful"] + 60, -19, mode="mom", desc="the drop: music-box arpeggios (F A C E / Bb D F A / C E G D) + bowed glass shimmer", verb=0.5)
    arps = [(b["s23_drop"], ["F5", "A5", "C6", "E6"]), (b["s23_water"], ["Bb4", "D5", "F5", "A5"]), (b["s23_whole"], ["C5", "E5", "G5", "D6"])]
    for i, (f0, notes) in enumerate(arps):
        f1 = arps[i + 1][0] if i + 1 < len(arps) else b["s23_careful"]
        for k, f_ in enumerate(grid(f0, f1, 9)):
            W.put(musicbox(hz(notes[k % 4]), 0.32, r, 1.4), f_, p=-0.4 + 0.25 * (k % 4))
    W.put(glass([hz("C6"), hz("E6"), hz("A6")], S(b["s23_careful"] - b["s23_drop"]), r, att=1.0, rel=1.2), b["s23_drop"], 0.5)
    W.gain_curve([(b["s23_drop"] - 6, 0.0), (b["s23_drop"] + 6, 1.0), (b["s23_but"], 0.8), (b["s23_careful"] + 40, 0.0)])
    G_ = Part("glue", b["b3_jerk"] - 2, b["b3_jerk"] + 60, -18, mode="mom", desc="a glock 'plink' on the snap of the water strand")
    G_.put(glock(hz("D6"), 0.6, r, 2.0), b["b3_jerk"] + 4, p=0.1)
    G_.put(glock(hz("A6"), 0.4, r, 1.6), b["b3_jerk"] + 7, p=0.25)
    return [P, W, G_]


def monster():
    r = rng(6)
    b = B
    a = b["s4_crawls"] - 6
    end = b["shot5_from"] + 24
    P = Part("pulse", a, end, -22, desc="dark tense low pulse: a heartbeat lub-dub (felt D1 + sub), 60 BPM on 'crawls', 80 on 'legs', 100 on 'centipede', 132 on 'hunts'; out under the train")
    tempo = [(a, 30.0), (b["s4_has"], 22.5), (b["s4_centi"], 18.0), (b["s4_hunts"], 13.6)]
    f = float(b["s4_crawls"])
    while f < b["k4_land"]:
        step = [x for x in tempo if x[0] <= f][-1][1]
        late = f >= b["s4_hunts"]
        P.put(felt(hz("D1"), r, 0.85, 1.4), f, p=0.0)
        P.put(drone(hz("D1"), 0.25, r, att=0.01, rel=0.3, beat=0.0), f, 0.35)
        P.put(felt(hz("D2") if not late else hz("Eb2"), r, 0.45, 1.0), f + step * 0.32, p=0.1)
        f += step
    P.gain_curve([(a, 0.0), (b["s4_crawls"] + 10, 0.65), (b["s4_has"], 0.85), (b["s4_bus"], 1.0), (b["s4_hunts"], 1.15), (b["k4_land"], 1.0), (b["k4_land"] + 10, 0.0), (end, 0.0)])
    C = Part("dread", b["s4_has"] - 10, end, -23, desc="low cluster pad (D Eb A) swelling into the 'bus', Dm(b9) with tremolo while it stands, everything rising on 'hunts', a drone under the train, released on 'gone'")
    C.put(chord_pad(["D2", "Eb2", "A2"], S(b["s4_bus"] - b["s4_has"]) + 0.5, r, att=1.5, rel=0.8, warm=600), b["s4_has"] - 10)
    C.put(chord_pad(["D2", "A2", "Eb3", "F3"], S(b["s4_hunts"] - b["s4_bus"]) + 0.4, r, att=0.6, rel=0.8, warm=700, trem=0.3, trem_hz=6.5), b["s4_bus"] - 4)
    C.put(chord_pad(["Eb2", "A2", "D3", "Eb3"], S(b["k4_land"] - b["s4_hunts"]) + 0.3, r, att=0.4, rel=0.6, warm=900, trem=0.45, trem_hz=9.0), b["s4_hunts"] - 4)
    C.put(drone(hz("D1"), S(b["s4_gone"] - b["k4_land"]) + 0.5, r, att=0.3, rel=1.0, beat=0.12), b["k4_land"])
    C.put(chord_pad(["D2", "A2", "D3", "F3"], S(end - b["s4_gone"]), r, att=0.8, rel=1.5, warm=800), b["s4_gone"] - 4, 0.7)
    C.gain_curve([(b["s4_has"] - 10, 0.0), (b["s4_bus"], 1.0), (b["s4_hunts"], 1.1), (b["k4_land"], 1.0), (b["s4_gone"], 0.8), (end, 0.0)])
    H = Part("bus_hit", b["s4_bus"] - 2, b["s4_bus"] + 90, -15, mode="mom", desc="a low hit as the whole bus-long body is revealed")
    H.put(felt(hz("D1"), r, 1.0, 2.5), b["s4_bus"])
    H.put(drone(hz("D1"), 2.0, r, att=0.02, rel=1.0, beat=0.0), b["s4_bus"], 0.6)
    F = Part("fangs", b["s4_venom"] - 20, b["s4_centi"] + 30, -24, mode="int", desc="dissonant high glass (Bb B F) creeping in on 'venom fangs'")
    F.put(glass([hz("Bb5"), hz("B5"), hz("F6")], S(b["s4_centi"] - b["s4_venom"]) + 0.8, r, att=0.8, rel=0.8), b["s4_venom"] - 20)
    return [P, C, H, F]


def cold():
    r = rng(7)
    b = B
    a, end = b["shot5_from"], b["end_from"] + 4
    P = Part("cold_pad", a, end, -26, desc="thin cold high pad in A minor: Asus2, F(add9), Am(add9), Fmaj7#11 (thermal), C ('but you do'), Am Fmaj7 Dm9 Esus E Am F C/G, low Am", verb=0.5)
    seq = [(a, ["A3", "E4", "B4"]), (b["s4_real"], ["F3", "C4", "G4", "A4"]), (b["s4_because"], ["A2", "E3", "B3", "C4"]),
           (b["th"], ["F2", "C3", "E3", "B3"]), (b["s4_butYou"], ["C3", "G3", "E4"]), (b["s4_smallest"], ["A2", "E3", "C4"]),
           (b["s4_shrew"], ["F2", "C3", "E3", "A3"]), (b["s4_dies"] - 60, ["D2", "A2", "E3", "F3"]), (b["s4_thousand"] - 10, ["E2", "B2", "A3"]),
           (b["s4_thousand"] + 30, ["E2", "B2", "G#3"]), (b["s4_survived"], ["A2", "E3", "C4"]), (b["s4_monster"] - 30, ["F2", "C3", "A3"]),
           (b["s4_monster"], ["G2", "C3", "E3"]), (b["s4_coldWould"] - 8, ["A1", "E2", "A2", "C3"])]
    chords_into(P, seq, end, r, att=2.0, rel=1.5, warm=1300, air=0.05)
    P.gain_curve([(a, 0.0), (a + 30, 0.7), (b["th"], 0.9), (b["rise0"], 1.0), (b["s4_coldWould"], 1.0), (b["fade0"], 0.6), (end, 0.0)])
    th = b["th"]
    T = Part("thermal_glass", th - 2, b["s4_smallest"] + 40, -27, desc="a cold electronic-ish glass shimmer (E6 B6) as the thermal view switches on")
    T.put(glass([hz("E6"), hz("B6")], S(b["s4_smallest"] - th), r, att=0.4, rel=1.0), th - 2)
    K = Part("piano", a, end, -18, mode="mom", desc="sparse cold piano notes (A minor), a warm C triad on 'but you do', a low A on 'the cold would get you'", verb=0.5)
    notes = [(a + 10, ["E5"]), (b["s4_real"], ["C5"]), (b["s4_because"], ["A4"]), (b["s4_fast"] - 30, ["B4"]), (th + 2, ["E5"]), (b["s4_warm"] - 10, ["C5"]),
             (b["s4_butYou"], ["C4", "G4", "E5"]), (b["s4_smallest"], ["A4"]), (b["s4_shrew"], ["E5"]), (b["s4_dies"] - 60, ["D5"]), (b["s4_dies"], ["C5"]),
             (b["s4_thousand"], ["B4"]), (b["s4_survived"], ["A4"]), (b["s4_survived"] + 40, ["C5"]), (b["s4_monster"], ["E5"]), (b["s4_coldWould"], ["A2", "E3", "A3"])]
    for i, (f_, ch) in enumerate(notes):
        f1 = notes[i + 1][0] if i + 1 < len(notes) else end + 30
        for j, nt in enumerate(ch):
            K.put(piano(hz(nt), S(f1 - f_) + 0.3, r, 0.38 if len(ch) == 1 else 0.32), f_ + 1.5 * j, p=0.2 - 0.15 * j)
    K.gain_curve([(a, 1.0), (b["fade0"], 1.0), (end, 0.0)])
    return [P, T, K]


def sunrise():
    r = rng(8)
    b = B
    a = b["fade0"]
    P = Part("sunrise", a, TOTAL, -19, desc="hopeful soft swell: C(add9) -> Fmaj7/C -> C, swelling to the sunrise and ringing out", verb=0.5)
    seq = [(a, ["C3", "G3", "D4", "E4"]), (b["end_from"] + 24, ["C3", "F3", "A3", "E4"]), (b["s4_sunrise"] - 6, ["C3", "G3", "C4", "E4", "G4"])]
    chords_into(P, seq, TOTAL + 30, r, att=1.6, rel=1.5, warm=1500, air=0.08)
    P.put(felt(hz("C2"), r, 0.6, 3.0), b["end_from"])
    P.gain_curve([(a, 0.0), (b["end_from"], 0.45), (b["s4_sunrise"] + 6, 1.0), (TOTAL, 1.0)])
    A = Part("sunrise_arp", b["end_from"], TOTAL, -16, mode="mom", desc="a rising piano arpeggio + glock as SUBSCRIBE pops in, a high glock at the sunrise", verb=0.55)
    for k, nt in enumerate(["C4", "E4", "G4", "D5", "E5", "G5"]):
        A.put(piano(hz(nt), 2.5, r, 0.34), b["end_from"] + 4 + 3 * k, p=-0.3 + 0.12 * k)
    A.put(glock(hz("E6"), 0.45, r, 2.0), b["end_from"] + 22, p=0.3)
    A.put(glock(hz("G6"), 0.4, r, 2.0), b["s4_sunrise"], p=-0.2)
    A.put(glock(hz("C7"), 0.35, r, 2.0), b["s4_sunrise"] + 6, p=0.2)
    return [P, A]


PARTS = [hook, street, giants, crater, dew, monster, cold, sunrise]


def source_hash():
    h = hashlib.sha1()
    for f in ("music_ant.py", "instruments.py", "dsp.py", "beats_ant.py"):
        h.update(open(os.path.join(HERE, f), "rb").read())
    h.update(open(beats_ant.CACHE, "rb").read())
    return h.hexdigest()[:12]


def render(v_ref, log=print):
    """all parts, each levelled to its LU vs the voice (integrated, or max momentary for swells / hits), one shared
    hall reverb -> (stereo, parts)"""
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
    wet = convolve_st(send, make_ir(rt60=2.6, seed=77, pre=0.022, hf=1.25, early=[(0.029, 0.3, -0.5), (0.053, 0.25, 0.5), (0.083, 0.2, 0.0)]))
    out = hp(dry + 0.5 * wet, 30, 2)
    tail = np.ones(N)
    k0 = N - ns(END_FADE)
    tail[k0:] = (0.5 + 0.5 * np.cos(np.pi * np.arange(N - k0) / (N - k0))) ** 1.5
    return fades(out * tail[None, :], 0.003, 0.003), parts


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:  # noqa
        pass
    import mix_ant
    v = st(mix_ant.voice_for_mix())
    m, parts = render(integrated(v), print)
    os.makedirs(AUD, exist_ok=True)
    write_wav(os.path.join(AUD, "music.wav"), m)
    for p in parts:
        print(f"{p.name:<16} {p.f0:5d}-{p.f1:<5d} {p.level:+5.0f} LU ({p.mode})  {p.desc}")
    print(f"wrote {os.path.join(AUD, 'music.wav')} (before ducking)")


if __name__ == "__main__":
    main()
