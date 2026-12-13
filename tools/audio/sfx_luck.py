# What If 08 "Infinite Luck" SFX (engine copied from sfx_hole.py, which stays untouched): every effect + ambience bed as a cue list.
# THE SOUND IDEA: a lucky, bright, "everything goes my way" world: every WIN of the hero gets a clean, crisp sound (coin clink, A+ slap, the
# crowd + confetti bang, cash, the dropped magnifier, five green-light ticks, the claw, the bus doors); the WINS counter ticks / dings on every
# change. THE FRIEND RULE (the user's): the friend's bad luck has NO sound at all (his F 510, phone slip 944 / 958, bike theft 1122-1172, bus doors
# closing in his face 1296-1304): nothing is placed there, and no bed carries an event there. THE SLOW-MO (863-908): the music + every bed + every
# cue are cut to digital silence (a mask), the net swish at 877 is the only sound (its own "solo" bus), then the bang at 908.
# THE LOOP: the s1 wet-street ambience is ONE bed over the whole video (0..TOTAL); its last 0.6 s cross-fade into "the sound before frame 0", so
# TOTAL -> 0 is seamless; the music is faded to nothing by the last frame.
# REAL sounds: assets/sfx_luck (ElevenLabs, made for this video), assets/sfx_inv / sfx_sleep / sfx_ten / sfx_last, copies of
# Generations ElevenLabs sounds (videos/*/audio/_el_*.wav: pencil, paper slap, suburb, office, bedroom, arcade, bus stop). Synthesized
# here only for small things (WINS ticks / dings, whooshes, a low thump, pneumatic hiss, sparkles).
#   python tools/audio/sfx_luck.py   -> videos/08-infinite-luck/audio/sfx.wav (dry) + cue printout
import hashlib
import os
import subprocess
import sys
import zlib
import numpy as np
from scipy import signal, ndimage
from dsp_ant2 import SR, ns, tt, rng, dbg, lp, hp, bp, pan, st, place, fades, make_ir, convolve_st, momentary, momentary_max, integrated, colored, smooth_noise, phase, TAU
import sfx_sleep_gen as G
import sfx_ant2_gen as G0
import beats_luck

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
_p = os.path.join(ROOT, "assets", "sfx_luck")
if _p not in G.ASSET_DIRS:
    G.ASSET_DIRS.insert(0, _p)            # (the shared generator module is only read; the list is extended in this process)

# REAL ElevenLabs takes of the Generations channel (read-only copies, decoded under their own names)
GEN = os.path.join(os.path.dirname(ROOT), "Generations", "videos")
GEN_FILES = {
    "g_pencil": "05-homework/audio/_el_pencil_writing.wav", "g_slap": "05-homework/audio/_el_paper_slap.wav",
    "g_suburb": "07-fake-sick/audio/_el_amb_suburb_morning.wav", "g_office": "07-fake-sick/audio/_el_amb_office.wav",
    "g_bedroom": "07-fake-sick/audio/_el_amb_bedroom26.wav", "g_bus": "07-fake-sick/audio/_el_bus_stop.wav",
    "g_arcade": "10-make-friends/audio/_el_amb_arcade86.wav",
    # draft 3 (new windows)
    "g_shutter": "05-homework/audio/_el_phone_shutter.wav", "g_kidsrun": "03-home-before-dark/audio/_el_kids_run_sidewalk.wav",
    "g_steps": "07-fake-sick/audio/_el_footsteps_concrete.wav", "g_chair": "07-fake-sick/audio/_el_chair_creak.wav",
}


def _reg_gen():
    for name, rel in GEN_FILES.items():
        if name in G._A:
            continue
        p = os.path.join(GEN, *rel.split("/"))
        r = subprocess.run([G.FFMPEG, "-v", "error", "-i", p, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True)
        G._A[name] = np.frombuffer(r.stdout, np.float32).reshape(-1, 2).T.astype(np.float64)


_reg_gen()

BT = beats_luck.Beats()
B = BT.B
# DRAFT 3: W / SEG / E / S18 and all the draft-2 cue frames below are OLD (v1) frames, mapped to the final video by T = toNew in c(); the events of the new
# windows are authored in NEW frames with cn(). TOTAL / DUR / N are new (2518 frames = 83.933 s).
W = BT.W_OLD
FPS = beats_luck.FPS
DUR = BT.DUR
N = ns(DUR)
AUD = beats_luck.AUD
TOTAL = BT.TOTAL
SEG = BT.SEG_OLD
E = BT.EV
T = BT.toNew
SILENCE = (T(862), T(905))       # the slow-mo (old 862-905 = new 907-950): digital silence on the main / hits buses (the net swish rides its own "solo" bus)
HERO_K, STRANGER_K = 0.92, 1.0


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


def L_(name, start=0.0, lpf=None, hpf=None, **kw):
    """a REAL loop as a bed generator (optionally low-passed / high-passed)"""
    def gen(n, r, t0):
        x = G.loop(name, n, r, start=start, **kw)
        x = lp(x, lpf, 2) if lpf else x
        return hp(x, hpf, 2) if hpf else x
    return gen


# ---------------------------------------------------------------- asset slices (anchor = a moment in the file, s)
def A(name, a, b, anchor, rate=1.0, fin=0.004, fout=0.04):
    return lambda: (G.clip(name, a, b, rate, fin, fout), (anchor - a) / rate)


def AO(name, a, b, k=0.3, rate=1.0, fin=0.004, fout=0.04):
    """a slice whose anchor is its own onset (first sample above k x the slice's peak), so hits land on the frame"""
    def gen():
        x = G.clip(name, a, b, rate, fin, fout)
        return x, G.onset(x, k)
    return gen


def K(base, nvar, k=None, rate=None, seed=0):
    return lambda: G.kenney(sd(base, k, seed), base, nvar, rate, k)


def syn(fn, anchor=0.0):
    return lambda: (fn(), anchor)


# ================================================================ small synthesized sounds
def ding(f=2093.0, dur=0.9, g=1.0, bright=1.0):
    """a clean little bell: fundamental + an inharmonic overtone, a soft attack (the WINS counter)"""
    t = tt(dur)
    y = (np.sin(TAU * f * t) + 0.35 * bright * np.sin(TAU * 2.76 * f * t) * np.exp(-t / 0.06) + 0.12 * np.sin(TAU * 5.4 * f * t) * np.exp(-t / 0.03)) * np.exp(-t / (dur / 4.0))
    return fades(st(y * np.clip(t / 0.002, 0, 1) * g), 0.001, 0.12)


def ui_tick(r, f=2600.0, g=1.0):
    """a very light mechanical-digital tick"""
    t = tt(0.03)
    y = np.sin(TAU * f * t) * np.exp(-t / 0.004) + 0.25 * hp(r.standard_normal(len(t)), 3500, 1) * np.exp(-t / 0.0012)
    return fades(st(y * g), 0.0004, 0.01)


def counter_roll(r, n_ticks, f0=1500.0, f1=3000.0, gap=2.0):
    """the WINS counter spin: a quick run of ticks that rises in pitch (stereo clip, anchor 0)"""
    out = np.zeros((2, ns(n_ticks * gap / FPS + 0.2)))
    for k in range(n_ticks):
        u = k / max(1, n_ticks - 1)
        place(out, ui_tick(r, f0 + (f1 - f0) * u ** 1.3, 0.6 + 0.5 * u), k * gap / FPS)
    return out


def light_tick(r, f):
    """a soft green-light tick: a short round pluck-bell"""
    t = tt(0.35)
    y = (np.sin(TAU * f * t) + 0.25 * np.sin(TAU * 2.0 * f * t) * np.exp(-t / 0.05)) * np.exp(-t / 0.07) * np.clip(t / 0.002, 0, 1)
    y += 0.3 * hp(r.standard_normal(len(t)), 4000, 1) * np.exp(-t / 0.002)
    return fades(st(y), 0.0006, 0.08)


def whoosh(r, dur=0.8, f0=600.0, f1=3000.0, shape=0.8):
    """a soft airy sweep from f0 to f1 (a bell-shaped level)"""
    n = ns(dur)
    t = np.arange(n) / SR
    fc = np.interp(t / dur, [0, 1], [f0, f1])
    y = G0.band_sweep(n, r, lambda T: np.interp(T, t, fc), 0.5, 0.7, 512) * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** shape
    return fades(st(y), 0.02, 0.08)


def suck(r, dur=0.4):
    """the sound is pulled out of the world: a falling low sweep + an airy exhale that ends in nothing"""
    n = ns(dur)
    t = np.arange(n) / SR
    fq = 520 * np.exp(-3.2 * t / dur)
    y = np.sin(phase(fq)) * np.exp(-t / (dur * 0.5)) + 0.5 * lp(colored(n, r, 0.5), 900, 2) * np.exp(-t / (dur * 0.4))
    return fades(st(y), 0.004, 0.08)


def pneumatic(r, dur=0.7):
    """bus doors: a pneumatic hiss with a soft mechanical knock at the start"""
    n = ns(dur)
    t = np.arange(n) / SR
    y = bp(r.standard_normal(n), 2200, 9500, 2) * (1 - np.exp(-t / 0.02)) * np.exp(-t / (dur * 0.33))
    y += lp(r.standard_normal(n), 500, 2) * np.exp(-t / 0.03) * 0.8
    return fades(st(y), 0.002, 0.1)


def swipe(r, g=1.0):
    """a thumb swipe on a phone screen: a tiny airy skid"""
    n = ns(0.12)
    return fades(st(bp(colored(n, r, 0.4), 1500, 5200, 2) * np.hanning(n) * 0.6 * g), 0.002, 0.03)


def red_wins(r):
    """the WINS counter turns red: a dull falling two-note tone"""
    out = np.zeros(ns(0.9))
    for k, f in enumerate((392.0, 311.1)):
        t = tt(0.7)
        y = (np.sin(TAU * f * t) + 0.3 * np.sin(TAU * 2 * f * t)) * np.exp(-t / 0.22) * np.clip(t / 0.004, 0, 1)
        G0.put1(out, lp(y, 2400, 1) * (0.9 if k else 1.0), k * 0.16)
    return fades(st(out), 0.002, 0.12)


# ================================================================ footsteps of the picture (the walk formulas of shotsA.tsx: cycle locked to the ground)
WALK_SPEED = 1.22


def _steps(f0, f1, dist, k):
    fs = np.arange(f0, f1 + 1)
    half = np.floor(np.array([dist(f) for f in fs]) / (WALK_SPEED * k) * 2.0)
    return [int(fs[i]) for i in range(1, len(fs)) if half[i] > half[i - 1]]


def walk_along(f0, f1, L, settle, k):
    T, ts = (f1 - f0) / 30.0, settle / 30.0
    v = L / max(1e-3, T - ts / 2)

    def dist(f):
        t = min(max(0.0, (f - f0) / 30.0), T)
        tau = t - (T - ts)
        return v * t if tau <= 0 else v * (T - ts) + v * (tau - tau * tau / (2 * ts))
    return [s for s in _steps(f0, f1, dist, k) if s < f1 - settle * 0.6]


def walk_off(f0, f1, k, acc=0.4):
    v = WALK_SPEED * k * 0.9

    def dist(f):
        t = max(0.0, (f - f0) / 30.0)
        return v * t * t / (2 * acc) if t < acc else v * (t - acc / 2)
    return _steps(f0, f1, dist, k)


S18 = (2056, 2092)


def _stranger_dist(f):
    L = float(np.hypot(0.1, 4.2))
    T, ts = (S18[1] - S18[0]) / 30.0, 0.4
    v = L / (T - ts / 2)
    t = min(max(0.0, (f - S18[0]) / 30.0), T)
    tau = t - (T - ts)
    return v * t if tau <= 0 else v * (T - ts) + v * (tau - tau * tau / (2 * ts))


# ================================================================ the seamless loop bed: the wet street over the WHOLE video
STREET_START = 1.0            # s into the loop file at frame 0
XW = 0.6                      # s: the last XW seconds cross-fade into "the sound before frame 0"


def street_gen(n, r, t0):
    """z(S0 + t) for the whole video; in the last XW s an equal-power cross-fade to z(S0 + t - DUR), so at t = DUR the signal equals z(S0) = frame 0"""
    G.loop("amb_wet_night_street", 1, r, xfade=1.2, start=0.0)       # (primes the loop cache)
    zz = G._L[("amb_wet_night_street", 0.0, None, 1.2, None)]
    Lz = zz.shape[1]
    idx = np.arange(n)
    s0 = ns(STREET_START + t0)
    a = zz[:, (s0 + idx) % Lz]
    t = t0 + idx / SR
    b = zz[:, (s0 + idx - ns(DUR)) % Lz]
    w = np.clip((t - (DUR - XW)) / XW, 0.0, 1.0)
    return a * np.cos(w * np.pi / 2)[None, :] + b * np.sin(w * np.pi / 2)[None, :]


def rain_gen(n, r, t0):
    """the downpour; under the right half of the split screen (s17) the left channel is lowered (the coin side stays dry)"""
    x = G.loop("rain_downpour_street", n, r, start=2.0, xfade=1.5).copy()
    f = (t0 + np.arange(n) / SR) * FPS
    s17, s18 = BT.SEG["s17"], BT.SEG["s18"]
    left = np.interp(f, [s17, s17 + 8, s18 - 14, s18 - 4], [1.0, 0.42, 0.42, 1.0])
    x[0] *= left
    x[1] *= 1.0 + 0.2 * (1 - left)
    return x



def cheer_swell(r, dur=2.0, peak=1.0, a0=2.5):
    """a crowd cheer that swells to a peak and falls again (a slice of the REAL crowd_erupts.mp3 under a bell envelope; anchor 0 = the start)"""
    x = G.clip("crowd_erupts", a0, a0 + dur, 1.0, 0.0, 0.0)
    n = x.shape[1]
    t = np.arange(n) / SR
    up = np.sin(0.5 * np.pi * np.clip(t / peak, 0, 1)) ** 1.6
    dn = np.cos(0.5 * np.pi * np.clip((t - peak) / max(dur - peak, 1e-3), 0, 1)) ** 1.6
    return fades(x * np.where(t < peak, up, dn)[None, :], 0.01, 0.05)


def power_off_tick(r):
    """the phone screen goes dark: a tiny falling tick (very quiet)"""
    t = tt(0.12)
    y = np.sin(phase(1500 * np.exp(-t / 0.05))) * np.exp(-t / 0.03) * np.clip(t / 0.002, 0, 1)
    return fades(st(y * 0.6), 0.001, 0.04)


# ================================================================ room IRs
ROOMS = {
    "small": dict(rt60=0.35, seed=91, pre=0.004, hf=0.9, early=[(0.006, 0.3, -0.5), (0.011, 0.25, 0.5)]),
    "street": dict(rt60=1.0, seed=92, pre=0.012, hf=0.8, early=[(0.02, 0.2, -0.5), (0.035, 0.18, 0.5)]),
}


# ================================================================ the coin's magic shimmer (a seamless whole-video bed, like the street)
SHIMMER_START = 0.7


def shimmer_gen(n, r, t0):
    """z(S0 + t) of the ElevenLabs coin shimmer (a seamless loop of the file); in the last XW s an equal-power cross-fade to z(S0 + t - DUR), so TOTAL -> 0 is seamless"""
    G.loop("coin_magic_shimmer", 1, r, xfade=1.0, start=0.0)
    zz = G._L[("coin_magic_shimmer", 0.0, None, 1.0, None)]
    Lz = zz.shape[1]
    idx = np.arange(n)
    s0 = ns(SHIMMER_START + t0)
    a = zz[:, (s0 + idx) % Lz]
    t = t0 + idx / SR
    b = zz[:, (s0 + idx - ns(DUR)) % Lz]
    w = np.clip((t - (DUR - XW)) / XW, 0.0, 1.0)
    return a * np.cos(w * np.pi / 2)[None, :] + b * np.sin(w * np.pi / 2)[None, :]


# ================================================================ beds (NEW frames; old-frame knots go through T)
def beds():
    s = SEG
    return [
        Bed("street", 0, TOTAL, street_gen, -28, 0, 0, auto=autof([
            (0, 1.0), (236, 1.0), (250, 0.0), (T(1684), 0.0), (T(1698), 1.0), (T(1804), 1.0), (T(1817), 0.0), (T(2040), 0.0), (T(2053), 1.0), (TOTAL, 1.0)]),
            desc="REAL amb_wet_night_street.mp3 (ElevenLabs): the quiet wet night street of s1 / s2, s15 and s18: ONE bed over the whole video whose end cross-fades into frame 0 (seamless loop)"),
        Bed("coin_shimmer", 0, TOTAL, shimmer_gen, -25, 0, 0, auto=autof([
            (0, 1.0), (60, 1.0), (136, 0.95), (150, 0.5), (225, 0.5), (232, 0.8), (249, 0.55), (262, 0.0),
            (1892, 0.0), (1908, 0.22), (2044, 0.22), (2050, 0.3), (2075, 0.4), (2102, 0.62), (2132, 0.62), (2150, 0.2), (2163, 0.05), (2395, 0.05), (2413, 0.2), (TOTAL - 30, 0.75), (TOTAL, 1.0)]),
            desc="REAL coin_magic_shimmer.mp3 (ElevenLabs, 6 s): the coin's soft game-pickup shimmer, wherever the coin is in view: strongest in the hook (0-136), quieter in the walk and the hand (136-262), "
                 "on the nightstand (1908-2050), loudest on the close-up of the put-back (2102-2132), almost gone in the rain, swelling back to the level of frame 0 over the loop shot (the end = the start)"),
        Bed("class", T(s["s3"]), 644, L_("exam_hall_loop", 3.0), -29, 6, 10, auto=autof([(250, 0.9), (478, 1.0), (530, 0.8), (600, 0.75), (632, 0.6), (642, 0.0)]),
            desc="REAL exam_hall_loop.mp3: the quiet test hall, pencils and breath (s3-s5, carried through the A+ window 591-636)"),
        Bed("arena_crowd", 630, T(858), L_("arena_crowd_loop", 2.0, lpf=7000), -25, 6, 6, auto=autof([
            (630, 0.0), (640, 1.0), (T(700), 1.0), (T(738), 1.3), (T(752), 0.55), (T(762), 0.16), (T(800), 0.1), (T(836), 0.05), (T(850), 0.0)]),
            desc="REAL arena_crowd_loop.mp3: thousands of people (s6), swelling when the spotlight lands, then sinking to a hush"),
        Bed("arena_hush", T(746), T(858), L_("arena_hush", 0.0, xfade=0.7), -28, 14, 8, auto=autof([(T(746), 0.0), (T(770), 1.0), (T(826), 1.0), (T(850), 0.0)]),
            desc="REAL arena_hush.mp3 (ElevenLabs): the crowd holds its breath while he throws (s7); sucked out just before the slow-mo"),
        Bed("crowd_after", T(908), 1144, L_("arena_crowd_loop", 9.0), -24, 3, 10, auto=autof([
            (T(908), 1.0), (T(950), 0.75), (1030, 0.5), (1066, 0.55), (1100, 0.72), (1126, 0.4), (1144, 0.0)]),
            desc="REAL arena_crowd_loop.mp3: the cheering crowd for the car (s9) that thins out, and swells again in the celebration window (1041-1131)"),
        Bed("suburb", T(s["s10"]), T(1114), L_("g_suburb", 4.0), -31, 10, 8, auto=autof([(T(996), 0.0), (T(1006), 1.0), (T(1106), 1.0), (T(1114), 0.0)]),
            desc="REAL _el_amb_suburb_morning (Generations 07): the daytime street of the garage sale"),
        Bed("workshop", T(1110), T(1172), L_("g_office", 3.0, lpf=2600), -32, 8, 6, desc="REAL _el_amb_office (Generations 07), low-passed: the appraiser's quiet workshop, carried through the case window (1307-1427)"),
        Bed("traffic", T(s["s11"]), T(1236), L_("city_traffic_loop", 5.0), -29, 3, 8, auto=autof([(T(1172), 0.9), (T(1222), 0.9), (T(1236), 0.0)]),
            desc="REAL city_traffic_loop.mp3: the street of the green lights (s11a)"),
        Bed("arcade", T(1216), T(1272), L_("g_arcade", 6.0), -32, 6, 8, auto=autof([(T(1216), 0.0), (T(1226), 1.0), (T(1262), 1.0), (T(1272), 0.0)]),
            desc="REAL _el_amb_arcade86 (Generations 10): the claw-machine arcade (s11b)"),
        Bed("bus_stop", T(1258), 1640, L_("g_bus", 2.5, a=2.5, b=8.0, xfade=0.8), -34, 6, 6, auto=autof([(T(1258), 0.0), (T(1272), 1.0), (T(1294), 0.8), (1561, 0.8), (1600, 0.3), (1632, 0.0)]),
            desc="REAL _el_bus_stop (Generations 07), the idling part only (no door sounds): the bus stop (s11c), thinning as the bus pulls away (1561-1635)"),
        Bed("bedroom", T(s["s12"]), T(1700), L_("g_bedroom", 5.0, lpf=5000), -34, 10, 10, auto=autof([
            (T(1306), 0.0), (T(1320), 1.0), (T(1417), 1.0), (T(1436), 0.55), (T(1690), 0.45), (T(1700), 0.0)]),
            desc="REAL _el_amb_bedroom26 (Generations 07): the evening bedroom (s12, through the photos window), thinner and colder through the photos and the turn (s13-s14)"),
        Bed("rain", T(1804), T(2058), rain_gen, -23, 0, 6, auto=autof([(T(1804), 0.0), (T(1817), 1.0), (T(1925), 1.0), (T(2040), 1.0), (T(2056), 0.0)]),
            desc="REAL rain_downpour_street.mp3 (ElevenLabs): the downpour (s16) through the split screen (s17); gone before s18 (the quiet wet street)"),
    ]


# ================================================================ cues
def cues():
    C = []
    HIT, SOLO = "hits", "solo"

    def c(f, name, desc, gen, lvl, **kw):
        """a draft-2 event: f is an OLD (v1) frame, moved to the final video by T"""
        C.append(Cue(T(f), name, desc, gen, lvl, **kw))

    def cn(f, name, desc, gen, lvl, **kw):
        """a draft-3 event: f is a NEW (final video) frame"""
        C.append(Cue(f, name, desc, gen, lvl, **kw))
    hit = lambda a=1.5, rate=1.0: A("title_whoosh_hit", 0.0, a, 0.3, rate)
    r_ = lambda *k: sd(*k)

    # ---------------------------------------------------------------- the WINS counter (the hero's wins: a light tick / coin ding on every change)
    c(SEG["s2"] + 20, "wins_on", "the WINS: 0 counter pops into the corner (synth tick)", syn(lambda: ui_tick(r_("wo"), 2200.0, 1.2)), -25, bus=HIT)
    for k, (f, fq) in enumerate(((W["hundred"] + 6, 1760.0), (W["brand"], 2093.0), (W["million"], 2637.0))):
        c(f, "wins_ding", f"WINS {k + 1}: a clean coin ding (synth)", syn(lambda fq=fq: ding(fq, 0.9, 1.0)), -17, bus=HIT)
        c(f, "wins_tick", "...and the tick of the digit", syn(lambda k=k: ui_tick(r_("wt", k), 3000.0, 1.0)), -22, bus=HIT)
    c(W["guess"], "wins_roll", "WINS spins up to 1,000: a rising run of ticks (synth)", syn(lambda: counter_roll(r_("wr"), 13, 1400.0, 3200.0, 2.0)), -25, bus=HIT)
    c(W["guess"] + 26, "wins_1000", "WINS lands on 1,000: a bright double ding (synth)", syn(lambda: ding(2093.0, 1.3, 1.0) + 0.8 * ding(3136.0, 1.3, 1.0)), -15, bus=HIT)
    c(W["free"], "wins_red", "the WINS counter turns red: a dull falling two-note tone (synth)", syn(lambda: red_wins(r_("rw"))), -25, bus=HIT, lpf=2400)

    # ---------------------------------------------------------------- titles
    c(W["infinite"] - 3, "title_luck", '"INFINITE LUCK?" lands (REAL title_whoosh_hit.mp3, bright)', hit(1.4, 1.1), -27, bus=HIT)
    c(W["or"] - 4, "title_coin_friend", '"COIN or FRIEND?" lands (REAL title_whoosh_hit.mp3)', hit(1.4, 1.0), -27, bus=HIT)

    # ---------------------------------------------------------------- s1 / s2 the coin
    c(34, "coin_glint", "the old coin glints on the wet asphalt: a tiny twinkle (synth)", syn(lambda: G.sparkle(r_("cg"), (3136.0, 4186.0), 0.09, 0.4)), -34, p=0.15, room="street", send=0.4)
    c(104, "coin_glint2", "...a second, fainter glint", syn(lambda: G.sparkle(r_("cg2"), (2637.0, 3520.0), 0.08, 0.35)), -37, p=-0.2, room="street", send=0.4)
    for k, f in enumerate(walk_along(SEG["s2"], 196, 4.3, 12, HERO_K)):
        c(f, "hero_step", "his steps on the wet pavement (REAL Kenney concrete footsteps, soft)", lambda k=k: G.kstep(r_("hs", k), "concrete", 0.6, 0.95 + 0.04 * (k % 3)), -35, lpf=3200)
    c(E["coin_pick"] - 8, "pick_cloth", "his hand reaches down: a soft cloth rustle (REAL Kenney cloth)", K("cloth", 4, k=1, rate=0.9), -33, lpf=3000)
    c(E["coin_pick"], "coin_clink", "THE COIN is picked up: a bright clink (REAL coin_clink.mp3)", AO("coin_clink", 0.0, 1.4, 0.3, fout=0.3), -10, bus=HIT)
    c(E["coin_pick"] + 1, "coin_ring", "...the little ring of luck (synth sparkle)", syn(lambda: G.sparkle(r_("cr"), (2093.0, 3136.0, 4186.0), 0.06, 0.6)), -25, p=0.1, room="street", send=0.4)

    # ---------------------------------------------------------------- s3-s5 the test (the friend's F at 510 stays silent)
    c(E["scribble0"], "pencil_fill", "the bubbles are filled in at speed: pencil scribbles (REAL _el_pencil_writing, Generations 05)", A("g_pencil", 1.9, 3.15, 1.9, 1.0, 0.03, 0.12), -22, lpf=6500)
    c(E["scribble0"] + 4, "pencil_fill2", "...a second layer, faster", A("g_pencil", 5.0, 6.0, 5.0, 1.12, 0.03, 0.12), -27, p=-0.2, lpf=6500)
    c(E["slap"], "aplus_slap", "the A+ sheet slaps down on the desk (REAL _el_paper_slap, Generations 05)", AO("g_slap", 0.3, 1.1, 0.45, fout=0.2), -11, bus=HIT)

    # ---------------------------------------------------------------- s6-s9 the arena (the phone slip at 944 / 958 stays silent)
    for k, f in enumerate((702, 717, 729)):
        c(f, "spot_sweep", "the spotlight beam sweeps over the stands (synth air)", syn(lambda k=k: whoosh(r_("ss", k), 0.7, 500.0 + 200 * k, 2600.0), 0.3), -30, p=0.5 * (-1) ** k)
    c(E["spot"], "spot_thump", "THE SPOTLIGHT lands on him: a big stage-light thump (synth low hit)", syn(lambda: G0.low_hit(r_("sp"), 46.0, 1.0, 1.6)), -14, bus=HIT)
    c(E["spot"], "spot_clunk", "...the lamp's metal clunk (REAL Kenney metal plate)", K("impactPlate_medium", 5, k=2, rate=0.7), -19, bus=HIT, lpf=4000)
    c(770, "court_steps", "he walks out onto the court: sneaker squeaks far away (REAL court_sneakers.mp3, quiet)", A("court_sneakers", 3.0, 5.0, 3.0, 1.0, 0.05, 0.3), -33, lpf=4500)
    c(E["ball_leave"], "suck_out", "the ball leaves his hands: every sound is pulled out of the world (synth falling sweep)", syn(lambda: suck(r_("su"), 0.4)), -22, bus=HIT)
    c(E["swish"], "net_swish", "SWISH: the ball goes through the net: the ONLY sound in the slow-mo (REAL net_swish.mp3)", AO("net_swish", 0.15, 2.0, 0.35, fout=0.5), -6, bus=SOLO)
    c(E["bang"], "crowd_bang", "THE BANG: the crowd erupts (REAL crowd_erupts.mp3, the eruption)", A("crowd_erupts", 1.0, 6.8, 1.45, 1.0, 0.005, 1.4), -14, bus=HIT)
    c(E["bang"], "confetti", "...with the confetti cannons and cheer (REAL confetti_cheer.mp3)", AO("confetti_cheer", 0.0, 3.0, 0.3, fout=0.5), -13.5, bus=HIT)
    c(E["bang"], "bang_body", "...the low boom under it (synth)", syn(lambda: G0.low_hit(r_("bb"), 52.0, 1.0, 1.4)), -16, bus=HIT)

    # ---------------------------------------------------------------- s10 garage sale + workshop (the bike theft 1122-1172 stays silent)
    c(E["bill"], "bill_handover", "he hands over the crumpled five (REAL paper_rustle.mp3)", A("paper_rustle", 0.0, 1.2, 0.3, 1.05, 0.01, 0.2), -24)
    c(E["cashbox"], "cashbox_latch", "the cash box snaps open (REAL Kenney metal latch)", AO("k_metalLatch", 0.0, 0.26, 0.3), -20, bus=HIT)
    c(E["cashbox"] + 3, "cashbox_coins", "...coins in the tray (REAL Kenney coins)", AO("k_handleCoins", 0.0, 0.85, 0.3, fout=0.1), -24)
    c(E["painting"], "painting_lift", "the dusty painting is lifted: a wooden scrape (REAL Kenney wood)", K("impactWood_light", 5, k=1, rate=0.8), -26, lpf=3500)
    c(E["painting"] + 2, "painting_dust", "...and cloth (REAL Kenney cloth)", K("cloth", 4, k=2, rate=0.8), -30, lpf=3000)
    c(E["magn_drop"], "magn_slip", "the magnifier slips from the white glove: a tiny glass tick", K("impactGlass_light", 3, k=0, rate=1.3), -33, lpf=7000)
    c(E["magn_table"], "magn_table", "THE MAGNIFIER hits the table (REAL magnifier_drop.mp3)", AO("magnifier_drop", 0.0, 1.4, 0.4, fout=0.25), -16, bus=HIT)
    c(E["magn_floor"], "magn_floor", "...and bounces to the floor (REAL magnifier_drop.mp3, lower + softer)", AO("magnifier_drop", 0.0, 1.0, 0.4, rate=0.8, fout=0.25), -23, bus=HIT)
    c(E["magn_floor"], "magn_floor_tink", "...a last small glass tink (REAL Kenney glass)", K("impactGlass_light", 3, k=1, rate=0.85), -29, lpf=6500)

    # ---------------------------------------------------------------- s11 the montage (the bus doors in his face 1296-1304 stay silent)
    for k, f in enumerate(E["ticks"]):
        fq = (1046.5, 1174.7, 1318.5, 1568.0, 1760.0)[k]
        c(f, "green_tick", f"traffic light {k + 1} turns green: a light round tick (synth)", syn(lambda fq=fq, k=k: light_tick(r_("gt", k), fq)), -20, bus=HIT, p=0.25 * (k - 2) / 2)
    c(E["claw0"], "claw_motor", "the claw rides over the toys (REAL claw_machine.mp3, the motor)", A("claw_machine", 0.0, 1.1, 0.0, 1.0, 0.03, 0.4), -22, lpf=6000)
    c(E["claw_grab"], "claw_grab", "the claw grabs: a metal clunk (REAL Kenney metal)", K("impactMetal_light", 5, k=1, rate=0.9), -20, bus=HIT)
    c(E["claw_grab"] + 1, "claw_grab2", "...and its tiny spring (REAL Kenney metal click)", AO("k_metalClick", 0.0, 0.2, 0.3), -24)
    c(E["claw_drop"], "claw_drop", "the claw opens, the toy falls: a soft plush thud (REAL Kenney soft impact)", K("impactSoft_heavy", 5, k=2, rate=0.95), -21, bus=HIT)
    c(E["toy_out"], "toy_out", "the toy tumbles into the tray (REAL Kenney soft impact)", K("impactSoft_medium", 3, k=1, rate=0.9), -22)
    c(E["toy_out"] + 2, "toy_win", "a little prize jingle (synth sparkle)", syn(lambda: G.sparkle(r_("tw"), (1568.0, 2093.0, 2637.0, 3136.0), 0.06, 0.7)), -23, p=-0.2, room="small", send=0.3)
    c(E["bus0"] - 9, "bus_arrive", "the bus pulls up and brakes (REAL _el_bus_stop, Generations 07: the arrival)", A("g_bus", 1.2, 2.6, 1.5, 1.0, 0.05, 0.5), -27, lpf=5000)
    c(E["bus0"], "bus_doors", "the bus doors fold open right in front of him: a pneumatic hiss (synth)", syn(lambda: pneumatic(r_("bd"), 0.75)), -22, bus=HIT)
    c(E["bus0"] + 2, "bus_doors_knock", "...with a soft mechanical clunk (REAL Kenney metal)", K("impactMetal_medium", 5, k=0, rate=0.8), -26, lpf=2400)

    # ---------------------------------------------------------------- s12 the photos: the swipes are in the draft-3 block below (new frames)

    # ---------------------------------------------------------------- s15 the coin goes back
    c(1704, "put_cloth", "he crouches to the street: cloth (REAL Kenney cloth)", K("cloth", 4, k=0, rate=0.85), -34, lpf=2800)
    c(E["coin_back"], "coin_back", "he puts the coin back: a soft clink (REAL coin_clink.mp3, low-passed, a touch slower)", AO("coin_clink", 0.0, 1.4, 0.3, rate=0.92, fout=0.3), -19, lpf=4200, room="street", send=0.3)
    for k, f in enumerate(walk_off(W["walk"] - 1, SEG["s16"], HERO_K)):
        c(f, "away_step", "he walks away, not looking back (REAL Kenney concrete footsteps)", lambda k=k: G.kstep(r_("as", k), "concrete", 0.55, 0.95), -33 - 2 * k, lpf=3000)

    # ---------------------------------------------------------------- s16 the downpour, the pigeon, the laugh
    for k, f in enumerate(walk_along(SEG["s16"] - 6, 1824, 1.45, 12, HERO_K)):
        c(f, "rain_step", "he steps through the first puddles (REAL Kenney concrete footsteps, wet)", lambda k=k: G.kstep(r_("rs", k), "concrete", 0.7, 0.9), -33, lpf=2800)
    c(E["wings0"], "pigeon_wings", "the pigeon swoops in: wing flaps (REAL pigeons_coo_takeoff.mp3, the wing part)", A("pigeons_coo_takeoff", 4.55, 5.1, 4.6, 1.0, 0.02, 0.15), -23, p=0.2)
    c(E["land"], "pigeon_land", "it lands on his head: a tiny soft thud (REAL Kenney soft impact)", K("impactSoft_medium", 3, k=0, rate=1.2), -27, lpf=2500)
    c(E["land"] + 6, "pigeon_coo", "...and coos (REAL pigeon_coo.mp3)", A("pigeon_coo", 0.85, 1.7, 0.9, 1.0, 0.04, 0.2), -26, p=0.15)
    c(E["laugh0"], "laugh", "he cracks up in the rain (REAL boys_laugh_rain.mp3)", A("boys_laugh_rain", 0.0, 3.0, 0.3, 1.0, 0.03, 0.4), -21)
    c(E["flyoff"], "pigeon_fly", "the pigeon flies off: wing flaps (REAL pigeons_coo_takeoff.mp3)", A("pigeons_coo_takeoff", 4.65, 5.7, 4.7, 1.0, 0.02, 0.3), -22, p=0.35)

    # ---------------------------------------------------------------- s17 the split screen
    for k, f in enumerate((1927, 1952, 1989, 2026)):
        c(f, "coin_shine", "the golden coin on the left half sparkles (synth)", syn(lambda k=k: G.sparkle(r_("cs", k), (2637.0, 3520.0, 4699.0)[: 2 + k % 2], 0.08, 0.5)), -31 - (k % 2), p=-0.8, room="street", send=0.3)
    c(1938, "laugh_split", "the two friends are still laughing under the rain, on the right half (REAL boys_laugh_rain.mp3)", A("boys_laugh_rain", 1.3, 3.0, 1.4, 0.97, 0.05, 0.4), -26, p=0.6)
    c(1995, "laugh_split2", "...and again (REAL boys_laugh_rain.mp3)", A("boys_laugh_rain", 0.2, 1.4, 0.3, 1.04, 0.05, 0.4), -28, p=0.6)

    # ---------------------------------------------------------------- s18 the loop: a stranger's sneakers stop by the coin
    for k, f in enumerate(_steps(S18[0], S18[1], _stranger_dist, STRANGER_K)):
        if f < S18[1] - 3:
            c(f, "stranger_step", "a stranger's sneakers on the wet street (REAL Kenney concrete footsteps)", lambda k=k: G.kstep(r_("st", k), "concrete", 0.55, 1.0 + 0.03 * (k % 3)), -34 + 0.6 * k, lpf=3200)
    c(2108, "stranger_reach", "his hand reaches down to the coin: cloth (REAL Kenney cloth)", K("cloth", 4, k=3, rate=0.95), -35, lpf=2800)

    # ================================================================ DRAFT 3: the new windows + new foley (NEW frames, cn()); the friend's failures stay quiet and unaccented
    # ---------------------------------------------------------------- s5 foley (teacher, sheet, glasses, the hero grabs the sheet, a chuckle, the fist + the chair)
    for k, f in enumerate((478, 483, 488)):
        cn(f, "teacher_step", "the teacher walks over to the desk (REAL Kenney wooden footsteps, soft)", lambda k=k: G.kstep(r_("tt", k), "wood", 0.7, 0.95 + 0.03 * k), -34, lpf=3000, p=-0.25)
    cn(500, "sheet_take", "the teacher takes the sheet: paper (REAL paper_rustle.mp3)", A("paper_rustle", 0.0, 0.9, 0.15, 1.0, 0.01, 0.2), -29, p=-0.2)
    cn(531, "glasses", "he adjusts his glasses: a tiny click (REAL glasses_fold.mp3)", AO("glasses_fold", 0.0, 0.5, 0.3, fout=0.1), -31, p=-0.2)
    cn(550, "sheet_put", "he lays the sheet down: paper (REAL paper_rustle.mp3)", A("paper_rustle", 0.1, 0.9, 0.3, 0.95, 0.01, 0.2), -31, p=-0.2)
    cn(555, "hero_grab", "the hero grabs the sheet: paper (REAL paper_rustle.mp3)", A("paper_rustle", 0.0, 0.9, 0.15, 1.12, 0.01, 0.2), -30, p=0.2)
    for k, f in enumerate((560, 571, 582)):
        cn(f, "teacher_scratch", "the teacher scratches the back of his head: a dry cloth rub (REAL Kenney cloth)", K("cloth", 4, k=k, rate=1.35), -38, lpf=3500, p=-0.3)
    cn(605, "chuckle", "a chuckle in the A+ window (REAL man_laugh.mp3, one short ha-ha)", A("man_laugh", 0.1, 0.75, 0.25, 1.05, 0.01, 0.25), -27, lpf=5000)
    cn(619, "fist_whoosh", "the fist swings up: a short whoosh (synth air)", syn(lambda: whoosh(r_("fw"), 0.3, 700.0, 2800.0), 0.12), -28, p=0.2)
    cn(623, "chair_creak", "the chair creaks under him (REAL _el_chair_creak, Generations 07)", AO("g_chair", 0.0, 1.0, 0.3, fout=0.15), -28, p=0.2)

    # ---------------------------------------------------------------- s9 the car (953-1041) and the celebration window (1041-1131)
    cn(958, "car_shine", "the new car shines: a bright rising shimmer sweep (synth air)", syn(lambda: whoosh(r_("cs1"), 0.75, 1800.0, 7000.0, 1.2), 0.0), -29, p=-0.3)
    cn(978, "car_ting", "a glint on the paint: 'ting' (synth bell)", syn(lambda: ding(2637.0, 0.7, 0.8)), -27, p=-0.2)
    cn(993, "car_ting2", "a second glint: 'ting' (synth bell)", syn(lambda: ding(3136.0, 0.7, 0.7)), -28, p=0.25)
    for k, f in enumerate((977, 989, 1001, 1013)):
        cn(f, "hero_step_car", "he walks up to the car (REAL Kenney concrete footsteps)", lambda k=k: G.kstep(r_("hc", k), "concrete", 0.6, 0.95 + 0.03 * (k % 3)), -34, lpf=3200, p=-0.1)
    for k, f in enumerate((1011, 1023, 1035, 1047)):
        cn(f, "player2_step", "the second player walks over (REAL Kenney concrete footsteps)", lambda k=k: G.kstep(r_("p2", k), "concrete", 0.5, 1.0 + 0.03 * (k % 2)), -36, lpf=3000, p=0.4)
    for k, f in enumerate((1021, 1034, 1047, 1057)):
        cn(f, "back_pat", "a friendly slap on the back: a soft thump + cloth (REAL Kenney soft impact)", K("impactSoft_medium", 3, k=k % 3, rate=1.1), -27, lpf=2600, p=-0.15 + 0.1 * k)
    PHOTOG = (1078, 1094, 1105, 1116, 1126)
    bg = [f for f in (957, 964, 972, 983, 996, 1004, 1015, 1026, 1038, 1049, 1061, 1070, 1084, 1089, 1099, 1111, 1121) if all(abs(f - q) > 3 for q in PHOTOG)]
    for k, f in enumerate(bg):
        v = k % 2
        cn(f, "phone_shutter_bg", "a phone camera clicks in the crowd, far away (REAL _el_phone_shutter, Generations 05)", A("g_shutter", 0.03 + 0.13 * v, 0.16 + 0.16 * v, 0.07 + 0.13 * v, 1.0, 0.002, 0.03), -38 + (k % 3), lpf=6500, p=0.6 * (((k * 37) % 11) / 5.0 - 1.0))
    cn(1043, "confetti_pop", "THE CONFETTI CANNON pops over the car (REAL confetti_cheer.mp3, the pop)", AO("confetti_cheer", 0.0, 2.4, 0.3, fout=0.6), -16, bus=HIT)
    cn(1043, "confetti_body", "...a low pop under it (synth)", syn(lambda: G0.low_hit(r_("cb"), 60.0, 1.0, 0.9)), -24, bus=HIT)
    cn(1057, "car_glint_sweep", "the car's glint runs along the paint (synth air)", syn(lambda: whoosh(r_("cs2"), 0.7, 2200.0, 7500.0, 1.2), 0.0), -29, p=0.3)
    cn(1066, "high_five", "the high five: a clean smack (REAL high_five.mp3)", AO("high_five", 0.0, 1.0, 0.4, fout=0.2), -17, bus=HIT)
    cn(1069, "cheer_swell", "the fan jumps and shouts, the crowd wave peaks at ~1100 (REAL crowd_erupts.mp3 under a swell)", syn(lambda: cheer_swell(r_("ch"), 2.0, 1.0)), -21, bus=HIT)
    cn(1075, "car_ting3", "a glint on the paint: 'ting' (synth bell)", syn(lambda: ding(3520.0, 0.8, 0.8)), -27, p=0.1)
    cn(1092, "hand_whoosh", "the raised hand sweeps up: a whoosh (synth air)", syn(lambda: whoosh(r_("hw"), 0.5, 600.0, 2600.0), 0.0), -29, p=-0.3)
    for k, f in enumerate(PHOTOG):
        v = k % 2
        cn(f, "photog_shutter", "the photographer's shutter + flash (REAL _el_phone_shutter, Generations 05)", A("g_shutter", 0.03 + 0.13 * v, 0.16 + 0.16 * v, 0.07 + 0.13 * v, 1.0, 0.002, 0.04), -30, p=0.3 * (-1) ** k)
    cn(1122, "car_ting4", "the last glint: 'ting' (synth bell)", syn(lambda: ding(3136.0, 1.0, 0.9)), -26, p=0.2)

    # ---------------------------------------------------------------- s10 the garage sale (steps, pocket, till; the bill / cash box / painting cues above are the draft-2 ones)
    cn(1131, "sale_steps", "his sneakers on the concrete outside the garage sale (REAL _el_footsteps_concrete, Generations 07)", A("g_steps", 0.15, 2.5, 0.2, 1.0, 0.02, 0.3), -32, lpf=4500)
    cn(1200, "pocket", "he digs in his pocket: cloth (REAL Kenney cloth)", K("cloth", 4, k=0, rate=1.0), -34, lpf=3200, p=0.15)
    cn(1230, "bill_in_till", "the bill goes into the cash box: paper (REAL paper_rustle.mp3)", A("paper_rustle", 0.2, 0.9, 0.3, 1.05, 0.01, 0.2), -32, p=-0.1)
    for k, f in enumerate((1238, 1250, 1262, 1274, 1286)):
        cn(f, "sale_leave", "he walks off to the workshop (REAL Kenney concrete footsteps)", lambda k=k: G.kstep(r_("sl", k), "concrete", 0.55, 0.97), -34 - k, lpf=3000, p=0.1)

    # ---------------------------------------------------------------- the case window (1307-1427): the appraiser opens a case of money
    cn(1315, "appraiser_lean", "the appraiser leans in: a cloth rustle (REAL Kenney cloth)", K("cloth", 4, k=1, rate=0.8), -33, lpf=2800, p=0.2)
    cn(1324, "pen_pick", "he picks up a pen: a tiny plastic tick (REAL Kenney generic impact)", K("impactGeneric_light", 3, k=0, rate=1.4), -34, lpf=6000, p=0.25)
    cn(1338, "case_thump", "THE CASE drops on the table: a heavy thump (REAL cash_bag_thuds.mp3, the heavy hit)", A("cash_bag_thuds", 1.45, 2.2, 1.58, 0.85, 0.005, 0.25), -16, bus=HIT)
    cn(1338, "case_thump2", "...with a wooden knock under it (REAL Kenney wood)", K("impactWood_medium", 5, k=2, rate=0.8), -24, lpf=3500, bus=HIT)
    cn(1342, "latch1", "the first latch snaps (REAL Kenney metal latch)", AO("k_metalLatch", 0.0, 0.26, 0.3), -19, bus=HIT, p=-0.15)
    cn(1346, "latch2", "the second latch snaps (REAL Kenney metal click)", AO("k_metalClick", 0.0, 0.2, 0.3), -21, bus=HIT, p=0.15)
    cn(1350, "lid_creak", "the lid creaks open (REAL Kenney creak)", K("creak", 3, k=1, rate=0.9), -29, lpf=4000, cut=1363 / FPS)
    cn(1356, "burst_whoosh", "the money bursts out: a whoosh (synth air)", syn(lambda: whoosh(r_("bw"), 0.45, 500.0, 5500.0, 0.6), 0.1), -22, bus=HIT)
    cn(1357, "cash_burst", "THE CASH SPILLS OUT: the burst of bills (REAL case_cash_spill.mp3, ElevenLabs)", A("case_cash_spill", 2.15, 4.0, 2.3, 1.0, 0.005, 0.7), -17, bus=HIT)
    cn(1358, "paper_flurry", "...a flurry of paper (REAL banknotes_rustle.mp3)", A("banknotes_rustle", 0.2, 2.8, 0.4, 1.0, 0.02, 0.9), -24, p=0.15)
    for k, (f, nm_) in enumerate(((1362, "impactSoft_medium"), (1368, "impactWood_light"), (1376, "impactSoft_medium"))):
        cn(f, "bundle_thud", "a bundle of cash lands on the table / floor (REAL Kenney impact)", K(nm_, 5 if "Wood" in nm_ else 3, k=k % 3, rate=0.9), -27, lpf=3200, p=-0.3 + 0.3 * k, bus=HIT)
    cn(1380, "bills_fall", "the bills flutter and land (REAL banknotes_rustle.mp3, softer)", A("banknotes_rustle", 1.5, 4.0, 1.5, 0.9, 0.03, 1.2), -31, p=-0.2)
    cn(1377, "hero_gasp", "the hero's gasp (a soft synth inhale; implied, not a voice)", syn(lambda: G.inhale(r_("hg"), 0.4, 1.0)), -30, p=0.2)
    for k, f in enumerate((1381, 1387)):
        cn(f, "hero_back_step", "he shuffles a step back: a soft scuff (REAL Kenney wooden footstep)", lambda k=k: G.kstep(r_("hb", k), "wood", 0.5, 0.92), -35, lpf=2600, p=0.2)
    cn(1379, "appraiser_laugh", "the appraiser laughs (REAL man_laugh.mp3)", A("man_laugh", 0.15, 2.2, 0.3, 0.95, 0.02, 0.5), -27, lpf=5500, p=-0.15)

    # ---------------------------------------------------------------- the bus window (1561-1636): the bus pulls away, the friend runs after it (quiet, no accents)
    cn(1551, "bus_doors_brake", "the bus doors hiss shut, the brake lets go (REAL bus_pull_away.mp3, ElevenLabs: its first second)", A("bus_pull_away", 0.0, 0.9, 0.0, 1.0, 0.004, 0.3), -20, bus=HIT)
    cn(1551, "bus_pull_away", "the engine roars and the bus pulls away, fading (REAL bus_pull_away.mp3, the engine part)", A("bus_pull_away", 0.5, 3.4, 0.5, 1.0, 0.25, 0.7), -23)
    cn(1563, "friend_run", "the friend runs after the bus: quick steps far behind it (REAL _el_kids_run_sidewalk, Generations 03), quiet", A("g_kidsrun", 0.3, 1.9, 0.3, 1.0, 0.1, 0.25), -38, lpf=3500, p=0.2)
    for k, f in enumerate((1600, 1607, 1615)):
        cn(f, "friend_slow", "he slows down: the last steps (REAL Kenney concrete footsteps), quiet", lambda k=k: G.kstep(r_("fs", k), "concrete", 0.45, 0.93 - 0.02 * k), -39 - k, lpf=2800, p=0.2)
    cn(1618, "friend_breath", "he stands, breathing hard: an inhale (synth, quiet)", syn(lambda: G.inhale(r_("fb1"), 0.4, 1.0)), -39, p=0.2)
    cn(1626, "friend_breath2", "...and an exhale (synth, quiet)", syn(lambda: G.long_exhale(r_("fb2"), 0.6, 1.0)), -40, p=0.2)

    # ---------------------------------------------------------------- s12 the photos: the swipes (the hero's phone; the photos window 1747-1777)
    for k, f in enumerate((1644, 1664, 1682, 1724, 1738, 1749, 1757)):
        cn(f, "phone_swipe", "his thumb swipes to the next photo (synth)", syn(lambda k=k: swipe(r_("sw", k))), -35, p=0.2)

    # ---------------------------------------------------------------- s14 the turn: the phone goes down
    for k, f in enumerate((1970, 1988)):
        cn(f, "bed_creak", "he sits up and the bed creaks (synth wood creak)", syn(lambda k=k: G.creak(r_("bc", k), 0.55, 150.0 + 20 * k, 0.9)), -34, lpf=2600, p=-0.2)
    cn(2006, "phone_down", "the phone is put down on the nightstand: a soft knock (REAL Kenney wood)", K("impactWood_light", 5, k=3, rate=1.05), -29, lpf=4200, p=0.3)
    cn(2024, "screen_off", "the screen goes dark: a tiny falling tick (synth, very quiet)", syn(lambda: power_off_tick(r_("so"))), -40, p=0.3)
    return C


# ================================================================ render
BED_OFFSET, EVENT_OFFSET = 8.0, 8.0
TRIM_REQ = {"main": 2.0, "hits": 3.0, "solo": 3.0}   # min LU the voice stays above each event (speech band, pre-duck) on spoken words
SPEECH_BAND = (250.0, 5000.0)
TRIM_MAX = 12.0
BUS_CEIL = 10 ** (-7 / 20)
PEAK_CAP = 10 ** (-10 / 20)


def source_hash():
    h = hashlib.sha1()
    for f in ("sfx_luck.py", "sfx_sleep_gen.py", "sfx_last_gen.py", "sfx_ant2_gen.py", "dsp_ant2.py", "beats_luck.py"):
        h.update(open(os.path.join(HERE, f), "rb").read())
    h.update(open(beats_luck.CACHE, "rb").read())
    for d in G.ASSET_DIRS:
        for f in sorted(os.listdir(d)):
            s = os.stat(os.path.join(d, f))
            h.update(f"{f}{s.st_size}{int(s.st_mtime)}".encode())
    for rel in GEN_FILES.values():
        s = os.stat(os.path.join(GEN, *rel.split("/")))
        h.update(f"{rel}{s.st_size}{int(s.st_mtime)}".encode())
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
    up = np.clip((t - (a - xa / 2)) / max(xa, 1e-6), 0, 1) if (a > 0 and xa > 0) else np.ones(N)
    dn = 1 - np.clip((t - (b_ - xb / 2)) / max(xb, 1e-6), 0, 1) if (b_ < TOTAL and xb > 0) else np.ones(N)
    if xb == 0 and b_ < TOTAL:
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


def silence_mask():
    """1 everywhere except the slow-mo (frames SILENCE): 2-frame ramps, so nothing clicks"""
    t = np.arange(N) / SR * FPS
    a, b = SILENCE
    dn = np.clip((a + 2.0 - t) / 2.0, 0, 1)
    up = np.clip((t - (b - 2.0)) / 2.0, 0, 1)
    return np.where(t < (a + b) / 2, dn, up)


def render(v_ref, log=print, vmom=None, vmask=None):
    C = cues()
    bus = {"main": np.zeros((2, N)), "hits": np.zeros((2, N)), "solo": np.zeros((2, N))}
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
        x = pan(x, c.p) if x.ndim == 1 else (x if c.p == 0 else x * np.array([[np.sqrt(1 - c.p)], [np.sqrt(1 + c.p)]]))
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
    m = silence_mask()
    for k in bus:
        bus[k] = soft_clip(hp(bus[k], 25, 2), BUS_CEIL)
        if k != "solo":
            bus[k] = bus[k] * m[None, :]            # the slow-mo is digital silence on every bus but the solo net swish
        bus[k] = fades(bus[k], 0.002, 0.003)
    return bus, BL + C


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:  # noqa
        pass
    import mix_luck
    from dsp_ant2 import write_wav
    v = st(mix_luck.load_voice())
    buses, C = render(integrated(v), print)
    os.makedirs(AUD, exist_ok=True)
    write_wav(os.path.join(AUD, "sfx.wav"), sum(buses.values()))
    for c in sorted(C, key=lambda c: c.t):
        print(f"{c.t:7.3f}  {c.frame:5d}  {c.name:<16} {c.lvl:+4.0f} {c.trim:+5.1f}  {c.desc}")
    print(f"wrote {os.path.join(AUD, 'sfx.wav')} (dry, before ducking; run mix_luck.py for the mix)")


if __name__ == "__main__":
    main()
