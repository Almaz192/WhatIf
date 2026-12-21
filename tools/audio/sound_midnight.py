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
U.TARGET = dict(hook=6.0, give=6.5, house=6.5, car=5.5, watch=5.5, nine=7.0, store=5.6, buy=5.0, two=8.0, shock=10.0, run=9.0, candy=9.5, math=9.0, lose=7.5, ten=6.5, eyes=6.5, cashier=6.5, tax=10.0, receipt=8.0, zero=7.0, joy=5.0, loop=6.0)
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
    # draft 3 (owner, 2026-12-21): real recorded sounds from Pixabay (assets/sfx_mid/px_*.mp3, see assets/LICENSES.md), many more of them,
    # one for every event: a cha-ching on every purchase, a whoosh on the moving cuts (not every cut), a hit on every contact
    PX = lambda n: load(os.path.join(U.AS, "sfx_mid", "px_" + n + ".mp3"))
    from spree_frames import TVT, RIDET, COUCHT, EXTRAT, HIT, ROLL0

    def peak_s(x):
        e = np.abs(st(trim(st(np.asarray(x, float))))).max(0); k = ns(0.01); e = np.convolve(e, np.ones(k) / k, "same"); return float(np.argmax(e)) / SR

    def hit(x, f, lufs, name, **k):                              # the loudest instant of x lands on frame f
        put(x, f - peak_s(x[:, : ns(k["dur"])] if "dur" in k else x) * 30, lufs, name, **k)

    WH = ["swoosh_transition_0", "fast_whoosh_0", "swoosh_transition_3", "whoosh_1", "swoosh_transition_4", "fast_whoosh_5", "swoosh_transition_7", "swoosh_transition_1"]
    WHX = {n: PX(n) for n in WH}
    def whoosh(f, i, lufs=-28.0, name="whoosh on the cut"):
        hit(WHX[WH[i % len(WH)]], f - 1, lufs, name, p=0.3 * (-1) ** i, dur=0.9, fout=0.25)
    KA = [PX("cash_register_kaching_0"), PX("cash_register_kaching_2"), PX("cash_register_kaching_6"), PX("purchase_2")]
    def kaching(f, i, lufs, name="cha-ching", dur=1.0):
        hit(KA[i % len(KA)], f, lufs, name, dur=dur, fout=0.3, p=0.2 * ((i % 3) - 1), rate=1.0 + 0.03 * ((i * 7) % 5 - 2))
    stamp = PX("stamp_0"); coin = PX("coins_drop_0"); pop = [PX("bubble_pop_0"), PX("bubble_pop_2"), PX("bubble_pop_3"), PX("pop_7")]
    run_a, run_b, cloth = PX("running_footsteps_1"), PX("running_footsteps_3"), PX("cloth_rustle_0")
    for i, c in enumerate((66, 95, 127, 185, 245, 304, 345, 433, 479, 529, 590, 710, 773, 814, 844, 914, 1027, 1070, 1171, 1238, 1319, 1383, 1421, 1598, 1654)):
        whoosh(c, i, -28.0 - (i % 3))

    # ---- the hook: the card, the clock, one cent, everything goes up
    loop(PX("night_ambience_city_3"), 0, 187, -37, "night city", 0.05, 0.05)
    hit(PX("cinematic_impact_5"), 1, -21, "the first frame", dur=2.0, fout=0.8); put(PX("magic_sparkle_1"), 4, -29, "the card glows", dur=1.6, fout=0.6)
    hit(PX("cash_register_kaching_1"), 24, -23, "$1,000,000", dur=1.6, fout=0.4); put(PX("bag_of_coins_2"), 27, -30, "coins", dur=1.0, fout=0.4)
    put(PX("clock_ticking_1"), 66, -26, "the hands race", dur=0.5, fout=0.08, rate=1.6)
    hit(PX("church_bell_6"), 82, -24, "midnight", dur=2.6, fout=1.2, rev=0.3)
    hit(coin, 104, -24, "one cent", dur=1.2, fout=0.4); hit(PX("bell_ding_5"), 118, -31, "the cent glints")
    hit(PX("whistle_1"), 146, -29, "up it all goes", dur=1.0, fout=0.3)
    for i, o in enumerate((2, 1, 0, 3, 4, 5, 6)):
        whoosh(143 + o * 4.2 + 4, i + 3, -26 - (i % 2), "a thing is yanked up")
    put(KM("impactMetal_medium_001.ogg"), 168, -24, "the car leaves the ground", rate=0.7); hit(PX("boom_impact_4"), 179, -23, "everything", dur=2.0, fout=0.8)
    # ---- the stranger (morning)
    loop(PX("morning_birds_4"), 185, 433, -36, "a sunny morning", 0.05, 0.05)
    put(cloth, 190, -30, "his sleeve", dur=0.6, fout=0.2); hit(PX("credit_card_swipe_0"), 216, -26, "the card changes hands"); hit(pop[3], 224, -30, "the card")
    put(PX("magic_sparkle_7"), 247, -27, "the balance shows", dur=1.4, fout=0.5); kaching(284, 1, -23, "one million", 1.1)
    hit(PX("whistle_2"), 288, -24, "GO", dur=0.7, fout=0.2); hit(PX("fast_whoosh_0"), 292, -22, "he dashes off")
    put(run_a, 293, -26, "sneakers", dur=0.35, fout=0.1)
    # ---- the house
    put(run_b, 305, -26, "he runs up", dur=0.6, fout=0.2)
    put(cloth, 347, -31, "her folder", dur=0.5, fout=0.2)
    put(PX("papers_flying_7"), 360, -27, "the paperwork falls", dur=0.9, fout=0.3)
    hit(PX("paper_stack_drop_0"), 371, -18, "THUD"); hit(PX("body_fall_3"), 371, -24, "THUD body")
    put(PX("papers_flying_2"), 384, -27, "more sheets", dur=0.8, fout=0.3)
    hit(PX("record_scratch_1"), 409, -27, "nope", dur=0.6, fout=0.2)
    hit(PX("whoosh_3"), 403, -21, "he throws it all away", dur=1.4, fout=0.4); put(PX("papers_flying_7"), 404, -22, "flying paper", dur=1.2, fout=0.4)
    # ---- the car, the watch
    loop(PX("supermarket_ambience_3"), 433, 590, -44, "the showroom", 0.05, 0.05)
    put(PX("sports_car_engine_start_2"), 436, -23, "the engine", dur=2.0, fout=0.6); put(PX("car_door_close_0"), 466, -25, "he hops in")
    put(PX("money_counter_machine_1"), 484, -28, "the balance runs down", dur=0.9, fout=0.2); kaching(515, 2, -21, "three hundred thousand", 1.3)
    put(cloth, 530, -30, "the strap", dur=0.5, fout=0.2); put(PX("magic_sparkle_1"), 534, -26, "gold", dur=1.2, fout=0.5)
    put(PX("money_counter_machine_6"), 562, -29, "the balance runs", dur=0.5, fout=0.15); kaching(574, 3, -21, "two hundred more", 1.6)
    # ---- nine p.m.
    loop(PX("night_ambience_city_3"), 590, 773, -37, "the evening street", 0.05, 0.05)
    hit(PX("church_bell_0"), 593, -26, "nine", dur=2.2, fout=1.0, rev=0.3)
    put(run_a, 616, -25, "he runs", dur=0.4, fout=0.1)
    hit(PX("lights_turning_off_3"), 630, -22, "the shop lights go out", dur=1.2, fout=0.4)
    put(KM("impactWood_light_001.ogg"), 638, -24, "the sign flips: CLOSED"); put(KM("impactWood_light_003.ogg"), 643, -28, "it rattles")
    put(cloth, 655, -29, "he turns", dur=0.5, fout=0.2); hit(PX("gulp_3"), 693, -26, "gulp")
    # ---- open all night
    put(PX("neon_sign_buzz_1"), 710, -27, "the big sign buzzes on", dur=1.6, fout=0.6); hit(PX("ding_0"), 717, -27, "open!", dur=1.4, fout=0.6)
    put(run_b, 733, -25, "he runs in", dur=0.8, fout=0.25); hit(PX("automatic_sliding_door_7"), 748, -23, "the doors slide", dur=1.6, fout=0.4)
    # ---- the spree: one sticker = one purchase (frames from videos/midnight/spree.ts); every column / ride / couch rings the till
    loop(PX("supermarket_ambience_0"), 773, 1482, -40, "the store", 0.05, 0.08)
    put(PX("money_counter_machine_0"), 778, -37, "the HUD counter whirs", dur=3.3, fout=0.4)
    for i in range(7):
        for j in range(3):
            hit(stamp, TVT(i, j), -30 - j, "TV SOLD", dur=0.3, fout=0.1, p=0.3 * (i - 3) / 3, rate=1.0 + 0.04 * j + 0.02 * i)
        kaching(TVT(i, 0) + 1, i, -28, "a column of TVs: cha-ching", 0.55)
    for i in range(9):
        hit(stamp, RIDET(i), -28, "ride SOLD", dur=0.3, fout=0.1, p=0.3 * (i - 4) / 4, rate=1.05 + 0.03 * (i % 4))
        kaching(RIDET(i) + 1, i + 2, -27, "a ride: cha-ching", 0.5)
    hit(PX("bicycle_bell_1"), RIDET(3) + 3, -28, "the penny-farthing's bell", dur=0.6, fout=0.2)
    hit(PX("body_fall_1"), HIT, -19, "he lands on the couch", dur=1.0, fout=0.3); put(KR("cloth3.ogg"), HIT + 1, -23, "cushions"); put(KR("creak1.ogg"), HIT + 3, -27, "springs")
    for k in range(3):
        hit(stamp, COUCHT(k), -22, "couch SOLD", dur=0.3, fout=0.1); kaching(COUCHT(k) + 1, k, -23 - k, "a couch: cha-ching", 0.7)
    for k in range(4):
        hit(stamp, EXTRAT(k), -24, "extra SOLD", dur=0.3, fout=0.1, rate=1.1 + 0.05 * k, p=0.25 * (-1) ** k); hit(pop[k], EXTRAT(k) + 1, -28, "pop")
    put(PX("slot_machine_win_0"), ROLL0, -25, "the rest pours out", dur=0.95, fout=0.3)
    # ---- 11:58
    hit(PX("cinematic_impact_7"), 879, -20, "11:58", dur=2.0, fout=0.8, rev=0.3)
    loop(PX("clock_ticking_0"), 884, 952, -27, "the clock", 0.2, 0.05)
    put(cloth, 916, -28, "the card out of the pocket", dur=0.5, fout=0.2); hit(pop[0], 930, -30, "the card")
    hit(PX("cinematic_impact_2"), 953, -19, "$1.07", dur=2.0, fout=0.8, rev=0.35); hit(PX("gasp_5"), 958, -27, "gasp")
    hit(coin, 1013, -26, "seven cents", dur=1.0, fout=0.3)
    put(PX("heartbeat_1"), 966, -27, "heart", dur=2.0, fout=0.4)
    # ---- run, candy, math
    put(run_a, 1029, -24, "he runs to the register", dur=1.1, fout=0.3)
    put(L("sfx_inv", "court_sneakers.mp3"), 1062, -26, "he brakes", dur=0.3, fout=0.1)
    for i, f in enumerate((1068, 1078, 1088)):
        put(KM(f"impactPlate_light_00{i}.ogg"), f, -27, "a finger on a price tag", rate=1.3)
    put(PX("magic_sparkle_7"), 1097, -28, "the cheapest", dur=1.2, fout=0.4); hit(pop[1], 1134, -27, "99 cents")
    for f in (1140, 1148):
        put(KM("impactPlate_light_003.ogg"), f, -26, "he taps 99 cents", rate=1.35)
    hit(pop[2], 1177, -26, "$1.07 - $0.99"); hit(PX("ding_3"), 1199, -25, "8 cents left", dur=1.4, fout=0.5); hit(coin, 1203, -29, "8 cents")
    # ---- everything goes
    hit(PX("whoosh_3"), 1244, -27, "the car leaves the ground", dur=1.6, fout=0.4); hit(PX("whistle_1"), 1246, -30, "up it goes", dur=1.0, fout=0.3)
    put(KM("impactMetal_medium_001.ogg"), 1243, -24, "metal", rate=0.65)
    hit(pop[3], 1276, -24, "the watch pops off"); hit(PX("fast_whoosh_5"), 1279, -24, "the watch flies")
    hit(PX("boom_impact_4"), 1312, -27, "everything", dur=1.2, fout=0.5); hit(PX("lights_turning_off_3"), 1314, -28, "the lights of the dream go down", dur=1.2, fout=0.4)
    # ---- ten seconds
    hit(PX("cinematic_impact_7"), 1320, -22, "ten seconds", dur=1.8, fout=0.7, rev=0.3)
    loop(PX("clock_ticking_2"), 1322, 1479, -24, "ten seconds tick", 0.05, 0.01)
    loop(PX("heartbeat_1"), 1336, 1479, -28, "heart", 0.3, 0.01)
    put(KM("impactSoft_heavy_000.ogg"), SLAM, -16, "candy and card on the counter"); put(KM("impactWood_medium_001.ogg"), SLAM, -18, "the counter"); put(PX("papers_flying_2"), SLAM, -26, "the wrapper", dur=0.3, fout=0.1)
    put(L("sfx_space", "breath_hold_blowout.mp3", 0.0, 0.5), 1390, -29, "he holds his breath", dur=0.5, fout=0.2)
    put(cloth, 1428, -31, "the cashier looks up", dur=0.5, fout=0.2)
    rz = st(PX("riser_1")); rz = trim(rz)[:, -ns(1.7):]; put(rz, 1478 - 1.7 * 30, -27, "a riser into the silence", t=False, fin=0.3, fout=0.01)
    # (silence 1479-1530: two words) ---- the receipt
    hit(PX("card_payment_beep_6"), 1531, -28, "the card terminal", dur=0.6, fout=0.2)
    put(PX("receipt_printer_5"), 1538, -22, "the till and the receipt", dur=4.0, fout=0.5); put(PX("receipt_printer_0"), 1552, -28, "the receipt prints", dur=1.6, fout=0.4)
    loop(PX("supermarket_ambience_0"), 1536, 1654, -42, "the store", 0.4, 0.05)
    for f in (1606, 1624):
        hit(PX("heartbeat_5"), f, -21, "heart")
    hit(PX("cash_register_kaching_1"), 1639, -16, "ZERO", dur=1.8, fout=0.4); put(PX("magic_sparkle_1"), 1641, -23, "green light", dur=1.6, fout=0.6, rev=0.3)
    put(PX("slot_machine_win_0"), 1646, -28, "coins", dur=1.2, fout=0.5)
    # ---- everything comes back
    loop(PX("night_ambience_city_3"), 1654, TOTAL, -38, "night street", 0.05, 0.02)
    for i, o in enumerate((0, 1, 2, 4, 5, 3, -3)):
        f = max(1656, 1654 + 11 + o * 4)
        put(KM(f"impactSoft_heavy_00{i % 4}.ogg"), f, -23, "the loot lands", p=0.25 * (-1) ** i, rate=0.85 + 0.05 * i); put(KM(f"impactMetal_light_00{i % 4}.ogg"), f, -29, "the loot lands")
    hit(PX("body_fall_1"), 1665 + 8, -22, "the couch lands", dur=0.8, fout=0.3)
    put(PX("crowd_cheer_0"), 1656, -30, "joy", dur=2.4, fout=0.8); put(PX("man_laughing_4"), 1664, -29, "he laughs", dur=1.4, fout=0.4)
    put(PX("papers_flying_2"), 1722, -28, "he hugs the receipt", dur=0.5, fout=0.2)
    hit(PX("whoosh_2"), 1764, -27, "the camera finds the stranger", dur=1.4, fout=0.4)
    put(PX("money_counter_machine_6"), 1781, -30, "the card fills up again", dur=0.55, fout=0.15); put(PX("magic_sparkle_7"), 1786, -30, "the card shines", dur=0.4, fout=0.1)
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
    act = U.activity(v); s, bed = effects(); s = s * dbg(3.0); m = music(); m *= dbg(U.MUS - integrated(m))      # draft 3: the effects up front (owner: "not enough SFX")
    g, _ = U.auto_ride(m, v, act, s, bed, -20.0); m = m * g
    # the ride evens the scenes out; put the story's shape back: the spree on top, the race to midnight starting low and climbing
    OFF = dict(hook=-3.0, give=-3.0, house=-3.0, car=-2.0, watch=-2.0, nine=-2.5, store=-1.5, buy=-1.0, two=-1.0, shock=-7.0, run=-6.0, candy=-6.0, math=-5.0, lose=-4.0, ten=-2.5, eyes=-2.5, cashier=-2.5, zero=-1.5, joy=-1.5, loop=-2.0)      # draft 4 (owner: "the music is louder than the speaker")
    ks = sorted(SEG.items(), key=lambda kv: kv[1]) + [("", TOTAL)]; xs, ys = [], []
    for (k, a), (_, b) in zip(ks, ks[1:]):
        xs += [a / 30 + (0.3 if a else 0), b / 30 - 0.3]; ys += [OFF.get(k, 0.0)] * 2
    m = m * dbg(np.interp(np.arange(N) / SR, xs, ys))[None]
    write_wav(os.path.join(AUD, "music.wav"), m); write_wav(os.path.join(AUD, "sfx.wav"), s + bed)
    md, sd, bd = U.duck(m, act, 5.0, 6.0), U.duck(s, act, 2.0, 3.5), U.duck(bed, act, 2.0, 2.0)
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
