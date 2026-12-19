# What If 11 "Bank Vault": music + effects + mix. Music = our own sneaky "heist" band of What If 04 (music_ten.py: pizzicato bass, brushes, snaps, vibraphone; imported
# read-only) in a NEW score at 120 bpm (one beat = 15 frames = half a second, so the groove ticks with the vault's clock). Effects = our library + small synths, nothing paid.
#   python tools/audio/sound_vault.py   -> videos/11-bank-vault/audio/{music,sfx,mix}.wav, cues.txt (-14 LUFS, peak <= -1.2 dBTP)
import os
import sys
import numpy as np
import sound_usb as U
import music_ten as T
from dsp import SR, TAU, ns, tt, dbg, rng, lp, hp, bp, colored, ramp, fades, st, place, make_ir, convolve_st, integrated, momentary_max, true_peak, write_wav

VID = os.path.join(U.ROOT, "videos", "11-bank-vault")
AUD = os.path.join(VID, "audio")
TOTAL = 1480
N = ns(TOTAL / 30)
SEG = dict(hook=0, rule=142, go=250, bar=374, five=503, cash=652, stuff=702, penguin=770, ten=818, rip=852, count=926, dive=1012, win=1096, pouch=1142, gems=1254, shock=1298, funny=1352)
U.N, U.TOTAL, U.SEG, U.S = N, TOTAL, SEG, (lambda f: f / 30)
U.TARGET = dict(hook=6.0, go=6.0, penguin=6.0, ten=6.0, rip=6.0, count=6.0, dive=6.0, win=6.0, gems=7.0, shock=7.0, funny=8.5)
CUES = U.CUES
hz, bass, hat, kick, snap, rim, brush, vib, glock = T.hz, T.bass, T.hat, T.kick, T.snap, T.rim, T.brush, T.vib, T.glock


def music():
    r = rng(11)
    dry, wet = np.zeros((2, N)), np.zeros((2, N))

    def put(x, f, g=1.0, p=0.0, v=0.2):
        x = np.asarray(x, float)
        x = np.stack([x * min(1, 1 - p), x * min(1, 1 + p)]) if x.ndim == 1 else x
        if 0 <= f < TOTAL:
            place(dry, x, f / 30, g); place(wet, x, f / 30, g * v)

    chord = lambda ns_, f, g=0.3, dur=1.8: [put(vib(n, r, g, dur), f + 0.8 * i, 1.0, -0.2 + 0.13 * i, 0.5) for i, n in enumerate(ns_)]
    pad = lambda ns_, f0, f1, g, warm=900, att=0.3, rel=0.6: put(st(T.chord_pad(ns_, (f1 - f0) / 30, r, att=att, rel=rel, warm=warm)), f0, g, 0, 0.4)

    def groove(f0, f1, vel=1.0, kit=2, stabs=True, k0=0):
        """the riff in swung eighths (7.5 frames), bars of 60 frames from f0; kit 0 = hats only, 1 = + kick, 2 = + snaps and brushes, 3 = driving"""
        k = 0
        while f0 + 60 * k < f1:
            kind = T.ORDER[(k + k0) % 4]; rf = T.RIFF[kind]
            for i in range(8):
                f = f0 + 60 * k + 7.5 * i + (0.8 if i % 2 else 0)
                if f >= f1 - 2:
                    break
                if rf[i]:
                    put(bass(hz(rf[i]), r, (0.66 if i in (0, 3) else 0.52) * vel, mute=rf[(i + 1) % 8] is not None), f, 1.0, 0, 0.1)
                put(hat(r, (0.28 if i % 2 == 0 else 0.18) * vel), f, 1.0, 0.35, 0.1)
                if kit >= 3:
                    put(hat(r, 0.13 * vel), f + 3.75, 1.0, 0.4, 0.1)
                if kit and (i in (0, 4) or (kit >= 3 and i == 3)):
                    put(kick(r, 0.62 * vel), f, 1.0, 0, 0.05)
                if kit >= 2 and i in (2, 6):
                    put(brush(0.55 * vel, r, 0.2, swish=True), f - 1.5, 1.0, 0.1); put(snap(r, 0.36 * vel), f, 1.0, -0.3, 0.3)
            if stabs:
                for i, nts, p in {"A": [(3, ["F4", "A4", "C5", "E5"], 0.2)], "B": [(5, ["F4", "Bb4", "D5", "A5"], -0.2)]}.get(kind, [(1, ["D4", "F4", "A4", "C5"], 0.2), (5, ["C#4", "G4", "Bb4", "E5"], -0.2)]):
                    f = f0 + 60 * k + 7.5 * i + 0.8
                    if f < f1 - 4:
                        for n in nts:
                            put(vib(n, r, 0.2 * vel, 1.0, damp=0.26), f, 1.0, p, 0.4)
            k += 1

    low = lambda f, g=0.9, n="D2", d=1.4: (put(bass(hz(n), r, g, d), f), put(kick(r, 0.8 * g), f), put(st(bass(hz(n) / 2, r, 0.6 * g, d)), f))
    # hook: a hit, a muted pulse that builds under the question
    low(0)
    for i in range(1, 8):
        put(bass(hz("D2"), r, 0.36 + 0.03 * i, mute=True), 7.5 * i); put(hat(r, 0.14 + 0.015 * i), 7.5 * i, 1, 0.35)
    groove(66, 246, 0.85, 1, False)
    for j, n in enumerate(["A2", "Bb2", "B2", "C3", "C#3"]):
        put(bass(hz(n), r, 0.45 + 0.05 * j, mute=True), 228 + 4 * j)
    # GO: everything drives; stop-time under the million; he cannot stand up
    low(259, 1.0); groove(259, 462, 1.05, 3)
    low(466, 0.9, "F2"); chord(["F4", "A4", "C5", "F5"], 467, 0.3); [put(glock(hz(n), 0.22, r, 1.2), 470 + 2.5 * i, 1, -0.2 + 0.2 * i, 0.5) for i, n in enumerate(["A5", "C6", "F6"])]
    groove(499, 546, 0.9, 1, False)
    for i in range(6):                                           # he strains: a creeping half-step climb that falls back
        put(bass(hz(["D2", "Eb2", "E2", "F2", "E2", "D2"][i]), r, 0.5, mute=True), 550 + 7.5 * i)
    low(597, 0.9); groove(597, 654, 0.9, 2)
    chord(["E4", "G4", "B4", "D5"], 681, 0.3); chord(["F4", "A4", "C5", "E5"], 688, 0.26); pad(["A3", "E4", "G4"], 656, 704, 0.5)
    groove(702, 768, 1.1, 3)
    for i in range(5):                                           # the penguin: a waddling oom-pah, one note per step
        put(bass(hz("D2" if i % 2 == 0 else "A2"), r, 0.85, 0.22, mute=True), 773 + 9 * i, 1.1); put(rim(r, 0.4), 773 + 9 * i, 1, 0.3 * (-1) ** i); put(vib(["D5", "F5", "D5", "Ab5", "A5"][i], r, 0.24, 0.6, damp=0.12), 777.5 + 9 * i, 1, 0.2, 0.3)
    # ten seconds: the pulse doubles, a dark pad swells; it all stops on the rip
    low(818, 1.0)
    for i in range(1, 6):
        u = i / 6; put(kick(r, 0.5 + 0.3 * u), 818 + 7.5 * i); put(bass(hz("D2"), r, 0.5 + 0.25 * u, mute=True), 818 + 7.5 * i); put(rim(r, 0.12 + 0.2 * u, 2300), 821.7 + 7.5 * i, 1, 0.4)
    pad(["D2", "A2", "Eb3", "A3"], 818, 862, 0.8, 800, 0.8, 0.05)
    low(884, 1.0, "Bb1", 1.6); chord(["D4", "F#4", "Bb4", "D5"], 884, 0.26)
    for i in range(1, 5):
        put(kick(r, 0.6), 884 + 7.5 * i); put(bass(hz("Bb1"), r, 0.55, mute=True), 884 + 7.5 * i)
    # three, two: single hits; the dash; slow motion = pad and heart only
    low(929, 1.1, "D2", 1.6); low(961, 1.1, "Eb2", 1.4); pad(["D2", "A2", "D3"], 926, 1076, 0.6, 600, 0.3, 0.2)
    for i in range(8):
        put(kick(r, 0.4 + 0.05 * i), 980 + 3.75 * i); put(brush(0.2 + 0.05 * i, r, 0.12), 980 + 3.75 * i)
    pad(["A3", "E4", "G4", "C#5"], 1012, 1078, 0.7, 1500, 1.6, 0.1)
    # across: F major, a fanfare on the vibes, a happy bar of groove
    low(1078, 1.1, "F2"); chord(["F4", "A4", "C5", "F5", "A5"], 1078, 0.34, 2.4); pad(["F3", "A3", "C4"], 1078, 1142, 0.6, 1500, 0.05, 0.3)
    for i, (n, f) in enumerate([("C5", 1096), ("F5", 1099.75), ("A5", 1103.5), ("C6", 1108)]):
        put(vib(n, r, 0.34, 1.4), f, 1, 0.1 * i - 0.15, 0.5); put(glock(hz(n) * 2, 0.16, r, 1.0), f, 1, 0.2, 0.5)
    for i, n in enumerate(["F2", "A2", "C3", "D3", "C3", "A2"]):
        put(bass(hz(n), r, 0.62, 0.3), 1096 + 7.5 * i); put(snap(r, 0.35), 1103.5 + 15 * i if i < 3 else 1496, 1, -0.3, 0.3); put(hat(r, 0.22), 1096 + 7.5 * i, 1, 0.35)
    # the pouch: only the bass tiptoes; the stones: glass; forty million: "oh no"
    for i, n in enumerate(["D2", None, "F2", "G2", None, "Ab2", "G2", None, "F2", None, "D2"]):
        if n:
            put(bass(hz(n), r, 0.5, mute=True), 1147 + 7.5 * i); put(snap(r, 0.2), 1147 + 7.5 * i, 1, -0.3, 0.4)
    pad(["D3", "A3", "C4", "E4"], 1222, 1300, 0.6, 1300, 0.8, 0.4)
    for i, n in enumerate(["A5", "C6", "E6", "G6", "B6", "D7"]):
        put(glock(hz(n), 0.2, r, 1.8), 1228 + 3 * i, 1, -0.4 + 0.16 * i, 0.7); put(glock(hz(n), 0.14, r, 1.8), 1262 + 5 * i, 1, 0.4 - 0.16 * i, 0.7)
    low(1298, 1.0, "D2", 1.8)
    for j, n in enumerate(["A4", "Ab4", "G4", "F#4"]):
        put(vib(n, r, 0.36, 1.5), 1312 + 6 * j, 1, 0.15 - 0.1 * j, 0.5)
    put(bass(hz("D2"), r, 0.7, 1.4), 1338)
    # "Funny": silence, then the sneaky riff once more as the pouch goes back; a last button
    for i, n in enumerate(["D2", None, "F2", "G2", None, "Ab2", "G2", "F2"]):
        if n:
            put(bass(hz(n), r, 0.46, mute=True), 1385 + 7.5 * i); put(snap(r, 0.18), 1385 + 7.5 * i, 1, -0.3, 0.4)
    low(1450, 0.85, "D2", 1.4); chord(["D4", "F4", "A4", "C5", "E5"], 1450, 0.26, 1.6)
    m = dry + convolve_st(wet, make_ir(1.5, 5)) * 0.8
    end = ns((TOTAL - 9) / 30); m[:, end:] *= ramp(N - end)[::-1]
    return hp(m, 32)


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

    tone = lambda f, d, dec: np.sin(TAU * f * tt(d)) * np.exp(-tt(d) / dec)
    def beep(f, d=0.09):
        t = tt(d); return fades(np.sin(TAU * f * t) + 0.35 * np.sin(TAU * 2 * f * t) + 0.15 * np.sin(TAU * 3 * f * t), 0.003, 0.02)
    def buzzer(d, f=196):                                        # the vault's horn: two detuned buzzy tones
        t = tt(d); return lp(fades(np.sign(np.sin(TAU * f * t)) * 0.6 + np.sign(np.sin(TAU * f * 1.498 * t)) * 0.4, 0.004, 0.05), 2400)
    def whoosh(d, f0=400, f1=2400, k=0.8):
        n = ns(d); u = np.linspace(0, 1, n); x = r.standard_normal(n); return (bp(x, f0, f0 * 2.5) * (1 - u) + bp(x, f1 * 0.6, f1 * 1.6) * u) * np.sin(np.pi * u ** k) ** 2
    def rumble(d, f=44):
        t = tt(d); return (np.sin(TAU * f * t * (1 - 0.12 * t / d)) + 0.5 * lp(colored(len(t), r, 1.5), 180)) * np.exp(-t / (d * 0.35))
    def goldbar(pit=1.0, d=1.1):                                 # a heavy soft-metal bar on stone: a thud + short inharmonic ring
        t = tt(d); y = 0.9 * np.sin(TAU * 92 * pit * t) * np.exp(-t / 0.05) + 0.5 * lp(r.standard_normal(len(t)), 900) * np.exp(-t / 0.02)
        for f, a, q in ((612, .5, .16), (1180, .42, .24), (1893, .3, .2), (2740, .22, .13), (4120, .12, .08)):
            y = y + a * np.sin(TAU * f * pit * t + f) * np.exp(-t / q)
        return y
    def tear(d):                                                 # cloth ripping: accelerating crackle through a rising band
        n = ns(d); u = np.linspace(0, 1, n); g = (r.random(n) < 0.004 + 0.03 * u) * r.standard_normal(n) * 6; return (bp(g + 0.12 * r.standard_normal(n), 900, 7500)) * (0.4 + 0.6 * u)
    shimmer = lambda d=1.6: sum(a * np.pad(tone(f, d, 0.35), (ns(o), 0))[: ns(d)] for f, a, o in ((2093, 1, 0), (2637, .8, .05), (3136, .7, .1), (3951, .6, .16), (5274, .4, .22)))
    sneaker = lambda i: KM(f"footstep_concrete_00{i % 5}.ogg")

    # ---- the room
    loop(L("sfx_space", "lab60s_loop.mp3"), 0, TOTAL, -40, "the vault's air")
    loop(rumble(6.0, 50), 0, TOTAL, -46, "low steel hum")
    put(L("sfx_ten", "title_whoosh_hit.mp3"), 0, -21, "title hit", fout=0.3, dur=1.2)
    put(whoosh(1.5, 220, 1300), 4, -27, "the camera flies over the gold", t=False)
    put(KM("impactMetal_heavy_003.ogg"), 40, -23, "a vault lands on the title", rev=0.4)
    put(shimmer(), 78, -30, "gold glitters", rev=0.4, t=False)
    put(KR("cloth2.ogg"), 150, -29, "the guard raises a finger")
    put(whoosh(0.9, 500, 1500), 190, -32, "along the line", t=False); put(beep(880, 0.4), 200, -31, "the line lights up", rev=0.4, t=False)
    # ---- the clock: a tick for every second it loses; louder in the last ten
    secs = lambda a, b, s0, s1: [(a + (b - a) * (s0 - s - 0.5 + 0.5) / (s0 - s1), s) for s in range(s0 - 1, s1 - 1, -1)]
    for f, s in secs(259, 593, 60, 41) + secs(597, 818, 40, 11):
        put(beep(1250, 0.035), f, -37, f"clock {s}", t=False)
    for f, s in [(818, 10), (835, 9), (852, 8), (868, 7), (885, 6), (903, 5), (919, 4)]:
        put(beep(1480, 0.07), f, -27, f"clock {s}", rev=0.2, t=False)
    for f, g in ((929, -19), (961, -18), (1003, -20)):
        put(beep(1480, 0.16), f, g, "last seconds", rev=0.4, t=False); put(rumble(1.2, 46), f, g, "boom", t=False, fout=0.4)
    put(buzzer(0.5), 259, -19, "GO", rev=0.35, t=False)
    # ---- over the pouch, to the gold
    for i, f in enumerate((262, 268, 274, 280)):
        put(sneaker(i), f, -25, "sneakers")
    put(whoosh(0.55, 500, 2000), 283, -22, "the leap", t=False); put(KR("cloth3.ogg"), 285, -28, "hoodie")
    put(sneaker(1), 305, -20, "landing", rev=0.2); put(KM("impactSoft_medium_001.ogg"), 305, -23, "landing")
    for i, f in enumerate((313, 322, 332, 342)):
        put(sneaker(i + 2), f, -24, "sneakers")
    put(L("sfx_inv", "court_sneakers.mp3"), 350, -25, "he brakes", dur=0.35, fout=0.1); put(shimmer(1.2), 354, -29, "the gold", rev=0.4, t=False)
    put(KM("impactMetal_medium_001.ogg"), 386, -24, "hands on the bar"); put(bp(colored(ns(0.5), r, 0.5), 400, 2600) * np.hanning(ns(0.5)), 392, -27, "the bar scrapes off", t=False)
    put(goldbar(0.9), 401, -20, "27 LB", rev=0.3, t=False); put(rumble(0.9, 50), 401, -20, "27 LB", t=False, fout=0.3)
    put(L("sfx_inv", "cash_register.mp3"), 464, -21, "a million", dur=1.1, fout=0.3)
    # ---- five bars
    put(goldbar(1.05), 518, -17, "the fifth bar", rev=0.2, t=False)
    put(KR("creak2.ogg"), 549, -25, "he strains"); put(KR("creak1.ogg"), 566, -26, "he strains"); put(L("sfx_space", "breath_hold_blowout.mp3"), 574, -27, "he gives up", dur=0.7, fout=0.2)
    put(L("sfx_ten", "title_whoosh_hit.mp3"), 597, -24, "40 seconds", dur=0.8, fout=0.3)
    for i, f in enumerate((649, 652, 656)):
        put(goldbar((0.95, 1.06, 0.88)[i]), f, (-17, -18, -18)[i], "a bar hits the floor", rev=0.35, p=(0.2, -0.3, 0.05)[i], t=False)
    put(shimmer(1.3), 681, -30, "the cash", rev=0.4, t=False); put(whoosh(0.3, 600, 1800), 664, -31, "his head turns", t=False)
    # ---- stuffing
    for i in range(12):
        put(L("sfx_inv", "banknotes_rustle.mp3", 0.1 * (i % 4)), 704 + 4.5 * i, -25 - (i % 2) * 2, "bundles into the hoodie / pants", dur=0.22, fout=0.06, p=0.3 * (-1) ** i)
        if i % 3 == 0:
            put(KR(f"cloth{1 + (i // 3) % 4}.ogg"), 705 + 4.5 * i, -27, "cloth")
    put(L("sfx_hole", "rubber_stretch.mp3"), 720, -27, "the hoodie swells", dur=1.2, fout=0.3)
    # ---- the penguin: period 18 frames, two steps
    for i in range(9):
        f = 772 + 9 * i
        put(KM(f"impactSoft_medium_00{i % 5}.ogg"), f, -22, "a heavy waddle"); put(L("sfx_hole", "rubber_boing.mp3"), f, -29, "squeak", dur=0.16, fout=0.06, rate=1.5 if i % 2 else 1.25); put(L("sfx_inv", "banknotes_rustle.mp3", 0.1 * (i % 5)), f + 3, -31, "bundles rub", dur=0.2, fout=0.06)
    put(KM("impactMetal_heavy_000.ogg"), 818, -20, "10 SECONDS", rev=0.35); loop(L("sfx_space", "airlock_alarm.mp3"), 818, 1084, -33, "alarm", 0.1, 0.05)
    # ---- the rip
    put(L("sfx_hole", "rubber_stretch.mp3"), 850, -23, "the seam gives", dur=0.5, fout=0.05)
    put(tear(0.42), 862, -14, "RIP", rev=0.15, t=False, fout=0.05); put(KM("impactSoft_heavy_002.ogg"), 866, -18, "pop")
    put(L("sfx_luck", "case_cash_spill.mp3"), 870, -19, "money everywhere", dur=2.2, fout=0.6, rev=0.15); put(whoosh(0.9, 400, 2600), 880, -20, "the burst", t=False)
    for i, f in enumerate((886, 892, 897, 902, 908, 914)):
        put(L("sfx_ten", "cash_bag_thuds.mp3", 0.0, 0.5), f, -25, "bundles on the floor", dur=0.25, fout=0.08, p=0.3 * (-1) ** i)
    loop(L("sfx_inv", "banknotes_rustle.mp3"), 890, 1010, -34, "bills flutter", 0.2, 0.3)
    # ---- drop, dash, dive
    put(KR("cloth1.ogg"), 978, -25, "he lets go")
    put(goldbar(0.92), 993, -16, "the bar he drops", rev=0.3, t=False)
    for i, f in enumerate((986, 990, 994)):
        put(L("sfx_ten", "cash_bag_thuds.mp3", 0.0, 0.5), f, -24, "bundles", dur=0.25, fout=0.08)
    for i, f in enumerate((996, 1004)):
        put(sneaker(i), f, -21, "dash")
    put(whoosh(1.6, 180, 900), 1012, -20, "slow-motion dive", rev=0.3, t=False)
    h = lp(L("sfx_space", "heartbeat_inside.mp3", 0.15, 0.9), 900)
    for f in (1016, 1038, 1058):
        put(h, f, -20, "heart", t=False)
    put(KM("impactSoft_heavy_001.ogg"), 1065, -17, "he lands"); put(bp(colored(ns(0.9), r, 0.4), 300, 3000) * np.linspace(1, 0, ns(0.9)) ** 1.5, 1066, -22, "he slides", t=False)
    put(beep(1318, 0.5), 1077, -20, "it crosses", rev=0.5, t=False); put(shimmer(1.5), 1078, -22, "it crosses", rev=0.5, t=False)
    put(buzzer(0.8, 165), 1086, -20, "zero", rev=0.4, t=False)
    put(L("sfx_inv", "cash_register.mp3"), 1099, -21, "millionaire", dur=1.1, fout=0.3); put(L("sfx_sleep", "man_laugh.mp3"), 1117, -29, "he laughs", dur=0.9, fout=0.3)
    # ---- the guard
    for i, f in enumerate((1144, 1155)):
        put(KM(f"footstep_concrete_00{i + 2}.ogg"), f, -22, "the guard's shoes", rev=0.3, rate=0.85)
    put(KR("handleSmallLeather.ogg"), 1178, -23, "he picks it up"); put(L("sfx_luck", "coin_clink.mp3"), 1181, -31, "something clinks", dur=0.4, fout=0.2, rev=0.3)
    put(KR("clothBelt.ogg"), 1221, -24, "the cord opens"); put(L("sfx_space", "ice_shimmer.mp3"), 1226, -27, "light on his face", dur=1.0, fout=0.4, rev=0.3)
    put(L("sfx_luck", "coin_magic_shimmer.mp3"), 1256, -22, "diamonds", dur=1.5, fout=0.5, rev=0.3)
    put(L("sfx_inv", "cash_register.mp3"), 1297, -25, "forty million", dur=1.1, fout=0.3); put(rumble(1.4, 42), 1298, -19, "low hit", t=False, fout=0.5)
    put(L("sfx_inv", "nervous_gulp.mp3"), 1324, -27, "gulp", dur=0.5, fout=0.1); put(goldbar(0.95), 1344, -17, "his bar hits the floor", rev=0.45, t=False)
    # ---- back in its place
    put(KR("cloth4.ogg"), 1405, -30, "the guard's sleeve"); put(whoosh(0.35, 400, 1200), 1420, -31, "it drops", t=False)
    put(KM("impactSoft_medium_002.ogg"), 1431, -20, "the pouch lands", rev=0.2); put(L("sfx_luck", "coin_clink.mp3"), 1431, -27, "stones inside", dur=0.4, fout=0.2, rev=0.3)
    put(beep(1250, 0.12), 1414, -25, "the clock resets to 1:00", rev=0.3, t=False)
    sfx = buf + convolve_st(wet, make_ir(1.7, 21)) * 0.8
    cut = ns((TOTAL - 8) / 30)
    for x in (sfx, bed):
        x[:, cut:] *= ramp(N - cut)[::-1]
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
    write_wav(os.path.join(AUD, "music.wav"), m); write_wav(os.path.join(AUD, "sfx.wav"), s + bed)
    md, sd, bd = U.duck(m, act, 2.5, 4.5), U.duck(s, act, 1.5, 4.0), U.duck(bed, act, 2.0, 2.0)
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
