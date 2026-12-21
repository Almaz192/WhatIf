# What If 11 "Bank Vault": music + effects + mix. Music = a library track (Generations/assets/music/50s_mix_jazz1.mp3, double bass, drums, an ironic tune), laid so that its OWN
# last chord ends the video; it ducks behind a low-pass in the dive and while the guard picks up the pouch. Effects = recordings only (no synthesised notes, BUILD_RULES 6).
#   python tools/audio/sound_vault.py   -> videos/11-bank-vault/audio/{music,sfx,mix}.wav, cues.txt (-14 LUFS, peak <= -1.2 dBTP)
import os
import sys
import numpy as np
import sound_usb as U
from dsp import SR, TAU, ns, tt, dbg, rng, lp, hp, bp, colored, ramp, fades, st, place, make_ir, convolve_st, integrated, momentary_max, true_peak, write_wav

VID = os.path.join(U.ROOT, "videos", "11-bank-vault")
AUD = os.path.join(VID, "audio")
TOTAL = 1480
N = ns(TOTAL / 30)
SEG = dict(hook=0, rule=142, go=250, bar=374, five=503, cash=652, stuff=702, penguin=770, ten=818, rip=852, count=926, dive=1012, win=1096, pouch=1142, gems=1254, shock=1298, funny=1352)
U.N, U.TOTAL, U.SEG, U.S = N, TOTAL, SEG, (lambda f: f / 30)
U.TARGET = {k: 11.0 for k in SEG}      # owner 2026-12-21: the music is a background, well under the voice and the effects
CUES = U.CUES


GEN = os.path.join(os.path.dirname(U.ROOT), "Generations", "assets")
VAR = os.environ.get("MUSIC", "funkloop")    # which track: funkloop | protofunk | cfunk | jazz (draft 2)
LIB = os.path.join(os.path.dirname(U.ROOT), "WhatIf", "videos", "11-bank-vault", "audio", "lib")   # Kevin MacLeod (incompetech.com), CC BY 4.0
TRACKS = dict(funkloop=os.path.join(LIB, "funk_game_loop.mp3"), protofunk=os.path.join(LIB, "protofunk.mp3"),
              cfunk=os.path.join(LIB, "c_funk.mp3"), jazz=os.path.join(GEN, "music", "50s_mix_jazz1.mp3"))
TRACK, LAST = TRACKS[VAR], 1446      # LAST: the frame the track's last attack lands on


def music():
    """owner 2026-12-21: funk, and only as a BACKGROUND - the level is set later by auto_ride (well under the voice and the effects)"""
    x = st(U.load(TRACK)); h = ns(0.02)
    e = np.array([np.sqrt((x[:, i:i + h] ** 2).mean()) for i in range(0, x.shape[1] - h, h)]); t = len(e) * 0.02
    tail = int((t - 8) / 0.02); loud = np.where(e > e.max() * 0.12)[0][-1]      # the last attack before the track dies away
    k = max(range(max(min(tail, loud - 50), loud - 200), loud), key=lambda i: e[i + 2:i + 8].mean() - e[max(0, i - 6):i].mean()); print(f"track {t:.1f} s, last attack {k * 0.02:.2f} s, sounds until {loud * 0.02:.2f} s")
    a = ns(k * 0.02) - ns(LAST / 30)
    if a < 0:                                    # a short loop: lay a second copy in front, joined on the loop point
        x = np.concatenate([x, x], 1); a += x.shape[1] // 2
    y = x[:, a:a + N]; y = np.pad(y, ((0, 0), (0, N - y.shape[1])))
    f = np.arange(N) / SR * 30; low = lp(y, 600)
    w = np.interp(f, [0, 250, 259, 1010, 1018, 1058, 1064, 1142, 1156, 1246, 1254, TOTAL], [0.9, 0.9, 0, 0, 1, 1, 0, 0, 0.9, 0.9, 0, 0])      # 1 = heard "through the wall": until GO, the dive, the pouch
    g = np.interp(f, [0, 8, 250, 259, TOTAL], [-60, -2, -2, 0, 0])
    return fades((y * (1 - w) + low * 1.5 * w) * dbg(g), 0.02, 0.1)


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

    # ---- the room
    loop(L("sfx_space", "lab60s_loop.mp3"), 0, TOTAL, -40, "the vault's air", 0.02, 0.02)
    put(L("sfx_ten", "title_whoosh_hit.mp3"), 0, -21, "title hit", fout=0.3, dur=1.2)
    put(NA("A_02_whoosh"), 6, -28, "the camera flies over the gold", rate=0.6)
    put(KM("impactMetal_heavy_003.ogg"), 17, -24, "60 SECONDS", rev=0.4); put(KM("impactMetal_heavy_000.ogg"), 53, -22, "IN A BANK VAULT", rev=0.5, rate=0.75)
    put(KR("handleCoins.ogg"), 78, -29, "gold", rev=0.3)
    put(KR("cloth2.ogg"), 148, -28, "the guard raises a finger"); put(L("sfx_sleep", "car_keys_jingle.mp3"), 152, -33, "his keys", dur=0.5, fout=0.2)
    put(NA("A_02_whoosh"), 188, -32, "down to the line"); put(sneaker(3), 194, -28, "his toes creep up"); put(sneaker(1), 219, -28, "and a bit more")
    for i, f in enumerate((203, 215)):
        put(KM(f"footstep_wood_00{i}.ogg"), f, -24, "the guard taps the line", rate=0.9)
    # ---- the clock: one real tick for every second it loses; louder in the last ten
    secs = lambda a, b, s0, s1: [(a + (b - a) * (s0 - s) / (s0 - s1), s) for s in range(s0 - 1, s1 - 1, -1)]
    for f, s in secs(259, 593, 60, 41) + secs(630, 816, 39, 11):
        put(tick, f, -31, f"clock {s}", t=False)
    for f, s in [(818, 10), (850, 9), (863, 8), (876, 7), (889, 6), (903, 5), (916, 4)]:
        put(tick, f, -23, f"clock {s}", rev=0.25, t=False, rate=0.85); put(KR("metalClick.ogg"), f, -29, f"clock {s}")
    for f, g in ((926, -22), (957, -22), (1003, -21)):
        put(tick, f, g - 2, "last seconds", rev=0.5, t=False, rate=0.7); boom(f, g, "last seconds")
    put(horn, 259, -20, "GO", rev=0.2, dur=0.55, fout=0.12)
    # ---- over the pouch, to the gold
    for i, f in enumerate((262, 268, 274, 280)):
        put(sneaker(i), f, -24, "sneakers")
    put(NA("A_02_whoosh"), 282, -22, "the leap"); put(KR("cloth3.ogg"), 285, -27, "hoodie")
    put(sneaker(1), 305, -20, "landing", rev=0.2); put(KM("impactSoft_medium_001.ogg"), 305, -22, "landing")
    for i, f in enumerate((313, 322, 332, 342)):
        put(sneaker(i + 2), f, -24, "sneakers")
    put(L("sfx_inv", "court_sneakers.mp3"), 350, -25, "he brakes", dur=0.35, fout=0.1)
    put(KM("impactMetal_medium_001.ogg"), 386, -24, "hands on the bar"); put(KM("impactMetal_light_002.ogg"), 393, -25, "the bar comes off the pile", rate=0.7)
    boom(401, -19, "27 LB"); put(KR("cloth1.ogg"), 404, -27, "it pulls his arms down")
    put(L("sfx_inv", "cash_register.mp3"), 464, -21, "a million", dur=1.1, fout=0.3)
    # ---- five bars: every one lands on the stack
    for i, f in enumerate((509, 519, 530)):
        put(KM(f"impactMetal_medium_00{i}.ogg"), f, -17 + i, "a bar lands on the stack", rev=0.15, rate=0.9 - 0.05 * i); put(KM(f"impactSoft_medium_00{i}.ogg"), f + 1, -23, "his knees give")
    put(KR("creak2.ogg"), 549, -24, "he strains"); put(KR("creak1.ogg"), 566, -25, "he strains"); put(L("sfx_space", "breath_hold_blowout.mp3"), 574, -26, "he gives up", dur=0.7, fout=0.2)
    for f in (553, 560, 567):
        put(KM("impactMetal_light_001.ogg"), f, -29, "the stack rattles")
    put(L("sfx_ten", "title_whoosh_hit.mp3"), 597, -23, "40 seconds", dur=0.8, fout=0.3)
    for i, f in enumerate((649, 652, 656)):
        bar(f, (-17, -18, -18)[i], "a bar hits the floor", (0.95, 1.06, 0.88)[i], (0.2, -0.3, 0.05)[i])
    put(KR("cloth2.ogg"), 664, -29, "his head turns"); put(L("sfx_inv", "banknotes_rustle.mp3"), 681, -26, "the cash", dur=0.5, fout=0.2)
    # ---- stuffing: a hand on the pile, a hand at the clothes, every 5.5 frames
    for i in range(12):
        f = 704 + 5.5 * i
        put(NA("A_05_paper") if i % 2 else L("sfx_inv", "banknotes_rustle.mp3", 0.1 * (i % 4)), f, -24 - (i % 2) * 2, "bundles into the hoodie / pants", dur=0.24, fout=0.06, p=0.3 * (-1) ** i)
        if i % 3 == 0:
            put(KR(f"cloth{1 + (i // 3) % 4}.ogg"), f + 1, -26, "cloth")
    put(L("sfx_hole", "rubber_stretch.mp3"), 720, -27, "the hoodie swells", dur=1.2, fout=0.3)
    # ---- the penguin: period 18 frames, two steps; bundles fall out
    for i in range(9):
        f = 772 + 9 * i
        put(KM(f"impactSoft_medium_00{i % 5}.ogg"), f, -21, "a heavy waddle"); put(L("sfx_hole", "rubber_boing.mp3"), f, -30, "squeak", dur=0.16, fout=0.06, rate=1.5 if i % 2 else 1.25); put(L("sfx_inv", "banknotes_rustle.mp3", 0.1 * (i % 5)), f + 3, -30, "bundles rub", dur=0.2, fout=0.06)
    for i, f in enumerate((788, 797, 806, 815)):
        put(L("sfx_ten", "cash_bag_thuds.mp3", 0.0, 0.5), f, -27, "a lost bundle", dur=0.22, fout=0.08, p=0.3 * (-1) ** i)
    put(KM("impactMetal_heavy_000.ogg"), 818, -20, "10 SECONDS", rev=0.35); loop(blip, 818, 1084, -32, "alarm", 0.1, 0.05)
    # ---- the rip
    put(L("sfx_hole", "rubber_stretch.mp3"), 850, -23, "the seam gives", dur=0.5, fout=0.05)
    put(L("sfx_sleep", "calendar_tear.mp3"), 862, -14, "RIP", rev=0.15, dur=0.6, fout=0.1, rate=0.85); put(KR("cloth4.ogg"), 862, -18, "RIP"); put(KM("impactSoft_heavy_002.ogg"), 866, -18, "pop")
    put(L("sfx_luck", "case_cash_spill.mp3"), 870, -19, "money everywhere", dur=2.2, fout=0.6, rev=0.15); put(NA("A_02_whoosh"), 876, -20, "the burst", rate=0.8)
    for i, f in enumerate((886, 892, 897, 902, 908, 914)):
        put(L("sfx_ten", "cash_bag_thuds.mp3", 0.0, 0.5), f, -25, "bundles on the floor", dur=0.25, fout=0.08, p=0.3 * (-1) ** i)
    loop(L("sfx_inv", "banknotes_rustle.mp3"), 890, 1010, -34, "bills flutter", 0.2, 0.3)
    put(KR("cloth2.ogg"), 957, -28, "one finger down")
    # ---- drop, dash, dive
    put(KR("cloth1.ogg"), 978, -25, "he lets go")
    bar(993, -16, "the bar he drops", 0.95)
    for i, f in enumerate((986, 990, 994)):
        put(L("sfx_ten", "cash_bag_thuds.mp3", 0.0, 0.5), f, -24, "bundles", dur=0.25, fout=0.08)
    for i, f in enumerate((996, 1004)):
        put(sneaker(i), f, -21, "dash")
    put(NA("A_02_whoosh"), 1012, -19, "slow-motion dive", rev=0.3, rate=0.45)
    h = lp(L("sfx_space", "heartbeat_inside.mp3", 0.15, 0.9), 900)
    for f in (1016, 1038, 1058):
        put(h, f, -19, "heart", t=False)
    put(KM("impactSoft_heavy_001.ogg"), 1065, -16, "he lands"); put(KR("cloth1.ogg"), 1067, -20, "he slides", rate=0.6); put(KM("impactMetal_light_003.ogg"), 1066, -20, "the bar on the floor", rate=0.8)
    put(NA("A_08_success"), 1078, -22, "it crosses", dur=1.2, fout=0.4)
    put(horn, 1087, -21, "zero", rev=0.25, dur=0.7, fout=0.2)
    put(L("sfx_inv", "cash_register.mp3"), 1099, -21, "millionaire", dur=1.1, fout=0.3); put(NA("A_03_pop"), 1118, -28, "he kisses the bar"); put(L("sfx_sleep", "man_laugh.mp3"), 1126, -28, "he laughs", dur=0.8, fout=0.3)
    # ---- the guard
    for i, f in enumerate((1144, 1155)):
        put(KM(f"footstep_concrete_00{i + 2}.ogg"), f, -22, "the guard's shoes", rev=0.3, rate=0.85)
    put(L("sfx_sleep", "car_keys_jingle.mp3"), 1146, -29, "his keys", dur=0.8, fout=0.3)
    for i, f in enumerate((1159, 1176)):
        put(sneaker(i), f, -28, "he hops behind him")
    put(KR("handleSmallLeather.ogg"), 1178, -22, "he picks it up"); put(L("sfx_luck", "coin_clink.mp3"), 1181, -30, "something clinks", dur=0.4, fout=0.2, rev=0.3)
    put(KR("clothBelt.ogg"), 1221, -23, "the cord opens"); put(L("sfx_space", "ice_shimmer.mp3"), 1226, -27, "light on his face", dur=1.0, fout=0.4, rev=0.3)
    put(L("sfx_luck", "coin_magic_shimmer.mp3"), 1256, -22, "diamonds", dur=1.5, fout=0.5, rev=0.3); put(KM("impactGlass_light_001.ogg"), 1262, -30, "stones", rev=0.3)
    put(L("sfx_inv", "cash_register.mp3"), 1322, -25, "forty million", dur=1.1, fout=0.3); boom(1294, -23, "low hit")
    put(L("sfx_inv", "nervous_gulp.mp3"), 1324, -26, "gulp", dur=0.5, fout=0.1); bar(1344, -17, "his bar hits the floor", 0.95)
    # ---- back in its place, the next one walks in
    for i, f in enumerate((1405, 1413, 1421, 1429)):
        put(sneaker(i + 1), f, -26, "the next one walks in", rev=0.3)
    put(KR("cloth4.ogg"), 1410, -28, "the loser throws up his hand")
    put(KR("metalClick.ogg"), 1424, -22, "the clock resets to 1:00", rev=0.3)
    put(KM("impactSoft_medium_002.ogg"), 1431, -20, "the pouch lands", rev=0.2); put(L("sfx_luck", "coin_clink.mp3"), 1431, -27, "stones inside", dur=0.4, fout=0.2, rev=0.3)
    put(NA("A_02_whoosh"), 1434, -30, "the camera pulls back over the gold", rate=0.6)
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
    g, _ = U.auto_ride(m, v, act, s, bed, -25.0); m = m * g
    write_wav(os.path.join(AUD, f"music_{VAR}.wav"), m); write_wav(os.path.join(AUD, "sfx.wav"), s + bed)
    md, sd, bd = U.duck(m, act, 2.5, 4.5), U.duck(s, act, 1.5, 4.0), U.duck(bed, act, 2.0, 2.0)
    mix = st(v) + md + sd + bd; mix *= dbg(-14.0 - integrated(mix))
    for _ in range(3):
        mix = mix * dbg(-14.0 - integrated(U.limiter(mix, -1.3)))
    y = U.limiter(mix, -1.3); write_wav(os.path.join(AUD, f"mix_{VAR}.wav"), y)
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
