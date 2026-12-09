# What If 05 "No Sleep" SFX (engine copied from sfx_sleep.py, which stays untouched): every sound effect + ambience bed as a cue
# list timed to the edit. Warm and funny at first (the burglar, the nights montage, the diner, the wedding), tender with the
# baby, then quiet, lonely and bittersweet from the "See you tomorrow" turn (900) to the end; the closing question is light again.
# KEY sounds are REAL recordings: assets/sfx_sleep = ElevenLabs Sound Effects v3 generated for this video (baby crying, guitar
# strums, sash window, snoring, diner door bell, wall clock, calendar tear, pan sizzle + flame whoosh, dumbbells, wedding cheer,
# laughs, yawn, giggle, TV, cereal, bushes, light switches, a muttering man) + Kenney CC0 foley (footsteps, doors, creaks, plates,
# books, impacts) + sfx_ten / sfx_last / sfx_inv / sfx (crickets, birds, room tone, sodium lamp, traffic, title hit, gulp).
# The rest is synthesized (sfx_sleep_gen.py): the title pops, the time-lapse rise, cloth, breaths, a moth, comic boing.
# Timing: beats_sleep.py (timeline + word beats dumped from the TS edit) + the event frames from videos/05-no-sleep/audio/EVENTS.md.
# Two stereo buses (main + hits; hits are ducked less). Levels: an EVENT's level is its max momentary loudness in LU vs the
# voice's integrated loudness; a BED's level is its integrated loudness vs the voice. Every event is auto-trimmed so the voice
# stays on top. The picture fades to black FADE0-FADE1 (TOTAL-26 .. TOTAL-6); every SFX fades with it, then silence to TOTAL.
#   python tools/audio/sfx_sleep.py   -> videos/05-no-sleep/audio/sfx.wav (dry, before ducking) + cue printout
import hashlib
import math
import os
import sys
import zlib
import numpy as np
from dsp_ant2 import SR, ns, rng, dbg, lp, hp, bp, pan, st, place, fades, make_ir, convolve_st, momentary, momentary_max, integrated
import sfx_sleep_gen as G
import beats_sleep

BT = beats_sleep.Beats()
B = BT.B
FPS = beats_sleep.FPS
DUR = BT.DUR
N = ns(DUR)
HERE = os.path.dirname(os.path.abspath(__file__))
AUD = beats_sleep.AUD
TOTAL = BT.TOTAL
SEG = BT.SEG
FADE0, FADE1 = BT.FADE0, BT.FADE1


def fr(f):
    return f / FPS


class Cue:
    def __init__(self, frame, name, desc, gen, lvl, p=0.0, room=None, send=0.0, bus="main", cut=None, lpf=None, dt=0.0, kind="event", split=None, vtrim=True, v2=False):
        self.frame, self.t = frame, frame / FPS + dt
        self.name, self.desc, self.gen, self.lvl = name, desc, gen, lvl
        self.p, self.room, self.send, self.bus, self.cut, self.lpf, self.kind = p, room, send, bus, cut, lpf, kind
        self.split = (bus == "hits") if split is None else split
        self.vtrim = vtrim
        self.v2 = v2
        self.trim, self.measured = 0.0, None


class Bed:
    """(name, frames [a, b), gen(n, r, t0) -> stereo, level LU vs voice (integrated, after `auto`), fade-in / -out frames,
    auto = per-frame linear gain over the whole video (or None), room send)"""

    def __init__(self, name, a, b, gen, lvl, fin=8, fout=8, auto=None, room=None, send=0.0, desc="", v2=False):
        self.v2 = v2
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





# ================================================================ draft 2: the v1 cues / beds are authored in v1 frames and moved with MAP
# (timeline2.ts: v1 [0,408) +0, [598,899) +60, [899,1782) +165, [1814,end) +139; dropped: the old montage [408,598) and [1782,1814));
# cues in dropped parts vanish, beds are clamped to their piece; new-part cues / beds are v2-native (v2=True).
V1_TOTAL = 1880
PIECES = [(a, (b if b < 90000 else V1_TOTAL), at) for a, b, at in BT.MAP]


def piece_of(f):
    for i, (a, b, at) in enumerate(PIECES):
        if a <= f < b:
            return i
    return None


def m_event(f):
    i = piece_of(f)
    return None if i is None else f + PIECES[i][2] - PIECES[i][0]


def m_bed(a, b):
    """-> (a2, b2) or None; a near the end of a piece snaps to the next piece's start, b just past a piece start to the previous piece's end"""
    ia, ib = piece_of(a), piece_of(b - 1)
    nxt = lambda i: next((p for p in PIECES if p[0] > (PIECES[i][0] if i is not None else a)), None)
    if ia is None:
        n = next((p for p in PIECES if p[0] > a), None)
        if n is None:
            return None
        a2 = n[2]
    else:
        pa, pb, pat = PIECES[ia]
        if pb - a <= 8 and ia + 1 < len(PIECES):
            a2 = PIECES[ia + 1][2]
        else:
            a2 = a + pat - pa
    if ib is None:
        pr = [p for p in PIECES if p[1] <= b - 1]
        if not pr:
            return None
        b2 = pr[-1][2] + pr[-1][1] - pr[-1][0]
    else:
        pa, pb, pat = PIECES[ib]
        if b - 1 - pa < 8 and ib > 0:
            b2 = PIECES[ib - 1][2] + PIECES[ib - 1][1] - PIECES[ib - 1][0]
        else:
            b2 = b + pat - pa
    return (a2, b2) if b2 > a2 else None


def inv_index():
    inv = np.zeros(TOTAL, int)
    last = 0
    for f2 in range(TOTAL):
        for a, b, at in PIECES:
            if at <= f2 < at + (b - a):
                last = f2 - at + a
                break
        inv[f2] = min(last, V1_TOTAL + 100)
    return inv


DROP_NAMES = ("spoon_crunch@1741", "spoon_clink@1740", "eyebrow@1766", "spoon_crunch@200", "spoon_clink@199")
DROP_HOOK = ("tiptoe", "freeze_gulp", "freeze_boing", "sack_thud", "sack_cloth", "wave_swish", "wave_cloth", "scramble", "scramble_cloth", "window_bang")


def remap_cues(C):
    out = []
    for c in C:
        if c.v2:
            out.append(c)
            continue
        if f"{c.name}@{c.frame}" in DROP_NAMES or (c.name in DROP_HOOK and 168 <= c.frame < 300):
            continue
        i = piece_of(c.frame)
        if i is None:
            continue
        off = PIECES[i][2] - PIECES[i][0]
        c.frame += off
        c.t += off / FPS
        if c.cut is not None:
            c.cut += off / FPS
        out.append(c)
    return out


def remap_beds(L):
    inv = inv_index()
    out = []
    for bd in L:
        if bd.v2:
            out.append(bd)
            continue
        if bd.name.startswith(("nights_", "end_")):
            continue
        r = m_bed(bd.a, bd.b)
        if r is None:
            continue
        bd.a, bd.b = r
        if bd.auto is not None:
            bd.auto = np.asarray(bd.auto, float)[inv]
        out.append(bd)
    return out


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


def beds_v1():
    S = SEG
    s1, s2, s3, s4, s5, s6, s7, s8, s9, s10, s11, s12, s13, s14, s15 = (S[f"s{i}"] for i in range(1, 16))
    return [
        # ---- s1 the hook: the living room at 3 AM (TV glow), the parents' bedroom, the open window, the street
        Bed("hook_tv", 0, s2 - 33, L_("tv_next_room_loop", 1.0), -27, 0, 6, auto=1 - 0.8 * bumpf(94, 100, 126, 132),
            desc="REAL tv_next_room_loop.mp3 (ElevenLabs, new): the TV muttering on the couch at night (almost gone in the parents' bedroom 95-128)"),
        Bed("hook_house", 0, s2 - 33, L_("apartment_tone_loop", 4.0), -31, 0, 6, desc="REAL apartment_tone_loop.mp3 (sfx_inv): the quiet suburban house at night"),
        Bed("hook_clock", 0, s2 - 33, L_("clock_tick_loop", 0.5), -34, 0, 6, desc="REAL clock_tick_loop.mp3 (ElevenLabs, new): the wall clock at 3:00, ticking"),
        Bed("hook_crickets", 132, s2, L_("amb_dusk_crickets", 3.0, lpf=5000), -27, 12, 6, auto=1 - 0.4 * rampf(250, 262),
            desc="REAL amb_dusk_crickets.mp3 (sfx_inv): crickets outside, in through the open window (from the sash going up)"),
        # ---- s2 the street: neighbours' windows go dark, crickets
        Bed("street_crickets", s2, s3 + 6, L_("amb_dusk_crickets", 9.0), -23, 6, 8, desc="REAL amb_dusk_crickets.mp3: the sleeping street, crickets"),
        Bed("street_air", s2, s3 + 6, L_("night_wind_owl_loop", 4.0, lpf=2500), -30, 6, 8, desc="REAL night_wind_owl_loop.mp3 (sfx_last, low-passed): a soft night breeze"),
        Bed("street_far", s2, s3 + 6, L_("city_traffic_loop", 30.0, lpf=400), -36, 6, 8, desc="REAL city_traffic_loop.mp3, far + low-passed: the town asleep"),
        # ---- s3 the nights montage: rooms at night
        Bed("nights_room", s3 - 4, s4 - 6, L_("apartment_tone_loop", 12.0), -29, 8, 6, desc="REAL apartment_tone_loop.mp3: a quiet house at night under the montage"),
        Bed("nights_crickets", s3 - 4, s4 - 6, L_("amb_dusk_crickets", 14.0, lpf=3500), -34, 8, 6, desc="REAL amb_dusk_crickets.mp3, muffled: the night outside"),
        Bed("nights_tv", 517, 547, L_("tv_next_room_loop", 6.0), -29, 4, 6, desc="REAL tv_next_room_loop.mp3: the TV on while he binges (from 517)"),
        # ---- s4 the 4 AM diner (+ the wedding garden after)
        Bed("diner", s4 - 4, s5 + 4, L_("diner_loop", 2.0), -21, 6, 8, desc="REAL diner_loop.mp3 (sfx_ten): a 4 AM roadside diner - quiet talk, dishes, the coffee machine"),
        Bed("diner_night", s4 - 4, s5 + 4, L_("amb_dusk_crickets", 20.0, lpf=1500), -36, 6, 8, desc="crickets through the diner's window"),
        Bed("wedding_birds", s5 - 2, s6 + 4, L_("spring_field_birds_loop", 5.0, lpf=7000), -22, 10, 10, desc="REAL spring_field_birds_loop.mp3 (sfx_last): a golden-hour garden - birds, open air"),
        Bed("wedding_air", s5 - 2, s6 + 4, L_("desert_wind_loop", 12.0, lpf=900), -32, 10, 10, desc="a warm breeze in the garden (low-passed)"),
        # ---- s6 the nursery at night, the bedroom
        Bed("nursery", s6 - 2, s7, L_("apartment_tone_loop", 18.0), -28, 8, 6, desc="REAL apartment_tone_loop.mp3: their quiet house at night"),
        Bed("nursery_crickets", s6 - 2, s7, L_("amb_dusk_crickets", 3.0, lpf=2200), -35, 8, 6, desc="crickets, through the window"),
        Bed("nursery_clock", s6 - 2, s7, L_("clock_tick_loop", 2.0), -35, 8, 6, desc="REAL clock_tick_loop.mp3: the nursery clock at 3:00"),
        # ---- s7 the upstairs hall at eleven; s8-s9 the window: the ticking clock (it gets louder: nothing else moves)
        Bed("hall_tone", s7 - 2, s8 + 4, L_("apartment_tone_loop", 7.0), -29, 6, 6, desc="REAL apartment_tone_loop.mp3: the upstairs hall"),
        Bed("clock_hall", 905, s8, L_("clock_tick_loop", 1.0), -27, 6, 6, desc="REAL clock_tick_loop.mp3: the hall clock striking eleven's minutes (ticks 905-950, on into the quiet)"),
        Bed("clock_window", s8, s10 - 4, L_("clock_tick_loop", 5.0), -23, 6, 10, auto=1 + 0.35 * rampf(s8, s8 + 40) - 0.55 * rampf(1100, 1130),
            desc="REAL clock_tick_loop.mp3: the clock ticking through the long night at the window (louder as the silence sinks in; softer in the dawn)"),
        Bed("window_night", s8, 1090, L_("amb_dusk_crickets", 22.0, lpf=1800), -33, 8, 30, desc="crickets at the window, through the glass"),
        Bed("window_lamp", s8, 1080, L_("sodium_lamp_on", 0.4, a=1.3, b=3.45, xfade=0.4, lpf=1500), -36, 8, 30, desc="REAL sodium_lamp_on.mp3 (sfx_last): the streetlight outside, faint"),
        Bed("dawn_birds", 1095, 1198, L_("city_morning_birds_loop", 6.0), -24, 36, 14, desc="REAL city_morning_birds_loop.mp3 (sfx_last): the first birds as the sky warms (from 1095)"),
        Bed("dawn_room", 1080, s10, L_("apartment_tone_loop", 25.0), -30, 20, 8, desc="the living room in the morning light"),
        # ---- s10 the empty street at night with the streetlight
        Bed("lamp_hum", s10, s11 - 4, L_("sodium_lamp_on", 0.4, a=1.3, b=3.45, xfade=0.4), -27, 8, 8, desc="REAL sodium_lamp_on.mp3: the streetlight's steady buzz over him"),
        Bed("street_night10", s10, s11 - 4, L_("amb_dusk_crickets", 31.0), -27, 8, 8, desc="REAL amb_dusk_crickets.mp3: the sleeping street, crickets"),
        Bed("street_owl", s10, s11 - 4, L_("night_wind_owl_loop", 9.0, lpf=3000), -32, 8, 8, desc="REAL night_wind_owl_loop.mp3: a night breeze, a far owl"),
        Bed("moth", s10, 1236, Y_(G.moth_flutter), -30, 6, 10, desc="a moth circling the lamp: soft papery wing flutter (synth)"),
        # ---- s11 the family asleep, then the sunrise
        Bed("doorway_room", s11 - 2, 1325, L_("apartment_tone_loop", 2.0), -28, 8, 14, desc="the hall at night: house tone"),
        Bed("doorway_clock", s11 - 2, 1325, L_("clock_tick_loop", 9.0), -30, 8, 14, desc="REAL clock_tick_loop.mp3: the clock, still ticking for him"),
        Bed("sunrise_birds", 1318, s12 + 6, L_("city_morning_birds_loop", 14.0), -21, 20, 10, auto=1 - 0.6 * rampf(1345, 1358),
            desc="REAL city_morning_birds_loop.mp3: the sunrise swell - the dawn chorus fills the bedroom (from the first light, 1325)"),
        Bed("sunrise_room", 1325, s12 + 6, L_("apartment_tone_loop", 6.0), -29, 14, 10, desc="a warm morning bedroom"),
        # ---- s12-s13 old age: the bedside lamp, the empty bed, the window
        Bed("old_room", s12 - 4, 1565, L_("apartment_tone_loop", 11.0), -28, 14, 14, auto=1 - 0.25 * rampf(1472, 1500), desc="REAL apartment_tone_loop.mp3: the old couple's bedroom at night - warm room tone"),
        Bed("old_hum", s12 - 4, 1565, Y_(G.room_hum), -33, 14, 14, desc="a bedside lamp's soft hum + the house's mains (synth)"),
        Bed("old_clock", s12, 1565, L_("clock_tick_loop", 11.0), -33, 14, 14, auto=1 + 0.5 * rampf(1472, 1530), desc="REAL clock_tick_loop.mp3: a clock far away - louder in the empty room"),
        Bed("alone_street", 1560, s14 + 8, L_("amb_dusk_crickets", 38.0, lpf=4500), -29, 16, 14, desc="the quiet night street outside the window: distant crickets"),
        Bed("alone_lamp", 1560, s14 + 8, L_("sodium_lamp_on", 0.4, a=1.3, b=3.45, xfade=0.4, lpf=2000), -34, 16, 14, desc="REAL sodium_lamp_on.mp3: a faint streetlamp buzz"),
        Bed("alone_room", 1560, s14 + 8, Y_(G.room_hum), -33, 16, 14, desc="his room's hum"),
        # ---- s14 one long day (the sky cycles): low room hum, dawn birds, day ambience, crickets back
        Bed("long_hum", s14 - 4, s15 + 4, Y_(G.room_hum), -30, 14, 8, desc="the low room hum behind his lit window, the whole way"),
        Bed("long_clock", s14, s15, L_("clock_tick_loop", 15.0), -30, 14, 8, auto=1 + 0.3 * rampf(s14, s15), desc="REAL clock_tick_loop.mp3: the clock ticks on through the long day"),
        Bed("long_birds", 1646, 1692, L_("city_morning_birds_loop", 3.0), -25, 12, 14, desc="REAL city_morning_birds_loop.mp3: dawn birds as the first sunrise passes (1648-1670)"),
        Bed("long_day", 1660, 1704, L_("city_traffic_loop", 5.0, lpf=900), -29, 14, 16, desc="REAL city_traffic_loop.mp3, far: the town's day ambience (to ~1685)"),
        Bed("long_crickets", 1686, s15 + 6, L_("amb_dusk_crickets", 17.0), -28, 14, 8, desc="REAL amb_dusk_crickets.mp3: crickets return as the sky goes dark again (~1690)"),
        # ---- s15 the couch again (loop to the hook)
        Bed("end_tv", s15 - 2, TOTAL, L_("tv_next_room_loop", 9.0), -27, 14, 0, desc="REAL tv_next_room_loop.mp3: the TV on the couch again - the loop back to the hook"),
        Bed("end_house", s15 - 2, TOTAL, L_("apartment_tone_loop", 9.0), -31, 14, 0, desc="the quiet suburban house at 3 AM again"),
        Bed("end_clock", s15 - 2, TOTAL, L_("clock_tick_loop", 11.0), -34, 14, 0, desc="the wall clock ticking"),
    ]


# ================================================================ cues
def cues_v1():
    C = []
    add = C.append
    S = SEG
    W = BT.W

    def clipc(f, name, desc, asset, a, b_, anchor, lvl, rate=1.0, p=0.0, bus="main", room=None, send=0.0, fin=0.004, fout=0.04, cut=None, lpf=None, mono_=False):
        gen = AM(asset, a, b_, anchor, rate, fin, fout) if mono_ else A(asset, a, b_, anchor, rate, fin, fout)
        add(Cue(f, name, desc, gen, lvl, p=p, bus=bus, room=room, send=send, cut=cut, lpf=lpf))

    def kc(f, name, desc, base, nvar, lvl, p=0.0, rate=None, k=None, room=None, send=0.0, bus="main", lpf=None):
        add(Cue(f, name, desc, lambda: mono(G.kenney(sd(name, f), base, nvar, rate, k)), lvl, p=p, room=room, send=send, bus=bus, lpf=lpf))

    def step(f, name, desc, surf, w, lvl, p=0.0, room=None, send=0.0):
        add(Cue(f, name, desc, lambda: G.kstep(sd(name, f), surf, w), lvl, p=p, room=room, send=send))

    def synth(f, name, desc, fn, lvl, p=0.0, bus="main", room=None, send=0.0, cut=None):
        add(Cue(f, name, desc, g0(fn), lvl, p=p, bus=bus, room=room, send=send, cut=cut))

    # ---------------------------------------------------------------- titles (coordinator): pop / whoosh hits
    clipc(68, "title_3", '"3" lands (REAL title_whoosh_hit.mp3)', "title_whoosh_hit", 0.0, 1.6, 0.3, -15, bus="hits")
    synth(75, "title_am", '"AM" pops in', lambda: G.ui_pop(sd("am"), 1.0), -22, p=0.1, bus="hits")
    clipc(369, "title_8h", '"+8 HOURS" lands', "title_whoosh_hit", 0.0, 1.5, 0.3, -17, rate=1.08, bus="hits")
    clipc(1135, "title_monday", "MONDAY lands - soft, a little hollow", "title_whoosh_hit", 0.0, 1.5, 0.3, -21, rate=0.86, bus="hits", lpf=3500)
    clipc(1169, "title_tuesday", "TUESDAY lands (under the page tear)", "title_whoosh_hit", 0.0, 1.5, 0.3, -22, rate=0.8, bus="hits", lpf=3000)
    clipc(1511, "title_23y", '"+23 YEARS" lands - slow and low', "title_whoosh_hit", 0.0, 1.8, 0.3, -20, rate=0.72, bus="hits", lpf=2500)
    clipc(1738, "title_would", '"WOULD ..." words pop in (the question)', "title_whoosh_hit", 0.0, 1.2, 0.3, -22, rate=1.15, bus="hits")
    synth(1758, "title_give", '"GIVE" pops', lambda: G.ui_pop(sd("gv"), 0.8), -24, p=-0.1, bus="hits")
    synth(1767, "title_sleep", '"SLEEP?" pops', lambda: G.ui_pop(sd("sl"), 1.0), -22, p=0.1, bus="hits")
    synth(1788, "title_yes", "YES: a warm positive ding", lambda: G.yes_ding(sd("yes")), -15, p=-0.3, bus="hits")
    synth(1801, "title_no", "NO: a low soft comic buzz", lambda: G.no_buzz(sd("no")), -18, p=0.3, bus="hits")

    # ---------------------------------------------------------------- s1 the hook
    for f, a_, anc in ((12, 0.62, 0.8), (50, 1.78, 1.83), (200, 2.45, 2.52), (1741, 0.62, 0.8)):
        clipc(f, "spoon_crunch", "he crunches a spoonful of cereal (REAL cereal_crunch.mp3, ElevenLabs)", "cereal_crunch", a_, a_ + 0.6, anc, -20, p=-0.15, fout=0.12, room="house", send=0.1)
        kc(f - 1, "spoon_clink", "...the spoon clinks the bowl", "impactPlate_light", 5, -30, p=-0.15)
    synth(48, "tv_flicker", "the TV's glow hums up a little", lambda: G.tv_on_pop(sd("tvp"), 0.5), -34, p=0.2)
    # the parents' bedroom: two sleepers (REAL snoring)
    clipc(97, "dad_snore", "dad snores, mouth open (REAL snore_loop.mp3, ElevenLabs)", "snore_loop", 4.25, 6.2, 4.45, -17, p=-0.35, fin=0.1, fout=0.25, room="house", send=0.1)
    clipc(111, "mom_snore", "...mom breathes and snores softly beside him (the same recording, higher and quieter)", "snore_loop", 8.2, 10.3, 8.45, -26, rate=1.18, p=0.4, fin=0.1, fout=0.25, room="house", send=0.1)
    clipc(126, "dad_snore2", "...dad's next snore, cut by the window", "snore_loop", 12.0, 13.2, 12.2, -24, p=-0.35, fin=0.1, fout=0.15, cut=134 / FPS)
    # the burglar
    clipc(132, "sash_up", "the sash window slides up (REAL sash_window_up.mp3, ElevenLabs)", "sash_window_up", 0.52, 1.75, 0.62, -13, p=0.4, fout=0.08, room="house", send=0.15)
    clipc(143, "sash_top", "...the sash knocks at the top of its run", "sash_window_up", 3.3, 4.1, 3.55, -17, p=0.4, fout=0.1, room="house", send=0.15)
    kc(155, "climb_thump", "he plants a foot on the sill (REAL Kenney wood impact)", "impactWood_light", 5, -19, p=0.35, room="house", send=0.1)
    synth(155, "climb_cloth", "...his striped jumper scrapes the frame", lambda: G.cloth(sd("cc"), 0.35, 0.8, 0.7, 0.6), -24, p=0.3)
    kc(166, "climb_thump2", "he drops softly inside", "impactSoft_heavy", 5, -17, p=0.1, room="house", send=0.12)
    synth(166, "climb_sack", "...the empty sack flaps against him", lambda: G.cloth(sd("cs"), 0.3, 0.7, 0.9, 0.9), -27, p=0.1)
    for i, f in enumerate(range(172, 189, 13)):
        step(f, "tiptoe", "burglar tiptoes (REAL Kenney wood footstep, soft)", "wood", 0.5, -23, p=-0.2 + 0.4 * (i % 2), room="house", send=0.1)
    step(185, "tiptoe", "burglar tiptoes (REAL Kenney wood footstep, soft)", "wood", 0.45, -24, p=0.1, room="house", send=0.1)
    clipc(250, "freeze_gulp", "the burglar freezes: a big gulp (REAL nervous_gulp.mp3, sfx_inv)", "nervous_gulp", 0.3, 1.2, 0.42, -17, p=0.1, fout=0.1, room="house", send=0.1)
    synth(250, "freeze_boing", "...a tiny comic jolt", lambda: G.comic_boing(sd("fb"), 0.8), -27, p=0.1)
    kc(257, "sack_thud", "the empty sack slumps to the floor (REAL Kenney soft impact)", "impactSoft_medium", 3, -22, p=0.2, room="house", send=0.1)
    synth(259, "sack_cloth", "...cloth settles", lambda: G.cloth(sd("sc"), 0.35, 0.8, 0.8, 0.6), -29, p=0.2)
    add(Cue(261, "wave_swish", "his casual wave: a tiny swish of an arm", lambda: G.swish(sd("wv"), 0.22, 500, 2600, 0.8), -29, p=-0.2))
    synth(262, "wave_cloth", "...sleeve", lambda: G.cloth(sd("wv2"), 0.25, 0.6, 0.8, 0.0), -33, p=-0.2)
    # He runs: the scramble (284-296), the dive (296-304), the run on the grass (305-338)
    for i, f in enumerate(range(284, 297, 3)):
        step(f, "scramble", "the burglar scrambles back for the window (REAL Kenney wood steps, quick)", "wood", 0.9, -17, p=0.3 - 0.15 * (i % 2), room="house", send=0.1)
    synth(286, "scramble_cloth", "...his jumper and sack thrash", lambda: G.cloth(sd("sc2"), 0.5, 1.0, 0.9, 0.7), -25, p=0.0)
    kc(293, "window_bang", "he hits the window frame", "impactWood_medium", 5, -18, p=0.4, room="house", send=0.15)
    clipc(297, "bush_crash", "he dives out and crashes into the bushes (REAL bush_crash.mp3, ElevenLabs)", "bush_crash", 0.95, 3.4, 1.29, -13, p=0.3, fout=0.4, room="street", send=0.15)
    n = 0
    for f in range(305, 340, 5):
        k_ = f - 305
        lv = -15 - 0.28 * k_
        add(Cue(f, "run_grass", "he sprints off over the grass (REAL Kenney grass footsteps)", lambda f=f: G.kstep(sd("rg", f), "grass", 1.0), lv, p=0.35 - 0.7 * (n % 2) * (1 - k_ / 70), room="street", send=0.15))
        n += 1

    # ---------------------------------------------------------------- s2 neighbours' windows go dark
    for i, f in enumerate((342, 347, 352, 356, 361, 366)):
        clipc(f, "light_click", "a neighbour's light goes off (REAL light_switches.mp3, ElevenLabs)", "light_switches", 1.03, 1.4, 1.1,
              -26 + 1.5 * (i % 2), rate=(1.0, 0.93, 1.07, 0.97, 1.05, 0.9)[i], p=(-0.6, 0.5, -0.3, 0.6, -0.5, 0.2)[i], room="street", send=0.25, lpf=6000)
    # ---------------------------------------------------------------- s3 the nights montage
    for f, nm_ in ((417, "curl up"), (433, "curl up")):
        synth(f, "curl_effort", f"he curls the dumbbell: effort ({nm_})", lambda f=f: G.grunt(sd("cu", f), 0.3, 0.9), -29, p=-0.1)
        synth(f, "curl_cloth", "...his shirt strains", lambda f=f: G.cloth(sd("cl", f), 0.4, 0.8, 0.6, 0.5), -28)
    clipc(424, "dumbbell_clank", "dumbbells clank at the top of the curl (REAL dumbbell_clank.mp3, ElevenLabs)", "dumbbell_clank", 2.75, 3.4, 2.86, -14, p=-0.2, fout=0.1, room="house", send=0.1)
    clipc(426, "dumbbell_clank2", "...and again (the bigger plate)", "dumbbell_clank", 6.15, 6.75, 6.28, -16, p=0.2, fout=0.1, room="house", send=0.1)
    clipc(440, "dumbbell_set", "the weight set back (REAL dumbbell_clank.mp3)", "dumbbell_clank", 3.8, 4.3, 3.89, -19, p=0.0, fout=0.1, room="house", send=0.1)
    add(Cue(424, "pump", "muscle 'pump': an airy rise and a soft pop", g0(lambda: G.pump_whoosh(sd("pm"), 0.3, 1.0)), -22, p=0.0))
    # guitar strums on the picture's beat
    for i, (f, an) in enumerate(zip((447, 455, 463, 471, 479), (1.01, 2.38, 2.92, 3.25, 4.09))):
        clipc(f, "guitar_strum", "he strums (REAL guitar_strum.mp3, ElevenLabs)", "guitar_strum", an - 0.02, an + 0.5, an, -15 - (0 if i < 4 else 2), p=0.1 - 0.1 * (i % 2), fin=0.002, fout=0.18, room="house", send=0.2)
    clipc(481, "guitar_last", "...the last chord rings out", "guitar_strum", 4.62, 5.9, 4.67, -17, p=0.0, fin=0.002, fout=0.5, room="house", send=0.25)
    # the tower of books
    for i, f in enumerate(range(486, 516, 4)):
        kc(f, "book_thud", "a finished book goes on the tower (REAL Kenney wood / plank impacts)", "impactWood_medium", 5, -19 + (3 if i == 3 else 0) , p=-0.1, room="house", send=0.1, rate=1.05 - 0.04 * i)
        if i % 2 == 0:
            kc(f - 6, "page_flip", "...a page flips (REAL Kenney book flip)", "bookFlip", 2, -28, p=0.2)
    kc(499, "book_peak", "the tallest book lands", "impactPlank_medium", 5, -17, p=0.0, rate=0.9, room="house", send=0.1)
    # binge: flop, TV, remote, laugh, snacks
    synth(517, "tv_on", "the TV switches on", lambda: G.tv_on_pop(sd("tvon"), 1.0), -23, p=0.3)
    kc(518, "sofa_flop", "he flops onto the sofa (REAL Kenney heavy soft impact)", "impactSoft_heavy", 5, -15, p=0.0, rate=0.85, room="house", send=0.1)
    synth(519, "sofa_cloth", "...cushions and cloth", lambda: G.cloth(sd("sfc"), 0.5, 0.9, 0.5, 0.8), -22)
    kc(521, "sofa_creak", "...the sofa springs creak (REAL Kenney creak)", "creak", 3, -26, rate=0.9, room="house", send=0.1)
    kc(528, "remote_click", "remote click (REAL Kenney metal click)", "metalClick", 1, -23, p=0.3, k=0)
    clipc(537, "his_laugh", "he laughs at the show (REAL man_laugh.mp3, ElevenLabs)", "man_laugh", 0.0, 1.5, 0.05, -18, p=0.0, fout=0.2, room="house", send=0.1)
    for f in (529, 532, 535, 540, 543):
        add(Cue(f, "snack_plop", "an empty snack bowl / can lands beside the sofa (REAL Kenney tin / soft impacts)",
                (lambda f=f: mono(G.kenney(sd("sp", f), "impactTin_medium" if f in (532, 540) else "impactSoft_medium", 5 if f in (532, 540) else 3))), -24, p=0.4 if f % 2 else -0.4, room="house", send=0.1))
    # cooking
    clipc(547, "pan_sizzle", "the pan sizzles (REAL pan_sizzle_flame.mp3, ElevenLabs)", "pan_sizzle_flame", 0.3, 3.0, 0.4, -22, fin=0.1, fout=0.5, p=0.1, room="house", send=0.1)
    clipc(561, "flame", "the pan flares: a gas flame whoosh (REAL flame_whoosh.mp3, ElevenLabs)", "flame_whoosh", 0.0, 1.9, 0.3, -12, fin=0.01, fout=0.5, p=0.0, bus="hits", room="house", send=0.1)
    kc(571, "pancake_land", "the pancake lands in the pan", "impactSoft_medium", 3, -24, p=0.1)
    kc(571, "pan_clank", "...the pan clanks the burner", "impactMetal_light", 5, -26, p=0.1, rate=0.9)
    for f in (576, 582, 587, 592):
        kc(f, "plate_clink", "a finished dish lands on the counter (REAL Kenney plate impact)", "impactPlate_medium", 5, -20, p=-0.4 + 0.25 * (f % 4), room="house", send=0.12)
    # ---------------------------------------------------------------- s4 the diner
    kc(610, "diner_door", "the diner door swings open (REAL Kenney door)", "doorOpen", 2, -23, p=0.5, room="diner", send=0.2)
    clipc(611, "door_bell", "the bell over the diner door jingles (REAL diner_door_bell.mp3, ElevenLabs)", "diner_door_bell", 0.72, 2.6, 0.85, -13, p=0.5, fout=0.3, room="diner", send=0.2)
    clipc(641, "door_bell_shut", "...and again as the door swings shut", "diner_door_bell", 3.1, 4.2, 3.2, -19, p=0.5, fout=0.3, room="diner", send=0.2)
    kc(642, "diner_door_shut", "...the door closes", "doorClose", 2, -23, p=0.5, room="diner", send=0.2)
    for i, f in enumerate((619, 634, 649, 663, 676)):
        step(f, "nurse_step", "the nurse walks in on tired feet (REAL Kenney footsteps)", "concrete", 0.5, -23, p=0.4 - 0.3 * i / 4, room="diner", send=0.15)
    kc(678, "stool_creak", "she sits: the stool creaks (REAL Kenney creak)", "creak", 3, -22, p=0.2, rate=0.9, room="diner", send=0.15)
    synth(677, "sit_cloth", "...her scrubs settle", lambda: G.cloth(sd("scr"), 0.4, 0.8, 0.6, 0.5), -27, p=0.2)
    clipc(688, "her_yawn", "she yawns (REAL woman_yawn.mp3, ElevenLabs)", "woman_yawn", 2.2, 3.9, 2.35, -19, p=0.15, fin=0.05, fout=0.25, room="diner", send=0.12)
    kc(699, "pie_slide", "he slides her his slice of pie: the plate scrapes the counter (REAL Kenney plate impact)", "impactPlate_light", 5, -23, p=-0.1, rate=0.85, room="diner", send=0.15)
    synth(698, "pie_scrape", "...across the counter", lambda: G.tin_scrape(sd("pie"), 0.4, 0.8), -26, p=-0.1)
    clipc(705, "her_laugh", "she laughs (REAL woman_laugh.mp3, ElevenLabs)", "woman_laugh", 2.2, 3.0, 2.28, -17, p=0.2, fout=0.12, room="diner", send=0.12)
    # ---------------------------------------------------------------- s5 the wedding
    clipc(719, "wedding_cheer", "the guests cheer (REAL wedding_cheer_claps.mp3, ElevenLabs)", "wedding_cheer_claps", 0.25, 3.4, 0.7, -15, fin=0.15, fout=0.5, room="street", send=0.15, cut=761 / FPS)
    clipc(727, "wedding_claps", "...and clap", "wedding_cheer_claps", 5.0, 7.0, 5.1, -19, fin=0.1, fout=0.4, p=0.2, room="street", send=0.15, cut=761 / FPS)
    # ---------------------------------------------------------------- s6 the baby
    clipc(772, "baby_fuss", "the baby fusses in the crib (REAL baby_cry.mp3, ElevenLabs)", "baby_cry", 0.3, 0.8, 0.35, -25, p=0.1, fin=0.05, fout=0.1, room="house", send=0.12)
    clipc(776, "baby_cry", "...then cries (REAL baby_cry.mp3, ElevenLabs: a newborn)", "baby_cry", 1.0, 4.6, 1.1, -12, p=0.0, fin=0.03, fout=0.5, room="house", send=0.15, cut=833 / FPS)
    synth(808, "lift_rustle", "he lifts her out of the crib: blanket and cloth", lambda: G.cloth(sd("lf"), 0.55, 0.9, 0.5, 0.8), -23, p=0.0)
    kc(809, "crib_creak", "...the crib rail creaks (REAL Kenney creak)", "creak", 3, -29, p=-0.3, rate=0.8, room="house", send=0.1)
    clipc(822, "shush", "he shushes her: a soft 'shh' (REAL shush_baby.mp3, ElevenLabs)", "shush_baby", 0.25, 1.5, 0.3, -24, p=0.0, fin=0.05, fout=0.25, room="house", send=0.15)
    synth(840, "baby_settle", "the baby settles: a small breath", lambda: G.exhale(sd("bs"), 0.45, 1.6, 0.6), -29, p=0.1)
    for i, f in enumerate((852, 866)):
        step(f, "carry_step", "he carries her past the bedroom door on soft steps (REAL Kenney carpet footsteps)", "carpet", 0.5, -24, p=-0.2 + 0.4 * i, room="house", send=0.12)
    clipc(853, "wife_breath", "his wife sleeps soundly through the door (REAL snore_loop.mp3, very quiet, muffled)", "snore_loop", 8.2, 10.3, 8.45, -33, rate=1.12, p=0.4, fin=0.2, fout=0.5, lpf=1400)
    clipc(880, "finger_shh", "finger to his lips: 'shh' (REAL shush_baby.mp3)", "shush_baby", 3.95, 4.5, 4.1, -27, p=0.0, fin=0.03, fout=0.1, room="house", send=0.12)
    # ---------------------------------------------------------------- s7 goodnight
    synth(953, "goodnight_wave", "they wave goodnight: sleeves", lambda: G.cloth(sd("gw"), 0.4, 0.7, 0.8, 0.0), -31, p=0.0)
    kc(987, "door1", "the daughter's door closes (REAL Kenney door)", "doorClose", 2, -17, p=-0.5, k=0, room="house", send=0.18)
    kc(988, "door2", "...the bedroom door closes (REAL Kenney door)", "doorClose", 2, -17, p=0.4, k=1, rate=0.92, room="house", send=0.18)
    for f, rt in ((989, 0.95), (992, 1.1)):
        clipc(f, "light_switch", "the lights go out: a switch click (REAL light_switches.mp3, ElevenLabs)", "light_switches", 1.03, 1.4, 1.1, -18, rate=rt, p=-0.4 if f == 989 else 0.4, room="house", send=0.15)
    # ---------------------------------------------------------------- s8-s9 the window
    clipc(1022, "far_car", "a car passes far off on the street (REAL car_pass_by.mp3, sfx_ten)", "car_pass_by", 1.6, 5.6, 2.9, -22, p=0.3, fin=0.4, fout=1.2, room="street", send=0.2, lpf=1800)
    kc(1008, "chair_creak", "he shifts in the armchair (REAL Kenney creak)", "creak", 3, -29, p=0.0, rate=0.85, room="house", send=0.1)
    add(Cue(1064, "timelapse", "the night turns to morning in a time-lapse: a long airy rise", g0(lambda: G.timelapse_whoosh(sd("tl"), 1.7, 1.0)), -21, p=0.0, cut=1124 / FPS))
    kc(1100, "window_creak", "he squints; the chair creaks again", "creak", 3, -30, rate=0.8, room="house", send=0.1)
    clipc(1169, "calendar_tear", "he tears the page off the wall calendar (REAL calendar_tear.mp3, ElevenLabs)", "calendar_tear", 1.45, 2.5, 1.7, -14, p=0.0, fin=0.02, fout=0.12, room="house", send=0.1)
    clipc(1173, "calendar_crumple", "...the page flutters / crumples", "calendar_tear", 3.0, 3.9, 3.15, -22, p=0.2, fin=0.05, fout=0.3)
    # ---------------------------------------------------------------- s10 the streetlight
    clipc(1190, "talk_murmur", "he murmurs to the lamp (REAL man_mutter.mp3, ElevenLabs, very faint)", "man_mutter", 1.2, 2.9, 1.3, -28, p=0.1, fin=0.1, fout=0.2, room="street", send=0.3)
    clipc(1207, "talk_murmur2", "...and again", "man_mutter", 4.7, 5.5, 4.85, -29, p=0.1, fin=0.05, fout=0.15, room="street", send=0.3)
    clipc(1221, "talk_murmur3", "...a last mumble", "man_mutter", 6.3, 7.0, 6.45, -30, p=0.1, fin=0.05, fout=0.15, room="street", send=0.3)
    synth(1250, "nod_sigh", "he nods, a small sigh", lambda: G.exhale(sd("sg"), 0.55, 0.85, 0.7), -26, p=0.0, room="street", send=0.2)
    # ---------------------------------------------------------------- s11 sunrise in the bedroom
    synth(1328, "duvet_rustle", "the family stirs: duvets rustle", lambda: G.cloth(sd("dv"), 0.8, 0.9, 0.6, 1.0), -22, p=-0.2)
    synth(1334, "duvet_rustle2", "...the daughter's covers", lambda: G.cloth(sd("dv2"), 0.6, 0.9, 0.7, 0.8), -25, p=0.3)
    clipc(1340, "wife_yawn", "his wife yawns and stretches (REAL woman_yawn.mp3, ElevenLabs)", "woman_yawn", 2.2, 3.9, 2.35, -21, p=-0.2, fin=0.05, fout=0.25, room="house", send=0.12)
    clipc(1344, "daughter_giggle", "the daughter giggles (REAL girl_giggle.mp3, ElevenLabs)", "girl_giggle", 0.0, 1.4, 0.15, -18, p=0.3, fout=0.15, room="house", send=0.12)
    # ---------------------------------------------------------------- s12-s13 old age
    synth(1420, "hand_cloth", "she takes his hand: the quilt shifts", lambda: G.cloth(sd("hc"), 0.4, 0.5, 0.5, 1.0), -31, p=-0.1)
    synth(1424, "quilt_rustle", "the quilt rustles", lambda: G.cloth(sd("qr"), 0.7, 0.5, 0.6, 1.0), -26, p=0.0)
    synth(1462, "soft_breath", "a soft breath out as she falls asleep", lambda: G.soft_breath(sd("sb"), 0.9, 1.0), -27, p=-0.1)
    kc(1566, "chair_creak_old", "he shifts in the chair at the window (REAL Kenney creak)", "creak", 3, -27, rate=0.75, room="house", send=0.12)
    # ---------------------------------------------------------------- s15 the eyebrow
    synth(1766, "eyebrow", "the raised eyebrow: a tiny comic boing", lambda: G.comic_boing(sd("eb"), 0.7), -25, p=0.0)
    return [c for c in C if c is not None]




# ================================================================ draft 2: the new parts (v2 frames) + the assembled lists
def beds_v2():
    return [
        # ---- the new montage 408-658 (audio/EVENTS.md "Draft 2 - B")
        Bed("m2_room", 408, 664, L_("apartment_tone_loop", 12.0), -29, 8, 8, v2=True, desc="REAL apartment_tone_loop.mp3: a quiet house at night under the new montage"),
        Bed("m2_night", 408, 482, L_("amb_dusk_crickets", 14.0, lpf=3500), -34, 8, 8, v2=True, desc="REAL amb_dusk_crickets.mp3, muffled: the night outside (guitar, the all-night study)"),
        Bed("m2_pen", 446, 474, L_("pen_scribble", 0.0, xfade=0.15), -23, 3, 2, v2=True, desc="REAL pen_scribble.mp3 (ElevenLabs, new): fast pencil scribbling through the all-night study (446-472)"),
        Bed("m2_dawn", 470, 484, L_("city_morning_birds_loop", 12.0), -26, 8, 6, v2=True, desc="REAL city_morning_birds_loop.mp3: soft dawn birds as he looks up, fresh (470-482)"),
        Bed("m2_exam", 482, 527, L_("exam_hall_loop", 1.0), -24, 4, 5, v2=True, desc="REAL exam_hall_loop.mp3 (ElevenLabs, new): a sunny exam hall where everyone is asleep - pencils, a far cough, room tone"),
        Bed("m2_fluoro", 482, 527, Y_(G.fluoro_hum), -34, 4, 5, v2=True, desc="the classroom's faint fluorescent hum (synth)"),
        Bed("m2_exam_birds", 482, 527, L_("spring_field_birds_loop", 15.0, lpf=5500), -30, 4, 5, v2=True, desc="REAL spring_field_birds_loop.mp3, muffled: birds outside the classroom window"),
        Bed("m2_tv", 527, 568, L_("tv_next_room_loop", 6.0), -29, 4, 6, v2=True, desc="REAL tv_next_room_loop.mp3: the TV while he binges (from 527)"),
        Bed("m2_kitchen", 566, 664, Y_(G.kitchen_far), -33, 6, 8, v2=True, desc="the kitchen at night: the fridge's far compressor (synth)"),
        # ---- "Every goal, checked. You're rich. You're happy." 959-1064 ("Draft 2 - C"): bright daylight; at 1064 the night starts DRY
        Bed("rich_kitchen", 959, 1004, L_("apartment_tone_loop", 21.0), -30, 10, 4, v2=True, desc="REAL apartment_tone_loop.mp3: a bright kitchen morning, room tone"),
        Bed("rich_kitchen_birds", 959, 1004, L_("spring_field_birds_loop", 2.0, lpf=4500), -29, 10, 4, v2=True, desc="REAL spring_field_birds_loop.mp3, muffled: a few birds outside the kitchen window"),
        Bed("rich_street", 1002, 1036, L_("city_morning_birds_loop", 18.0), -24, 3, 3, v2=True, desc="REAL city_morning_birds_loop.mp3: a sunny suburban street - birds"),
        Bed("rich_street_far", 1002, 1036, L_("city_traffic_loop", 7.0, lpf=900), -32, 3, 3, v2=True, desc="REAL city_traffic_loop.mp3, far: suburban day ambience (a far lawnmower's hum under it)"),
        Bed("rich_garden", 1034, 1064, L_("spring_field_birds_loop", 11.0), -23, 3, 4, v2=True, desc="REAL spring_field_birds_loop.mp3: golden-hour garden - birds, open air, up to the cut at 1064"),
        Bed("rich_air", 1002, 1064, L_("desert_wind_loop", 14.0, lpf=1300), -33, 3, 4, v2=True, desc="a warm breeze (low-passed)"),
        # ---- the sad final shot 1900-end ("Draft 2 - A")
        Bed("f_tv", 1898, TOTAL, L_("tv_next_room_loop", 9.0), -32, 16, 0, v2=True, desc="REAL tv_next_room_loop.mp3: the TV murmuring to nobody, very low"),
        Bed("f_house", 1898, TOTAL, L_("apartment_tone_loop", 9.0), -30, 16, 0, v2=True, desc="REAL apartment_tone_loop.mp3: his empty house at night"),
        Bed("f_clock", 1898, TOTAL, L_("clock_tick_loop", 11.0), -27, 16, 0, v2=True, desc="REAL clock_tick_loop.mp3: the wall clock ticking every second - the only thing that moves (1900-2012)"),
        Bed("f_crickets", 1898, TOTAL, L_("amb_dusk_crickets", 17.0, lpf=3500), -33, 16, 0, v2=True, desc="REAL amb_dusk_crickets.mp3, thin: the night outside"),
    ]


def beds():
    return remap_beds(beds_v1()) + beds_v2()


def cues_v2():
    C = []
    add = C.append

    def clipc(f, name, desc, asset, a, b_, anchor, lvl, rate=1.0, p=0.0, bus="main", room=None, send=0.0, fin=0.004, fout=0.04, cut=None, lpf=None):
        add(Cue(f, name, desc, A(asset, a, b_, anchor, rate, fin, fout), lvl, p=p, bus=bus, room=room, send=send, cut=cut, lpf=lpf, v2=True))

    def kc(f, name, desc, base, nvar, lvl, p=0.0, rate=None, k=None, room=None, send=0.0, bus="main", lpf=None):
        add(Cue(f, name, desc, lambda: mono(G.kenney(sd(name, f), base, nvar, rate, k)), lvl, p=p, room=room, send=send, bus=bus, lpf=lpf, v2=True))

    def step(f, name, desc, surf, w, lvl, p=0.0, room=None, send=0.0):
        add(Cue(f, name, desc, lambda: G.kstep(sd(name, f), surf, w), lvl, p=p, room=room, send=send, v2=True))

    def synth(f, name, desc, fn, lvl, p=0.0, bus="main", room=None, send=0.0, cut=None):
        add(Cue(f, name, desc, g0(fn), lvl, p=p, bus=bus, room=room, send=send, cut=cut, v2=True))

    # ================================================================ the hook, re-staged (A3-wide 128-188, A4-two 188-305)
    for f, a_, anc in ((148, 0.62, 0.8), (178, 1.78, 1.83), (204, 2.45, 2.52), (303, 0.62, 0.8)):
        clipc(f, "spoon_crunch", "he crunches a spoonful of cereal, chewing on (REAL cereal_crunch.mp3, ElevenLabs)", "cereal_crunch", a_, a_ + 0.7, anc, -20, p=-0.15, fout=0.15, room="house", send=0.1)
        kc(f - 1, "spoon_clink", "...the spoon clinks the bowl", "impactPlate_light", 5, -30, p=-0.15)
    for f in (168, 181):
        step(f, "tiptoe", "the burglar tiptoes behind the couch (REAL Kenney wood footstep, soft)", "wood", 0.5, -23, p=0.3 - 0.4 * (f == 181), room="house", send=0.1)
    synth(190, "floorboard", "...the last step: a soft creaky floorboard", lambda: G.creak(sd("fb"), 0.35, 190), -23, p=0.2, room="house", send=0.1)
    kc(190, "step_last", "...his foot lands", "footstep_wood", 5, -24, p=0.2, k=2, room="house", send=0.1)
    synth(193, "freeze_gasp", "the burglar freezes: a small gasp", lambda: G.gasp_h(sd("fg"), 0.3, 0.9), -23, p=0.2, room="house", send=0.1)
    synth(194, "freeze_boing", "...a tiny comic jolt", lambda: G.comic_boing(sd("fb2"), 0.6), -28, p=0.2)
    add(Cue(232, "head_turn", "the hero's slow head turn: a tiny cartoon swish", lambda: G.swish(sd("ht"), 0.4, 400, 1800, 0.7), -31, p=0.0, v2=True))
    synth(243, "sack_slip", "the empty sack slips from the burglar's hand", lambda: G.cloth(sd("ss"), 0.35, 0.7, 0.8, 0.8), -25, p=0.3)
    kc(250, "sack_thud", "...and thuds softly behind the couch (REAL Kenney soft impact)", "impactSoft_medium", 3, -21, p=0.3, room="house", send=0.1)
    add(Cue(258, "wave_swish", "his casual wave: a tiny swish of an arm", lambda: G.swish(sd("wv"), 0.22, 500, 2600, 0.8), -29, p=-0.2, v2=True))
    synth(259, "wave_cloth", "...sleeve", lambda: G.cloth(sd("wv2"), 0.25, 0.6, 0.8, 0.0), -33, p=-0.2)
    clipc(264, "second_gulp", "the burglar's second jolt: a gulp (REAL nervous_gulp.mp3)", "nervous_gulp", 0.3, 1.2, 0.42, -19, p=0.3, fout=0.1, room="house", send=0.1)
    add(Cue(284, "spin", "the burglar spins around: a whip of cloth", lambda: G.swish(sd("sp"), 0.25, 600, 3000, 0.9), -24, p=0.2, v2=True))
    synth(284, "spin_cloth", "...his jumper and sack thrash", lambda: G.cloth(sd("sc3"), 0.45, 1.0, 0.9, 0.7), -25, p=0.0)
    for i, f in enumerate((287, 290, 293)):
        step(f, "scramble", "scuffling steps to the window (REAL Kenney wood steps, quick)", "wood", 0.9, -17, p=0.3 - 0.15 * (i % 2), room="house", send=0.1)
    kc(295, "window_bang", "he hits the window frame", "impactWood_medium", 5, -18, p=0.4, room="house", send=0.15)

    # ================================================================ the new montage 408-658 ("Draft 2 - B")
    for i, (f, an) in enumerate(zip((408, 416, 424, 432, 440), (1.01, 2.38, 2.92, 3.25, 4.09))):
        clipc(f, "guitar_strum", "he strums (REAL guitar_strum.mp3, ElevenLabs)", "guitar_strum", an - 0.02, an + 0.5, an, -15 - (0 if i < 4 else 2), p=0.1 - 0.1 * (i % 2), fin=0.002, fout=0.18, room="house", send=0.2)
    clipc(444, "guitar_last", "...the last chord rings out", "guitar_strum", 4.62, 5.9, 4.67, -19, p=0.0, fin=0.002, fout=0.4, room="house", send=0.25, cut=447 / FPS)
    # study (446-482): paper flipping onto a pile, the clock race, a twinkle when he looks up
    for i, f in enumerate(range(449, 473, 2)):
        kc(f, "paper_flip", "a sheet flies onto the pile (REAL Kenney book flip / paper)", "bookFlip", 2, -27 + (2 if i % 3 == 0 else 0), p=-0.3 + 0.1 * (i % 7), rate=1.15 + 0.03 * (i % 4), room="house", send=0.08)
    clipc(449, "paper_rustle", "...papers rustle (REAL paper_rustle.mp3)", "paper_rustle", 0.0, 1.1, 0.1, -24, p=0.2, fout=0.2)
    synth(449, "clock_race", "the wall clock spins through the night: accelerating ticks into a whirr, stopping dead at 474", lambda: G.clock_race(sd("cr"), 0.83, 1.0), -21, p=-0.3, cut=474 / FPS)
    synth(474, "twinkle", "a tiny bright twinkle as he looks up, fresh", lambda: G.sparkle(sd("tw"), (2637.0, 3136.0, 4186.0), 0.06, 0.9), -22, p=0.2, bus="hits")
    # the sleepy exam (482-503) + the A+ (503-525)
    clipc(482, "kid_yawn", "a big yawn: a stretching kid (REAL man_yawn_groan.mp3, ElevenLabs)", "man_yawn_groan", 1.25, 3.9, 2.4, -19, p=-0.5, fin=0.05, fout=0.3, room="house", send=0.12)
    for i, (f, a_, b_, rt, p_, lv) in enumerate(((483, 4.25, 6.2, 1.0, -0.4, -20), (494, 8.2, 10.3, 1.2, 0.4, -24), (505, 12.0, 13.8, 0.85, 0.0, -23),
                                                (513, 4.25, 6.2, 1.12, -0.3, -25), (522, 8.2, 10.3, 0.95, 0.35, -27))):
        clipc(f, "class_snore", "a snoring kid (REAL snore_loop.mp3, ElevenLabs, a different pitch each)", "snore_loop", a_, b_, a_ + 0.2, lv, rate=rt, p=p_, fin=0.1, fout=0.3, room="house", send=0.12)
    synth(495, "teacher_snort", "the teacher's head jerks up: a sleepy snort", lambda: G.gasp_h(sd("tsn"), 0.3, 0.6), -22, p=0.4, room="house", send=0.12)
    clipc(482, "exam_scribble", "his fast pencil scribble (REAL pen_scribble.mp3, ElevenLabs)", "pen_scribble", 0.2, 2.0, 0.4, -23, p=0.1, fin=0.02, fout=0.1, cut=497 / FPS)
    kc(497, "pencil_drop", "a pencil drops on the desk: a small clack (REAL Kenney wood impact)", "impactWood_light", 5, -22, p=0.1, rate=1.3, room="house", send=0.1)
    clipc(499, "a_plus_paper", "he lifts the marked paper (REAL paper_rustle.mp3)", "paper_rustle", 0.0, 1.0, 0.1, -23, p=0.0, fout=0.2)
    clipc(505, "stamp_slam", "the red A+ stamp slams (REAL rubber_stamp_thud.mp3, sfx_ten)", "rubber_stamp_thud", 0.2, 1.3, 0.4, -12, p=0.0, bus="hits", room="house", send=0.1)
    synth(505, "stamp_ding", "...with a bright 'ding'", lambda: G.till_bell(sd("sd"), 2350.0, 0.8), -20, p=0.1, bus="hits")
    clipc(506, "aplus_laugh", "he laughs, delighted (REAL man_laugh.mp3, ElevenLabs)", "man_laugh", 0.0, 1.6, 0.05, -19, p=0.0, fout=0.2, room="house", send=0.1)
    # binge (525-566)
    synth(527, "tv_on", "the TV switches on", lambda: G.tv_on_pop(sd("tvon"), 1.0), -23, p=0.3)
    kc(528, "sofa_flop", "he flops onto the sofa (REAL Kenney heavy soft impact)", "impactSoft_heavy", 5, -15, p=0.0, rate=0.85, room="house", send=0.1)
    synth(529, "sofa_cloth", "...cushions and cloth", lambda: G.cloth(sd("sfc"), 0.5, 0.9, 0.5, 0.8), -22)
    kc(531, "sofa_creak", "...the sofa springs creak (REAL Kenney creak)", "creak", 3, -26, rate=0.9, room="house", send=0.1)
    kc(538, "remote_click", "remote click (REAL Kenney metal click)", "metalClick", 1, -23, p=0.3, k=0)
    clipc(547, "his_laugh", "he laughs at the show (REAL man_laugh.mp3, ElevenLabs)", "man_laugh", 0.0, 1.5, 0.05, -18, p=0.0, fout=0.2, room="house", send=0.1)
    for f in (539, 542, 545, 550, 553):
        add(Cue(f, "snack_plop", "an empty snack bowl / can lands beside the sofa (REAL Kenney tin / soft impacts)",
                (lambda f=f: mono(G.kenney(sd("sp", f), "impactTin_medium" if f in (542, 550) else "impactSoft_medium", 5 if f in (542, 550) else 3))), -24, p=0.4 if f % 2 else -0.4, room="house", send=0.1, v2=True))
    # cook (566-612)
    clipc(566, "pan_sizzle", "the pan sizzles (REAL pan_sizzle_flame.mp3, ElevenLabs)", "pan_sizzle_flame", 0.3, 3.2, 0.4, -22, fin=0.1, fout=0.5, p=0.1, room="house", send=0.1, cut=612 / FPS)
    clipc(573, "flame", "the pan flares: a gas flame whoosh, peak at 577 (REAL flame_whoosh.mp3, ElevenLabs)", "flame_whoosh", 0.0, 1.9, 0.3, -12, fin=0.01, fout=0.5, p=0.0, bus="hits", room="house", send=0.1)
    kc(583, "pancake_land", "the pancake lands in the pan", "impactSoft_medium", 3, -24, p=0.1)
    kc(583, "pan_clank", "...the pan clanks the burner", "impactMetal_light", 5, -26, p=0.1, rate=0.9)
    for f in (588, 594, 599, 604):
        kc(f, "plate_clink", "a finished dish lands on the counter (REAL Kenney plate impact)", "impactPlate_medium", 5, -20, p=-0.4 + 0.25 * (f % 4), room="house", send=0.12)
    # ripped (612-658): the garage
    for i, f in enumerate((612, 620, 628)):
        synth(f, "curl_grunt", "a curl rep: effort", lambda f=f: G.grunt(sd("cg", f), 0.3, 0.9), -27, p=-0.1)
        kc(f + 1, "curl_creak", "...the dumbbell's handle creaks (REAL Kenney creak)", "creak", 3, -29, p=0.2, rate=1.1, room="house", send=0.08)
        synth(f, "curl_cloth", "...his shirt strains", lambda f=f: G.cloth(sd("cl", f), 0.4, 0.8, 0.6, 0.5), -29)
    synth(625, "pump_swell", "the muscle 'pump' swells", lambda: G.pump_swell(sd("ps"), 0.6, 1.0), -22, p=0.0)
    kc(635, "weights_release", "he lets go of the dumbbells (REAL Kenney metal impact)", "impactMetal_medium", 3, -23, p=0.0, room="house", send=0.12)
    synth(639, "flex_whoosh", "the flex 'pump' whoosh on 'ripped'", lambda: G.pump_whoosh(sd("pm"), 0.3, 1.0), -19, p=0.0)
    clipc(647, "dumbbell_clank", "the dumbbells CLANK on the concrete (REAL dumbbell_clank.mp3, ElevenLabs)", "dumbbell_clank", 2.75, 3.4, 2.86, -11, p=-0.2, fout=0.12, bus="hits", room="house", send=0.12)
    clipc(650, "dumbbell_bounce", "...and bounce once", "dumbbell_clank", 6.15, 6.75, 6.28, -18, p=0.2, fout=0.1, room="house", send=0.12)
    synth(648, "proud_sparkle", "a proud squeeze and a tiny sparkle sting", lambda: G.sparkle(sd("pr"), (2093.0, 2637.0, 3136.0), 0.07, 0.9), -22, p=0.2, bus="hits")

    # ================================================================ "Every goal, checked. You're rich. You're happy." 959-1064 ("Draft 2 - C")
    synth(961, "marker_cap", "the marker cap pops off / a squeak in", lambda: G.shoe_squeak(sd("mc"), 0.1, 1900.0, 0.8), -28, p=0.1, room="house", send=0.1)
    for f, d in ((963, 0.13), (965, 0.13), (967, 0.1), (971, 0.13), (973, 0.13), (975, 0.1), (979, 0.13), (981, 0.13), (983, 0.1)):
        synth(f, "marker_tick", "a marker tick on the goals list (short squeaky 'tsk')", lambda f=f, d=d: G.marker_tick(sd("mt", f), d, 1.0), -24, p=0.1, room="house", send=0.1)
    synth(989, "marker_flourish", "the longer flourish tick: the last goal (hit on 'checked' 993)", lambda: G.marker_tick(sd("mf"), 0.3, 1.2), -20, p=0.1, room="house", send=0.1)
    synth(993, "checked_tick", "...a bright check-mark 'tick'", lambda: G.pad_click(sd("ck"), 1.0), -20, p=0.0, bus="hits")
    synth(996, "marker_lift", "the marker lifts off the fridge: a last small scratch", lambda: G.marker_tick(sd("ml"), 0.07, 0.6), -29, p=0.1)
    synth(997, "satisfied_hm", "a tiny satisfied breath ('hm')", lambda: G.exhale(sd("hm"), 0.3, 1.1, 0.5), -29, p=0.0)
    synth(1003, "ta_da", "arms open: a bright 'ta-da' sparkle", lambda: G.sparkle(sd("td"), (1568.0, 2093.0, 2637.0, 3136.0, 4186.0), 0.05, 1.0), -17, p=0.0, bus="hits")
    for f, a_, b_, lv in ((1004, 0.3, 1.9, -22), (1013, 0.5, 2.1, -18), (1023, 0.3, 2.0, -17)):
        clipc(f, "keys_jingle", "the new car's keys jingle and spin (REAL car_keys_jingle.mp3, ElevenLabs)", "car_keys_jingle", a_, b_, a_ + 0.1, lv, p=0.3, fout=0.2, room="street", send=0.1)
    clipc(1018, "keys_laugh", "a short happy laugh (REAL man_laugh.mp3)", "man_laugh", 0.0, 1.0, 0.05, -21, p=-0.2, fout=0.2, room="street", send=0.15)
    clipc(1036, "kid_giggle", "the daughter giggles on his shoulders (REAL girl_giggle.mp3, ElevenLabs)", "girl_giggle", 0.0, 1.8, 0.15, -17, p=0.3, fout=0.15, room="street", send=0.12)
    clipc(1038, "wife_laugh", "his wife laughs (REAL woman_laugh.mp3, ElevenLabs)", "woman_laugh", 2.2, 3.0, 2.28, -18, p=-0.3, fout=0.12, room="street", send=0.12)
    clipc(1040, "his_laugh_garden", "his laugh (REAL man_laugh.mp3)", "man_laugh", 0.0, 1.6, 0.05, -19, p=-0.1, fout=0.2, room="street", send=0.12)
    clipc(1042, "kid_wheee", "the kid's delighted squeal (REAL kids_laughing.mp3, ElevenLabs)", "kids_laughing", 2.4, 3.6, 2.56, -18, p=0.4, fout=0.2, room="street", send=0.12)
    clipc(1046, "wife_laugh2", "...and again (REAL woman_laugh.mp3)", "woman_laugh", 0.65, 1.5, 0.76, -21, p=-0.3, fout=0.15, room="street", send=0.12)
    clipc(1050, "kids_far", "the little ones play on the lawn (REAL kids_laughing.mp3)", "kids_laughing", 5.0, 7.3, 5.2, -26, p=0.2, fout=0.3, cut=1064 / FPS, room="street", send=0.15)

    # ================================================================ the sad final shot (1900-2018, "Draft 2 - A")
    synth(1943, "title_yes", "YES: a warm positive ding", lambda: G.yes_ding(sd("yes")), -17, p=-0.3, bus="hits")
    synth(1948, "title_slash", '"/" ticks between YES and NO', lambda: G.ui_pop(sd("sl2"), 0.5), -28, p=0.0, bus="hits")
    synth(1950, "title_no", "NO: a low soft comic buzz", lambda: G.no_buzz(sd("no")), -19, p=0.3, bus="hits")
    synth(1959, "follow_pop", "the FOLLOW FOR MORE sign pops in: a soft pop", lambda: G.ui_pop(sd("fp"), 1.0), -20, p=0.0, bus="hits")
    synth(1942, "old_inhale", "the old man's slow tired inhale (soft, close)", lambda: G.inhale(sd("oi"), 0.37, 1.0), -24, p=0.0, room="house", send=0.15)
    synth(1953, "old_sigh", "...and a long exhale: a sigh (soft, close)", lambda: G.long_exhale(sd("os"), 0.8, 1.0), -21, p=0.0, room="house", send=0.2)
    kc(1960, "couch_creak", "a faint couch creak as he sinks (REAL Kenney creak)", "creak", 3, -27, rate=0.7, room="house", send=0.15)
    return C


def cues():
    return remap_cues(cues_v1()) + cues_v2()


# ================================================================ render
ROOMS = {
    "street": dict(rt60=1.3, seed=61, pre=0.03, hf=0.9, early=[(0.05, 0.25, -0.6), (0.083, 0.2, 0.6), (0.13, 0.15, 0.0)]),
    "motel": dict(rt60=0.45, seed=62, pre=0.005, hf=1.0, early=[(0.009, 0.3, -0.5), (0.015, 0.25, 0.5)]),
    "bath": dict(rt60=0.6, seed=63, pre=0.003, hf=1.4, early=[(0.006, 0.4, -0.5), (0.011, 0.35, 0.5)]),
    "bank": dict(rt60=1.5, seed=65, pre=0.015, hf=1.1, early=[(0.025, 0.3, -0.5), (0.04, 0.25, 0.5)]),
    "wash": dict(rt60=1.1, seed=66, pre=0.012, hf=1.2, early=[(0.02, 0.3, -0.5), (0.033, 0.25, 0.5)]),
    "booth": dict(rt60=0.35, seed=67, pre=0.003, hf=1.2, early=[(0.006, 0.35, -0.5), (0.01, 0.3, 0.5)]),
    "house": dict(rt60=0.5, seed=68, pre=0.005, hf=1.0, early=[(0.009, 0.3, -0.5), (0.015, 0.25, 0.5)]),
    "diner": dict(rt60=0.7, seed=70, pre=0.008, hf=1.1, early=[(0.012, 0.3, -0.5), (0.02, 0.25, 0.5)]),
}
BED_OFFSET, EVENT_OFFSET = 8.0, 8.0
TRIM_REQ = {"main": 2.0, "hits": 3.0}   # min LU the voice stays above each event (speech band, pre-duck) on spoken words
SPEECH_BAND = (250.0, 5000.0)
TRIM_MAX = 12.0
BUS_CEIL = 10 ** (-7 / 20)
PEAK_CAP = 10 ** (-10 / 20)


def source_hash():
    h = hashlib.sha1()
    for f in ("sfx_sleep.py", "sfx_sleep_gen.py", "sfx_last_gen.py", "sfx_ant2_gen.py", "dsp_ant2.py", "beats_sleep.py"):
        h.update(open(os.path.join(HERE, f), "rb").read())
    h.update(open(beats_sleep.CACHE, "rb").read())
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
    import mix_sleep
    from dsp_ant2 import write_wav
    v = st(mix_sleep.load_voice())
    buses, C = render(integrated(v), print)
    os.makedirs(AUD, exist_ok=True)
    write_wav(os.path.join(AUD, "sfx.wav"), buses["main"] + buses["hits"])
    for c in sorted(C, key=lambda c: c.t):
        print(f"{c.t:7.3f}  {c.frame:5d}  {c.name:<16} {c.lvl:+4.0f} {c.trim:+5.1f}  {c.desc}")
    print(f"wrote {os.path.join(AUD, 'sfx.wav')} (dry, before ducking; run mix_sleep.py for the mix)")


if __name__ == "__main__":
    main()
