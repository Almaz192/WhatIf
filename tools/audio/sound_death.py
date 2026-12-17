# What If 10 "Faked Death": music + effects + mix. Reuses sound_usb.py (put / loop style, ducking, limiter) and music_usb3.py (the user's track "The Heist",
# made dark) with its own cut list. No paid generations; effects = our library + synths. Picture frames (30 fps) = EV, read from the agents' reports.
#   python tools/audio/sound_death.py   -> videos/10-faked-death/audio/{music,sfx,mix}.wav, cues.txt (-14 LUFS, peak <= -1.2 dBTP)
import glob
import os
import sys
import numpy as np
from scipy import signal
import music_usb3 as M
import sound_usb as U
from dsp import SR, TAU, ns, tt, dbg, rng, lp, hp, bp, colored, ramp, fades, st, place, make_ir, convolve_st, integrated, momentary_max, true_peak, write_wav

VID = os.path.join(U.ROOT, "videos", "10-faked-death")
AUD = os.path.join(VID, "audio")
SRC = os.path.join(U.ROOT, "videos", "09-bitcoin-usb", "audio", "music_src")
GVID = os.path.join(U.GEN, "videos")
GHE = os.path.join(os.path.dirname(U.ROOT), "GlitchHistory", "assets", "sfx", "elevenlabs")
TOTAL = 2196
N = ns(TOTAL / 30)
SEG = dict(hook=0, rich=123, coffee=296, car=441, cop=612, three=750, river=993, motel=1134, day2=1222, day5=1292, day9=1351, text2=1413, nothim=1531, replay=1567, walks=1676, twist=1768,
           night=1861, phone=1952, door=2036, cups=2100, s16=2143)
U.N, U.TOTAL, U.SEG, U.S = N, TOTAL, SEG, (lambda f: f / 30)
EV = dict(splash=12, splash2=21, under1=95, cup1=400, cup2=406, slide=421, backdoor=468, doorshut=515, cash=541, wallet=626, code=731, keys=[756, 763, 770, 777], ok=778, gate=782, kb=[800, 806], kp=[846, 852],
          kf=[920, 926], sink=998, under=1048, send=1119, done=1122, safe=1276, watch=1309, bills=1338, knock=1401, buzz=1421, fifty=1459, brother=1484, opened=1527, press=1592, rewind=1623, stop=1640,
          walkin=1680, cupout=1776, hand=1797, chair=1799, sip=1842, sign=1914, light=1973, grab=1980, turn=2006, door=2036, put1=2107, put2=2129)
E = EV
# ================================================================ MUSIC: the track's own bars, cut on the story beats (video s, source s, dB)
B = 2.4 / M.DRATE
M.DK = [(0.0, 72.198, 1.5), (4.10, 4.373, -2.0), (4.10 + 2 * B, 9.173, -1.0), (14.70, 57.18, 2.0), (20.40, 59.58, 1.0), (25.0, 63.798 + (3 * B - 8.1) * M.DRATE, 3.0), (33.10, 72.198, 1.0),
        (37.87, 57.18, 0.5), (40.73, 4.373, 1.5), (43.07, 76.998, 0.5), (45.03, 81.798, 1.5), (52.23, 59.58, 1.0), (62.03, 96.198, 1.0), (67.87, 72.198, 1.0), (71.40, 4.973, 1.0)]
M.DRONE = [(0, 0), (4, -6), (14.6, -6), (16, 1), (25, 0), (33, -2), (37.5, 1), (41, -1), (46, 3), (50, 5), (51.3, -2), (55.5, 2), (58.8, 5), (59.6, -14), (61.3, -14), (61.6, 3), (65.4, 5), (66.9, 1), (70, 2), (72.4, -2), (73.2, -20)]
M.HOLES = [(19.2, 19.75, 20.35, 20.45), (36.7, 37.2, 37.87, 38.2), (50.2, 50.75, 52.23, 52.6), (55.3, 56.0, 62.0, 62.05), (65.2, 65.7, 67.86, 67.9), (70.7, 71.3, 99.0, 99.1)]
M.NOTES = [(19.83, -19.0), (37.40, -17.5), (51.30, -15.5), (61.40, -14.0), (66.90, -15.0), (71.42, -14.5)]
TARGET = dict(hook=5.0, three=7.0, river=6.0, day9=6.5, text2=6.5, twist=9.0, night=6.5, cups=6.5)
U.TARGET = TARGET
CUES = U.CUES


def effects():
    r = rng(10)
    buf, wet, bed = np.zeros((2, N)), np.zeros((2, N)), np.zeros((2, N))
    load, trim = U.load, U.trim
    L = lambda d, n, *a, **k: load(os.path.join(U.AS, d, n), *a, **k)
    KM = lambda n: load(os.path.join(U.GH, "impact-sounds", n))
    KR = lambda n: load(os.path.join(U.GH, "rpg-audio", n))
    GX = lambda n, *a, **k: load(sorted(glob.glob(os.path.join(GVID, "*", "audio", n)))[0], *a, **k)

    def put(x, f, lufs, name, rev=0.0, p=0.0, fin=0.002, fout=0.04, dur=None, t=True):
        x = st(np.asarray(x, float))
        x = trim(x) if t else x
        x = x[:, : ns(dur)] if dur else x
        x = fades(x, fin, min(fout, x.shape[1] / SR * 0.5))
        x = x * dbg(lufs - momentary_max(np.pad(x, ((0, 0), (ns(0.2), ns(0.4))))))
        if p:
            x = np.stack([x[0] * min(1, 1 - p), x[1] * min(1, 1 + p)])
        place(buf, x, f / 30)
        if rev:
            place(wet, x, f / 30, rev)
        CUES.append((f, name, lufs))

    def loop(x, f0, f1, lufs, name, fin=0.08, fout=0.08):
        n, xf = ns((f1 - f0) / 30), ns(0.4)
        x = st(np.asarray(x, float)); y = x.copy()
        while y.shape[1] < n:
            k = min(xf, x.shape[1] // 3); u = np.sqrt(ramp(k))
            y = np.concatenate([y[:, :-k], y[:, -k:] * u[::-1] + x[:, :k] * u, x[:, k:]], axis=1)
        y = fades(y[:, :n], fin, fout)
        place(bed, y * dbg(lufs - integrated(y)), f0 / 30)
        CUES.append((f0, f"bed: {name} to {f1}", lufs))

    tone = lambda f, d, dec: np.sin(TAU * f * tt(d)) * np.exp(-tt(d) / dec)
    beep = lambda f: fades(st(np.sin(TAU * f * tt(0.09)) + 0.3 * np.sin(TAU * 2 * f * tt(0.09))), 0.004, 0.02)
    ding = lambda f, d=0.9: sum(g * tone(f * m, d, 0.3 / m ** 0.5) for m, g in ((1, 1), (2.01, 0.35), (3.02, 0.12)))

    def whoosh(d, f0=400, f1=2400, k=0.8):
        n = ns(d); u = np.linspace(0, 1, n); x = r.standard_normal(n)
        return (bp(x, f0, f0 * 2.5) * (1 - u) + bp(x, f1 * 0.6, f1 * 1.6) * u) * np.sin(np.pi * u ** k) ** 2

    def rumble(d, f=44):
        t = tt(d)
        return (np.sin(TAU * f * t * (1 - 0.12 * t / d)) + 0.5 * lp(colored(len(t), r, 1.5), 180)) * np.exp(-t / (d * 0.35))

    def water(d, dec):                                           # a heavy body of water: noise that darkens as it falls back
        t = tt(d); x = r.standard_normal((2, len(t)))
        return np.stack([bp(c, 250, 5200) * np.exp(-t / dec) + 1.4 * lp(c, 420) * np.exp(-t / (dec * 1.8)) for c in x]) * np.clip(t / 0.02, 0, 1)

    def bubbles(d, n):
        y = np.zeros(ns(d))
        for _ in range(n):
            a = r.uniform(0, d - 0.2); f = r.uniform(180, 620); t = tt(0.12)
            y[ns(a): ns(a) + len(t)] += np.sin(TAU * (f * t + f * 2.2 * t ** 2)) * np.exp(-t / 0.03) * r.uniform(0.3, 1)
        return lp(y, 1500)

    # ---- ambiences
    loop(L("sfx_luck", "amb_wet_night_street.mp3"), 0, 123, -36, "wet night at the dock")
    loop(L("sfx_last", "city_morning_birds_loop.mp3"), 123, 217, -35, "morning birds at home")
    loop(GX("_el_amb_office.wav"), 217, 441, -38, "office by day")
    loop(rumble(6.0, 52) + 0.0, 441, 750, -42, "parked car, distant rumble")
    loop(L("sfx_luck", "amb_wet_night_street.mp3"), 441, 750, -43, "night outside the car")
    loop(L("sfx_inv", "amb_dusk_crickets.mp3"), 750, 993, -38, "evening at the gate")
    loop(L("sfx_luck", "amb_wet_night_street.mp3"), 993, 1134, -36, "wet night at the dock")
    loop(L("sfx_ten", "motel_room_loop.mp3"), 1134, 1222, -37, "motel room")
    loop(L("sfx_inv", "apartment_tone_loop.mp3"), 1222, 1292, -40, "dark study")
    loop(L("sfx_sleep", "clock_tick_loop.mp3"), 1292, 1351, -36, "pawn shop clocks")
    loop(L("sfx_inv", "amb_dusk_crickets.mp3"), 1351, 1567, -39, "night at his door")
    loop(L("sfx_ten", "motel_room_loop.mp3"), 1567, 1676, -37, "motel room")
    loop(GX("_el_amb_office.wav"), 1676, E["chair"], -37, "office, 8 am", fout=0.5)
    loop(L("sfx_sleep", "clock_tick_loop.mp3"), 1676, E["chair"], -33, "office clock", fout=0.5)
    loop(L("sfx_space", "lab60s_loop.mp3"), 1861, TOTAL, -41, "office at night")
    # ---- hook: the car goes in
    put(L("sfx_ten", "title_whoosh_hit.mp3"), 0, -22, "title hit", fout=0.3, dur=1.2)
    put(KM("impactMetal_heavy_002.ogg"), 2, -21, "car scrapes off the dock", rev=0.3)
    put(water(2.4, 0.55), E["splash"], -17, "big splash", rev=0.35, fout=0.5, t=False)
    put(load(os.path.join(GHE, "gh04_fishing_reel_splash.mp3")), E["splash"] + 2, -24, "splash detail", rev=0.2, dur=1.4, fout=0.4)
    put(rumble(1.8), E["splash"], -19, "low boom", fout=0.5, t=False)
    put(water(1.6, 0.4), E["splash2"], -20, "second splash", rev=0.35, fout=0.4, t=False)
    put(rumble(1.6, 40), E["under1"], -23, "the lights go out", rev=0.2, fout=0.5, t=False)
    put(bubbles(2.0, 40), E["splash"] + 30, -28, "bubbles", rev=0.3, fout=0.4, t=False)
    # ---- the good life
    put(KR("cloth2.ogg"), 185, -28, "she straightens his coat")
    put(L("sfx_space", "panel_ding.mp3"), 225, -27, "monitors", dur=0.9, fout=0.3)
    put(L("sfx_inv", "k_doorOpen_1.ogg"), 300, -28, "office door")
    for i, f in enumerate((308, 322, 336, 350)):
        put(L("sfx_ten", f"k_footstep_carpet_00{i}.ogg"), f, -31, "steps", p=0.4 - i * 0.2)
    for k, g in (("cup1", -22), ("cup2", -21)):
        put(L("sfx_ten", "k_impactPlank_medium_001.ogg"), E[k], g, "cup on the desk")
        put(L("sfx_ten", "coffee_drop_splash.mp3"), E[k] + 1, -35, "coffee moves", dur=0.4, fout=0.1)
    put(whoosh(0.35, 300, 1200), E["slide"], -31, "the cup slides over")
    # ---- the stranger
    put(KR("doorOpen_1.ogg"), E["backdoor"], -21, "the back door opens", rev=0.15)
    put(KR("doorClose_4.ogg"), E["doorshut"], -18, "shut", rev=0.2)
    put(rumble(1.2, 50), E["doorshut"], -22, "low hit", t=False, fout=0.4)
    put(L("sfx_inv", "nervous_gulp.mp3"), 512, -29, "he swallows", dur=0.6, fout=0.1)
    put(L("sfx_ten", "cash_bag_thuds.mp3"), E["cash"], -22, "the envelope of cash", dur=0.6, fout=0.2)
    put(L("sfx_inv", "banknotes_rustle.mp3"), E["cash"] + 8, -29, "banknotes", dur=0.8, fout=0.2)
    put(KR("clothBelt.ogg"), E["wallet"] - 8, -28, "out of the jacket")
    put(KR("metalClick.ogg"), E["wallet"], -22, "badge", rev=0.1)
    put(ding(1180, 0.5), 696, -29, "the message", t=False)
    put(L("sfx_ten", "phone_vibrate_carpet.mp3"), E["code"], -27, "the code lights up", dur=0.4, fout=0.1)
    # ---- the gate, three mug shots
    for i, f in enumerate(E["keys"]):
        put(beep((770, 770, 697, 852)[i]), f, -26, "keypad", t=False)
    put(ding(880, 0.5), E["ok"], -26, "accepted", t=False)
    put(L("sfx_space", "winch_reel.mp3"), E["gate"], -31, "the gate slides", dur=1.0, fout=0.5)
    for c, k in ((794, "kb"), (838, "kp"), (912, "kf")):
        put(KM("impactMetal_heavy_000.ogg"), c, -21, "mug shot hit", rev=0.35)
        put(rumble(0.9, 48), c, -23, "low hit", t=False, fout=0.3)
        for i, f in enumerate(E[k]):
            put(beep((770, 697)[i % 2]), f, -29, "keypad", t=False)
    put(L("sfx_ten", "paper_rustle.mp3"), 812, -28, "unpaid bills", dur=0.7, fout=0.2)
    # ---- the river again
    put(water(2.2, 0.8), E["sink"], -21, "water closes over the car", rev=0.4, fout=0.6, t=False)
    put(bubbles(2.4, 70), E["sink"] + 14, -25, "bubbles", rev=0.35, fout=0.5, t=False)
    put(rumble(2.0, 40), E["under"], -20, "lights out", rev=0.2, fout=0.6, t=False)
    for f in (1086, 1091, 1096, 1101):
        put(GX("_el_phone_typing.wav"), f, -32, "typing", dur=0.12, fout=0.03)
    put(GX("_el_phone_typing.wav"), E["send"], -25, "send", dur=0.15, fout=0.03)
    put(whoosh(0.3, 700, 2600), E["done"] - 5, -27, "sent")
    put(ding(660, 0.8), E["done"], -23, "Done.", rev=0.3, t=False)
    # ---- the motel, the brother
    put(GX("_el_laptop_typing.wav"), 1146, -32, "keys", dur=0.7, fout=0.1)
    for f in (1182, 1190, 1198):
        put(beep(1400), f, -34, "camera window", t=False)
    for f, g in ((1222, -22), (1292, -21), (1351, -19)):         # each day hits harder
        put(KM("impactMetal_heavy_003.ogg"), f, g, "day hit", rev=0.4)
        put(rumble(1.1, 46), f, g - 1, "low hit", t=False, fout=0.4)
    put(KR("creak2.ogg"), 1240, -29, "picture swings")
    put(KR("metalLatch.ogg"), E["safe"] - 10, -24, "safe handle", rev=0.15)
    put(L("sfx_inv", "vault_door_open.mp3"), E["safe"] - 4, -24, "safe opens", dur=1.0, fout=0.3, rev=0.15)
    put(KM("impactMetal_light_001.ogg"), E["watch"], -25, "watch on the glass", rev=0.1)
    put(L("sfx_inv", "banknotes_rustle.mp3"), E["bills"], -27, "a few bills", dur=0.5, fout=0.1)
    put(lp(L("sfx_ten", "police_whoop_siren.mp3"), 1400, 2), 1353, -27, "police outside", dur=1.6, fout=0.6, rev=0.3, t=False)
    put(GX("_el_door_knock.wav"), E["knock"], -20, "knock", dur=0.45, fout=0.1, rev=0.15)
    put(L("sfx_ten", "phone_vibrate_carpet.mp3"), E["buzz"], -22, "his pocket buzzes", dur=0.9, fout=0.1)
    for k in ("fifty", "brother"):
        put(ding(740 if k == "fifty" else 622, 0.8), E[k], -23, "message", rev=0.25, t=False)
        put(rumble(1.0, 45), E[k], -22, "low hit", t=False, fout=0.4)
    put(KR("creak1.ogg"), E["opened"] - 4, -25, "the door opens", rev=0.2)
    # ---- the replay
    put(GX("_el_laptop_typing.wav"), E["press"], -27, "key", dur=0.12, fout=0.03)
    n = ns((E["stop"] - E["rewind"]) / 30); u = np.linspace(0, 1, n)
    put(bp(r.standard_normal(n), 600, 3800) * (0.55 + 0.45 * np.sign(np.sin(TAU * np.cumsum(22 - 14 * u) / SR))), E["rewind"], -31, "tape rewinds", fin=0.1, fout=0.05, t=False)
    put(KR("metalLatch.ogg"), E["stop"], -24, "it stops at 8:00")
    # ---- the twist
    put(L("sfx_inv", "k_doorOpen_1.ogg"), E["walkin"], -29, "office door")
    for i, f in enumerate((1693, 1713, 1732, 1760)):
        put(L("sfx_ten", f"k_footstep_carpet_00{i % 5}.ogg"), f, -31, "steps", p=0.3 - i * 0.12)
    put(KR("cloth3.ogg"), E["cupout"] - 3, -29, "he holds out the cup")
    put(GX("_el_chair_creak.wav"), E["chair"], -22, "your chair turns", dur=1.0, fout=0.3, rev=0.15)
    put(L("sfx_inv", "nervous_gulp.mp3"), E["sip"], -33, "she sips", dur=0.5, fout=0.15)
    put(L("sfx_sleep", "pen_scribble.mp3"), E["sign"], -25, "she signs", dur=0.8, fout=0.1)
    put(L("sfx_ten", "phone_vibrate_carpet.mp3"), E["light"], -21, "the hidden phone", dur=0.9, fout=0.1, rev=0.1)
    put(KR("handleSmallLeather.ogg"), E["grab"], -29, "he takes it")
    put(ding(622, 0.9), E["turn"], -22, "Turn around.", rev=0.35, t=False)
    put(L("sfx_inv", "k_doorOpen_2.ogg"), E["door"] - 8, -24, "the door behind them", rev=0.25)
    for k, g in (("put1", -20), ("put2", -18)):
        put(L("sfx_ten", "k_impactPlank_medium_001.ogg"), E[k], g, "cup on the desk", rev=0.3)
        put(whoosh(0.35, 250, 900), E[k] + 1, -29, "the cup slides across the desk")
    put(lp(L("sfx_ten", "police_whoop_siren.mp3"), 620, 4), 2044, -32, "far siren", fin=0.4, fout=0.8, dur=3.0, rev=0.3, t=False)
    sfx = buf + convolve_st(wet, make_ir(1.4, 21)) * 0.8
    cut = ns((TOTAL - 10) / 30)
    for x in (sfx, bed):
        x[:, cut:] *= ramp(N - cut)[::-1]
    return hp(sfx, 35), hp(bed, 35)


def main():
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    v = U.load(os.path.join(VID, "voice", "voice.wav")).mean(0)
    v = hp(np.pad(v, (0, max(0, N - len(v))))[:N], 75)
    v *= dbg(-15.0 - integrated(v))
    act = U.activity(v)
    s, bed = effects()
    m, solo = M.dark(lambda n: U.load(os.path.join(SRC, n)), None, N, True)
    heart = U.load(os.path.join(U.AS, "sfx_space", "heartbeat_inside.mp3"), 0.15, 0.9)
    h = signal.sosfilt(signal.butter(2, [35, 900], "bp", fs=SR, output="sos"), heart, axis=1)
    h *= dbg(-18 - momentary_max(h))
    for t, g in [(15.0, -4), (16.4, -2), (17.8, 0), (19.0, 1), (49.3, -2), (50.2, 0), (56.1, -3), (57.6, -2), (59.0, 0), (65.8, -2), (66.4, 0), (67.4, 0)]:
        place(solo, h * dbg(g), t)
    m *= dbg(U.MUS - integrated(m))
    g, gs = U.auto_ride(m, v, act, s, bed, -20.0)
    grow = [(0, 0), (3.9, 0), (4.3, -4), (14.4, -3), (14.9, -1), (24.8, -1), (25.2, -0.5), (33, 1.5), (37.8, -3), (40.5, -2.5), (41, -0.5), (43.2, 0.3), (45.2, 1.2), (50.5, 1.8), (52.3, -2.5), (56, -2), (62, 1.5), (65.5, 2), (67.9, 1.2), (70.5, 1), (73.2, 0)]
    m *= dbg(np.interp(np.arange(N) / SR, *zip(*grow)))[None]   # the story tightens: every stage a little louder than the one before
    m = M.gate(m * g) + solo
    write_wav(os.path.join(AUD, "music.wav"), m)
    write_wav(os.path.join(AUD, "sfx.wav"), s + bed)
    md, sd, bd = U.duck(m, act, 2.5, 4.5), U.duck(s, act, 1.5, 4.0), U.duck(bed, act, 2.0, 2.0)
    mix = st(v) + md + sd + bd
    mix *= dbg(-14.0 - integrated(mix))
    for _ in range(3):
        mix = mix * dbg(-14.0 - integrated(U.limiter(mix, -1.3)))
    y = U.limiter(mix, -1.3)
    write_wav(os.path.join(AUD, "mix.wav"), y)
    sb = lambda x: bp(st(x), 300, 5000)
    ks = sorted(SEG.items(), key=lambda kv: kv[1]) + [("", TOTAL)]
    lines = [f"mix {integrated(y):.1f} LUFS, true peak {true_peak(y):.2f} dBTP, {N / SR:.3f} s"]
    for (k, a), (_, b) in zip(ks, ks[1:]):
        i, j = ns(a / 30), ns(b / 30); on = act[i:j] > 0.5
        rv, rb = sb(v)[:, i:j][:, on], sb(md + sd + bd)[:, i:j][:, on]
        marg = 10 * np.log10((rv ** 2).mean() / ((rb ** 2).mean() + 1e-12)) if on.any() else float("nan")
        lines.append(f"  {k:<7}{a:5d}-{b:<5d} voice over bed {marg:5.1f} dB | music {integrated(md[:, i:j]):6.1f} | sfx {integrated((sd + bd)[:, i:j]):6.1f} | mix {integrated(y[:, i:j]):6.1f}")
    print("\n".join(lines))
    with open(os.path.join(AUD, "cues.txt"), "w", encoding="utf-8") as fh:
        fh.write("\n".join(lines) + "\n\n" + "\n".join(f"{f:7.1f}  {f / 30:6.2f}s  {l:6.1f}  {n}" for f, n, l in sorted(CUES)))


if __name__ == "__main__":
    main()
