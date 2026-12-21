# What If 12 "Million by Midnight": music + effects + mix. Music = two library tracks (Generations/assets/music): toon_mix_smiling (comic brass) for the
# spending and the joy, 20s_mix_majid (dark bass groove) for the hook and the race to midnight; see music(). Effects = recordings only (BUILD_RULES 6).
#   python tools/audio/sound_midnight.py   -> videos/12-million-midnight/audio/{music,sfx,mix}.wav, cues.txt (-14 LUFS, peak <= -1.2 dBTP)
import os
import sys
import numpy as np
import sound_usb as U
from dsp import SR, TAU, ns, tt, dbg, rng, lp, hp, bp, colored, ramp, fades, st, place, make_ir, convolve_st, integrated, momentary_max, true_peak, write_wav

VID = os.path.join(U.ROOT, "videos", "12-million-midnight")
AUD = os.path.join(VID, "audio")
TOTAL = 1800
N = ns(TOTAL / 30)
SEG = dict(hook=0, give=185, house=304, car=433, watch=529, nine=590, store=710, buy=773, two=878, shock=952, run=1027, candy=1070, math=1171, lose=1238, ten=1319, eyes=1383, cashier=1421, tax=1478, receipt=1538, zero=1598, joy=1654, loop=1720)
U.N, U.TOTAL, U.SEG, U.S = N, TOTAL, SEG, (lambda f: f / 30)
U.TARGET = dict(hook=6.0, give=6.5, house=6.5, car=5.5, watch=5.5, nine=7.0, store=5.6, buy=4.2, two=8.0, shock=10.0, run=9.0, candy=9.5, math=9.0, lose=7.5, ten=6.5, eyes=5.5, cashier=5.5, tax=10.0, receipt=8.0, zero=7.0, joy=5.0, loop=6.0)
CUES = U.CUES
SLAM = 1351


GEN = os.path.join(os.path.dirname(U.ROOT), "Generations", "assets")
MUS = lambda n: os.path.join(GEN, "music", n + ".mp3")
LAST = 1752                                                     # the frame of the joy track's final chord: "taxes"


def seg(x, src_s, f0, f1, fin=0.03, fout=0.05):
    """the part of track x from src_s seconds, laid at video frames f0..f1"""
    a, n = ns(src_s), ns((f1 - f0) / 30); y = x[:, a:a + n]; y = np.pad(y, ((0, 0), (0, n - y.shape[1])))
    out = np.zeros((2, N)); out[:, ns(f0 / 30): ns(f0 / 30) + n] = fades(y, fin, fout)[:, : N - ns(f0 / 30)]; return out


def tapestop(y, f0, dur=0.45):
    """from frame f0 the music slows to a halt like a stopped tape (a resampled ramp), then silence"""
    from scipy import signal
    i = ns(f0 / 30); n = ns(dur); src = y[:, i:i + n * 2]; t = np.arange(n) / n; pos = np.cumsum(1 - t) ; pos = pos / pos[-1] * min(src.shape[1] - 1, n * 1.0)
    z = np.stack([np.interp(pos, np.arange(src.shape[1]), src[c]) for c in range(2)]) * (1 - t) ** 0.6
    y = y.copy(); y[:, i:i + n] = z; y[:, i + n:] = 0; return y


def music():
    """intensity follows the story: a dark bass groove under the hook, the comic brass from the card to the spree
    (building, full in the all-night store), a tape-stop at 11:58, the dark groove again for the run to the register
    (opening up and rising to 'close your eyes'), silence for the two words, the brass's own last chord on 'taxes'."""
    sm, mj = st(U.load(MUS("toon_mix_smiling"))), st(U.load(MUS("20s_mix_majid")))
    f = np.arange(N) / SR * 30
    # the comic brass: video 185 -> track 50.5 s, so the spree (773-878) sits in its loudest part (68-74 s)
    b = seg(sm, 50.5, 185, 892, 0.02, 0.02)
    gb = np.interp(f, [185, 200, 590, 600, 700, 712, 724, 878, 892], [-4, -1, -1, -3.5, -3.5, 0, 2.5, 2.5, 2.5])
    b = tapestop(b * dbg(gb), 879, 0.45)
    # the dark groove: the hook, and from the card check to the two words
    hk = seg(mj, 0.0, 0, 187, 0.25, 0.08) * dbg(np.interp(f, [0, 80, 120, 185], [-2, -2, 0, 0]))
    tn = seg(mj, 48.0, 940, 1479, 0.6, 0.01)
    k = np.interp(f, [940, 1030, 1238, 1319, 1421, 1478], [0.0, 0.25, 0.45, 0.75, 1.0, 1.0])            # 0 = behind a wall, 1 = in the room
    tn = lp(tn, 380) * (1 - k) * 1.5 + tn * k
    tn = tn * dbg(np.interp(f, [940, 1030, 1238, 1319, 1383, 1421, 1470, 1478], [-6, -4, -2, -1, 0, 1, 1.5, 1.5]))
    # joy: the brass's own last chord on "taxes"
    h = ns(0.02); x = sm; e = np.array([np.sqrt((x[:, i:i + h] ** 2).mean()) for i in range(0, x.shape[1] - h, h)]); t = len(e) * 0.02
    loud = np.where(e > e.max() * 0.12)[0][-1]; tail = int((t - 8) / 0.02)
    kk = max(range(max(tail, loud - 200), loud), key=lambda i: e[i + 2:i + 8].mean() - e[max(0, i - 6):i].mean())
    jy = seg(sm, kk * 0.02 - (LAST - 1636) / 30, 1636, TOTAL, 0.02, 0.3) * dbg(np.interp(f, [1636, 1650, 1720, TOTAL], [1.5, 1.5, 1.5, -1]))
    print(f"joy: last attack {kk * 0.02:.2f} s of the brass on frame {LAST}")
    return hp(b + hk + tn + jy, 30)


def effects():
    r = rng(12)
    buf, wet, bed = np.zeros((2, N)), np.zeros((2, N)), np.zeros((2, N))
    load, trim = U.load, U.trim
    L = lambda d, n, *a, **k: load(os.path.join(U.AS, d, n), *a, **k)
    KM = lambda n: load(os.path.join(U.GH, "impact-sounds", n))
    KR = lambda n: load(os.path.join(U.GH, "rpg-audio", n))

    def put(x, f, lufs, name, rev=0.0, p=0.0, fin=0.002, fout=0.04, dur=None, t=True, rate=1.0):
        x = st(np.asarray(x, float)); x = trim(x) if t else x
        if rate != 1.0:
            from scipy import signal
            x = signal.resample(x, int(x.shape[1] / rate), axis=1)
        x = x[:, : ns(dur)] if dur else x
        x = fades(x, fin, min(fout, x.shape[1] / SR * 0.5))
        x = x * dbg(lufs - momentary_max(np.pad(x, ((0, 0), (ns(0.2), ns(0.4))))))
        if p:
            x = np.stack([x[0] * min(1, 1 - p), x[1] * min(1, 1 + p)])
        place(buf, x, f / 30)
        if rev:
            place(wet, x, f / 30, rev)
        CUES.append((f, name, lufs))

    def loop(x, f0, f1, lufs, name, fin=0.1, fout=0.1):
        n, xf = ns((f1 - f0) / 30), ns(0.4); x = st(np.asarray(x, float)); y = x.copy()
        while y.shape[1] < n:
            k = min(xf, x.shape[1] // 3); u = np.sqrt(ramp(k)); y = np.concatenate([y[:, :-k], y[:, -k:] * u[::-1] + x[:, :k] * u, x[:, k:]], axis=1)
        y = fades(y[:, :n], fin, fout); place(bed, y * dbg(lufs - integrated(y)), f0 / 30); CUES.append((f0, f"bed: {name} to {f1}", lufs))

    NA = lambda n: load(os.path.join(GEN, "sfx", "natural", n + ".mp3"))
    tk = trim(st(L("sfx_sleep", "clock_tick_loop.mp3"))); e = np.abs(tk).max(0); i0 = int(np.argmax(e[: ns(1.2)])); tick = tk[:, max(0, i0 - ns(0.01)): i0 + ns(0.12)]      # one real tick
    horn = L("sfx_last", "plant_alarm_horn.mp3"); blip = L("sfx_space", "airlock_alarm.mp3")
    def whoosh(d=0.6, *_): return NA("A_02_whoosh")
    def bar(f, lufs, name, pit=1.0, p=0.0):                      # gold on stone: a heavy clank, a dumbbell, a soft thud under it
        put(KM("impactMetal_heavy_001.ogg"), f, lufs, name, rev=0.25, p=p, rate=0.8 * pit); put(L("sfx_sleep", "dumbbell_clank.mp3"), f, lufs - 4, name, p=p, dur=0.6, fout=0.25, rate=0.85 * pit); put(KM("impactSoft_heavy_000.ogg"), f, lufs - 3, name, rate=0.8)
    def boom(f, lufs, name): put(NA("A_06_thud"), f, lufs, name, rev=0.35, rate=0.7); put(KM("impactMetal_heavy_004.ogg"), f, lufs - 5, name, rev=0.4, rate=0.6)
    sneaker = lambda i: KM(f"footstep_concrete_00{i % 5}.ogg")

    # ---- the hook: the card, the clock, one cent, everything goes up
    loop(L("sfx_last", "night_wind_owl_loop.mp3"), 0, 185, -40, "night street", 0.05, 0.05)
    put(L("sfx_ten", "title_whoosh_hit.mp3"), 0, -21, "title hit", fout=0.3, dur=1.2); put(L("sfx_luck", "coin_magic_shimmer.mp3"), 4, -30, "the card glows", dur=1.2, fout=0.5)
    put(KM("impactMetal_heavy_003.ogg"), 23, -25, "$1,000,000", rev=0.3)
    for i, f in enumerate((66, 68.5, 71, 73.5, 76, 78)):
        put(tick, f, -25, "the hands race", t=False, rate=1.15)
    put(KM("impactBell_heavy_001.ogg"), 80, -19, "midnight", rev=0.5, rate=0.7, dur=1.6, fout=0.9)
    put(KR("metalClick.ogg"), 95, -26, "one cent"); put(NA("A_09_fail"), 112, -30, "one cent left", dur=0.8, fout=0.3)
    for i, o in enumerate((2, 1, 0, 3, 4, 5, 6)):
        put(NA("A_02_whoosh"), 143 + o * 4.2, -25 - (i % 2), "a thing is yanked up", rate=0.85 + 0.07 * o, p=0.25 * (-1) ** i, dur=0.5, fout=0.2)
    put(KM("impactMetal_medium_001.ogg"), 168, -23, "the car leaves the ground", rate=0.7)
    # ---- the stranger
    loop(L("sfx_last", "city_morning_birds_loop.mp3"), 185, 433, -38, "a sunny morning", 0.05, 0.05)
    put(KR("cloth2.ogg"), 190, -28, "his sleeve"); put(NA("A_05_paper"), 214, -27, "the card changes hands", dur=0.3, fout=0.1); put(NA("A_08_success"), 246, -27, "one million", dur=1.0, fout=0.4)
    put(L("sfx_inv", "whistle.mp3"), 287, -27, "GO", dur=0.35, fout=0.1); put(NA("A_02_whoosh"), 291, -23, "he dashes off")
    for i, f in enumerate((292, 297, 302)):
        put(sneaker(i), f, -24, "sneakers")
    # ---- the house
    for i, f in enumerate((305, 311, 317, 323)):
        put(sneaker(i + 1), f, -25, "he runs up")
    put(KR("handleSmallLeather.ogg"), 347, -31, "her folder")
    put(NA("A_02_whoosh"), 362, -26, "the paperwork falls", rate=0.8); put(KM("impactSoft_heavy_001.ogg"), 370, -17, "THUD"); put(L("sfx_ten", "paper_rustle.mp3"), 370, -22, "paper", dur=0.8, fout=0.3)
    put(NA("A_05_paper"), 384, -27, "more sheets", dur=0.4, fout=0.1); put(NA("A_02_whoosh"), 403, -21, "he throws it all away"); put(L("sfx_inv", "banknotes_rustle.mp3"), 404, -20, "flying paper", dur=1.0, fout=0.4)
    # ---- the car, the watch
    loop(L("sfx_ten", "museum_crowd_walla_loop.mp3"), 433, 590, -44, "the showroom", 0.05, 0.05)
    put(L("sfx_ten", "sports_car_start.mp3"), 436, -24, "the engine", dur=1.5, fout=0.5)
    for i, f in enumerate((449, 464)):
        put(sneaker(i), f, -26, "he hops")
    for i in range(7):
        put(KR("metalClick.ogg"), 494 + 3 * i, -31, "the balance runs", rate=1.2)
    put(L("sfx_inv", "cash_register.mp3"), 513, -20, "three hundred thousand", dur=1.1, fout=0.3)
    put(KR("clothBelt.ogg"), 530, -28, "the strap"); put(L("sfx_luck", "coin_magic_shimmer.mp3"), 534, -25, "gold", dur=1.0, fout=0.4)
    put(L("sfx_inv", "cash_register.mp3"), 572, -20, "two hundred more", dur=0.6, fout=0.2, rate=1.06)
    # ---- nine p.m.
    loop(L("sfx_luck", "amb_wet_night_street.mp3"), 590, 773, -39, "the evening street", 0.05, 0.05)
    put(KM("impactBell_heavy_001.ogg"), 592, -22, "nine", rev=0.4, rate=0.8, dur=0.9, fout=0.5)
    for i, f in enumerate((616, 622, 628)):
        put(sneaker(i), f, -24, "he runs")
    put(L("sfx_last", "breakers_trip.mp3"), 629, -22, "the shop lights go out", dur=0.5, fout=0.15); put(KM("impactWood_light_001.ogg"), 638, -24, "the sign flips: CLOSED"); put(KM("impactWood_light_003.ogg"), 643, -28, "it rattles")
    put(KR("cloth2.ogg"), 655, -28, "he turns"); put(L("sfx_inv", "nervous_gulp.mp3"), 692, -28, "gulp", dur=0.5, fout=0.1)
    # ---- open all night
    put(L("sfx_last", "sodium_lamp_on.mp3"), 711, -27, "the big sign buzzes", dur=1.0, fout=0.4); put(NA("A_08_success"), 716, -25, "open!", dur=1.0, fout=0.4)
    for i, f in enumerate((733, 739, 745, 751, 757)):
        put(sneaker(i), f, -23 - 0.6 * i, "he runs in")
    put(L("sfx_inv", "sliding_doors.mp3"), 746, -24, "the doors slide", dur=0.9, fout=0.3)
    loop(L("sfx_space", "lab60s_loop.mp3"), 773, 1654, -42, "the store's hum", 0.05, 0.05)
    # the spree: one sticker = one purchase (the same frames as videos/midnight/spree.ts); a stamp on each, a scanner beep and coins per column
    stamp = L("sfx_ten", "rubber_stamp_thud.mp3"); beep = NA("EL18_scanner_beeps94")
    be = np.abs(st(beep)).max(0); bi = int(np.argmax(be > be.max() * 0.5)); one_beep = st(beep)[:, max(0, bi - ns(0.005)): bi + ns(0.12)]
    coin = L("sfx_luck", "coin_clink.mp3")
    for i in range(7):
        for j in range(3):
            put(stamp, 779 + i * 4.4 + (2 - j) * 1.6, -27 - j, "TV SOLD", dur=0.18, fout=0.06, p=0.3 * (i - 3) / 3, rate=1.0 + 0.05 * j + 0.02 * i)
        put(one_beep, 779 + i * 4.4 + 1.6, -27, "beep", t=False, p=0.3 * (i - 3) / 3, rate=1.0 + 0.03 * (i % 3))
        put(coin, 781 + i * 4.4, -30, "coins", dur=0.35, fout=0.15, rate=1.0 + 0.06 * (i % 3))
    for i in range(9):
        put(stamp, 816 + abs(i - 3) * 3.2, -24 - 0.4 * abs(i - 3), "ride SOLD", dur=0.2, fout=0.07, p=0.3 * (i - 4) / 4, rate=1.08 + 0.03 * (i % 4))
        put(one_beep, 817 + abs(i - 3) * 3.2, -29, "beep", t=False, p=0.3 * (i - 4) / 4, rate=1.05 + 0.04 * (i % 3))
    put(KM("impactSoft_heavy_002.ogg"), 853, -17, "he lands on the couch"); put(KR("cloth3.ogg"), 854, -23, "cushions"); put(KR("creak1.ogg"), 856, -27, "springs")
    for k, f in enumerate((853, 858, 860)):
        put(stamp, f, -21, "couch SOLD", dur=0.22, fout=0.08); put(L("sfx_inv", "cash_register.mp3"), f + 1, -25 - k, "cha-ching", dur=0.45, fout=0.2, rate=1.0 + 0.05 * k)
    for k in range(4):
        put(stamp, 862 + 2 * k, -23, "extra SOLD", dur=0.18, fout=0.06, rate=1.15 + 0.05 * k, p=0.25 * (-1) ** k); put(one_beep, 862 + 2 * k, -28, "beep", t=False, rate=1.1 + 0.05 * k)
    put(L("sfx_luck", "case_cash_spill.mp3"), 869, -24, "the rest pours out", dur=0.4, fout=0.12)
    for k in range(6):
        put(one_beep, 871 + 1.2 * k, -29 + 0.5 * k, "beep beep beep", t=False, rate=1.15 + 0.06 * k)
    # ---- 11:58
    put(KM("impactMetal_heavy_003.ogg"), 883, -21, "11:58", rev=0.45, rate=0.8); put(KR("metalClick.ogg"), 883, -25, "the digits jump")
    for f in (895, 925, 955, 985, 1015):
        put(tick, f, -28, "clock", rev=0.2, t=False)
    put(KR("cloth1.ogg"), 916, -28, "the card out of the pocket"); boom(953, -20, "$1.07"); put(KM("impactGlass_light_001.ogg"), 971, -29, "seven cents", rev=0.3)
    h = lp(L("sfx_space", "heartbeat_inside.mp3", 0.15, 0.9), 900)
    for f in (978, 1002):
        put(h, f, -25, "heart", t=False)
    for i in range(6):
        put(sneaker(i), 1029 + 6 * i, -24 + 0.6 * i, "he runs to the register")
    put(L("sfx_inv", "court_sneakers.mp3"), 1062, -26, "he brakes", dur=0.3, fout=0.1)
    # ---- the price tags
    for i, f in enumerate((1068, 1078, 1088)):
        put(KM(f"impactPlate_light_00{i}.ogg"), f, -27, "a finger on a price tag", rate=1.3)
    put(L("sfx_luck", "coin_magic_shimmer.mp3"), 1096, -28, "the cheapest", dur=0.9, fout=0.4)
    for f in (1133, 1140, 1148):
        put(KM("impactPlate_light_003.ogg"), f, -26, "he taps 99 cents", rate=1.35)
    put(KR("metalClick.ogg"), 1176, -24, "$1.07 - $0.99"); put(KM("impactMetal_heavy_000.ogg"), 1198, -22, "8 cents left", rev=0.35)
    # ---- everything goes
    put(KM("impactMetal_medium_001.ogg"), 1243, -20, "the car leaves the ground", rate=0.65); put(NA("A_02_whoosh"), 1244, -22, "up it goes", rate=0.7)
    put(NA("A_03_pop"), 1276, -20, "the watch pops off"); put(NA("A_02_whoosh"), 1277, -25, "the watch flies", rate=1.2); put(KM("impactMetal_light_003.ogg"), 1278, -26, "gold", rate=1.2)
    boom(1294, -24, "everything"); put(L("sfx_last", "pump_hall_winddown.mp3"), 1296, -27, "the lights of the dream go down", dur=0.9, fout=0.4)
    # ---- ten seconds
    put(KM("impactMetal_heavy_003.ogg"), 1319, -22, "ten seconds", rev=0.4)
    for i, f in enumerate(range(1319, 1640, 31)):
        if not 1480 < f < 1536:
            put(tick, f, -21, f"second {i}", rev=0.25, t=False, rate=0.85)
    for f in range(1335, 1478, 24):
        put(h, f, -25, "heart", t=False)
    put(KM("impactSoft_heavy_000.ogg"), SLAM, -16, "candy and card on the counter"); put(KM("impactWood_medium_001.ogg"), SLAM, -18, "the counter"); put(NA("A_05_paper"), SLAM, -24, "the wrapper", dur=0.3, fout=0.1)
    put(L("sfx_space", "breath_hold_blowout.mp3", 0.0, 0.5), 1390, -29, "he holds his breath", dur=0.5, fout=0.2)
    put(KR("cloth2.ogg"), 1428, -31, "the cashier looks up")
    # (silence from 1480: two words) ---- the receipt
    put(KR("metalClick.ogg"), 1530, -27, "a key"); put(L("sfx_inv", "cash_register.mp3"), 1538, -20, "the till", dur=1.0, fout=0.3)
    for i in range(12):
        put(KR("metalClick.ogg"), 1541 + 3.4 * i, -27, "the receipt prints", rate=1.5 + 0.1 * (i % 2)); put(NA("A_05_paper"), 1541 + 3.4 * i, -31, "paper", dur=0.1, fout=0.04, rate=1.3)
    for f in (1606, 1624):
        put(h, f, -20, "heart", t=False)
    put(L("sfx_inv", "cash_register.mp3"), 1638, -17, "ZERO", dur=1.2, fout=0.3); put(L("sfx_luck", "coin_magic_shimmer.mp3"), 1642, -22, "green light", dur=1.2, fout=0.5, rev=0.3); put(NA("A_08_success"), 1644, -23, "he made it", dur=1.2, fout=0.4)
    # ---- everything comes back
    loop(L("sfx_last", "night_wind_owl_loop.mp3"), 1654, TOTAL, -40, "night street", 0.05, 0.02)
    for i, o in enumerate((0, 1, 2, 4, 5, 3, -3)):
        f = 1654 + 11 + o * 4
        put(KM(f"impactSoft_heavy_00{i % 4}.ogg"), max(1656, f), -20, "the loot lands", p=0.25 * (-1) ** i, rate=0.85 + 0.05 * i); put(KM(f"impactMetal_light_00{i % 4}.ogg"), max(1656, f), -26, "the loot lands")
    put(L("sfx_luck", "confetti_cheer.mp3"), 1656, -27, "joy", dur=2.0, fout=0.7); put(L("sfx_sleep", "man_laugh.mp3"), 1664, -28, "he laughs", dur=0.9, fout=0.3)
    put(NA("A_05_paper"), 1722, -27, "he hugs the receipt", dur=0.4, fout=0.1)
    put(NA("A_02_whoosh"), 1762, -27, "the camera finds the stranger", rate=0.7)
    for i in range(5):
        put(KR("metalClick.ogg"), 1783 + 3 * i, -30, "the card fills up again", rate=1.2)
    sfx = buf + convolve_st(wet, make_ir(1.7, 21)) * 0.8
    cut = ns((TOTAL - 3) / 30); sfx[:, cut:] *= ramp(N - cut)[::-1]      # the room tone runs on through the loop
    return hp(sfx, 35), hp(bed, 35)


def level(v, most=5.0):
    """a slow ride (3 s window, only while he speaks) that pulls every phrase toward the same loudness"""
    h = ns(0.05); e = np.array([(v[max(0, i - ns(1.5)): i + ns(1.5)] ** 2) for i in range(0, len(v), h)], dtype=object)
    db = np.array([10 * np.log10(np.mean(np.sort(x)[len(x) // 2:]) + 1e-9) for x in e]); g = np.clip(np.median(db) - db, -most, most)
    k = np.hanning(21); g = np.convolve(np.pad(g, 10, mode="edge"), k / k.sum(), "valid")
    return v * dbg(np.interp(np.arange(len(v)), np.arange(len(g)) * h, g))


def main():
    sys.stdout.reconfigure(encoding="utf-8", errors="replace"); os.makedirs(AUD, exist_ok=True)
    v = U.load(os.path.join(VID, "voice", "voice.wav")).mean(0); v = hp(np.pad(v, (0, max(0, N - len(v))))[:N], 75); v *= dbg(-15.0 - integrated(v))
    v = level(v); v *= dbg(-15.0 - integrated(v))                # the read gets quieter toward the end: ride it back, slowly
    act = U.activity(v); s, bed = effects(); m = music(); m *= dbg(U.MUS - integrated(m))
    g, _ = U.auto_ride(m, v, act, s, bed, -20.0); m = m * g
    # the ride evens the scenes out; put the story's shape back: the spree on top, the race to midnight starting low and climbing
    OFF = dict(give=-1.5, house=-1.5, nine=-1.5, shock=-7.0, run=-6.0, candy=-6.0, math=-5.0, lose=-3.0, ten=-1.5)
    ks = sorted(SEG.items(), key=lambda kv: kv[1]) + [("", TOTAL)]; xs, ys = [], []
    for (k, a), (_, b) in zip(ks, ks[1:]):
        xs += [a / 30 + (0.3 if a else 0), b / 30 - 0.3]; ys += [OFF.get(k, 0.0)] * 2
    m = m * dbg(np.interp(np.arange(N) / SR, xs, ys))[None]
    write_wav(os.path.join(AUD, "music.wav"), m); write_wav(os.path.join(AUD, "sfx.wav"), s + bed)
    md, sd, bd = U.duck(m, act, 2.5, 4.5), U.duck(s, act, 3.5, 6.0), U.duck(bed, act, 2.0, 2.0)
    mix = st(v) + md + sd + bd; mix *= dbg(-14.0 - integrated(mix))
    for _ in range(3):
        mix = mix * dbg(-14.0 - integrated(U.limiter(mix, -1.3)))
    y = U.limiter(mix, -1.3); write_wav(os.path.join(AUD, "mix.wav"), y)
    sb = lambda x: bp(st(x), 300, 5000); ks = sorted(SEG.items(), key=lambda kv: kv[1]) + [("", TOTAL)]
    lines = [f"mix {integrated(y):.1f} LUFS, true peak {true_peak(y):.2f} dBTP, {N / SR:.3f} s"]
    for (k, a), (_, b) in zip(ks, ks[1:]):
        i, j = ns(a / 30), ns(b / 30); on = act[i:j] > 0.5; rv, rb = sb(v)[:, i:j][:, on], sb(md + sd + bd)[:, i:j][:, on]
        marg = 10 * np.log10((rv ** 2).mean() / ((rb ** 2).mean() + 1e-12)) if on.any() else float("nan")
        lines.append(f"  {k:<8}{a:5d}-{b:<5d} voice over bed {marg:5.1f} dB | music {integrated(md[:, i:j]):6.1f} | sfx {integrated((sd + bd)[:, i:j]):6.1f} | mix {integrated(y[:, i:j]):6.1f}")
    print("\n".join(lines))
    with open(os.path.join(AUD, "cues.txt"), "w", encoding="utf-8") as fh:
        fh.write("\n".join(lines) + "\n\n" + "\n".join(f"{f:7.1f}  {f / 30:6.2f}s  {l:6.1f}  {n}" for f, n, l in sorted(CUES)))


if __name__ == "__main__":
    main()
