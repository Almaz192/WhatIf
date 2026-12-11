# What If 07 "Black Hole" SFX (engine copied from sfx_space.py, which stays untouched): every effect + ambience bed as a cue list.
# THE SOUND IDEA: heard from INSIDE the helmet: his breath, the jetpack through the suit, the rocks, the deep rumble
# of the hole. At the edge (1150) everything is sucked into a hush; inside: an airy shimmer + a heartbeat; the countdown races and time
# almost stops (1538); he turns into light (1625); Cooper and the net (1772-2032); then emptiness.
# REAL sounds: assets/sfx_hole (ElevenLabs, made for this video), assets/sfx_space (heart, hum, palm on glass, gasp), sfx_ten (title
# hit), sfx_sleep / sfx_inv / sfx_last (flame, gulp, winding turbine, Kenney CC0 foley). The rest is synthesized here.
#   python tools/audio/sfx_hole.py   -> videos/07-black-hole/audio/sfx.wav (dry) + cue printout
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
import beats_hole

HERE = os.path.dirname(os.path.abspath(__file__))
for _d in ("sfx_space", "sfx_hole"):
    _p = os.path.join(os.path.dirname(os.path.dirname(HERE)), "assets", _d)
    if _p not in G.ASSET_DIRS:
        G.ASSET_DIRS.insert(0, _p)            # (the shared generator module is only read; the list is extended in this process)

BT = beats_hole.Beats()
B = BT.B
W = BT.W
FPS = beats_hole.FPS
DUR = BT.DUR
N = ns(DUR)
AUD = beats_hole.AUD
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


# ================================================================ heartbeat pattern
def heart_beats():
    """-> [(lub_frame, dub_frame, gain)]: fear in the pull (s2-s3), calm wonder inside, faster in the last thirty seconds"""
    L = []

    def run(f0, f1, p0, p1, g=1.0, dubgap=8):
        f = float(f0)
        while f < f1:
            u = (f - f0) / max(1.0, f1 - f0)
            L.append((f, f + dubgap, g))
            f += p0 + (p1 - p0) * u
    run(184, 300, 20.0, 18.0)
    run(384, 440, 22.0, 24.0)
    run(1120, 1150, 24.0, 24.0)
    run(1162, 1414, 34.0, 30.0)
    run(1410, 1534, 26.0, 13.0)
    run(1548, 1606, 26.0, 26.0, 0.9)
    run(1780, 1866, 30.0, 26.0, 0.7)
    return L


# ================================================================ small synthesized sounds
def light_hum(n, r, t0=0.0):
    """the stretched starlight inside: a thin airy shimmer (two detuned high sines in slow noise)"""
    out = []
    for c in range(2):
        y = 0.0
        for f in (523.3, 784.0, 1046.5, 1568.0):
            y = y + np.sin(phase(np.full(n, f) * (1 + 0.002 * smooth_noise(n, r, 0.5)))) * (0.5 + 0.5 * smooth_noise(n, r, 0.7)) / (f / 523.3)
        out.append(y + 0.5 * bp(colored(n, r, 0.6), 900, 4200, 2))
    return np.stack(out)


def lamp_click(r, f=1900.0, g=1.0):
    n = ns(0.07)
    t = np.arange(n) / SR
    y = np.sin(TAU * f * t) * np.exp(-t / 0.006) + lp(r.standard_normal(n), 3500, 1) * np.exp(-t / 0.003)
    return fades(st(y * g), 0.0004, 0.01)


def low_beep(r, f=740.0, dur=0.13, g=1.0):
    n = ns(dur)
    t = np.arange(n) / SR
    y = (np.sin(TAU * f * t) + 0.3 * np.sin(TAU * 2 * f * t)) * np.clip(t / 0.004, 0, 1) * np.clip((dur - t) / 0.03, 0, 1)
    return fades(st(lp(y, 2600, 2) * g), 0.002, 0.02)


def beam_whoosh(r, dur=1.0):
    """the flashlight beam leaves and bends: an airy band that rises, then falls as the light curls into the ball"""
    n = ns(dur)
    t = np.arange(n) / SR
    fc = np.interp(t / dur, [0, 0.35, 1], [700, 2600, 220])
    y = G0.band_sweep(n, r, lambda T: np.interp(T, t, fc), 0.5, 0.7, 512) * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.8
    return fades(st(y), 0.02, 0.08)


# ================================================================ room IRs
ROOMS = {
    "helmet": dict(rt60=0.16, seed=81, pre=0.001, hf=0.8, early=[(0.002, 0.4, -0.3), (0.004, 0.35, 0.3)]),
    "ship": dict(rt60=0.5, seed=82, pre=0.004, hf=0.9, early=[(0.007, 0.3, -0.5), (0.012, 0.25, 0.5)]),
    "void": dict(rt60=3.2, seed=83, pre=0.03, hf=0.7, early=[(0.04, 0.2, -0.5), (0.07, 0.18, 0.5)]),
}
E = BT.EV           # event frames of the picture (beats_hole.EVENTS)


# ================================================================ beds (absolute frames)
def beds():
    hum = "station_hum_loop"
    e0 = W["edge1"]
    return [
        Bed("breath", 4, 1150, L_("helmet_breathing", 0.0, hpf=120, lpf=5200, b=11.4), -27, 8, 10, auto=autof([
            (4, 0.7), (60, 0.9), (85, 1.0), (105, 0.6), (200, 0.6), (210, 1.0), (430, 1.0), (440, 0.55), (705, 0.6), (715, 0.8), (995, 0.8), (1005, 0.9), (1146, 1.0), (1150, 0.0)]),
            desc="REAL helmet_breathing.mp3 (ElevenLabs): his breath inside the helmet, the constant of the whole fall until the edge"),
        Bed("breath_in", 1178, 1612, L_("helmet_breathing", 3.0, hpf=120, lpf=4200, b=11.4), -29, 12, 8, auto=autof([
            (1178, 0.4), (1230, 0.8), (1414, 1.0), (1530, 1.0), (1538, 0.6), (1606, 0.0)]), desc="the breath again after the edge, calmer"),
        Bed("hole_rumble", 0, 1152, L_("hole_rumble", 0.5, a=1.0, b=8.6, xfade=1.0), -24, 4, 6, auto=autof([
            (0, 0.45), (40, 0.7), (85, 0.75), (206, 0.85), (380, 0.9), (436, 1.15), (496, 0.9), (700, 1.0), (712, 0.35), (990, 0.35), (1000, 1.0), (1120, 1.25), (1149, 1.4), (1152, 0.0)]),
            desc="REAL hole_rumble.mp3 (ElevenLabs): the deep rumble of the hole, growing to the edge, small under the 'small black hole' joke"),
        Bed("jet", E["jet_on"], E["jet_off"], L_("jetpack_roar", 0.4, a=0.4, b=4.9, xfade=0.3, lpf=3200), -21, 3, 8, auto=autof([
            (E["jet_on"], 0.6), (W["full"], 0.8), (W["power"] + 4, 1.15), (W["backward"], 1.0), (E["jet_off"], 0.55)]), room="helmet", send=0.2,
            desc="REAL jetpack_roar.mp3 (ElevenLabs), through the suit: both thrusters, full at 'power' (134), through the slide backward"),
        Bed("beam_hum", E["lamp_on"], E["lamp_off"], light_hum, -33, 5, 8, desc="the flashlight beam: a thin airy shimmer (synth), gone when the light is swallowed"),
        Bed("inside_air", 1160, 1686, light_hum, -31, 30, 4, auto=autof([(1160, 0.0), (1207, 0.8), (1294, 1.0), (1471, 1.1), (1537, 1.4), (1542, 0.5), (1600, 0.6), (1630, 1.5), (1684, 1.2)]), room="void", send=0.5,
            desc="inside: the stretched starlight, a thin airy shimmer in a huge empty space (synth)"),
        Bed("inside_low", 1200, 1686, L_("hole_rumble", 4.0, a=1.0, b=8.6, xfade=1.0, lpf=240), -29, 40, 4, auto=autof([(1200, 0.2), (1414, 0.5), (1487, 0.8), (1537, 1.4), (1542, 0.7), (1605, 0.9), (1625, 1.5), (1684, 0.9)]),
            desc="inside: the pull of the centre, a very low drone under everything"),
        Bed("outside_low", SEG["s9"] + 105, SEG["s10"], L_("hole_rumble", 2.0, a=1.0, b=8.6, xfade=1.0), -27, 3, 6, desc="outside again: the rumble of the giant"),
        Bed("cooper_low", SEG["s10"], SEG["s11"], L_("hole_rumble", 1.0, a=1.0, b=8.6, xfade=1.0, lpf=400), -28, 6, 2, auto=autof([(1772, 0.9), (1860, 1.0), (1872, 0.35), (1930, 0.4), (1960, 1.0), (2004, 1.1), (2012, 0.2), (2031, 0.2)]),
            desc="Cooper falls: the rumble, calm in the gentle centre, back when it is not enough, gone when the net holds him"),
        Bed("net_air", 1955, SEG["s11"], light_hum, -27, 14, 2, room="void", send=0.5, desc="the lattice of light: the airy shimmer"),
        Bed("empty", SEG["s11"], TOTAL, L_("hole_rumble", 0.5, a=1.0, b=8.6, xfade=1.0, lpf=300), -30, 10, 10, desc="the empty end: only the far deep rumble"),
        Bed("heart", 180, 1870, heart_gen(heart_beats()), -27, 4, 6, auto=autof([
            (180, 0.0), (186, 1.0), (300, 0.5), (312, 0.0), (384, 0.0), (390, 0.8), (436, 0.5), (442, 0.0), (1118, 0.0), (1124, 1.0), (1148, 1.0), (1155, 0.0), (1162, 0.0), (1176, 0.9),
(1414, 0.7), (1431, 1.0), (1530, 1.2), (1606, 1.0), (1612, 0.0), (1776, 0.0), (1784, 0.6), (1862, 0.6), (1868, 0.0)]),
            desc="REAL heartbeat_inside.mp3 cut into lub / dub: fear at the slide, calm inside, racing in the last thirty seconds, two slow beats in the last tenth, soft for Cooper"),
    ]


# ================================================================ cues
def cues():
    C = []
    HIT = "hits"

    def c(f, name, desc, gen, lvl, **kw):
        C.append(Cue(f, name, desc, gen, lvl, **kw))
    hit = lambda a=1.5, rate=1.0: A("title_whoosh_hit", 0.0, a, 0.3, rate)

    # ---------------------------------------------------------------- titles: one sound each
    for k in range(3):
        c(2 * k, "title_pop", '"WHAT IF YOU" pops in', syn(lambda k=k: G.ui_pop(sd("p", k), 1.0)), -31, bus=HIT)
    c(W["sucked"] - 1, "title_sucked", '"GOT SUCKED INTO" lands (REAL title_whoosh_hit.mp3)', hit(), -26, bus=HIT)
    c(W["black1"] + 2, "title_hole", '"A BLACK HOLE?" lands, lower and heavier', hit(1.8, 0.8), -20, bus=HIT)
    c(W["black1"] + 2, "title_hole_low", "...with a deep body", syn(lambda: G0.low_hit(sd("th"), 41.0, 1.0, 1.8)), -19, bus=HIT)
    c(W["four"] + 2, "title_4m", '"4,000,000" lands', hit(), -22, bus=HIT)
    c(W["suns"] + 2, "title_suns", '"SUNS" lands', hit(1.5, 0.9), -23, bus=HIT)
    c(W["spaghetti"] + 2, "title_spag", '"SPAGHETTIFICATION" lands with a small boing', hit(1.5, 1.1), -24, bus=HIT)
    c(W["spaghetti"] + 5, "title_spag_boing", "the boing (REAL rubber_boing.mp3)", AO("rubber_boing", 0.0, 0.6, 0.3, rate=0.8), -25)
    c(W["thirty"] + 2, "title_30", '"0:30" lands: a dull low thump', hit(1.5, 0.7), -23, bus=HIT, lpf=2200)
    c(W["gets"] + 10, "title_4m_b", '"4,000,000 SUNS" again', hit(), -24, bus=HIT)
    c(W["astronaut"] + 2, "title_plus1", '"+ 1 ASTRONAUT" lands with a tiny bright ding', hit(1.5, 1.1), -22, bus=HIT)
    c(W["astronaut"] + 4, "title_plus1_ding", "the ding (REAL panel_ding.mp3)", AO("panel_ding", 0.0, 1.2, 0.4, fout=0.5), -25)

    # ---------------------------------------------------------------- s1 the rope
    sn = E["snap"]
    c(sn, "rope_creak", "the rope creaks tight (REAL rope_snap.mp3, the strain before the crack)", A("rope_snap", 0.0, 0.72, 0.85, 1.0, 0.02, 0.02), -22)
    c(sn, "rope_snap", "THE rope snaps (REAL rope_snap.mp3)", AO("rope_snap", 0.72, 1.9, 0.5, fout=0.2), -8, bus=HIT)
    c(sn, "snap_thump", "the jerk goes through the suit: a dull body thump (synth)", syn(lambda: G0.low_hit(sd("st"), 58.0, 1.0, 0.8)), -15, bus=HIT)
    c(sn + 5, "gasp", "his shocked gasp in the helmet (REAL gasp_helmet.mp3)", AO("gasp_helmet", 0.05, 0.75, 0.4, fout=0.1), -19)
    c(E["rock_hit"], "rock_whoosh", "the rock rushes in (REAL flame_whoosh.mp3, dark)", AO("flame_whoosh", 0.0, 0.7, 0.45, rate=0.9, fout=0.2), -20, lpf=2600)
    c(E["rock_hit"], "rock_hit", "THE ROCK hits the rope: a heavy stone knock (REAL Kenney plate, slowed + synth body)", K("impactPlate_light", 5, k=1, rate=0.42), -11, bus=HIT, lpf=3200)
    c(E["rock_hit"], "rock_hit_body", "...its weight", syn(lambda: G0.low_hit(sd("rk"), 52.0, 1.0, 0.9)), -12, bus=HIT)
    c(sn + 28, "spin_whoosh", "he is torn away, spinning: a wide airy sweep (synth)", syn(lambda: beam_whoosh(sd("sw"), 1.3), 0.6), -20, lpf=3500)

    # ---------------------------------------------------------------- s2 the jetpack
    c(E["button"], "button", "he slaps the chest button (REAL Kenney metal click + a soft thud)", AO("k_metalClick", 0.0, 0.2, 0.3), -19, bus=HIT)
    c(E["button"], "button_thud", "the slap", K("impactSoft_medium", 3, k=0, rate=0.9), -22, bus=HIT, lpf=1800)
    c(E["jet_on"], "jet_ignite", "both thrusters ignite (REAL jetpack_roar.mp3, the punch)", AO("jetpack_roar", 0.05, 1.2, 0.5, fout=0.6), -11, bus=HIT, lpf=5000)
    c(W["power"] + 2, "jet_full", "full power: a second push (REAL flame_whoosh.mp3, low)", AO("flame_whoosh", 0.0, 1.4, 0.4, rate=0.75, fout=0.4), -17, lpf=3000)
    for k in range(3):
        c(W["slide"] + 8 * k, "warn_beep", "the suit warns: a low double beep (synth)", syn(lambda k=k: low_beep(sd("wb", k))), -27, room="helmet", send=0.2)
    for k, f in enumerate(E["rocks"]):
        c(f, "rock_pass", "a rock tumbles past close by: a short dull whoosh (REAL flame_whoosh.mp3)", AO("flame_whoosh", 0.0, 0.8, 0.4, rate=0.7 + 0.1 * k, fout=0.3), -23, lpf=1800)
    c(E["mountain"] + 8, "mountain", "the mountain-sized asteroid slides under him: a huge slow rumble (REAL hole_rumble.mp3 + synth)", syn(lambda: G0.low_hit(sd("mt"), 34.0, 1.0, 2.6)), -14, bus=HIT)
    c(W["backward"] + 2, "scream", "his panicked breath (REAL gasp_helmet.mp3)", AO("gasp_helmet", 0.05, 0.7, 0.4, rate=1.05, fout=0.1), -22)

    # ---------------------------------------------------------------- s3 the light
    c(E["lamp_grab"], "lamp_grab", "he pulls the flashlight from the belt: cloth", K("cloth", 4, k=1, rate=0.9), -27, lpf=3000)
    c(E["lamp_on"], "lamp_click", "click: the flashlight is on", syn(lambda: lamp_click(sd("lc"))), -18, bus=HIT)
    c(E["beam"], "beam_out", "the beam shoots out and bends (synth air, rising then falling)", syn(lambda: beam_whoosh(sd("bw"), 1.5), 0.3), -23)
    c(E["swallow"], "light_gulp", "the light is swallowed by the ball (REAL light_swallowed.mp3, the gulp)", A("light_swallowed", 2.3, 3.5, 2.72, 1.0, 0.05, 0.3), -15, bus=HIT)
    c(E["lamp_off"], "lamp_dies", "the flashlight flickers out: a tiny dull click", syn(lambda: lamp_click(sd("ld"), 1200.0)), -24, bus=HIT)
    c(W["black3"] + 3, "gulp", "he gulps (REAL nervous_gulp.mp3)", AO("nervous_gulp", 0.0, 0.9, 0.35, fout=0.1), -24, lpf=3800)

    # ---------------------------------------------------------------- s4 the giant, the suns, the ring
    c(SEG["s4"] + 8, "giant_boom", "the giant fills the sky: a deep slow boom (synth)", syn(lambda: G0.low_hit(sd("gb"), 36.0, 1.0, 2.4)), -14, bus=HIT)
    c(E["suns_thud"], "suns_in", "four million suns rush in, swirl and collapse (REAL suns_implode.mp3, the boom on 'dark ball')", A("suns_implode", 0.0, 2.6, 1.68, 0.62, 0.1, 0.5), -14)
    c(E["suns_thud"], "suns_thud", "the ball turns black: a huge dull thud (synth)", syn(lambda: G0.low_hit(sd("sb"), 39.0, 1.0, 2.0)), -11, bus=HIT)
    c(E["ring"], "ring_glow", "the light closes into a ring: a warm glassy swell (REAL portal_open.mp3, the rise, slowed)", A("portal_open", 0.5, 2.6, 2.0, 0.75, 0.2, 0.6), -22)

    # ---------------------------------------------------------------- s5 the noodle
    c(E["shrink"] + 30, "shrink_whoosh", "the giant shrinks down to a toy: a wide falling sweep (synth)", syn(lambda: beam_whoosh(sd("sk"), 1.4), 0.9), -20, lpf=3000)
    c(E["shrink"] + 40, "mini_pop", "the small black hole pops in under his boots: a soft pop (synth)", syn(lambda: G.ui_pop(sd("mp"), 1.0)), -20, bus=HIT)
    c(830, "pebble_in", "a pebble spirals in and is gone: a tiny falling sweep and a pop (synth)", syn(lambda: beam_whoosh(sd("pb"), 0.6), 0.5), -29)
    c(832, "pebble_pop", "...gulp", syn(lambda: G.ui_pop(sd("pp"), 1.0)), -27, bus=HIT)
    c(E["tug"], "tug", "the first tug on the boots: a tiny rubber squeak (REAL rubber_stretch.mp3)", A("rubber_stretch", 1.6, 2.1, 1.6, 1.1, 0.02, 0.1), -26)
    c(E["sigh"], "sigh", "a relieved breath out (synth)", syn(lambda: G.long_exhale(sd("si"), 0.8, 0.9)), -24, lpf=3600)
    c(E["stretch0"], "stretch_1", "the boots start to stretch: the first rubber squeak (REAL rubber_stretch.mp3)", A("rubber_stretch", 0.15, 1.35, 0.15, 0.85, 0.03, 0.15), -21)
    c(E["stretch1"], "stretch_2", "the legs stretch like a noodle (REAL rubber_stretch.mp3, the long pull)", A("rubber_stretch", 0.5, 3.5, 0.6, 0.95, 0.05, 0.25), -18)
    c(W["noodle"] + 2, "noodle_wobble", "the noodle wobbles (REAL rubber_boing.mp3, slow)", AO("rubber_boing", 0.0, 0.9, 0.3, rate=0.55), -20)
    c(E["legs_back"], "snap_back", "snap: normal legs again (REAL rubber_boing.mp3)", AO("rubber_boing", 0.0, 0.9, 0.3), -13, bus=HIT)

    # ---------------------------------------------------------------- s6 the edge
    for k, f in enumerate(E["pats"]):
        c(f, "leg_pat", "he pats his legs: soft glove on the suit (REAL Kenney soft impact)", K("impactSoft_medium", 3, k=k % 3, rate=1.0), -24, lpf=2400)
    c(W["edge1"], "edge_riser", "the dark closes round him (REAL edge_whoomp.mp3, the swell before the whoomp)", A("edge_whoomp", 0.0, 1.25, 1.25, 0.9, 0.1, 0.02), -22)
    c(W["edge1"], "edge_whoomp", "THE EDGE: a soft deep whoomp, then every sound is gone (REAL edge_whoomp.mp3)", A("edge_whoomp", 1.0, 2.6, 1.2, 0.9, 0.02, 0.7), -11, bus=HIT, lpf=2500)
    c(E["edge_open"], "nothing_blink", "he opens his eyes: nothing happened - a tiny dull tick (synth)", syn(lambda: low_beep(sd("nb"), 420.0, 0.05, 0.6)), -31)

    # ---------------------------------------------------------------- s7 the future, the swim back
    c(E["wave"] + 14, "threads_turn", "all the threads swing to one point: an airy sweep (synth)", syn(lambda: beam_whoosh(sd("tt"), 1.2), 0.5), -24, room="void", send=0.4)
    for k, f in enumerate((E["swim1"], E["swim1"] + 30, E["swim1"] + 50)):
        c(f, "swim", "he swims back: suit cloth + a soft push (REAL Kenney cloth)", K("cloth", 4, k=k, rate=0.75), -25, lpf=2400)
    c(E["jet2"], "jet_weak", "a short puff of the jetpack (REAL jetpack_roar.mp3)", A("jetpack_roar", 0.1, 0.9, 0.2, 0.9, 0.03, 0.5), -23, lpf=2200)

    # ---------------------------------------------------------------- s8 thirty seconds, the race to 0:00.1
    R0, R1 = W["fall"] + 4, W["tenth"]
    for k in range((R0 - W["thirty"]) // 30 + 1):
        f = W["thirty"] + 30 * k
        if k and f < R0:
            c(f, "count_tick", "the countdown: one tick a second", syn(lambda k=k: st(G0.tick(sd("ct", k), 1500.0, 1.0, 0.04))), -24, bus=HIT, room="void", send=0.15)
    f, k = float(R0), 0
    while f < R1 - 2:
        c(f, "count_race", "the countdown races down", syn(lambda k=k: st(G0.tick(sd("cr", k), 1500.0 + 25 * k, 1.0, 0.03))), -27 + 0.3 * k, bus=HIT, room="void", send=0.15)
        f += max(2.0, 5.0 - 0.25 * k); k += 1
    c(R1, "freeze_riser", "everything rushes in and stops (REAL edge_whoomp.mp3, the swell)", A("edge_whoomp", 0.0, 1.25, 1.25, 1.0, 0.1, 0.02), -19)
    c(R1, "freeze_hit", "0:00.1: time almost stops, one deep hit (synth)", syn(lambda: G0.low_hit(sd("fz"), 41.0, 1.0, 2.2)), -11, bus=HIT)
    # ---------------------------------------------------------------- s9 the stream of atoms
    c(E["pulls"], "pull_stretch", "gravity pulls: the long rubber strain, slow and deep (REAL rubber_stretch.mp3)", A("rubber_stretch", 0.5, 2.6, 0.6, 0.6, 0.05, 0.4), -20, lpf=3500)
    c(E["apart"], "dissolve", "he turns into light: a thousand tiny glassy grains (REAL ice_shimmer.mp3)", A("ice_shimmer", 0.2, 2.6, 0.45, 0.9, 0.05, 0.9), -18, room="void", send=0.4)
    c(E["apart"] + 6, "stream", "the stream pours into the point: an airy falling sweep (synth)", syn(lambda: beam_whoosh(sd("sm"), 2.0), 0.5), -21, room="void", send=0.4)
    c(E["drop"], "spark_drop", "one spark drops into the giant: a tiny pop (synth)", syn(lambda: G.ui_pop(sd("dr"), 1.0)), -22, bus=HIT)
    c(E["drop"] + 2, "ring_ripple", "a ripple runs round the ring: a soft swell (REAL portal_open.mp3, slowed)", A("portal_open", 1.2, 3.0, 1.95, 0.7, 0.2, 0.7), -23)
    # ---------------------------------------------------------------- s10 Cooper
    c(E["cooper_pass"], "cooper_whoosh", "another astronaut falls past: a low suit whoosh (REAL flame_whoosh.mp3, dull)", AO("flame_whoosh", 0.0, 1.2, 0.4, rate=0.6, fout=0.4), -22, lpf=1800)
    c(E["gentle"], "gentle_bloom", "the gentle centre: a warm soft bloom (REAL portal_open.mp3, the rise, slow)", A("portal_open", 0.5, 2.8, 2.0, 0.6, 0.3, 0.8), -22, room="void", send=0.4)
    c(W["enough"] - 12, "not_enough", "not enough: the light sinks away (REAL turbine_winddown.mp3, soft)", A("turbine_winddown", 0.2, 2.2, 0.3, 1.0, 0.1, 0.8), -26, lpf=1600)
    for k in range(6):
        c(E["net"] + 6 * k, "net_strand", "strands of light snap into place: plucked glass (REAL Kenney light glass)", K("impactGlass_light", 3, k=k % 3, rate=1.2 + 0.12 * k), -27 + k, room="void", send=0.4)
    c(E["caught"], "caught", "the net holds him: a soft deep catch (synth + REAL rubber_boing.mp3, very slow)", syn(lambda: G0.low_hit(sd("ca"), 49.0, 1.0, 1.6)), -15, bus=HIT)
    c(E["caught"], "caught_give", "the net gives a little", AO("rubber_boing", 0.0, 0.9, 0.3, rate=0.5), -25, lpf=2000)
    # ---------------------------------------------------------------- s11 nobody
    c(SEG["s11"], "empty_cut", "hard cut to emptiness: one dull far hit, then almost nothing (synth)", syn(lambda: G0.low_hit(sd("em"), 36.0, 1.0, 3.0)), -14, bus=HIT)
    c(W["nobodys"] + 10, "rope_creak_end", "the torn rope drifts: a faint dry creak (REAL rope_snap.mp3, the strain)", A("rope_snap", 0.1, 0.65, 0.3, 0.7, 0.05, 0.2), -33, lpf=2500)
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
    for f in ("sfx_hole.py", "sfx_sleep_gen.py", "sfx_last_gen.py", "sfx_ant2_gen.py", "dsp_ant2.py", "beats_hole.py"):
        h.update(open(os.path.join(HERE, f), "rb").read())
    h.update(open(beats_hole.CACHE, "rb").read())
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
    import mix_hole
    from dsp_ant2 import write_wav
    v = st(mix_hole.load_voice())
    buses, C = render(integrated(v), print)
    os.makedirs(AUD, exist_ok=True)
    write_wav(os.path.join(AUD, "sfx.wav"), buses["main"] + buses["hits"])
    for c in sorted(C, key=lambda c: c.t):
        print(f"{c.t:7.3f}  {c.frame:5d}  {c.name:<16} {c.lvl:+4.0f} {c.trim:+5.1f}  {c.desc}")
    print(f"wrote {os.path.join(AUD, 'sfx.wav')} (dry, before ducking; run mix_hole.py for the mix)")


if __name__ == "__main__":
    main()
