# What If 15 "Stop Time": music + effects + mix. Music = two library tracks (Generations/assets/music): toon_ins_sneaky (light, on tiptoe) until somebody films him,
# 20s_ins_minimal (dark, thin) from the news to the run; the sneaky tune comes back on her cheeks and its own last chord lands on the last frames.
# THE RULE OF THE VIDEO: while he holds his breath the world (streets, rain, cars, music) goes under water; his heart, his steps and his hands stay close and clear.
# Effects = recordings only: Pixabay (assets/sfx_stop, assets/sfx_mid) and the local library. Nothing generated, no synthesized notes.
#   python tools/audio/sound_stoptime.py   -> videos/15-stop-time/audio/{music,sfx,mix}.wav, cues.txt (-14 LUFS, peak <= -1.2 dBTP)
import os
import sys
import numpy as np
import sound_usb as U
from dsp import SR, ns, dbg, lp, hp, bp, ramp, fades, st, place, make_ir, convolve_st, integrated, momentary_max, true_peak, write_wav

VID = os.path.join(U.ROOT, "videos", "15-stop-time")
AUD = os.path.join(VID, "audio")
TOTAL = 2145
N = ns(TOTAL / 30)
U.N, U.TOTAL = N, TOTAL
SEG = dict(s1=0, s2=132, s3=205, s4=265, s5=331, s6=381, s7=461, s8=513, s9=604, s10=646, s11=714, s12=782, s13=861, s14=898, s15=961, s16=1003, s17=1056, s18=1109, s19=1194,
           s20=1242, s21=1299, s22=1386, s23=1479, s24=1536, s25=1606, s26=1688, s27=1725, s28=1782, s29=1881, s30=1939, s31a=1974, s31b=2054)
GEN = os.path.join(os.path.dirname(U.ROOT), "Generations", "assets")
MUS = lambda n: os.path.join(GEN, "music", n + ".mp3")
CUES = U.CUES
F = np.arange(N) / SR * 30                                        # video frame of every sample
GASP, ROCK, TELE = 1168, 423, 688
# (freeze starts, ends, hard cut at the end?)  = app/src/videos/stoptime/time.ts
FREEZE = [(-9, 132, 1), (172, 216, 0), (265, 423, 0), (513, 604, 1), (950, 1168, 0), (1744, 9999, 1)]


def _ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


Z = np.max([_ss(a - 2, a + 5, F) * (1 - (_ss(b - 0.5, b + 0.5, F) if cut else _ss(b - 0.5, b + 2.5, F))) for a, b, cut in FREEZE], axis=0)      # 1 = time stands


def under(x, keep, f=260):
    """the world while time stands: only a dull rest of it, `keep` dB down"""
    return x * (1 - Z) + lp(lp(x, f), f) * Z * dbg(keep)


def seg(x, src_s, f0, f1, fin=0.03, fout=0.05):
    a, n = ns(src_s), ns((f1 - f0) / 30); y = x[:, a:a + n]; y = np.pad(y, ((0, 0), (0, n - y.shape[1])))
    out = np.zeros((2, N)); out[:, ns(f0 / 30): ns(f0 / 30) + n] = fades(y, fin, fout)[:, : N - ns(f0 / 30)]; return out


def tapestop(y, f0, dur=0.4):
    i = ns(f0 / 30); n = ns(dur); src = y[:, i:i + n * 2]; t = np.arange(n) / n; pos = np.cumsum(1 - t); pos = pos / pos[-1] * min(src.shape[1] - 1, n)
    z = np.stack([np.interp(pos, np.arange(src.shape[1]), src[c]) for c in range(2)]) * (1 - t) ** 0.6
    y = y.copy(); y[:, i:i + n] = z; y[:, i + n:] = 0; return y


BAR = 2 * 1.1574                                                  # one bar of the sneaky tune, s
CHORD_SRC, CHORD_AT = 24.23, 2111                                 # its last chord, and the frame it lands on


def music():
    sn, mi = st(U.load(MUS("toon_ins_sneaky"))), st(U.load(MUS("20s_ins_minimal")))
    a = np.zeros((2, N)); p, k = 0.0, 8 * BAR
    while p < 1215 / 30:                                          # eight bars, again and again, up to the phone
        a += seg(sn, 0.0, p * 30, min(1240, (p + k) * 30), 0.004, 0.012); p += k
    a = tapestop(a * dbg(np.interp(F, [0, 132, 133, 600, 646, 860, 900, 1100, 1168, 1200], [2.5, 2.5, 0, 0, -0.5, -1.0, -2.5, -2.5, 1.0, 1.0])), 1199, 0.42)
    b = seg(mi, 0.0, 1242, 1945, 0.05, 0.25)
    o = np.interp(F, [1242, 1386, 1470, 1480, 1540, 1690, 1744, 1945], [0.75, 0.8, 0.7, 0.12, 0.35, 0.2, 0.8, 1.0])      # how open the room is: it holds its breath at the door
    b = (lp(b, 420) * (1 - o) * 1.2 + b * o) * dbg(np.interp(F, [1242, 1470, 1482, 1536, 1690, 1744, 1782, 1945], [0, 0, -5, -3, -5, -1, 0, 1.5]))
    c = seg(sn, CHORD_SRC - (CHORD_AT - 2050) / 30, 2050, TOTAL, 0.12, 0.10)
    c = c + convolve_st(c, make_ir(1.1, 5)) * 0.22; c[:, ns((TOTAL - 5) / 30):] *= ramp(N - ns((TOTAL - 5) / 30))[::-1]
    a, b, c = (x * dbg(-20.0 - integrated(x)) for x in (a, b, c))
    ab = under(a, 4.0, 420) + under(b, 3.0, 520) * dbg(-0.5)      # under water, not gone
    return hp(ab + c * dbg(1.0), 32)


def effects():
    wfx, wbed, hero, wet = (np.zeros((2, N)) for _ in range(4))
    load, trim = U.load, U.trim
    HERE = [os.path.join(U.AS, "sfx_stop"), os.path.join(U.AS, "sfx_mid"), os.path.join(os.path.dirname(U.ROOT), "remotion-tmp", "stop-src", "assets", "sfx_mid")]

    def PX(n, a=0.0, b=None):
        for d in HERE:
            p = os.path.join(d, "px_" + n + ".mp3")
            if os.path.exists(p):
                return load(p, a, b)
        raise FileNotFoundError(n)
    KM = lambda n: load(os.path.join(U.GH, "impact-sounds", n))
    KR = lambda n: load(os.path.join(U.GH, "rpg-audio", n))

    def put(x, f, lufs, name, rev=0.0, p=0.0, fin=0.002, fout=0.04, dur=None, t=True, rate=1.0, low=0, bus=None):
        x = st(np.asarray(x, float)); x = trim(x) if t else x
        if rate != 1.0:
            from scipy import signal
            x = signal.resample(x, int(x.shape[1] / rate), axis=1)
        x = x[:, : ns(dur)] if dur else x
        x = lp(x, low) if low else x
        x = fades(x, fin, min(fout, x.shape[1] / SR * 0.5))
        x = x * dbg(lufs - momentary_max(np.pad(x, ((0, 0), (ns(0.2), ns(0.4))))))
        if p:
            x = np.stack([x[0] * min(1, 1 - p), x[1] * min(1, 1 + p)])
        if f < 0:
            x = x[:, ns(-f / 30):]; f = 0
        place(hero if bus is None else bus, x, f / 30)
        if rev:
            place(wet, x, f / 30, rev)
        CUES.append((f, name, lufs))

    def peak_s(x):
        e = np.abs(st(trim(st(np.asarray(x, float))))).max(0); k = ns(0.01); e = np.convolve(e, np.ones(k) / k, "same"); return float(np.argmax(e)) / SR

    def hit(x, f, lufs, name, **k):                              # the loudest instant of x lands on frame f
        r = k.get("rate", 1.0); y = trim(st(np.asarray(x, float)))
        put(x, f - peak_s(y[:, : ns(k["dur"] * r)] if "dur" in k else y) * 30 / r, lufs, name, **k)

    def world(fn, *a, **k):                                       # a sound of the world: it stops with the world
        fn(*a, bus=wfx, **k)

    def loop(x, f0, f1, lufs, name, fin=0.08, fout=0.08, bus=None):
        n, xf = ns((f1 - f0) / 30), ns(0.4); x = st(np.asarray(x, float)); y = x.copy()
        while y.shape[1] < n:
            k = min(xf, x.shape[1] // 3); u = np.sqrt(ramp(k)); y = np.concatenate([y[:, :-k], y[:, -k:] * u[::-1] + x[:, :k] * u, x[:, k:]], axis=1)
        y = fades(y[:, :n], fin, fout); place(wbed if bus is None else bus, y * dbg(lufs - integrated(y)), f0 / 30); CUES.append((f0, f"bed: {name} to {f1}", lufs))

    WH = [PX(n) for n in ("swoosh_transition_0", "fast_whoosh_0", "swoosh_transition_3", "whoosh_1", "swoosh_transition_4", "fast_whoosh_5", "swoosh_transition_7", "swoosh_transition_1")]
    whoosh = lambda f, i, lufs=-29.0, name="whoosh on the cut": hit(WH[i % len(WH)], f - 1, lufs, name, p=0.3 * (-1) ** i, dur=0.9, fout=0.25)
    cloth, heart, heart2 = PX("cloth_rustle_0"), PX("heartbeat_1"), PX("heartbeat_5")
    steps = [KM(f"footstep_concrete_00{i}.ogg") for i in range(5)] if os.path.exists(os.path.join(U.GH, "impact-sounds", "footstep_concrete_000.ogg")) else [load(os.path.join(U.AS, "sfx_inv", f"k_footstep_concrete_00{i}.ogg")) for i in range(5)]
    pops = [PX("bubble_pop_0"), PX("bubble_pop_2"), PX("bubble_pop_3"), PX("pop_7")]
    thud = [KM(f"impactSoft_heavy_00{i}.ogg") for i in range(4)]

    def walk(fs, lufs, name, low=900, rate=0.95):                # his dull steps in the silent world
        for i, f in enumerate(fs):
            put(steps[i % 5], f, lufs - (i % 2), name, low=low, rate=rate + 0.03 * (i % 3), p=0.12 * (-1) ** i)

    def beats(f0, f1, per0, per1, l0, l1, name="his heart"):      # one heartbeat, faster and faster
        f, i = f0, 0
        while f < f1:
            u = (f - f0) / max(1, f1 - f0); hit(heart2, f, l0 + (l1 - l0) * u, name, dur=0.55, fout=0.15); f += per0 + (per1 - per0) * u; i += 1

    def inhale(f0, f1, lufs, name="he breathes in"):             # it ends exactly where the world stops
        x = trim(st(PX("inhale_deep", 2.55, 4.45))); d = (f1 - f0) / 30; r = max(0.6, min(1.7, x.shape[1] / SR / d)); put(x, f0, lufs, name, dur=d, fin=0.08, fout=0.04, rate=r, t=False)

    def stop(f, lufs=-25.0):                                      # THE sound of the freeze: always the same
        hit(PX("freeze_fx"), f, lufs, "THE WORLD STOPS", dur=1.2, fout=0.5, rate=0.8, rev=0.25); put(thud[0], f, lufs - 1, "the world stops", rate=0.6, low=500)

    def go(f, lufs=-22.0, breath=True):                           # THE sound of the world starting again
        if breath:
            put(PX("exhale_dramatic"), f - 2, lufs, "he breathes out", dur=1.0, fout=0.3)
        hit(WH[1], f, lufs - 4, "the world starts again", dur=0.6, fout=0.2)

    # ================ 1 the hook: time stands
    street = PX("street"); birds = PX("morning_birds_4")
    loop(street, 0, 265, -31, "the street"); loop(birds, 0, 265, -38, "birds")
    hit(PX("cinematic_impact_5"), 1, -22, "the first frame", dur=1.8, fout=0.8); hit(PX("boom_impact_4"), 18, -24, "STOP TIME?", dur=1.6, fout=0.7)
    put(PX("freeze_tension"), 2, -33, "the air stands", dur=2.2, fout=0.8)
    beats(26, 128, 22, 15, -27, -22); hit(PX("squeak"), 60, -32, "his cheeks squeak", dur=0.5, fout=0.1)
    whoosh(62, 0, -30); walk((66, 74), -26, "a dull step")
    hit(PX("drip"), 85, -21, "he pokes the drop", rev=0.4); hit(pops[1], 85, -27, "poke", rate=1.3); hit(PX("squeak"), 100, -28, "cheeks to bursting", dur=0.5, fout=0.1, rate=1.2)
    # ================ 2-3 breathe in, breathe out
    whoosh(132, 1, -28); world(put, PX("pigeons_flying", 0.9), 152, -21, "pigeons take off", dur=0.9, fout=0.2); world(put, PX("bicycle"), 134, -29, "a bicycle", dur=1.4, fout=0.3); world(hit, PX("bicycle_bell_1"), 143, -29, "its bell", dur=0.6, fout=0.2)
    world(hit, WH[3], 164, -29, "the cup slips", dur=0.4, fout=0.1)
    inhale(140, 172, -20); stop(173); beats(184, 210, 13, 12, -27, -25)
    go(216, -20); world(hit, PX("water_splash"), 220, -21, "the cup bursts", dur=0.9, fout=0.3); world(hit, PX("cup_splash"), 219, -23, "the cup"); world(put, PX("pigeons_flying", 0.9), 217, -23, "the pigeons fly on", dur=1.5, fout=0.3)
    world(hit, PX("bicycle_bell_1"), 232, -28, "the bicycle passes", dur=0.6, fout=0.2, p=0.4); world(put, PX("bicycle"), 220, -25, "the bicycle rolls past", dur=1.5, fout=0.4)
    # ================ 4 the record
    whoosh(265, 2, -30); loop(PX("leaves"), 265, 331, -42, "leaves", bus=wbed); beats(267, 326, 15, 9, -25, -19)
    for i, f in enumerate((271, 277, 283, 288)):
        put(KR("cloth1.ogg"), f, -33, "he counts on his fingers"); hit(pops[i], f, -31, "a finger", rate=1.2)
    hit(PX("ding_0"), 289, -24, "32", dur=1.0, fout=0.4); hit(PX("squeak"), 292, -27, "to bursting", dur=0.5, fout=0.1); hit(PX("squeak"), 322, -25, "to bursting", dur=0.4, fout=0.08, rate=1.25)
    # ================ 5 the coffee line
    whoosh(331, 3, -29); loop(PX("cafe"), 331, 381, -26, "the cafe"); walk((334, 341, 349, 357, 365, 374), -25, "a dull step along the line", low=1200); hit(pops[2], 371, -29, "a sly nod", rate=1.4); hit(PX("ding_3"), 372, -32, "a sly nod", dur=0.6, fout=0.3)
    # ================ 6 rock, paper, scissors
    whoosh(381, 4, -30); beats(386, 418, 14, 13, -28, -27); put(cloth, 383, -30, "he leans in", dur=0.6, fout=0.2); hit(PX("squeak"), 394, -29, "cheeks squeak", dur=0.4, fout=0.1); put(cloth, 419, -30, "he cocks his fist", dur=0.3, fout=0.1); loop(PX("supermarket_ambience_3"), 381, 461, -40, "the room")
    go(423, -26, breath=False); hit(PX("punch"), 427, -18, "ROCK", dur=0.5, fout=0.2); put(thud[1], 427, -20, "rock on scissors"); put(PX("exhale_dramatic"), 430, -29, "he lets it out", dur=0.7, fout=0.3)
    put(PX("man_laughing_4"), 438, -30, "he laughs", dur=0.8, fout=0.2); put(PX("groan", 0.0, 0.85), 433, -24, "his friend groans", dur=0.8, fout=0.2); hit(PX("ding_0"), 449, -27, "one more win", dur=0.8, fout=0.3); put(PX("chalk", 0.5, 1.1), 446, -28, "a chalk stroke", dur=0.4, fout=0.1)
    # ================ 7-8 the bank
    loop(street, 461, 513, -31, "the street"); whoosh(461, 5, -29); put(PX("slurp"), 466, -24, "a sip", dur=0.9, fout=0.2); hit(PX("cartoon_boing_0"), 494, -30, "one eyebrow", dur=0.5, fout=0.2); hit(PX("ding_3"), 497, -29, "the idea", dur=1.0, fout=0.4); world(put, PX("car_wet"), 470, -36, "a car", dur=1.6, fout=0.5)
    hit(PX("cinematic_impact_7"), 514, -21, "the vault", dur=1.6, fout=0.7, rev=0.4); loop(PX("hum"), 513, 604, -34, "the vault hums"); beats(524, 598, 15, 8, -25, -18)
    put(PX("yawn", 0.15, 0.5), 513, -34, "the guard's yawn stops", dur=0.3, fout=0.1, low=700)
    for i, f in enumerate((523, 547, 566)):
        put(PX("metal_groan", 2.2 + 0.6 * i), f, -22 + i * 0.5, "the wheel gives a finger", dur=0.55, fout=0.2, rev=0.3); put(PX("grunt" if i % 2 else "grunt2", 0.2), f, -27, "he strains, lips shut", dur=0.4, fout=0.12, low=520)
    hit(PX("squeak"), 588, -25, "to bursting", dur=0.5, fout=0.1, rate=1.2)
    # ================ 9-10 the grandpa, teleporting
    go(604, -26); loop(street, 604, 782, -31, "the street"); loop(birds, 604, 782, -39, "birds"); put(PX("slurp"), 607, -26, "a sip", dur=0.7, fout=0.2)
    hit(PX("record_scratch_1"), 618, -26, "he notices", dur=0.6, fout=0.2); world(put, PX("pigeon_one"), 640, -30, "a pigeon", dur=0.8, fout=0.2)
    whoosh(646, 6, -31); hit(PX("fast_whoosh_0"), TELE, -19, "he is somewhere else", dur=0.7, fout=0.2); hit(pops[3], TELE, -20, "pop"); put(PX("exhale_dramatic"), 696, -26, "he breathes out", dur=0.8, fout=0.3)
    hit(PX("splat"), 705, -20, "the ice cream falls", dur=0.6, fout=0.2)
    # ================ 11 cameras
    whoosh(714, 7, -29)
    for f, d in ((715, 0.9), (742, 0.8)):
        put(PX("servo2", 34.8), f, -25, "the camera turns", dur=d, fout=0.15)
    put(cloth, 733, -29, "his back on the wall", dur=0.5, fout=0.2); put(PX("exhale_dramatic"), 760, -29, "relieved", dur=0.6, fout=0.3)
    for f in (727, 747, 767):
        hit(PX("rec_beep"), f, -32, "the red light", dur=0.2, fout=0.06, rate=1.2)
    # ================ 12-14 the kid, the ball, the truck
    loop(street, 782, 961, -31, "the street"); whoosh(782, 0, -30)
    for i, f in enumerate((810, 836, 862, 888)):
        world(hit, PX("ball_bounce"), f, -21 - (i % 2), "the ball bounces", dur=0.3, fout=0.1, rate=1.0 + 0.04 * (i % 3), p=-0.2 + 0.08 * i)
    for i, f in enumerate((788, 799, 810, 821, 832, 843, 854)):
        world(put, steps[(i * 2) % 5], f, -23 - (i % 2), "the kid runs", rate=1.35, p=-0.2 + 0.05 * i)
    world(put, PX("kids_cheering_4"), 790, -34, "he laughs", dur=1.0, fout=0.4)
    hit(PX("boom_impact_4"), 862, -23, "the truck", dur=1.4, fout=0.5); world(put, PX("truck_pass"), 846, -21, "the truck comes", dur=3.9, fout=0.1, t=False); world(put, PX("truck_horn2"), 878, -18, "THE HORN", dur=1.0, fout=0.1)
    world(put, PX("brake"), 896, -22, "brakes", dur=1.4, fout=0.2); world(put, PX("truck_horn"), 922, -18, "the horn again", dur=0.95, fout=0.02)
    hit(PX("gasp_5"), 917, -27, "he sees it", dur=0.6, fout=0.2); put(PX("servo2", 34.8), 902, -30, "the camera over the shop", dur=0.4, fout=0.1); inhale(936, 951, -18); stop(951, -21)
    # ================ 15-17 he carries the kid
    beats(966, 1003, 15, 13, -25, -23); put(cloth, 966, -27, "he grabs him", dur=0.6, fout=0.2); put(PX("grunt", 0.6), 984, -22, "heavier than he looks: lips shut", dur=0.7, fout=0.2, low=600)
    put(KR("creak1.ogg"), 975, -27, "his knees"); hit(PX("squeak"), 970, -28, "cheeks", dur=0.4, fout=0.1); walk((1012, 1037, 1062, 1087), -20, "a heavy step", low=700, rate=0.8); beats(1005, 1108, 12, 7, -22, -15)
    hit(PX("cinematic_impact_2"), 1008, -24, "20", dur=1.0, fout=0.4); hit(PX("cinematic_impact_2"), 1038, -21, "30", dur=1.2, fout=0.5, rate=1.08)
    put(PX("freeze_tension"), 1056, -29, "the silence rings", dur=2.0, fout=0.5); hit(PX("squeak"), 1066, -25, "to bursting", dur=0.5, fout=0.1); hit(PX("squeak"), 1090, -23, "to bursting", dur=0.5, fout=0.1, rate=1.3); hit(PX("drip"), 1078, -29, "sweat", rate=1.2)
    # ================ 18 the sidewalk, the gasp
    walk((1112, 1132), -20, "over the curb", low=800, rate=0.8); put(thud[2], 1162, -23, "the kid on his feet"); beats(1112, 1164, 8, 7, -17, -14)
    loop(street, 1168, 1242, -30, "the street"); hit(PX("gasp_2"), GASP + 1, -14, "THE GASP", dur=1.0, fout=0.3); hit(PX("whoosh_3"), GASP + 5, -19, "the truck rushes by", dur=1.6, fout=0.5)
    world(put, PX("truck_pass", 1.8), GASP - 1, -18, "the truck passes", dur=2.4, fout=0.8, t=False); world(put, PX("truck_horn"), GASP + 1, -21, "its horn", dur=0.8, fout=0.3, p=0.3)
    for f in (1184, 1193):
        world(hit, PX("ball_bounce"), f, -23, "the ball", dur=0.3, fout=0.1, p=0.2)
    put(PX("pant_man"), 1180, -29, "he pants", dur=0.8, fout=0.3)
    # ================ 19 somebody was filming
    hit(PX("rec_beep"), 1202, -21, "recording", dur=0.3, fout=0.08); hit(PX("rec_beep"), 1227, -23, "recording", dur=0.3, fout=0.08); hit(PX("sting"), 1219, -24, "oh no", dur=1.2, fout=0.4)
    hit(PX("slide_btn"), 1213, -22, "the picture jumps", dur=0.4, fout=0.1); hit(PX("snap"), 1213, -27, "the picture jumps")
    # ================ 20-22 the whole world
    whoosh(1242, 1, -28); put(PX("news", 0.8), 1243, -28, "the news", dur=1.9, fout=0.4); put(PX("muffled_talk", 6.0), 1246, -30, "anchors", dur=1.7, fout=0.3)
    for i, f in enumerate((1244, 1255, 1266, 1277, 1288)):
        hit(PX("tv_channels", 5.0, 5.5), f, -30, "another channel", dur=0.2, fout=0.08, p=0.3 * (-1) ** i)
    put(cloth, 1254, -31, "he turns away", dur=0.5, fout=0.2); put(cloth, 1266, -28, "his collar goes up", dur=0.7, fout=0.2); hit(PX("gulp_5"), 1290, -29, "gulp")
    whoosh(1299, 2, -31); loop(PX("hum"), 1299, 1386, -32, "the lab"); hit(PX("slide_btn"), 1352, -20, "frame 211", dur=0.4, fout=0.1); hit(PX("slide_btn"), 1370, -18, "frame 212", dur=0.4, fout=0.1); hit(PX("cinematic_impact_7"), 1371, -23, "he is there", dur=1.2, fout=0.5)
    put(cloth, 1312, -33, "a hand to the chin", dur=0.4, fout=0.1); put(cloth, 1329, -33, "white coats lean in", dur=0.5, fout=0.2); put(PX("gasp_5"), 1373, -30, "the scientists", dur=0.5, fout=0.2)
    rain, rainw = PX("rain_street"), PX("rain_window")
    whoosh(1386, 3, -30); loop(rain, 1386, 1479, -31, "rain begins", fin=1.2); put(PX("thunder"), 1388, -26, "far thunder", dur=2.8, fout=0.9)
    world(put, PX("car_wet"), 1384, -23, "a black car", dur=2.4, fout=0.5, p=-0.3); world(put, PX("car_wet"), 1412, -24, "another", dur=2.0, fout=0.5, p=0.3)
    for i, f in enumerate((1424, 1447)):
        hit(PX("car_door"), f, -25 - i, "a car door", dur=0.4, fout=0.15, p=0.25 * (-1) ** i)
    hit(PX("drip"), 1440, -30, "a drop on the sill"); hit(PX("drip"), 1452, -31, "a drop on the sill", rate=1.2); put(PX("curtain"), 1468, -25, "he hides behind the curtain", dur=0.8, fout=0.2)
    # ================ 23-27 the door
    loop(rainw, 1479, 1782, -34, "rain on the window")
    KN = trim(st(PX("knock", 0.0, 1.0)))
    for f in (1484, 1491, 1498):
        hit(KM("impactWood_heavy_001.ogg") if os.path.exists(os.path.join(U.GH, "impact-sounds", "impactWood_heavy_001.ogg")) else KN[:, :ns(0.2)], f, -17, "KNOCK", dur=0.4, fout=0.2, rev=0.25)
    beats(1506, 1534, 14, 13, -27, -26); hit(PX("gasp_5"), 1500, -30, "he freezes", dur=0.4, fout=0.1); put(KR("creak1.ogg"), 1503, -30, "the sofa")
    put(PX("door_open2"), 1536, -21, "the door opens", dur=0.9, fout=0.3); put(KR("creak2.ogg"), 1540, -27, "a hinge")
    WB = PX("women_breathless", 0.6)
    put(WB, 1546, -25, "she is out of breath", dur=5.6, fout=0.8)
    hit(PX("bubble_pop_2"), 1617, -29, "one eyebrow", rate=0.8); whoosh(1641, 4, -33); loop(rain, 1641, 1688, -33, "the street right there")
    put(cloth, 1690, -33, "her sleeve", dur=0.4, fout=0.2); hit(heart2, 1719, -27, "heart", dur=0.55, fout=0.15)
    inhale(1731, 1745, -19); stop(1746, -23); put(cloth, 1752, -25, "he turns", dur=0.5, fout=0.2); walk((1758, 1762, 1766), -23, "he runs", low=1300); put(PX("window_slide", 2.0), 1764, -23, "the window", dur=0.5, fout=0.2); put(KR("cloth3.ogg"), 1769, -24, "over the sill"); put(thud[3], 1775, -23, "he lands outside")
    # ================ 28-30 the run through the hanging rain
    whoosh(1782, 5, -28); loop(rain, 1782, TOTAL, -30, "the rain that stands"); put(PX("freeze_tension"), 1783, -33, "the air stands", dur=2.6, fout=0.8)
    walk(tuple(range(1788, 1882, 9)) + tuple(range(1886, 1938, 10)), -21, "he runs", low=1000, rate=0.95); beats(1786, 1938, 13, 8, -25, -19)
    ch = PX("chime"); r = np.random.default_rng(15)
    for i, f in enumerate(range(1786, 1936, 7)):
        hit(PX("drip"), f + r.uniform(-1.5, 1.5), -28 - r.uniform(0, 4), "drops ring off his shoulders", rate=1.0 + 0.5 * r.random(), p=0.5 * (-1) ** i, dur=0.35, fout=0.1, rev=0.3)
    hit(PX("cinematic_impact_7"), 1860, -26, "frozen", dur=1.4, fout=0.6); hit(PX("cinematic_impact_2"), 1886, -25, "10", dur=1.0, fout=0.4); hit(PX("cinematic_impact_2"), 1914, -22, "20", dur=1.2, fout=0.5, rate=1.08); hit(PX("squeak"), 1926, -26, "to bursting", dur=0.5, fout=0.1)
    put(load(os.path.join(U.AS, "sfx_inv", "court_sneakers.mp3")), 1940, -27, "he stops", dur=0.3, fout=0.1, low=2500); beats(1948, 1974, 14, 14, -22, -23)
    # ================ 31 she walks
    H = trim(st(PX("heels2", 0.35, 0.75)))
    for i, f in enumerate((1982, 1997, 2012, 2027, 2042, 2057, 2072, 2087)):
        put(H, f, -25 + min(i, 5) * 0.7, "her heels", dur=0.35, fout=0.12, rev=0.35)
    beats(1980, 2052, 26, 24, -26, -23); put(PX("riser_1"), 2005, -30, "closer", dur=1.6, fin=0.4, fout=0.05)
    hit(PX("boom_impact_4"), 2058, -22, "her face", dur=1.6, fout=0.7); hit(PX("squeak"), 2066, -23, "HER cheeks squeak", dur=0.5, fout=0.1, rate=0.9); hit(heart2, 2080, -25, "her heart, slow", dur=0.55, fout=0.15); hit(pops[1], CHORD_AT, -30, "the last blink", rate=1.2)
    h = hero + convolve_st(wet, make_ir(1.7, 21)) * 0.8; w, b = under(wfx, -16, 220), under(wbed, -9, 200)
    cut = ns((TOTAL - 4) / 30)
    for x in (h, w, b):
        x[:, cut:] *= ramp(N - cut)[::-1]
    return hp(h + w, 35), hp(b, 35)


def level(v, most=5.0):
    """a slow ride (3 s window, only while he speaks) that pulls every phrase toward the same loudness"""
    h = ns(0.05); e = [v[max(0, i - ns(1.5)): i + ns(1.5)] ** 2 for i in range(0, len(v), h)]
    db = np.array([10 * np.log10(np.mean(np.sort(x)[len(x) // 2:]) + 1e-9) for x in e]); g = np.clip(np.median(db) - db, -most, most)
    k = np.hanning(21); g = np.convolve(np.pad(g, 10, mode="edge"), k / k.sum(), "valid")
    return v * dbg(np.interp(np.arange(len(v)), np.arange(len(g)) * h, g))


MUSIC_LUFS = float(os.environ.get("MUS", "-27.5"))              # before the duck; the voice sits at -15


def preload():
    """decode every recording at once (the slow part): fills the cache of U.load"""
    from concurrent.futures import ThreadPoolExecutor
    d = os.path.join(U.AS, "sfx_stop"); L = [os.path.join(d, f) for f in os.listdir(d) if f.endswith(".mp3")] + [MUS("toon_ins_sneaky"), MUS("20s_ins_minimal")]
    with ThreadPoolExecutor(8) as ex:
        list(ex.map(U.load, L))


def main():
    preload()
    sys.stdout.reconfigure(encoding="utf-8", errors="replace"); os.makedirs(AUD, exist_ok=True)
    v = U.load(os.path.join(VID, "voice", "voice.wav")).mean(0); v = hp(np.pad(v, (0, max(0, N - len(v))))[:N], 75); v *= dbg(-15.0 - integrated(v))
    v = level(v); v *= dbg(-15.0 - integrated(v))
    act = U.activity(v); s, bed = effects(); m = music(); m *= dbg(MUSIC_LUFS - integrated(m))
    write_wav(os.path.join(AUD, "music.wav"), m); write_wav(os.path.join(AUD, "sfx.wav"), s + bed)
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(3) as ex:
        md, sd, bd = [q.result() for q in [ex.submit(U.duck, m, act, 3.0, 5.0), ex.submit(U.duck, s, act, 2.5, 4.0), ex.submit(U.duck, bed, act, 2.0, 2.0)]]
    # the voice always wins: under speech every scene keeps the music at least 12.5 dB and the effects at least 8 dB below him (speech band)
    sb = lambda x: bp(st(x), 300, 5000); db = lambda x: 10 * np.log10((x ** 2).mean() + 1e-12); vb = sb(v); ks = sorted(SEG.items(), key=lambda kv: kv[1]) + [("", TOTAL)]
    for name, x, room in (("m", md, 12.5), ("s", sd, 8.0)):
        q = sb(x); xs, ys = [], []
        for (k, a), (_, b) in zip(ks, ks[1:]):
            i, j = ns(a / 30), ns(b / 30); on = act[i:j] > 0.5; c = min(0.0, db(vb[:, i:j][:, on]) - db(q[:, i:j][:, on]) - room) if on.any() else 0.0
            xs += [a / 30 + 0.05, b / 30 - 0.05]; ys += [max(-7.0, c)] * 2
        g = np.interp(np.arange(N) / SR, xs, ys); x *= dbg(g if name == "m" else g * np.clip(act * 1.6, 0, 1))[None]
    mix = st(v) + md + sd + bd; mix *= dbg(-14.0 - integrated(mix))
    for _ in range(2):
        k = dbg(-14.0 - integrated(U.limiter(mix, -1.3))); mix = mix * k
    y = U.limiter(mix, -1.3); write_wav(os.path.join(AUD, "mix.wav"), y)
    lines = [f"mix {integrated(y):.1f} LUFS, true peak {true_peak(y):.2f} dBTP, {N / SR:.3f} s, {len(CUES)} cues"]
    mb, ob = sb(md), sb(sd + bd)
    for (k, a), (_, b) in zip(ks, ks[1:]):
        i, j = ns(a / 30), ns(b / 30); on = act[i:j] > 0.5
        q = (lambda x: db(x[:, i:j][:, on])) if on.any() else (lambda x: float("nan"))
        lines.append(f"  {k:<5}{a:5d}-{b:<5d} voice-music {q(vb) - q(mb):5.1f} dB | voice-sfx {q(vb) - q(ob):5.1f} dB | music {integrated(md[:, i:j]):6.1f} | sfx {integrated((sd + bd)[:, i:j]):6.1f} | mix {integrated(y[:, i:j]):6.1f}")
    print("\n".join(lines))
    with open(os.path.join(AUD, "cues.txt"), "w", encoding="utf-8") as fh:
        fh.write("\n".join(lines) + "\n\n" + "\n".join(f"{f:7.1f}  {f / 30:6.2f}s  {l:6.1f}  {n}" for f, n, l in sorted(CUES)))


if __name__ == "__main__":
    main()
