# What If video 01 "Ant" v2 SFX: every sound effect + ambience bed as a cue list timed to the v2 edit (engine copied
# from sfx_ant.py, which stays untouched). The REAL recorded-sounding loops / one-shots of assets/sfx (street_ground,
# garden_insects, giant_footstep, centipede_legs, cold_crickets) are the main beds and hits where they fit; everything
# else is synthesized (sfx_ant2_gen.py). Every cue is timed by beats_ant2.py (= the frames of the TS edit: word anchors,
# shot beats, the shrink / dog / rain drops / dew drop / centipede / thermal / crumb beats, the camera path, the hero's
# walk / run / crawl, every rain drop impact), rendered into two stereo buses (main + hits; hits are ducked less).
# Levels: an EVENT's level is its max momentary loudness in LU vs the voice's integrated loudness; a BED's level is its
# integrated loudness vs the voice (after its automation curve). Every event is auto-trimmed so the voice stays on top.
#   python tools/audio/sfx_ant2.py   -> videos/01-ant/audio_v2/sfx.wav (dry, before ducking) + cue printout
import hashlib
import math
import os
import sys
import zlib
import numpy as np
from dsp_ant2 import SR, ns, rng, dbg, lp, hp, bp, pan, st, place, fades, make_ir, convolve_st, momentary, momentary_max, integrated, smooth_noise
import sfx_ant2_gen as G
import beats_ant2

BT = beats_ant2.Beats()
B = BT.B
FPS = beats_ant2.FPS
DUR = BT.DUR
N = ns(DUR)
HERE = os.path.dirname(os.path.abspath(__file__))
AUD = beats_ant2.AUD
TOTAL = BT.TOTAL
SEG = BT.SEG
FR = BT.fr


def fr(f):
    return f / FPS


class Cue:
    def __init__(self, frame, name, desc, gen, lvl, p=0.0, room=None, send=0.0, bus="main", cut=None, lpf=None, dt=0.0, kind="event", split=None, vtrim=True):
        self.frame, self.t = frame, frame / FPS + dt
        self.name, self.desc, self.gen, self.lvl = name, desc, gen, lvl
        self.p, self.room, self.send, self.bus, self.cut, self.lpf, self.kind = p, room, send, bus, cut, lpf, kind
        self.split = (bus == "hits") if split is None else split     # big hits: the voice-protect trim acts on the speech band only
        self.vtrim = vtrim                                            # False: no static trim, the mix's dynamic protect alone keeps the words clear
        self.trim, self.measured = 0.0, None


class Bed:
    """(name, frames [a, b), gen(n, r, t0) -> stereo, level LU vs voice (integrated, after `auto`), fade-in / -out frames,
    auto = per-frame linear gain over the whole video (or None), room send)"""

    def __init__(self, name, a, b, gen, lvl, fin=8, fout=8, auto=None, room=None, send=0.0, desc=""):
        self.name, self.a, self.b, self.gen, self.lvl, self.fin, self.fout, self.auto = name, a, b, gen, lvl, fin, fout, auto
        self.room, self.send, self.desc = room, send, desc


def g0(fn):
    return lambda: (fn(), 0.0)


def dist_db(d, ref=2.0, lo=-24.0, hi=6.0):
    return float(np.clip(20 * math.log10(ref / max(d, 0.05)), lo, hi))


def seg(x, t0, n):
    i = ns(t0)
    idx = np.clip(np.arange(i, i + n), 0, len(x) - 1)
    return np.asarray(x)[idx]


def curve(vals):
    """per-frame values -> per-sample over the whole video"""
    return np.interp(np.arange(N) / SR, np.arange(len(vals)) / FPS, np.nan_to_num(np.asarray(vals, float)))


def rampf(a, b):
    """per-frame smoothstep 0 -> 1 between frames a and b"""
    x = np.clip((np.arange(TOTAL) - a) / max(1e-6, b - a), 0, 1)
    return x * x * (3 - 2 * x)


def bumpf(a, b, c, d):
    return rampf(a, b) * (1 - rampf(c, d))


def hero_p(f, k=0.8):
    return BT.hero_rel(f)[1] * k


def hero_d(f, ref=3.0, lo=-8.0, hi=3.0):
    return dist_db(BT.hero_rel(f, 0.05)[0], ref, lo, hi)


def pt_rel(f, p, k=0.8):
    d, pp, _ = BT.rel(f, p)
    return d, pp * k


_VENV = None


def voice_env():
    """the voice's 10 ms level (dB re its 90th percentile), from the voice file itself"""
    global _VENV
    if _VENV is None:
        from scipy import ndimage
        import mix_ant2
        v = mix_ant2.load_voice()
        e = np.sqrt(ndimage.uniform_filter1d(v ** 2, ns(0.03))[::ns(0.01)])
        db = 20 * np.log10(e + 1e-9)
        _VENV = db - np.percentile(db[db > -80], 90)
    return _VENV


# ================================================================ automation curves (per frame)
def human_w():
    """1 while he is person-sized, 0 at ant size (log of the hero scale k = 350 -> 1)"""
    k = np.maximum(np.nan_to_num(FR["shK"], nan=1.0), 1.0)
    return np.clip((np.log(k) - np.log(12)) / (np.log(350) - np.log(12)), 0, 1)


def _lens(f, d):
    fov = FR["camFov"][f] if np.isfinite(FR["camFov"][f]) else 45.0
    return d * math.tan(math.radians(fov) / 2) / math.tan(math.radians(22.5))


def centi_tracks(f):
    """[(speed AU/s, reveal 0..1, near distance, near point)] of the centipede bodies on screen at frame f"""
    out = []
    for key in ("cA", "cB1", "cB2"):
        nr = FR[f"{key}_near"][f]
        if np.isfinite(nr[0]):
            rev = min(1.0, FR["cA_rev"][f] / 15.0) if key == "cA" else 1.0
            out.append((abs(float(FR[f"{key}_v"][f])), rev, float(nr[0]), nr[1:]))
    return out


def legs_auto():
    """the centipede legs: revealed body x gait speed x (lens-scaled) distance to the nearest body point, per frame"""
    g = np.zeros(TOTAL)
    p = np.zeros(TOTAL)
    v = np.zeros(TOTAL)
    for f in range(SEG["monster"], SEG["cold"]):
        best = 0.0
        for sp, rev, d, q in centi_tracks(f):
            k = (rev ** 0.6) * (0.08 + 0.92 * min(1.0, sp / 10.0) ** 0.9) * dbg(dist_db(_lens(f, d), 9.0, -16, 7))
            if k > best:
                best, p[f], v[f] = k, BT.rel(f, q)[1] * 0.8, sp
        g[f] = best
    sm = lambda x, k: np.convolve(x, np.ones(k) / k, mode="same")
    return sm(g, 5), sm(p, 7), sm(v, 5)


def train_near():
    n = np.zeros(TOTAL)
    for f in range(B["k2_go"] - 4, SEG["cold"]):
        nr = FR["cB2_near"][f]
        if np.isfinite(nr[0]):
            n[f] = float(np.clip((16.0 - nr[0]) / 12.0, 0, 1))
    return np.convolve(n, np.ones(5) / 5, mode="same")


def rain_density():
    """drops landing per frame over the rain shot (from every impact of the edit), smoothed, 0..1"""
    h = np.zeros(TOTAL)
    for e in BT.impacts:
        f = int(e["f"])
        if 0 <= f < TOTAL:
            h[f] += 1
    h = np.convolve(h, np.ones(21) / 21, mode="same")
    h = h / (h.max() + 1e-9)
    return np.clip(0.12 + 0.88 * h, 0, 1) * rampf(SEG["rain"] - 30, SEG["rain"] + 10) * (1 - rampf(SEG["dew"] - 4, SEG["dew"] + 6))


def films_k():
    out = np.zeros(TOTAL)
    for x in BT.d["FILMS"]:
        f0, f1 = x["f0"], x["f1"]
        out += np.clip((np.arange(TOTAL) - f0) / max(1, f1 - f0), 0, 1) ** 0.6
    return out / len(BT.d["FILMS"]) * (1 - rampf(SEG["dew"] - 4, SEG["dew"] + 6))


def clock5():
    """shots5_plan ffClock(f, every, all, 4): the chew clock (s) running 4x through the time-lapse"""
    f0, f1, ff = B["s5_every"], B["s5_all"], 4.0
    rate = 1 + (ff - 1) * bumpf(f0 - 8, f0 + 4, f1 - 6, f1 + 6)
    return (np.cumsum(rate) - rate) / FPS, rate


# ================================================================ beds
def beds():
    hw = human_w()
    ant_w = np.sqrt(np.clip(1 - hw, 0, 1))
    S = SEG
    fa = np.arange(TOTAL)
    # the street beds dip for a moment after the sneaker slam (the world rings), and fade into the grey sky
    duck_st = 1 - 0.5 * np.where(fa >= B["s1_stomp"], np.exp(-np.maximum(fa - B["s1_stomp"], 0) / 20.0), 0)
    sky = 1 - 0.6 * rampf(B["s1_sky"], S["rain"] + 10)
    # ant feet: the ant of his size in shot 1 (speed + distance), the column overtaking him
    a1 = np.zeros(TOTAL)
    for f in range(0, S["rain"]):
        if np.isfinite(BT.ant1_pos[f, 0]):
            a1[f] = dbg(dist_db(BT.rel(f, BT.ant1_pos[f])[0], 2.5, -14, 4))
    col = bumpf(B["s1_sweep0"] - 16, B["s1_sweep0"] + 2, B["s1_sweep0"] + 14, B["s1_sweep0"] + 40)
    rd = rain_density()
    leaf_in = rampf(B["rb_DIVE0"], B["rb_SITF"])            # he is under the dry leaf: the rain around a little darker
    garden = rampf(S["dew"] - 6, S["dew"] + 12) * (1 - 0.75 * rampf(S["monster"] + 10, B["a_end"]))
    garden = garden * (1 - 0.6 * rampf(B["a_end"], B["a_end"] + 20)) + 0.12 * rampf(B["a_end"], B["a_end"] + 30) * (1 - rampf(S["cold"] - 20, S["cold"]))
    stone = rampf(S["monster"] - 4, S["monster"] + 20) * (1 - 0.3 * rampf(B["k2_go"], B["k2_go"] + 10))
    legs, legs_p, legs_v = legs_auto()
    tn = train_near()
    sp_ = curve(np.clip(legs_v / 10.0, 0, 1))
    # shot 5: sunset -> night -> thermal -> night (time-lapse) -> dawn
    night = rampf(B["s5_real"] - 2, B["s5_starts"] + 10)
    th = bumpf(B["sh5_thermal"] - 2, B["sh5_thermal"] + 4, B["sh5_night"] - 3, B["sh5_night"] + 3)
    dawn = rampf(B["sh5_dawn"] - 6, B["s5_wait"] + 6)
    crick = (0.5 + 0.5 * night) * (1 - 0.25 * th) * (1 - 0.65 * dawn)
    crick *= rampf(S["cold"] - 8, S["cold"] + 14)
    wind5 = np.clip(0.2 + 0.8 * night, 0, 1) * (1 - 0.6 * dawn) * (1 - 0.3 * th)
    glow = (1 - 0.7 * rampf(B["s5_lose"] - 8, B["sh5_night"] - 4)) * th
    wisp = (0.5 + 0.5 * rampf(B["s5_tiny"], B["s5_lose"]) - 0.3 * rampf(B["s5_fast"], B["sh5_night"])) * th
    a5 = np.zeros(TOTAL)
    for f in range(S["cold"], TOTAL):
        v = float(FR["ant5_v"][f]) if np.isfinite(FR["ant5_v"][f]) else 0.0
        dw = BT.F["dawn"][f]
        if dw is not None:
            v = max(v, max(x["v"] for x in dw))
        a5[f] = v
    tc, crate = clock5()
    eat = rampf(B["s5_youd"] + 2, B["s5_youd"] + 10) * (1 - rampf(B["k5_yawn0"] - 4, B["k5_yawn0"] + 4))
    chew_rate = 2.2 * crate * (0.85 + 0.15 * np.sin(np.arange(TOTAL) * 0.21))
    L = [
        # ---- 1 street: human size -> ant size, the giant street far around
        Bed("street_human", 0, 40, lambda n, r, t0: G.hp(G.loop("street_ground", n, r, 1.0, start=2.0), 140, 2), -22, 0, 10, auto=hw,
            desc="REAL street_ground.mp3 as heard from head height (low end thinned): the street at normal size, by the parked car"),
        Bed("street_ant", 6, S["rain"] + 14, lambda n, r, t0: G.loop("street_ground", n, r, 1.0, rate=seg(curve(1 - 0.3 * (1 - hw)), t0, n), start=6.0), -21, 4, 14,
            auto=ant_w * duck_st * sky, desc="REAL street_ground.mp3, varispeed 1.0 -> 0.7 as the world swells (deeper, slower): the street from the ground"),
        Bed("far_traffic", 10, S["rain"] + 16, lambda n, r, t0: G.far_traffic(n, r, 0.25), -25, 10, 16, auto=(0.2 + 0.8 * ant_w) * duck_st * sky,
            desc="far traffic at giant scale: deep slow passes of cars / buses + a soft city rumble, growing as he shrinks"),
        Bed("macro_air", 30, S["rain"] + 6, lambda n, r, t0: G.macro_air(n, r), -31, 20, 8, auto=ant_w * duck_st, desc="close ground air at ant height, a grain ticking past now and then"),
        Bed("ant_feet_1", B["s1_antIn"] - 30, B["s1_walk"] + 34, lambda n, r, t0: G.pan_t(G.ant_feet(n, r, seg(curve(FR["ant1"]), t0, n)), np.full(n, -0.15)), -24, 4, 8,
            auto=a1, desc="the ant of his size walking up the curb joint and off again: six tiny feet on grit (its speed, its distance)"),
        Bed("ant_column", B["s1_sweep0"] - 18, B["s1_sweep0"] + 44, lambda n, r, t0: G.pan_t(G.ant_feet(n, r, np.full(n, 6.0)) + G.ant_feet(n, r, np.full(n, 5.0)),
                                                                                         np.linspace(-0.7, 0.7, n)), -27, 4, 8, auto=col,
            desc="the ant column overtaking him (six ants, quicker than him): a patter of tiny feet passing"),
        # ---- 2 rain
        Bed("rain_wash", S["rain"] - 30, S["dew"] + 8, lambda n, r, t0: G.rain_wash(n, r, seg(curve(rd), t0, n)), -22.5, 20, 8, auto=0.35 + 0.65 * rd * (1 - 0.25 * leaf_in),
            desc="the rain all around at ant scale (density = the drops of the edit): a dark thudding wash + splash hiss"),
        Bed("rain_far_drops", S["rain"] - 10, S["dew"] + 10, lambda n, r, t0: far_drops(n, r, t0), -20, 6, 6,
            desc="every other drop of the edit (outside 4 AU) as a far heavy slow-motion impact: deep 'thoom' + splash, level / pan from the camera"),
        Bed("leaf_drumming", S["rain"], S["dew"] + 10, lambda n, r, t0: leaf_hits(n, r, t0), -21, 4, 6,
            desc="the drops of the edit that land on the curled dry leaf: papery 'dum' drumming over him (louder once he is under it)"),
        Bed("puddles", B["rd_D2"], S["dew"] + 8, lambda n, r, t0: G.puddle_fill(n, r, seg(curve(films_k()), t0, n)), -28, 10, 8, auto=films_k(),
            desc="puddles filling around him: trickles and small bubbly gurgles"),
        Bed("rain_air", S["rain"] - 10, S["dew"] + 6, lambda n, r, t0: G.macro_air(n, r), -31, 20, 8, desc="wet gusty air at ant height"),
        # ---- 3 the dew morning
        Bed("garden", S["dew"] - 6, S["cold"] - 4, lambda n, r, t0: G.loop("garden_insects", n, r, 1.0, start=0.5), -19, 6, 20, auto=garden,
            desc="REAL garden_insects.mp3 loop (morning garden: insects, birds; one loud close call tamed): the dew; far and faint by the stone"),
        Bed("morning_birds", S["dew"], S["monster"] + 10, lambda n, r, t0: G.dawn_air(n, r, 1.0), -29, 16, 12, desc="soft morning air + a few far small birds"),
        Bed("grass_breeze", S["dew"] - 4, S["monster"] + 8, lambda n, r, t0: np.stack([G.leaves(n, r, 70 + 40 * G.smooth_noise(n, r, 0.3), 1500, 7000) * 0.5,
                                                                                    G.leaves(n, r, 70 + 40 * G.smooth_noise(n, r, 0.3), 1500, 7000) * 0.5]),
            -31, 10, 10, desc="a breath of wind through the grass blades (tall as trees)"),
        Bed("dew_drips", S["dew"], S["monster"] + 4, lambda n, r, t0: G.dew_drips(n, r, 0.8), -30, 10, 8, desc="the wet garden after the rain: drops falling off blades here and there"),
        # ---- 4 the stone area, the centipede
        Bed("stone_air", S["monster"] - 4, S["cold"] + 8, lambda n, r, t0: G.stone_air(n, r), -27, 12, 10, auto=stone,
            desc="the quiet stone area in the shade: hushed air, a faint hollow tone off the big stone, a few distant insect ticks"),
        Bed("air_tone", B["a_end"] - 10, S["cold"] + 6, lambda n, r, t0: G.air_tone(n, r), -31, 10, 12, desc="a low air tone under the centipede scenes (never empty)"),
        Bed("ants_far", S["monster"], B["a_end"], lambda n, r, t0: G.pan_t(G.ant_feet(n, r, np.full(n, 1.7)), np.full(n, 0.45)), -36, 10, 4,
            desc="a line of ants walking across the dirt far behind him (shot A)"),
        Bed("centipede_legs", B["s4_crawls"] - 10, S["cold"], lambda n, r, t0: G.pan_t(G.loop("centipede_legs", n, r, 0.4, rate=0.8 + 0.42 * seg(sp_, t0, n)),
                                                                                    seg(curve(legs_p), t0, n)), -4, 2, 8, auto=legs,
            desc="REAL centipede_legs.mp3 loop (legs clicking like a train): level = revealed body x gait speed x distance, rate 0.8 -> 1.22 with the speed"),
        Bed("leg_clatter", B["s4_crawls"] - 10, S["cold"], lambda n, r, t0: G.pan_t(G.leg_clatter(n, r, seg(curve(np.clip(14 + 9 * legs_v, 0, 420)), t0, n)),
                                                                                 seg(curve(legs_p), t0, n)), -10, 2, 8, auto=legs,
            desc="synth chitin leg clatter on top (step rate follows the gait: pair after pair when it creeps, a roar on the bolt)"),
        Bed("train_rumble", B["k2_go"] - 6, S["cold"], lambda n, r, t0: G.train_rumble(n, r, seg(curve(tn), t0, n), seg(curve(np.clip(legs_v / 10, 0, 1)), t0, n)), -12, 2, 10,
            desc="hiding under the stone: the legs rush past outside like a train (low rumble + rail clacks)"),
        # ---- 5 the cold
        Bed("evening_air", S["cold"] - 4, B["sh5_thermal"] + 10, lambda n, r, t0: G.dawn_air(n, r, 0.5), -28, 10, 16, auto=1 - 0.7 * night,
            desc="the sunset: warm still air, a few far evening birds (going quiet as the light drains)"),
        Bed("cold_crickets", S["cold"] - 8, TOTAL, lambda n, r, t0: G.loop("cold_crickets", n, r, 1.0, start=1.0), -20, 14, 0, auto=crick,
            desc="REAL cold_crickets.mp3 loop (evening crickets + cold wind): sunset crickets -> the cold night, thinner in the thermal view, fading at dawn"),
        Bed("cold_wind", B["s5_real"] - 10, TOTAL, lambda n, r, t0: G.cold_wind(n, r, np.ones(n)), -28, 20, 0, auto=wind5, desc="cold night wind over the ground, rising as the light drains"),
        Bed("thermal_hum", B["sh5_thermal"], B["sh5_night"], lambda n, r, t0: G.thermal_hum(n, r), -36, 2, 3, desc="the thermal camera view: faint sensor hum + soft hiss"),
        Bed("glow_hum", B["sh5_thermal"], B["sh5_night"], lambda n, r, t0: G.glow_hum(n, r), -34, 4, 4, auto=glow, desc="the warm glow of his body heat, shrinking as it drains"),
        Bed("heat_wisps", B["sh5_thermal"] + 4, B["sh5_night"], lambda n, r, t0: G.heat_wisps(n, r, np.ones(n)), -31, 6, 4, auto=wisp,
            desc="his heat leaking away in wisps (soft rising airy hisses)"),
        Bed("shiver_cloth", B["s5_danger"], B["k5_walk0"] + 10, lambda n, r, t0: G.shiver_cloth(n, r, seg(curve(np.nan_to_num(FR["shiver"])), t0, n)), -35, 6, 8,
            desc="a fine fast tremor in his clothes while he shivers"),
        Bed("ant_feet_5", B["s5_real"] - 10, TOTAL, lambda n, r, t0: G.pan_t(G.ant_feet(n, r, seg(curve(a5), t0, n)), np.full(n, 0.35)), -27, 4, 4,
            desc="the ants walking: the cold ant walking up beside him, the slow ant at dawn coming to a stop, the one that walks over to tap him"),
        Bed("chewing", B["s5_youd"], B["k5_yawn0"] + 8, lambda n, r, t0: G.chew(n, r, seg(curve(chew_rate), t0, n), seg(curve(eat), t0, n)), -24, 2, 6,
            desc="munching the crumb (2.2 chews/s, 4x faster through the time-lapse)"),
        Bed("dawn_air", B["sh5_dawn"] - 8, TOTAL, lambda n, r, t0: G.dawn_air(n, r, 1.0), -26, 20, 0, desc="dawn: soft morning air, the first birds waking"),
    ]
    return L


def far_drops(n, r, t0):
    """every non-scripted ground impact of the edit outside ~4 AU, as a far heavy slow-motion drop (distance level, pan)"""
    out = np.zeros((2, n))
    for k, e in enumerate(BT.impacts):
        if e["leaf"] or e["key"]:
            continue
        f = int(e["f"])
        d, p, _ = BT.rel(f, [e["x"], e["y"], e["z"]])
        if d < 4.0:
            continue
        near = float(np.clip((14 - d) / 10, 0, 1))
        x = G.drop_impact(rng(5000 + k), 0.4 + 0.9 * e["r"], near * 0.7, 0.85)
        x = G.pan_t(x, np.full(x.shape[1], float(np.clip(p, -1, 1)) * 0.8))
        place(out, x * dbg(dist_db(d, 6.0, -20, 2)), e["f"] / FPS - t0)
    return out


def leaf_hits(n, r, t0):
    """the non-scripted drops landing on the shelter leaf (distance level, pan): the drumming"""
    out = np.zeros((2, n))
    for k, e in enumerate(BT.impacts):
        if not e["leaf"] or e["key"]:
            continue
        f = int(e["f"])
        d, p, _ = BT.rel(f, [e["x"], e["y"], e["z"]])
        x = G.leaf_drum(rng(6000 + k), 1.0, 0.7 + 0.6 * e["r"])
        place(out, pan(x, float(np.clip(p, -1, 1)) * 0.7) * dbg(dist_db(d, 4.0, -18, 3)), e["f"] / FPS - t0)
    return out


# ================================================================ events
def cam_moves():
    """soft air whooshes on every bigger camera move (found from the camera path itself: view-angle speed = turn +
    translation over the look distance + zoom), except where a designed transition already covers it"""
    p, l = BT.cam_pos, BT.cam_look
    v = np.linalg.norm(np.diff(p, axis=0), axis=1) * FPS
    v = np.nan_to_num(np.concatenate([v, v[-1:]]))
    dist = np.linalg.norm(l - p, axis=1)
    fov = np.nan_to_num(FR["camFov"], nan=40.0)
    m = BT.cam_turn() + v / np.maximum(dist, 1e-3) * 0.7 + np.abs(np.gradient(np.log(np.maximum(fov, 1)))) * FPS * 0.8
    for c in BT.cuts:
        m[max(0, c - 1):c + 2] = 0
    m = np.convolve(np.nan_to_num(m), np.ones(5) / 5, mode="same")
    skip = [(0, B["s1_f1"] + 4), (B["s4_rock"], B["a_end"] + 2), (B["bolt0"] - 4, B["bolt1"] + 4), (B["s1_sky"] - 4, SEG["rain"] + 2), (SEG["dew"] - 14, SEG["dew"] + 14),
            (SEG["monster"] - 16, SEG["monster"] + 8), (SEG["cold"] - 16, SEG["cold"] + 4), (B["s1_tilt"] - 2, B["s1_down"] + 22),
            (B["s1_sweep0"] - 4, B["s1_sweep1"] + 24), (B["s5_every"] - 6, B["s5_all"] + 2)]
    on = m > 0.35
    out = []
    i = 0
    while i < TOTAL:
        if on[i]:
            j = i
            while j < TOTAL and on[j]:
                j += 1
            if j - i >= 6 and not any(a <= (i + j) / 2 < b for a, b in skip):
                out.append((i, min(j, i + 75), float(m[i:j].max())))
            i = j
        else:
            i += 1
    return out


def shot1_cues():
    C = []
    add = C.append
    hw = human_w()
    S = SEG
    # ---- footsteps: tiny ticks along the joint
    for k, (ff, w, side) in enumerate(BT.footfalls("walk", 0, S["rain"])):
        f = int(ff)
        size = float(hw[f])
        add(Cue(f, "step", f"his tiny footstep along the curb joint ({k + 1})", g0(lambda k=k, size=size, w=w: G.step(rng(100 + k), size, "grit", 0.7 + 0.3 * w)),
                -21 + hero_d(f), p=hero_p(f, 0.7), dt=(ff - f) / FPS))
    # ---- the shrink: a whoosh falling in pitch over 'the size of an...', landing in the pause after 'ant?'
    fs, f1 = B["s1_fs"], B["s1_f1"]
    add(Cue(f1, "shrink_fall", f"'the size of an... ant?': the shrink {fs}-{f1}: a whoosh falling in pitch + a tone gliding down, a soft 'bwomp' as he lands at ant size (no static trim: the mix's dynamic protect fits it between the syllables)",
            lambda: G.shrink_fall(rng(150), fr(f1 - fs)), -13, bus="hits", vtrim=False))
    add(Cue(f1, "world_swell", "...while the world (the coin, the cap, the car wheel) swells around him: a deep growing 'whoom' peaking on the landing",
            lambda: G.world_swell(rng(151), fr(f1 - fs)), -14, bus="hits", vtrim=False))
    add(Cue(2, "hands_cloth", "he looks at his hands (tiny cloth)", g0(lambda: G.cloth(rng(152), 0.4, 0.5, 1.3)), -30))
    # ---- the ant: antennae tap his hand, he gasps and giggles
    add(Cue(B["s1_antStop"] - 6, "offer_cloth", "he holds his hand out to the ant (cloth)", g0(lambda: G.cloth(rng(153), 0.4, 0.6, 1.5)), -29, p=hero_p(B["s1_antStop"])))
    add(Cue(B["s1_touch"], "antenna_taps", "'ant?': the ant's antennae tap his hand (tap-tap-tap)", g0(lambda: G.antenna_taps(rng(154), 4, 1.0, (0.06, 0.1))), -17, bus="hits",
            p=hero_p(B["s1_touch"], 0.6)))
    add(Cue(B["s1_touch"] - 1, "gasp", "he gasps at the touch (tiny)", g0(lambda: G.gasp(rng(155), 0.2, 950.0)), -22, p=hero_p(B["s1_touch"])))
    add(Cue(B["s1_laugh"] - 2, "giggle", "...and laughs: a tiny high giggle", g0(lambda: G.tiny_laugh(rng(156), 3, 1200.0)), -21, p=hero_p(B["s1_laugh"])))
    add(Cue(B["s1_tall"] - 4, "coin_hum", "'five millimeters tall': he looks up at the coin standing like a wall (a deep soft metallic hum)", g0(lambda: G.metal_hum(rng(157), 2.4, 112.0)), -27))
    # ---- bees crossing over the curb (Life)
    for k, (f0, nf, p0, p1) in enumerate(((70, 75, -0.7, 0.5), (150, 80, -0.8, 0.4))):
        add(Cue(f0, "bee_pass", f"a bee crossing high over the curb ({k + 1})", g0(lambda k=k, nf=nf, p0=p0, p1=p1: G.bee_pass(rng(160 + k), fr(nf), p0, p1, 205 + 20 * k)), -28))
    # ---- seven hours: the time-lapse (shadows sweep round), he stops and wipes his brow
    a, b = B["s1_sweep0"], B["s1_sweep1"]
    add(Cue(a - 4, "lapse_swirl", f"'seven hours': time-lapse, the shadows sweep round ({a}-{b}): a soft swirling air rising and falling", g0(lambda: G.lapse_swirl(rng(170), fr(b - a) + 0.3)), -22))
    add(Cue(B["s1_stop"], "stop_scuff", "he stops (a small scuff)", g0(lambda: G.step(rng(171), 0.0, "grit", 0.45)), -27, p=hero_p(B["s1_stop"], 0.6)))
    add(Cue(B["s1_wipe"] + 2, "wipe_cloth", "he wipes his brow (sleeve)", g0(lambda: G.cloth(rng(172), 0.45, 0.6, 1.6)), -28, p=hero_p(B["s1_wipe"])))
    add(Cue(B["s1_wipe"] + 6, "phew", "...a tiny tired 'phew'", g0(lambda: G.tiny_exhale(rng(173), 0.45, 1.0, 2300.0)), -25, p=hero_p(B["s1_wipe"])))
    # ---- the giant dog-walker: a far step coming in, then the sneaker SLAM beside him
    for k, (tf, wp) in enumerate(BT.walker_steps()):
        f = int(tf)
        dd = BT.rel(f, wp)[0]
        if f < B["s1_stomp"] - 4:
            add(Cue(f, "giant_step_far", f"the giant dog-walker's step coming along the sidewalk (slow motion, deep, distant)",
                    g0(lambda k=k: G.lp(G.giant_stomp(rng(200 + k), 0.6, 0.72), 700, 2)), -21, p=BT.rel(f, wp)[1] * 0.5, dt=(tf - f) / FPS))
    st_ = B["s1_stomp"]
    add(Cue(st_, "shoe_swing", "the giant sneaker swings down beside him (deep descending air push)", lambda: G.shoe_swing(rng(300), fr(13)), -13))
    add(Cue(st_, "giant_stomp", "GIANT SNEAKER SLAM (REAL giant_footstep.mp3 at rate 0.8): deep slow boom + low-mid body + ground crack + grit spray",
            g0(lambda: G.giant_stomp(rng(310), 1.0, 0.8)), -2, bus="hits", p=0.1, room="street", send=0.18))
    add(Cue(st_, "low_boom", "...with a low boom under it", g0(lambda: G.low_hit(rng(311), 41.0, 1.0, 2.6)), -9, bus="hits"))
    add(Cue(st_ + 1, "debris_rain", "dust + grit raining down after the slam", g0(lambda: G.debris_rain(rng(320), 2.0, 1.0, 60)), -15, p=0.1))
    add(Cue(st_ + 1, "flinch", "he flinches back (cloth)", g0(lambda: G.cloth(rng(340), 0.35, 0.8, 1.6)), -26, p=hero_p(st_)))
    # his tiny high-pitched shouts, in the voice's pauses while he waves (stomp .. down)
    for k, (f, dur, f0, bend, vw) in enumerate(((st_ + 6, 0.3, 1600, 1.3, ("a", "e")), (B["s1_scream"] + 27, 0.36, 1750, 1.2, ("e", "i")),
                                                (B["s1_down"] - 4, 0.3, 1850, 1.25, ("a", "i")))):
        add(Cue(f, "tiny_shout", f"'scream for help': his tiny, thin, high-pitched shout {k + 1} (f0 ~{f0} Hz, dog-whistle high)",
                g0(lambda k=k, dur=dur, f0=f0, bend=bend, vw=vw: G.squeak(rng(350 + k), dur, f0, bend, vw)), -14 - 2 * k, bus="hits", p=hero_p(f, 0.6)))
    add(Cue(B["s1_scream"] - 2, "wave_cloth", "he waves both arms (cloth)", g0(lambda: G.cloth(rng(355), 0.7, 0.7, 1.6)), -27, p=hero_p(B["s1_scream"])))
    t0, t1 = B["s1_tilt"], B["s1_down"]
    add(Cue(t0, "tilt_air", f"'nobody hears you': up her 600 m leg to her face (on her phone) and back down ({t0}-{t1 + 20})", g0(lambda: G.tilt_air(rng(360), fr(t1 + 20 - t0))), -21))
    # ---- the dog: trots in (slow-mo paws + collar), ears prick, head tilt, sniffs, the leash tugs it away
    sp = FR["dog_speed"]
    k = 0
    f = B["giant_on"]
    while f < S["rain"]:
        if sp[f] > 0.05 and np.isfinite(BT.dog_nose[f, 0]):
            dd, pp = pt_rel(f, BT.dog_nose[f], 0.6)
            add(Cue(f, "paw_step", f"the giant dog's padded paw (slow motion, {k + 1})", g0(lambda k=k: G.paw_step(rng(380 + k), 1.0, 0.5)), -25 + dist_db(dd / 60.0, 3.0, -8, 2), p=pp))
            if k % 2 == 0:
                add(Cue(f + 3, "collar_jingle", "its collar tags jingle with the step (slow motion)", g0(lambda k=k: G.jingle(rng(420 + k), 3, 0.6, 1.0)), -27 + dist_db(dd / 60.0, 3.0, -8, 2), p=pp))
            k += 1
            f += 17
        else:
            f += 1
    add(Cue(B["s1_ears"], "ear_flap", "'so high': the dog pricks up its ears (a floppy leathery flap)", g0(lambda: G.ear_flap(rng(440), 0.55)), -18, bus="hits"))
    add(Cue(B["s1_ears"] + 3, "ears_jingle", "...the collar jingles", g0(lambda: G.jingle(rng(441), 4, 0.6, 1.0)), -21))
    add(Cue(B["s1_cock"], "head_tilt_jingle", "it tilts its head (collar jingle)", g0(lambda: G.jingle(rng(442), 3, 0.55, 1.0, 0.18)), -22))
    add(Cue(B["s1_sniff"], "dog_sniff", "'dog whistle': the huge nose comes down and sniffs at him (big nasal sniffs, air rushing in)",
            g0(lambda: G.dog_sniff(rng(450), 2, 0.65, 1.0)), -12, bus="hits", p=-0.1))
    add(Cue(B["s1_flinch"], "flinch_yelp", "he flinches back: a tiny 'eep!'", g0(lambda: G.tiny_voice(rng(451), 0.18, 1900.0, ("i", "e"), 1.1)), -19, bus="hits", p=hero_p(B["s1_flinch"])))
    add(Cue(B["s1_flinch"], "step_back", "...stepping back (cloth + scuff)", g0(lambda: G.addm(G.cloth(rng(452), 0.3, 0.8, 1.5), G.step(rng(453), 0.0, "grit", 0.6))), -25, p=hero_p(B["s1_flinch"])))
    add(Cue(B["s1_tug"], "leash_tug", "the leash tugs the dog away (leather creak, taut thwip, collar jerk)", g0(lambda: G.leash_tug(rng(460))), -13, bus="hits", p=-0.2))
    # ---- into the grey sky: the camera tilts up, far thunder (hand-off to the rain)
    add(Cue(B["s1_sky"], "sky_air", "tilt up to the grey sky (rising air)", g0(lambda: G.turn_air(rng(470), fr(S["rain"] - B["s1_sky"]) + 0.4, 300, 1500)), -22))
    add(Cue(B["s1_sky"] + 6, "thunder", "far thunder rolling over the grey sky (the rain is coming)", g0(lambda: G.thunder(rng(471), 4.0)), -17, bus="hits"))
    return C


def shot2_cues():
    C = []
    add = C.append
    S = SEG
    # ---- D1: the first giant drop falls in the distance and splashes into the puddle behind him
    D = {k: (B[f"rd_{k}"], BT.d["R"][f"{k}at"]) for k in ("D1", "D2", "D3")}
    f, at = D["D1"]
    d, p = pt_rel(f, at, 0.6)
    add(Cue(f, "drop_fall_1", "'rain': the first drop (bigger than him) falls from the sky with the camera (air tearing past a water balloon)",
            lambda: G.drop_fall(rng(500), fr(f - S["rain"]) + 0.3, 1.3), -16, p=p))
    add(Cue(f, "drop_impact_1", f"...and lands in the puddle behind him: a heavy slow-motion 'THOOM' + splash crown + spray ({d:.0f} AU away)",
            g0(lambda: G.drop_impact(rng(501), 1.35, 0.85, 0.7)), -5, bus="hits", p=p, room="sky", send=0.12))
    add(Cue(f + 2, "flinch_1", "he flinches (cloth)", g0(lambda: G.cloth(rng(502), 0.35, 0.8, 1.6)), -26, p=hero_p(f)))
    # ---- D2: a glass-ball drop bigger than him falls slowly beside him
    f, at = D["D2"]
    d, p = pt_rel(f, at, 0.6)
    add(Cue(f, "drop_fall_2", "'every raindrop is heavier than you': a glass-ball drop falls slowly beside him (slow low wobbling whoosh)",
            lambda: G.drop_fall(rng(510), 2.0, 1.6), -18, p=p))
    add(Cue(f - 56, "drop_shimmer", "...the falling ball glints (soft glassy shimmer)", g0(lambda: G.glass_ring(rng(511), 2.4, 1480.0, 0.6)), -27, p=p))
    add(Cue(f, "drop_impact_2", "...THOOM beside him in slow motion: deep thud, a wide crown of water, bubbly blops, spray pattering down",
            g0(lambda: G.drop_impact(rng(512), 1.1, 1.0, 0.6)), -6, bus="hits", p=p))
    add(Cue(f - 3, "gasp_2", "he gasps (tiny)", g0(lambda: G.gasp(rng(513), 0.22, 980.0)), -22, p=hero_p(f)))
    add(Cue(f + 4, "step_back_2", "he steps back from it (wet scuff)", g0(lambda: G.wet_step(rng(514), 1.0)), -25, p=hero_p(f, 0.6)))
    add(Cue(B["s23_raindrop"] + 4, "ant_scurry", "an ant runs past the lens to shelter under the leaf (tiny fast feet)",
            g0(lambda: G.pan_t(G.ant_feet(ns(1.6), rng(515), np.full(ns(1.6), 7.0)), np.linspace(0.8, -0.3, ns(1.6))) * np.sin(np.pi * np.linspace(0, 1, ns(1.6)))[None, :]), -25))
    # ---- D3: the splash beside him knocks him onto his seat; he scrambles up, runs, dives under the leaf
    f, at = D["D3"]
    d, p = pt_rel(f, at, 0.6)
    add(Cue(f, "drop_fall_3", "'each one hits you': another drop falls right beside him", lambda: G.drop_fall(rng(520), 1.3, 1.2), -17, p=p))
    add(Cue(f, "drop_impact_3", "...BOOM next to him: the splash wave knocks him off his feet (deep thud, crown, a sheet of spray)",
            g0(lambda: G.drop_impact(rng(521), 1.25, 1.0, 0.7)), -3, bus="hits", p=p))
    add(Cue(B["rb_K0"] + 6, "body_splat", "he lands on his seat in the wet (small thump, splash, cloth)", g0(lambda: G.body_splat(rng(522))), -17, p=hero_p(B["rb_K0"])))
    add(Cue(B["rb_K0"] + 2, "oof", "a tiny 'oof'", g0(lambda: G.tiny_voice(rng(523), 0.16, 1300.0, ("u", "o"), 0.85)), -22, p=hero_p(B["rb_K0"])))
    add(Cue(B["rb_UPF"], "scramble_up", "he scrambles up (cloth + wet scuffs)", g0(lambda: G.addm(G.cloth(rng(524), 0.4, 0.8, 1.5), G.wet_step(rng(525), 0.8))), -24, p=hero_p(B["rb_UPF"])))
    for k, (ff, w, side) in enumerate(BT.footfalls("run", B["rb_UPF"], B["rb_DIVE0"] + 1) + BT.footfalls("scramble", B["rb_UPF"], B["rb_DIVE0"] + 1)):
        f = int(ff)
        add(Cue(f, "wet_run_step", f"he runs at the lens through the wet (tiny splashy step {k + 1})", g0(lambda k=k: G.wet_step(rng(530 + k), 1.0)), -20 + hero_d(f), p=hero_p(f, 0.6), dt=(ff - f) / FPS))
    add(Cue(B["rb_DIVE1"], "dive_whoosh", "he dives under the dry leaf", lambda: G.dive_whoosh(rng(540), fr(B["rb_DIVE1"] - B["rb_DIVE0"]) * 0.5), -16, p=hero_p(B["rb_DIVE0"], 0.5)))
    add(Cue(B["rb_DIVE1"] - 4, "belly_slide", "...landing on his belly and sliding over the wet dirt", g0(lambda: G.belly_slide(rng(541), 0.4)), -18, p=hero_p(B["rb_DIVE1"], 0.5)))
    add(Cue(B["rb_SITF"] + 2, "sit_cloth", "he sits up under the leaf, hugging his knees (cloth)", g0(lambda: G.cloth(rng(542), 0.5, 0.7, 1.4)), -27, p=hero_p(B["rb_SITF"])))
    # ---- the drops drumming on the leaf right above him (scripted), every other leaf hit = the leaf_drumming bed
    for i in range(2):
        f = B[f"drum{i}"]
        add(Cue(f, "leaf_drum", f"a big drop drums on the leaf right over him ({i + 1})", g0(lambda i=i: G.leaf_drum(rng(550 + i), 1.0, 1.4)), -8, bus="hits", p=(-0.15, 0.15)[i]))
        add(Cue(f + 1, "drum_flinch", f"he flinches under it ({i + 1})", g0(lambda i=i: G.cloth(rng(552 + i), 0.25, 0.6, 1.6)), -28, p=hero_p(f)))
    add(Cue(B["drum1"] + 12, "relief_phew", "...then relief: a tiny exhale", g0(lambda: G.tiny_exhale(rng(555), 0.5, 1.0, 2100.0)), -24, p=hero_p(B["drum1"])))
    # the near ground impacts (< 4 AU) as their own cues
    for k, e in enumerate(BT.impacts):
        if e["leaf"] or e["key"]:
            continue
        f = int(e["f"])
        d, p = pt_rel(f, [e["x"], e["y"], e["z"]], 0.8)
        if d < 4.0:
            add(Cue(f, "near_drop", f"a drop lands close to the lens ({d:.1f} AU): a heavy slow 'thoom' + splash", g0(lambda k=k, e=e: G.drop_impact(rng(560 + k), 0.4 + 0.9 * e["r"], 1.0, 0.85)),
                    -14 + dist_db(d, 3.0, -6, 3), p=p, dt=(e["f"] - f) / FPS))
    # ---- into the drip hanging under the leaf (frame = water) -> out of the dew drop in the morning
    add(Cue(B["s23_falling"] - 8, "drip_swell", "a drip swells under the leaf's edge (a slow wet stretch)", g0(lambda: G.water_stretch(rng(570), fr(B["s23_sky"] + 8 - B["s23_falling"])) * 0.6), -27, p=0.1))
    add(Cue(S["dew"] - 1, "into_water", "the camera pushes into the drip (muffled whoosh + bloop)", lambda: G.water_pass(rng(571), 0.4, True), -14))
    return C


def shot3_cues():
    C = []
    add = C.append
    S = SEG
    db = lambda k: B[f"db_{k}"]
    add(Cue(S["dew"] + 4, "out_of_water", "out of the big dew drop into the morning lawn (the muffle opens)", lambda: G.water_pass(rng(600), 0.4, False), -15))
    for k, (ff, w, side) in enumerate(BT.footfalls("walk", S["dew"] - 2, db("stop") + 2, wmin=0.12)):
        f = int(ff)
        add(Cue(f, "step_leaf", f"his tiny footstep up the leaf ({k + 1})", g0(lambda k=k, w=w: G.step(rng(610 + k), 0.0, "leaf", 0.6 + 0.4 * w)), -23, p=hero_p(f, 0.6), dt=(ff - f) / FPS))
    add(Cue(B["s23_thirsty"] + 12, "lip_smack", "'Thirsty?': he licks his lips", g0(lambda: G.lip_smack(rng(620))), -19, bus="hits", p=hero_p(B["s23_thirsty"])))
    add(Cue(B["s23_drop"] + 1, "glass_ring", "'One drop of dew': the drop bigger than him, like a glass ball (clear glassy ring)", g0(lambda: G.glass_ring(rng(630), 2.6, 1760.0)), -21, p=0.15))
    add(Cue(db("kneel0") + 2, "kneel_cloth", "he kneels at the drop (cloth)", g0(lambda: G.cloth(rng(640), fr(db("kneel1") - db("kneel0")), 0.8, 1.4)), -26, p=hero_p(db("kneel0"))))
    add(Cue(db("kneel0") + 12, "knee_leaf", "a knee settles on the leaf", g0(lambda: G.step(rng(645), 0.0, "leaf", 0.7)), -26, p=hero_p(db("kneel0"), 0.5)))
    # touch 1: a ball of water sticks to his hand, he drinks from his palm
    add(Cue(db("u0") + 15, "water_touch", "he touches the drop (a soft wet 'plip')", g0(lambda: G.water_touch(rng(650))), -19, p=hero_p(db("u0"), 0.4)))
    add(Cue(db("u1") - 9, "blob_pull", "...a ball of water comes away stuck to his hand (gloopy 'shlup' + pop)", g0(lambda: G.blob_pull(rng(651), 0.35)), -17, p=hero_p(db("u1"), 0.4)))
    add(Cue(db("u1") + 6, "wobble_small", "the drop wobbles a little", g0(lambda: G.drop_wobble(rng(652), 1.0, 360.0, 0.6)), -27, p=0.1))
    s0, s1 = db("u1") + 16, db("u2") - 2
    sips = list(range(s0, s1, 9))[:4]
    for k, f in enumerate(sips):
        add(Cue(f, "sip", f"he sips from his palm (sip {k + 1}/{len(sips)})", g0(lambda k=k: G.water_sip(rng(655 + k))), -20, p=hero_p(f, 0.4)))
    add(Cue(db("u2") + 8, "ahh", "...a small happy 'ahh'", g0(lambda: G.tiny_exhale(rng(660), 0.4, 1.0, 1900.0)), -26, p=hero_p(db("u2"))))
    # touch 2: the water stretches after his hand like gum, snaps
    add(Cue(db("touch2"), "water_touch_2", "'be careful': he reaches again and touches it", g0(lambda: G.water_touch(rng(665))), -20, p=hero_p(db("touch2"), 0.4)))
    add(Cue(db("pull0"), "water_stretch", "...pulls back: the water stretches after his hand like gum (sticky gooey strand)", g0(lambda: G.water_stretch(rng(670), fr(db("snap") - db("pull0")))),
            -14, p=hero_p(db("pull0"), 0.4)))
    add(Cue(db("pull0") + 3, "gasp_3", "he gasps (tiny)", g0(lambda: G.gasp(rng(671), 0.2, 1000.0)), -24, p=hero_p(db("pull0"))))
    add(Cue(db("snap"), "strand_snap", "the water strand SNAPS", g0(lambda: G.strand_snap(rng(672))), -9, bus="hits", p=hero_p(db("snap"), 0.4)))
    add(Cue(db("snap") + 1, "drop_wobble", "the drop wobbles back into a ball (glassy wub-wub)", g0(lambda: G.drop_wobble(rng(673), 1.6)), -15, p=0.1))
    # 'like glue': he shakes his hand, the blob won't come off; an ant pulls its antenna out of a little drop
    add(Cue(db("shake0") + 2, "blob_shake", "'water sticks to you': he shakes his hand, the blob wobbles but stays on", g0(lambda: G.blob_shake(rng(680), 6, 7.0)), -18, p=hero_p(db("shake0"), 0.4)))
    add(Cue(B["s23_glue"] - 8, "blob_shake_2", "'like glue': shakes harder - still stuck", g0(lambda: G.blob_shake(rng(681), 5, 8.5)), -19, p=hero_p(B["s23_glue"], 0.4)))
    a0, a1 = B["dant_a0"], B["dant_a1"]
    add(Cue(a0, "ant_antenna", f"an ant pulls its antenna out of a little drop ({a0}-{a1}): a thin sticky strain, then a tiny wet 'plik'",
            g0(lambda: G.antenna_unstick(rng(685), fr(a1 - a0))), -24, p=-0.45))
    # 'fall in': stands, the foot slides into the drop, windmills, grabs a blade, pulls the foot out
    add(Cue(db("stand0") + 2, "stand_cloth", "he stands up (cloth)", g0(lambda: G.cloth(rng(690), fr(db("stand1") - db("stand0")), 0.7, 1.4)), -27, p=hero_p(db("stand0"))))
    add(Cue(db("slip") + 1, "foot_gloop", "'fall in': his foot slides into the drop - the water swallows it ('gloop')", g0(lambda: G.foot_gloop(rng(691))), -12, bus="hits", p=hero_p(db("slip"), 0.4)))
    add(Cue(db("slip") + 3, "windmill", "he windmills his arms", g0(lambda: G.windmill(rng(692), fr(db("grab") - db("slip")), 3.4)), -21, p=hero_p(db("slip"))))
    add(Cue(db("slip"), "whoa", "a tiny 'whoa!'", g0(lambda: G.tiny_voice(rng(693), 0.3, 1500.0, ("o", "a"), 0.8)), -20, bus="hits", p=hero_p(db("slip"))))
    add(Cue(db("slip") + 6, "drop_wobble_foot", "the drop wobbles around his foot", g0(lambda: G.drop_wobble(rng(694), 1.4, 300.0, 0.8)), -20, p=0.05))
    add(Cue(db("grab"), "blade_grab", "he grabs a grass blade (fibrous squeaky bend, rustle)", g0(lambda: G.blade_grab(rng(695))), -16, p=hero_p(db("grab"), 0.6)))
    add(Cue(db("pullOut") - 7, "foot_out", "he pulls his foot out (suction 'shlorp' + pop)", g0(lambda: G.blob_pull(rng(696), 0.3)), -16, p=hero_p(db("pullOut"), 0.4)))
    add(Cue(db("pullOut") + 5, "drop_wobble_out", "the drop wobbles back", g0(lambda: G.drop_wobble(rng(697), 1.3, 340.0, 0.7)), -22, p=0.1))
    add(Cue(db("safe") + 3, "relief_dew", "safe: a tiny relieved exhale", g0(lambda: G.tiny_exhale(rng(698), 0.5, 1.0, 2000.0)), -24, p=hero_p(db("safe"))))
    # ---- through the drop (hand-off to the stone area)
    add(Cue(S["monster"] - 3, "into_drop", "the camera pushes through the drop (muffled whoosh + bloop)", lambda: G.water_pass(rng(699), 0.35, True), -15))
    return C


def shot4_cues():
    C = []
    add = C.append
    S = SEG
    s4 = S["monster"]
    add(Cue(s4 + 4, "out_of_drop", "out of a dew drop by the big flat stone (the muffle opens into a hush)", lambda: G.water_pass(rng(700), 0.35, False), -17))
    # antennae probing out of the gap far behind him; he freezes, gasps, looks over his shoulder
    taste = [B["s4_crawls"] + d for d in (2, 14, 26, 37)] + [B["s4_rock"] + 4, B["s4_rock"] + 14]
    for k, f in enumerate(taste):
        add(Cue(f, "antenna_probe", f"'something crawls out from under a rock': two long antennae probe out of the gap (a soft tick + whisper, {k + 1})",
                g0(lambda k=k: G.antenna_taste(rng(710 + k), 0.8)), -25, p=(0.25, 0.4)[k % 2]))
    add(Cue(B["s4_under"] + 6, "head_slide", "the head slides out of the dark gap far behind him (dry chitin scrape)", g0(lambda: G.body_slide(rng(720), fr(B["a_end"] - B["s4_under"]), 0.6)), -28, p=0.35))
    add(Cue(B["s4_under"] - 2, "freeze_gasp", "he freezes and gasps", g0(lambda: G.gasp(rng(721), 0.22, 950.0)), -21, p=hero_p(B["s4_under"])))
    add(Cue(B["s4_rock"] - 2, "look_back", "he looks over his shoulder (cloth)", g0(lambda: G.cloth(rng(722), 0.35, 0.6, 1.5)), -28, p=hero_p(B["s4_rock"])))
    add(Cue(B["a_end"], "crash_zoom", "crash zoom into the dark gap (a rush rising into darkness, cut on a low whump)", lambda: G.riser_whoosh(rng(723), fr(B["a_end"] - B["s4_rock"] - 6), 300, 6000, 0.7), -10, split=True))
    # 'thirty legs': side-on alongside the body - the legs pass pair after pair
    sp_cam = FR["cB1_v"]
    f = B["a_end"] + 2
    k = 0
    while f < B["s4_its"]:
        v = float(sp_cam[f])
        if v > 0.5:
            add(Cue(f, "leg_pair", f"'It has thirty legs': a pair of legs steps past the lens (pair {k + 1})", g0(lambda k=k: G.centi_shuffle(rng(730 + k), 2, 1.0)), -16 - 0.15 * k,
                    p=(-0.25, 0.25)[k % 2]))
            k += 1
            f += max(3, int(round(0.6 / max(v, 1e-3) * FPS)))
        else:
            f += 1
    # 'as long as a bus': it flows past him; the air it pushes ruffles his hair
    add(Cue(B["s4_its"] + 2, "bus_gust", "'as long as a bus': the long body flows past him like a bus past a stop - a gust ruffles his hair",
            g0(lambda: G.wind_gust(rng(760), fr(B["s4_and"] - B["s4_its"]) + 0.3, 1.0, 200, 900)), -18))
    add(Cue(B["s4_its"] + 4, "body_pass", "...armoured plates sliding past (dry scrape, plate ticks)", g0(lambda: G.body_slide(rng(761), fr(B["s4_and"] - B["s4_its"]), 1.0)), -22, p=0.2))
    add(Cue(B["s4_long"], "step_back_4", "he steps back (cloth)", g0(lambda: G.cloth(rng(762), 0.4, 0.7, 1.5)), -28, p=hero_p(B["s4_long"])))
    # '500 km/h': it bolts - a huge doppler whoosh, dust blasts over him
    b0 = B["bolt0"]
    add(Cue(b0, "bolt_whoosh", "'five hundred kilometers an hour': it bolts - gone in a blink (huge doppler whoosh + sub push)", g0(lambda: G.bolt_whoosh(rng(770), fr(B["bolt1"] - b0) + 0.4)),
            -3, bus="hits"))
    add(Cue(b0 + 2, "dust_blast", "...the dust it kicks up whips back over him (gritty hiss burst, grains, low gust)", g0(lambda: G.dust_blast(rng(771), 2.2, 1.0)), -11))
    add(Cue(b0 + 4, "bolt_flinch", "he flinches at the dust (cloth)", g0(lambda: G.cloth(rng(772), 0.4, 0.8, 1.6)), -26, p=hero_p(b0)))
    add(Cue(b0 + 6, "grit_rain", "grit pattering down after it", g0(lambda: G.debris_rain(rng(773), 2.0, 1.0, 40)), -21))
    # he spins round looking for it (scramble steps, cloth); a bee far behind
    for k, (ff, w, side) in enumerate(BT.footfalls("scramble", B["spin0"], B["spin1"] + 4)):
        f = int(ff)
        add(Cue(f, "spin_step", f"he spins round looking for it (stumbling step {k + 1})", g0(lambda k=k: G.step(rng(780 + k), 0.0, "stone", 0.8)), -24, p=hero_p(f, 0.6), dt=(ff - f) / FPS))
    add(Cue(B["spin0"] + 2, "spin_cloth", "...turning on the spot (cloth)", g0(lambda: G.cloth(rng(785), fr(B["spin1"] - B["spin0"]) * 0.7, 0.6, 1.5)), -28, p=hero_p(B["spin0"])))
    add(Cue(B["s4_car"] - 10, "bee_far", "a bee crossing far behind him", g0(lambda: G.bee_pass(rng(786), 2.8, 0.6, -0.4, 230.0)), -31))
    # it is back: dashes in and skids to a stop right behind him
    add(Cue(B["k2_stop"] - 2, "skid_stop", "it dashes back in and skids to a stop behind him (legs scrabble, gritty skid, dust)", g0(lambda: G.skid_stop(rng(790))), -12, bus="hits", p=-0.2))
    add(Cue(B["s4_centipede"] - 7, "terror_gasp", "'It's a centipede': his terrified gasp", g0(lambda: G.gasp(rng(791), 0.25, 900.0)), -19, p=hero_p(B["s4_centipede"])))
    add(Cue(B["s4_centipede"] - 3, "fang_hiss", "...the zoom onto its head and venom fangs: a dry menacing hiss", g0(lambda: G.fang_hiss(rng(792), 1.0)), -15))
    for k, f in enumerate((B["s4_centipede"] + 5, B["s4_centipede"] + 15)):
        add(Cue(f, "fang_click", f"the fangs click ({k + 1})", g0(lambda k=k: G.fang_click(rng(793 + k))), -12, bus="hits"))
    # 'hunts things exactly your size': it turns to him, antennae feeling
    add(Cue(B["k2_turn0"], "turn_slide", "it turns toward him (body scrape, legs shifting)", g0(lambda: G.addm(G.body_slide(rng(800), fr(B["k2_turn1"] - B["k2_turn0"]), 0.8), G.centi_shuffle(rng(801), 5, 0.8))), -21, p=-0.2))
    for k, f in enumerate((B["s4_hunts"] + 4, B["s4_exactly"] - 2, B["s4_exactly"] + 10, B["s4_size"] - 4)):
        add(Cue(f, "antenna_feel", f"its antennae feel the air toward him ({k + 1})", g0(lambda k=k: G.antenna_taste(rng(805 + k), 1.0)), -21, p=(-0.3, 0.1)[k % 2]))
    for k, (ff, w, side) in enumerate(BT.footfalls("walk", B["walk_in0"], B["crawl0"] + 2, wmin=0.2)):
        f = int(ff)
        add(Cue(f, "walk_in_step", f"he backs toward the pebble, scared (step {k + 1})", g0(lambda k=k: G.step(rng(810 + k), 0.0, "stone", 0.7)), -24, p=hero_p(f, 0.6), dt=(ff - f) / FPS))
    add(Cue(B["crawl0"] - 6, "crouch", "he drops to all fours (cloth)", g0(lambda: G.cloth(rng(815), 0.4, 0.8, 1.5)), -25, p=hero_p(B["crawl0"])))
    # 'so you hide under a stone': crawling in (hands + knees), curling up
    f = B["crawl0"] + 7.0
    k = 0
    while f < B["crawl1"] - 2:
        add(Cue(int(f), "crawl_pat", f"he crawls in under the pebble on hands and knees (pat {k + 1})", g0(lambda k=k: G.crawl_pat(rng(820 + k), 1.0)), -21, p=hero_p(int(f), 0.4),
                dt=(f - int(f)) / FPS))
        f += 0.21 * FPS
        k += 1
    add(Cue(B["hide0"], "curl_up", "he curls up (cloth)", g0(lambda: G.cloth(rng(840), 0.45, 0.7, 1.3)), -26, p=hero_p(B["hide0"])))
    add(Cue(B["k2_go"] + 6, "slot_dust", "outside the legs hammer past like a train: dust blown in under the stone", g0(lambda: G.dust_blast(rng(845), 1.8, 0.6)), -18))
    add(Cue(B["k2_go"] + 2, "slot_debris", "grit shaken loose rains down", g0(lambda: G.debris_rain(rng(846), 2.6, 1.0, 45)), -19))
    add(Cue(B["k2_go"] + 8, "heartbeat", "his tiny heart pounding", g0(lambda: G.heartbeat_thump(rng(847))), -24))
    add(Cue(B["exhale"] + 2, "exhale_4", "'until it's gone': he breathes out", g0(lambda: G.tiny_exhale(rng(850), 0.6, 1.0, 2000.0)), -23, p=hero_p(B["exhale"])))
    # push toward the bright warm opening (-> the sunset)
    add(Cue(S["cold"] - 16, "to_light", "push toward the bright warm opening (a warm swirling swell into the glare)", g0(lambda: G.lapse_swirl(rng(860), 1.3)), -17))
    return C


def shot5_cues():
    C = []
    add = C.append
    S = SEG
    s5 = S["cold"]
    # crawl out, stand, stretch
    f = s5 + 1.0
    k = 0
    while f < B["k5_rise"] - 1:
        add(Cue(int(f), "crawl_out", f"he crawls out from under the pebble (pat {k + 1})", g0(lambda k=k: G.crawl_pat(rng(900 + k), 1.0)), -23, p=hero_p(int(f), 0.4), dt=(f - int(f)) / FPS))
        f += 0.18 * FPS
        k += 1
    add(Cue(B["k5_rise"] + 2, "rise_cloth", "he gets up (cloth)", g0(lambda: G.cloth(rng(910), fr(B["k5_stand"] - B["k5_rise"]), 0.7, 1.4)), -27, p=hero_p(B["k5_rise"])))
    add(Cue(B["k5_stand"], "stretch", "he stretches in the last warm light (cloth)", g0(lambda: G.cloth(rng(911), 0.8, 0.6, 1.3)), -28, p=hero_p(B["k5_stand"])))
    add(Cue(B["k5_stand"] + 2, "mmh", "...a tiny contented 'mmh'", g0(lambda: G.tiny_voice(rng(912), 0.35, 1050.0, ("u", "u"), 0.85, 1.0, 0.25)), -25, p=hero_p(B["k5_stand"])))
    # 'the real danger starts': the light drains, cold gust, he hugs himself, teeth chatter
    add(Cue(B["s5_real"] - 2, "cold_gust", "'the real danger starts': the light drains - a cold gust", g0(lambda: G.wind_gust(rng(915), 1.8, 1.0, 300, 1400)), -18))
    add(Cue(B["s5_danger"] + 2, "hug_self", "he hugs himself (cloth)", g0(lambda: G.cloth(rng(916), 0.5, 0.8, 1.4)), -26, p=hero_p(B["s5_danger"])))
    r = rng(940)
    f = B["s5_starts"]
    k = 0
    while f < B["k5_walk0"] - 6:
        sh = float(np.nan_to_num(FR["shiver"][f]))
        if sh > 0.2:
            dur = float(r.uniform(0.4, 0.7))
            add(Cue(f, "teeth_chatter", f"shivering: his tiny teeth chatter (burst {k + 1})", g0(lambda k=k, dur=dur: G.teeth_chatter(rng(950 + k), dur)), -18 + 6 * math.log10(max(sh, 0.3)),
                    p=hero_p(f, 0.5)))
            k += 1
        f += int(r.uniform(28, 46))
    # 'tiny bodies lose heat': the thermal view on (flash), heat drains away, back to night (flash)
    add(Cue(B["sh5_thermal"], "thermal_on", "'because tiny bodies lose heat': the thermal view switches on (soft electronic shift, the flash)", lambda: G.thermal_switch(rng(995)), -9, bus="hits"))

    def thermal_off():
        x, pre = G.thermal_switch(rng(996))
        return x[:, ::-1] * 0.8, x.shape[1] / SR - pre
    add(Cue(B["sh5_night"], "thermal_off", "back to the moonlit night (the switch reversed into the second flash)", thermal_off, -15, bus="hits"))
    # 'to stay warm': looks round, walks to the crumb, hugs it, bites, munches
    add(Cue(B["s5_to"] + 3, "look_round", "he looks round (cloth)", g0(lambda: G.cloth(rng(1000), 0.4, 0.6, 1.4)), -28, p=hero_p(B["s5_to"])))
    for k, (ff, w, side) in enumerate(BT.footfalls("walk", B["k5_walk0"] - 4, B["k5_walk1"] + 4, wmin=0.15)):
        f = int(ff)
        add(Cue(f, "walk_step_5", f"he walks to the bread crumb (tiny step {k + 1})", g0(lambda k=k: G.step(rng(1010 + k), 0.0, "grit", 0.8)), -23, p=hero_p(f, 0.6), dt=(ff - f) / FPS))
    add(Cue(B["k5_walk1"] - 2, "crumb_hug", "he hugs the crumb as big as himself (crusty scrape)", g0(lambda: G.crumb_crunch(rng(1020), 0.7, 1.4)), -19, p=hero_p(B["k5_walk1"], 0.4)))
    tc, crate = clock5()
    # the big bites: bite = 0.5 + 0.5 sin(2 pi 0.55 tc) peaks (shots5_plan hero5), from 'you'd' until the yawn
    f0b = B["s5_youd"] + 6
    peaks = []
    ph = 2 * np.pi * 0.55 * tc
    for f in range(f0b, B["k5_yawn0"] - 2):
        if np.floor((ph[f] - np.pi / 2) / (2 * np.pi)) > np.floor((ph[f - 1] - np.pi / 2) / (2 * np.pi)):
            peaks.append(f)
    for k, f in enumerate(peaks):
        add(Cue(f, "crumb_bite", f"'eat your own weight in food': a big crunchy bite ({k + 1}{', time-lapse' if crate[f] > 1.5 else ''})",
                g0(lambda k=k: G.crumb_crunch(rng(1030 + k), 1.0, 1.0)), -16 - (2 if crate[f] > 1.5 else 0), p=hero_p(f, 0.4)))
    add(Cue(B["s5_every"] - 3, "lapse_5", "'every couple of hours': time-lapse - the moon races up the sky (swirling air)", g0(lambda: G.lapse_swirl(rng(1060), fr(B["s5_all"] - B["s5_every"]) + 0.4)), -20))
    for k, c in enumerate([c for c in BT.crumbs if c["eat"]]):
        f = int(c["eat"])
        add(Cue(f - 3, "snatch", f"his hand darts out and snatches another crumb ({k + 1})", g0(lambda k=k: G.addm(G.cloth(rng(1070 + k), 0.15, 0.6, 1.8), G.crumb_crunch(rng(1075 + k), 0.6, 0.5)))
                , -20, p=hero_p(f, 0.4)))
    add(Cue(B["k5_kneel0"] + 2, "kneel_5", "he sinks to his knees, still munching (cloth)", g0(lambda: G.cloth(rng(1080), 0.45, 0.7, 1.4)), -28, p=hero_p(B["k5_kneel0"])))
    # 'all night long': a yawn, flops asleep on the crumb, a tiny snore
    add(Cue(B["k5_yawn0"] + 1, "yawn", "'all night long': he yawns (tiny, high, breathy)", g0(lambda: G.yawn(rng(1090), fr(B["k5_yawn1"] - B["k5_yawn0"]) + 0.2, 880.0)), -19, p=hero_p(B["k5_yawn0"])))
    add(Cue(B["k5_sleep1"] - 8, "flop", "he flops asleep face-down on the crumb (soft thump, cloth)", g0(lambda: G.body_land(rng(1091), 0.6)), -24, p=hero_p(B["k5_sleep1"], 0.4)))
    add(Cue(B["sh5_dawn"] - 3, "snore", "a tiny snore", g0(lambda: G.snore(rng(1092))), -24, p=hero_p(B["sh5_dawn"], 0.4)))
    # dawn: frost glints, the slow ant, the sun touches them, the ant taps the sleeper's head
    add(Cue(B["s5_wait"] - 6, "frost_glint", "'wait for the sun': the first sun touches the frost (tinkling glints)", g0(lambda: G.frost_glint(rng(1100), 1.8)), -24))
    sn = [f for f in range(B["s5_sunW"], TOTAL) if BT.F["dawn"][f] is not None and BT.F["dawn"][f][1]["sniff"]]
    t0 = sn[0] if sn else B["s5_sunW"] + 9
    for k, f in enumerate((t0 + 1, t0 + 8)):
        add(Cue(f, "antenna_tap_end", f"the ant taps the sleeper's head with its antenna ({k + 1})", g0(lambda k=k: G.antenna_taps(rng(1110 + k), 2, 1.0, (0.09, 0.12))), -15, bus="hits", p=-0.3))
    add(Cue(t0 + 16, "sleepy_mm", "a sleepy tiny 'mm?'", g0(lambda: G.tiny_voice(rng(1115), 0.3, 1000.0, ("u", "u"), 1.15, 1.0, 0.3)), -24, p=hero_p(t0)))
    return C


def move_cues():
    C = []
    for k, (a, b, pk) in enumerate(cam_moves()):
        dur = fr(b - a) + 0.25
        lv = float(np.clip(-35 + 4.5 * math.log2(max(pk, 0.35) / 0.35), -35, -24))
        C.append(Cue(a, "cam_air", f"camera move {a}-{b} (view speed peak {pk:.1f}): a soft air movement", g0(lambda k=k, dur=dur: G.turn_air(rng(1200 + k), dur, 260, 1300)), lv))
    return C


def cues():
    return shot1_cues() + shot2_cues() + shot3_cues() + shot4_cues() + shot5_cues() + move_cues()


# ================================================================ render
ROOMS = {
    "street": dict(rt60=1.6, seed=31, pre=0.03, hf=1.6, early=[(0.06, 0.35, -0.5), (0.11, 0.3, 0.55), (0.19, 0.2, -0.1)]),
    "sky": dict(rt60=2.6, seed=34, pre=0.03, hf=1.0, early=[(0.05, 0.3, -0.5), (0.09, 0.25, 0.5)]),
}
BED_OFFSET, EVENT_OFFSET = 8.0, 8.0      # dB on every bed / event level above (the whole design sits this much closer to the voice)
TRIM_REQ = {"main": 2.0, "hits": 3.0}   # min LU the voice stays above each event (speech band, pre-duck) on spoken words
SPEECH_BAND = (250.0, 5000.0)
TRIM_MAX = 12.0
BUS_CEIL = 10 ** (-7 / 20)              # SFX bus sample ceiling before the master gain
PEAK_CAP = 10 ** (-10 / 20)             # max sample peak of one event before the master gain
END_FADE = 0.45                         # s: the short tail into the last frame (the last image holds 1 s after the voice)


def source_hash():
    h = hashlib.sha1()
    for f in ("sfx_ant2.py", "sfx_ant2_gen.py", "dsp_ant2.py", "beats_ant2.py"):
        h.update(open(os.path.join(HERE, f), "rb").read())
    h.update(open(beats_ant2.CACHE, "rb").read())
    for f in sorted(os.listdir(G.ASSET_DIR)):
        s = os.stat(os.path.join(G.ASSET_DIR, f))
        h.update(f"{f}{s.st_size}{int(s.st_mtime)}".encode())
    return h.hexdigest()[:12]


def soft_clip(x, c, knee=0.6):
    k = knee * c
    a = np.abs(x)
    over = a > k
    y = x.copy()
    y[over] = np.sign(x[over]) * (k + (c - k) * np.tanh((a[over] - k) / (c - k)))
    return y


def bed_gate(a, b, xa, xb):
    t = np.arange(N) / SR * FPS
    up = np.clip((t - (a - xa / 2)) / max(xa, 1e-6), 0, 1) if a > 0 else np.ones(N)
    dn = 1 - np.clip((t - (b - xb / 2)) / max(xb, 1e-6), 0, 1) if b < TOTAL else np.ones(N)
    return np.sqrt(np.minimum(up, dn))


def zp(x, f, kind):
    """zero-phase Butterworth (4th order, run forward + back): bands that add back up without phase smear"""
    from scipy import signal as sg
    return sg.sosfiltfilt(sg.butter(2, f, btype=kind, fs=SR, output="sos"), x, axis=-1)


def voice_trim(x, t0, vmom, vmask, bus):
    """gain (dB, <= 0) so the voice stays TRIM_REQ LU above x in the speech band on spoken words"""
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


def render(v_ref, log=print, vmom=None, vmask=None):
    """v_ref = integrated loudness of the voice (as stereo); vmom / vmask = the voice's speech-band momentary loudness
    (10 ms hop, window centres at 0.2 + i * 0.01 s) and the spoken-word mask, for the auto trim.
    Returns ({'main', 'hits'} stereo buses, cue list)."""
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
        log(f"  bed {bd.name} {bd.a}-{bd.b}")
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
            x = lp(x, c.lpf, 1)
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
                # big hits: the low weight (< 220 Hz) and the air (> 5.5 kHz) keep their level, only the speech band is trimmed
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
    tail = np.ones(N)
    k0 = N - ns(END_FADE)
    tail[k0:] = (0.5 + 0.5 * np.cos(np.pi * np.arange(N - k0) / (N - k0))) ** 1.5
    for k in bus:
        bus[k] = soft_clip(hp(bus[k], 25, 2), BUS_CEIL) * tail[None, :]
        bus[k] = fades(bus[k], 0.002, 0.003)
    return bus, BL + C


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:  # noqa
        pass
    import mix_ant2
    from dsp_ant2 import write_wav
    v = st(mix_ant2.voice_for_mix())
    buses, C = render(integrated(v), print)
    os.makedirs(AUD, exist_ok=True)
    write_wav(os.path.join(AUD, "sfx.wav"), buses["main"] + buses["hits"])
    for c in sorted(C, key=lambda c: c.t):
        print(f"{c.t:7.3f}  {c.frame:5d}  {c.name:<16} {c.lvl:+4.0f} {c.trim:+5.1f}  {c.desc}")
    print(f"wrote {os.path.join(AUD, 'sfx.wav')} (dry, before ducking; run mix_ant2.py for the mix)")


if __name__ == "__main__":
    main()
