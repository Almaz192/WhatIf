# What If 02 "Invisible" SFX: every sound effect + ambience bed as a cue list timed to the edit (engine copied from
# sfx_ant2.py, which stays untouched). REAL recorded-sounding sounds (assets/sfx_inv: ElevenLabs SFX v3 generated for
# this video, Generations-generated ones, Kenney CC0 foley) carry the beds and the key hits - the dunk, the till, the
# sliding doors, the sneeze, the round door, the lift, every footstep; the rest is synthesized (sfx_inv_gen.py).
# Every cue is timed by beats_inv.py (= the frames of the TS edit: word anchors, shot tables, the beat tables of
# shotsB_plan / shotsC_plan / shotsD_plan, the hero / cashier / star / steward gaits, the camera of every frame) and
# by the event frames the shot agents reported. Two stereo buses (main + hits; hits are ducked less).
# Levels: an EVENT's level is its max momentary loudness in LU vs the voice's integrated loudness; a BED's level is its
# integrated loudness vs the voice (after its automation curve). Every event is auto-trimmed so the voice stays on top.
# Hard cut to black at VOICE_END: every SFX stops there (6 ms fade), silence to TOTAL.
# VOICE v2 (2026-12-04, first line "What if you woke up invisible... for one day?"): everything runs in v2 frames
# (beats_inv.Beats converts the edit's v1 frames: + HOOK_SHIFT from v1 frame 50 on); the old hook shot A1 is gone, the
# wake-up shots W1 [0, 59) + W2 [59, 101) (agent W: a quiet morning, no alarm) and the reworked Area 51 (agent D2: a
# night military base, scary alien scientists with probes and blasters, a chase and the round door slamming) are
# timed by the frames the agents reported (beats_inv.HOOKS) + the edit's D_EVENTS / B tables; the big location titles
# get a subtle whoosh + soft pop.
#   python tools/audio/sfx_inv.py   -> videos/02-invisible/audio/sfx.wav (dry, before ducking) + cue printout
import hashlib
import math
import os
import sys
import zlib
import numpy as np
from dsp_ant2 import SR, ns, rng, dbg, lp, hp, bp, pan, st, place, fades, make_ir, convolve_st, momentary, momentary_max, integrated
import sfx_inv_gen as G
import beats_inv

BT = beats_inv.Beats()
B = BT.B
W = BT.W
FPS = beats_inv.FPS
DUR = BT.DUR
N = ns(DUR)
HERE = os.path.dirname(os.path.abspath(__file__))
AUD = beats_inv.AUD
TOTAL = BT.TOTAL
SEG = BT.SEG
CUT = BT.VOICE_END                      # the hard cut to black (v2)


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


def who_p(who, f, k=0.8):
    d, p, _ = BT.who_rel(who, f)
    return p * k


def who_d(who, f, ref=3.0, lo=-10.0, hi=3.0):
    return dist_db(BT.who_rel(who, f)[0], ref, lo, hi)


def b(name, default, off=0):
    return BT.beat(name, default, off)


def steps(who, gait, f0, f1, surface, lvl, desc, weight=1.0, room=None, send=0.0, wmin=0.3, rate=None, ref=3.0, lpf=None):
    C = []
    for k, (ff, w, side) in enumerate(BT.footfalls(who, gait, f0, f1, wmin)):
        f = int(ff)
        C.append(Cue(f, f"{who}_{gait}", f"{desc} ({k + 1})",
                     lambda f=f, w=w: mono(G.kstep(sd(who, gait, f), surface, weight * (0.75 + 0.25 * w), rate)),
                     lvl + who_d(who, f, ref), p=who_p(who, f), dt=(ff - f) / FPS, room=room, send=send, lpf=lpf))
    return C


def step_at(f, surface, lvl, desc, p=0.0, weight=1.0, rate=None, room=None, send=0.0, name="step"):
    return Cue(int(f), name, desc, lambda: mono(G.kstep(sd(name, f), surface, weight, rate)), lvl, p=p, dt=(f - int(f)) / FPS, room=room, send=send)


# ================================================================ beds
# ALL FRAMES ARE VOICE-v2 FRAMES (the video). V(f) converts a v1 frame (shot files, the agents' v1 reports) to v2;
# b(name, default): an exported / placeholder beat (v2), else the default (a number = v1 frame, a string = v2 word).
def V(f):
    return BT.v2(f)


def beds():
    S = SEG
    a0, s0, d0, f0_ = S["arena"], S["store"], S["area"], S["finale"]
    wake_end = BT.WAKE_END
    door = b("w_locks", "locks")
    slam = b("slam", 317)
    roar = 1 + 0.55 * bumpf(slam - 1, slam + 8, slam + 40, slam + 110)
    close = 1 - 0.3 * bumpf(V(372), V(380), V(446), V(456)) - 0.12 * rampf(V(452), V(470))
    out = b("ev_out", 858)
    lift0, lift_stop = b("ds_lift", 1030), b("d_liftStop", 1088)
    heat0 = b("d_heat0", 1337)
    alarm, escape, run = b("dev_alarm", 1424), b("dev_doorSlam", 1472), b("dev_run", 1436)
    L = [
        # ---- 0 wake-up (v2 [0, WAKE_END)): the bedroom in the morning
        Bed("bedroom_tone", 0, wake_end, lambda n, r, t0: G.loop("apartment_tone_loop", n, r, start=11.0), -23, 0, 1,
            desc="a quiet bedroom at 7:00 - REAL apartment_tone_loop.mp3 (room tone) - cut dead on the hard cut to the gate"),
        Bed("morning_birds", 0, wake_end, lambda n, r, t0: G.dawn_air(n, r, 1.3), -24, 0, 1, desc="morning through the window: soft air, small birds chirping"),
        # ---- 1 hook (from A2: hard cut to the stadium gate)
        Bed("stadium_plaza", wake_end, door + 14, lambda n, r, t0: G.loop("stadium_plaza_loop", n, r, start=3.0), -17, 2, 10,
            desc="REAL stadium_plaza_loop.mp3: fans outside the stadium at sunset (crowd walla, far cheering) - the gate"),
        Bed("plaza_muffled", door + 4, a0 + 10, lambda n, r, t0: lp(G.loop("stadium_plaza_loop", n, r, start=12.0), 520, 2), -24, 8, 10,
            desc="the same crowd heard through the concrete once he is past the STAFF ONLY door (low-passed)"),
        Bed("corridor_air", door + 2, a0 + 12, lambda n, r, t0: G.lab_hum(n, r), -31, 8, 12, desc="the stadium service corridor: ventilation air + mains hum"),
        # ---- 2 arena
        Bed("arena_tunnel", a0 - 6, V(216), lambda n, r, t0: lp(G.loop("arena_crowd_loop", n, r, a=6.5, start=2.0), 700, 2), -19, 12, 14,
            auto=0.6 + 0.4 * rampf(a0, V(205)),
            desc="REAL arena_crowd_loop.mp3 down the players' tunnel: the hall's roar ahead, muffled (low-passed), growing as he walks out"),
        Bed("arena_crowd", V(196), s0 + 6, lambda n, r, t0: G.loop("arena_crowd_loop", n, r, a=6.5, start=4.0, tame_db=8.0), -14, 16, 12,
            auto=roar * close,
            desc="REAL arena_crowd_loop.mp3: thousands of fans cheering and clapping (tamed peaks) - swells after the dunk, a little lower under the phone / popcorn close-ups"),
        Bed("court_game", V(262), s0 + 2, lambda n, r, t0: G.loop("court_sneakers", n, r, start=1.0), -24, 6, 10,
            auto=1 - 0.6 * bumpf(V(304), V(310), V(330), V(340)) - 0.4 * rampf(V(452), V(470)),
            desc="REAL court_sneakers.mp3: the game on the court (dribbles, sneaker squeaks) heard from courtside"),
        # ---- 3 store
        Bed("store_fridges", s0 - 6, out + 8, lambda n, r, t0: G.loop("amb_cafeteria_silent", n, r, a=3.3, start=1.0), -21, 14, 8,
            desc="REAL amb_cafeteria_silent.mp3 (Generations, generated): a quiet room with fridges humming - the night store"),
        Bed("store_lights", s0 - 2, out + 6, lambda n, r, t0: G.fluoro_hum(n, r), -30, 12, 6, desc="fluorescent store lights: 120 Hz buzz"),
        Bed("fly", s0 + 6, s0 + 80, lambda n, r, t0: G.fit(G.bee_pass(r, n / SR, -0.6, 0.3, 235.0), n), -32, 10, 10, desc="a fly buzzing at the store window"),
        Bed("monitors", V(712), V(772), lambda n, r, t0: G.monitor_hum(n, r), -30, 6, 6, desc="the security monitor wall: soft electronic hum + static"),
        Bed("cash_stream", V(838), d0 + 4, lambda n, r, t0: G.pan_t(G.loop("banknotes_rustle", n, r, xfade=0.4, a=0.3, b=3.3).mean(0), np.linspace(-0.4, 0.5, n)), -24, 4, 8,
            auto=bumpf(V(838), V(846), out + 4, d0 + 2),
            desc="REAL banknotes_rustle.mp3 looped: the cash streaming down the aisle and out through the doors, bills fluttering"),
        Bed("night_street", out - 6, d0 + 10, lambda n, r, t0: G.night_air(n, r), -24, 6, 12, desc="outside the store at night: open air, a far car"),
        # ---- 4 Area 51 (agent D2): the night military base outside [871, 1030) v1, the lift, the lab, the chase
        Bed("night_base", d0 - 6, lift0 + 4, lambda n, r, t0: G.loop("night_base_loop", n, r, start=2.0), -18, 14, 6,
            desc="REAL night_base_loop.mp3: the secret base at night (generators, floodlight buzz, a far helicopter, wind)"),
        Bed("desert_wind", d0 - 6, lift0 + 4, lambda n, r, t0: lp(G.loop("desert_wind_loop", n, r, start=2.0), 2500, 1), -24, 14, 6,
            desc="REAL desert_wind_loop.mp3 under it: dry night wind over the fence"),
        Bed("night_crickets", d0, lift0 + 2, lambda n, r, t0: G.loop("amb_dusk_crickets", n, r, start=3.0), -30, 14, 6,
            desc="REAL amb_dusk_crickets.mp3 (Generations, generated): crickets, low"),
        Bed("searchlights", b("a51_search0", 871), b("a51_search1", 1030) + 2, lambda n, r, t0: G.searchlight_hum(n, r), -27, 10, 4,
            desc="the searchlights sweeping the base (871-1030 v1): their arc hum + slow sweep whir"),
        Bed("tank_idle", d0 - 4, lift0 + 2, lambda n, r, t0: G.loop("tank_idle_roll", n, r, xfade=1.0, start=1.0), -21, 10, 6,
            auto=0.75 + 0.25 * bumpf(b("a51_tank0", 880), b("a51_tank0", 880) + 10, b("a51_tank1", 990), b("a51_tank1", 990) + 10),
            desc="REAL tank_idle_roll.mp3: the tank by the gate, its diesel idling (a little louder while the turret turns)"),
        Bed("tank_turret", b("a51_tank0", 880), b("a51_tank1", 990) + 2, lambda n, r, t0: lp(G.fit(G.servo_whirr(r, n / SR - 0.1, 70.0, 82.0), n), 2200, 1), -27, 6, 3,
            desc="the tank's turret turning (880-990 v1): a slow heavy hydraulic / gear whirr"),
        Bed("jeep_pass", b("a51_jeep0", 915) - 6, b("a51_jeep1", 966) + 8,
            lambda n, r, t0: G.pan_t(G.loop("tank_idle_roll", n, r, start=4.0, rate=1.75).mean(0) + 0.4 * hp(G.night_air(n, r).mean(0), 400),
                                     np.linspace(-0.8, 0.8, n)), -21, 8, 10,
            auto=bumpf(b("a51_jeep0", 915) - 6, b("a51_jeep0", 915) + 14, b("a51_jeep1", 966) - 16, b("a51_jeep1", 966) + 8),
            desc="a jeep driving past the gate (915-966 v1): REAL tank_idle_roll.mp3 sped up into a smaller engine + tyres on gravel, panning across"),
        Bed("lift_shaft", lift0 - 2, lift_stop + 12, lambda n, r, t0: G.loop("freight_lift", n, r, xfade=0.8, a=2.2, b=10.2, start=1.0,
                                                                            rate=seg(curve(1 - 0.42 * rampf(b("lift_d0", 1064), lift_stop - 2)), t0, n)), -12, 2, 4,
            auto=1 - 0.55 * rampf(b("lift_d0", 1064), lift_stop + 2),
            desc="REAL freight_lift.mp3 (the running hum + cage rattle, looped): going down; braking (varispeed 1 -> 0.58, quieter)"),
        Bed("lab_air", lift_stop - 4, f0_ + 6, lambda n, r, t0: G.lab_hum(n, r), -24, 10, 10, auto=1 - 0.4 * bumpf(heat0, heat0 + 6, run - 4, run),
            desc="the white corridor and the aliens' lab: ventilation air, mains hum, a faint whine"),
        Bed("test_device", b("a51_hum0", 1152), b("a51_hum1", 1210) + 4, lambda n, r, t0: G.device_hum(n, r), -26, 8, 6,
            desc="the alien scientists' test device humming over the glowing specimen (D5, 1152-1210 v1): an unsettling wobble"),
        Bed("heat_view", heat0, run, lambda n, r, t0: G.heat_view(n, r), -27, 6, 2,
            desc="the thermal view (they see heat): sensor hum + hiss + the warm chorus of his glow - until the cut to the chase"),
        Bed("base_alarm", alarm, escape + 6, lambda n, r, t0: G.klaxon(n, r), -23, 3, 6,
            desc="the alarm beacon (from 1424 v1): a two-tone siren wailing through the chase until the door slams"),
        # ---- 5 finale
        Bed("apartment_tone", f0_ - 6, CUT, lambda n, r, t0: G.loop("apartment_tone_loop", n, r, start=2.0), -21, 12, 0,
            desc="REAL apartment_tone_loop.mp3: a cosy flat at night (fridge, a far street) - cut dead at the black"),
        Bed("wall_clock", f0_ + 4, CUT, lambda n, r, t0: G.clock_ticks(n, r, t0), -33, 10, 0,
            desc="a wall clock ticking in the flat (louder in the quiet of the end)"),
    ]
    return L


# ================================================================ cues per segment
def wake_cues():
    """the wake-up (agent W, v2 frames, W1 [0, 59) + W2 [59, 101)): a quiet morning, no alarm (the clock shows 7:00);
    hard cut to the stadium gate at 101"""
    C = []
    add = C.append
    eyes, sit0, sit1 = b("wake_eyes", 20), b("wake_sit0", 21), b("wake_sit1", 37)
    yawn0, yawn1 = b("wake_yawn0", 27), b("wake_yawn1", 36)
    add(Cue(eyes, "wake_breath", "'woke': his eyes open - a sleepy breath in through the nose", g0(lambda: G.gasp_h(sd("wb"), 0.4, 0.8, 0.6)), -31))
    add(Cue(sit0, "duvet", f"'up': the duvet rustles as he sits up ({sit0}-{sit1})", g0(lambda: G.cloth(sd("dv"), fr(sit1 - sit0) * 0.9, 1.0, 0.9, 0.8)), -23))
    add(Cue(sit0 + 3, "bed_creak", "...the bed frame creaks under him", lambda: G.bed_creak(sd("bc"), 0.75, 0), -28, p=-0.1))
    add(Cue(yawn0, "yawn", f"a big yawn ({yawn0}-{yawn1}): a long breathy exhale", g0(lambda: G.gasp_h(sd("yw"), fr(yawn1 - yawn0 + 6), 0.6, 0.7)), -30))
    inv, inv_end = b("wake_shimmer0", 30), b("wake_shimmer1", 56)
    add(Cue(inv, "shimmer", f"'invisible...': he turns to clear glass ({inv}-{inv_end}): a glassy shimmer swelling up + a soft whum",
            lambda: (G.shimmer(sd("sh"), fr(max(20, inv_end - inv))), 0.0), -9, vtrim=False))
    ck0, ck1 = b("wake_clock0", 64), b("wake_clock1", 69)
    add(Cue(ck0, "clock_glance", f"he turns his head to the clock ({ck0}-{ck1}): pillow + collar rustle", g0(lambda: G.cloth(sd("cg"), 0.3, 0.6, 1.2)), -28, p=0.2))
    add(Cue(b("wake_eyesWide", 72), "eyes_wide", "7:00 - his eyes go wide: a small sharp gasp", g0(lambda: G.gasp_h(sd("ew"), 0.3, 1.0)), -23))
    fl0, fl1 = b("wake_fling0", 79), b("wake_fling1", 85)
    add(Cue(fl0, "duvet_fling", f"'for one day?': he flings the duvet off ({fl0}-{fl1}) - a big cloth whoosh", lambda: G.swish(sd("df"), fr(fl1 - fl0 + 2), 250, 1800), -20))
    add(Cue(fl0, "duvet_fling_cloth", "...the duvet flapping", g0(lambda: G.cloth(sd("dfc"), fr(fl1 - fl0 + 2), 1.0, 0.8, 0.9)), -23))
    add(Cue(b("wake_duvetLand", 87), "duvet_land", "...it lands on the floor (soft flump)", lambda: mono(G.kenney(sd("dl"), "impactSoft_medium", 3, 0.75)), -27, p=-0.4))
    sw0, sw1 = b("wake_swivel0", 82), b("wake_swivel1", 91)
    add(Cue(sw0, "swivel", f"he swivels round on the bed ({sw0}-{sw1}): sheets sliding", g0(lambda: G.cloth(sd("sv"), fr(sw1 - sw0), 0.7, 0.8, 0.5)), -27))
    add(Cue(sw0 + 3, "swivel_creak", "...the mattress creaks", lambda: G.bed_creak(sd("svc"), 0.85, 1), -28, p=0.1))
    ft = b("wake_feet", 92)
    add(step_at(ft, "wood", -24, "his bare feet hit the floor (1)", p=-0.15, weight=1.1, rate=0.9, name="feet_floor"))
    add(step_at(ft + 1.5, "wood", -25, "his bare feet hit the floor (2)", p=0.15, weight=1.0, rate=0.95, name="feet_floor"))
    lean, up = b("wake_lean", 89), b("wake_up", 96)
    add(Cue(lean, "lean", f"he leans forward ({lean}-{up})", g0(lambda: G.cloth(sd("ln"), fr(up - lean), 0.5, 1.0, 0.3)), -29))
    add(Cue(up, "spring_up", f"he springs up ({up}-{BT.WAKE_END}): the bed springs release + a quick body swish", lambda: G.swish(sd("su"), 0.22, 500, 2600), -23))
    add(Cue(up + 1, "spring_creak", "...the bed springs", lambda: G.bed_creak(sd("sc2"), 1.1, 2), -27, p=-0.2))
    return C


def title_cues():
    """the big location titles (titles.tsx): a subtle whoosh into f0 + a soft pop as they land"""
    C = []
    for i, (text, f0, f1) in enumerate(BT.titles):
        C.append(Cue(f0 + 2, "title_whoosh", f"title '{text}' pops in ({f0}-{f1}): a subtle air whoosh", lambda i=i: G.title_whoosh(sd("tw", i)), -27))
        C.append(Cue(f0 + 4, "title_pop", f"...and lands with a soft pop", g0(lambda i=i: G.ui_pop(sd("tp", i), 1.0)), -25, p=0.0))
    return C


def hook_cues():
    C = []
    add = C.append
    locks = b("w_locks", "locks")
    for k, f in enumerate((V(60), V(71))):
        add(Cue(f, "scan_beep", f"the ticket checker's scanner beeps at a fan's phone ({k + 1})", g0(lambda k=k: G.scan_beep(sd("sb", k), 2650 + 200 * k)), -20, p=-0.2))
    add(Cue(V(64), "hand_wave", "he waves his hand in the checker's face (a little swish)", lambda: G.swish(sd("hw"), 0.2, 900, 3500), -27, p=0.1))
    add(Cue(locks - 2, "door_latch", "the STAFF ONLY door: the push bar clicks", lambda: mono(G.kenney(sd("dl"), "metalLatch", 1, 0.9)), -19, p=0.2, room="corridor", send=0.25))
    add(Cue(locks - 1, "door_open", f"the door swings open with a light push ({locks - 1}-{locks + 13}) (REAL Kenney door)",
            lambda: mono(G.kenney(sd("do"), "doorOpen_2", 1, 0.85, 0)), -17, p=0.2, room="corridor", send=0.25))
    add(Cue(locks + 4, "door_creak", "...its hinge creaks", lambda: mono(G.kenney(sd("dc"), "creak", 3, 0.8, 0)), -25, p=0.25))
    for k, f in enumerate((locks + 9, locks + 17)):
        add(step_at(f, "concrete", -26, f"he steps through the door ({k + 1})", p=0.1, weight=0.8, room="corridor", send=0.2))
    add(Cue(locks + 22, "door_close", "the door swings shut behind him (muffling the crowd)", lambda: mono(G.kenney(sd("dcl"), "doorClose", 1, 0.95, 0)), -27, p=0.4,
            room="corridor", send=0.3, lpf=2500))
    C += steps("hero", "walk", V(97), SEG["arena"], "concrete", -25, "his steps down the service corridor", room="corridor", send=0.25)
    C += steps("steward", "walk", V(97), SEG["arena"], "concrete", -24, "the steward walking past him (heavier)", weight=1.0, rate=0.9, room="corridor", send=0.25)
    add(Cue(V(113), "steward_keys", "the steward's keys jingle on his belt as he passes", g0(lambda: G.jingle(sd("sk"), 4, 1.0, 1.0, 0.1)), -29, p=who_p("steward", V(113))))
    return C


def arena_cues():
    C = []
    add = C.append
    S = SEG
    slam = b("slam", 317)
    C += steps("hero", "walk", S["arena"], V(212), "concrete", -24, "his footsteps down the players' tunnel", room="corridor", send=0.35)
    add(Cue(V(210), "score_horn", "out of the tunnel: the scoreboard horn blares across the hall (far, reverberant)", g0(lambda: G.horn(sd("horn"), 0.8)), -20, room="arena", send=0.6, lpf=3000))
    add(Cue(V(214), "fan_whistle", "a fan's two-finger whistle somewhere up in the stands (REAL whistle.mp3, Generations)",
            AM("whistle", 0.1, 1.2, 0.18, 1.0), -24, p=0.55, room="arena", send=0.5, lpf=4500))
    for k, f in enumerate((V(236), V(244), V(252), V(260))):
        add(Cue(f, "sec_beep", f"security scanners beeping at the fans in line ({k + 1})", g0(lambda k=k: G.scan_beep(sd("sec", k), 3000 - 150 * (k % 2), 0.07)), -23,
                p=(-0.35, 0.3, -0.15, 0.4)[k]))
    add(Cue(V(248), "duck_swish", "'security': he ducks under the guard's arm (a quick body swish)", lambda: G.swish(sd("duck"), 0.3, 400, 2200), -21, p=-0.1))
    add(Cue(V(247), "duck_cloth", "...his sweatshirt rustling as he bends", g0(lambda: G.cloth(sd("dcl2"), 0.4, 0.9, 1.4, 0.3)), -24))
    C += steps("hero", "walk", V(222), V(270), "concrete", -25, "his steps past security onto the floor")
    add(Cue(V(290), "sit_down", "he sits down on the courtside seat (cushion thump)", lambda: mono(G.kenney(sd("sit"), "impactSoft_medium", 3, 1.0)), -22, p=-0.1))
    add(Cue(V(291), "sit_cloth", "...settling in (cloth)", g0(lambda: G.cloth(sd("sitc"), 0.5, 0.8, 1.1, 0.4)), -26))
    for k, f in enumerate((V(302), V(306) + 0.4)):
        add(step_at(f, "wood", -19, f"the star's last strides on the hardwood ({k + 1})", p=0.3, weight=1.0, rate=0.95, room="arena", send=0.15, name="star_step"))
    add(Cue(V(305), "squeak", "a sneaker squeak on the hardwood", g0(lambda: G.squeak(sd("sq1"), 0.08, 2200)), -22, p=0.3, room="arena", send=0.2))
    add(Cue(V(310), "takeoff", "take-off: the plant squeak + push", g0(lambda: G.squeak(sd("sq2"), 0.11, 1900)), -20, p=0.2, room="arena", send=0.2))
    add(Cue(slam, "dunk", f"DUNK SLAM {slam} (REAL slam_dunk.mp3: the rim slam + backboard rattle)", A("slam_dunk", 0.02, 1.6, 0.14), -5, bus="hits", room="arena", send=0.25))
    add(Cue(slam, "dunk_weight", "...a low thump of weight under it", g0(lambda: G.low_hit(sd("lh"), 55.0, 1.0, 1.2)), -14, bus="hits"))
    add(Cue(slam + 1, "net_swish", f"the net swish ({slam + 1}-{slam + 3})", g0(lambda: G.net_swish(sd("net"))), -16, p=0.15))
    add(Cue(slam + 1, "crowd_erupts", "the crowd ERUPTS (REAL crowd_erupts.mp3) - the score goes to 100", A("crowd_erupts", 1.2, 9.5, 1.52, fout=1.5), -6, bus="hits",
            room="arena", send=0.15))
    add(Cue(b("slap", 340), "high_five", "HIGH FIVE (REAL high_five.mp3): the star slaps his invisible hand", A("high_five", 0.4, 1.0, 0.55), -9, bus="hits", p=0.1, room="arena", send=0.15))
    add(Cue(V(362), "star_gasp", "the star stares at his own hand and gasps", g0(lambda: G.gasp_h(sd("sg"), 0.38, 0.82)), -21, p=0.2))
    add(Cue(b("reveal", 428), "ui_pop", "the phone's ticket-app total pops in (soft UI pop)", g0(lambda: G.ui_pop(sd("pop"))), -20, p=0.1))
    add(Cue(V(462), "vip_gasp", "'dollars': the neighbour gasps at the total", g0(lambda: G.gasp_h(sd("vg"), 0.42, 0.95)), -21, p=-0.25))
    grab = b("pop_grab", 506)
    add(Cue(grab, "popcorn_grab", "his hand dives into the neighbour's popcorn bucket (papery rustle, REAL cards_sweep.mp3 pitched up)",
            AM("cards_sweep", 0.85, 1.45, 1.0, 1.25), -22, p=-0.15))
    add(Cue(grab - 2, "grab_cloth", "...reaching across (cloth)", g0(lambda: G.cloth(sd("gc"), 0.35, 0.6, 1.4)), -28))
    tos = [b("pop_toss0", 517), b("pop_toss1", 523), b("pop_toss2", 529)]
    crunch = [(0.06, 0.34, 0.12), (0.40, 0.66, 0.46), (0.66, 0.98, 0.72)]
    for k, f in enumerate(tos):
        add(Cue(f, "toss", f"a kernel tossed up toward his mouth ({k + 1})", lambda k=k: G.swish(sd("toss", k), 0.14, 1500, 6000), -27, p=-0.1 + 0.1 * k))
        a_, b_, an = crunch[k]
        add(Cue(f + 5, "crunch", f"...and crunched ({k + 1}) (REAL chips_chew.mp3, Generations)", AM("chips_chew", a_, b_, an, 1.05), -20, p=0.05))
    return C


def store_cues():
    C = []
    add = C.append
    S = SEG
    press, ding = b("ev_press", 592), b("ev_ding", 598)
    add(Cue(press, "till_key", "he presses the till key (REAL cash_register.mp3: the mechanical key)", A("cash_register", 0.10, 0.47, 0.20), -15, p=0.1, room="store", send=0.15))
    add(Cue(ding, "till_ding", "DING + the cash drawer pops out (REAL cash_register.mp3: bell + drawer)", A("cash_register", 0.46, 3.6, 0.50, fout=0.6), -9, bus="hits", p=0.1,
            room="store", send=0.15, vtrim=False))
    add(Cue(ding + 3, "drawer_coins", "...the coins in the drawer rattle (Kenney handleCoins)", lambda: mono(G.kenney(sd("coins"), "handleCoins", 1, 1.0, 0)), -24, p=0.1))
    add(Cue(b("w_grab", "grab") + 2, "reach_cloth", "'grab': he reaches into the drawer (cloth)", g0(lambda: G.cloth(sd("rc"), 0.35, 0.8, 1.4)), -27))
    sc = V(623)
    add(Cue(sc, "bill_scoop", f"he scoops the cash to his chest: bills rustling (REAL banknotes_rustle.mp3) {sc}-{sc + 14}", A("banknotes_rustle", 1.7, 3.0, 1.8), -15, p=0.05))
    add(Cue(V(632), "clutch_cloth", "...hugging the pile (cloth)", g0(lambda: G.cloth(sd("cc"), 0.4, 0.8, 1.3, 0.3)), -26))
    turn = b("ev_turn", 669)
    add(Cue(turn, "cashier_turn", "the cashier turns to the floating stack of money (cloth + a shoe scuff)", g0(lambda: G.cloth(sd("ct"), 0.45, 1.0, 1.2, 0.4)), -21, p=-0.2))
    add(Cue(turn + 1, "turn_scuff", "...shoe scuff", lambda: mono(G.kstep(sd("cts"), "concrete", 0.6, 0.85)), -26, p=-0.2))
    gum = b("ev_gumDrop", 678)
    add(Cue(gum, "gum_drop", "a gum pack slips out of the cashier's hand", lambda: G.swish(sd("gd"), 0.25, 1500, 4000), -28, p=-0.15))
    add(Cue(V(690), "gum_land", "...and clatters on the floor (Kenney light impact)", lambda: mono(G.kenney(sd("gl"), "impactGeneric_light", 3)), -19, p=-0.15, room="store", send=0.2))
    add(Cue(V(695), "gum_bounce", "...a small bounce", lambda: mono(G.kenney(sd("gb"), "impactGeneric_light", 3, 1.15)), -28, p=-0.15))
    C += steps("cashier", "walk", V(700), S["area"], "concrete", -24, "the cashier's footsteps following the money", weight=1.0, rate=0.88, room="store", send=0.15)
    C += steps("hero", "walk", V(700), V(846), "concrete", -27, "his quick light steps down the aisle with the cash", weight=0.8, room="store", send=0.15)
    C += steps("hero", "run", V(836), S["area"], "concrete", -21, "he RUNS for the doors", weight=1.0, room="store", send=0.15)
    cam = b("ev_camTurn", 778)
    add(Cue(cam, "cam_servo", f"the ceiling camera turns to follow the money ({cam}-{cam + 10}): a geared servo whirr + stop click",
            g0(lambda: G.servo_whirr(sd("servo"), fr(10))), -17, p=0.2))
    for k, f in enumerate((V(801), V(818))):
        add(Cue(f, "bill_flutter", f"a single bill flutters off the stack ({k + 1}) (REAL banknotes + papery flaps)",
                AM("banknotes_rustle", 0.25 + 1.1 * k, 0.95 + 1.1 * k, 0.3 + 1.1 * k), -22, p=(-0.2, 0.25)[k]))
        add(Cue(f, "flutter_air", "...its papery flaps as it drifts down", g0(lambda k=k: G.paper_flutter(sd("pf", k), 0.9)), -29, p=(-0.2, 0.25)[k]))
    doors = b("ev_doors", 845)
    add(Cue(doors, "sliding_doors", f"the sliding doors open ({doors}-{doors + 12}) (REAL sliding_doors.mp3: motor swell + glide)",
            A("sliding_doors", 0.40, 3.2, 0.80, fout=0.5), -11, p=0.0, room="store", send=0.1, vtrim=False))
    out = b("ev_out", 858)
    add(Cue(out, "burst_out", "he bursts out into the night with the cash (a big whoosh)", lambda: G.swish(sd("bo"), 0.5, 300, 3000, 1.0), -17))
    return C


def area_cues():
    """segment 4 as agent D2 built it (v1 [871, 1486) -> v2 +51): the night military base (searchlights, the tank's
    turret, a jeep, a jet low pass), the guards and the sneeze, the lift, the round door, the alien scientists'
    probe zaps, the turn, the heat view, the blasters raised and charged, the alarm beacon, the chase with six bolts
    sparking on the walls, the round door slamming behind him (the edit's D_EVENTS / B tables + beats_inv.HOOKS)."""
    C = []
    add = C.append
    S = SEG
    add(Cue(S["area"] + 2, "night_gust", "the dissolve into the night base: a gust of dry wind", g0(lambda: G.turn_air(sd("gust"), 1.4, 250, 1100)), -24))
    jet = b("dev_jetFlyover", 950)
    add(Cue(jet, "jet_pass", f"a fighter jet's low pass over the base (visible {b('a51_jet0', 938)}-{b('a51_jet1', 962)}, overhead at {jet}) (REAL jet_flyover.mp3)",
            A("jet_flyover", 1.0, 5.9, 3.15, fin=0.6, fout=1.2), -10, bus="hits", vtrim=False))
    t1 = b("a51_tank1", 990)
    add(Cue(t1, "turret_stop", "the tank's turret stops with a heavy mechanical clunk", lambda: mono(G.kenney(sd("tst"), "metalLatch", 1, 0.55)), -24, p=0.35, room="desert", send=0.15))
    for k, f in enumerate((V(890), V(940), V(1000))):
        add(Cue(f, "searchlight_sweep", f"a searchlight beam swings across the base ({k + 1}): a deep electrical swell", g0(lambda k=k: G.turn_air(sd("sl", k), 1.3, 150, 700)), -26,
                p=(-0.4, 0.4, -0.2)[k]))
    C += steps("hero", "walk", S["area"], V(960), "snow", -26, "his steps on the gravel to the gate (REAL Kenney gravel crunch)", weight=0.9)
    duck = b("dev_duck", 946)
    add(Cue(duck, "barrier_duck", "he ducks under the barrier (body swish + sleeve)", lambda: G.swish(sd("bd"), 0.32, 400, 2000), -22))
    add(Cue(duck - 1, "duck_cloth2", "...sleeve rustle", g0(lambda: G.cloth(sd("bdc"), 0.4, 0.9, 1.3, 0.3)), -26))
    C += steps("hero", "sneak", V(960), V(1030), "snow", -29, "his tiptoe steps past the line of guards", weight=0.55)
    add(Cue(V(972), "guard_keys", "a guard shifts his weight: gear + keys jingle", g0(lambda: G.jingle(sd("gk"), 3, 1.0, 1.0, 0.1)), -29, p=0.3))
    add(Cue(V(984), "guard_cloth", "...a guard's uniform rustles", g0(lambda: G.cloth(sd("gcl"), 0.4, 0.8, 1.0, 0.5)), -29, p=-0.3))
    choo = b("dev_sneeze", 1003)
    s0 = choo - 14
    add(Cue(s0, "sneeze_windup", f"a guard winds up to sneeze ({s0}-{choo - 1}): 'ah... ahh...' (REAL guard_sneeze.mp3)", A("guard_sneeze", 0.47, 1.06, 0.55, fout=0.05), -15, p=0.25,
            vtrim=False))
    add(Cue(choo, "sneeze_choo", "'...CHOO!' - he freezes (REAL guard_sneeze.mp3)", A("guard_sneeze", 1.38, 3.0, 1.45, fin=0.003, fout=0.3), -7, bus="hits", p=0.25,
            room="desert", send=0.2))
    add(Cue(choo + 1, "freeze_cloth", "he freezes mid-step (a tiny cloth stop)", g0(lambda: G.cloth(sd("fz"), 0.2, 0.5, 1.5)), -29))
    add(Cue(choo + 10, "guard_sniff", "the guard sniffs", g0(lambda: G.gasp_h(sd("sniff"), 0.16, 1.7, 1.0)), -26, p=0.25))
    stop = b("dev_liftStop", 1088)
    add(Cue(stop, "lift_clunk", f"the cargo lift clunks to a stop ({stop}) (REAL freight_lift.mp3: the stop clunks)", A("freight_lift", 11.66, 13.2, 11.76, fout=0.4), -8,
            bus="hits", room="lab", send=0.2))
    d0_, d1_ = b("d_door0", 1100), b("d_door1", 1128)
    add(Cue(d0_, "door_release", "the heavy round door unlocks: bolts release (REAL vault_door_open.mp3)", A("vault_door_open", 0.60, 1.15, 0.70), -12, bus="hits", room="lab", send=0.2))
    add(Cue(d1_, "door_roll", f"...and rolls open ({d0_}-{d1_}), ending on a heavy thud (REAL vault_door_open.mp3)", A("vault_door_open", 2.15, 4.8, 3.10, fin=0.15, fout=0.6), -8,
            bus="hits", room="lab", send=0.25))
    add(Cue(d0_ + 8, "door_air", "...cool air and light spilling out (a soft pressure whoosh)", g0(lambda: G.turn_air(sd("da"), 1.0, 250, 1500)), -25))
    add(Cue(b("dev_gulp", 1136), "gulp", "he gulps (REAL nervous_gulp.mp3)", A("nervous_gulp", 0.2, 1.0, 0.42), -16, p=0.05))
    for k, nm in enumerate(("dev_zap0", "dev_zap1")):
        f = b(nm, (1166, 1190)[k])
        add(Cue(f, "probe_zap", f"an alien scientist's test probe zaps the glowing specimen ({k + 1}): an electric arc crackle",
                g0(lambda k=k: G.probe_zap(sd("pz", k), 0.45 + 0.1 * k)), -15, p=(0.25, -0.15)[k], room="lab", send=0.2))
    turn = b("dev_turn", 1223)
    for k, (dt, p) in enumerate(((-1, -0.4), (0, 0.1), (2, 0.45))):
        add(Cue(turn + dt, "heads_turn", f"'turn': the scientists' heads all turn at once ({k + 1})", lambda k=k: G.swish(sd("ht", k), 0.26, 500, 2600), -21, p=p))
    add(Cue(turn + 1, "turn_creak", "...a lab stool creaks (Kenney creak)", lambda: mono(G.kenney(sd("cr", 0), "creak", 3, 0.8, 0)), -25, p=-0.3))
    add(Cue(V(1253), "hero_gasp", "terror: he gasps", g0(lambda: G.gasp_h(sd("hg"), 0.4, 1.0)), -22))
    h0 = b("dev_heat", 1337)
    add(Cue(h0, "thermal_on", f"'they see heat': the thermal view switches on ({h0}-{b('d_heat1', 1349)})", lambda: G.thermal_switch(sd("ts")), -15))
    add(Cue(V(1404), "glow_hands", "he lifts his glowing hands (cloth)", g0(lambda: G.cloth(sd("gh"), 0.4, 0.6, 1.3)), -28))
    # they raise their blasters (1412-1421 v1), advance from 1414, the alarm beacon from 1424
    r0, r1 = b("dev_raise", 1412), b("a51_charge1", 1421)
    add(Cue(r0, "blasters_raise", f"the scientists raise their blasters ({r0}): gear rattles", g0(lambda: G.jingle(sd("br"), 5, 1.2, 1.0, 0.05)), -24))
    add(Cue(r0, "blasters_cloth", "...lab coats rustle", g0(lambda: G.cloth(sd("brc"), 0.35, 0.8, 1.1, 0.4)), -27))
    add(Cue(r0 + 1, "charge_up", f"...and the blasters charge up ({r0}-{r1}): rising electric whines", g0(lambda: G.charge_whine(sd("chg"), fr(r1 - r0), 4)), -14, room="lab", send=0.15))
    adv = b("dev_advance", 1414)
    for k, f in enumerate(np.arange(adv, b("dev_run", 1436), 7.0)):
        add(step_at(f, "concrete", -27, f"the scientists advance on him ({k + 1})", p=(-0.35, 0.3, -0.1, 0.4)[k % 4], weight=1.2, rate=0.8, room="lab", send=0.2,
                    name="alien_step"))
    al = b("dev_alarm", 1424)
    add(Cue(al, "alarm_start", f"the alarm beacon starts ({al}): a loud buzzer blast", g0(lambda: G.horn(sd("alh"), 0.6)), -14, bus="hits", room="lab", send=0.2))
    # the chase (D10, run 1436 v1): six bolts fire and spark on the walls; the round door closes 1458-1472 and slams
    run = b("dev_run", 1436)
    slices = [(0.04, 0.17, 0.05), (0.17, 0.44, 0.19), (0.44, 0.75, 0.46), (0.75, 1.10, 0.80), (1.10, 1.45, 1.13), (1.45, 1.80, 1.48)]
    pans = (-0.4, 0.35, -0.2, 0.45, -0.45, 0.25)
    for k in range(6):
        f = b(f"a51_bolt{k}", (1440, 1446, 1451, 1456, 1461, 1466)[k])
        a_, b_, an = slices[k]
        add(Cue(f, "blaster", f"a blaster bolt fires at him ({k + 1}) (REAL blaster_shots.mp3 slice)", AM("blaster_shots", a_, b_, an), -12, bus="hits", p=pans[k],
                room="lab", send=0.2))
        add(Cue(f, "blaster_zap", "...its zap (synth layer)", g0(lambda k=k: G.pew(sd("pew", k), 2300 + 180 * k)), -19, p=pans[k]))
        fs = b(f"a51_spark{k}", (1444, 1448, 1454, 1457, 1463, 1469)[k])
        add(Cue(fs, "bolt_spark", f"...the bolt hits the wall and sparks ({k + 1})", g0(lambda k=k: G.spark_hit(sd("spk", k))), -16, bus="hits", p=-pans[k] * 0.8,
                room="lab", send=0.25))
    C += steps("hero", "run", run, S["finale"], "concrete", -20, "he RUNS for his life down the corridor", room="lab", send=0.25, wmin=0.1)
    add(Cue(run, "run_pushoff", "he spins and pushes off (shoe scuff + body swish)", lambda: G.swish(sd("rpo"), 0.2, 600, 3000), -22, room="lab", send=0.15))
    c0, slam = b("dev_doorClose", 1458), b("dev_doorSlam", 1472)
    add(Cue(c0, "door_closing", f"the round door starts rolling shut behind him ({c0}-{slam}) (REAL vault_door_shut.mp3: the roll)",
            A("vault_door_shut", 1.3, 1.3 + fr(slam - c0) + 0.05, 1.3, fin=0.08, fout=0.05), -18, room="lab", send=0.2))
    add(Cue(slam, "escape_slam", f"the escape: the round door SLAMS shut and clangs ({slam}) (REAL vault_door_shut.mp3)",
            A("vault_door_shut", 2.86, 4.6, 2.90, fin=0.01, fout=0.8), -11, bus="hits", room="lab", send=0.18))
    add(Cue(slam, "escape_weight", "...a low boom under the clang", g0(lambda: G.low_hit(sd("sw"), 45.0, 0.9, 1.6)), -18, bus="hits"))
    return C


def finale_cues():
    C = []
    add = C.append
    F = SEG["finale"]
    add(Cue(V(1489), "apt_latch", "the apartment door's latch clicks (nobody there...)", lambda: mono(G.kenney(sd("al"), "metalClick", 1, 0.9)), -24, p=0.3, room="apartment", send=0.2))
    add(Cue(V(1490), "apt_door", f"...and the door swings open by itself ({V(1490)}-{V(1512)}) (REAL Kenney door, slowed)", lambda: mono(G.kenney(sd("ad"), "doorOpen_1", 1, 0.72, 0)), -23,
            p=0.3, room="apartment", send=0.2))
    add(Cue(V(1497), "apt_creak", "...a long slow hinge creak", lambda: mono(G.kenney(sd("ac"), "creak", 3, 0.62, 1)), -25, p=0.3))
    C += steps("hero", "sneak", F, V(1622), "wood", -29, "his tiptoe steps across the wooden floor", weight=0.6, rate=1.1, room="apartment", send=0.15)
    add(Cue(V(1573), "floor_creak", "a floorboard creaks under his tiptoe", lambda: mono(G.kenney(sd("fc"), "creak", 3, 1.2, 2)), -30, p=0.0))
    g0_ = b("w_phone", "phone") - 7
    add(Cue(g0_, "her_glance", "'phone': she twists round and glances at the door - he freezes (her sleeve)", g0(lambda: G.cloth(sd("hgl"), 0.35, 0.6, 1.2)), -28, p=-0.2))
    add(Cue(V(1627), "sofa_cushion", "she settles back on the sofa (cushion)", g0(lambda: G.cloth(sd("sc"), 0.5, 0.5, 0.9, 0.6)), -30, p=-0.2))
    return C


def cues():
    return wake_cues() + title_cues() + hook_cues() + arena_cues() + store_cues() + area_cues() + finale_cues()


# ================================================================ render
ROOMS = {
    "corridor": dict(rt60=1.3, seed=41, pre=0.012, hf=1.2, early=[(0.021, 0.4, -0.6), (0.037, 0.35, 0.6), (0.061, 0.25, 0.0)]),
    "arena": dict(rt60=2.8, seed=42, pre=0.04, hf=1.0, early=[(0.07, 0.3, -0.5), (0.12, 0.25, 0.5), (0.2, 0.2, 0.0)]),
    "store": dict(rt60=0.8, seed=43, pre=0.008, hf=1.3, early=[(0.013, 0.35, -0.5), (0.023, 0.3, 0.5)]),
    "desert": dict(rt60=1.6, seed=44, pre=0.05, hf=0.9, early=[(0.09, 0.2, 0.4)]),
    "lab": dict(rt60=1.6, seed=45, pre=0.01, hf=1.4, early=[(0.017, 0.4, -0.6), (0.029, 0.35, 0.6), (0.047, 0.3, 0.0)]),
    "apartment": dict(rt60=0.45, seed=46, pre=0.005, hf=1.0, early=[(0.009, 0.3, -0.5), (0.015, 0.25, 0.5)]),
}
BED_OFFSET, EVENT_OFFSET = 8.0, 8.0
TRIM_REQ = {"main": 2.0, "hits": 3.0}   # min LU the voice stays above each event (speech band, pre-duck) on spoken words
SPEECH_BAND = (250.0, 5000.0)
TRIM_MAX = 12.0
BUS_CEIL = 10 ** (-7 / 20)
PEAK_CAP = 10 ** (-10 / 20)


def source_hash():
    h = hashlib.sha1()
    for f in ("sfx_inv.py", "sfx_inv_gen.py", "sfx_ant2_gen.py", "dsp_ant2.py", "beats_inv.py"):
        h.update(open(os.path.join(HERE, f), "rb").read())
    h.update(open(beats_inv.CACHE, "rb").read())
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


def hard_cut():
    """1 until the cut to black (6 ms cosine), 0 after"""
    g = np.ones(N)
    k1 = min(N, ns(CUT / FPS))
    k0 = k1 - ns(0.006)
    g[k0:k1] = 0.5 + 0.5 * np.cos(np.pi * np.arange(k1 - k0) / (k1 - k0))
    g[k1:] = 0.0
    return g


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
    cut = hard_cut()
    for k in bus:
        bus[k] = soft_clip(hp(bus[k], 25, 2), BUS_CEIL) * cut[None, :]
        bus[k] = fades(bus[k], 0.002, 0.003)
    return bus, BL + C


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:  # noqa
        pass
    import mix_inv
    from dsp_ant2 import write_wav
    v = st(mix_inv.load_voice())
    buses, C = render(integrated(v), print)
    os.makedirs(AUD, exist_ok=True)
    write_wav(os.path.join(AUD, "sfx.wav"), buses["main"] + buses["hits"])
    for c in sorted(C, key=lambda c: c.t):
        print(f"{c.t:7.3f}  {c.frame:5d}  {c.name:<16} {c.lvl:+4.0f} {c.trim:+5.1f}  {c.desc}")
    print(f"wrote {os.path.join(AUD, 'sfx.wav')} (dry, before ducking; run mix_inv.py for the mix)")


if __name__ == "__main__":
    main()
