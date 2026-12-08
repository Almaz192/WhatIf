# What If 03 "Last Human" music (helpers copied from music_inv.py, which stays untouched; the instruments of
# instruments_ant2.py are imported read-only). ALL ORIGINAL, synthesized here: a low wavetable pad, a felt-damped
# piano, glass, felt notes. No real songs or melodies; the chord moves are generic (D - G - Bm - Em - A).
# The owner's brief: no jokes, a quiet realistic film - silence is the main sound; the music is sparse and soft (a low
# pad + sparse piano), growing a little toward the end; warm and lonely, not horror.
#   pad          37-1636   the low pad through the film: absent in the bedroom, a bare drone in the plant that dies with
#                          the panels (446), silence as the city goes dark, Em in the first night, growing from the
#                          lit window, a little more at dinner and the lantern; it fades with the picture (1610-1630)
#   piano        30-1636   single soft notes on the quiet moments, a gentle line on the bike, tender for the deer,
#                          very sparse at dinner, the lantern arpeggio and the resolve into the fade
#   milky_way   540-591    a gentle swell (open D chord + glass shimmer) over the Milky Way
#   lantern_lift 1504-1636 the warm lift on the lantern (Gmaj7 -> Dadd9), held into the fade
#   python tools/audio/music_last.py   -> videos/03-last-human/audio/music.wav (before ducking) + part levels
import hashlib
import os
import sys
import numpy as np
from dsp_ant2 import SR, TAU, ns, tt, rng, dbg, lp, hp, bp, pan, st, place, fades, make_ir, convolve_st, integrated, momentary_max,     smooth_noise, phase, write_wav, colored
from instruments_ant2 import pluck, vibes, glock, musicbox, timpani, snare, snare_roll, cymbal, brush, brass
import beats_last

BT = beats_last.Beats()
B = BT.B
FPS = beats_last.FPS
N = ns(BT.DUR)
TOTAL = BT.TOTAL
SEG = BT.SEG
HERE = os.path.dirname(os.path.abspath(__file__))
AUD = beats_last.AUD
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


# ================================================================ the score (absolute frames)
# D major, generic diatonic moves only (D - G - Bm - Em - A), a low wavetable pad + a sparse felt-damped piano; no
# melody of any real song. Almost nothing in the machine scenes, a soft swell for the Milky Way, motion on the bike,
# tenderness for the deer, very sparse at dinner, then the warm lift on the lantern resolving into the fade.
def W_(k, d):
    return BT.W.get(k, d)


def pad():
    r = rng(11)
    S = SEG
    v0 = b("s1_view0", 44)
    seq = [(v0 - 6, ["D2", "A2", "E3"]),                       # the empty street: an open fifth + 9th, no third yet
           (S["s2"], ["G2", "D3", "F#3", "B3"]),               # the crossroad: Gmaj7
           (S["s3"], ["B1", "F#2", "D3", "A3"]),               # no signal: Bm7
           (S["s4"], ["D1", "A1", "D2"]),                      # the plant: a bare low drone (falls silent with the panels)
           (b("s4b_clunk", 500) + 8, ["E2", "B2", "D3", "G3"]),    # the first dark night: Em7
           (S["s6"], ["G2", "D3", "A3", "B3"]),                # the dry tap: Gadd9
           (S["s6b"], ["E2", "B2", "D3", "G3"]),               # the pumps die: Em7
           (S["s7"], ["B1", "F#2", "D3", "A3"]),               # the store: Bm7 (very low under the flies)
           (S["s8"], ["G2", "D3", "F#3", "B3"]),               # the solar panels: Gmaj7
           (b("s8_night", 962), ["D2", "A2", "F#3", "E4"]),    # the only lit window: Dadd9
           (S["s9"], ["A1", "E2", "D3", "E3"]),                # the bike: Asus4 ...
           (S["s9"] + 66, ["D2", "A2", "F#3", "A3"]),          # ... resolving to D
           (S["s10"], ["G2", "D3", "B3", "D4"]),               # the deer: G
           (b("s10_grass", 1200), ["D2", "A2", "F#3", "B3"]),  # grass through the road: D6
           (S["s11"], ["B1", "F#2", "D3", "A3"]),              # dinner alone: Bm7
           (S["s11"] + 100, ["G1", "D2", "B2", "F#3"]),        # 'loneliness': Gmaj7, lower
           (S["s12"], ["E2", "B2", "D3", "G3"]),               # the night: Em7 ...
           (b("s12_lantern", 1510) - 4, ["G2", "D3", "B3", "F#4"]),   # the lantern: Gmaj7 opens ...
           (b("s12_pull", 1524) + 36, ["D2", "A2", "F#3", "A3", "E4"])]   # ... and resolves to Dadd9 into the fade
    P = Part("pad", v0 - 8, TOTAL, -27, desc="a low warm wavetable pad through the whole film (D - G - Bm - Em), absent in the bedroom, a bare drone in the plant "
                                             "(dead with the panels), Em in the first dark night, growing a little from dinner to the lantern", verb=0.55)
    chords_into(P, seq, TOTAL, r, gain=0.5, x=0.9, att=1.4, rel=1.6, warm=800)
    pd = b("s4_panels", 446)
    P.gain_curve([(v0 - 8, 0.0), (v0 + 10, 0.8), (S["s2"], 0.9), (S["s3b"], 0.8), (b("s3b_die0", 333), 0.75), (b("s3b_die0", 333) + 6, 0.35),
                  (S["s4"], 0.35), (pd - 2, 0.35), (pd, 0.0), (b("s4b_clunk", 500) + 6, 0.0), (b("s4b_clunk", 500) + 30, 0.7),
                  (S["s7"], 0.55), (S["s8"], 0.8), (b("s8_night", 962), 1.0), (S["s9"], 0.9), (S["s11"], 0.9), (S["s11"] + 100, 0.75), (S["s12"], 0.85),
                  (b("s12_lantern", 1510), 1.1), (FADE0, 1.15), (FADE1, 0.0)])
    return [P]


def piano_notes():
    r = rng(12)
    S = SEG
    P = Part("piano", 30, TOTAL, -19, mode="mom", desc="sparse soft piano (felt-damped, long decay): single notes on the quiet moments - the empty street, the "
                                                      "pigeons, 'No service', the dying cabinet, the last drop, the gauge at zero, the lit window; a gentle line on the "
                                                      "bike, tender for the deer, very sparse at dinner; the lantern lift and the resolve into the fade", verb=0.6)

    def pn(nt, f, vel=0.32, dur=2.6, p=0.0):
        P.put(piano(hz(nt), dur, r, vel, 1.2), f, p=p)

    v0 = b("s1_view0", 44)
    pn("F#4", v0 + 2, 0.28)
    pn("A4", W_("gone", 66), 0.26, p=0.15)
    pn("D5", b("s2_pigeons_up0", 175), 0.27, p=-0.1)
    pn("A5", b("s2_pigeons_up0", 175) + 8, 0.22, p=0.2)
    pn("B3", b("s3_noservice", 255) + 2, 0.3)
    pn("F#3", b("s3b_die1", 336) + 2, 0.28)
    # the Milky Way (a gentle arpeggio up into the swell)
    m0 = b("s4b_milky0", 550)
    for k, nt in enumerate(("D4", "F#4", "A4", "E5", "F#5")):
        pn(nt, m0 + 7 * k, 0.24 + 0.02 * k, 3.0, p=-0.3 + 0.15 * k)
    pn("D5", b("s4b_milky1", 580), 0.26, 3.0)
    pn("B4", b("s6_drop0", 641) + 1, 0.24, p=0.2)
    P.put(felt(hz("D2"), r, 0.45, 2.4), b("s6b_gauge1", 707))
    pn("D4", W_("years", 868) + 2, 0.24)
    pn("G3", W_("years", 868) + 2, 0.2)
    nw = b("s8_night", 962)
    for k, nt in enumerate(("D4", "F#4", "A4")):
        pn(nt, nw + 4 + 5 * k, 0.26, 3.0, p=-0.2 + 0.2 * k)
    # the bike: a gentle moving line (one note every 15 frames), a little more alive
    line = ["A3", "D4", "E4", "F#4", "E4", "D4", "A3", "B3", "D4", "E4", "F#4", "A4", "F#4", "E4", "D4", None]
    for k, f in enumerate(range(S["s9"] + 12, S["s10"] - 8, 15)):
        nt = line[k % len(line)]
        if nt:
            pn(nt, f, 0.2 + (0.04 if k % 4 == 0 else 0.0), 1.8, p=0.25 if k % 2 else -0.25)
    # the deer
    pn("D5", S["s10"] + 8, 0.24, 3.0)
    pn("B4", b("s10_grass", 1200) + 4, 0.22, 3.0, p=0.2)
    pn("A4", b("s10_grass", 1200) + 22, 0.2, 3.0, p=-0.2)
    # dinner alone: very sparse, low
    for f, nt in ((S["s11"] + 40, "F#4"), (S["s11"] + 105, "E4"), (S["s11"] + 160, "D4")):
        pn(nt, f, 0.2, 3.2)
    # the lantern: a warm lift, then the resolve into the fade
    lt = b("s12_lantern", 1510)
    for k, nt in enumerate(("G3", "B3", "D4", "F#4", "A4")):
        pn(nt, lt + 2 + 5 * k, 0.22 + 0.02 * k, 3.2, p=-0.3 + 0.15 * k)
    pl = b("s12_pull", 1524)
    for f, nt, v in ((pl + 30, "A4", 0.26), (pl + 45, "B4", 0.24), (pl + 60, "D5", 0.28), (pl + 80, "F#4", 0.24)):
        pn(nt, f, v, 3.4)
    pn("D4", pl + 80, 0.22, 3.6)
    pn("A3", pl + 80, 0.2, 3.6)
    P.put(felt(hz("D2"), r, 0.4, 3.0), pl + 81)
    P.gain_curve([(0, 1.0), (FADE0, 1.0), (FADE1, 0.0)])
    return [P]


def swells():
    r = rng(13)
    m0, m1 = b("s4b_milky0", 550), b("s4b_milky1", 580)
    Mw = Part("milky_way", m0 - 10, SEG["s6"] + 2, -20, mode="mom", desc="'the Milky Way': a gentle swell - glass shimmer + an open D chord blooming over the sky", verb=0.7)
    Mw.put(chord_pad(["D3", "A3", "F#4", "E5"], S_(m1 + 14 - m0), r, att=0.9, rel=0.5, warm=1600, air=0.12), m0 - 8)
    Mw.put(glass([hz("A5"), hz("D6"), hz("F#6")], S_(m1 + 14 - m0), r, att=1.0, rel=0.6), m0 - 4, 0.6)
    Mw.gain_curve([(m0 - 10, 0.0), (m0 + 10, 0.8), (m1 - 6, 1.0), (SEG["s6"] + 2, 0.0)])
    lt = b("s12_lantern", 1510)
    Lf = Part("lantern_lift", lt - 6, TOTAL, -21, desc="the lantern: a warm lift - the pad opens up an octave, a high glass halo, held into the fade", verb=0.6)
    Lf.put(chord_pad(["G3", "D4", "B4"], S_(b("s12_pull", 1524) + 36 - lt + 20), r, att=1.0, rel=1.2, warm=1400, air=0.08), lt - 4)
    Lf.put(chord_pad(["A3", "D4", "F#4", "A4"], S_(FADE1 - b("s12_pull", 1524) - 30), r, att=1.4, rel=0.8, warm=1400, air=0.08), b("s12_pull", 1524) + 30)
    Lf.put(glass([hz("D6"), hz("F#6")], S_(FADE1 - lt), r, att=1.6, rel=0.6), lt + 4, 0.35)
    Lf.gain_curve([(lt - 6, 0.0), (lt + 8, 0.8), (b("s12_pull", 1524) + 40, 1.0), (FADE0, 1.0), (FADE1, 0.0)])
    return [Mw, Lf]


def S_(f):
    return f / FPS


PARTS = [pad, piano_notes, swells]


def source_hash():
    h = hashlib.sha1()
    for f in ("music_last.py", "instruments_ant2.py", "dsp_ant2.py", "beats_last.py"):
        h.update(open(os.path.join(HERE, f), "rb").read())
    h.update(open(beats_last.CACHE, "rb").read())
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
    t_f = np.arange(N) / SR * FPS
    g = np.cos(np.pi / 2 * np.clip((t_f - FADE0) / (FADE1 - FADE0), 0, 1))   # fades with the picture, silence after
    return fades(out * g[None, :], 0.003, 0.003), parts


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:  # noqa
        pass
    import mix_last
    v = st(mix_last.load_voice())
    m, parts = render(integrated(v), print)
    os.makedirs(AUD, exist_ok=True)
    write_wav(os.path.join(AUD, "music.wav"), m)
    for p in parts:
        print(f"{p.name:<16} {p.f0:5d}-{p.f1:<5d} {p.level:+5.0f} LU ({p.mode})  {p.desc}")
    print(f"wrote {os.path.join(AUD, 'music.wav')} (before ducking)")


if __name__ == "__main__":
    main()
