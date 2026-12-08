# What If video 01 "Ant" v2 music (copied from music_ant.py, which stays untouched): ALL ORIGINAL, synthesized here
# (pizzicato plucks, vibes, music box, glock, timpani from instruments_ant2.py; wavetable pads, drones, bowed glass,
# felt pulses and an additive piano from music_ant.py). No real songs, melodies or samples: every line is written here,
# the chord moves are generic. Playful-curious and light (the channel's comic style), tension for the centipede,
# cosy / sleepy for the ending. Parts are timed to the v2 edit (beats_ant2.py) and levelled against the voice;
# mix_ant2.py ducks them under the voice.
#   hook      0-112      'What if...': music box, a run DOWN the box while he shrinks, plink on landing, the ant
#   street    84-263     playful pizzicato ostinato (Dm C Bb A, 100 BPM), vibes on the coin, a fast music-box clock in
#                        the time-lapse, a tired falling slide on the brow wipe; stops before the sneaker
#   giants    234-430    sneaker hit, tremolo cluster under the shouts, a vast fifth up the leg, the dog: sneaky
#                        pizzicato tiptoe, curious vibes on the ears, an 'oh no' swell on the sniff, released on the tug
#   rain      414-668    low pizz pulse (Am F Dm E), timpani on the three big drops, a scurry on the run, F major relief
#   dew       654-975    wonder pad + music-box arpeggios + glass, a comic slide on the gum stretch, glock on the snap,
#                        staccato shakes on 'glue', alarmed tremolo on the slip, relief
#   monster   990-1443   heartbeat 60 -> 80 -> 100 -> 132 BPM, clusters, the bus hit, a riser cut on the bolt, the
#                        fangs stab, a drone under the train, release on 'gone'
#   cold      1425-1737  warm sunset swell draining into cold piano + high pad (A minor), icy glass (thermal), a
#                        munchy pizzicato for the crumb (4x through the time-lapse)
#   lullaby   1731-end   cosy music-box lullaby (F major), warmer at sunrise, a short button on the last image
#   python tools/audio/music_ant2.py   -> videos/01-ant/audio_v2/music.wav (before ducking) + part levels
import hashlib
import os
import sys
import numpy as np
from dsp_ant2 import SR, TAU, ns, tt, rng, dbg, lp, hp, bp, pan, st, place, fades, make_ir, convolve_st, integrated, momentary_max, colored, \
    smooth_noise, shape, phase, write_wav
from instruments_ant2 import pluck, vibes, glock, musicbox, timpani
import beats_ant2

BT = beats_ant2.Beats()
B = BT.B
FPS = beats_ant2.FPS
N = ns(BT.DUR)
TOTAL = BT.TOTAL
SEG = BT.SEG
HERE = os.path.dirname(os.path.abspath(__file__))
AUD = beats_ant2.AUD
END_FADE = 0.45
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


# ================================================================ the parts (v2)
def b(k):
    return B[k]


def hook():
    """'What if...': a music-box D-F-A figure, then a run DOWN the box while he shrinks (pitch falling), a glock plink
    as he lands, the ant: two curious vibes notes, his giggle: three quick plucks up"""
    r = rng(1)
    fs, f1 = b("s1_fs"), b("s1_f1")
    P = Part("hook", 0, 112, -15, mode="mom", desc="'What if...': music-box D-F-A, a run DOWN the box as he shrinks (falling pitch), glock plink on landing; vibes 'ding-ding' at the ant, a pluck giggle")
    for k, (d, nt) in enumerate(((0, "A5"), (4, "D6"), (8, "F6"))):
        P.put(musicbox(hz(nt), 0.5, r, 1.6), d, p=-0.2 + 0.2 * k)
    run = ["A6", "G6", "F6", "E6", "D6", "C6", "A5", "G5", "F5", "E5", "D5", "C5", "A4"]
    tms = fs + 2 + (f1 - fs - 6) * (1 - (1 - np.linspace(0, 1, len(run))) ** 1.6)
    for k, (f, nt) in enumerate(zip(tms, run)):
        P.put(musicbox(hz(nt), 0.36 + 0.015 * k, r, 1.0), f, p=0.5 - k / len(run))
    P.put(glock(hz("D6"), 0.5, r, 2.0), f1 + 1, p=0.1)
    P.put(chord_pad(["D3", "A3", "E4", "F4"], S(70), r, att=0.4, rel=1.0, warm=1400, air=0.1), 0, 0.5)
    for f, nt in ((b("s1_touch") + 1, "A5"), (b("s1_touch") + 6, "E6")):
        P.put(vibes(hz(nt), 0.5, r, 1.6), f, p=0.3)
    for k, nt in enumerate(("D5", "F5", "A5")):
        P.put(pluck(hz(nt), 0.42, r, 0.5, 0.5), b("s1_laugh") + 2 + 3 * k, p=-0.2)
    P.gain_curve([(0, 1.0), (f1 - 4, 1.0), (f1 + 4, 0.75), (112, 0.6)])
    return [P]


def street():
    """curious / playful: pizzicato ostinato (Dm C Bb A, 100 BPM) + bass plucks + soft pad; vibes on the coin; a fast
    music-box clock through the time-lapse; a tired falling slide on the brow wipe; stops before the sneaker"""
    r = rng(2)
    a, cut = b("s1_front") - 4, b("s1_stomp") - 3
    beat = 18.0
    P = Part("street", a - 6, cut + 30, -24, desc="playful curious: pizzicato ostinato Dm C Bb A at 100 BPM, bass plucks, a soft pad; stops just before the sneaker")
    bars = [(["D4", None, "A3", "D4", None, "F4", "E4", None], "D2", ["D3", "F3", "A3"]),
            (["C4", None, "G3", "C4", None, "E4", "D4", None], "C2", ["C3", "E3", "G3"]),
            (["Bb3", None, "F3", "Bb3", None, "D4", "C4", None], "Bb1", ["Bb2", "D3", "F3"]),
            (["A3", None, "E3", "A3", None, "C#4", "E4", None], "A1", ["A2", "C#3", "E3"])]
    f = a + 4
    k = 0
    seq = []
    lap0, lap1 = b("s1_sweep0"), b("s1_sweep1")
    while f < cut - 2:
        riff, bass, ch = bars[k % 4]
        seq.append((int(f), ch))
        for j, nt in enumerate(riff):
            fj = f + j * beat / 2
            if nt and fj < cut - 2 and not (b("s1_stop") - 4 < fj < cut):
                P.put(pluck(hz(nt), 0.42 if j % 4 == 0 else 0.32, r, 0.5, 0.45), fj, p=0.25)
        for j in (0, 2):
            fj = f + j * beat
            if fj < cut - 2:
                P.put(pluck(hz(bass), 0.6, r, 1.0, 0.35), fj, p=-0.2)
        f += 4 * beat
        k += 1
    chords_into(P, seq, cut + 10, r, gain=0.45, att=0.8, rel=0.8, warm=900)
    for f_, nt in ((b("s1_tall") - 2, "F5"), (b("s1_tall") + 16, "A5"), (b("s1_walk"), "E5")):
        P.put(vibes(hz(nt), 0.5, r, 2.2), f_, p=0.35)
    # the time-lapse: a quick music-box clock (twice as fast in the middle)
    f_ = lap0 - 4
    while f_ < lap1 + 4:
        u = np.clip((f_ - lap0) / max(1, lap1 - lap0), 0, 1)
        P.put(musicbox(hz("A6" if int(f_) % 2 else "E6"), 0.2, r, 0.4), f_, p=-0.35)
        f_ += 9 - 4.5 * np.sin(np.pi * u)
    # tired: a falling slide on the brow wipe
    for k, nt in enumerate(("A4", "G4", "F4", "E4", "D4")):
        P.put(pluck(hz(nt), 0.4 - 0.04 * k, r, 0.8, 0.4), b("s1_wipe") + 1 + 3 * k, p=0.2)
    P.gain_curve([(a - 6, 0.0), (a + 6, 1.0), (lap0, 1.0), (lap1, 1.05), (cut - 10, 1.0), (cut, 0.0)])
    return [P]


def giants():
    """the sneaker: a comic-tense hit, low drone + tremolo cluster under the shouts, a vast open fifth up her leg;
    the dog: a sneaky pizzicato tiptoe, an 'oh no' swell on the sniff, released on the tug, grey into the sky"""
    r = rng(3)
    a, end = b("s1_stomp") - 2, SEG["rain"] + 30
    H = Part("stomp_hit", a, a + 90, -13, mode="mom", desc="the sneaker slam: a low felt + timpani hit")
    H.put(felt(hz("D1"), r, 1.0, 2.5), b("s1_stomp"))
    H.put(timpani(hz("D2"), 0.9, r, 2.2), b("s1_stomp"))
    P = Part("giant", a, b("s1_down") + 14, -25, desc="low tension under the giant: D drone + D/Eb/A tremolo cluster while he shouts")
    P.put(drone(hz("D2"), S(b("s1_down") + 14 - a), r, att=0.4, rel=0.3), a)
    P.put(chord_pad(["D2", "Eb2", "A2"], S(b("s1_down") - a), r, att=1.2, rel=0.8, warm=600, trem=0.35, trem_hz=7.0), a + 6, 0.8)
    P.gain_curve([(a, 0.0), (b("s1_stomp") + 4, 0.5), (b("s1_scream"), 0.9), (b("s1_tilt"), 0.6), (b("s1_down") + 14, 0.0)])
    t0, t1 = b("s1_tilt"), b("s1_down") + 10
    V = Part("vast", t0 - 4, t1 + 30, -19, mode="mom", desc="'nobody hears you': up the 600 m leg - a vast open fifth (D A E) + glass rising into the sky")
    V.put(chord_pad(["D3", "A3", "E4", "A4"], S(t1 - t0), r, att=0.8, rel=1.0, warm=1500, air=0.12), t0 - 4)
    V.put(glass([hz("A5"), hz("E6"), hz("A6")], S(t1 - t0), r, att=0.9, rel=0.8), t0, 0.5)
    V.gain_curve([(t0 - 4, 0.0), (t0 + 16, 0.8), (b("s1_down") - 6, 1.0), (t1, 0.4), (t1 + 30, 0.0)])
    d0 = b("s1_down")
    D = Part("dog", d0 - 2, end, -24, desc="the dog: a sneaky pizzicato tiptoe (E minor, staccato), curious vibes on the ears / head tilt, an 'oh no' swell on the sniff, release on the tug")
    tip = ["E2", "G2", "B2", "E3", "D3", "B2", "Bb2", "A2"]
    f_ = d0 + 2
    k = 0
    while f_ < b("s1_sniff") - 2:
        D.put(pluck(hz(tip[k % len(tip)]), 0.5, r, 0.5, 0.25), f_, p=-0.15)
        f_ += 9
        k += 1
    D.put(chord_pad(["E2", "B2", "G3"], S(b("s1_sniff") - d0), r, att=1.0, rel=0.6, warm=700), d0)
    for f_, nt in ((b("s1_ears") + 1, "B5"), (b("s1_ears") + 5, "E6"), (b("s1_cock") + 2, "F6")):
        D.put(vibes(hz(nt), 0.5, r, 1.8), f_, p=0.3)
    D.put(chord_pad(["E2", "F2", "B2", "C3"], S(b("s1_tug") - b("s1_sniff")) + 0.4, r, att=0.4, rel=0.6, warm=900, trem=0.4, trem_hz=8.0), b("s1_sniff") - 6, 1.0)
    for k, nt in enumerate(("E4", "G4", "B4", "E5")):
        D.put(pluck(hz(nt), 0.45, r, 0.7, 0.4), b("s1_tug") + 2 + 2.5 * k, p=0.2)
    D.put(chord_pad(["A2", "E3", "G3", "C4"], S(end - b("s1_tug")) + 0.5, r, att=0.6, rel=1.2, warm=1000, air=0.08), b("s1_tug") + 2, 0.7)
    D.gain_curve([(d0 - 2, 0.0), (d0 + 10, 0.8), (b("s1_sniff"), 1.0), (b("s1_tug") + 4, 0.9), (SEG["rain"], 0.6), (end, 0.0)])
    return [H, P, V, D]


def rain():
    """the rain: a tense-playful low pizzicato pulse in A minor, timpani on the three big drops, a scurry when he
    runs, a relieved F major under the leaf"""
    r = rng(4)
    a, end = SEG["rain"] - 6, SEG["dew"] + 10
    beat = 18.0
    P = Part("rain", a, end, -25, desc="the rain: low pizz pulse (Am F Dm E), timpani on the big drops, a quick scurry on the run, a relieved F major under the leaf")
    bars = [("A1", ["A2", "C3", "E3"]), ("F1", ["F2", "A2", "C3"]), ("D2", ["D2", "F2", "A2"]), ("E1", ["E2", "G#2", "B2"])]
    f = SEG["rain"] + 4
    k = 0
    seq = []
    run0, dive1 = b("rb_RUN0") - 8, b("rb_DIVE1")
    while f < run0:
        bass, ch = bars[k % 4]
        seq.append((int(f), ch))
        for j in range(4):
            fj = f + j * beat
            if fj < run0:
                P.put(pluck(hz(bass) * (2 if j % 2 else 1), 0.55 if j == 0 else 0.4, r, 0.9, 0.3), fj, p=-0.15)
        f += 4 * beat
        k += 1
    chords_into(P, seq, run0 + 6, r, gain=0.4, att=0.8, rel=0.8, warm=800)
    for f_ in (b("rd_D1"), b("rd_D2"), b("rd_D3")):
        P.put(timpani(hz("A1"), 0.8, r, 2.0), f_)
    sc = ["A4", "C5", "E5", "A5", "G5", "E5", "C5", "E5"]
    f_ = run0
    k = 0
    while f_ < dive1:
        P.put(pluck(hz(sc[k % len(sc)]), 0.4, r, 0.4, 0.5), f_, p=0.25)
        f_ += 4.5
        k += 1
    P.put(chord_pad(["F2", "C3", "A3", "E4"], S(end - dive1), r, att=0.8, rel=1.2, warm=1200, air=0.06), dive1 - 2)
    P.put(vibes(hz("A5"), 0.45, r, 2.2), b("rb_SITF") + 8, p=0.3)
    P.put(vibes(hz("E6"), 0.4, r, 2.2), b("drum1") + 10, p=0.35)
    P.gain_curve([(a, 0.0), (SEG["rain"] + 6, 0.45), (b("s23_rain") - 2, 0.65), (b("s23_every"), 0.9), (b("rd_D3"), 1.0), (dive1, 0.8), (SEG["dew"] - 6, 0.5), (end, 0.0)])
    return [P]


def dew():
    """wonder: the dew drop (music box arpeggios, glass, Fmaj7 Bbmaj7 C6/9 pad), a comic rising slide on the gum
    stretch, a glock plink on the snap, staccato shakes on 'glue', an alarmed tremolo on 'fall in', relief"""
    r = rng(5)
    a, end = SEG["dew"] - 4, SEG["monster"] + 8
    P = Part("dew", a, end, -24, desc="wonder pad: Fmaj7 Bbmaj7 C6/9 Dm7 Bbmaj7 A7sus ('glue') Dm Bb Gm, fades into the drop", verb=0.4)
    seq = [(a, ["F2", "C3", "E3", "A3"]), (b("s23_water2"), ["Bb1", "F2", "D3", "A3"]), (b("s23_whole"), ["C2", "G2", "D3", "E3", "A3"]),
           (b("s23_but"), ["D2", "A2", "C3", "F3"]), (b("s23_size"), ["Bb1", "F2", "A2", "E3"]), (b("s23_sticks"), ["A1", "E2", "G2", "D3"]),
           (b("s23_fall") - 4, ["D2", "A2", "F3"]), (b("s23_get") - 4, ["Bb1", "F2", "D3"]), (b("db_safe") + 2, ["F2", "C3", "A3"])]
    chords_into(P, seq, end, r, att=2.0, rel=1.2, warm=1100, air=0.06)
    P.gain_curve([(a, 0.0), (a + 24, 0.8), (b("s23_drop"), 1.0), (b("s23_glue"), 1.0), (b("db_slip"), 0.7), (b("db_safe"), 0.9), (end, 0.0)])
    W = Part("wonder", b("s23_drop") - 6, b("s23_careful") + 40, -19, mode="mom", desc="the drop: music-box arpeggios (F A C E / Bb D F A / C E G D) + bowed glass shimmer", verb=0.5)
    arps = [(b("s23_drop"), ["F5", "A5", "C6", "E6"]), (b("s23_water2"), ["Bb4", "D5", "F5", "A5"]), (b("s23_whole"), ["C5", "E5", "G5", "D6"])]
    for i, (f0, notes) in enumerate(arps):
        f1 = arps[i + 1][0] if i + 1 < len(arps) else b("db_reach2")
        for k, f_ in enumerate(grid(f0, f1, 9)):
            W.put(musicbox(hz(notes[k % 4]), 0.32, r, 1.4), f_, p=-0.4 + 0.25 * (k % 4))
    W.put(glass([hz("C6"), hz("E6"), hz("A6")], S(b("db_reach2") - b("s23_drop")), r, att=1.0, rel=1.2), b("s23_drop"), 0.5)
    W.gain_curve([(b("s23_drop") - 6, 0.0), (b("s23_drop") + 6, 1.0), (b("s23_but"), 0.8), (b("s23_careful") + 30, 0.0)])
    C = Part("comic", b("db_pull0") - 2, SEG["monster"], -18, mode="mom", desc="comic hits: a slide rising with the gum stretch, a glock plink on the snap, staccato plucks on the shakes, an alarmed tremolo on the slip, a relieved pluck")
    p0, sn = b("db_pull0"), b("db_snap")
    sl = ["D4", "E4", "F4", "G4", "A4", "Bb4", "C5", "D5"]
    for k, f_ in enumerate(np.linspace(p0 + 2, sn - 2, len(sl))):
        C.put(vibes(hz(sl[k]), 0.25 + 0.03 * k, r, 0.8, damp=0.25, trem_depth=0.0), f_, p=0.3)
    C.put(glock(hz("D6"), 0.6, r, 2.0), sn + 1, p=0.1)
    C.put(glock(hz("A6"), 0.4, r, 1.6), sn + 4, p=0.25)
    for k, f_ in enumerate(grid(b("db_shake0") + 2, b("db_shake1") - 4, 4.5)):
        C.put(pluck(hz(("A4", "A4", "Bb4", "A4")[k % 4]), 0.34, r, 0.25, 0.6), f_, p=-0.25)
    C.put(chord_pad(["D3", "Eb3", "A3"], S(b("db_grab") - b("db_slip")) + 0.3, r, att=0.1, rel=0.4, warm=1500, trem=0.6, trem_hz=11.0), b("db_slip"), 0.9)
    for k, nt in enumerate(("A4", "D5", "F5")):
        C.put(pluck(hz(nt), 0.4, r, 0.7, 0.45), b("db_safe") + 1 + 3 * k, p=0.2)
    return [P, W, C]


def monster():
    """the centipede: (a hush) then a dark tense heartbeat 60 -> 80 -> 100 -> 132 BPM, low cluster pads, a hit on the
    bus, a riser into the bolt, dissonant glass on the fangs, a drone under the train, released on 'gone'"""
    r = rng(6)
    a = b("s4_crawls") - 6
    end = SEG["cold"] + 12
    P = Part("pulse", a, end, -22, desc="dark tense heartbeat (felt D1 + sub): 60 BPM on 'crawls', 80 on 'legs', 100 on 'centipede', 132 on 'hunts'; out under the train")
    tempo = [(a, 30.0), (b("s4_it"), 22.5), (b("s4_centi"), 18.0), (b("s4_hunts"), 13.6)]
    f = float(b("s4_crawls"))
    while f < b("k2_go") + 4:
        step = [x for x in tempo if x[0] <= f][-1][1]
        if not (b("bolt0") - 2 < f < b("s4_runs") + 4):
            late = f >= b("s4_hunts")
            P.put(felt(hz("D1"), r, 0.85, 1.4), f, p=0.0)
            P.put(drone(hz("D1"), 0.25, r, att=0.01, rel=0.3, beat=0.0), f, 0.35)
            P.put(felt(hz("D2") if not late else hz("Eb2"), r, 0.45, 1.0), f + step * 0.32, p=0.1)
        f += step
    P.gain_curve([(a, 0.0), (b("s4_crawls") + 10, 0.65), (b("s4_it"), 0.85), (b("s4_bus"), 1.0), (b("s4_hunts"), 1.15), (b("k2_go"), 1.0), (b("k2_go") + 10, 0.0), (end, 0.0)])
    Cl = Part("dread", b("s4_it") - 10, end, -23, desc="low cluster pad (D Eb A) swelling into the 'bus', Dm(b9) tremolo while it waits, everything rising on 'hunts', a drone under the train, released on 'gone'")
    Cl.put(chord_pad(["D2", "Eb2", "A2"], S(b("s4_bus") - b("s4_it")) + 0.5, r, att=1.5, rel=0.8, warm=600), b("s4_it") - 10)
    Cl.put(chord_pad(["D2", "A2", "Eb3", "F3"], S(b("s4_hunts") - b("s4_bus")) + 0.4, r, att=0.6, rel=0.8, warm=700, trem=0.3, trem_hz=6.5), b("s4_bus") - 4)
    Cl.put(chord_pad(["Eb2", "A2", "D3", "Eb3"], S(b("k2_go") - b("s4_hunts")) + 0.3, r, att=0.4, rel=0.6, warm=900, trem=0.45, trem_hz=9.0), b("s4_hunts") - 4)
    Cl.put(drone(hz("D1"), S(b("s4_gone") - b("k2_go")) + 0.5, r, att=0.3, rel=1.0, beat=0.12), b("k2_go"))
    Cl.put(chord_pad(["D2", "A2", "D3", "F3"], S(end - b("s4_gone")), r, att=0.8, rel=1.5, warm=800), b("s4_gone") - 4, 0.7)
    Cl.gain_curve([(b("s4_it") - 10, 0.0), (b("s4_bus"), 1.0), (b("bolt0"), 0.4), (b("s4_car"), 0.8), (b("s4_hunts"), 1.1), (b("k2_go"), 1.0), (b("s4_gone"), 0.8), (end, 0.0)])
    Hu = Part("hush", SEG["monster"] - 8, b("a_end") + 10, -27, desc="the hush by the stone: a very soft low D drone + a thin cold glass, something is wrong")
    Hu.put(drone(hz("D2"), S(b("a_end") - SEG["monster"]) + 0.3, r, att=0.8, rel=0.4, beat=0.11), SEG["monster"] - 8)
    Hu.put(glass([hz("A5"), hz("Bb5")], S(b("a_end") - b("s4_crawls")), r, att=1.2, rel=0.3), b("s4_crawls") - 4, 0.6)
    Hu.gain_curve([(SEG["monster"] - 8, 0.0), (SEG["monster"] + 10, 0.7), (b("s4_crawls"), 1.0), (b("a_end"), 1.0), (b("a_end") + 10, 0.0)])
    H = Part("bus_hit", b("s4_bus") - 2, b("s4_bus") + 90, -15, mode="mom", desc="a low hit as the whole bus-long body has passed")
    H.put(felt(hz("D1"), r, 1.0, 2.5), b("s4_bus"))
    H.put(drone(hz("D1"), 2.0, r, att=0.02, rel=1.0, beat=0.0), b("s4_bus"), 0.6)
    Bo = Part("bolt_sting", b("bolt0") - 30, b("s4_car"), -16, mode="mom", desc="'runs like a car': a rising string-like glass riser cut on the bolt, a low hit")
    Bo.put(glass([hz("D5"), hz("A5"), hz("D6")], S(30), r, att=0.9, rel=0.05), b("bolt0") - 30, 0.6)
    Bo.put(timpani(hz("D2"), 1.0, r, 2.0), b("bolt0"))
    Bo.gain_curve([(b("bolt0") - 30, 0.0), (b("bolt0") - 2, 1.0), (b("bolt0"), 1.0), (b("s4_car"), 0.5)])
    F = Part("fangs", b("s4_centi") - 10, b("s4_hunts") + 30, -21, mode="int", desc="'It's a centipede': a stab of dissonant glass (Bb B F) + low hit on the reveal")
    F.put(glass([hz("Bb5"), hz("B5"), hz("F6")], S(b("s4_hunts") - b("s4_centi")) + 0.8, r, att=0.3, rel=0.8), b("s4_centi") - 6)
    F.put(felt(hz("D1"), r, 1.0, 2.0), b("s4_centi"))
    F.put(timpani(hz("Eb2"), 0.8, r, 2.0), b("s4_centi"))
    return [Hu, P, Cl, H, Bo, F]


def cold():
    """sunset -> the cold: a warm sunset chord that drains into a cold sparse piano + thin high pad in A minor, an
    icy glass in the thermal view, a playful munchy pizzicato for the crumb (4x through the time-lapse)"""
    r = rng(7)
    a, sl = SEG["cold"], b("k5_yawn0")
    W = Part("sunset", a - 6, b("s5_starts") + 20, -24, desc="the sunset: a warm Fmaj9 swell that drains as the light goes", verb=0.5)
    W.put(chord_pad(["F2", "C3", "G3", "A3", "E4"], S(b("s5_starts") - a), r, att=0.6, rel=1.5, warm=1500, air=0.08), a - 6)
    W.gain_curve([(a - 6, 0.0), (a + 6, 1.0), (b("s5_real"), 0.9), (b("s5_starts") + 10, 0.0)])
    P = Part("cold_pad", b("s5_real") - 10, sl + 10, -26, desc="thin cold high pad in A minor: Asus2, Am(add9), Fmaj7#11 (thermal), Dm9, E, Am", verb=0.5)
    seq = [(b("s5_real") - 10, ["A3", "E4", "B4"]), (b("s5_starts"), ["A2", "E3", "B3", "C4"]), (b("sh5_thermal"), ["F2", "C3", "E3", "B3"]),
           (b("s5_fast"), ["D2", "A2", "E3", "F3"]), (b("sh5_night"), ["A2", "E3", "C4"])]
    chords_into(P, seq, sl + 10, r, att=2.0, rel=1.5, warm=1300, air=0.05)
    P.gain_curve([(b("s5_real") - 10, 0.0), (b("s5_starts"), 0.8), (b("sh5_thermal"), 1.0), (b("sh5_night"), 0.6), (b("s5_eat"), 0.35), (sl + 10, 0.0)])
    T = Part("thermal_glass", b("sh5_thermal") - 2, b("sh5_night") + 20, -27, desc="an icy electronic-ish glass shimmer (E6 B6) in the thermal view")
    T.put(glass([hz("E6"), hz("B6")], S(b("sh5_night") - b("sh5_thermal")), r, att=0.4, rel=0.6), b("sh5_thermal") - 2)
    K = Part("piano", b("s5_real") - 2, b("s5_to") + 30, -18, mode="mom", desc="sparse cold piano notes (A minor) through the draining light and the thermal view", verb=0.5)
    notes = [(b("s5_real"), ["E5"]), (b("s5_starts"), ["C5"]), (b("sh5_thermal") + 2, ["A4"]), (b("s5_lose"), ["B4"]), (b("s5_heat") + 6, ["E5"]), (b("s5_fast"), ["D5"]),
             (b("s5_fast") + 10, ["C5"])]
    for i, (f_, ch) in enumerate(notes):
        f1 = notes[i + 1][0] if i + 1 < len(notes) else b("s5_to") + 20
        for j, nt in enumerate(ch):
            K.put(piano(hz(nt), S(f1 - f_) + 0.3, r, 0.36), f_ + 1.5 * j, p=0.2 - 0.15 * j)
    # the crumb: a playful munchy pizzicato (F major bounce), 4x through the time-lapse
    M = Part("munch", b("s5_to") - 4, sl + 4, -24, desc="'to stay warm': a playful munchy pizzicato bounce (F C Dm Bb) for the crumb, rushing 4x in the time-lapse, stopping on the yawn")
    tc_rate = 1 + 3 * np.clip(np.interp(np.arange(TOTAL), [b("s5_every") - 8, b("s5_every") + 4, b("s5_all") - 6, b("s5_all") + 6], [0, 1, 1, 0]), 0, 1)
    pat = [("F2", "A4"), (None, "C5"), ("C3", "A4"), (None, "F4"), ("D2", "F4"), (None, "A4"), ("Bb1", "D5"), (None, "C5")]
    f_ = float(b("s5_to") + 2)
    k = 0
    while f_ < sl - 2:
        bs, hi = pat[k % len(pat)]
        if bs:
            M.put(pluck(hz(bs), 0.55, r, 0.9, 0.3), f_, p=-0.2)
        M.put(pluck(hz(hi), 0.36, r, 0.45, 0.5), f_, p=0.25)
        f_ += 9.0 / tc_rate[int(f_)]
        k += 1
    M.put(chord_pad(["F2", "C3", "A3"], S(sl - b("s5_to")), r, att=1.0, rel=0.8, warm=1000), b("s5_to"), 0.4)
    M.gain_curve([(b("s5_to") - 4, 0.0), (b("s5_to") + 8, 0.8), (b("k5_walk1"), 1.0), (b("s5_every"), 1.0), (b("s5_all"), 0.8), (sl + 4, 0.0)])
    return [W, P, T, K, M]


def lullaby():
    """'all night long': a cosy sleepy music-box lullaby over a warm pad (F major), a warm dawn swell where the sun
    touches the frozen ants, and a short button on the last image (no CTA)"""
    r = rng(8)
    a = b("k5_yawn0") - 2
    P = Part("lullaby_pad", a, TOTAL, -24, desc="cosy warm pad: F(add9) -> Bbmaj7/F -> F, swelling warmer when the sun comes up", verb=0.55)
    seq = [(a, ["F2", "C3", "G3", "A3"]), (b("sh5_dawn") + 8, ["F2", "Bb2", "D3", "A3"]), (b("s5_wait") - 6, ["F2", "C3", "A3", "C4", "E4"])]
    chords_into(P, seq, TOTAL + 30, r, att=1.6, rel=1.5, warm=1400, air=0.08)
    P.gain_curve([(a, 0.0), (a + 14, 0.8), (b("sh5_dawn"), 0.8), (b("s5_wait"), 1.0), (TOTAL, 0.9)])
    L = Part("lullaby", a, TOTAL, -20, mode="mom", desc="a slow sleepy music-box lullaby (C A F A / Bb D F D / C ...), glock touches as the sun arrives", verb=0.55)
    mel = [("C6", 0), ("A5", 9), ("F5", 18), ("A5", 27), ("Bb5", 36), ("D6", 45), ("F5", 54), ("D6", 63), ("C6", 72), ("A5", 81), ("G5", 90), ("E5", 99)]
    for nt, d in mel:
        f_ = b("k5_yawn1") + d
        if f_ < b("s5_sunW") - 4:
            L.put(musicbox(hz(nt), 0.3, r, 1.6), f_, p=-0.3 + 0.05 * (d % 4))
    L.put(glock(hz("A6"), 0.35, r, 2.0), b("s5_wait") - 4, p=0.25)
    L.put(glock(hz("C7"), 0.3, r, 2.0), b("s5_wait") + 4, p=-0.2)
    Bt = Part("button", b("s5_sunW"), TOTAL, -16, mode="mom", desc="the button on the last image (the antenna tap): a pizz F + glock C/F, ringing out", verb=0.5)
    t0 = b("s5_sunW") + 10
    Bt.put(pluck(hz("F2"), 0.6, r, 1.2, 0.35), t0, p=-0.1)
    Bt.put(pluck(hz("F3"), 0.5, r, 1.0, 0.4), t0, p=0.1)
    Bt.put(glock(hz("C6"), 0.45, r, 1.6), t0 + 1, p=0.2)
    Bt.put(glock(hz("F6"), 0.4, r, 1.6), t0 + 6, p=-0.2)
    return [P, L, Bt]


PARTS = [hook, street, giants, rain, dew, monster, cold, lullaby]


def source_hash():
    h = hashlib.sha1()
    for f in ("music_ant2.py", "instruments_ant2.py", "dsp_ant2.py", "beats_ant2.py"):
        h.update(open(os.path.join(HERE, f), "rb").read())
    h.update(open(beats_ant2.CACHE, "rb").read())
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
    import mix_ant2
    v = st(mix_ant2.voice_for_mix())
    m, parts = render(integrated(v), print)
    os.makedirs(AUD, exist_ok=True)
    write_wav(os.path.join(AUD, "music.wav"), m)
    for p in parts:
        print(f"{p.name:<16} {p.f0:5d}-{p.f1:<5d} {p.level:+5.0f} LU ({p.mode})  {p.desc}")
    print(f"wrote {os.path.join(AUD, 'music.wav')} (before ducking)")


if __name__ == "__main__":
    main()
