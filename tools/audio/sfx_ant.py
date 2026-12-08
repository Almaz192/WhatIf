# What If video 01 "Ant" SFX: every sound effect + ambience bed as a cue list timed to the edit (engine adapted from
# <ROOT>/GlitchHistory/tools/audio/sfx_onoda.py). The REAL recorded-sounding loops / one-shots of assets/sfx (ElevenLabs Sound
# Effects: street_ground, garden_insects, giant_footstep, centipede_legs, cold_crickets) are the main beds and hits; the
# synthesized layers (sfx_ant_gen.py) sit over them. Every cue is timed by beats_ant.py (= the frames of the TS edit:
# word anchors, shot beats, the shrink / tilt / jaws / drop / centipede / thermal curves, the camera path, the hero's
# walk + run heel strikes, the giant's steps), rendered into two stereo buses (main + hits; hits are ducked less).
# Levels: an EVENT's level is its max momentary loudness in LU vs the voice's integrated loudness; a BED's level is its
# integrated loudness vs the voice (before its automation curve). Every event is auto-trimmed so the voice stays on top.
#   python tools/audio/sfx_ant.py   -> videos/01-ant/audio/sfx.wav (dry, before ducking) + cue printout
import hashlib
import math
import os
import sys
import zlib
import numpy as np
from dsp import SR, ns, rng, dbg, lp, hp, bp, pan, st, place, fades, make_ir, convolve_st, momentary, momentary_max, integrated
import sfx_ant_gen as G
import beats_ant

BT = beats_ant.Beats()
B = BT.B
FPS = beats_ant.FPS
DUR = BT.DUR
N = ns(DUR)
HERE = os.path.dirname(os.path.abspath(__file__))
AUD = beats_ant.AUD
TOTAL = BT.TOTAL
SEG = BT.SEG
FR = BT.fr


def fr(f):
    return f / FPS


class Cue:
    def __init__(self, frame, name, desc, gen, lvl, p=0.0, room=None, send=0.0, bus="main", cut=None, lpf=None, dt=0.0, kind="event"):
        self.frame, self.t = frame, frame / FPS + dt
        self.name, self.desc, self.gen, self.lvl = name, desc, gen, lvl
        self.p, self.room, self.send, self.bus, self.cut, self.lpf, self.kind = p, room, send, bus, cut, lpf, kind
        self.trim, self.measured = 0.0, None


class Bed:
    """(name, frames [a, b), gen(n, r, t0) -> stereo, level LU vs voice (integrated, before `auto`), fade-in / -out frames,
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


def hero_p(f, k=0.8):
    return BT.hero_rel(f)[1] * k


_VENV = None


def voice_env():
    """the voice's 10 ms level (dB re its 90th percentile), from the voice file itself"""
    global _VENV
    if _VENV is None:
        from scipy import ndimage
        import mix_ant
        v = mix_ant.load_voice()
        e = np.sqrt(ndimage.uniform_filter1d(v ** 2, ns(0.03))[::ns(0.01)])
        db = 20 * np.log10(e + 1e-9)
        _VENV = db - np.percentile(db[db > -80], 90)
    return _VENV


def pause_before(t, back=0.9, thr=-30.0, minlen=0.12):
    """(start, end) s of the last real pause in the voice (>= minlen s, quieter than thr dB) that ends before t (and
    after t - back); falls back to (t - 0.3, t)"""
    e = voice_env()
    q = e < thr
    best = None
    i = max(0, int((t - back) / 0.01))
    while i < min(len(q), int(t / 0.01)):
        if q[i]:
            j = i
            while j < len(q) and q[j]:
                j += 1
            if (j - i) * 0.01 >= minlen and j * 0.01 <= t + 0.05:
                best = (i * 0.01, j * 0.01)
            i = j
        else:
            i += 1
    return best or (t - 0.3, t)


# ================================================================ automation curves (per frame)
def human_w():
    """1 while he is person-sized, 0 at ant size (log of the hero scale k = 350 -> 1)"""
    k = np.maximum(FR["shK"], 1.0)
    return np.clip((np.log(k) - np.log(12)) / (np.log(350) - np.log(12)), 0, 1)


def legs_auto():
    """the centipede legs loop: revealed body x gait speed x distance to the nearest body point (per frame, linear)"""
    g = np.zeros(TOTAL)
    for f in range(SEG["monster"], TOTAL):
        if not np.isfinite(BT.c_near[f, 0]):
            continue
        rev = min(1.0, FR["cReveal"][f] / 15.0)
        sp = min(1.0, FR["cSpeed"][f] / 10.0)
        # perceived distance: the physical one scaled by the lens (the telephoto shots read close-up)
        fov = FR["camFov"][f] if np.isfinite(FR["camFov"][f]) else 45.0
        d = BT.c_near[f, 0] * math.tan(math.radians(fov) / 2) / math.tan(math.radians(22.5))
        g[f] = (rev ** 0.6) * (0.06 + 0.94 * sp ** 0.9) * dbg(dist_db(d, 9.0, -14, 7))
    return np.convolve(g, np.ones(5) / 5, mode="same")


def legs_pan():
    p = np.zeros(TOTAL)
    for f in range(SEG["monster"], TOTAL):
        if np.isfinite(BT.c_near[f, 0]):
            p[f] = BT.rel(f, BT.c_near[f, 1:])[1] * 0.8
    return np.convolve(p, np.ones(7) / 7, mode="same")


def train_near():
    n = np.zeros(TOTAL)
    for f in range(SEG["monster"], TOTAL):
        if np.isfinite(BT.c_near[f, 0]):
            n[f] = float(np.clip((14.0 - BT.c_near[f, 0]) / 11.0, 0, 1))
    return np.convolve(n, np.ones(5) / 5, mode="same")


def cam_height(ground):
    return np.nan_to_num(BT.cam_pos[:, 1] - ground)


def glow_auto():
    """mirrors shots45.tsx heroGlow (private there): 0.85 + a swell on 'but you do', draining while the camera rises"""
    a = B
    sw = rampf(a["s4_butYou"] - 4, a["s4_doo"]) * (1 - rampf(a["s4_doo"] + 8, a["s4_shrew"]))
    g = (0.85 + 0.3 * sw) * (1 + (0.3 - 1) * rampf(a["s4_smallest"], a["s4_getYou"]))
    return g * rampf(B["th"] - 2, B["th"] + 6)


# ================================================================ beds
def beds():
    hw = human_w()
    ant_w = np.sqrt(np.clip(1 - hw, 0, 1))
    dive = FR["dive"]
    end1 = SEG["crater"]
    # into the crack: the street darkens over the last frames of shot 1
    crack = 1 - 0.85 * rampf(B["s1_plunge"], end1)
    # the two big stomps: the street beds dip for a moment after each boom (the world rings)
    fa = np.arange(TOTAL)
    for f_, k_ in BT.stomps[:2]:
        crack = crack * (1 - 0.45 * np.where(fa >= f_, np.exp(-np.maximum(fa - f_, 0) / 22.0), 0) * np.clip((fa - f_ + 2) / 2, 0, 1))
    tilt = FR["tilt"]
    cloud = FR["cloud"]
    garden = np.ones(TOTAL)
    garden *= rampf(end1 - 2, end1 + 22) * 0.75 + 0.25 * rampf(end1 - 2, end1 + 2)    # opens as we rise out of the shadow
    garden *= 1 + 0.25 * rampf(SEG["dew"] - 8, SEG["dew"] + 20)                         # a little fuller in the grass
    # shot 4: the cloud, then the planned silence (only a low air tone), insects creep back faintly later
    sil0, sil1 = B["s4_then"], B["s4_crawls"]
    gq = 1 - 0.93 * rampf(SEG["monster"] + 2, sil0 + 18)
    gq = gq + 0.12 * rampf(B["s4_has"], B["s4_bus"]) * (1 - rampf(B["k4_run"], B["k4_land"]))
    garden = np.where(np.arange(TOTAL) >= SEG["monster"], garden * gq, garden)
    night = FR["night"]
    h5 = cam_height(BT.hero_pos[B["k5_sit1"], 1])
    rise = np.clip(np.log(np.maximum(h5, 1.0)) / np.log(230.0), 0, 1) * (np.arange(TOTAL) >= B["rise0"])
    rise[B["end_from"]:] = rise[B["end_from"] - 1]                                     # (no camera on the end card: hold)
    th = rampf(B["th"] - 3, B["th"] + 4)
    fade = 1 - 0.55 * rampf(B["fade0"], B["end_from"])
    crick = (0.55 + 0.45 * night) * (1 - 0.2 * th) * (1 - 0.55 * rise ** 1.3) * fade
    crick *= 1 - 0.75 * rampf(B["end_from"] + 20, TOTAL - 10)
    wind5 = np.clip(0.35 + 0.35 * night + 0.6 * rise, 0, 1.2) * fade
    legs = legs_auto()
    tn = train_near()
    sp_ = curve(np.clip(FR["cSpeed"] / 10.0, 0, 1))
    L = [
        # ---- shot 1: the street, human size -> ant size
        Bed("street_human", 0, 34, lambda n, r, t0: G.hp(G.loop("street_ground", n, r, 1.0, start=2.0), 140, 2), -23, 0, 10, auto=hw,
            desc="REAL street_ground.mp3 as heard from head height (low end thinned): the sidewalk at normal size"),
        Bed("street_ant", 6, end1, lambda n, r, t0: G.loop("street_ground", n, r, 1.0, rate=seg(curve(1 - 0.3 * (1 - hw)), t0, n), start=6.0), -20, 4, 4,
            auto=ant_w * crack, desc="REAL street_ground.mp3, varispeed 1.0 -> 0.7 as the world swells (deeper, slower): the street from the ground"),
        Bed("giant_rumble", 0, end1, lambda n, r, t0: G.deep_rumble(n, r), -27, 0, 6, auto=(0.25 + 0.75 * ant_w) * crack * (1 + 0.5 * tilt),
            desc="a slow deep rumble of the giant world (traffic heard by an ant), swelling as he shrinks and on the tilt up the leg"),
        Bed("macro_air", 20, end1, lambda n, r, t0: G.macro_air(n, r), -31, 20, 6, auto=ant_w * crack, desc="close ground air at ant height, a grain ticking past now and then"),
        # ---- shots 2-3: the garden (crater, grass, dew) and the start of shot 4
        Bed("garden", end1 - 4, B["k4_land"] + 20, lambda n, r, t0: G.loop("garden_insects", n, r, 1.0, start=0.5), -19, 4, 20, auto=garden,
            desc="REAL garden_insects.mp3 loop (garden ground, insects, birds; one loud close call tamed): crater + grass; in shot 4 the cloud and the silence pull it almost out"),
        Bed("sand_air", end1, SEG["dew"] + 6, lambda n, r, t0: G.sand_air(n, r), -30, 20, 10, desc="warm still air over the golden dirt, a few grain ticks"),
        Bed("crater_trickles", end1 + 40, SEG["dew"], lambda n, r, t0: G.crater_trickles(n, r, 0.45), -31, 10, 10, desc="the crater's own small trickles of grains somewhere on the slope (CraterZone trickle)"),
        Bed("grass_breeze", SEG["dew"] - 4, SEG["monster"] + 6, lambda n, r, t0: np.stack([G.leaves(n, r, 70 + 40 * G.smooth_noise(n, r, 0.3), 1500, 7000) * 0.5,
                                                                                            G.leaves(n, r, 70 + 40 * G.smooth_noise(n, r, 0.3), 1500, 7000) * 0.5]),
            -32, 10, 10, desc="a breath of wind through the grass blades (tall as trees)"),
        # ---- shot 4: the stone, the silence, the centipede
        Bed("air_tone", SEG["monster"], B["shot5_from"] + 10, lambda n, r, t0: G.air_tone(n, r), -27, 12, 16,
            auto=0.55 + 0.45 * rampf(B["s4_then"] - 4, B["s4_then"] + 12) * (1 - 0.6 * rampf(B["s4_has"], B["s4_bus"])),
            desc="the planned silence before the centipede: only a low air tone (never empty), under the stone to the end of shot 4"),
        Bed("centipede_legs", B["s4_crawls"], B["kc_cross"] + 90, lambda n, r, t0: G.pan_t(G.loop("centipede_legs", n, r, 0.4, rate=0.8 + 0.42 * seg(sp_, t0, n)),
                                                                                          seg(curve(legs_pan()), t0, n)),
            -9, 2, 10, auto=legs, desc="REAL centipede_legs.mp3 loop (legs clicking like a train): level = revealed body x gait speed x distance, "
                                       "rate 0.8 -> 1.22 with the speed; rises as it pours out, idles while it stands, roars over the slot"),
        Bed("train_rumble", B["k4_land"] - 10, B["kc_cross"] + 90, lambda n, r, t0: G.train_rumble(n, r, seg(curve(tn), t0, n), seg(sp_, t0, n)), -13, 4, 14,
            desc="the legs rushing overhead like a train: low rumble + rail clacks (ta-dum) while the body pours over the slot"),
        # ---- shot 5: sunset, night, thermal, the rise
        Bed("cold_crickets", B["shot5_from"] - 6, TOTAL, lambda n, r, t0: G.loop("cold_crickets", n, r, 1.0, start=1.0), -20, 24, 6, auto=crick,
            desc="REAL cold_crickets.mp3 loop (cold evening crickets + wind), fuller with the night, thinner as the camera rises, fades away on the end card"),
        Bed("cold_wind", B["shot5_from"] + 10, B["end_from"] + 30, lambda n, r, t0: G.cold_wind(n, r, np.ones(n)), -29, 20, 20, auto=wind5,
            desc="cold wind over the ground; rises with the night and the rise into the sky"),
        Bed("thermal_hum", B["th"], B["end_from"], lambda n, r, t0: G.thermal_hum(n, r), -37, 3, 8, desc="the thermal camera view: faint sensor hum + soft hiss"),
        Bed("glow_hum", B["th"], B["end_from"], lambda n, r, t0: G.glow_hum(n, r), -34, 4, 10, auto=glow_auto(), desc="the warm glow of your body heat (swells on 'but you do', drains as you shrink to a dot)"),
        Bed("shiver_cloth", B["k5_shiver"], B["end_from"], lambda n, r, t0: G.shiver_cloth(n, r, seg(curve(FR["shiver"]), t0, n)), -36, 6, 8,
            desc="a fine fast tremor in his clothes while he shivers"),
        Bed("ant_feet", B["ka_f0"] - 4, B["ka_f1"] + 30, lambda n, r, t0: G.pan_t(G.ant_feet(n, r, seg(curve(FR["antSpeed"]), t0, n)), np.full(n, 0.35)), -27, 2, 6,
            desc="the ant walking in along the rim: six tiny feet ticking on grit (follows its speed)"),
        Bed("dawn_air", B["end_from"] - 4, TOTAL, lambda n, r, t0: G.dawn_air(n, r), -27, 20, 0, desc="the sunrise end card: soft morning air, far birds waking"),
    ]
    return L


# ================================================================ events
def shot1_cues():
    C = []
    add = C.append
    hw = human_w()
    # ---- footsteps: a person on the sidewalk -> tiny ticks once small
    for k, (ff, w, side) in enumerate(BT.footfalls("walk", 0, SEG["crater"])):
        f = int(ff)
        size = float(hw[f])
        d, p, _ = BT.hero_rel(f, 0.05)
        sfc = "concrete" if size > 0.5 else "grit"
        add(Cue(f, "step", f"his footstep (step {k + 1}, size {size:.2f}: {'a person on the sidewalk' if size > 0.5 else 'ant size: a tiny crisp tick'})",
                g0(lambda k=k, size=size, sfc=sfc, w=w: G.step(rng(100 + k), size, sfc, 0.7 + 0.3 * w)), (-18 if size > 0.5 else -20) + dist_db(d, 4.0, -8, 2),
                p=p * 0.7, dt=(ff - f) / FPS))
    # ---- the shrink: rising whoosh + pitch-up, and the world swelling. The riser climbs quietly under "the size of an..."
    # and blooms in the voice's real pause before "ant?" (found in the voice itself), where it pips as he lands
    fs, f1 = B["s1_fs"], B["s1_f1"]
    g0_, g1_ = pause_before(f1 / FPS + 0.15)
    t_end = g1_ - 0.05
    d = t_end - fs / FPS
    xf = 0.05

    def riser_part(bloom):
        x, an = G.shrink_riser(rng(150), d)
        t = np.arange(x.shape[1]) / SR + (t_end - an)
        m = np.clip((t - g0_) / xf, 0, 1)
        return (x * (m if bloom else 1 - m)[None, :], an)
    add(Cue(int(round(t_end * FPS)), "shrink_riser", f"'the size of an... ant?': the shrink {fs}-{f1}: a rising whoosh + pitch-up glide climbing under the words",
            lambda: riser_part(False), -15, bus="hits", dt=t_end - round(t_end * FPS) / FPS))
    add(Cue(int(round(t_end * FPS)), "shrink_bloom", f"...blooming in the voice's pause before 'ant?' ({g0_:.2f}-{g1_:.2f} s), a tiny pip as he lands at ant size",
            lambda: riser_part(True), -7, bus="hits", dt=t_end - round(t_end * FPS) / FPS))
    add(Cue(int(round(t_end * FPS)), "world_swell", "...while the world swells around him: a deep growing 'whoom' peaking in the pause, settling (sub + low body)",
            lambda: G.world_swell(rng(151), d), -11, bus="hits", dt=t_end - round(t_end * FPS) / FPS))
    add(Cue(B["s1_look"], "look_cloth", "'ant?': he stops and looks around (tiny cloth)", g0(lambda: G.cloth(rng(152), 0.5, 0.6, 1.6)), -29, p=hero_p(B["s1_look"])))
    # ---- camera moves
    for k, (f, dur, lo, hi, lv) in enumerate(((B["s1_front"], 34, 300, 1400, -31), (B["s1_side"], 30, 300, 1200, -32), (B["s1_wide"], 46, 220, 1100, -28),
                                              (B["s1_street"], 44, 250, 1200, -30))):
        add(Cue(f, "cam_air", f"camera move {k + 1} (front / side / crane up wide / down behind him)", g0(lambda k=k, dur=dur, lo=lo, hi=hi: G.turn_air(rng(160 + k), fr(dur) + 0.2, lo, hi)), lv))
    # ---- the far passers-by: deep, slow, distant footfalls
    for k, (tf, gi, p3) in enumerate(BT.giant_steps(48, B["s1_stomp"] - 30)):
        f = int(tf)
        dd, pp, _ = BT.rel(f, p3 + [0, 40.0, 0])
        dm = dd / 350.0
        add(Cue(f, "far_giant_step", f"a far passer-by's footstep, {dm:.0f} m away (deep, slow, distant)",
                g0(lambda k=k, dm=dm: G.lp(G.giant_stomp(rng(200 + k), 0.6, 0.9), 900 / (1 + dm / 20), 2)), -33 + dist_db(dm, 12.0, -10, 0), p=pp * 0.6, dt=(tf - f) / FPS))
    # ---- the scale tags
    for k, tg in enumerate(BT.tags):
        add(Cue(tg["f0"], "tag_pop", f"scale tag '{tg['text']}' pops in", g0(lambda k=k: G.tag_pop(rng(250 + k))), -19, bus="hits", p=0.0))
        add(Cue(tg["f0"] + 9 + tg["hold"], "tag_out", f"...and pops out", g0(lambda k=k: G.tag_pop(rng(260 + k), 1.0, True)), -28, bus="hits"))
    # ---- the near giant: two stomps, the scream, the tilt up the leg, the giant walks on
    feet = BT.d["FEET"]
    for k, (f, kk) in enumerate(BT.stomps):
        foot = [s for s in feet["near"] + feet["far"] if s["f1"] == f]
        p3 = np.array(foot[0]["to"]) if foot else BT.hero_pos[f]
        dd, pp, _ = BT.rel(f, p3)
        dm = dd / 350.0 * 350.0 / 60.0           # (AU -> a loudness distance: 60 AU = 'right next to him')
        lv = {0: -3, 1: -1}.get(k, -7 - 2.5 * (k - 2)) + dist_db(dm, 3.0, -8, 0)
        sw = foot[0]["f1"] - foot[0]["f0"] if foot else 13
        add(Cue(f, "shoe_swing", f"giant sneaker {k + 1} swings down (deep descending air push)", lambda k=k, sw=sw: G.shoe_swing(rng(300 + k), fr(sw)), -14 if k < 2 else -21, p=pp * 0.6))
        add(Cue(f, "giant_stomp", f"GIANT STOMP {k + 1} (REAL giant_footstep.mp3 at rate {0.8 - 0.03 * k:.2f}, strength {kk}): deep slow boom + low-mid body + ground crack + grit spray",
                g0(lambda k=k, kk=kk: G.giant_stomp(rng(310 + k), min(1.0, 0.45 + kk / 8), 0.8 - 0.03 * k)), lv, bus="hits", p=pp * 0.5, room="street", send=0.15))
        add(Cue(f + 1, "debris_rain", f"dust + grit raining down after stomp {k + 1}", g0(lambda k=k, kk=kk: G.debris_rain(rng(320 + k), 1.6 + 0.3 * kk, 1.0, 30 + 15 * kk)),
                (-15 if k < 2 else -22), p=pp * 0.3))
    for k, s in enumerate([s for s in feet["near"] + feet["far"] if s["f0"] >= B["s1_leave"]]):
        dd, pp, _ = BT.rel(s["f0"], np.array(s["to"]))
        add(Cue(s["f0"], "sole_lift", f"the giant sole peels off the ground (lift {k + 1}): deep rubbery 'schlrrp' + grit dropping off the tread",
                g0(lambda k=k: G.sole_lift(rng(330 + k), 0.45)), -19 - 2 * k, p=pp * 0.5))
    add(Cue(B["s1_stomp"] + 1, "flinch", "he flinches back (cloth)", g0(lambda: G.cloth(rng(340), 0.35, 0.8, 1.6)), -27, p=hero_p(B["s1_stomp"])))
    # the tiny squeak scream: thin, high-pitched, while he waves (scream .. giveUp)
    # (placed in / next to the voice's real pauses: 13.70-13.89 s, 16.19-16.33 s; the arms are up from scream-2 to giveUp)
    sq = [(B["s1_scream"] - 2, 0.3, 1500, 1.3, ("a", "e")), (B["s1_scream"] + 23, 0.36, 1650, 1.2, ("e", "i")),
          (B["s1_down"] - 4, 0.32, 1750, 1.25, ("a", "i")), (B["s1_leave"] + 4, 0.3, 1850, 1.15, ("e", "e"))]
    for k, (f, dur, f0, bend, vw) in enumerate(sq):
        far = 1.0 if f < B["s1_tilt"] else 0.6
        add(Cue(f, "squeak_scream", f"YOUR scream: a tiny, thin, high-pitched squeak (squeak {k + 1}, f0 ~{f0} Hz{', from far below the tilt' if far < 1 else ''})",
                g0(lambda k=k, dur=dur, f0=f0, bend=bend, vw=vw: G.squeak(rng(350 + k), dur, f0, bend, vw)), -15 + 20 * math.log10(far), bus="hits", p=hero_p(f, 0.6)))
    t0, t1 = B["s1_tilt"], B["s1_down"] + 26
    add(Cue(t0, "tilt_air", f"'nobody hears you': tilt up the 600 m leg into the sky and back down ({t0}-{t1}): deep air rising into thin high wind",
            g0(lambda: G.tilt_air(rng(360), fr(t1 - t0))), -22))
    # ---- he gives up, turns to the rim, lowers himself over the edge, the camera dips into the crack
    add(Cue(B["s1_giveUp"], "give_up", "arms drop (cloth)", g0(lambda: G.cloth(rng(370), 0.5, 0.8, 1.5)), -27, p=hero_p(B["s1_giveUp"])))
    for k, f in enumerate((B["s1_turn"] + 5, B["s1_turn"] + 11, B["s1_turn"] + 17)):
        add(Cue(f, "shuffle", f"a tiny shuffle step to the rim ({k + 1})", g0(lambda k=k: G.step(rng(380 + k), 0.0, "grit", 0.6)), -26, p=hero_p(f, 0.5)))
    add(Cue(B["s1_crouch"], "crouch", "he crouches at the edge (cloth)", g0(lambda: G.cloth(rng(390), 0.45, 0.8, 1.5)), -26, p=hero_p(B["s1_crouch"])))
    for k, f in enumerate((B["s1_climb"] + 1, B["s1_climb"] + 6, B["s1_climb"] + 11)):
        add(Cue(f, "rim_scrape", f"hands and shoes scrape the rim as he lowers himself ({k + 1})", g0(lambda k=k: G.scrape(rng(400 + k), 0.18 + 0.05 * k, 1.0)), -24, p=hero_p(f, 0.5)))
    add(Cue(B["s1_climb"] + 4, "pebbles", "a few grains break off the rim and tick down into the crack", g0(lambda: G.pebble_fall(rng(410), 5, 1.0, 0.8)), -24))
    pl = B["s1_plunge"]
    add(Cue(pl, "crack_drop", "the camera plunges into the dark crack beside him (soft hollow downward air into the shadow)",
            g0(lambda: G.slot_drop(rng(420), fr(SEG["crater"] - pl) + 0.35)), -17))
    return C


def shot2_cues():
    C = []
    add = C.append
    s2 = SEG["crater"]
    add(Cue(s2, "rise_shadow", "out of the crack shadow onto the golden dirt (rising air, opening)", g0(lambda: G.turn_air(rng(500), 1.1, 200, 1300)), -24))
    for k, (ff, w, side) in enumerate(BT.footfalls("walk", s2, SEG["dew"])):
        f = int(ff)
        add(Cue(f, "step_sand", f"his tiny footstep on the golden dirt ({k + 1})", g0(lambda k=k, w=w: G.step(rng(510 + k), 0.0, "sand", 0.6 + 0.4 * w)), -22,
                p=hero_p(f, 0.6), dt=(ff - f) / FPS))
    a, b = B["s23_find"] - 6, B["s23_wide"] + 6
    add(Cue(a, "crane_air", "'a crater twenty meters wide': the camera cranes up over the pit", g0(lambda: G.turn_air(rng(530), fr(b - a), 220, 900)), -31))
    pit = BT.d["JAW"]
    p_pit = BT.rel(B["s23_stay"] + 4, pit)[1] * 0.6
    add(Cue(B["s23_stay"] + 4, "rim_trickle", "he arrives on the rim: a few grains roll down the slope (RimTrickle)", g0(lambda: G.sand_trickle(rng(540), 1.1, 1.0, 0.7)), -21, p=p_pit))
    add(Cue(B["s23_edge"] - 2, "lean_cloth", "'stay away from the edge': he leans over (cloth)", g0(lambda: G.cloth(rng(541), 0.6, 0.7, 1.5)), -28, p=hero_p(B["s23_edge"])))
    add(Cue(B["s23_edge"] - 2, "lean_air", "the camera leans over the edge with him", g0(lambda: G.turn_air(rng(542), fr(B["s23_bottom"] + 10 - B["s23_edge"]), 250, 1000)), -32))
    # ---- the antlion jaws
    j0, j1 = B["s23_antlion"] - 2, B["s23_slide"] + 8
    rise = curve(FR["jawRise"])
    opn = curve(FR["jawOpen"])
    add(Cue(j0, "jaws_rise", f"'an antlion hides under the sand': the jaws rise ({j0}-{j1}): sand hiss pouring off them + slow chitin creaks (follow the rise / open curves)",
            g0(lambda: G.chitin_creak(rng(550), fr(j1 - j0), seg(rise, fr(j0), ns(fr(j1 - j0))), seg(opn, fr(j0), ns(fr(j1 - j0))))), -15, p=0.0))
    add(Cue(B["s23_antlion"] + 8, "jaw_sand", "sand spills off the rising jaws (JawSand)", g0(lambda: G.sand_trickle(rng(551), 1.5, 1.0, 1.3)), -19, p=0.05))
    for k, (f, big) in enumerate(((B["s23_sand"] + 1, 1.0), (B["s23_waiting"] + 8, 1.1), (B["s23_slide"] + 2, 1.0))):
        add(Cue(f, "jaw_click", f"the jaws click open wider ({k + 1})", g0(lambda k=k, big=big: G.jaw_click(rng(560 + k), 1.0, big)), -16, bus="hits", p=0.0))
    add(Cue(B["s23_hides"] + 4, "gasp", "he sees the jaws: a tiny frightened in-breath", g0(lambda: G.gasp(rng(570))), -20, bus="hits", p=hero_p(B["s23_hides"])))
    sw0, sw1 = B["s23_sand"] - 4, B["s23_waiting"] + 12
    add(Cue(sw0, "swing_air", "the camera swings round to his face", g0(lambda: G.turn_air(rng(571), fr(sw1 - sw0), 300, 1300)), -28))
    for k, f in enumerate((B["s23_waiting"] - 2, B["s23_waiting"] + 8)):
        add(Cue(f, "step_back", f"'waiting for something to slide in': he steps back in the sand ({k + 1})", g0(lambda k=k: G.step(rng(580 + k), 0.0, "sand", 1.0)), -21, p=hero_p(f, 0.5)))
    add(Cue(B["s23_waiting"] - 4, "sand_slide", "a sheet of sand slides down the slope toward the jaws (RimTrickle x46)", g0(lambda: G.sand_slide(rng(590), 2.3)), -17, p=-0.1))
    e0 = B["s23_slide"] - 12
    add(Cue(e0, "orbit_air", "the camera orbits to his right", g0(lambda: G.turn_air(rng(595), fr(SEG["dew"] - e0) + 0.2, 300, 1100)), -30))
    add(Cue(SEG["dew"] - 9, "blade_brush", "a weed blade sweeps across the lens (into shot 3)", g0(lambda: G.grass_brush(rng(596), 0.5)), -17, p=0.4))
    return C


def shot3_cues():
    C = []
    add = C.append
    s3 = SEG["dew"]
    add(Cue(s3 + 1, "blade_brush_2", "out of a grass blade: it brushes past the lens", g0(lambda: G.grass_brush(rng(600), 0.45)), -18, p=-0.4))
    for k, (ff, w, side) in enumerate(BT.footfalls("walk", s3, SEG["monster"])):
        f = int(ff)
        add(Cue(f, "step_leaf", f"his tiny footstep through the grass onto the leaf ({k + 1})", g0(lambda k=k, w=w: G.step(rng(610 + k), 0.0, "leaf", 0.6 + 0.4 * w)), -23,
                p=hero_p(f, 0.6), dt=(ff - f) / FPS))
    for k, f in enumerate((s3 + 16, s3 + 31)):
        add(Cue(f, "grass_pass", f"tracking past a grass 'tree' ({k + 1})", g0(lambda k=k: G.grass_brush(rng(620 + k), 0.6, 0.7)), -27, p=(-0.5, 0.45)[k]))
    add(Cue(B["s23_drop"] + 3, "glass_ring", "'One drop of dew': the drop on the leaf like a glass ball (clear glassy ring)", g0(lambda: G.glass_ring(rng(630), 2.6, 1760.0)), -19, p=0.15))
    k0, k1 = B["b3_kneel0"], B["b3_kneel1"]
    add(Cue(k0 + 2, "kneel_cloth", "he kneels at the drop (cloth)", g0(lambda: G.cloth(rng(640), fr(k1 - k0), 0.8, 1.4)), -26, p=hero_p(k0)))
    for k, f in enumerate((k0 + 12, k0 + 19)):
        add(Cue(f, "knee_leaf", f"a knee settles on the leaf ({k + 1})", g0(lambda k=k: G.step(rng(645 + k), 0.0, "leaf", 0.7)), -26, p=hero_p(f, 0.5)))
    s0, s1 = B["b3_sip0"] + 8, B["b3_lift0"] - 6
    sips = list(range(s0, s1, 27))
    for k, f in enumerate(sips):
        add(Cue(f, "sip", f"he sips at the drop, hands kept away (sip {k + 1}/{len(sips)})", g0(lambda k=k: G.water_sip(rng(650 + k))), -22, p=hero_p(f, 0.4)))
    l0, jk = B["b3_lift0"] - 2, B["b3_jerk"]
    add(Cue(l0, "water_stretch", "'water sticks like glue': the drop clings to his fringe, a sticky gooey strand stretching",
            g0(lambda: G.water_stretch(rng(670), fr(jk + 4 - l0))), -14, p=hero_p(l0, 0.4)))
    add(Cue(jk + 4, "strand_snap", "he jerks back: the water strand SNAPS", g0(lambda: G.strand_snap(rng(671))), -9, bus="hits", p=hero_p(jk, 0.4)))
    add(Cue(jk + 5, "drop_wobble", "the drop wobbles back into a ball (glassy wub-wub)", g0(lambda: G.drop_wobble(rng(672), 1.8)), -14, p=0.1))
    add(Cue(jk, "jerk_cloth", "he pulls back on his knees (cloth + scuff)", g0(lambda: G.addm(G.cloth(rng(673), 0.3, 0.9, 1.5), G.step(rng(674), 0.0, "leaf", 0.6))), -23, p=hero_p(jk)))
    add(Cue(jk + 2, "gasp_2", "a tiny startled breath", g0(lambda: G.gasp(rng(675), 0.22, 950.0)), -21, bus="hits", p=hero_p(jk)))
    o0, o1 = B["s23_glue"] + 2, B["s23_get"] - 4
    add(Cue(o0, "orbit_drop", "the camera goes round the drop (he is seen through it)", g0(lambda: G.turn_air(rng(680), fr(o1 - o0), 250, 900)), -32))
    add(Cue(o0 + 14, "drop_shimmer", "the light bending through the drop (a soft glass shimmer)", g0(lambda: G.glass_ring(rng(681), 2.0, 2637.0, 0.6)), -28, p=0.2))
    m0 = B["s23_get"]
    add(Cue(m0, "moss_dive", "down into the green moss (dense soft rustle, damp body; peaks as the moss fills the frame)", g0(lambda: G.moss_rustle(rng(690), fr(SEG["monster"] + 12 - m0))), -13))
    return C


def shot4_cues():
    C = []
    add = C.append
    s4 = SEG["monster"]
    add(Cue(s4 + 1, "moss_out", "out of the moss into the stone area (PassMoss)", g0(lambda: G.moss_rustle(rng(700), 0.65)), -17))
    add(Cue(s4 + 3, "cloud", "the light dims: a cloud slides over the sun (low wind swell, a hush)", g0(lambda: G.cloud_swell(rng(701), fr(B["s4_crawls"] + 6 - s4) + 0.4)), -21))
    for k, (ff, w, side) in enumerate(BT.footfalls("walk", s4, B["k4_stop"] + 4)):
        f = int(ff)
        add(Cue(f, "step_stone", "his last tiny steps by the big stone", g0(lambda k=k: G.step(rng(710 + k), 0.0, "stone", 0.8)), -24, p=hero_p(f, 0.6), dt=(ff - f) / FPS))
    add(Cue(B["k4_stop"] - 4, "stop_scuff", "'Then...': he stops (a small scuff) - then the silence", g0(lambda: G.step(rng(715), 0.0, "stone", 0.45)), -28, p=hero_p(B["k4_stop"], 0.6)))
    # antennae tasting the air (they come out of the gap first; again when they rise on 'front legs')
    taste = [B["s4_crawls"] + d for d in (5, 18, 29, 43, 57)] + [B["s4_has"] + 6, B["s4_has"] + 22] + [B["s4_front"] + d for d in (4, 20, 36)] + [B["s4_centi"] + 6, B["s4_centi"] + 22]
    for k, f in enumerate(taste):
        add(Cue(f, "antenna_taste", f"an antenna flicks and tastes the air (soft tick + whisper, {k + 1}/{len(taste)})", g0(lambda k=k: G.antenna_taste(rng(720 + k))), -23 if k < 5 else -26,
                p=(-0.25, 0.2)[k % 2]))
    add(Cue(B["s4_crawls"] + 4, "head_slide", "the head slides slowly out of the dark gap (dry chitin scrape)", g0(lambda: G.body_slide(rng(740), fr(B["s4_has"] - B["s4_crawls"]), 0.7)), -27))
    add(Cue(B["s4_has"] + 2, "body_pour", "'It has thirty legs': the armoured body pours out (scrape + plate ticks)", g0(lambda: G.body_slide(rng(741), 1.9, 1.0)), -21))
    # legs unfolding pair by pair (each time the reveal passes a whole segment)
    rev = FR["cReveal"]
    pairs = [f for f in range(s4 + 1, B["s4_bus"]) if np.floor(rev[f]) > np.floor(rev[f - 1]) and rev[f] <= 15.01]
    for k, f in enumerate(pairs):
        add(Cue(f, "leg_pair", f"a pair of legs unfolds and taps down (pair {k + 1}/{len(pairs)})", g0(lambda k=k: G.centi_shuffle(rng(750 + k), 2, 1.0)), -21 + 0.2 * k, p=(-0.2, 0.2)[k % 2]))
    # standing broadside: legs shift now and then
    for k, f in enumerate(range(B["s4_bus"] + 6, B["s4_centi"], 22)):
        add(Cue(f, "leg_shuffle", "its legs shift while it stands (idle)", g0(lambda k=k: G.centi_shuffle(rng(780 + k), 3 + k % 3, 0.8)), -25, p=0.15))
    add(Cue(B["s4_venom"] - 6, "fang_hiss", "'venom fangs': a dry menacing hiss as the fangs open", g0(lambda: G.fang_hiss(rng(800), 1.0)), -18, p=0.0))
    for k, f in enumerate((B["s4_venom"] + 6, B["s4_fangs"] - 2)):
        add(Cue(f, "fang_click", f"the fangs click shut ({k + 1})", g0(lambda k=k: G.fang_click(rng(801 + k))), -12, bus="hits", p=0.0))
    add(Cue(B["s4_centi"] + 2, "turn_slide", "'It's a centipede': it turns toward you (body scrape)", g0(lambda: G.body_slide(rng(810), 1.2, 0.8)), -24))
    add(Cue(B["k4_turn"], "turn_run", "he turns to run (cloth)", g0(lambda: G.cloth(rng(820), 0.3, 0.8, 1.6)), -25, p=hero_p(B["k4_turn"])))
    for k, (ff, w, side) in enumerate(BT.footfalls("run", B["k4_turn"], B["k4_takeoff"] + 1)):
        f = int(ff)
        add(Cue(f, "run_step", f"'hunts things exactly your size': he sprints for the crack (tiny fast step {k + 1})", g0(lambda k=k: G.step(rng(830 + k), 0.0, "grit", 1.0)), -18,
                p=hero_p(f, 0.6), dt=(ff - f) / FPS))
    add(Cue(B["k4_land"], "dive_whoosh", "he dives head-first into the crack", lambda: G.dive_whoosh(rng(840), fr(B["k4_land"] - B["k4_takeoff"]) + 0.05), -14, p=hero_p(B["k4_takeoff"], 0.5)))
    add(Cue(B["k4_land"], "land", "he lands on the chockstone (soft thump, grit, cloth)", g0(lambda: G.body_land(rng(841))), -10, bus="hits", p=hero_p(B["k4_land"], 0.4)))
    add(Cue(B["k4_land"] + 2, "slot_drop", "the camera drops into the slot after him", g0(lambda: G.slot_drop(rng(842), 0.5)), -20))
    add(Cue(B["kc_cross"] - 4, "slot_debris", "grit and dust shaken off the rims rain into the slot while the legs hammer past",
            g0(lambda: G.debris_rain(rng(850), 3.2, 1.0, 45)), -17))
    add(Cue(B["s4_gone"] + 8, "relief", "it's gone: a tiny relieved exhale", g0(lambda: G.frosty_breath(rng(860), 0.8, 0.6)), -24, p=hero_p(B["s4_gone"], 0.4)))
    return C


def shot5_cues():
    C = []
    add = C.append
    s5 = B["shot5_from"]
    add(Cue(s5, "lapse_swirl", "'but when the sun goes down': time-lapse dissolve to sunset (a soft swirling air)", g0(lambda: G.lapse_swirl(rng(900), fr(B["xfade5"]) + 0.8)), -13))
    for k, f in enumerate((B["k5_shuffle"] + 2, B["k5_shuffle"] + 8)):
        add(Cue(f, "shuffle_5", f"he shuffles to the wall ({k + 1})", g0(lambda k=k: G.step(rng(905 + k), 0.0, "stone", 0.6)), -26, p=hero_p(f, 0.5)))
    c0, c1 = B["k5_climb0"], B["k5_climb1"]
    for k, f in enumerate(np.linspace(c0 + 2, c1 - 3, 5).astype(int)):
        add(Cue(int(f), "climb_scrape", f"'the real danger starts': he climbs out (scrape {k + 1})", g0(lambda k=k: G.scrape(rng(910 + k), 0.2, 1.0, 2000, 8000)), -21, p=hero_p(int(f), 0.5)))
    add(Cue(c0 + 12, "climb_pebbles", "grains break off under his hands and tick down into the crack", g0(lambda: G.pebble_fall(rng(920), 4, 1.0, 0.7)), -22))
    add(Cue(B["k5_climb1"] + 2, "stand_cloth", "up on his feet (cloth)", g0(lambda: G.cloth(rng(925), 0.4, 0.8, 1.5)), -27, p=hero_p(B["k5_climb1"])))
    for k, f in enumerate((B["k5_turn0"] + 4, B["k5_turn0"] + 12)):
        add(Cue(f, "turn_step", f"a small step away from the edge ({k + 1})", g0(lambda k=k: G.step(rng(930 + k), 0.0, "stone", 0.6)), -27, p=hero_p(f, 0.5)))
    add(Cue(B["k5_sit0"] + 2, "sit_cloth", "he sits down hugging his knees (cloth)", g0(lambda: G.cloth(rng(935), fr(B["k5_sit1"] - B["k5_sit0"]), 0.9, 1.4)), -24, p=hero_p(B["k5_sit0"])))
    add(Cue(B["k5_sit1"] - 4, "sit_land", "...settles on the ground", g0(lambda: G.body_land(rng(936), 0.5)), -25, p=hero_p(B["k5_sit1"], 0.5)))
    # shivering: teeth chatter in bursts (weighted by the shiver curve)
    r = rng(940)
    f = B["k5_shiver"] + 4
    k = 0
    while f < B["end_from"] - 20:
        sh = float(FR["shiver"][f])
        if sh > 0.2:
            dur = float(r.uniform(0.4, 0.75))
            add(Cue(f, "teeth_chatter", f"shivering: his tiny teeth chatter (burst {k + 1})", g0(lambda k=k, dur=dur: G.teeth_chatter(rng(950 + k), dur)), -15 + 6 * math.log10(max(sh, 0.3)) - 0.06 * k,
                    p=hero_p(f, 0.5)))
            k += 1
        f += int(r.uniform(30, 55))
    for k, pf in enumerate(BT.puffs):
        add(Cue(pf["f0"], "frosty_breath", f"a frosty breath puff ({k + 1}, amount {pf['amount']})", g0(lambda k=k, a=pf["amount"]: G.frosty_breath(rng(980 + k), 1.1, a)),
                -16 + 6 * math.log10(pf["amount"]), p=hero_p(pf["f0"], 0.5)))
    for k, f in enumerate((B["ka_f1"] + 4, B["ka_f1"] + 22, B["ka_f1"] + 46)):
        add(Cue(f, "ant_antenna", f"the ant's antennae tick as it looks around ({k + 1})", g0(lambda k=k: G.antenna_taste(rng(990 + k), 0.7)), -27, p=0.35))
    add(Cue(B["th"], "thermal_switch", "'Ants are cold-blooded': the thermal camera switches on (soft electronic shift, the flash)", lambda: G.thermal_switch(rng(995)), -9, bus="hits"))
    add(Cue(B["rise0"] + 4, "rise_air", "the slow rise begins (a long soft lift of air)", g0(lambda: G.turn_air(rng(996), fr(B["rise1"] - B["rise0"]) * 0.6, 200, 700)), -32))
    # ---- the end card
    add(Cue(B["end_from"] + 4, "sunrise_sting", "SUBSCRIBE pops in with the sunrise: rising swish into a warm bright chime chord + sparkle",
            lambda: G.sunrise_sting(rng(997)), -12, bus="hits", room="sky", send=0.25))
    add(Cue(B["end_from"] + 4, "subscribe_pop", "...the letters' pop", g0(lambda: G.tag_pop(rng(998), 1.0)), -18, bus="hits"))
    return C


def cues():
    return shot1_cues() + shot2_cues() + shot3_cues() + shot4_cues() + shot5_cues()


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
END_FADE = 1.5                          # s: the gentle tail into the last frame (no abrupt cut)


def source_hash():
    h = hashlib.sha1()
    for f in ("sfx_ant.py", "sfx_ant_gen.py", "dsp.py", "beats_ant.py"):
        h.update(open(os.path.join(HERE, f), "rb").read())
    h.update(open(beats_ant.CACHE, "rb").read())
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
        # level the bed on its automated, gated span (so a bed that is mostly faded is still set by where it plays)
        x = np.zeros((2, N))
        place(x, y, t0)
        x *= bed_gate(bd.a, bd.b, bd.fin, bd.fout)[None, :]
        if bd.auto is not None:
            x *= curve(bd.auto)[None, :]
        a0, b0 = ns(bd.a / FPS), ns(bd.b / FPS)
        ref = integrated(x[:, a0:b0]) if b0 - a0 > ns(0.5) else integrated(x)
        if not np.isfinite(ref):
            ref = integrated(y)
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
        if vmom is not None:
            me = momentary(bp(x, *SPEECH_BAND, 2))
            i = np.round((t0 + np.arange(len(me)) * 0.01) / 0.01).astype(int)
            ok = (i >= 0) & (i < len(vmom))
            if ok.any():
                sel = ok.copy()
                sel[ok] = vmask[i[ok]] & (me[ok] > -70)
                if sel.any():
                    marg = vmom[i[sel]] - me[sel]
                    worst = float(np.min(marg)) if x.shape[1] < ns(1.2) else float(np.percentile(marg, 3))
                    need = TRIM_REQ[c.bus] - worst
                    if need > 0:
                        tr = -min(need, TRIM_MAX)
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
    import mix_ant
    from dsp import write_wav
    v = st(mix_ant.voice_for_mix())
    buses, C = render(integrated(v), print)
    os.makedirs(AUD, exist_ok=True)
    write_wav(os.path.join(AUD, "sfx.wav"), buses["main"] + buses["hits"])
    for c in sorted(C, key=lambda c: c.t):
        print(f"{c.t:7.3f}  {c.frame:5d}  {c.name:<16} {c.lvl:+4.0f} {c.trim:+5.1f}  {c.desc}")
    print(f"wrote {os.path.join(AUD, 'sfx.wav')} (dry, before ducking; run mix_ant.py for the mix)")


if __name__ == "__main__":
    main()
