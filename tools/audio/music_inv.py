# What If 02 "Invisible" music (pattern of music_ant2.py, which stays untouched; its voices are imported read-only):
# ALL ORIGINAL, synthesized here (pizzicato, vibes, glock, music box, timpani, snare, brushes, cymbal, brass from
# instruments_ant2.py; wavetable pads, glass, felt copied from music_ant2.py; a drawbar organ written here). No real songs or
# melodies: every line is written here, the chord moves are generic. Light / sneaky / playful (the channel's comic
# style), building in the arena and the store, scary in Area 51, warm and soft in the apartment until "he'll never
# find out", then it falls away to almost nothing; zero from the cut to black.
# DRAFT 2 = VOICE v2 FRAMES (TOTAL_V2 = 1768, cut at VOICE_END = 1744): the wake-up shot plays [0, WAKE_END = 101), the v1
# edit from v1 frame 50 on is delayed by HOOK_SHIFT = 51 (V(f) = a v1 frame literal -> v2). Word / edit beats come from
# beats_inv (already v2); wake_* / a51_* are placeholders there until agents W / D2 export their frames.
#   wake      0-105      a soft D-major pad under the alarm, a sleepy music-box figure as he wakes, a glass + glock sparkle
#                        on 'invisible' (the figure turns minor), held breath on the gasp, a pizz question on 'for one day?'
#   hook      99-198     sneaky pizzicato (D minor), plucks on 'tickets' / 'locks', a confident walking bass on 'nobody
#                        can stop you', a button on 'you'
#   arena     192-596    a snare swell down the tunnel, an arena-organ fill as the hall opens, a playful groove (F C Dm
#                        Bb), a roll into the DUNK hit, glock on the high five, rising tension over the price, a sting
#                        on the phone total, a 'wow' stab on 'dollars', a cheeky 'ta-da' on 'nothing' + popcorn plinks
#   store     585-926    sneaky night pizzicato (A minor), a 'ka-ching' on the till, a greedy glock run on 'grab', a
#                        comic stop + tuba droop on "isn't invisible", ticking tension under the cameras, a chase
#   area 51   918-1541   the night base: a dark drone + low tiptoe + a far-off military snare, frozen on the sneeze, a
#                        line falling 'deeper and deeper', a swell on the round door, a cold dissonant cluster for the
#                        alien scientists, a stab on 'turn', tremolo terror, icy glass in the heat view, a nervous
#                        speeding ostinato as the device locks on, then the alarm chase with a timpani on the escape
#   finale    1533-1744  a warm music-box tune (F major) with a soft pizz on every tiptoe step, held breath on her
#                        glance, thinning on "Don't worry", one last low note fading on "he'll never find out"
#   python tools/audio/music_inv.py   -> videos/02-invisible/audio/music.wav (before ducking) + part levels
import hashlib
import os
import sys
import numpy as np
from dsp_ant2 import SR, TAU, ns, tt, rng, dbg, lp, hp, bp, pan, st, place, fades, make_ir, convolve_st, integrated, momentary_max, \
    smooth_noise, phase, write_wav, colored
from instruments_ant2 import pluck, vibes, glock, musicbox, timpani, snare, snare_roll, cymbal, brush, brass
import beats_inv

BT = beats_inv.Beats()
B = BT.B
FPS = beats_inv.FPS
N = ns(BT.DUR)
TOTAL = BT.TOTAL
SEG = BT.SEG
HERE = os.path.dirname(os.path.abspath(__file__))
AUD = beats_inv.AUD
CUT = BT.VOICE_END
WAKE_END = BT.WAKE_END
LEVEL_OFFSET = 11.0


def S(f):
    return f / FPS


def b(name, default, off=0):
    """an edit / word beat (v2); a numeric default is a v1 frame (shifted), a string default a v2 word anchor"""
    return BT.beat(name, default, off)


def b2(name, default_v2, off=0):
    """a beat with a default already in v2 frames (the wake-up shot)"""
    return BT.B.get(name, default_v2) + off


def V(f):
    """a literal v1 frame (the shot files) -> v2"""
    return BT.v2(f)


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


def organ(f, dur, r, vel=0.5):
    """a drawbar arena organ: additive partials (8' 4' 2 2/3' 2'), key click, a rotary-speaker wobble"""
    n = ns(dur + 0.08)
    t = np.arange(n) / SR
    wob = 1 + 0.003 * np.sin(TAU * 6.3 * t)
    y = sum(a * np.sin(TAU * f * k * wob * t + r.uniform(0, TAU)) for k, a in ((1, 1.0), (2, 0.7), (3, 0.45), (4, 0.35), (6, 0.15), (8, 0.1)))
    e = np.clip(t / 0.006, 0, 1) * np.clip((dur + 0.08 - t) / 0.08, 0, 1)
    y = y * e * (1 + 0.12 * np.sin(TAU * 6.3 * t + 1.0))
    y += hp(r.standard_normal(n), 2500) * np.exp(-t / 0.003) * 0.2
    return pan(lp(y, 6000, 1) * vel, 0.0) * np.array([[1.0 + 0.1 * np.sin(0.3)], [1.0 - 0.1 * np.sin(0.3)]])


def notes(P, seq, f0, step, fn, gain=1.0, p=0.0, until=None):
    """seq = note names / None (rests) on a grid of `step` frames from f0"""
    for i, nt in enumerate(seq):
        f = f0 + i * step
        if nt and (until is None or f < until):
            P.put(fn(nt, i), f, gain, p)


# ================================================================ 0 wake-up (v2 frames [0, WAKE_END); agent W's shot)
def wake():
    r = rng(6)
    wk = WAKE_END
    a1, woke = b2("wake_eyes", 20) - 2, b2("h_woke", 20)
    inv, inv_end = b2("h_invisible", 30), b2("h_invisibleEnd", 55)
    gasp, day, day_end = b2("wake_eyesWide", 72), b2("h_day", 79), b2("h_dayEnd", 90)
    up = b2("wake_up", 96)
    M = Part("wake_morning", 0, wk + 4, -24, desc="the bedroom at 7:00: a soft warm D-major pad, a sleepy music-box figure as he wakes; minor and slower after 'invisible', held breath as his eyes go wide", verb=0.55)
    M.put(chord_pad(["D3", "F#3", "A3"], S(inv + 3), r, att=0.8, rel=0.5, warm=900), 0, 0.5)
    M.put(chord_pad(["D3", "F3", "A3"], S(wk + 4 - inv), r, att=0.5, rel=0.4, warm=900), inv - 2, 0.5)
    fig = ["D5", "A4", "F#5", "A4", "E5", "A4", "D5", None]
    for i, f in enumerate(grid(a1 + 1, inv - 2, 4)):
        if fig[i % 8]:
            M.put(musicbox(hz(fig[i % 8]), 0.3, r, 1.3), f, p=-0.25 + 0.5 * (i % 2))
    fig2 = ["D5", "A4", "F5", "A4", "E5", None, "C#5", None]
    for i, f in enumerate(grid(inv_end + 2, day - 2, 5)):
        if fig2[i % 8] and not (gasp - 2 <= f < gasp + 8):
            M.put(musicbox(hz(fig2[i % 8]), 0.27, r, 1.4), f, p=0.25 - 0.5 * (i % 2))
    M.put(vibes(hz("A4"), 0.3, r, 1.6), woke, p=-0.2)
    M.gain_curve([(0, 0.0), (6, 0.55), (a1, 0.55), (a1 + 4, 1.0), (inv - 2, 1.0), (inv + 2, 0.5), (inv_end, 0.8), (gasp - 2, 0.8), (gasp + 1, 0.35),
                  (gasp + 10, 0.8), (wk - 2, 0.6), (wk + 4, 0.0)])
    Sp = Part("wake_sparkle", inv - 2, inv + 70, -17, mode="mom", desc="'invisible': a glock + music-box sparkle up (D F A D F) over a glass chord swelling with the fade-out of his body", verb=0.5)
    for k, nt in enumerate(["D6", "F6", "A6", "D7", "F7"]):
        Sp.put(glock(hz(nt), 0.4 - 0.04 * k, r, 1.6), inv + 3 * k, p=-0.4 + 0.2 * k)
        Sp.put(musicbox(hz(nt), 0.3, r, 1.2), inv + 1 + 3 * k, p=0.4 - 0.2 * k)
    Sp.put(glass([hz("A5"), hz("D6"), hz("F6")], S(inv_end - inv + 6), r, att=0.5, rel=0.9), inv, 0.6)
    Q = Part("wake_question", day - 2, wk + 8, -19, mode="mom", desc="'for one day?': a pizz question (D up to A) left hanging on a high glock E; a pizz pick-up (A C#) as he springs up, resolved by the hook's D on the cut", verb=0.45)
    Q.put(pluck(hz("D3"), 0.55, r, 0.9, 0.45), day, p=-0.15)
    Q.put(pluck(hz("A3"), 0.5, r, 0.9, 0.45), day + 4, p=0.15)
    Q.put(glock(hz("E6"), 0.4, r, 1.6), day_end, p=0.25)
    Q.put(pluck(hz("A2"), 0.5, r, 0.6, 0.45), up, p=-0.1)
    Q.put(pluck(hz("C#3"), 0.5, r, 0.6, 0.45), up + 2.5, p=0.1)
    return [M, Sp, Q]


# ================================================================ 1 hook (from WAKE_END: 'Free NBA Finals tickets ...')
def hook():
    r = rng(1)
    wk = WAKE_END
    tick_, locks, nobody, you = b("w_tickets", 52), b("w_locks", 77), b("w_nobody", 99), V(129)
    end = SEG["arena"]
    P = Part("hook_sneak", wk - 2, end + 6, -25, desc="sneaky pizzicato in D minor (8-frame steps), soft pad; plucks on 'tickets' / 'locks'")
    riff = ["D3", None, "A2", None, "F3", None, "E3", "D3", None, "A2", None, "C3", None, "C#3", None, None]
    f = wk
    while f < nobody - 4:
        notes(P, riff, f, 4, lambda nt, i: pluck(hz(nt), 0.42 if i % 4 == 0 else 0.3, r, 0.5, 0.4), until=nobody - 4, p=0.2)
        P.put(pluck(hz("D2"), 0.55, r, 0.9, 0.3), f, p=-0.2)
        P.put(pluck(hz("A1"), 0.45, r, 0.9, 0.3), f + 32, p=-0.2)
        f += 64
    P.put(chord_pad(["D3", "F3", "A3"], S(nobody - wk), r, att=0.3, rel=0.8, warm=900), wk, 0.45)
    P.put(pluck(hz("D4"), 0.5, r, 0.8, 0.6), tick_, p=0.3)
    P.put(pluck(hz("F4"), 0.5, r, 0.8, 0.6), locks, p=0.3)
    P.put(pluck(hz("A4"), 0.45, r, 0.8, 0.6), locks + 4, p=0.3)
    # 'and nobody can stop you': a confident walking bass + brushes, rising to 'you'
    walk = ["D2", "F2", "G2", "A2", "Bb2", "A2", "G2", "A2"]
    for k, nt in enumerate(walk):
        fk = nobody - 2 + 4.6 * k
        if fk < you:
            P.put(pluck(hz(nt), 0.6, r, 0.7, 0.4), fk, p=-0.15)
            P.put(brush(0.5, r, 0.25), fk + 2.3, 0.7, 0.3)
    for k, nt in enumerate(["D4", "E4", "F4", "G4", "A4"]):
        P.put(pluck(hz(nt), 0.36 + 0.03 * k, r, 0.6, 0.55), you - 20 + 4 * k, p=0.25)
    P.put(chord_pad(["D3", "A3", "D4", "F4"], S(end + 6 - nobody), r, att=0.4, rel=1.0, warm=1300), nobody, 0.4)
    P.gain_curve([(wk - 2, 0.0), (wk + 2, 1.0), (you, 1.1), (end - 4, 0.9), (end + 6, 0.0)])
    Bt = Part("hook_button", you, end + 4, -18, mode="mom", desc="'stop you': a button - pizz D + A, glock D")
    Bt.put(pluck(hz("D3"), 0.6, r, 1.0, 0.5), you + 3, p=-0.1)
    Bt.put(pluck(hz("A3"), 0.5, r, 1.0, 0.5), you + 3, p=0.1)
    Bt.put(glock(hz("D6"), 0.45, r, 1.6), you + 4, p=0.2)
    return [P, Bt]


# ================================================================ 2 arena
def arena():
    r = rng(2)
    a0, out = SEG["arena"], V(211)
    slam, slap, reveal = b("slam", 317), b("slap", 340), b("reveal", 428)
    seats, dollars, paid, nothing = b("w_seats", 368), b("w_dollars", 462), b("w_paid", 499), b("w_nothing", 506)
    tosses = [b("pop_toss0", 517), b("pop_toss1", 523), b("pop_toss2", 529)]
    end = SEG["store"]
    T = Part("tunnel", a0 - 4, out + 6, -25, desc="down the tunnel: a low pulse + a snare roll swelling toward the light")
    for k in range(9):
        T.put(pluck(hz("F1"), 0.5, r, 0.9, 0.3), a0 + 8 * k * 1.0 + 4, p=0.0)
    for tt_, v in snare_roll(S(V(170)), S(out), 0.05, 0.5, r, rate=20):
        T.put(snare(v, r, 0.2, 1.05, 1.0, buzz=True), tt_ * FPS, 0.5, 0.1)
    T.put(chord_pad(["F2", "C3", "F3"], S(out - a0), r, att=1.5, rel=0.6, warm=700), a0, 0.5)
    T.gain_curve([(a0 - 4, 0.0), (a0 + 8, 0.6), (out - 6, 1.0), (out + 6, 0.0)])
    O = Part("organ_fill", out - 2, out + 24, -19, mode="mom", desc="the hall opens: an arena-organ fill (own 'da-da-da-DAH' up an F chord)", verb=0.45)
    for k, (nt, d, dur) in enumerate((("C4", 0, 0.12), ("F4", 3, 0.12), ("A4", 6, 0.12), ("C5", 9, 0.45))):
        for x in (nt,) + (("F4", "A4") if k == 3 else ()):
            O.put(organ(hz(x), dur, r, 0.4), out + d)
    # the groove (F C Dm Bb, 16-frame beats) from the hall opening until the price talk
    G_ = Part("groove", out, seats + 8, -25, desc="the arena groove: pizz ostinato + bass + brushes + vibes chords (F C Dm Bb), 112 BPM; rolls into the dunk")
    bars = [(["F3", None, "C4", "A3", None, "C4", "F4", None], "F2", ["F3", "A3", "C4"]),
            (["E3", None, "C4", "G3", None, "C4", "E4", None], "C2", ["E3", "G3", "C4"]),
            (["D3", None, "A3", "F3", None, "A3", "D4", None], "D2", ["D3", "F3", "A3"]),
            (["D3", None, "Bb3", "F3", None, "Bb3", "D4", None], "Bb1", ["D3", "F3", "Bb3"])]
    beat = 16.0
    f, k = float(out + 2), 0
    seq = []
    while f < seats:
        riff, bass, ch = bars[k % 4]
        seq.append((int(f), ch))
        for j, nt in enumerate(riff):
            fj = f + j * beat / 2
            if nt and fj < seats and not (slam - 14 < fj < slam + 2):
                G_.put(pluck(hz(nt), 0.4 if j % 4 == 0 else 0.3, r, 0.5, 0.5), fj, p=0.25)
        for j in range(4):
            fj = f + j * beat
            if fj < seats and not (slam - 14 < fj < slam + 2):
                if j % 2 == 0:
                    G_.put(pluck(hz(bass), 0.6, r, 0.9, 0.35), fj, p=-0.2)
                G_.put(brush(0.55 if j % 2 else 0.35, r, 0.3), fj + (beat / 2 if j % 2 == 0 else 0), 0.8, 0.3)
        f += 4 * beat
        k += 1
    chords_into(G_, seq, seats + 8, r, gain=0.35, att=0.5, rel=0.6, warm=1100)
    for tt_, v in snare_roll(S(slam - 14), S(slam - 0.5), 0.15, 0.85, r, rate=24):
        G_.put(snare(v, r, 0.22, 1.0, 1.0, buzz=True), tt_ * FPS, 0.7, 0.1)
    G_.gain_curve([(out, 0.0), (out + 6, 1.0), (slam - 2, 1.1), (slam + 2, 0.85), (seats - 4, 0.85), (seats + 8, 0.0)])
    H = Part("dunk_hit", slam - 1, slam + 70, -11, mode="mom", desc="the DUNK: timpani + cymbal + a brass stab on F", verb=0.4)
    H.put(timpani(hz("F2"), 1.0, r, 2.0), slam)
    H.put(cymbal(0.7, r, 2.2), slam, 0.7)
    for nt in ("F3", "A3", "C4", "F4"):
        H.put(brass(hz(nt), 0.28, 0.85, r, "stab"), slam, 0.5)
    H5 = Part("highfive", slap - 1, slap + 50, -17, mode="mom", desc="the high five: glock C + F up, a vibes chime", verb=0.5)
    H5.put(glock(hz("C6"), 0.5, r, 1.6), slap + 1, p=-0.2)
    H5.put(glock(hz("F6"), 0.45, r, 1.6), slap + 4, p=0.2)
    H5.put(vibes(hz("A5"), 0.45, r, 1.8), slap + 2)
    # the price: the groove drops, a tremolo pad + a pizz line climbing chromatically to the total and to 'dollars'
    Tn = Part("price_tension", seats - 2, dollars + 14, -24, desc="'two seats like this just sold for...': groove out, tremolo pad, a pizz line climbing step by step to the total")
    Tn.put(chord_pad(["D3", "F3", "A3", "C4"], S(dollars - seats), r, att=1.0, rel=0.5, warm=900, trem=0.4, trem_hz=7.5), seats, 0.8)
    climb = ["A2", "Bb2", "B2", "C3", "C#3", "D3", "D#3", "E3", "F3", "F#3", "G3", "G#3", "A3", "Bb3", "B3", "C4"]
    for k, nt in enumerate(climb):
        fk = seats + 4 + k * (dollars - seats - 6) / len(climb)
        Tn.put(pluck(hz(nt), 0.4 + 0.02 * k, r, 0.5, 0.5), fk, p=0.2)
    Tn.gain_curve([(seats - 2, 0.0), (seats + 6, 0.7), (reveal, 1.0), (dollars, 1.2), (dollars + 14, 0.0)])
    St = Part("total_sting", reveal - 1, reveal + 40, -18, mode="mom", desc="the phone total pops in: a vibes + glock sting", verb=0.5)
    St.put(vibes(hz("E5"), 0.5, r, 1.8), reveal)
    St.put(glock(hz("B5"), 0.45, r, 1.6), reveal + 1, p=0.3)
    Wo = Part("dollars_stab", dollars - 1, dollars + 40, -14, mode="mom", desc="'dollars': a 'wow' stab (brass Bb chord + timpani)", verb=0.4)
    for nt in ("Bb2", "D3", "F3", "Bb3"):
        Wo.put(brass(hz(nt), 0.5, 0.8, r, "horn", fall=0.0), dollars, 0.5)
    Wo.put(timpani(hz("Bb1"), 0.7, r, 1.6), dollars)
    Ch = Part("cheeky", dollars + 20, end + 6, -21, mode="mom", desc="'You paid nothing': a cheeky pizz 'ta-da' (F A C F), then glock plinks on the popcorn tosses", verb=0.45)
    for k, nt in enumerate(("C3", "F3", "A3", "C4")):
        Ch.put(pluck(hz(nt), 0.5, r, 0.8, 0.5), paid + 2 + 3 * k, p=-0.2 + 0.15 * k)
    Ch.put(pluck(hz("F4"), 0.6, r, 1.2, 0.6), nothing + 2)
    Ch.put(pluck(hz("F2"), 0.6, r, 1.2, 0.4), nothing + 2)
    for k, f_ in enumerate(tosses):
        Ch.put(glock(hz(("C6", "E6", "G6")[k]), 0.35, r, 1.0), f_, p=0.3 - 0.3 * k)
    Ch.put(glock(hz("C7"), 0.3, r, 1.4), tosses[-1] + 6)
    Ch.gain_curve([(dollars + 20, 1.0), (end - 2, 1.0), (end + 6, 0.0)])
    return [T, O, G_, H, H5, Tn, St, Wo, Ch]


# ================================================================ 3 store
def store():
    r = rng(3)
    s0 = SEG["store"]
    ding, grab, isnt, every = b("ev_ding", 598), b("w_grab", 612), b("w_isnt", 671), b("w_every", 710)
    cam, c6, run1, end = b("ev_camTurn", 778), b("c_s6", 836), b("w_run1", 867), SEG["area"]
    stop = V(662)
    P = Part("store_sneak", s0 - 4, stop + 2, -25, desc="sneaky night pizzicato in A minor (18-frame beats): tiptoe bass + muted plucks + a soft pad")
    tip = ["A2", None, "E3", None, "A2", "C3", None, "E3", "G#2", None, "E3", None, "G#2", "B2", None, "E3"]
    f = float(s0 + 2)
    while f < stop:
        notes(P, tip, f, 9, lambda nt, i: pluck(hz(nt), 0.45 if i % 4 == 0 else 0.32, r, 0.45, 0.35), until=stop, p=-0.1)
        f += 144
    P.put(chord_pad(["A2", "E3", "C4"], S(stop - s0), r, att=1.2, rel=0.4, warm=800), s0, 0.4)
    for k, nt in enumerate(("A5", "C6", "E6", "A6")):
        P.put(glock(hz(nt), 0.4, r, 1.2), grab + 2 * k, p=0.3)
    P.put(glock(hz("E6"), 0.45, r, 1.4), ding + 1, p=0.25)
    P.put(glock(hz("A6"), 0.4, r, 1.4), ding + 4, p=0.25)
    P.gain_curve([(s0 - 4, 0.0), (s0 + 10, 1.0), (stop - 2, 1.0), (stop + 2, 0.0)])
    Tu = Part("tuba_droop", isnt - 2, isnt + 40, -18, mode="mom", desc="\"isn't invisible\": the music stops dead, a tuba droops down ('wah-wahh')", verb=0.3)
    Tu.put(brass(hz("E2"), 0.3, 0.7, r, "tuba"), isnt + 2)
    Tu.put(brass(hz("Eb2"), 0.75, 0.75, r, "tuba", fall=-2.0), isnt + 13)
    Tk = Part("cam_tension", every - 4, c6 + 2, -25, desc="'every camera in the store films...': ticking tension - staccato pizz E on the beat, high ticks, a low drone; a vibes cluster as the ceiling camera turns")
    f = float(every - 2)
    k = 0
    while f < c6:
        Tk.put(pluck(hz("E3" if k % 4 else "E2"), 0.4, r, 0.3, 0.4), f, p=-0.1)
        Tk.put(pluck(hz("B5"), 0.22, r, 0.12, 0.8, 0.08), f + 6, p=0.4)
        f += 12
        k += 1
    Tk.put(drone(hz("A1"), S(c6 - every), r, att=1.5, rel=0.3), every, 0.4)
    for nt in ("E5", "F5", "B5"):
        Tk.put(vibes(hz(nt), 0.35, r, 1.6), cam, 1.0, 0.3)
    Tk.gain_curve([(every - 4, 0.0), (every + 8, 0.8), (cam, 1.0), (c6 - 4, 1.1), (c6 + 2, 0.0)])
    Ch = Part("store_chase", c6 - 2, end + 6, -23, desc="the chase to the doors: fast pizz ostinato (A minor, 6-frame steps) + snare, rising; a hit on 'run'")
    run_ = ["A2", "A3", "E3", "A3", "C3", "A3", "E3", "A3"]
    f = float(c6)
    k = 0
    while f < run1 + 2:
        Ch.put(pluck(hz(run_[k % 8]), 0.45, r, 0.3, 0.5), f, p=0.1)
        if k % 2 == 0:
            Ch.put(snare(0.35, r, 0.15, 1.1, 1.0), f, 0.6, 0.2)
        f += 6
        k += 1
    Ch.put(timpani(hz("A1"), 0.8, r, 1.6), run1 + 1)
    Ch.put(pluck(hz("A2"), 0.7, r, 1.0, 0.5), run1 + 1)
    Ch.gain_curve([(c6 - 2, 0.0), (c6 + 4, 0.8), (run1, 1.1), (end + 6, 0.0)])
    return [P, Tu, Tk, Ch]


# ================================================================ 4 Area 51
def area():
    r = rng(4)
    a0 = SEG["area"]
    area_w, guards, sneeze, unfreeze = b("w_area", 928), b("ds_guards", 960), b("d_sneeze", 1003), b("d_unfreeze", 1019)
    lift, lstop, door0, door1 = b("ds_lift", 1030), b("d_liftStop", 1088), b("d_door0", 1100), b("d_door1", 1128)
    room, aliens, turn, terror = b("ds_room", 1152), b("w_aliens", 1186), b("d_turn", 1223), b("ds_terror", 1252)
    heat0, hands = b("d_heat0", 1337), b("ds_hands", 1398)
    # agent D2's segment: the alarm beacon starts the chase, the escape is the round door slamming behind him
    alarm, esc, end = b("dev_alarm", 1424), b("dev_doorSlam", 1472), SEG["finale"]
    raise_ = b("dev_raise", 1412)
    D = Part("gate_tiptoe", a0 - 4, lift + 4, -25, desc="the night base: a dark E drone + low staccato tiptoe (E minor, 5-frame steps) + a far-off military snare; stops dead on the sneeze, resumes")
    D.put(drone(hz("E1"), S(lift - a0), r, att=1.5, rel=0.4), a0, 0.6)
    D.put(chord_pad(["E2", "B2", "G3"], S(lift - a0), r, att=2.0, rel=0.4, warm=600), a0, 0.4)
    tip = ["E2", None, "G2", None, "B2", None, "A#2", None, "A2", None, "G2", None, "F#2", None, "G2", None]
    f = float(a0 + 6)
    i = 0
    while f < lift:
        nt = tip[i % 16]
        if nt and not (sneeze - 14 <= f < unfreeze + 1):
            D.put(pluck(hz(nt), 0.42, r, 0.35, 0.3), f, p=-0.1)
        f += 5
        i += 1
    for k, f in enumerate(grid(a0 + 12, lift - 6, 20)):
        if not (sneeze - 16 <= f < unfreeze + 2):
            D.put(snare(0.16, r, 0.2, 0.9, 0.7), f, 0.5, -0.3)
            D.put(snare(0.1, r, 0.15, 0.9, 0.6), f + 2.5, 0.4, -0.3)
            if k % 2:
                D.put(snare(0.12, r, 0.2, 0.9, 0.7), f + 10, 0.4, -0.3)
    D.put(timpani(hz("E1"), 0.6, r, 2.0), area_w)
    D.put(glass([hz("B6")], S(14), r, att=0.2, rel=0.6), sneeze + 1, 0.5)
    D.gain_curve([(a0 - 4, 0.0), (a0 + 10, 0.8), (area_w, 1.0), (sneeze - 14, 1.0), (sneeze - 2, 1.25), (sneeze, 0.1), (unfreeze - 2, 0.1),
                  (unfreeze + 4, 0.9), (lift, 0.9), (lift + 4, 0.0)])
    Wu = Part("sneeze_windup", sneeze - 15, sneeze + 2, -22, desc="the sneeze wind-up: a tremolo swell (B + C) - cut on the 'choo'")
    Wu.put(chord_pad(["B3", "C4"], S(16), r, att=0.4, rel=0.03, warm=1500, trem=0.6, trem_hz=9.0), sneeze - 15)
    Wu.gain_curve([(sneeze - 15, 0.0), (sneeze - 1, 1.0), (sneeze + 1, 0.0)])
    L = Part("lift_down", lift - 2, door0 + 4, -23, desc="'deeper and deeper underground': a vibes + pizz line falling by step, the drone sinking; a low thud on the stop")
    fall = ["E5", "D5", "B4", "A4", "G4", "E4", "D4", "B3", "A3", "G3", "E3", "D3", "B2", "A2", "G2", "E2"]
    for k, nt in enumerate(fall):
        fk = lift + 2 + k * (lstop - lift - 6) / len(fall)
        L.put(vibes(hz(nt), 0.35, r, 1.0) if k % 2 == 0 else pluck(hz(nt), 0.4, r, 0.5, 0.4), fk, p=0.3 - 0.04 * k)
    L.put(drone(hz("E1"), S(door0 - lift), r, att=1.0, rel=0.5), lift, 0.5)
    L.put(timpani(hz("E1"), 0.7, r, 1.8), lstop)
    L.gain_curve([(lift - 2, 0.0), (lift + 4, 1.0), (lstop, 1.0), (door0 + 4, 0.0)])
    Dr = Part("door_swell", door0 - 4, room + 10, -20, mode="mom", desc="the round door rolls open: a slow swell (pad + cymbal roll) landing on a soft low brass chord as it thuds open", verb=0.5)
    Dr.put(chord_pad(["E2", "B2", "E3", "G3", "B3"], S(door1 - door0 + 4), r, att=0.9, rel=0.5, warm=1200), door0)
    for tt_, v in snare_roll(S(door0 + 4), S(door1), 0.02, 0.12, r, rate=30):
        Dr.put(cymbal(v, r, 0.25, 0.8), tt_ * FPS, 0.8)
    for nt in ("C3", "G3", "E4"):
        Dr.put(brass(hz(nt), 0.9, 0.45, r, "soft"), door1, 0.6)
    Dr.gain_curve([(door0 - 4, 0.0), (door0 + 4, 0.4), (door1, 1.0), (door1 + 12, 0.7), (room + 10, 0.0)])
    Al = Part("aliens_room", room - 12, turn + 2, -23, desc="the alien scientists at their test device: a cold dissonant cluster (E Bb F B) over a low drone, a high glass minor 2nd, a slow low-brass swell on 'aliens' - scary, not kind", verb=0.55)
    Al.put(chord_pad(["E2", "Bb2", "F3", "B3"], S(turn - room + 12), r, att=1.2, rel=0.3, warm=800, trem=0.15, trem_hz=5.0), room - 12)
    Al.put(drone(hz("E1"), S(turn - room + 12), r, att=1.5, rel=0.3), room - 12, 0.5)
    Al.put(glass([hz("E6"), hz("F6")], S(turn - room), r, att=1.2, rel=0.3), room, 0.3)
    for nt in ("E2", "Bb2", "F3"):
        Al.put(brass(hz(nt), max(0.4, S(turn - aliens)), 0.4, r, "soft"), aliens, 0.45)
    Al.gain_curve([(room - 12, 0.0), (room, 1.0), (turn - 4, 1.0), (turn + 2, 0.0)])
    Ts = Part("turn_stab", turn - 1, turn + 60, -12, mode="mom", desc="'turn': they all turn at once - a stab (brass cluster + timpani + cymbal)", verb=0.4)
    for nt in ("E3", "F3", "B3", "E4"):
        Ts.put(brass(hz(nt), 0.22, 0.9, r, "stab"), turn, 0.5)
    Ts.put(timpani(hz("E2"), 0.9, r, 1.8), turn)
    Ts.put(cymbal(0.5, r, 1.4), turn, 0.6)
    Te = Part("terror", turn + 4, heat0 + 4, -25, desc="'look straight at you': tremolo terror (E minor cluster), easing on 'they don't see light'")
    Te.put(chord_pad(["E2", "F2", "B2", "E3"], S(heat0 - turn), r, att=0.4, rel=0.4, warm=900, trem=0.55, trem_hz=8.0), turn + 4)
    Te.gain_curve([(turn + 4, 0.0), (turn + 10, 1.0), (terror + 30, 1.0), (V(1300), 0.6), (heat0 - 4, 0.5), (heat0 + 4, 0.0)])
    Ht = Part("heat_glass", heat0 - 2, hands + 8, -23, desc="'they see heat': icy glass + a high shimmering pad (B major) over the thermal view", verb=0.6)
    Ht.put(glass([hz("B5"), hz("D#6"), hz("F#6"), hz("B6")], S(hands - heat0), r, att=0.6, rel=0.5), heat0)
    Ht.put(chord_pad(["B3", "D#4", "F#4"], S(hands - heat0), r, att=0.8, rel=0.5, warm=2000, air=0.15), heat0, 0.4)
    Nv = Part("device_tension", hands - 2, alarm + 2, -22, desc="'glowing like a light bulb': they raise their blasters - a nervous pizz ostinato (B - C) speeding up over a low pulse, cut by the alarm", verb=0.4)
    f, k = float(hands + 2), 0
    while f < alarm - 1:
        Nv.put(pluck(hz(("B3", "C4")[k % 2]), 0.34 + 0.01 * min(k, 12), r, 0.35, 0.6), f, p=0.2 if k % 2 else -0.2)
        f += 5.0 if f < raise_ else max(2.5, 4.0 - 0.3 * k)
        k += 1
    Nv.put(drone(hz("B1"), S(max(alarm - hands, 8)), r, att=0.6, rel=0.15), hands, 0.45)
    Nv.gain_curve([(hands - 2, 0.0), (hands + 4, 0.8), (alarm - 4, 1.1), (alarm + 2, 0.0)])
    Rn = Part("chase", alarm - 2, end + 4, -21, desc="the alarm and the escape: a brass alarm stab, chase pizz (E minor, 6-frame steps) + snare, a timpani hit as the door slams behind him")
    for nt in ("E3", "F3", "Bb3"):
        Rn.put(brass(hz(nt), 0.3, 0.8, r, "stab"), alarm, 0.45)
    run_ = ["E2", "E3", "B2", "E3", "G2", "E3", "B2", "E3"]
    f, k = float(alarm + 2), 0
    while f < esc:
        Rn.put(pluck(hz(run_[k % 8]), 0.45, r, 0.3, 0.5), f, p=0.1)
        if k % 2 == 0:
            Rn.put(snare(0.35, r, 0.15, 1.1, 1.0), f, 0.6, 0.2)
        f += 6
        k += 1
    Rn.put(timpani(hz("E1"), 0.9, r, 1.8), esc)
    Rn.put(cymbal(0.35, r, 1.6), esc, 0.5)
    Rn.gain_curve([(alarm - 2, 0.0), (alarm + 2, 0.9), (esc, 1.1), (esc + 4, 0.7), (end + 4, 0.0)])
    return [D, Wu, L, Dr, Al, Ts, Te, Ht, Nv, Rn]


# ================================================================ 5 finale
def finale():
    r = rng(5)
    f0 = SEG["finale"]
    g0_ = b("w_phone", 1605) - 7
    g1 = g0_ + 20
    dont, hell = b("w_dont", 1640), b("w_hell", 1664)
    steps = [x[0] for x in BT.footfalls("hero", "sneak", f0, V(1622))]
    P = Part("home_warm", f0 - 4, CUT, -23, desc="the flat: a warm pad (F - Dm - Bb - C) + a soft pizz on every tiptoe step; held breath on her glance; thinning on 'Don't worry'", verb=0.5)
    seq = [(f0, ["F3", "A3", "C4"]), (f0 + 30, ["D3", "F3", "A3"]), (f0 + 60, ["Bb2", "D3", "F3"]), (f0 + 90, ["C3", "E3", "G3"]),
           (g0_ - 4, ["F3", "A3", "C4"]), (dont, ["Bb2", "D3", "F3"])]
    chords_into(P, seq, hell + 2, r, gain=0.55, att=1.2, rel=1.0, warm=1000)
    for k, sf in enumerate(steps):
        nt = ("F2", "C3", "A2", "C3", "F2")[k % 5]
        P.put(pluck(hz(nt), 0.4, r, 0.5, 0.3), sf, p=-0.15)
    P.gain_curve([(f0 - 4, 0.0), (f0 + 10, 1.0), (g0_ - 2, 1.0), (g0_ + 4, 0.45), (g1, 0.45), (g1 + 6, 0.8), (dont, 0.6), (hell - 2, 0.4), (hell + 6, 0.0)])
    M = Part("music_box", f0 + 4, CUT, -21, mode="mom", desc="a warm little music-box tune (F major) while he tiptoes in grinning; a pause on her glance; two last notes on 'Don't worry'", verb=0.55)
    mel = [("C6", 0), ("A5", 8), ("F5", 16), ("A5", 24), ("Bb5", 34), ("A5", 42), ("G5", 50), ("F5", 58),
           ("A5", 68), ("C6", 76), ("D6", 84), ("C6", 92), ("A5", 100), ("G5", 108)]
    for nt, d in mel:
        f_ = f0 + 12 + d
        if f_ < g0_ - 3:
            M.put(musicbox(hz(nt), 0.32, r, 1.5), f_, p=-0.2 + 0.1 * ((d // 8) % 4))
    M.put(vibes(hz("A5"), 0.3, r, 2.0), g1 + 4, p=0.2)
    M.put(musicbox(hz("F5"), 0.25, r, 1.6), dont + 2, p=-0.1)
    M.put(musicbox(hz("D5"), 0.22, r, 1.8), dont + 10, p=0.1)
    Lo = Part("last_note", hell - 4, CUT, -27, mode="mom", desc="'he'll never find out': the music falls away - one very soft low note (felt D2) fading into the cut", verb=0.6)
    Lo.put(felt(hz("D2"), r, 0.5, 2.0), hell)
    Lo.gain_curve([(hell - 4, 1.0), (hell + 10, 0.7), (CUT - 6, 0.25), (CUT, 0.0)])
    return [P, M, Lo]


PARTS = [wake, hook, arena, store, area, finale]


def source_hash():
    h = hashlib.sha1()
    for f in ("music_inv.py", "music_ant2.py", "instruments_ant2.py", "dsp_ant2.py", "beats_inv.py"):
        h.update(open(os.path.join(HERE, f), "rb").read())
    h.update(open(beats_inv.CACHE, "rb").read())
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
    wet = convolve_st(send, make_ir(rt60=2.4, seed=78, pre=0.02, hf=1.25, early=[(0.027, 0.3, -0.5), (0.049, 0.25, 0.5), (0.079, 0.2, 0.0)]))
    out = hp(dry + 0.5 * wet, 30, 2)
    g = np.ones(N)
    k1 = min(N, ns(CUT / FPS))
    k0 = k1 - ns(0.006)
    g[k0:k1] = 0.5 + 0.5 * np.cos(np.pi * np.arange(k1 - k0) / (k1 - k0))
    g[k1:] = 0.0
    return fades(out * g[None, :], 0.003, 0.003), parts


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:  # noqa
        pass
    import mix_inv
    v = st(mix_inv.load_voice())
    m, parts = render(integrated(v), print)
    os.makedirs(AUD, exist_ok=True)
    write_wav(os.path.join(AUD, "music.wav"), m)
    for p in parts:
        print(f"{p.name:<16} {p.f0:5d}-{p.f1:<5d} {p.level:+5.0f} LU ({p.mode})  {p.desc}")
    print(f"wrote {os.path.join(AUD, 'music.wav')} (before ducking)")


if __name__ == "__main__":
    main()
