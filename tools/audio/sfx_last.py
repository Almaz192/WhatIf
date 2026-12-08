# What If 03 "Last Human" SFX (engine copied from sfx_inv.py, which stays untouched): every sound effect + ambience
# bed as a cue list timed to the edit. A quiet, realistic film: silence is the main sound - wind, birds, flies, small
# real noises in an empty world, nothing comic. REAL recorded sounds (assets/sfx_last: ElevenLabs SFX v3 generated for
# this video + Kenney CC0 foley + two Generations lamp sounds; assets/sfx_inv: room tone, desert wind, Kenney steps /
# clicks) carry the beds and the key moments; the rest is synthesized (sfx_last_gen.py).
# Timing: beats_last.py (the timeline + shot table dumped from the TS edit; EVENTS = the frames the coordinator /
# picture agents reported, absolute frames). Two stereo buses (main + hits; hits are ducked less).
# Levels: an EVENT's level is its max momentary loudness in LU vs the voice's integrated loudness; a BED's level is its
# integrated loudness vs the voice (after its automation curve). Every event is auto-trimmed so the voice stays on top.
# The end: the picture fades to black FADE0-FADE1 (1610-1630); every SFX fades with it, then silence to TOTAL (1636).
#   python tools/audio/sfx_last.py   -> videos/03-last-human/audio/sfx.wav (dry, before ducking) + cue printout
import hashlib
import math
import os
import sys
import zlib
import numpy as np
from dsp_ant2 import SR, ns, rng, dbg, lp, hp, bp, pan, st, place, fades, make_ir, convolve_st, momentary, momentary_max, integrated
import sfx_last_gen as G
import beats_last

BT = beats_last.Beats()
B = BT.B
FPS = beats_last.FPS
DUR = BT.DUR
N = ns(DUR)
HERE = os.path.dirname(os.path.abspath(__file__))
AUD = beats_last.AUD
TOTAL = BT.TOTAL
SEG = BT.SEG
FADE0, FADE1 = BT.FADE0, BT.FADE1


def fr(f):
    return f / FPS


class Cue:
    def __init__(self, frame, name, desc, gen, lvl, p=0.0, room=None, send=0.0, bus="main", cut=None, lpf=None, dt=0.0, kind="event", split=None, vtrim=True):
        self.frame, self.t = frame, frame / FPS + dt
        self.name, self.desc, self.gen, self.lvl = name, desc, gen, lvl
        self.p, self.room, self.send, self.bus, self.cut, self.lpf, self.kind = p, room, send, bus, cut, lpf, kind
        self.split = (bus == "hits") if split is None else split
        self.vtrim = vtrim
        self.trim, self.measured = 0.0, None


class Bed:
    """(name, frames [a, b), gen(n, r, t0) -> stereo, level LU vs voice (integrated, after `auto`), fade-in / -out frames,
    auto = per-frame linear gain over the whole video (or None), room send)"""

    def __init__(self, name, a, b, gen, lvl, fin=8, fout=8, auto=None, room=None, send=0.0, desc=""):
        self.name, self.a, self.b, self.gen, self.lvl, self.fin, self.fout, self.auto = name, a, b, gen, lvl, fin, fout, auto
        self.room, self.send, self.desc = room, send, desc


def g0(fn):
    return lambda: (fn(), 0.0)


def mono(xa):
    x, a = xa
    return np.asarray(x).mean(0) if np.ndim(x) == 2 else x, a


def A(name, a, b, anchor, rate=1.0, fin=0.004, fout=0.04):
    """an asset slice [a, b) s synced on its moment `anchor` (s in the file)"""
    return lambda: (G.clip(name, a, b, rate, fin, fout), (anchor - a) / rate)


def AM(name, a, b, anchor, rate=1.0, fin=0.004, fout=0.04):
    """the same, mono (pannable)"""
    return lambda: (G.clip(name, a, b, rate, fin, fout).mean(0), (anchor - a) / rate)


def sd(*k):
    return rng(zlib.crc32(repr(k).encode()) % 100000)


def dist_db(d, ref=3.0, lo=-10.0, hi=3.0):
    return float(np.clip(20 * math.log10(ref / max(d, 0.05)), lo, hi))


def seg(x, t0, n):
    i = ns(t0)
    idx = np.clip(np.arange(i, i + n), 0, len(x) - 1)
    return np.asarray(x)[idx]


def curve(vals):
    return np.interp(np.arange(N) / SR, np.arange(len(vals)) / FPS, np.nan_to_num(np.asarray(vals, float)))


def rampf(a, b):
    x = np.clip((np.arange(TOTAL) - a) / max(1e-6, b - a), 0, 1)
    return x * x * (3 - 2 * x)


def bumpf(a, b, c, d):
    return rampf(a, b) * (1 - rampf(c, d))


def b(name, default, off=0):
    return BT.beat(name, default, off)


# ================================================================ beds (absolute frames)
def L_(name, start=0.0, lpf=None, **kw):
    """a REAL loop as a bed generator (optionally low-passed: heard through a window / a wall)"""
    def gen(n, r, t0):
        x = G.loop(name, n, r, start=start, **kw)
        return lp(x, lpf, 1) if lpf else x
    return gen


def beds():
    S = SEG
    s1, s2, s3, s3b, s4, s4b = S["s1"], S["s2"], S["s3"], S["s3b"], S["s4"], S["s4b"]
    s6, s6b, s7, s8, s9, s10, s11, s12 = S["s6"], S["s6b"], S["s7"], S["s8"], S["s9"], S["s10"], S["s11"], S["s12"]
    v0, v1 = b("s1_view0", 44), b("s1_view1", 74)
    tb = b("s4_turbine", 428)
    clunk = b("s4b_clunk", 500)
    pcut = b("s6b_cut", 689)
    night8 = b("s8_night", 962)
    doe, h1 = b("s10_doeStop", 1180), b("s10_hoof1", 1200)
    pull = b("s12_pull", 1524)
    return [
        # ---- s1 bedroom: day one, morning; the city outside is silent
        Bed("bedroom_tone", s1, s2, L_("apartment_tone_loop", 4.0), -27, 0, 2, auto=1 - 0.8 * bumpf(v0 - 2, v0 + 2, v1 - 2, v1 + 2),
            desc="REAL apartment_tone_loop.mp3: the quiet bedroom (room tone) - pulled back while we look down at the street"),
        Bed("birds_window", s1, s2, L_("city_morning_birds_loop", 2.0, lpf=3200), -27, 0, 2, auto=1 - 0.7 * bumpf(v0 - 2, v0 + 2, v1 - 2, v1 + 2),
            desc="REAL city_morning_birds_loop.mp3 through the window: morning city silence, distant birds"),
        Bed("street_view", v0 - 3, v1 + 3, L_("city_morning_birds_loop", 19.0), -24, 3, 3,
            desc="his view down at the empty street (44-74): the same morning outside, full - far birds, no traffic"),
        Bed("street_wind", v0 - 3, v1 + 3, L_("desert_wind_loop", 6.0, lpf=1800), -27, 3, 3, desc="REAL desert_wind_loop.mp3 (low-passed): a soft wind down the street"),
        # ---- s2 crossroad + s3 the street at noon: empty city, birds, soft wind
        Bed("city_birds", s2, s3b, L_("city_morning_birds_loop", 8.0), -21, 0, 4,
            desc="REAL city_morning_birds_loop.mp3: the empty city - far birds between the buildings, soft air, no traffic"),
        Bed("city_wind", s2, s3b, L_("desert_wind_loop", 1.0, lpf=2200), -25, 0, 4, desc="REAL desert_wind_loop.mp3 (low-passed): a soft wind across the crossroad"),
        Bed("pigeons_coo", s2, b("s2_pigeons_up0", 175) + 2, L_("pigeons_coo_takeoff", 0.0, a=0.1, b=1.85, xfade=0.4), -27, 4, 2,
            desc="REAL pigeons_coo_takeoff.mp3 (the cooing, looped): pigeons on the asphalt at his feet"),
        # ---- s3b tower cabinet on the roof
        Bed("roof_wind", s3b, s4, L_("desert_wind_loop", 12.0), -21, 2, 3, desc="REAL desert_wind_loop.mp3: rooftop wind around the cell tower"),
        Bed("roof_birds", s3b, s4, L_("city_morning_birds_loop", 25.0, lpf=5000), -30, 2, 3, desc="far birds below the roof"),
        Bed("cabinet_hum", s3b, b("s3b_die1", 336), lambda n, r, t0: G.cabinet_hum(n, r), -25, 2, 1,
            desc="the battery cabinet humming (transformer + a small fan) - dies with the LED at 333-336"),
        # ---- s4 control room -> turbine hall
        Bed("plant_roar", s4 - 2, s4b + 12, lambda n, r, t0: G.loop("turbine_winddown", n, r, a=0.4, b=2.6, xfade=0.6, start=0.2,
                                                                      rate=seg(curve(1 - 0.62 * rampf(tb, s4b + 6)), t0, n)), -20, 4, 6,
            auto=(0.45 + 0.55 * rampf(411, 416)) * (1 - 0.92 * rampf(tb, s4b + 10)),
            desc="REAL turbine_winddown.mp3 (its running roar, looped): the plant running - muffled in the control room, full in the turbine hall; "
                 "from 428 the turbine coasts down (varispeed 1 -> 0.38, fading)"),
        Bed("control_room", s4, b("s4_panels", 446), lambda n, r, t0: G.lab_hum(n, r), -27, 2, 1, desc="the control room's electronics: mains hum, fans - dead at 446"),
        Bed("beacons", b("s4_beacons", 386), s4b + 2, lambda n, r, t0: G.beacon_whir(n, r), -29, 4, 3, desc="red warning beacons turning (a small motor whir, rotating)"),
        Bed("emergency_buzz", b("s4_emerg0", 438) + 4, s4b + 2, lambda n, r, t0: G.fluoro_hum(n, r), -30, 4, 3, desc="the emergency lamps' buzz"),
        # ---- s4b the city goes dark, then the first real night
        Bed("dusk_wind", s4b, s6, L_("desert_wind_loop", 15.0), -22, 3, 4, auto=1 - 0.3 * rampf(clunk + 4, clunk + 30),
            desc="REAL desert_wind_loop.mp3: dusk wind over the city (softer once it is dark)"),
        Bed("city_mains", s4b, clunk + 1, lambda n, r, t0: G.city_mains(n, r), -27, 4, 1, desc="the city's last electric hum (streetlights, substations), far off - dies at the clunk"),
        Bed("night_owl", clunk - 2, s6, L_("night_wind_owl_loop", 9.4), -23, 10, 4,
            desc="REAL night_wind_owl_loop.mp3: real night silence - a soft wind and one far owl (~545)"),
        # ---- s6 kitchen: next morning, no power
        Bed("kitchen_birds", s6, s6b, L_("city_morning_birds_loop", 12.0, lpf=2600), -28, 3, 2, desc="the kitchen next morning: birds outside through the window"),
        Bed("kitchen_air", s6, s6b, L_("desert_wind_loop", 20.0, lpf=500), -33, 3, 2, desc="...the room's still air (no fridge: the power is off)"),
        # ---- s6b pumping station
        Bed("pump_hall", s6b, s7 + 2, lambda n, r, t0: G.loop("pump_hall_winddown", n, r, a=0.6, b=13.8, xfade=1.0, start=1.0,
                                                                  rate=seg(curve(1 - 0.65 * rampf(pcut, pcut + 20)), t0, n)), -16, 3, 2,
            auto=1 - 0.95 * rampf(pcut, s7 - 2),
            desc="REAL pump_hall_winddown.mp3 (the motors + water in the pipes, looped): the big pump hall - from 689 the motors lose power "
                 "and wind down (varispeed 1 -> 0.35, fading out by the cut)"),
        # ---- s7 store: dead, rotting, flies
        Bed("store_air", s7, s8, L_("desert_wind_loop", 3.0, lpf=450), -33, 2, 2, desc="the dead supermarket: still air, no fridges, no music"),
        Bed("flies", s7, s8, L_("flies_buzz_loop", 1.0, xfade=0.8), -20, 4, 2, auto=0.55 + 0.45 * bumpf(b("s7_flies0", 756) - 4, b("s7_flies0", 756) + 4,
                                                                                                       b("s7_flies1", 801) - 4, b("s7_flies1", 801) + 4),
            desc="REAL flies_buzz_loop.mp3: flies buzzing throughout - loudest over the rotting shelves (756-801)"),
        # ---- s8 roof: sunny, then the night wide
        Bed("roof_day_wind", s8, night8 + 2, L_("desert_wind_loop", 9.0, lpf=3000), -22, 2, 3, desc="sunny roof wind"),
        Bed("roof_day_birds", s8, night8 + 2, L_("city_morning_birds_loop", 4.0), -24, 2, 3, desc="birds over the roofs"),
        Bed("night_wide", night8 - 2, s9, L_("night_wind_owl_loop", 1.0), -24, 4, 3, desc="the night wide: silence and a soft wind (no owl)"),
        # ---- s9 bike, autumn
        Bed("autumn_wind", s9, s10, L_("autumn_wind_leaves_loop", 2.0), -21, 2, 3, desc="REAL autumn_wind_leaves_loop.mp3: autumn wind, leaves rustling and skittering"),
        Bed("bike", s9, s10, L_("bike_leaves_loop", 1.0, xfade=0.8), -18, 2, 3,
            auto=1 + 0.5 * bumpf(b("s9_swerve0", 1061) - 4, b("s9_swerve0", 1061) + 1, b("s9_swerve0", 1061) + 6, b("s9_swerve0", 1061) + 14)
            + 0.5 * bumpf(b("s9_swerve1", 1118) - 4, b("s9_swerve1", 1118) + 1, b("s9_swerve1", 1118) + 6, b("s9_swerve1", 1118) + 14),
            desc="REAL bike_leaves_loop.mp3: his bike - chain + freewheel ticking, tyres on the leaves (louder through the two swerves)"),
        # ---- s10 highway, spring
        Bed("spring_birds", s10, s11, L_("spring_field_birds_loop", 1.0), -20, 2, 4, desc="REAL spring_field_birds_loop.mp3: spring birdsong over the highway, grass"),
        Bed("hooves", s10, h1 + 2, L_("deer_hooves_asphalt", 0.3, xfade=0.6), -19, 1, 6, auto=1 - 0.4 * rampf(doe - 2, doe + 4),
            desc="REAL deer_hooves_asphalt.mp3: the deer's hooves on the asphalt (lighter once the lead doe stops at 1180)"),
        Bed("grass_breeze", h1 - 2, s11, lambda n, r, t0: G.grass_breeze(n, r), -22, 4, 4, desc="a breeze in the grass, close and intimate"),
        # ---- s11 dinner at night
        Bed("night_room", s11, s12, L_("night_wind_owl_loop", 14.0, lpf=700), -31, 3, 4, desc="a quiet room at night: the wind outside, through the walls"),
        Bed("clock", s11, s12, lambda n, r, t0: G.clock_ticks(n, r, t0), -30, 3, 4, desc="a soft wall clock ticking"),
        # ---- s12 finale: one light in the dark city
        Bed("finale_wind", s12, TOTAL, L_("night_wind_owl_loop", 3.0), -22, 4, 0, auto=1 + 0.25 * rampf(pull, pull + 60),
            desc="REAL night_wind_owl_loop.mp3: the night wind as the camera pulls back from the window (fades with the picture)"),
    ]


# ================================================================ cues
def cues():
    C = []
    add = C.append
    S = SEG
    # ---- s1 bedroom
    add(Cue(b("s1_eyes", 15), "wake_breath", "his eyes open: a sleepy breath in", g0(lambda: G.gasp_h(sd("wb"), 0.4, 0.8, 0.6)), -31))
    s0_, s1_ = b("s1_sit0", 16), b("s1_sit1", 34)
    add(Cue(s0_, "duvet", f"the duvet rustles as he sits up ({s0_}-{s1_})", g0(lambda: G.cloth(sd("dv"), fr(s1_ - s0_), 1.0, 0.9, 0.8)), -24, room="bedroom", send=0.1))
    add(Cue(s0_ + 4, "bed_creak", "...the bed creaks", lambda: G.bed_creak(sd("bc"), 0.75, 0), -30, p=-0.1))
    t0_, t1_ = b("s1_turn0", 31), b("s1_turn1", 41)
    add(Cue(t0_, "head_turn", f"he turns his head to the window ({t0_}-{t1_}): pillow + collar", g0(lambda: G.cloth(sd("ht"), fr(t1_ - t0_), 0.5, 1.1, 0.3)), -29))
    # ---- s2 crossroad
    for k, f in enumerate(range(S["s2"], S["s3"], 30)):
        add(Cue(f, "amber_relay", f"the amber signal's relay ticks ({k + 1}, every 30 frames)", g0(lambda k=k: G.relay_tick(sd("rt", k))), -26 if f < 143 else -30, p=0.35,
                room="street", send=0.25))
    up0, up1 = b("s2_pigeons_up0", 175), b("s2_pigeons_up1", 186)
    add(Cue(up0, "pigeons_up", f"'birds': the pigeons burst up past him ({up0}-{up1}): wing claps (REAL pigeons_coo_takeoff.mp3)",
            A("pigeons_coo_takeoff", 1.65, 3.2, 2.0, fin=0.02, fout=0.3), -12, bus="hits", cut=S["s3"] / FPS, room="street", send=0.15))
    add(Cue(up0 + 4, "pigeons_flap", "...more wings flapping away overhead", A("pigeons_coo_takeoff", 4.45, 5.8, 4.6, fin=0.02, fout=0.3), -17, p=0.2, cut=S["s3"] / FPS))
    add(Cue(b("w_birds", "birds") - 20, "pigeon_coo", "one pigeon coos close (REAL pigeon_coo.mp3, Generations)", A("pigeon_coo", 0.0, 2.0, 0.1, fout=0.2), -26, p=-0.3))
    # ---- s3 phone
    add(Cue(b("s3_raise", 227), "phone_raise", "he lifts the phone higher (sleeve)", g0(lambda: G.cloth(sd("pr"), 0.3, 0.6, 1.2)), -28))
    for k in range(4):
        f = b(f"s3_bar{k}", (240, 244, 249, 253)[k])
        add(Cue(f, "signal_bar", f"a signal bar goes out ({k + 1})", g0(lambda k=k: G.phone_tick(sd("pt", k), 2300 - 200 * k)), -25))
    add(Cue(b("s3_noservice", 255), "no_service", "'No service': a soft error blip", g0(lambda: G.no_service_blip(sd("ns"))), -21))
    # ---- s3b tower cabinet
    add(Cue(b("s3b_amber", 316), "led_relay", "the LED turns amber (a small relay click inside the cabinet)", g0(lambda: G.relay_tick(sd("lr"), 0.7)), -28, p=0.2))
    d0 = b("s3b_die0", 333)
    add(Cue(d0, "cabinet_die", "'hours': the cabinet dies - a relay clack, the hum drops away", g0(lambda: G.power_die(sd("cd"), 0.4, 100)), -20, p=0.15))
    for k, f in enumerate((d0 + 1, d0 + 2.5)):
        add(Cue(int(f), "led_flicker", "...the LED's last flicker (tiny ticks)", g0(lambda k=k: G.phone_tick(sd("lf", k), 3400, 0.6)), -33, dt=(f - int(f)) / FPS, p=0.2))
    # ---- s4 control room / turbine hall
    hn = b("s4_horn", 379)
    add(Cue(hn, "alarm_horn", "'no one': the alarm horn sounds (REAL plant_alarm_horn.mp3)", A("plant_alarm_horn", 0.05, 3.6, 0.15, fout=0.8), -12, bus="hits", room="hall", send=0.25))
    add(Cue(hn + 33, "alarm_horn2", "...and again", A("plant_alarm_horn", 0.05, 3.6, 0.15, fout=0.8), -16, bus="hits", room="hall", send=0.25))
    slices = [(0.15, 1.1, 0.2), (1.15, 2.1, 1.2), (2.15, 3.6, 2.2)]
    br0, br1 = b("s4_breaker0", 395), b("s4_breaker1", 413)
    for k, f in enumerate(np.linspace(br0, br1, 5)):
        a_, b_, an = slices[k % 3]
        add(Cue(int(f), "breaker", f"the breakers trip one by one ({k + 1}) (REAL breakers_trip.mp3)", AM("breakers_trip", a_, b_, an, rate=1.0 + 0.04 * (k % 2)), -14 - (k % 2) * 2,
                bus="hits", p=(-0.5, 0.3, -0.2, 0.5, 0.0)[k], dt=(f - int(f)) / FPS, room="hall", send=0.25))
    for k in range(3):
        f = b(f"s4_light{k}", (437, 440, 443)[k])
        add(Cue(f, "hall_light_off", f"a row of hall lights clunks off ({k + 1})", lambda k=k: (lp(G.clip("breakers_trip", *slices[k][:2]).mean(0), 2500, 1), slices[k][2] - slices[k][0]),
                -17, bus="hits", p=(-0.6, 0.0, 0.6)[k], room="hall", send=0.35))
    for k in range(2):
        f = b(f"s4_emerg{k}", (438, 447)[k])
        add(Cue(f, "emergency_lamp", f"emergency lamps come on ({k + 1}): relay + rising buzz (REAL sodium_lamp_on.mp3, Generations)", A("sodium_lamp_on", 0.0, 1.4, 0.05, fout=0.4),
                -22, p=(0.4, -0.3)[k], room="hall", send=0.2))
    add(Cue(b("s4_panels", 446), "panels_die", "the control-room panels die (electronic power-down + static)", g0(lambda: G.panels_die(sd("pd"))), -19))
    # ---- s4b city goes dark
    for k, f in enumerate((b("s4b_down0", 481), 487, 494)):
        add(Cue(f, "far_rumble", f"the city powers down: a far rumble ({k + 1})", g0(lambda k=k: G.far_rumble(sd("fr", k), 1.8, 34 + 4 * k)), -19 + k, p=(-0.5, 0.4, -0.1)[k],
                room="city", send=0.5, lpf=900))
    add(Cue(b("s4b_gasp", 484), "gasp", "he gasps as the city goes dark", g0(lambda: G.gasp_h(sd("gp"), 0.38, 1.0)), -22))
    ck = b("s4b_clunk", 500)
    add(Cue(ck, "close_clunk", "...and the last close clunk: the streetlight's breaker (REAL breakers_trip.mp3)", AM("breakers_trip", 2.15, 4.0, 2.2), -13, bus="hits", p=0.3,
            room="city", send=0.3))
    add(Cue(ck, "mains_die", "...the electric hum dies", g0(lambda: G.power_die(sd("md"), 0.6, 100)), -22, p=0.3))
    # ---- s6 tap
    add(Cue(b("s6_lever", 616), "tap_lever", "he lifts the tap's lever (a metal clack)", lambda: mono(G.kenney(sd("tl"), "impactMetal_light", 5, 1.3)), -24, room="kitchen", send=0.2))
    add(Cue(b("s6_water", 622), "tap_water", "water comes for a moment (REAL tap_sputter_dry.mp3)", A("tap_sputter_dry", 0.1, 0.55, 0.12, fout=0.12), -16, room="kitchen", send=0.2))
    sp0, sp1 = b("s6_sputter0", 627), b("s6_sputter1", 640)
    add(Cue(sp0, "tap_sputter", f"the pipe sputters and coughs air ({sp0}-{sp1}) (REAL tap_sputter_dry.mp3)", A("tap_sputter_dry", 5.62, 6.5, 5.75, fin=0.03, fout=0.12), -11,
            bus="hits", room="kitchen", send=0.2))
    add(Cue(b("s6_drop0", 641), "drop", "a last drop", A("tap_sputter_dry", 6.82, 7.06, 6.9), -20, room="kitchen", send=0.25))
    add(Cue(b("s6_drop1", 652), "drop", "...and one more", A("tap_sputter_dry", 7.22, 7.46, 7.3), -22, room="kitchen", send=0.25))
    for k, f in enumerate((649, 653, 657)):
        add(Cue(f, "lever_jiggle", f"he jiggles the lever ({k + 1})", lambda k=k: mono(G.kenney(sd("lj", k), "impactMetal_light", 5, 1.5 + 0.05 * k)), -28, p=0.1, room="kitchen", send=0.2))
    # ---- s6b pumps
    pc = b("s6b_cut", 689)
    add(Cue(pc, "pumps_cut", "'pumps': the motors lose power - a contactor clack, the hum sags", g0(lambda: G.power_die(sd("pc"), 0.8, 120)), -17, bus="hits", room="hall", send=0.3))
    add(Cue(pc + 1, "pumps_winddown", "...the motors winding down (REAL turbine_winddown.mp3, the coast-down)", A("turbine_winddown", 4.0, 6.5, 4.0, fin=0.1, fout=0.5), -20,
            cut=(S["s7"] + 4) / FPS, room="hall", send=0.25))
    for k in range(3):
        add(Cue(b("s6b_lamps", 690) + k, "run_lamp", f"a RUN lamp clicks off ({k + 1})", lambda k=k: mono(G.kenney(sd("rl", k), "metalClick", 1, 0.85 + 0.08 * k)), -25,
                p=(-0.4, 0.0, 0.4)[k], dt=0.5 * k / FPS, room="hall", send=0.2))
    g0_, g1_ = b("s6b_gauge0", 693), b("s6b_gauge1", 707)
    add(Cue(g0_, "gauge", f"the pressure gauge needle sinks to zero ({g0_}-{g1_})", g0(lambda: G.gauge_drop(sd("gd"), fr(g1_ - g0_))), -27))
    # ---- s7 store (agent D re-staging 801-841: these frames may move)
    sn0, sn1 = b("s7_sniff0", 778), b("s7_sniff1", 786)
    add(Cue(sn0, "sniff", "he sniffs the air...", g0(lambda: G.gasp_h(sd("sn0"), 0.16, 1.6, 1.0)), -25))
    add(Cue(sn0 + 3, "sniff", "...again", g0(lambda: G.gasp_h(sd("sn1"), 0.14, 1.7, 1.0)), -26))
    add(Cue(sn1 - 2, "wince", "...and winces at the smell (a short breath out)", g0(lambda: G.exhale(sd("wc"), 0.35, 0.9)), -25))
    for k, nm in enumerate(("s7_can0", "s7_can1")):
        f = b(nm, (806, 833)[k])
        add(Cue(f, "can_take", f"he takes a can off the shelf ({k + 1}): a tin scrape", g0(lambda k=k: G.tin_scrape(sd("ct", k))), -26, p=(0.3, -0.2)[k], room="store", send=0.2))
        add(Cue(f + 2, "can_tick", "...the can knocks its neighbour", lambda k=k: mono(G.kenney(sd("ck", k), "impactTin_medium", 5, 1.3)), -26, p=(0.3, -0.2)[k], room="store", send=0.2))
    add(Cue(b("s7_drop", 818), "can_toss", "he drops a can into the cart (a little whoosh)", lambda: G.swish(sd("cts"), 0.16, 600, 3000), -29))
    ld = b("s7_land", 823)
    add(Cue(ld, "can_land", "...it lands in the wire cart: a tin clunk", lambda: mono(G.kenney(sd("cl"), "impactTin_medium", 5, 0.9)), -16, bus="hits", room="store", send=0.25))
    add(Cue(ld, "cart_rattle", "...the cart's wire rattles", lambda: mono(G.kenney(sd("cr"), "impactMetal_medium", 3, 1.1)), -20, room="store", send=0.25))
    add(Cue(b("s7_scrape0", 838), "spoon_scrape", "a spoon scrapes inside the can (REAL tin_can_eating.mp3)", A("tin_can_eating", 0.75, 1.4, 1.0, fin=0.05, fout=0.1), -20))
    add(Cue(b("s7_bite", 851), "bite", "a bite (REAL tin_can_eating.mp3)", A("tin_can_eating", 3.3, 3.68, 3.4, fout=0.08), -21))
    c0_, c1_ = b("s7_chew0", 854), b("s7_chew1", 875)
    add(Cue(c0_, "chewing", f"chewing ({c0_}-{c1_}) (REAL tin_can_eating.mp3)", A("tin_can_eating", 3.95, 3.95 + fr(c1_ - c0_) + 0.1, 4.0, fin=0.03, fout=0.12), -24))
    add(Cue(b("s7_scrape1", 877), "spoon_scrape", "another scrape (REAL tin_can_eating.mp3)", A("tin_can_eating", 2.05, 2.45, 2.15, fin=0.03, fout=0.06), -21, cut=(S["s8"] + 3) / FPS))
    # ---- s8 roof
    for k, (nm0, nm1, a_) in enumerate((("s8_drill0a", "s8_drill0b", 0.3), ("s8_drill1a", "s8_drill1b", 2.0))):
        f0, f1 = b(nm0, (896, 917)[k]), b(nm1, (912, 930)[k])
        add(Cue(f0, "drill", f"the drill drives a screw into the panel frame ({k + 1}, {f0}-{f1}) (REAL drill_bursts.mp3)",
                A("drill_bursts", a_, a_ + fr(f1 - f0) + 0.06, a_, fin=0.02, fout=0.06), -14, bus="hits", p=0.15, room="street", send=0.1))
    add(Cue(b("s8_down", 936), "drill_down", "he sets the drill down on the roof", lambda: mono(G.kenney(sd("dd"), "impactPlate_light", 5, 0.8)), -23, p=0.2))
    add(Cue(b("s8_down", 936) - 3, "drill_down_cloth", "...(sleeve)", g0(lambda: G.cloth(sd("ddc"), 0.3, 0.6, 1.1)), -30))
    # ---- s9 bike
    for k, nm in enumerate(("s9_swerve0", "s9_swerve1")):
        f = b(nm, (1061, 1118)[k])
        add(Cue(f, "swerve", f"he swerves round a car ({k + 1}): air + tyres scrubbing the leaves", lambda k=k: G.swish(sd("sw", k), 0.4, 300, 1800), -22, p=(-0.3, 0.3)[k]))
    add(Cue(b("s9_exhale", 1124), "happy_exhale", "a happy breath out", g0(lambda: G.exhale(sd("hx"), 0.5, 1.0)), -22))
    # ---- s10 highway
    add(Cue(b("s10_snort", 1186), "doe_snort", "the lead doe stops and gives a soft snort (REAL deer_snort.mp3)", A("deer_snort", 0.35, 1.7, 0.45, fin=0.02, fout=0.2), -16, p=0.15))
    # ---- s11 dinner
    for k, nm in enumerate(("s11_clink0", "s11_clink1")):
        f = b(nm, (1262, 1298)[k])
        add(Cue(f, "spoon_clink", f"his spoon clinks on the bowl ({k + 1})", lambda k=k: mono(G.kenney(sd("sc", k), "impactGlass_light", 3, 1.45 + 0.05 * k)), -22, room="bedroom", send=0.25))
    d0_, d1_ = b("s11_down0", 1339), b("s11_down1", 1353)
    add(Cue(d0_, "spoon_down_arm", f"he puts the spoon down ({d0_}-{d1_}) (sleeve)", g0(lambda: G.cloth(sd("sda"), fr(d1_ - d0_), 0.4, 1.0)), -31))
    add(Cue(d1_ - 2, "spoon_down", "...the spoon set down on the table", lambda: mono(G.kenney(sd("sd2"), "impactPlate_light", 5, 1.3)), -25, room="bedroom", send=0.25))
    # ---- s12 finale
    add(Cue(b("s12_lantern", 1510), "lantern_click", "he switches the lantern on (a click)", lambda: mono(G.kenney(sd("lc"), "metalClick", 1, 0.9)), -21, p=0.1))
    add(Cue(b("s12_lantern", 1510) + 1, "lantern_switch", "...the switch's soft thunk", lambda: mono(G.kenney(sd("ls"), "impactGeneric_light", 3, 1.2)), -28, p=0.1))
    return C


# ================================================================ render
ROOMS = {
    "bedroom": dict(rt60=0.45, seed=51, pre=0.005, hf=1.0, early=[(0.009, 0.3, -0.5), (0.015, 0.25, 0.5)]),
    "street": dict(rt60=1.4, seed=52, pre=0.03, hf=0.9, early=[(0.05, 0.25, -0.6), (0.083, 0.2, 0.6), (0.13, 0.15, 0.0)]),
    "hall": dict(rt60=2.6, seed=53, pre=0.03, hf=1.1, early=[(0.045, 0.3, -0.5), (0.08, 0.25, 0.5), (0.14, 0.2, 0.0)]),
    "kitchen": dict(rt60=0.5, seed=54, pre=0.004, hf=1.3, early=[(0.008, 0.35, -0.5), (0.013, 0.3, 0.5)]),
    "store": dict(rt60=1.1, seed=55, pre=0.012, hf=1.1, early=[(0.019, 0.3, -0.5), (0.033, 0.25, 0.5)]),
    "city": dict(rt60=3.2, seed=56, pre=0.08, hf=0.7, early=[(0.15, 0.25, -0.6), (0.27, 0.2, 0.6), (0.4, 0.15, 0.0)]),
}
BED_OFFSET, EVENT_OFFSET = 8.0, 8.0
TRIM_REQ = {"main": 2.0, "hits": 3.0}   # min LU the voice stays above each event (speech band, pre-duck) on spoken words
SPEECH_BAND = (250.0, 5000.0)
TRIM_MAX = 12.0
BUS_CEIL = 10 ** (-7 / 20)
PEAK_CAP = 10 ** (-10 / 20)


def source_hash():
    h = hashlib.sha1()
    for f in ("sfx_last.py", "sfx_last_gen.py", "sfx_ant2_gen.py", "dsp_ant2.py", "beats_last.py"):
        h.update(open(os.path.join(HERE, f), "rb").read())
    h.update(open(beats_last.CACHE, "rb").read())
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
    from scipy import signal as sg
    return sg.sosfiltfilt(sg.butter(2, f, btype=kind, fs=SR, output="sos"), x, axis=-1)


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
    """1 until the picture starts fading to black (FADE0), an equal-power fade to 0 at FADE1, 0 after (silence to TOTAL)"""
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
    import mix_last
    from dsp_ant2 import write_wav
    v = st(mix_last.load_voice())
    buses, C = render(integrated(v), print)
    os.makedirs(AUD, exist_ok=True)
    write_wav(os.path.join(AUD, "sfx.wav"), buses["main"] + buses["hits"])
    for c in sorted(C, key=lambda c: c.t):
        print(f"{c.t:7.3f}  {c.frame:5d}  {c.name:<16} {c.lvl:+4.0f} {c.trim:+5.1f}  {c.desc}")
    print(f"wrote {os.path.join(AUD, 'sfx.wav')} (dry, before ducking; run mix_last.py for the mix)")


if __name__ == "__main__":
    main()
