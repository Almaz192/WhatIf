# What If 04 "Ten Million" SFX (engine copied from sfx_last.py, which stays untouched): every sound effect + ambience
# bed as a cue list timed to the edit. A light, tense, slightly playful heist: real places (a morning street, a motel at
# night, a gas station at night, a quiet small town, a car wash, a home, an airport hall, a bank back room) and crisp
# close foley on the money - bags, bills, the till, the ten on the tray, the counting machine, the cuffs. REAL recorded sounds (assets/sfx_ten: ElevenLabs SFX v3 generated for this
# video + copies of Generations / Glitch History sounds + Kenney CC0 foley; assets/sfx_last / sfx_inv: birds, wind,
# room tone, banknotes, the cash register, Kenney steps / cloth / impacts) carry the beds and the key moments; the rest
# is synthesized (sfx_ten_gen.py).
# Timing: beats_ten.py (the timeline + shot table + agent C's event table dumped from the TS edit; EVENTS = the frames
# the picture agents reported, checked against the shot files). Two stereo buses (main + hits; hits are ducked less).
# Levels: an EVENT's level is its max momentary loudness in LU vs the voice's integrated loudness; a BED's level is its
# integrated loudness vs the voice (after its automation curve). Every event is auto-trimmed so the voice stays on top.
# The end: the picture fades to black FADE0-FADE1 (TOTAL-26 .. TOTAL-6, v4: 1894-1914); every SFX fades with it, then silence
# to TOTAL (1920). v4 (2026-12-07): the diner is gone - the gas station (s3) and the bank + gas station flashback (s10).
#   python tools/audio/sfx_ten.py   -> videos/04-ten-million/audio/sfx.wav (dry, before ducking) + cue printout
import hashlib
import math
import os
import sys
import zlib
import numpy as np
from dsp_ant2 import SR, ns, rng, dbg, lp, hp, bp, pan, st, place, fades, make_ir, convolve_st, momentary, momentary_max, integrated
import sfx_ten_gen as G
import beats_ten

BT = beats_ten.Beats()
B = BT.B
FPS = beats_ten.FPS
DUR = BT.DUR
N = ns(DUR)
HERE = os.path.dirname(os.path.abspath(__file__))
AUD = beats_ten.AUD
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
def L_(name, start=0.0, lpf=None, hpf=None, **kw):
    """a REAL loop as a bed generator (optionally low-passed: heard through a window / a wall)"""
    def gen(n, r, t0):
        x = G.loop(name, n, r, start=start, **kw)
        x = lp(x, lpf, 1) if lpf else x
        return hp(x, hpf, 1) if hpf else x
    return gen


def Y_(fn):
    return lambda n, r, t0: fn(n, r)


def beds():
    S = SEG
    s1, s2, s3, s4, s5, s6, s7, s8, s9, s10, s11a, s11b = (S[k] for k in ("s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8", "s9", "s10", "s11a", "s11b"))
    gas = BT.shot("G3a", (468, 506))[0]            # s3: the B3a mirror (motel) runs to here, then the gas station at night
    inside = BT.shot("G3b", (506, 542))[0]         # G3b-G3d: inside the shop, behind the counter
    road, main = BT.shot("D4b", (678, 712))[0], BT.shot("D4c", (712, 741))[0]   # D4b the country road, D4c main street
    show0, show1 = s6, b("c_carLook", 888) + 44     # C6-show: inside the showroom
    till = b("c_drawer", 1123) - 2         # C7-till: the booth
    alert = b("d_alert", 1393)
    lst = BT.shot("G10b", (1524, 1650))[0]         # s10: the serial-number monitor in the bank back room
    shop = b("g_shop", 1650)                       # s10: the gas station shop at night (the footage on the counter monitor)
    c1 = b("d_cuff1", 1817)
    return [
        # ---- s1 the sidewalk, morning: city traffic (the sirens come in as events from 86)
        Bed("city_traffic", s1, s2, L_("city_traffic_loop", 3.0), -18, 0, 4, auto=1 - 0.35 * rampf(88, 110),
            desc="REAL city_traffic_loop.mp3 (sfx_ten): a morning city street - steady traffic, far horns (a little lower once the sirens take over)"),
        # ---- s2 the motel room at night (+ the mirror shot B3a that opens s3)
        Bed("motel_room", s2, gas, L_("motel_room_loop", 2.0), -21, 4, 6, auto=1 - 0.35 * rampf(s3 - 4, s3 + 6),
            desc="REAL motel_room_loop.mp3 (sfx_ten): the motel room at night - the old window AC humming and rattling, the neon sign's buzz "
                 "(softer in the mirror shot)"),
        # ---- s3 the gas station at night: outside (G3a), then inside the shop behind the counter (G3b-G3d)
        Bed("gas_crickets", gas, s4, L_("amb_dusk_crickets", 2.0), -24, 8, 6, auto=1 - 0.45 * rampf(inside - 2, inside + 2),
            desc="REAL amb_dusk_crickets.mp3 (sfx_inv): crickets in the dark around the station (through the glass once we are inside)"),
        Bed("gas_highway", gas, s4, L_("city_traffic_loop", 21.0, lpf=450), -27, 8, 6, auto=1 - 0.4 * rampf(inside - 2, inside + 2),
            desc="REAL city_traffic_loop.mp3, low-passed and far: the highway's night hum"),
        Bed("gas_canopy", gas, inside + 2, L_("sodium_lamp_on", 0.4, a=1.3, b=3.45, xfade=0.4), -27, 8, 3,
            desc="REAL sodium_lamp_on.mp3 (sfx_last, the steady buzz): the canopy lights buzzing over the pumps"),
        Bed("gas_shop", inside - 2, s4, Y_(G.fluoro_hum), -30, 3, 6, desc="inside the shop: the ceiling panels' mains buzz ..."),
        Bed("gas_fridge", inside - 2, s4, Y_(G.kitchen_far), -31, 3, 6, desc="... and the glowing drinks fridge's compressor"),
        # ---- s4 the bathroom (the shave), the country road, main street
        Bed("bathroom", s4, road, Y_(G.bathroom_tone), -27, 6, 3, desc="a small tiled bathroom: dark room tone, a faint fan, a slow drip"),
        Bed("road_birds", road, main, L_("spring_field_birds_loop", 3.0), -22, 3, 3, desc="REAL spring_field_birds_loop.mp3 (sfx_last): the country road - birds, open air"),
        Bed("road_wind", road, main, L_("desert_wind_loop", 4.0, lpf=1500), -27, 3, 3, desc="REAL desert_wind_loop.mp3 (low-passed): a soft breeze over the verge"),
        # ---- s4c-s6 the small town's main street (quieter inside the showroom)
        Bed("town_birds", main, b("c_momRoom", 1030), L_("city_morning_birds_loop", 6.0), -22, 3, 6, auto=1 - 0.75 * bumpf(show0 - 3, show0 + 3, show1 - 3, show1 + 3),
            desc="REAL city_morning_birds_loop.mp3 (sfx_last): a quiet small-town main street - birds between the shop fronts, soft air"),
        Bed("town_far_cars", main, b("c_momRoom", 1030), L_("city_traffic_loop", 14.0, lpf=700), -30, 3, 6, auto=1 - 0.6 * bumpf(show0 - 3, show0 + 3, show1 - 3, show1 + 3),
            desc="REAL city_traffic_loop.mp3, low-passed and far: a car now and then a few streets away"),
        Bed("showroom", show0 - 2, show1 + 2, L_("apartment_tone_loop", 9.0), -28, 3, 3, desc="REAL apartment_tone_loop.mp3 (sfx_inv): inside the quiet showroom"),
        # ---- s6 mom's kitchen (draft 3, C6-mom): a warm quiet room, birds through the window
        Bed("mom_kitchen", b("c_momRoom", 1030), s7, L_("apartment_tone_loop", 3.0), -26, 2, 2, desc="REAL apartment_tone_loop.mp3 (sfx_inv): mom's quiet kitchen"),
        Bed("mom_birds", b("c_momRoom", 1030), s7, L_("spring_field_birds_loop", 8.0, lpf=2600), -31, 2, 2, desc="REAL spring_field_birds_loop.mp3, muffled: birds outside her window"),
        # ---- s7 the car wash, then the booth
        Bed("car_wash", s7, till + 2, L_("car_wash_loop", 1.0), -16, 4, 3,
            desc="REAL car_wash_loop.mp3 (sfx_ten): his car wash - high-pressure jets and the big spinning brushes"),
        Bed("wash_booth", till - 2, s8, L_("car_wash_loop", 6.0, lpf=900), -23, 3, 4, desc="...the same, muffled through the booth's glass while he works the till"),
        # ---- s8 home, two years later
        Bed("home_tone", s8, s9, L_("apartment_tone_loop", 15.0), -27, 4, 3, desc="REAL apartment_tone_loop.mp3 (sfx_inv): his quiet small house"),
        Bed("winter_wind", s8, s8 + 32, L_("desert_wind_loop", 9.0, lpf=1600), -26, 4, 10, desc="the time lapse: a winter wind at the window ..."),
        Bed("thaw", s8 + 8, s8 + 44, Y_(G.thaw_drips), -28, 6, 8, desc="... the snow melting (drips, a trickle) ..."),
        Bed("summer_birds", s8 + 28, s9, L_("city_morning_birds_loop", 21.0, lpf=3500), -27, 10, 3, desc="... and summer birds outside the window"),
        Bed("clock", s8, s9, lambda n, r, t0: G.clock_ticks(n, r, t0), -31, 4, 3, desc="a soft wall clock ticking"),
        # ---- s9 the airport hall (the hall drops away when the scan turns red), s11b the arrest
        Bed("airport", s9, s10, L_("airport_hall_loop", 2.0), -20, 4, 4, auto=1 - 0.7 * rampf(alert - 1, alert + 5) + 0.25 * rampf(s10 - 28, s10 - 8),
            desc=f"REAL airport_hall_loop.mp3 (sfx_ten): the terminal - crowd murmur, far PA, rolling suitcases; on the red alert ({alert}) it drops "
                 f"to a near-silence (his world stops), creeping back a little by {s10}"),
        Bed("airport_murmur", s9, s10, L_("museum_crowd_walla_loop", 1.0, lpf=2500), -27, 4, 4, auto=1 - 0.8 * rampf(alert - 1, alert + 5),
            desc="REAL museum_crowd_walla_loop.mp3 (Glitch History): extra murmur of the queue, low-passed"),
        Bed("airport_end", s11b, TOTAL, L_("airport_hall_loop", 12.0), -22, 6, 0, auto=1 - 0.25 * rampf(c1 + 8, c1 + 33),
            desc="the airport again for the arrest: the hall goes on around him (a touch quieter as the queue turns to stare); fades with the picture"),
        Bed("airport_end_murmur", s11b, TOTAL, L_("museum_crowd_walla_loop", 4.0, lpf=2200), -29, 6, 0, desc="the queue murmuring"),
        # ---- s10 the flashback: the bank's back room, then the gas station shop that night
        Bed("backroom_air", s10, shop, Y_(G.lab_hum), -29, 8, 4, desc="the bank's back room: ventilation air + a low hum"),
        Bed("backroom_lights", s10, shop, Y_(G.fluoro_hum), -33, 8, 4, desc="the back room's ceiling lights"),
        Bed("serial_monitor", lst - 2, shop, Y_(G.monitor_hum), -33, 4, 4, desc="the serial-number monitor's hum"),
        Bed("shop_night", shop - 4, s11a, Y_(G.fluoro_hum), -30, 6, 6, desc="the gas station shop that night: the ceiling panels' buzz ..."),
        Bed("shop_fridge", shop - 4, s11a, Y_(G.kitchen_far), -31, 6, 6, desc="... the drinks fridge ..."),
        Bed("shop_crickets", shop - 4, s11a, L_("amb_dusk_crickets", 9.0, lpf=2500), -32, 6, 6, desc="... crickets outside, through the glass ..."),
        Bed("cctv_hum", shop - 4, s11a + 2, Y_(G.monitor_hum), -29, 6, 3, desc="... and the counter monitor playing the security footage: hum + fine static"),
        # ---- s11a the detective's desk at night
        Bed("desk_room", s11a, s11b, L_("apartment_tone_loop", 30.0), -29, 8, 4, desc="REAL apartment_tone_loop.mp3 (sfx_inv): the detective's office at night, quiet"),
        Bed("desk_far_town", s11a, s11b, L_("city_traffic_loop", 33.0, lpf=500), -33, 8, 4, desc="REAL city_traffic_loop.mp3, far and low-passed: the town at night outside"),
    ]


# ================================================================ cues
def cues():
    C = []
    add = C.append
    S = SEG
    # ---- s1 the sidewalk: the truck, the bags, the coffee, the run
    add(Cue(b("a_bump", 0) + 1, "truck_pothole", "the armored truck's wheels slam into the pothole (REAL truck_pothole_doors.mp3)",
            A("truck_pothole_doors", 1.56, 4.0, 1.66, fin=0.01, fout=0.4), -8, bus="hits", room="street", send=0.15))
    add(Cue(b("a_bump", 0), "truck_weight", "...the truck's weight (a low thud under it)", g0(lambda: G.low_hit(sd("tw"), 42, 1.0, 1.2)), -16, bus="hits"))
    add(Cue(b("a_doors", 3), "doors_bang", "the rear doors burst open (a metal bang)", lambda: mono(G.kenney(sd("db"), "impactMetal_medium", 3, 0.8)), -14, bus="hits", p=0.25,
            room="street", send=0.2))
    add(Cue(b("a_doors", 3) + 5, "doors_flap", "...the doors swing and flap", lambda: mono(G.kenney(sd("df"), "impactMetal_light", 5, 0.75)), -22, p=0.3, room="street", send=0.2))
    for k in range(4):
        f = b(f"a_bag{k}", (17, 19, 21, 24)[k])
        add(Cue(f, "bag_thud", f"cash bag {k + 1} lands on the asphalt at his feet (REAL cash_bag_thuds.mp3)",
                A("cash_bag_thuds", 1.52, 2.4, 1.61, rate=(1.0, 0.94, 1.06, 0.97)[k], fout=0.08), (-10, -13, -12, -12)[k], bus="hits",
                p=(-0.3, 0.2, -0.1, 0.35)[k], room="street", send=0.12))
        add(Cue(f, "bag_body", "...the bag's heavy body", lambda k=k: mono(G.kenney(sd("bb", k), "impactSoft_heavy", 5)), -18, p=(-0.3, 0.2, -0.1, 0.35)[k]))
    # owner 2026-12-07: the hook title "$10 MILLION" (green, WiTen.tsx HookTitle) lands on "million" with a cash-register ka-ching
    add(Cue(37, "title_ka_ching", "the green $10 MILLION title lands: ka-ching (REAL cash_register.mp3)", A("cash_register", 0.2, 2.6, 0.60, fout=0.3), -10,
            bus="hits", p=0.0))
    add(Cue(30, "gasp", "he flinches, then gasps", g0(lambda: G.gasp_h(sd("gs"), 0.36, 1.0)), -24))
    add(Cue(b("a_coffee_land", 74), "coffee_drop", "he drops his coffee: the cup hits the sidewalk (REAL coffee_drop_splash.mp3)",
            A("coffee_drop_splash", 0.62, 1.0, 0.75, fout=0.05), -15, p=-0.15, room="street", send=0.1))
    add(Cue(b("a_splash", 78), "coffee_splash", "...and splashes", A("coffee_drop_splash", 1.0, 1.9, 1.06, fin=0.01, fout=0.2), -18, p=-0.15))
    add(Cue(b("a_squat", 76), "squat", "he squats to the bags (jacket)", g0(lambda: G.cloth(sd("sq"), 0.3, 0.8, 0.9, 0.5)), -26))
    add(Cue(b("a_grip", 82), "grip", "he grips two bags by the straps", lambda: mono(G.kenney(sd("gr"), "handleSmallLeather", 2, 0.85)), -22))
    add(Cue(b("a_grunt", 86), "grunt", "a grunt as he heaves them up", g0(lambda: G.grunt(sd("gu"), 0.32, 1.0)), -21))
    add(Cue(86, "sirens", "sirens closing in from 90 (REAL police_sirens.mp3, the build to the peak)", A("police_sirens", 5.0, 13.0, 5.0, fin=0.35, fout=0.3), -14,
            cut=(S["s2"] + 2) / FPS, room="street", send=0.2))
    add(Cue(b("a_screech0", 100), "screech", f"patrol car 1 brakes into the crossroad: tyres screech (100-114) (REAL tyre_screech.mp3)",
            A("tyre_screech", 0.78, 0.78 + fr(b("a_screech0e", 114) - b("a_screech0", 100)) + 0.25, 0.8, fin=0.05, fout=0.2), -15, p=0.4, room="street", send=0.25))
    add(Cue(b("a_screech1", 118), "screech", f"patrol car 2 (118-130)", A("tyre_screech", 1.5, 1.5 + fr(b("a_screech1e", 130) - b("a_screech1", 118)) + 0.3, 1.6, fin=0.05, fout=0.25),
            -17, p=-0.35, room="street", send=0.25))
    for k, f in enumerate(range(b("a_run", 90) + 3, S["s2"], 7)):
        add(Cue(f, "run_step", f"running footsteps, loaded with the bags ({k + 1})", lambda k=k: G.kstep(sd("rs", k), "concrete", 1.0), -22, p=0.12 if k % 2 else -0.12))
        if k % 2 == 0:
            add(Cue(f + 1, "bag_bounce", "...the bags bounce on his back", g0(lambda k=k: G.cloth(sd("bo", k), 0.18, 1.0, 0.8, 1.0)), -27))
    # ---- s2 the motel: four hiding places
    g_, u_, d_ = b("b_grab", 211), b("b_up", 224), b("b_bagdrop", 234)
    add(Cue(g_, "straps", "he grips a bag by both straps", lambda: mono(G.kenney(sd("st"), "handleSmallLeather", 2, 0.9, 1)), -22, room="motel", send=0.15))
    add(Cue(g_ + 2, "strain", f"he heaves - a strained 'nnngh' ({g_}-{u_})", g0(lambda: G.strain(sd("sn"), fr(u_ - g_), 1.0)), -25))
    add(Cue(g_ + 2, "heave_cloth", "...the jacket and the canvas", g0(lambda: G.cloth(sd("hc"), fr(u_ - g_ + 4), 0.9, 0.8, 0.8)), -25))
    add(Cue(d_, "bag_floor", "the bag drops to the floor (REAL cash_bag_thuds.mp3, darker)", lambda: (lp(G.clip("cash_bag_thuds", 1.52, 2.4, 0.9, fout=0.08), 2200, 1), (1.61 - 1.52) / 0.9),
            -14, bus="hits", room="motel", send=0.2))
    f0_, f1_ = b("b_floor0", 250), b("b_floor1", 258)
    add(Cue(f0_, "floor_creak", "place 1: the loose floorboards creak as he lifts them", g0(lambda: G.creak(sd("fc"), 0.4, 150)), -22, room="motel", send=0.15))
    add(Cue(f0_ + 4, "board_lift", "...a board knocks", lambda: mono(G.kenney(sd("bl"), "impactPlank_medium", 5, 1.1)), -22, room="motel", send=0.2))
    add(Cue(f1_, "board_set", "...set aside", lambda: mono(G.kenney(sd("bs"), "impactWood_light", 5)), -25, room="motel", send=0.2))
    add(Cue(b("b_floorlow", 262), "bag_lower", "he lowers the bag into the floor (canvas)", g0(lambda: G.cloth(sd("bw"), 0.25, 0.7, 0.8, 1.0)), -27))
    add(Cue(b("b_floordrop", 265), "bag_under", "...and lets it drop: a hollow thud under the floor", lambda: (lp(G.clip("cash_bag_thuds", 1.52, 2.4, 0.85, fout=0.08), 1500, 1), (1.61 - 1.52) / 0.85),
            -14, bus="hits", room="motel", send=0.3))
    add(Cue(b("b_floordrop", 265) + 1, "under_boards", "...the boards rattle", lambda: mono(G.kenney(sd("ub"), "impactPlank_medium", 5, 0.8)), -22, room="motel", send=0.2))
    v0_ = b("b_vent0", 274)
    add(Cue(v0_, "grille", "place 2: the vent grille set down", lambda: mono(G.kenney(sd("gl"), "impactMetal_light", 5, 1.2)), -24, p=0.2))
    add(Cue(v0_ + 3, "vent_shove", "...he shoves a bag into the sheet-metal duct", g0(lambda: G.grille_scrape(sd("vs"), 0.55)), -20, p=0.2, room="motel", send=0.15))
    c0_ = b("b_closet0", 298)
    add(Cue(c0_ + 1, "closet_shove", "place 3: arms up, he pushes a bag over the blankets on the high shelf", g0(lambda: G.cloth(sd("cs"), 0.45, 1.0, 0.7, 1.0)), -21, p=-0.2))
    add(Cue(c0_ + 7, "shelf_creak", "...the shelf creaks", g0(lambda: G.creak(sd("sc"), 0.3, 240)), -27, p=-0.2, room="motel", send=0.15))
    add(Cue(c0_ + 11, "bag_shelf", "...the bag settles", lambda: mono(G.kenney(sd("bsh"), "impactSoft_medium", 3, 0.9)), -24, p=-0.2))
    add(Cue(b("b_curtain0", 322) + 2, "curtain", "place 4: the bag in the tub - he draws the shower curtain (rings on the rod)", g0(lambda: G.curtain_rings(sd("cr"), 0.4)), -20, p=0.15,
            room="bath", send=0.2))
    # ---- s3 the mirror: look broke (hair, the sag on "broke", then the old jacket tugged on straight)
    hr = b("b_hair", 365)
    add(Cue(hr, "hair_rough", "he roughs up his hair", g0(lambda: G.cloth(sd("hr"), 0.8, 0.5, 1.4)), -28))
    add(Cue(b("b_sag", 401), "sag", "'broke': his shoulders sag (a breath out)", g0(lambda: G.exhale(sd("sg"), 0.45, 0.9)), -27))
    jk, jk1 = b("b_jacket", 435), b("b_jacket1", 456)
    add(Cue(jk, "jacket_tug", f"'wear an old jacket': he grips the lapels and tugs the crumpled jacket on straight ({jk}-{jk1})",
            g0(lambda: G.cloth(sd("jt"), 0.45, 0.9, 1.0, 0.6)), -25))
    add(Cue(jk + 12, "jacket_tug", "...a second tug", g0(lambda: G.cloth(sd("jt2"), 0.3, 0.8, 1.0, 0.5)), -27))
    # ---- s3 the gas station at night: the car door, the pump, the walk, the ten on the tray, the till
    add(Cue(b("g_door", 475), "car_door", "he pushes the car door shut behind him (REAL Kenney door close, slowed + darkened, a body thump, the latch)",
            lambda: G.car_door(sd("cd")), -17, p=-0.25, room="street", send=0.15))
    pmp = b("g_pump", 482)
    gas0 = BT.shot("G3a", (468, 506))[0] - 10             # the pump is heard from the xfade into G3a
    add(Cue(pmp, "pump_run", f"the pump runs, its display rolling up to 10.00 ... (to {pmp})", lambda: (G.pump_run(sd("pr"), fr(pmp - gas0)), fr(pmp - gas0)),
            -27, p=-0.35))
    add(Cue(pmp, "pump_clunk", "...and it stops: the nozzle's clunk (REAL Kenney metalLatch)", lambda: mono(G.kenney(sd("pc2"), "metalLatch", 1, 0.7, 0)), -21, p=-0.35,
            room="street", send=0.15))
    add(Cue(pmp + 2, "pump_beep", "...the pump's soft beep", g0(lambda: G.scan_beep(sd("pb2"), 1250.0, 0.1, 0.7)), -29, p=-0.35))
    for k in range(4):
        f = b(f"g_step{k}", (472, 485, 499, 509)[k])
        add(Cue(f, "gas_step", f"he walks warily to the night window (steps on the concrete pad) ({k + 1})", lambda k=k: G.kstep(sd("gst", k), "concrete", 0.85 if k < 3 else 0.55),
            -25 - (3 if k == 3 else 0), p=0.1 if k % 2 else -0.1, room="street", send=0.1))
    pk = b("g_pocket", 508)
    add(Cue(pk, "pocket_in", "his hand goes into the jacket pocket", g0(lambda: G.cloth(sd("gpi"), 0.3, 0.8, 0.9)), -26))
    add(Cue(pk + 6, "ten_out", "...out comes ONE ten (REAL banknotes_rustle.mp3)", A("banknotes_rustle", 0.35, 0.62, 0.40, fout=0.05), -25))
    tr, tr1 = b("g_tray", 524), b("g_slide1", 534)
    add(Cue(tr, "tray_put", "the ten goes down on the steel tray under the glass", lambda: mono(G.kenney(sd("tp"), "impactMetal_light", 5, 1.5)), -29, room="booth", send=0.1))
    add(Cue(tr, "tray_slide", f"...and he slides it through ({tr}-{tr1}): paper on steel (REAL banknotes_rustle.mp3 + a light metal scrape)",
            A("banknotes_rustle", 2.42, 2.42 + fr(tr1 - tr) + 0.05, 2.45, fout=0.06), -24))
    add(Cue(tr + 1, "tray_scrape", "...", g0(lambda: G.tin_scrape(sd("ts"), fr(tr1 - tr), 0.5)), -31))
    add(Cue(b("g_glance", 524) + 2, "camera_tick", "a tense glance up at the security camera (red LED): a tiny tension tick", g0(lambda: G.tension_tick(sd("ct"))), -25, bus="hits"))
    gb, pl1 = b("g_grab", 552), b("g_pull1", 560)
    add(Cue(gb, "ten_grab", "the cashier's fingers pin the ten (REAL banknotes_rustle.mp3)", A("banknotes_rustle", 0.64, 0.82, 0.68, fout=0.04), -25, p=0.15))
    add(Cue(gb + 1, "ten_pull", f"...and draw it in off the tray ({gb}-{pl1})", g0(lambda: G.tin_scrape(sd("tpl"), fr(pl1 - gb), 0.45)), -30, p=0.15))
    d0, d1 = b("g_drawer0", 571), b("g_drawer1", 578)
    add(Cue(d1, "till_open", f"the till drawer rolls out ({d0}-{d1}) (REAL drawer_open_full.mp3)", A("drawer_open_full", 0.55, 1.25, 0.80, fin=0.03, fout=0.12), -22,
            room="booth", send=0.15))
    add(Cue(d1 - 1, "till_bell", "...its little bell", g0(lambda: G.till_bell(sd("tb2"), 2550.0)), -24, bus="hits", room="booth", send=0.2))
    add(Cue(b("g_lay", 586), "ten_lay", "the cashier lays the ten in the tens slot (REAL banknotes_rustle.mp3)", A("banknotes_rustle", 2.6, 2.85, 2.65, fout=0.05), -25))
    add(Cue(b("g_shut1", 595), "till_shut", f"he pushes the drawer shut ({b('g_shut0', 590)}-{b('g_shut1', 595)}) (REAL drawer_slam.mp3)",
            A("drawer_slam", 1.12, 1.9, 1.25, fin=0.02, fout=0.2), -19, bus="hits", room="booth", send=0.2))
    # ---- s4 the shave, the passport, the move
    r0a, r0b, r1a, r1b = (b(k, d) for k, d in (("d_razor0a", 602), ("d_razor0b", 616), ("d_razor1a", 618), ("d_razor1b", 627)))
    add(Cue(r0a, "razor", f"the razor's last strokes ({r0a}-{r0b}) (REAL razor_shave.mp3)", A("razor_shave", 3.3, 3.3 + fr(r0b - r0a) + 0.1, 3.33, fin=0.02, fout=0.06), -19, room="bath", send=0.15))
    add(Cue(r1a, "razor", f"({r1a}-{r1b})", A("razor_shave", 5.86, 5.86 + fr(r1b - r1a) + 0.08, 5.89, fin=0.02, fout=0.06), -20, room="bath", send=0.15))
    add(Cue(b("d_passport", 628), "passport_pick", "he picks the new passport off the counter", lambda: mono(G.kenney(sd("pp"), "bookOpen", 1, 1.15)), -25, room="bath", send=0.15))
    add(Cue(b("d_page", 636), "passport_page", "a page turns (REAL paper_rustle.mp3)", A("paper_rustle", 0.25, 0.62, 0.33, fout=0.06), -24))
    cp = b("d_carpass", 682)
    add(Cue(cp, "car_pass", "his old car whooshes past the camera and rolls on toward the town (REAL car_pass_by.mp3)", A("car_pass_by", 2.85, 8.0, 3.30, fin=0.3, fout=0.6), -11,
            bus="hits", cut=(S["s4"] + 120) / FPS, room="street", send=0.1))
    mn = BT.shot("D4c", (712, 741))[0]
    for k, f in enumerate((mn + 4, mn + 11, mn + 18, mn + 25)):
        add(Cue(f, "local_step", "two locals walk past (soft steps)", lambda k=k: G.kstep(sd("ls", k), "concrete", 0.6), -31, p=0.5 - 0.25 * k))
    # ---- s5 the bank
    for k, f in enumerate(range(S["s5"] + 3, S["s5"] + 50, 15)):
        add(Cue(f, "walk_step", "he walks east past the bank", lambda k=k: G.kstep(sd("ws", k), "concrete", 0.8), -27, p=0.15 if k % 2 else -0.15))
    add(Cue(b("c_glanceBank", 778), "glance", "he glances at the bank door (collar)", g0(lambda: G.cloth(sd("gb"), 0.2, 0.5, 1.2)), -31))
    tel = BT.shot("C5-teller", (793, 874))[0]
    st0 = b("c_billFirst", 797) - 60                       # world/ten/bank.tsx tellerAt: a bill leaves the stack every 9 frames from start
    stop = b("c_tellerGlance", 854) + 3
    for k in range(40):
        f = st0 + 9 * k + 1
        if f < tel + 2 or f > stop:
            continue
        add(Cue(f, "bill_flick", "the teller counts bill by bill (every 9 frames, through the window) (REAL banknotes_rustle.mp3)",
                lambda k=k: (lp(G.clip("banknotes_rustle", 0.64, 0.8, 1.05 + 0.04 * (k % 3), fout=0.03), 5000, 1), 0.04), -27 - (k % 2), p=-0.1, room="bank", send=0.2))
    add(Cue(b("c_icon", 866), "alert_blip", "'reported': a red warning pops on her monitor", g0(lambda: G.alert_blip(sd("ab"))), -19, bus="hits", room="bank", send=0.15))
    # ---- s6 no flash
    add(Cue(b("c_carLook", 888) - 4, "stop_step", "he stops at the showroom glass", lambda: G.kstep(sd("ss"), "concrete", 0.7), -29))
    add(Cue(b("c_turnAway", 919), "nah", "he shakes it off (a breath out)", g0(lambda: G.exhale(sd("nh"), 0.35, 0.95)), -27))
    for k, f in enumerate((b("c_walkOff", 924) + 2, b("c_walkOff", 924) + 16)):
        add(Cue(f, "walk_on", "...and walks on", lambda k=k: G.kstep(sd("wo", k), "concrete", 0.6), -30))
    add(Cue(b("c_hover", 943), "hover_tick", "his thumb over POST: the button lights up (a tiny UI tick)", g0(lambda: G.phone_tick(sd("ht"), 2600, 0.6)), -27))
    add(Cue(b("c_pull", 954), "pull_back", "...he pulls the thumb back", lambda: G.swish(sd("pb"), 0.16, 700, 3000), -28))
    add(Cue(b("c_trashTap", 960), "trash_tap", "he taps DELETE", g0(lambda: G.phone_tick(sd("tt"), 1500, 1.0)), -23))
    add(Cue(b("c_deleted", 961), "deleted", "'POST DELETED' card pops (a crumple-whoosh into the trash)", lambda: G.swish(sd("dl2"), 0.3, 3000, 600), -24))
    add(Cue(b("c_deleted", 961) + 2, "deleted_pop", "...", g0(lambda: G.ui_pop(sd("dp"))), -25))
    rg, an = b("c_ring", 981), b("c_answer", 993)
    add(Cue(rg, "phone_buzz", f"MOM calls: it buzzes ({rg}-{an}) (REAL phone_vibrate_carpet.mp3)", A("phone_vibrate_carpet", 0.0, fr(an - rg) + 0.06, 0.03, fout=0.04), -21))
    add(Cue(an, "answer_tap", "he taps the green button", g0(lambda: G.phone_tick(sd("at"), 1700, 1.0)), -24))
    # ---- s7 the car wash + the till
    add(Cue(b("c_foamBlast", 1100), "foam_blast", "the foam cannon hits the car", g0(lambda: G.foam_blast(sd("fb"), 1.4)), -15, bus="hits", room="wash", send=0.15))
    dr = b("c_drawer", 1123)
    add(Cue(dr - 2, "drawer_open", "the till drawer rolls open (REAL drawer_open_full.mp3)", A("drawer_open_full", 1.35, 2.3, 1.74, fin=0.03, fout=0.15), -21, room="booth", send=0.15))
    add(Cue(dr, "till_ding", "...its little bell: ding", g0(lambda: G.till_bell(sd("td"))), -19, bus="hits", room="booth", send=0.2))
    add(Cue(b("c_stack1", 1141), "stack_slip", "he slips a banded stack under the customers' bills (REAL banknotes_rustle.mp3)", A("banknotes_rustle", 2.4, 2.95, 2.48, fout=0.06), -21))
    add(Cue(b("c_stack1", 1141) + 2, "stack_tap", "...the stack settles in the tray", lambda: mono(G.kenney(sd("sk"), "impactSoft_medium", 3, 1.3)), -27))
    add(Cue(b("c_customer", 1172), "customer_cash", "a customer hands cash over the counter (REAL banknotes_rustle.mp3)", A("banknotes_rustle", 0.35, 0.78, 0.40, fout=0.06), -22, p=0.3))
    add(Cue(b("c_stack2", 1196), "stack2", "a second stack goes in with the customer's bills (REAL banknotes_rustle.mp3)", A("banknotes_rustle", 1.85, 2.3, 1.90, fout=0.06), -22))
    add(Cue(b("c_close", 1208), "ka_ching", "he shuts the drawer: ka-ching (REAL cash_register.mp3)", A("cash_register", 0.2, 2.6, 0.60, fout=0.3), -14, bus="hits", room="booth", send=0.2))
    # ---- s8 two years later
    add(Cue(SEG["s8"] + 2, "timelapse", "time runs (a soft air sweep over the seasons)", lambda: (G.turn_air(sd("tl"), 1.0, 300, 2400), 0.5), -28))
    pt = b("a_pat", 1261)
    for k in range(2):
        add(Cue(pt + 4 * k, "bag_pat", f"he pats the folded empty bags ({k + 1})", lambda k=k: mono(G.kenney(sd("bp", k), "impactSoft_medium", 3, 1.1 + 0.05 * k)), -24 - 2 * k, room="house", send=0.15))
    add(Cue(b("a_click", 1295), "trackpad", "'book': the trackpad click", g0(lambda: G.pad_click(sd("pc"))), -22))
    add(Cue(b("a_chime", 1297), "chime", "...the booking chime (the plane button turns green)", g0(lambda: G.chime(sd("ch"))), -20, bus="hits"))
    add(Cue(b("a_unfold", 1311), "shades_unfold", "he unfolds his sunglasses (REAL glasses_fold.mp3)", A("glasses_fold", 0.15, 0.5, 0.24, fout=0.05), -22))
    add(Cue(b("a_shades", 1319), "shades_on", "'beach': puts them on", A("glasses_fold", 0.29, 0.8, 0.34, rate=0.9, fout=0.1), -24))
    # ---- s9 the airport
    for k, f in enumerate(range(b("d_steps0", 1332) + 2, b("d_steps1", 1360) + 1, 13)):
        add(Cue(f, "airport_step", "he strolls up to the booth (steps on the terminal floor)", lambda k=k: G.kstep(sd("as", k), "concrete", 0.8), -25, p=0.1 if k % 2 else -0.1,
                room="airport", send=0.15))
    add(Cue(b("d_fold", 1364), "shades_fold", "he takes the sunglasses off and folds them (REAL glasses_fold.mp3)", A("glasses_fold", 0.0, 0.8, 0.34, fout=0.1), -22))
    add(Cue(b("d_scan", 1374), "scan_beep", "'scans': the face camera's soft beep as the green line sweeps", g0(lambda: G.scan_beep(sd("sb"), 1950.0, 0.09)), -22, room="airport", send=0.1))
    add(Cue(b("d_scan", 1374) + 2, "scan_sweep", "...the scan sweep", lambda: (G.swish(sd("sw"), 0.35, 1800, 6000)[0] * 0.6, 0.0), -30))
    al = b("d_alert", 1393)
    add(Cue(al, "alarm", "'face': the frame turns RED - the hard error buzzer, twice", g0(lambda: G.alarm_beep(sd("al"), 2)), -11, bus="hits", room="airport", send=0.2))
    add(Cue(al, "alarm_low", "...a low thud under it (the drop)", g0(lambda: G.low_hit(sd("ah"), 46, 1.0, 1.8)), -17, bus="hits"))
    add(Cue(al + 3, "officer_lean", "the officer leans in (chair creak)", g0(lambda: G.creak(sd("ol"), 0.25, 260)), -29))
    sd_ = b("d_stand", 1426)
    add(Cue(sd_, "chair_back", "the officer pushes his chair back and stands", g0(lambda: G.caster_roll(sd("cb"), 0.6)), -21, room="airport", send=0.15))
    add(Cue(sd_ + 6, "stand_cloth", "...(uniform)", g0(lambda: G.cloth(sd("scl"), 0.4, 0.8, 0.9)), -27))
    add(Cue(b("d_drop", 1437) + 8, "gulp", "his smile drops: a nervous gulp (REAL nervous_gulp.mp3)", A("nervous_gulp", 0.3, 0.95, 0.46, fout=0.1), -23))
    add(Cue(b("w_step", 1458) - 4, "aside_hand", "'step aside': the officer's open hand", g0(lambda: G.cloth(sd("ah2"), 0.3, 0.6, 1.0)), -29))
    # ---- s10 the flashback: the bank's back room - the counting machine stops on his ten
    rc, tk, hop, rf0 = b("g_reach", 1486), b("g_take", 1492), b("g_hopper", 1500), b("g_riffle0", 1502)
    stp, red1 = b("g_stop", 1618), b("g_red1", 1624)
    add(Cue(rc, "deposit_bag", "a bank worker reaches into the gas station's deposit bag (canvas)", g0(lambda: G.cloth(sd("db2"), 0.35, 0.8, 0.8, 0.8)), -27, room="bank", send=0.1))
    add(Cue(tk, "stack_take", "she takes out the stack of bills (REAL banknotes_rustle.mp3)", A("banknotes_rustle", 1.85, 2.3, 1.90, fout=0.06), -24))
    add(Cue(hop, "hopper_in", "...and sets it in the machine's hopper", lambda: mono(G.kenney(sd("hp"), "impactSoft_medium", 3, 1.25)), -25, room="bank", send=0.1))
    add(Cue(hop + 1, "hopper_flick", "...", A("banknotes_rustle", 2.6, 2.85, 2.65, fout=0.05), -28))
    add(Cue(rf0, "counter_riffle", f"the counting machine riffles through the bills ({rf0}-{stp}): its motor + the bills (grains of the REAL banknotes_rustle.mp3)",
            lambda: (G.bill_counter(sd("bc"), fr(stp - rf0)), 0.0), -24, p=0.1, room="bank", send=0.15))
    add(Cue(stp, "counter_stop", "'your ten': the machine stops dead (a clack, the motor drops away)", g0(lambda: G.power_die(sd("cs2"), 0.3, 150.0)), -21, bus="hits", p=0.1))
    add(Cue(stp, "counter_clack", "...", lambda: mono(G.kenney(sd("cc2"), "impactMetal_light", 5, 1.3)), -25, p=0.1, room="bank", send=0.15))
    add(Cue(stp + 1, "ten_pop", "...one ten pops up out of the top slot (REAL banknotes_rustle.mp3, a crisp flick)", A("banknotes_rustle", 0.64, 0.82, 0.68, fout=0.04), -24, p=0.1))
    add(Cue(stp + 2, "counter_beep", "...the machine's lamp turns red: its error beeps", g0(lambda: G.alarm_beep(sd("cb2"), 3, 2300.0, 0.1, 0.07)), -21, bus="hits", p=0.1,
            room="bank", send=0.15))
    add(Cue(stp + 2, "row_red", f"...and that row of the serial list turns red ({stp}-{red1})", g0(lambda: G.alert_blip(sd("rr"))), -25, p=-0.2))
    add(Cue(b("g_turn", 1623), "gasp_turn", "she gasps and turns to the screen", g0(lambda: G.gasp_h(sd("gt"), 0.32, 1.25)), -30, p=0.1))
    add(Cue(b("g_turn", 1623) + 6, "turn_cloth", "...(cardigan)", g0(lambda: G.cloth(sd("tc"), 0.35, 0.7, 1.0)), -29, p=0.1))
    # ---- s10 the gas station shop that night: the detective + the cashier at the counter monitor
    add(Cue(b("g_lean", 1654), "det_lean", "the detective bends to the monitor (trench coat)", g0(lambda: G.cloth(sd("dl"), 0.5, 0.8, 0.8, 0.6)), -28, p=0.2))
    p0_, p1_ = b("g_point0", 1674), b("g_point1", 1682)
    add(Cue(p0_, "point", f"'camera': the cashier points at the screen ({p0_}-{p1_})", lambda: G.swish(sd("pt"), fr(p1_ - p0_), 700, 2600), -30, p=-0.2))
    add(Cue(p1_, "screen_tap", "...a fingertip tap on the screen glass", lambda: mono(G.kenney(sd("st2"), "impactGlass_light", 3, 1.4)), -27, p=-0.2))
    fz, z0, z1 = b("g_freeze", 1705), b("g_zoom0", 1710), b("g_zoom1", 1724)
    add(Cue(fz, "freeze_beep", "'saw': the footage freezes on his glance up (a pause beep, a digital glitch)", g0(lambda: G.freeze_beep(sd("fz"))), -22, bus="hits"))
    add(Cue(z0, "digital_zoom", f"'your face': the frozen frame blows up onto his face ({z0}-{z1}, subtle)", g0(lambda: G.digital_zoom(sd("dz"), fr(z1 - z0))), -29))
    # ---- s11a the evidence bag
    add(Cue(b("g_crinkle", 1744), "evidence_bag", "'ten million dollars...': the ten sealed in a plastic EVIDENCE bag on the desk (a crinkle)",
            g0(lambda: G.plastic_crinkle(sd("eb"), 0.7)), -25))
    add(Cue(b("g_crinkle", 1744) + 2, "evidence_paper", "...", lambda: (hp(G.clip("paper_rustle", 0.25, 0.75, 1.25, fout=0.08), 2000, 1), 0.0), -29))
    # ---- s11b the cuffs
    c0, c1 = b("d_cuff0", 1812), b("d_cuff1", 1817)
    add(Cue(c0 - 6, "wrists", "the officer takes his wrists behind his back", g0(lambda: G.cloth(sd("wr"), 0.3, 0.7, 1.0)), -27))
    add(Cue(c0, "cuff1", "the first cuff clicks shut (REAL handcuffs_click.mp3)", A("handcuffs_click", 0.76, 0.96, 0.81, fout=0.04), -14, bus="hits", room="airport", send=0.15))
    add(Cue(c1, "cuff2", "'caught': the second cuff ratchets shut (REAL handcuffs_click.mp3)", A("handcuffs_click", 0.93, 1.6, 0.98, fout=0.2), -12, bus="hits", room="airport", send=0.2))
    add(Cue(b("d_look", 1840), "cuff_jingle", "he looks down at the cuffs (the chain jingles)", lambda: mono(G.kenney(sd("cj"), "impactMetal_light", 5, 1.6)), -28))
    # ---- draft 3 (owner 2026-12-07): motion titles + sound design (WiTen.tsx Titles / titles.tsx), engine start, police
    WH = lambda: (G.clip("title_whoosh_hit", 0.0, 1.9, 1.0, 0.004, 0.3), 0.30)          # REAL title_whoosh_hit.mp3, impact at 0.30 s
    STAMP = lambda: (G.clip("rubber_stamp_thud", 0.36, 1.3, 1.0, 0.004, 0.2), 0.04)      # REAL rubber_stamp_thud.mp3, thud at 0.40 s
    add(Cue(b("w_million", 37) - 14, "t_hit10", "hook title: '$10' pops (whoosh-hit, REAL title_whoosh_hit.mp3)", WH, -17, bus="hits"))
    for k, f in enumerate(range(b("w_million", 37) + 2, SEG["s2"] - 6, 9)):
        add(Cue(f, "bill_flutter", f"bills rain down over the hook ({k + 1}) (REAL banknotes_rustle.mp3)",
                lambda k=k: (hp(G.clip("banknotes_rustle", 0.35 + 0.4 * (k % 5), 0.75 + 0.4 * (k % 5), 1.0 + 0.05 * (k % 3), fout=0.08), 1200, 1), 0.0),
                -27 - (k % 2) * 2, p=(-0.5, 0.4, -0.2, 0.55, 0.0)[k % 5]))
    add(Cue(b("w_deposits", 808), "t_deposits", "'DEPOSITS OVER' pops in (a light swish)", lambda: G.swish(sd("td1"), 0.22, 900, 4200), -24))
    add(Cue(b("w_tenThousand", 830), "t_hit10k", "'$10,000' slams in (whoosh-hit)", WH, -15, bus="hits"))
    add(Cue(b("w_reported", 866), "t_stamp_rep", "'reported': the red REPORTED stamp thumps on (REAL rubber_stamp_thud.mp3)", STAMP, -10, bus="hits"))
    add(Cue(b("w_reported", 866), "t_stamp_low", "...a low punch under it", g0(lambda: G.low_hit(sd("tsl"), 48, 1.0, 0.9)), -18, bus="hits"))
    add(Cue(b("w_sportsCar", 910) + 2, "engine_start", "'sports car': the coupe's V8 fires up and revs (REAL sports_car_start.mp3, roar at 1.35 s)",
            lambda: (G.clip("sports_car_start", 1.1, 3.6, 1.0, 0.05, 0.6), 0.25), -12, bus="hits", p=-0.2, room="street", send=0.12))
    add(Cue(b("w_twoYears", 1219), "t_hit_years", "'TWO YEARS LATER' pops in (whoosh-hit)", WH, -16, bus="hits"))
    add(Cue(b("w_tenMillion", 1748), "t_hit_10m", "finale: '$10,000,000' slams in (whoosh-hit)", WH, -13, bus="hits"))
    add(Cue(b("w_tenMillion", 1748) + 3, "t_kaching_10m", "...ka-ching (REAL cash_register.mp3)", A("cash_register", 0.2, 2.6, 0.60, fout=0.3), -16, bus="hits"))
    add(Cue(b("w_caught", 1814), "t_stamp_caught", "'caught': the red CAUGHT stamp thumps on (REAL rubber_stamp_thud.mp3)", STAMP, -9, bus="hits"))
    add(Cue(b("w_caught", 1814), "t_caught_low", "...a low punch", g0(lambda: G.low_hit(sd("tcl"), 44, 1.0, 1.1)), -16, bus="hits"))
    ov = b("w_overTen", 1833)
    add(Cue(ov + 2, "t_zeros_fall", "'ten': the ',000,000' falls away (a falling swish)", lambda: G.swish(sd("tzf"), 0.45, 3800, 500), -21))
    for k in range(4):
        add(Cue(ov + 8 + 3 * k, "t_zeros_clink", f"...the zeros clatter off ({k + 1})", lambda k=k: mono(G.kenney(sd("tzc", k), "impactMetal_light", 5, 1.5 + 0.1 * k)), -27 - k, p=0.2 * k - 0.3))
    add(Cue(SEG["s11b"], "police_whoop", "the arrest: a patrol car outside the terminal - two whoops, then the siren (REAL police_whoop_siren.mp3)",
            A("police_whoop_siren", 0.1, 3.4, 0.9, fin=0.05, fout=0.6), -18, room="airport", send=0.25))
    add(Cue(SEG["s11b"] + 70, "police_sirens_end", "...more sirens arriving to the end (REAL police_sirens.mp3)", A("police_sirens", 7.0, 12.0, 7.0, fin=0.6, fout=0.3), -21,
            room="airport", send=0.25))
    return C


# ================================================================ render
ROOMS = {
    "street": dict(rt60=1.3, seed=61, pre=0.03, hf=0.9, early=[(0.05, 0.25, -0.6), (0.083, 0.2, 0.6), (0.13, 0.15, 0.0)]),
    "motel": dict(rt60=0.45, seed=62, pre=0.005, hf=1.0, early=[(0.009, 0.3, -0.5), (0.015, 0.25, 0.5)]),
    "bath": dict(rt60=0.6, seed=63, pre=0.003, hf=1.4, early=[(0.006, 0.4, -0.5), (0.011, 0.35, 0.5)]),
    "bank": dict(rt60=1.5, seed=65, pre=0.015, hf=1.1, early=[(0.025, 0.3, -0.5), (0.04, 0.25, 0.5)]),
    "wash": dict(rt60=1.1, seed=66, pre=0.012, hf=1.2, early=[(0.02, 0.3, -0.5), (0.033, 0.25, 0.5)]),
    "booth": dict(rt60=0.35, seed=67, pre=0.003, hf=1.2, early=[(0.006, 0.35, -0.5), (0.01, 0.3, 0.5)]),
    "house": dict(rt60=0.5, seed=68, pre=0.005, hf=1.0, early=[(0.009, 0.3, -0.5), (0.015, 0.25, 0.5)]),
    "airport": dict(rt60=2.4, seed=69, pre=0.03, hf=1.0, early=[(0.045, 0.3, -0.5), (0.08, 0.25, 0.5), (0.14, 0.2, 0.0)]),
}
BED_OFFSET, EVENT_OFFSET = 8.0, 8.0
TRIM_REQ = {"main": 2.0, "hits": 3.0}   # min LU the voice stays above each event (speech band, pre-duck) on spoken words
SPEECH_BAND = (250.0, 5000.0)
TRIM_MAX = 12.0
BUS_CEIL = 10 ** (-7 / 20)
PEAK_CAP = 10 ** (-10 / 20)


def source_hash():
    h = hashlib.sha1()
    for f in ("sfx_ten.py", "sfx_ten_gen.py", "sfx_last_gen.py", "sfx_ant2_gen.py", "dsp_ant2.py", "beats_ten.py"):
        h.update(open(os.path.join(HERE, f), "rb").read())
    h.update(open(beats_ten.CACHE, "rb").read())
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
    import mix_ten
    from dsp_ant2 import write_wav
    v = st(mix_ten.load_voice())
    buses, C = render(integrated(v), print)
    os.makedirs(AUD, exist_ok=True)
    write_wav(os.path.join(AUD, "sfx.wav"), buses["main"] + buses["hits"])
    for c in sorted(C, key=lambda c: c.t):
        print(f"{c.t:7.3f}  {c.frame:5d}  {c.name:<16} {c.lvl:+4.0f} {c.trim:+5.1f}  {c.desc}")
    print(f"wrote {os.path.join(AUD, 'sfx.wav')} (dry, before ducking; run mix_ten.py for the mix)")


if __name__ == "__main__":
    main()
