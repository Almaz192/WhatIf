# What If 06 "No Spacesuit" SFX (engine adapted from sfx_sleep.py, which stays untouched): every sound effect + ambience bed as a cue list
# timed to the edit (script v3, voice 77.5 s, TOTAL from space/timeline.ts). THE SOUND IDEA (owner brief): inside the station = a rich room (hum,
# alarm); the moment he is OUT in vacuum (hatch blow-out 61-100) the world is SILENT: no hum, no whooshes, no "space sounds" - only what you
# would hear through your own body: heartbeat, breath, a pop in the ears, the belly, the fizz on the tongue and eyes, thumps of a palm on the
# glass, a low muffled body-conducted swell. The shots INSIDE the lab (B7a, B7c) and the friend's side (C9b) carry a soft station hum + his
# headphone leak. THE EXCEPTION (v3, 126-246): the three MYTHS are imagination, a black-and-white old cartoon montage, so they get old-cartoon
# sounds (cork pop + boing, a kettle that sings, a balloon that squeaks and bangs, confetti, a film-projector rattle under all of it); at SEG.sN
# everything cuts to a short clean silence, then a small ding on "NASA" and soft pats as he checks himself. The end is the 1960s chamber: the air
# rushes back and he wakes (no rescue, no airlock at the end).
# v3 = v2 + a frame map: the cues authored for v2 keep their v2 frames and go through beats_space.v2() (A1 as is, 127-1203 +198, 1306-2019 +95,
# the 1960s hall -53); the removed scenes (sB blood, s10 rescue, the final loop) have no cues. Picture-dependent frames are in beats_space.EVENTS.
# REAL sounds: assets/sfx_space = ElevenLabs SFX made for this video (alarm, decompression, hum, heartbeat, breath-hold blow-out, ice, tongue fizz,
# water boil, palm on glass, ringing, headphone leak, winch, repressurize, ding, lab loop, hose pop, buzzer, wake gasp, control-room relief);
# + sfx_inv vault doors, sfx_ten title hit, Kenney CC0 foley (clicks, cloth, creaks, metal impacts); the body sounds (ear pops, belly, burp,
# skin stretch, pats, sizzle, shiver, whooshes) and the cartoon gags are synthesized here. Heartbeat: the real lub / dub of heartbeat_inside, cut
# apart and re-laid on the picture's own beat frames (X-ray beatAt, C9a 1948 + 19k with lub at +4 / dub at +10).
# Two stereo buses (main + hits; hits are ducked less). An EVENT's level is its max momentary loudness in LU vs the voice's integrated loudness
# (+8 internal offset); a BED's level is its integrated loudness vs the voice. Every event is auto-trimmed so the voice stays on top.
#   python tools/audio/sfx_space.py   -> videos/06-no-spacesuit/audio/sfx.wav (dry, before ducking) + cue printout
import hashlib
import math
import os
import sys
import zlib
import numpy as np
from scipy import signal, ndimage
from dsp_ant2 import SR, ns, tt, rng, dbg, lp, hp, bp, pan, st, place, fades, make_ir, convolve_st, momentary, momentary_max, integrated, colored, smooth_noise, phase, TAU
import sfx_sleep_gen as G
import sfx_ant2_gen as G0
import beats_space

HERE = os.path.dirname(os.path.abspath(__file__))
ASSET_SPACE = os.path.join(os.path.dirname(os.path.dirname(HERE)), "assets", "sfx_space")
if ASSET_SPACE not in G.ASSET_DIRS:
    G.ASSET_DIRS.insert(0, ASSET_SPACE)            # (the shared generator module is only read; the list is extended in this process)

BT = beats_space.Beats()
B = BT.B
F = beats_space.v2            # a v2 (draft 2) frame -> v3


def ev(name, default=None):
    """a picture-dependent event frame (beats_space.EVENTS, the coordinator's list)"""
    return B[name] if name in B else default
W = BT.W
FPS = beats_space.FPS
DUR = BT.DUR
N = ns(DUR)
AUD = beats_space.AUD
TOTAL = BT.TOTAL
SEG = BT.SEG
FADE0, FADE1 = BT.FADE0, BT.FADE1


def fr(f):
    return f / FPS


class Cue:
    def __init__(self, frame, name, desc, gen, lvl, p=0.0, room=None, send=0.0, bus="main", cut=None, lpf=None, hpf=None, kind="event", split=None, vtrim=True):
        self.frame, self.t = frame, frame / FPS
        self.name, self.desc, self.gen, self.lvl = name, desc, gen, lvl
        self.p, self.room, self.send, self.bus, self.cut, self.lpf, self.hpf, self.kind = p, room, send, bus, cut, lpf, hpf, kind
        self.split = (bus == "hits") if split is None else split
        self.vtrim = vtrim
        self.trim, self.measured = 0.0, None


class Bed:
    """(name, frames [a, b), gen(n, r, t0) -> stereo, level LU vs voice (integrated, after `auto`), fade-in / -out frames,
    auto = per-frame linear gain over the whole video (or None), room send)"""

    def __init__(self, name, a, b, gen, lvl, fin=8, fout=8, auto=None, room=None, send=0.0, desc=""):
        self.name, self.a, self.b, self.gen, self.lvl, self.fin, self.fout, self.auto = name, a, b, gen, lvl, fin, fout, auto
        self.room, self.send, self.desc = room, send, desc


def sd(*k):
    return rng(zlib.crc32(repr(k).encode()) % 100000)


def curve(vals):
    return np.interp(np.arange(N) / SR, np.arange(len(vals)) / FPS, np.nan_to_num(np.asarray(vals, float)))


def autof(pts):
    """per-frame linear gain over the whole video from knots [(frame, gain), ...]"""
    f = np.arange(TOTAL)
    return np.interp(f, [p[0] for p in pts], [p[1] for p in pts])


def env_pts(x, pts):
    """multiply a (2, n) / (n,) clip by a gain envelope given as [(seconds, gain), ...] (linear in between, clamped)"""
    n = x.shape[-1]
    g = np.interp(np.arange(n) / SR, [p[0] for p in pts], [p[1] for p in pts])
    return x * g


def L_(name, start=0.0, lpf=None, hpf=None, **kw):
    """a REAL loop as a bed generator (optionally low-passed: heard through a wall / the glass)"""
    def gen(n, r, t0):
        x = G.loop(name, n, r, start=start, **kw)
        x = lp(x, lpf, 2) if lpf else x
        return hp(x, hpf, 2) if hpf else x
    return gen


# ---------------------------------------------------------------- asset slices (anchor = a moment in the file, s)
def A(name, a, b, anchor, rate=1.0, fin=0.004, fout=0.04):
    return lambda: (G.clip(name, a, b, rate, fin, fout), (anchor - a) / rate)


def AO(name, a, b, k=0.3, rate=1.0, fin=0.004, fout=0.04, env=None):
    """a slice whose anchor is its own onset (first sample above k x the slice's peak), so hits land on the frame"""
    def gen():
        x = G.clip(name, a, b, rate, fin, fout)
        if env:
            x = env_pts(x, env)
        return x, G.onset(x, k)
    return gen


def AM(name, a, b, anchor, rate=1.0, fin=0.004, fout=0.04):
    return lambda: (G.clip(name, a, b, rate, fin, fout).mean(0), (anchor - a) / rate)


def K(base, nvar, k=None, rate=None, seed=0):
    return lambda: G.kenney(sd(base, k, seed), base, nvar, rate, k)


def syn(fn, anchor=0.0):
    return lambda: (fn(), anchor)


# ================================================================ synthesized body sounds
def _env(n, att, dec):
    t = np.arange(n) / SR
    return np.clip(t / max(att, 1e-4), 0, 1) * np.exp(-t / dec)


def ear_pop(r, side=0.0):
    """a pop in one ear (the Eustachian tube): a tiny soft 'plip' - a fast falling sine + a puff of low noise, close and dull"""
    n = ns(0.16)
    t = np.arange(n) / SR
    f = 190 + 480 * np.exp(-t / 0.018)
    y = np.sin(phase(f)) * np.exp(-t / 0.028) * np.clip(t / 0.0015, 0, 1)
    y += lp(r.standard_normal(n), 1400, 2) * np.exp(-t / 0.007) * 0.5
    y = lp(y, 2200, 2)
    return fades(pan(y, side), 0.0005, 0.03)


def gurgle(r, dur=1.0):
    """a belly gurgle: irregular wet 'glub' chirps over a dull moving rumble (all low, body-conducted)"""
    n = ns(dur)
    t = np.arange(n) / SR
    y = bp(colored(n, r, 0.8), 80, 420, 2) * (0.25 + 0.75 * np.abs(smooth_noise(n, r, 7.0))) * 0.5
    for k in range(9):
        t0 = r.uniform(0.0, dur - 0.14)
        d = r.uniform(0.06, 0.12)
        i = ns(t0)
        m = ns(d)
        tm = np.arange(m) / SR
        f0 = r.uniform(130, 260)
        f = f0 * (1 + r.uniform(0.35, 0.8) * tm / d)
        g = np.sin(phase(f)) * np.sin(np.pi * tm / d) ** 1.5 * r.uniform(0.5, 1.0)
        y[i:i + m] += g[: max(0, min(m, n - i))]
    y = lp(y, 900, 2) * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.6
    return fades(st(y), 0.03, 0.08)


def burp(r, g=1.0):
    """a small kid-friendly burp: a short falling buzzy 'urp' through a low vowel, soft"""
    dur = 0.34
    n = ns(dur)
    t = np.arange(n) / SR
    f = 120 * (1 - 0.35 * t / dur) * (1 + 0.04 * np.sin(TAU * 31 * t))
    src = (2 * ((phase(f) / TAU) % 1.0) - 1) * 0.8 + 0.2 * r.standard_normal(n)
    y = sum(a * G0.reson(src, ff, q) for ff, q, a in ((420, 5, 1.0), (850, 6, 0.5), (1700, 8, 0.15)))
    e = np.clip(t / 0.03, 0, 1) * np.exp(-t / 0.12) * np.clip((dur - t) / 0.04, 0, 1)
    y = lp(y / (np.abs(y).max() + 1e-9) * e, 1800, 2)
    return fades(st(y * g), 0.004, 0.04)


def puff(r, g=1.0):
    """a tiny soft 'pfft' (the comic puff): short low noise with a quick flutter, very soft, no real-world nastiness"""
    dur = 0.24
    n = ns(dur)
    t = np.arange(n) / SR
    fl = 0.55 + 0.45 * np.sin(TAU * (70 - 40 * t / dur) * t)
    y = lp(colored(n, r, 0.3), 700, 2) * fl * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.8
    y += 0.5 * np.sin(phase(np.full(n, 75.0) * (1 - 0.3 * t / dur))) * fl * np.exp(-t / 0.08)
    return fades(st(y / (np.abs(y).max() + 1e-9) * g), 0.004, 0.06)


def lid_squeeze(r, dur=0.9):
    """eyes squeezed shut: a tight low pressure creak (body-conducted), rising"""
    n = ns(dur)
    t = np.arange(n) / SR
    fc = 180 + 260 * t / dur
    y = G0.band_sweep(n, r, lambda T: np.interp(T, t, fc), 0.6, 0.8, 256) * (0.6 + 0.4 * np.sin(TAU * 11 * t))
    y = y * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.2
    return fades(st(lp(y, 900, 2)), 0.05, 0.08)


def lid_tick(r, g=1.0):
    """eyes open: a tiny soft dull tick"""
    n = ns(0.06)
    t = np.arange(n) / SR
    y = np.sin(TAU * 420 * t) * np.exp(-t / 0.01) + lp(r.standard_normal(n), 1500, 1) * np.exp(-t / 0.004) * 0.5
    return fades(st(lp(y, 1800, 2) * g), 0.0005, 0.01)


def latex_stretch(n, r, t0=0.0):
    """skin stretching like a balloon, heard from inside: a slowly rising, creaky band of low noise with rubbery flutter"""
    t = np.arange(n) / SR
    d = n / SR
    out = []
    for c in range(2):
        fc = 140 + 320 * (t / d) ** 1.3
        y = G0.band_sweep(n, r, lambda T: np.interp(T, t, fc), 0.5, 0.8, 256)
        cr = np.clip(np.sin(TAU * (6 + 8 * t / d) * t + 3 * smooth_noise(n, r, 3.0)), 0, 1) ** 2
        out.append(lp(y * (0.45 + 0.55 * cr), 1100, 2))
    return np.stack(out) * (0.4 + 0.6 * t / d)[None, :]


def taut_tone(n, r, t0=0.0):
    """the skin taut: a very faint held rubbery squeal, low and wavering (a sine pair + a flutter)"""
    t = np.arange(n) / SR
    f = 330 + 25 * smooth_noise(n, r, 1.5)
    y = np.sin(phase(f)) + 0.4 * np.sin(phase(f * 1.505))
    y = lp(y, 900, 2) * (0.7 + 0.3 * np.sin(TAU * 5.5 * t))
    return widen_(y * 0.4, r)


def widen_(y, r):
    return np.stack([y, np.roll(y, ns(0.011))])


def pat(r, g=1.0, f=170.0):
    """a pat on the puffed-up forearm: a taut-drum 'bup' (falling sine) + a dull slap, body-conducted"""
    n = ns(0.2)
    t = np.arange(n) / SR
    y = np.sin(phase(f * (1 + 0.6 * np.exp(-t / 0.02)))) * np.exp(-t / 0.05)
    y += lp(r.standard_normal(n), 900, 2) * np.exp(-t / 0.006) * 0.6
    return fades(st(lp(y, 1500, 2) * g), 0.0005, 0.04)


def thump(r, f=70.0, dur=0.5, g=1.0, tau=0.12):
    n = ns(dur)
    t = np.arange(n) / SR
    y = np.sin(phase(f * (1 + 0.5 * np.exp(-t / 0.03)))) * np.exp(-t / tau) * np.clip(t / 0.003, 0, 1)
    y += lp(r.standard_normal(n), 250, 2) * np.exp(-t / 0.02) * 0.4
    return fades(st(y * g), 0.0005, 0.08)


def pressure_ring(r, dur=0.9, g=1.0):
    """the 'pressure ring' after the squeeze: a low swell with a faint rising sweep (felt, not heard)"""
    n = ns(dur)
    t = np.arange(n) / SR
    u = t / dur
    y = np.sin(phase(46 + 30 * u)) * np.sin(np.pi * u) ** 1.5 + lp(colored(n, r, 1.2), 260, 2) * np.sin(np.pi * u) * 0.6
    return fades(st(y * g), 0.05, 0.1)


def body_whoosh(r, dur=0.5, lo=90.0, hi=520.0, g=1.0):
    """a muffled, body-conducted 'whoomp' (the thermos passing): low band noise swelling and falling, no air in it"""
    n = ns(dur)
    t = np.arange(n) / SR
    u = t / dur
    fc = lo + (hi - lo) * np.sin(np.pi * u)
    y = G0.band_sweep(n, r, lambda T: np.interp(T, t, fc), 0.8, 0.9, 256) * np.sin(np.pi * u) ** 2
    y += 0.3 * np.sin(phase(np.full(n, 62.0))) * np.sin(np.pi * u) ** 2
    return fades(st(lp(y, 800, 2) * g), 0.02, 0.06), dur / 2


def shiver(r, dur=1.0, g=1.0):
    n = ns(dur)
    t = np.arange(n) / SR
    y = G0.cloth(r, dur, 1.0, 0.5, 0.2)[:n]
    y = np.pad(y, (0, max(0, n - len(y))))
    y = y * (0.55 + 0.45 * np.sin(TAU * 13 * t + 3 * smooth_noise(n, r, 2.0)))
    return fades(st(lp(y, 2200, 2) * g), 0.1, 0.15)


def sizzle(n, r, t0=0.0):
    """skin burning: a close crackle that thickens (body-conducted: low-passed, no air in it)"""
    out = []
    for c in range(2):
        rate = np.linspace(14, 75, n)
        ker = [G0.grain(r, r.uniform(0.004, 0.02), 700, 3800, tau=r.uniform(0.002, 0.008)) for _ in range(10)]
        y = G0.texture(n, r, rate, ker, sigma=0.6)
        out.append(lp(y, 3000, 2))
    return np.stack(out)


def bubble_pops(n, r, t0=0.0, rate=(8, 26), lo=900, hi=3500):
    out = []
    for c in range(2):
        rt = np.linspace(rate[0], rate[1], n)
        ker = []
        for _ in range(8):
            d = r.uniform(0.008, 0.03)
            tk = tt(d)
            f = r.uniform(lo, hi)
            ker.append(np.sin(phase(f * (1 + 0.8 * tk / d))) * np.exp(-tk / (d / 4)) * np.clip(tk / 0.001, 0, 1))
        out.append(lp(G0.texture(n, r, rt, ker, sigma=0.5), 4500, 1))
    return np.stack(out)


def hiss_vapour(n, r, t0=0.0):
    """water vapour leaving the face, felt as a faint dull hiss (low-passed): no air, so only a ghost of it"""
    y = np.stack([lp(colored(n, r, 0.3), 2200, 2), lp(colored(n, r, 0.3), 2200, 2)])
    t = np.arange(n) / SR
    return y * (0.6 + 0.4 * smooth_noise(n, r, 2.0))[None, :]


def tap(r, g=1.0):
    """a fingertip tap on the forehead: dull, tiny"""
    n = ns(0.08)
    t = np.arange(n) / SR
    y = np.sin(TAU * 240 * t) * np.exp(-t / 0.012) + lp(r.standard_normal(n), 1200, 1) * np.exp(-t / 0.004) * 0.6
    return fades(st(lp(y, 1600, 2) * g), 0.0005, 0.02)


def catch_thump(r, g=1.0):
    """the thermos is caught: a soft palm slap + a tiny dull metal ring (muffled)"""
    y = pat(r, 1.0, 140.0)
    m = G0.ring(r, 0.25, [1180.0, 2790.0], 0.05)
    n = max(y.shape[1], len(m))
    out = np.zeros((2, n))
    out[:, :y.shape[1]] += y
    out[:, :len(m)] += st(lp(m, 2000, 2) * 0.25)
    return fades(out * g, 0.0005, 0.05)


def wince_hiss(r, g=1.0):
    """a quick 'tsss' breath in through the teeth (he winces), small"""
    n = ns(0.22)
    t = np.arange(n) / SR
    y = bp(colored(n, r, 0.2), 1500, 5500, 2) * np.sin(np.pi * np.clip(t / 0.22, 0, 1)) ** 1.2
    return fades(st(lp(y, 4500, 2) * g), 0.01, 0.04)


def rev_ring():
    """faint_ringing played BACKWARDS: the ringing in his ears swells up to its peak (anchor = the end)"""
    x = G.asset("faint_ringing")
    seg = x[:, ns(0.55):ns(3.6)][:, ::-1].copy()
    seg = env_pts(seg, [(0.0, 0.0), (0.85, 0.0), (1.2, 0.12), (2.65, 1.0), (2.72, 0.0)])     # the peak is at 2.65 s of the reversed slice
    return fades(seg, 0.02, 0.01)


def tinnitus(r):
    """a thin high ringing in the ears (6.2 + 7.9 kHz, outside the voice band): swells from 1760 to its peak on 'dark' (1812), then dies away
    into the near silence by ~1850"""
    d = (1850 - 1760) / FPS
    n = ns(d)
    t = np.arange(n) / SR
    up = (1812 - 1760) / FPS
    e = np.where(t < up, (t / up) ** 2.2, np.exp(-(t - up) / 0.45))
    tr = 0.85 + 0.15 * np.sin(TAU * 4.3 * t + 1.0)
    y = np.sin(phase(np.full(n, 6200.0) * (1 + 0.002 * smooth_noise(n, r, 1.0)))) + 0.45 * np.sin(phase(np.full(n, 7930.0)) + 0.7) + 0.2 * np.sin(phase(np.full(n, 3100.0)) + 1.3)
    return fades(st(y * e * tr), 0.01, 0.05)


def clock_tick(r, f=2300.0, g=1.0):
    return st(G0.tick(r, f, g, 0.03))


# ================================================================ v3: the cartoon myths (imagination: allowed to be loud and silly) + the ending
def cork_pop(r, f=900.0, g=1.0, side=0.0):
    """an eye shot out like a cork: a hollow falling 'bloop' + a bright click (cartoon, not wet)"""
    n = ns(0.22)
    t = np.arange(n) / SR
    fr = 240 + f * np.exp(-t / 0.02)
    y = np.sin(phase(fr)) * np.exp(-t / 0.035) * np.clip(t / 0.0008, 0, 1)
    y += 0.45 * np.sin(phase(fr * 2.1)) * np.exp(-t / 0.012)
    y += lp(r.standard_normal(n), 3500, 2) * np.exp(-t / 0.004) * 0.5
    return fades(pan(lp(y, 5200, 2) * g, side), 0.0004, 0.05)


def cartoon_boing(r, f0=330.0, dur=0.7, wob=9.0, g=1.0, side=0.0):
    """a spring 'boing-oing-oing': a sine whose pitch wobbles by up to +-0.8 octave, the wobble dying away"""
    n = ns(dur)
    t = np.arange(n) / SR
    d = np.exp(-t / 0.22)
    f = f0 * 2 ** (0.8 * d * np.sin(TAU * wob * t + 0.6)) * (1 + 0.25 * np.exp(-t / 0.05))
    y = np.sin(phase(f)) + 0.35 * np.sin(phase(2 * f)) + 0.12 * np.sin(phase(3 * f))
    y *= np.exp(-t / 0.3) * np.clip(t / 0.003, 0, 1)
    return fades(pan(lp(y, 4500, 2) * g, side), 0.001, 0.08)


def kettle_whistle(r, dur=1.0, g=1.0):
    """a kettle starting to sing: a breathy 3.2 -> 3.9 kHz whistle (+ its octave, above the voice band) swelling under a vibrato; ends hard at the cue's end"""
    n = ns(dur)
    t = np.arange(n) / SR
    u = t / dur
    f = 3200 + 700 * np.clip(u * 1.3, 0, 1) ** 1.5 + 30 * np.sin(TAU * 6 * t) * u
    br = bp(colored(n, r, 0.2), 2800, 4300, 2)
    y = np.sin(phase(f)) + 0.45 * np.sin(phase(2 * f) + 0.3) + 0.35 * br / (np.abs(br).max() + 1e-9)
    e = u ** 1.8 * np.clip((dur - t) / 0.05, 0, 1)
    return fades(st(y * e * 0.5 * g), 0.01, 0.04)


def steam_puff(r, dur=0.4, side=0.0, g=1.0):
    """a 'pssht' of steam from an ear: bright band noise, quick attack, a flutter, soft"""
    n = ns(dur)
    t = np.arange(n) / SR
    y = bp(colored(n, r, 0.1), 1800, 9000, 2) * np.clip(t / 0.02, 0, 1) * np.exp(-t / (dur * 0.35))
    y *= 0.75 + 0.25 * np.sin(TAU * 38 * t)
    return fades(pan(y / (np.abs(y).max() + 1e-9) * g, side), 0.003, 0.08)


def lid_rattle(r, dur=1.0, g=1.0):
    """the kettle lid rattling: small metal ticks that speed up (8 -> 22 per second)"""
    n = ns(dur)
    y = np.zeros(n)
    t0, k = 0.0, 0
    while t0 < dur - 0.05:
        m = ns(0.05)
        tk = np.arange(m) / SR
        f = r.uniform(1500, 2700)
        seg = (np.sin(TAU * f * tk) * np.exp(-tk / 0.011) + 0.4 * lp(r.standard_normal(m), 5000, 1) * np.exp(-tk / 0.003)) * r.uniform(0.5, 1.0)
        i = ns(t0)
        y[i:i + m] += seg[: max(0, min(m, n - i))]
        t0 += 1.0 / (8 + 14 * t0 / dur)
        k += 1
    return fades(st(y * g * 0.6), 0.005, 0.03)


def rubber_inflate(r, dur=0.5, g=1.0):
    """a balloon being stretched and blown up: a rising squeaky stick-slip tone over a growing hiss of air"""
    n = ns(dur)
    t = np.arange(n) / SR
    u = t / dur
    f = 420 + 1900 * u ** 1.6 + 40 * smooth_noise(n, r, 9.0)
    y = np.sin(phase(f)) + 0.5 * np.sin(phase(2.01 * f)) + 0.25 * np.sin(phase(3 * f))
    rub = 0.55 + 0.45 * np.sin(phase(35 + 70 * u))
    air = hp(colored(n, r, 0.1), 1500, 2) * u
    air = air / (np.abs(air).max() + 1e-9)
    e = np.clip(t / 0.02, 0, 1) * (0.35 + 0.65 * u) * np.clip((dur - t) / 0.01, 0, 1)
    yy = (y * rub * 0.5 + air * 0.35) * e
    return fades(st(lp(yy, 7000, 2) * g), 0.003, 0.01)


def balloon_pop(r, g=1.0):
    """THE balloon bang: a sharp crack + a short 'foof' of air + a rubber flap (a toy, nothing violent)"""
    n = ns(0.5)
    t = np.arange(n) / SR
    crack = hp(r.standard_normal(n) * np.exp(-t / 0.0035), 600, 2)
    thud = np.sin(phase(55 + 150 * np.exp(-t / 0.05))) * np.exp(-t / 0.07) * 0.8
    snap = lp(r.standard_normal(n), 6000, 2) * np.exp(-t / 0.02) * 0.35
    flap = bp(r.standard_normal(n), 400, 2500, 1) * np.exp(-t / 0.1) * (0.5 + 0.5 * np.sin(TAU * 55 * t)) * np.clip((t - 0.03) / 0.01, 0, 1) * 0.25
    y = crack + thud + snap + flap
    return fades(st(y / (np.abs(y).max() + 1e-9) * g), 0.0002, 0.12)


def confetti(r, dur=1.0, g=1.0):
    """confetti and little bits drifting down: a thinning cloud of tiny paper ticks + two flutters + a faint twinkle"""
    n = ns(dur)
    out = []
    for c in range(2):
        rate = np.linspace(110, 12, n)
        ker = [G0.grain(r, r.uniform(0.003, 0.012), 2500, 9000, tau=r.uniform(0.001, 0.004)) for _ in range(8)]
        out.append(hp(G0.texture(n, r, rate, ker, sigma=0.6), 1800, 2))
    y = np.stack(out)
    y = y / (np.abs(y).max() + 1e-9) * 0.7
    fl = G.paper_flutter(r, 0.7)
    fl = st(fl) if np.ndim(fl) == 1 else fl
    out2 = y.copy()
    out2[:, : min(n, fl.shape[1])] += 0.35 * fl[:, :n]
    tw = G.sparkle(r, g=0.18)
    out2[:, : min(n, tw.shape[1])] += tw[:, :n]
    return fades(out2 * g, 0.003, 0.15)


def projector(n, r, t0=0.0):
    """a film projector under a black-and-white silent gag: sprocket ticks at 18 per second with a little gate weave, a soft motor hum, film hiss, a few dust scratches"""
    out = []
    for c in range(2):
        y = np.zeros(n)
        t = np.arange(n) / SR
        tk = 0.0
        while tk < n / SR - 0.02:
            m = ns(0.012)
            seg = r.standard_normal(m) * np.exp(-np.arange(m) / SR / 0.003) * r.uniform(0.4, 1.0)
            i = ns(tk)
            y[i:i + m] += seg[: max(0, min(m, n - i))]
            tk += 1 / 18.0 + r.uniform(-0.004, 0.004)
        y = bp(y, 500, 3500, 2) * (0.75 + 0.25 * smooth_noise(n, r, 5.0))
        mot = 0.18 * np.sin(phase(np.full(n, 48.0) + 0.6 * smooth_noise(n, r, 1.0))) + 0.06 * np.sin(phase(np.full(n, 96.0)))
        hiss = hp(colored(n, r, 0.1), 4000, 2) * 0.012
        sc = np.zeros(n)
        for _ in range(max(1, int(n / SR * 1.5))):
            i = int(r.integers(0, max(1, n - ns(0.02))))
            m = ns(0.006)
            sc[i:i + m] += r.standard_normal(m) * np.exp(-np.arange(m) / SR / 0.0015) * 1.5
        body = lp(y, 260, 2) * 1.6
        out.append(y * 1.5 + body + mot + hiss + hp(sc, 2500, 1) * 0.04)
    return np.stack(out)


def cut_thunk(r, g=1.0):
    """a hard cut in the montage: a tiny soft film-splice 'tk'"""
    n = ns(0.08)
    t = np.arange(n) / SR
    y = np.sin(TAU * 310 * t) * np.exp(-t / 0.015) + bp(r.standard_normal(n), 1200, 4500, 1) * np.exp(-t / 0.004) * 0.7
    return fades(st(lp(y, 4500, 2) * g), 0.0005, 0.02)


def cloth_pat(r, rate=1.2, g=1.0):
    """a light pat on his own clothes: a Kenney soft impact (sped up, thin) + a short cloth rub, small and dry"""
    x, a = G.kenney(r, "impactSoft_medium", 3, rate * 1.35, int(r.integers(0, 3)))
    x = hp(x, 160, 2)
    c = st(lp(G0.cloth(r, 0.14, 0.5, 0.4, 0.3), 3500, 2))
    n = max(x.shape[1], c.shape[1] + ns(0.02))
    out = np.zeros((2, n))
    out[:, :x.shape[1]] += x * 0.8
    out[:, ns(0.012):ns(0.012) + c.shape[1]] += c * 0.5
    return fades(out * g, 0.001, 0.05), a


# ================================================================ heartbeat: the real lub / dub of heartbeat_inside, re-laid on the picture's beats
_HB = {}


def hb_units():
    if "lub" in _HB:
        return _HB["lub"], _HB["dub"]
    x = G.asset("heartbeat_inside").mean(0)
    e = np.sqrt(ndimage.uniform_filter1d(x ** 2, int(0.01 * SR)))
    pk, _ = signal.find_peaks(e, height=e.max() * 0.15, distance=int(0.08 * SR))
    pk = pk / SR
    loud = [p for p in pk if 20 * np.log10(e[int(p * SR)] / e.max()) > -4.5]
    lubs, dubs = [], []
    for d in loud:
        cand = [p for p in pk if 0.2 < d - p < 0.33]
        if not cand:
            continue
        lb = cand[0]
        for nm, tp, pre, post, out in (("lub", lb, 0.05, 0.19, lubs), ("dub", d, 0.05, 0.26, dubs)):
            a, b = int((tp - pre) * SR), int((tp + post) * SR)
            if a < 0 or b > len(x):
                continue
            s = x[a:b].copy()
            out.append((fades(s, 0.012, 0.05), pre))
    _HB["lub"], _HB["dub"] = lubs, dubs
    return lubs, dubs


def hb_exciter(s):
    """add a little 2nd / 3rd harmonic so the heart also reads on a phone speaker (the recording is almost all < 200 Hz)"""
    pk = np.abs(s).max() + 1e-9
    xn = s / pk
    y = xn + 1.2 * bp(np.tanh(9.0 * xn), 140, 1100, 2)
    return y * pk


def heart_beats():
    """-> [(lub_frame, dub_frame, gain)] on the picture's own beats (v3: A1b, then the myths have NO heart (cartoon world), it comes back in sN)"""
    L = []

    def run(f0, f1, p0, p1, g=1.0, dubgap=7):
        f = float(f0)
        while f < f1:
            u = (f - f0) / max(1.0, f1 - f0)
            L.append((f, f + dubgap, g))
            f += p0 + (p1 - p0) * u
    # A1b: scared after the blow-out, cut hard at 126 (the montage)
    run(112, 126, 21.5, 21.5)
    # sN: the real world is back: the heart comes in slowly as he checks himself, then the scale shot (v2: 112-256 -> 21.5 .. 19)
    run(SEG["sN"] + 40, F(256), 21.5, 19.0)
    # A3: racing through the breath hold, then calming a little through the comic part
    run(F(256), F(398), 19.0, 15.0)
    run(F(398), F(583), 15.5, 21.4)
    # sL: the X-ray's own beat (xray.tsx beatAt(t, bpm), t = f / 30, bpm = 84 + 20 ss(pull, s4)): beats where frac(t * bpm / 60) wraps
    ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(min(1.0, max(0.0, (x - a) / (b - a))))
    prev = None
    for f in np.arange(SEG["sL"], SEG["s4"] + 2, 0.25):
        bpm = 84 + 20 * ss(W["pull"], SEG["s4"], f)
        ph = (f / 30.0) * bpm / 60.0
        if prev is not None and math.floor(ph) > math.floor(prev):
            L.append((float(f) + 2.0, float(f) + 9.0, 1.0))
        prev = ph
    # B: 104 bpm through bracing, the balloon, the tongue / tears / water (sB, the blood scene, is gone: straight on to the thermos)
    run(SEG["s4"] + 4, SEG["s6"], 17.3, 17.3)
    run(F(1310), F(1744), 18.0, 19.0)
    # going under: it slows as the ringing grows, and is gone by the blackout
    run(F(1744), F(1812), 19.5, 27.0, 0.8, dubgap=8)
    # C9a: v2 1853 + 19 k (v3 1948 + 19 k), lub at +4, dub at +10 (a swelling light on each beat), to the end of s9
    for k in range(0, 14):
        b0 = F(1853) + 19 * k
        if b0 > SEG["s11"] - 6:
            break
        L.append((b0 + 4.0, b0 + 10.0, [0.55, 0.8, 1.0][k] if k < 3 else 1.0))
    return L


def heart_gen(beats, seed=5):
    lubs, dubs = hb_units()

    def gen(n, r, t0):
        out = np.zeros((2, n))
        rr = rng(seed)
        for i, (fl, fd, g) in enumerate(beats):
            a, pa = lubs[int(rr.integers(0, len(lubs)))]
            b_, pb = dubs[int(rr.integers(0, len(dubs)))]
            jl = float(rr.uniform(0.85, 1.1))
            place(out, st(hb_exciter(a)) * (0.8 * g * jl), fl / FPS - t0 - pa)
            place(out, st(hb_exciter(b_)) * (1.0 * g * jl), fd / FPS - t0 - pb)
        return out
    return gen


# ================================================================ room IRs
ROOMS = {
    "airlock": dict(rt60=0.5, seed=71, pre=0.004, hf=0.9, early=[(0.007, 0.3, -0.5), (0.012, 0.25, 0.5)]),
    "lab": dict(rt60=1.2, seed=72, pre=0.012, hf=1.1, early=[(0.02, 0.3, -0.5), (0.033, 0.25, 0.5), (0.05, 0.2, 0.0)]),
    "glass": dict(rt60=0.35, seed=73, pre=0.003, hf=1.1, early=[(0.006, 0.35, -0.5), (0.01, 0.3, 0.5)]),
}


# ================================================================ beds (absolute frames; v2 numbers go through F())
def autoF(pts):
    """autof() from knots authored in v2 frames"""
    return autof([(F(f), g) for f, g in pts])


def bedF(name, a, b, gen, lvl, fin=8, fout=8, auto=None, **kw):
    """a Bed authored in v2 frames"""
    return Bed(name, F(a), F(b), gen, lvl, fin, fout, auto=None if auto is None else autoF(auto), **kw)


def beds():
    S = SEG
    hum = "station_hum_loop"
    kon, koff = ev("m_kettle_on"), ev("m_kettle_off")
    return [
        # ---- inside: a living room of sound until the hatch
        Bed("hum_a", 0, 78, L_(hum, 2.0), -24, 0, 16, auto=autof([(0, 1), (60, 1), (66, 0.35), (78, 0)]), room="airlock", send=0.1,
            desc="REAL station_hum_loop.mp3 (ElevenLabs): the station's hum - it dies with the air at the hatch bang (61-78)"),
        # ---- the heartbeat (the real lub / dub re-laid on the picture's beats): THE body sound, the only constant in the silence
        Bed("heart", 108, S["s11"], heart_gen(heart_beats()), -23, 4, 4, auto=autof(
            [(108, 0.0), (118, 0.55), (124, 0.55), (125, 0.0), (S["sN"] + 40, 0.0), (S["sN"] + 62, 0.45), (S["s2"], 1.0)]
            + [(F(f), g) for f, g in ((252, 1.0), (268, 0.7), (398, 0.75), (410, 0.5), (583, 0.5), (600, 0.55), (757, 0.6), (765, 1.0), (800, 1.0), (812, 0.5), (1203, 0.5))]
            + [(F(f), g) for f, g in ((1511, 0.45), (1520, 0.2), (1558, 0.2), (1562, 0.55), (1602, 0.8), (1606, 0.3), (1644, 0.4), (1744, 0.6), (1790, 0.5), (1812, 0.0), (1850, 0.0),
                                      (1853, 1.0), (1905, 1.0), (1912, 0.65))]
            + [(S["s11"] - 8, 0.6), (S["s11"] - 3, 0.0)]),
            desc="REAL heartbeat_inside.mp3 cut into lub / dub and re-laid on the beats of the picture (X-ray beatAt 84->104 bpm, C9a 1948+19k lub at +4); "
                 "automation: gone in the cartoon myths (126-sN), back softly in sN, loudest in the silence (A2, 'nothing', the wake C9a), gone in the blackout, gone at the cut to the 1960s"),
        # ---- the myths (126-246): the old projector under the black-and-white gags, the kettle's bubbling
        Bed("projector", ev("m_start"), ev("m_cut"), projector, -32, 1, 1,
            desc="the black-and-white montage 126-246: a film projector's sprocket ticks, motor hum, film hiss and dust scratches (synth); ends with the hard cut to silence"),
        Bed("kettle_bubbles", kon, koff, lambda n, r, t0: bubble_pops(n, r, t0, (8, 42), 450, 1800), -32, 3, 1,
            desc="the blood boils (177-209): cartoon bubbling inside the kettle-man (synth)"),
        # ---- body: fizz on the tongue, tears, skin, water, sizzle
        bedF("o2_fizz", 718, 760, lambda n, r, t0: hp(lp(G.loop("tongue_fizz", n, r, rate=1.25), 4200, 2), 700, 2), -34, 8, 6, auto=[(718, 0.3), (738, 1.0), (757, 0.8)],
             desc="the oxygen leaving the blood: a faint dull fizz (REAL tongue_fizz.mp3, higher + dull) - the X-ray glints, felt in the throat"),
        bedF("skin_stretch", 826, 886, latex_stretch, -31, 6, 10, desc="the skin puffs up like a balloon: a slow rising creaky rubber stretch, body-conducted (synth)"),
        bedF("skin_taut", 894, 932, taut_tone, -35, 8, 10, desc="the skin taut: a very faint held rubbery squeal (synth)"),
        bedF("tongue_fizz", 945, 1024, L_("tongue_fizz", 0.2, lpf=7000), -27, 10, 14,
             auto=[(945, 0.15), (962, 0.6), (975, 1.0), (1011, 1.0), (1024, 0.0)], desc="REAL tongue_fizz.mp3 (ElevenLabs): the spit bubbling on the tongue, strongest while he says 'bubbling' / 'boiling'"),
        bedF("tongue_pops", 950, 1024, lambda n, r, t0: bubble_pops(n, r, t0, (6, 30), 800, 3000), -35, 10, 14, desc="tiny bubble pops on the tongue (synth)"),
        bedF("tear_fizz", 1021, 1082, lambda n, r, t0: hp(G.loop("tongue_fizz", n, r, start=1.3, rate=1.15), 1100, 2), -31, 8, 10,
             auto=[(1021, 0.0), (1034, 1.0), (1070, 0.8), (1082, 0.0)], desc="the tears on his eyes bubbling: a finer, brighter fizz (REAL tongue_fizz.mp3, sped up)"),
        bedF("water_boil", 1136, 1203, L_("water_boil_vacuum", 2.0, lpf=1600, hpf=70, a=2.0, b=4.7, xfade=0.4), -28, 10, 22,
             auto=[(1136, 0.2), (1150, 0.7), (1162, 1.0), (1180, 0.75), (1203, 0.0)], desc="REAL water_boil_vacuum.mp3 (ElevenLabs), muffled: the water ball boiling, felt through the body not heard"),
        bedF("vapour", 1160, 1203, hiss_vapour, -36, 10, 16, auto=[(1160, 0.0), (1175, 1.0), (1203, 0.0)], desc="the vapour: a ghost of a dull hiss"),
        bedF("burn_sizzle", 1460, 1514, sizzle, -31, 6, 3, auto=[(1460, 0.25), (1480, 0.7), (1511, 1.0), (1514, 0.0)],
             desc="the sunburn: a close skin crackle that thickens (synth, low-passed)"),
        # ---- the lab window: soft hum + the friend's headphones leaking, only in the shots INSIDE (B7a, B7c) and through the glass in C9b
        bedF("lab_hum_b7a", 1512, 1561, L_(hum, 7.0), -29, 6, 2, room="glass", send=0.1, desc="B7a, INSIDE the lab: REAL station_hum_loop.mp3, soft"),
        bedF("leak_b7a", 1512, 1561, L_("headphones_leak", 1.0, hpf=200), -35, 6, 2, desc="REAL headphones_leak.mp3 (ElevenLabs): the friend's headphones tss, far (B7a)"),
        bedF("lab_hum_b7c", 1604, 1646, L_(hum, 12.0), -29, 2, 8, room="glass", send=0.1, desc="B7c, inside the lab again: the hum comes back, soft"),
        bedF("leak_b7c", 1604, 1646, L_("headphones_leak", 4.0, hpf=200), -35, 2, 8, desc="the headphone leak again (B7c)"),
        bedF("hum_c9b", 1891, 2019, L_(hum, 3.0, lpf=1500), -32, 10, 8, auto=[(1891, 0.5), (1910, 1.0), (2019, 1.0)],
             desc="C9b, the camera outside looking in through the glass: the lab hum, muffled by the pane, soft"),
        bedF("leak_c9b", 1891, 1906, L_("headphones_leak", 5.5, lpf=2500, hpf=200), -33, 10, 1, desc="the headphone leak through the glass, until he takes the headphones off"),
        # ---- the 1960s lab to the end (the air comes back 'c_air': the pumps wind down under the relief)
        Bed("lab60", S["s11"], TOTAL, L_("lab60s_loop", 0.5), -25, 1, 0, room="lab", send=0.08,
            auto=autof([(S["s11"], 1.0), (ev("c_air") - 4, 1.0), (ev("c_air") + 20, 0.55), (TOTAL, 0.55)]),
            desc="REAL lab60s_loop.mp3 (ElevenLabs): the 1960s vacuum-chamber hall - pumps, fans, a hum, easing off once the air is back"),
    ]


# ================================================================ cues
def cues():
    C = []
    add = C.append
    S = SEG
    HIT = "hits"

    def clipc(f, name, desc, gen, lvl, **kw):
        add(Cue(f, name, desc, gen, lvl, **kw))

    def clipF(f, name, desc, gen, lvl, **kw):
        """a cue authored in a v2 frame"""
        add(Cue(F(f), name, desc, gen, lvl, **kw))

    # ---------------------------------------------------------------- titles (coordinator): soft pops / hits; muffled where he is in vacuum
    for f, lv in ((0, -31), (6, -31), (12, -30)):
        add(Cue(f, "title_pop", '"WHAT IF YOU" pops in', syn(lambda: G.ui_pop(sd("p", f), 1.0)), lv, bus=HIT))
    clipc(22, "title_space", '"WERE IN SPACE" lands (REAL title_whoosh_hit.mp3, soft)', A("title_whoosh_hit", 0.0, 1.5, 0.3), -25, bus=HIT)
    clipc(33, "title_without", '"WITHOUT A SPACESUIT" lands', A("title_whoosh_hit", 0.0, 1.5, 0.3, 1.1), -26, bus=HIT)
    clipc(88, "title_ninety", '"FOR 90 SECONDS?" lands (red, a little heavier, dull: the air is already gone)', A("title_whoosh_hit", 0.0, 1.6, 0.3, 0.85), -24, bus=HIT, lpf=2500)
    clipc(W["fifteen"], "title_15s", '"15 SECONDS" lands in the silence: only a low dull thump (body-conducted)', A("title_whoosh_hit", 0.0, 1.5, 0.3, 0.7), -27, bus=HIT, lpf=380)
    clipc(W["sixties"], "title_1960s", '"1960s" lands (REAL title_whoosh_hit.mp3)', A("title_whoosh_hit", 0.0, 1.8, 0.3, 0.8), -25, bus=HIT, lpf=4000)

    # ---------------------------------------------------------------- A1 inside: the alarm, the hatch
    clipc(22, "alarm_1", "the red lamp's alarm: first beep (REAL airlock_alarm.mp3)", AO("airlock_alarm", 0.0, 0.82, 0.3, fout=0.03), -18, room="airlock", send=0.12, lpf=6000)
    clipc(46, "alarm_2", "second beep, cut by the hatch bang at 61", AO("airlock_alarm", 0.0, 0.82, 0.3, fout=0.03), -18, room="airlock", send=0.12, lpf=6000, cut=61.5 / FPS)
    clipc(61, "hatch_bang", "the outer hatch bangs open (REAL k_impactMetal_medium, low)", K("impactMetal_medium", 3, k=1, rate=0.8), -13, bus=HIT, room="airlock", send=0.3)
    clipc(61, "hatch_boom", "the bang's low body (synth low hit)", syn(lambda: (G0.low_hit(sd("hb"), 52.0, 1.0, 1.4), 0.0)[0]), -14, bus=HIT)

    def burst():
        x = G.clip("decompression_burst", 0.0, 2.2, 1.0, 0.002, 0.05)
        t = np.arange(x.shape[1]) / SR
        on = 0.10
        # full roar for ~9 frames, then it thins to nothing by ~+1.15 s (frame ~100): the air is gone
        g = np.interp(t, [0.0, on, on + 0.3, on + 0.65, on + 1.1, on + 1.4], [0.0, 1.0, 0.9, 0.22, 0.012, 0.0])
        y = x * g[None, :]
        u = np.clip((t - on - 0.15) / 0.8, 0, 1)
        return y * (1 - u)[None, :] + lp(y, 520, 2) * u[None, :], on
    clipc(62, "decompression", "the air blows out of the hatch: REAL decompression_burst.mp3 shaped so the roar thins to silence by ~100 (78-86 he is flung out)", burst, -9, p=0.0)
    clipc(84, "cord_whir", "the cord pays out (84-125): the winch heard only as a low shiver through the harness (REAL winch_reel.mp3, low-passed)", A("winch_reel", 1.4, 2.8, 1.4, 1.0, 0.25, 0.4), -30, lpf=330)
    clipc(ev("cord_taut"), "cord_taut", "v3: no rail, only the cord: it goes taut and jerks him (a dull body-conducted thump + a low creak of the harness)",
          syn(lambda: thump(sd("ct"), 88.0, 0.45, 1.0, 0.1)), -25, lpf=520, bus=HIT)
    clipc(ev("cord_taut") + 1, "cord_creak", "the harness takes the strain: a low creak (REAL Kenney creak, low-passed)", K("creak", 3, k=1, rate=0.6), -31, lpf=600)
    clipc(114, "gasp_out", "a shaky breath in after the cord snaps tight, as the roar has died: his own breath (synth)", syn(lambda: G.gasp_h(sd("g1"), 0.4, 0.9)), -29, lpf=2200)

    # ---------------------------------------------------------------- sM: the three myths (black and white, imagination: old-cartoon sounds, light, nothing wet or gory)
    cut = ev("m_cut")
    clipc(ev("m_start"), "proj_start", "the montage starts (hard cut): a projector clunk + a short run-up of sprocket ticks", syn(lambda: cut_thunk(sd("ps"), 1.4)), -27, bus=HIT)
    for i, c in enumerate(BT.cuts):
        if ev("m_start") + 3 < c < cut - 2:
            clipc(c, "montage_cut", "a hard cut of the montage (the shot table): a tiny soft film-splice tk", syn(lambda i=i: cut_thunk(sd("mc", i), 1.0)), -33, bus=HIT)
    # M1: the eyes pop on springs
    fp = ev("m_pop")
    clipc(fp, "eye_pop_L", "M1: the left eye shoots out like a cork (cartoon)", syn(lambda: cork_pop(sd("eL"), 900.0, 1.0, -0.6)), -21, bus=HIT)
    clipc(fp + 2, "eye_pop_R", "M1: the right eye shoots out (a hair later)", syn(lambda: cork_pop(sd("eR"), 1050.0, 0.9, 0.6)), -22, bus=HIT)
    clipc(fp + 1, "eye_boing_L", "M1: the left eye bobs on its spring: boing-oing-oing", syn(lambda: cartoon_boing(sd("bL"), 300.0, 0.75, 8.5, 1.0, -0.5)), -26)
    clipc(fp + 3, "eye_boing_R", "M1: the right eye bobs on its spring", syn(lambda: cartoon_boing(sd("bR"), 380.0, 0.75, 9.5, 0.9, 0.5)), -27)
    clipc(ev("m_wobble"), "eye_boing_2", "M1: the eyes bob again, smaller", syn(lambda: cartoon_boing(sd("b2"), 420.0, 0.5, 11.0, 0.7)), -31)
    # M2: the blood boils: you are a kettle
    ko, kf = ev("m_kettle_on"), ev("m_kettle_off")
    clipc(ko, "kettle_whistle", "M2: the kettle starts to sing as the blood boils (a breathy whistle, rising; a lid rattle under it)", syn(lambda: kettle_whistle(sd("kw"), (kf - ko) / FPS, 1.0)), -29, hpf=900)
    clipc(ko + 6, "lid_rattle", "M2: the lid rattles, faster and faster", syn(lambda: lid_rattle(sd("lr"), (kf - ko - 6) / FPS, 1.0)), -31)
    for k, (dt, sd_, nm) in enumerate(((0, -0.7, "L"), (9, 0.7, "R"), (19, -0.7, "L"), (27, 0.7, "R"))):
        clipc(ev("m_steam") + dt, "steam_" + nm, "M2: a jet of steam from the %s ear" % ("left" if nm == "L" else "right"), syn(lambda k=k, sd_=sd_: steam_puff(sd("st", k), 0.4 + 0.04 * k, sd_, 1.0)), -29 + (k > 1))
    # M3: you inflate and pop
    fi, fb = ev("m_inflate"), ev("m_bang")
    clipc(fi, "inflate", "M3: you inflate like a balloon: a rising rubber squeak + the hiss of air (ends on the bang)", syn(lambda: rubber_inflate(sd("in"), (fb - fi) / FPS, 1.0)), -26)
    clipc(fb, "balloon_pop", "M3: the balloon bang (W.mExplode + 2): a toy pop, nothing violent", syn(lambda: balloon_pop(sd("bp"))), -17, bus=HIT)
    clipc(fb + 3, "confetti", "M3: confetti and little bits drift down (cut dead at the hard cut to the silence)", syn(lambda: confetti(sd("cf"), (cut - fb - 3) / FPS, 1.0)), -30, cut=(cut - 1) / FPS)
    clipc(fb + 8, "bits_drift", "M3: the sneakers / T-shirt drift away: a soft cloth swish", K("cloth", 4, k=2, rate=1.1), -34, lpf=3500, cut=(cut - 1) / FPS)
    # sN: clean silence from `cut`, then the world is real again
    clipc(ev("n_ding"), "nasa_ding", 'a small ding on "NASA": REAL panel_ding.mp3, soft (the first sound after the silence)', A("panel_ding", 0.0, 1.8, 0.01, 1.0, 0.001, 0.2), -22, room="glass", send=0.1, lpf=7000)
    clipc(ev("n_ding"), "nasa_hit", 'the soft title hit under it: REAL title_whoosh_hit.mp3, dull', A("title_whoosh_hit", 0.0, 1.5, 0.3, 0.9), -29, bus=HIT, lpf=2600)
    for k in range(6):
        head = k >= 4
        clipc(ev("n_pat%d" % (k + 1)), "pat_self", "he checks himself, a light pat on his " + ("head" if head else "chest"),
              lambda k=k, head=head: cloth_pat(sd("pt", k), 1.5 if head else 1.15 + 0.05 * k, 1.0), -29 if head else -27 - 0.5 * (k % 2), lpf=3000 if head else 2200)
    clipc(ev("n_shrug"), "shrug", "a relieved little shrug: a soft cloth swish", K("cloth", 4, k=0, rate=0.95), -31, lpf=3000)

    # ---------------------------------------------------------------- A3 the breath hold and the blow-out (body only; v2 frames)
    clipF(268, "hold_strain", "he holds his breath: a low pressure growl building in the chest (synth)",
          lambda: (st(lp(colored(ns(2.3), sd("hs"), 1.2), 230, 2) * np.sin(np.pi * np.clip(np.arange(ns(2.3)) / SR / 2.3, 0, 1)) ** 1.5 * 1.0), 0.0), -31)
    blow = W["breatheOut"] - 2
    clipc(blow - 66, "hold_build", "the breath held, the pressure builds (REAL breath_hold_blowout.mp3, first 2.3 s)", A("breath_hold_blowout", 0.3, 2.33, 2.33, 1.0, 0.05, 0.0), -33, lpf=3500)
    clipc(W["expand"], "chest_swell", "the chest swells ('expand'): a dull body creak (REAL Kenney creak, low-passed)", K("creak", 3, k=0, rate=0.6), -29, lpf=520)
    clipc(W["tear"], "lung_strain", "the lungs strain ('tear'): a tight low squeal-creak (REAL Kenney creak, low-passed)", K("creak", 3, k=2, rate=0.55), -26, lpf=650)
    clipc(blow, "blow_out", "he blows it all out: REAL breath_hold_blowout.mp3 (the blow-out, 2.33 s on)", A("breath_hold_blowout", 2.2, 4.6, 2.33, 1.0, 0.004, 0.25), -18, lpf=5000)
    clipc(blow + 1, "ice_tinkle", "the breath freezes into glittering ice: REAL ice_shimmer.mp3, dull and soft (heard in the jaw, not the air)", A("ice_shimmer", 0.35, 3.0, 0.45, 1.0, 0.01, 0.5), -29, lpf=3800)

    # ---------------------------------------------------------------- sE ears, belly, burp, puff
    clipc(W["pop"], "ear_pop_L", "left ear pops (body-conducted)", syn(lambda: ear_pop(sd("el"), -0.85)), -23, bus=HIT)
    clipc(W["pop"] + 3, "ear_pop_R", "right ear pops", syn(lambda: ear_pop(sd("er"), 0.85)), -24, bus=HIT)
    clipc(W["belly"], "belly", "the gas in his belly gurgles", syn(lambda: gurgle(sd("gu"), 1.0)), -24)
    clipc(W["both"] + 1, "burp", "a small frozen burp", syn(lambda: burp(sd("bu"))), -24)
    clipc(W["ways"] + 1, "puff", "and a tiny soft puff from behind: comic, kid-friendly", syn(lambda: puff(sd("pf"))), -26)

    # ---------------------------------------------------------------- sL X-ray
    clipF(586, "xray_on", "the X-ray switches on: a soft muffled UI blip", syn(lambda: G.ui_pop(sd("xr"), 1.0)), -28, lpf=1700, bus=HIT)
    clipc(W["backwards"], "flow_flip", "the air flow flips ('backwards'): a dull reversed whoomp", syn(lambda: body_whoosh(sd("ff"), 0.45, 120, 700)[0], 0.22), -28)

    # ---------------------------------------------------------------- B4 bracing, balloon skin
    clipF(757, "lid_squeeze", "eyes squeezed shut, braced for the bang: a tight pressure creak (synth)", syn(lambda: lid_squeeze(sd("ls"), 0.9)), -30)
    clipF(785, "lid_open", "both eyes open: nothing happens - a tiny dull tick", syn(lambda: lid_tick(sd("lo"))), -31)
    for f, nm, v in ((842, 0, 1.0), (861, 2, 0.9), (876, 1, 1.0)):
        clipF(f, "skin_creak", "the skin creaks as it puffs (REAL Kenney creak, low-passed)", K("creak", 3, k=nm, rate=0.7), -29, lpf=700)
    for f, g, fq in ((912, 1.0, 175.0), (922, 0.85, 185.0), (931, 0.75, 195.0)):
        clipF(f, "pat", "he pats his puffy forearm: a taut-drum bup (synth)", syn(lambda g=g, fq=fq, f=f: pat(sd("pat", f), g, fq)), -22 - (1 - g) * 6)

    # ---------------------------------------------------------------- water / forehead
    clipF(1177, "forehead_tap", "he touches his forehead: a dull fingertip tap", syn(lambda: tap(sd("ft"))), -28)

    # ---------------------------------------------------------------- B6 hug, thermos (sB, the blood scene, is gone)
    clipF(1306, "shiver", "hug shiver: a tiny fast cloth tremble (REAL feel: Kenney-like synth cloth, low-passed)", syn(lambda: shiver(sd("sh"), 1.05)), -32)
    clipF(1350, "thermos_whoomp", "the thermos passes: a muffled body-conducted whoomp (synth), no air in it", syn(lambda: body_whoosh(sd("tw"), 0.75, 90, 480)[0], 0.375), -27)
    clipF(1373, "thermos_catch", "the catch: a soft palm slap + a dull ring", syn(lambda: catch_thump(sd("tc"))), -23)
    clipF(1477, "wince", "he winces at the burn: a quick breath in through the teeth", syn(lambda: wince_hiss(sd("wi"))), -28)

    # ---------------------------------------------------------------- B7 the window
    for i, (f, t_on, lv, room, send, lowp) in enumerate(((1572, 0.68, -22, None, 0, 700), (1591, 0.91, -23, None, 0, 700), (1610, 1.33, -20, "glass", 0.3, 1800), (1629, 1.73, -22, "glass", 0.3, 1800))):
        clipF(f, "palm_glass", "palm on glass: REAL palm_on_glass_muffled.mp3 (ElevenLabs): " + ("body-conducted, muffled (outside)" if lowp < 1000 else "heard in the lab through the pane"),
              AO("palm_on_glass_muffled", t_on - 0.03, t_on + 0.19, 0.3, 1.0, 0.003, 0.06), lv, lpf=lowp, room=room, send=send, bus=HIT)

    # ---------------------------------------------------------------- C8 slip, ringing, blackout
    clipF(1704, "slip_cloth", "his hand slides along the rail: a soft cloth slide (REAL Kenney cloth, low-passed)", K("cloth", 4, k=2, rate=0.8), -31, lpf=1600)
    clipF(1719, "slip_off", "the hand lets go: a tiny dull tick", syn(lambda: tap(sd("so"), 0.8)), -33)
    clipF(1812, "ring_up", "the ringing in his ears grows: REAL faint_ringing.mp3 played backwards, peak on 'dark'", lambda: (rev_ring(), 2.65), -25)
    clipF(1760, "tinnitus", "a thin high ringing swells and dies away by ~+90 frames after 'dark' (6.2 / 7.9 kHz, synth: it sits above the voice band so it stays audible under the words)", syn(lambda: tinnitus(sd("tin"))), -24, bus="hits", vtrim=False)
    clipF(1812, "ring_tail", "...peaks at 'dark' and dies away into near silence", A("faint_ringing", 0.95, 2.6, 0.95, 1.0, 0.01, 0.9), -39)

    # ---------------------------------------------------------------- C9 headphones off, push off
    clipF(1905, "hp_off", "the friend takes his headphones off: a soft cloth + plastic tk", K("cloth", 4, k=1, rate=0.9), -27, lpf=2800, room="glass", send=0.15)
    clipF(1962, "push_off", "he pushes off the wall toward the airlock: a soft thump + cloth, through the glass", K("impactSoft_medium", 3, k=1, rate=0.8), -27, lpf=1400, room="glass", send=0.15)

    # ---------------------------------------------------------------- D the 1960s lab (v2 hall frames -53: hose pop, chest, faint) + the NEW ending (EVENTS)
    clipF(2284, "hose_pop", "the test suit's hose pops (W.lost): REAL hose_pop_hiss.mp3, the frost hiss", A("hose_pop_hiss", 0.0, 1.45, 0.39, 1.0, 0.002, 0.45), -17, room="lab", send=0.25)
    for k, key in enumerate(("c_buzz1", "c_buzz2", "c_buzz3", "c_buzz4")):
        clipc(ev(key), "buzzer", "the alarm buzzer burst %d (follows the pulsing red lamps, stops at the lever): REAL alarm_buzzer60s.mp3, gated" % (k + 1),
              A("alarm_buzzer60s", 0.55, 0.9, 0.55, 1.0, 0.006, 0.04), -24 - min(k, 3), room="lab", send=0.2, lpf=6000)
    clipF(2285, "chest_grab", "he grabs his chest: a soft suit-fabric rustle (REAL Kenney cloth, low-passed)", K("cloth", 4, k=1, rate=0.85), -31, lpf=2500, room="lab", send=0.2)
    clipF(2296, "faint_sag", "he slowly goes faint: a long soft suit-fabric sag / rustle (REAL Kenney cloth, slowed)", K("cloth", 4, k=3, rate=0.6), -29, lpf=2200, room="lab", send=0.2)
    clipF(2306, "faint_sway", "the small sway back: a second, softer fabric rustle", K("cloth", 4, k=2, rate=0.7), -32, lpf=2200, room="lab", send=0.2)
    lv_ = ev("c_lever")
    clipc(lv_, "lever", "the lever clunks: REAL Kenney metal latch + a low thud", AO("k_metalLatch", 0.0, 0.26, 0.3, rate=0.7), -18, bus=HIT, room="lab", send=0.3)
    clipc(lv_, "lever_low", "the lever's low body", syn(lambda: thump(sd("lv"), 78.0, 0.5, 1.0, 0.1)), -22, bus=HIT, room="lab", send=0.2)
    clipc(lv_ + 4, "needle", "the gauge needle swings: a soft servo whirr", syn(lambda: G.servo_whirr(sd("nd"), 0.75, 140.0, 200.0)), -31, room="lab", send=0.15)

    def chamber_air():
        x = G.clip("repressurize_rush", 1.0, 4.0, 1.0, 0.0, 0.0)
        return env_pts(lp(x, 3000, 2), [(0.0, 0.0), (0.35, 0.8), (0.8, 1.0), (1.8, 0.8), (2.6, 0.0)]), 0.0
    ca = ev("c_air")
    clipc(ca, "chamber_air", "the air rushes back into the chamber (D11c2, 'the air came back'): REAL repressurize_rush.mp3, soft, in the hall", chamber_air, -25, room="lab", send=0.25)
    clipc(ca + 4, "relief", "the relieved breath / murmur in the control room: REAL control_room_relief.mp3", A("control_room_relief", 0.3, 3.4, 0.56, 1.0, 0.06, 0.8), -27, room="lab", send=0.2)
    clipc(ev("c_wake"), "wake_gasp", "he wakes as the air returns: a soft gasp (REAL wake_gasp_cough.mp3, the gasp only)", A("wake_gasp_cough", 1.2, 1.95, 1.36, 1.0, 0.01, 0.2), -27, room="lab", send=0.15)
    clipc(ev("c_wave"), "wave", "he waves: a soft cloth swish", K("cloth", 4, k=0, rate=1.0), -32, lpf=3000, room="lab", send=0.15)

    # ---------------------------------------------------------------- the header clock (tiny soft ticks on each roll)
    rolls = [(W["hold"], 8), (W["lungs2"], 8), (W["spit"], 8), (W["freeze"], 8), (W["after"], 8), (W["dark"], 8), (W["ninety2"], 22)]
    for i, (f, ln) in enumerate(rolls):
        ticks = (0, 4) if ln == 8 else (0, 3, 6, 9, 12, 15, 18)
        for j, off in enumerate(ticks):
            lv = -39 if f == W["dark"] else -35
            add(Cue(f + off, "clock_tick", "header clock rolls (tiny soft tick)", syn(lambda i=i, j=j: clock_tick(sd("ct", i, j), 2100.0 + 90 * j, 1.0)), lv - (1 if j else 0), bus=HIT))
    return C


# ================================================================ render
BED_OFFSET, EVENT_OFFSET = 8.0, 8.0
TRIM_REQ = {"main": 2.0, "hits": 3.0}   # min LU the voice stays above each event (speech band, pre-duck) on spoken words
SPEECH_BAND = (250.0, 5000.0)
TRIM_MAX = 12.0
BUS_CEIL = 10 ** (-7 / 20)
PEAK_CAP = 10 ** (-10 / 20)


def source_hash():
    h = hashlib.sha1()
    for f in ("sfx_space.py", "sfx_sleep_gen.py", "sfx_last_gen.py", "sfx_ant2_gen.py", "dsp_ant2.py", "beats_space.py"):
        h.update(open(os.path.join(HERE, f), "rb").read())
    h.update(open(beats_space.CACHE, "rb").read())
    for d in G.ASSET_DIRS:
        for f in sorted(os.listdir(d)):
            s = os.stat(os.path.join(d, f))
            h.update(f"{f}{s.st_size}{int(s.st_mtime)}".encode())
    return h.hexdigest()[:12]


def soft_clip(x, c, knee=0.6):
    k = knee * c
    a = np.abs(x)
    over = a > k
    y = x.copy()
    y[over] = np.sign(x[over]) * (k + (c - k) * np.tanh((a[over] - k) / (c - k)))
    return y


def bed_gate(a, b_, xa, xb):
    t = np.arange(N) / SR * FPS
    up = np.clip((t - (a - xa / 2)) / max(xa, 1e-6), 0, 1) if a > 0 else np.ones(N)
    dn = 1 - np.clip((t - (b_ - xb / 2)) / max(xb, 1e-6), 0, 1) if b_ < TOTAL else np.ones(N)
    if xb == 0:
        dn = (t < b_).astype(float)
    return np.sqrt(np.minimum(up, dn))


def zp(x, f, kind):
    return signal.sosfiltfilt(signal.butter(2, f, btype=kind, fs=SR, output="sos"), x, axis=-1)


def voice_trim(x, t0, vmom, vmask, bus):
    me = momentary(bp(x, *SPEECH_BAND, 2))
    i = np.round((t0 + np.arange(len(me)) * 0.01) / 0.01).astype(int)
    ok = (i >= 0) & (i < len(vmom))
    if not ok.any():
        return 0.0
    sel = ok.copy()
    sel[ok] = vmask[i[ok]] & (me[ok] > -70)
    if not sel.any():
        return 0.0
    marg = vmom[i[sel]] - me[sel]
    worst = float(np.min(marg)) if x.shape[1] < ns(1.2) else float(np.percentile(marg, 3))
    need = TRIM_REQ[bus] - worst
    return -min(need, TRIM_MAX) if need > 0 else 0.0


def fade_out():
    t = np.arange(N) / SR * FPS
    u = np.clip((t - FADE0) / (FADE1 - FADE0), 0, 1)
    return np.cos(np.pi / 2 * u)


def render(v_ref, log=print, vmom=None, vmask=None):
    C = cues()
    bus = {"main": np.zeros((2, N)), "hits": np.zeros((2, N))}
    sends = {k: np.zeros((2, N)) for k in ROOMS}
    BL = []
    for bd in beds():
        pad = 0.4
        t0 = bd.a / FPS - pad
        n = ns((bd.b - bd.a) / FPS + 2 * pad)
        y = st(bd.gen(n, rng(zlib.crc32(bd.name.encode())), t0))
        x = np.zeros((2, N))
        place(x, y, t0)
        x *= bed_gate(bd.a, bd.b, bd.fin, bd.fout)[None, :]
        if bd.auto is not None:
            x *= curve(bd.auto)[None, :]
        a0, b0 = ns(max(bd.a, 0) / FPS), ns(min(bd.b, TOTAL) / FPS)
        ref = integrated(x[:, a0:b0]) if b0 - a0 > ns(0.5) else integrated(x)
        if not np.isfinite(ref):
            ref = integrated(y)
        if not np.isfinite(ref):
            log(f"  bed {bd.name}: silent, skipped")
            continue
        x *= dbg(v_ref + bd.lvl + BED_OFFSET - ref)
        bus["main"] += x
        if bd.room and bd.send:
            sends[bd.room] += bd.send * x
        c = Cue(bd.a, f"bed_{bd.name}", f"{bd.desc} (frames {bd.a}-{bd.b})", None, bd.lvl, room=bd.room, send=bd.send, kind="bed")
        c.measured = bd.lvl
        BL.append(c)
    log(f"beds done ({len(BL)})")
    for c in C:
        x, anchor = c.gen()
        x = np.asarray(x, float)
        x = pan(x, c.p) if x.ndim == 1 else x
        t0 = c.t - anchor
        if c.cut is not None:
            k = ns(c.cut - t0)
            if 0 < k < x.shape[1]:
                x = fades(x[:, :k], 0.0, 0.03)
        if c.lpf:
            x = lp(x, c.lpf, 2)
        if c.hpf:
            x = hp(x, c.hpf, 2)
        cur = momentary_max(x)
        if np.isfinite(cur):
            x = x * dbg(v_ref + c.lvl + EVENT_OFFSET - cur)
        pk = np.abs(x).max()
        if pk > PEAK_CAP:
            c.trim = 20 * np.log10(PEAK_CAP / pk)
            x = x * (PEAK_CAP / pk)
        else:
            c.trim = 0.0
        if vmom is not None and c.vtrim:
            if c.split:
                lo_, hi_ = zp(x, 220, "lowpass"), zp(x, 5500, "highpass")
                mid = x - lo_ - hi_
                tr = voice_trim(mid, t0, vmom, vmask, c.bus)
                c.trim += tr
                x = lo_ + hi_ + mid * dbg(tr)
            else:
                tr = voice_trim(x, t0, vmom, vmask, c.bus)
                c.trim += tr
                x = x * dbg(tr)
        c.measured = momentary_max(x) - v_ref
        place(bus[c.bus], x, t0)
        if c.room and c.send > 0:
            place(sends[c.room], c.send * x, t0)
    log(f"events done ({len(C)}, {sum(1 for c in C if c.trim < 0)} auto-trimmed)")
    for k, s in sends.items():
        if np.abs(s).max() > 0:
            bus["main"] += 0.6 * convolve_st(s, make_ir(**ROOMS[k]))
    cut = fade_out()
    for k in bus:
        bus[k] = soft_clip(hp(bus[k], 25, 2), BUS_CEIL) * cut[None, :]
        bus[k] = fades(bus[k], 0.002, 0.003)
    return bus, BL + C


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:  # noqa
        pass
    import mix_space
    from dsp_ant2 import write_wav
    v = st(mix_space.load_voice())
    buses, C = render(integrated(v), print)
    os.makedirs(AUD, exist_ok=True)
    write_wav(os.path.join(AUD, "sfx.wav"), buses["main"] + buses["hits"])
    for c in sorted(C, key=lambda c: c.t):
        print(f"{c.t:7.3f}  {c.frame:5d}  {c.name:<16} {c.lvl:+4.0f} {c.trim:+5.1f}  {c.desc}")
    print(f"wrote {os.path.join(AUD, 'sfx.wav')} (dry, before ducking; run mix_space.py for the mix)")


if __name__ == "__main__":
    main()
