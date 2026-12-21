# What If 14 "Rewind Your Life": music + effects + mix. Music = two library tracks (Generations/assets/music): 00s_mix_rockchic (light guitars) up to the
# empty chair, where its own last chord falls on "showed up"; silence for the phone call; theme_mix_discover (piano) from the bus stop, its C chord closes the video.
# Effects = recordings only: Pixabay (assets/sfx_rewind, assets/sfx_mid) + our library. A rewind = the same recording played backwards.
#   python tools/audio/sound_rewind.py   -> videos/14-rewind-life/audio/{music,sfx,mix}.wav, cues.txt (-14 LUFS, peak <= -1.3 dBTP)
import json
import os
import re
import sys
import numpy as np
from scipy import signal
import sound_usb as U
from dsp import SR, ns, dbg, rng, lp, hp, bp, ramp, fades, st, place, make_ir, convolve_st, integrated, momentary_max, true_peak, write_wav

VID = os.path.join(U.ROOT, "videos", "14-rewind-life")
AUD = os.path.join(VID, "audio")
TOTAL = 2172
N = ns(TOTAL / 30)
WORDS = json.load(open(os.path.join(VID, "voice", "words.json"), encoding="utf-8"))["words"]
key = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())


def w(i, word):                                                  # the same rule as timeline.ts: word number + its text
    assert key(WORDS[i]["w"]) == key(word), (i, WORDS[i]["w"], word)
    return int(np.floor(WORDS[i]["start"] * 30 + 0.5))


CUTS = [("s1", None), ("s2", (11, "all")), ("s3", (21, "you")), ("s4", (28, "you")), ("s5", (33, "you")), ("s6", (41, "now")), ("s7", (49, "and")), ("s8", (59, "so")), ("s9", (64, "a")),
        ("s10", (68, "now")), ("s11", (76, "and")), ("s12", (80, "so")), ("s13", (86, "but")), ("s14", (92, "every")), ("s15", (94, "every")), ("s16", (97, "you")), ("s17", (103, "missed")),
        ("s18", (108, "at")), ("s19", (114, "except")), ("s20", (121, "so")), ("s21", (126, "sorry")), ("s22", (130, "then")), ("s23", (134, "you")), ("s24", (141, "the")), ("s25", (147, "so")),
        ("s26", (152, "the")), ("s27", (157, "youre")), ("s28", (164, "you")), ("s29", (168, "you")), ("s30", (171, "and")), ("s31", (176, "then")), ("s32", (184, "aw")), ("s33", (190, "you")), ("s34", (195, "so"))]
C = {k: 0 if v is None else w(*v) - (1 if k == "s17" else 4) for k, v in CUTS}
W = dict(racing=w(9, "racing"), born=w(20, "born"), spill=w(22, "spill"), rw3=w(27, "rewind"), mom=w(31, "mom"), rw4=w(32, "rewind"), rw5=w(38, "rewind"), hold=w(61, "hold"), long=w(67, "long"),
         brain=w(75, "brain"), no=w(78, "no"), ff=w(79, "fastforward"), test=w(93, "test"), haircut=w(96, "haircut"), bus16=w(101, "bus"), up=w(120, "up"), hits=w(132, "hits"), bus24=w(146, "bus"),
         rw25=w(149, "rewind"), house=w(153, "house"), money=w(155, "money"), gone=w(156, "gone"), opens=w(163, "opens"), tie=w(173, "tie"), shoe=w(175, "shoe"), runs=w(179, "runs"), which=w(196, "which"), keep=w(200, "keep"))
# picture events (absolute frames), read off the finished shots
EV = json.load(open(os.path.join(VID, "audio", "events.json"))) if os.path.exists(os.path.join(VID, "audio", "events.json")) else {}
E = lambda k, d: EV.get(k, d)
SEG = {k: C[k] for k in ("s1", "s2", "s3", "s4", "s5", "s6", "s7", "s9", "s10", "s12", "s13", "s16", "s18", "s19", "s20", "s21", "s23", "s25", "s27", "s30", "s31", "s33", "s34")}
U.N, U.TOTAL, U.SEG, U.S = N, TOTAL, SEG, (lambda f: f / 30)
# loudness of the music under each part, LUFS in the mix (the voice is about -15): always a background
MUSL = dict(s1=-25, s2=-25.5, s3=-27, s4=-27, s5=-27, s6=-24.5, s7=-28, s9=-27, s10=-60, s12=-30, s13=-26, s16=-25.5, s18=-24.5, s19=-27, s20=-31, s21=-60, s23=-28, s25=-60, s27=-30, s30=-29, s31=-27.5, s33=-27, s34=-24.5)
CUES = U.CUES
GEN = os.path.join(os.path.dirname(U.ROOT), "Generations", "assets")
SMID = os.path.join(U.AS, "sfx_mid") if os.path.isdir(os.path.join(U.AS, "sfx_mid")) else os.path.join(os.environ.get("STUDIO_TMP", ""), "rewind-sfx_mid", "assets", "sfx_mid")
MUS = lambda n: os.path.join(GEN, "music", n + ".mp3")


def seg(x, src_s, f0, f1, fin=0.03, fout=0.05):
    """the part of track x from src_s seconds, laid at video frames f0..f1"""
    a, n = ns(src_s), ns((f1 - f0) / 30); y = x[:, a:a + n]; y = np.pad(y, ((0, 0), (0, n - y.shape[1]))); out = np.zeros((2, N)); i = ns(f0 / 30)
    out[:, i: i + n] = fades(y, fin, fout)[:, : N - i]; return out


def tapestop(y, f0, dur=0.5):
    i, n = ns(f0 / 30), ns(dur); src = y[:, i:i + n * 2]; t = np.arange(n) / n; pos = np.cumsum(1 - t); pos = pos / pos[-1] * min(src.shape[1] - 1, n)
    z = np.stack([np.interp(pos, np.arange(src.shape[1]), src[c]) for c in range(2)]) * (1 - t) ** 0.6; y = y.copy(); y[:, i:i + n] = z; y[:, i + n:] = 0; return y


def wall(y, f, keys):
    """0 = in the room .. 1 = behind a wall"""
    k = np.interp(f, *zip(*keys)); return lp(y, 420) * k * 1.4 + y * (1 - k)


def music():
    rc, pi = st(U.load(MUS("00s_mix_rockchic"))), st(U.load(MUS("theme_mix_discover"))); f = np.arange(N) / SR * 30
    a = seg(rc, 57.91, 0, C["s10"], 0.01, 0.05); a = wall(a, f, [(0, 0), (C["s7"] + 6, 0), (C["s7"] + 24, 0.85), (C["s9"], 0.85), (TOTAL, 0.85)]); a = tapestop(a, W["long"] - 2, 0.55)
    OFF = 92.72 - (W["up"] + 2) / 30                                # the track's own last chord = "showed UP"
    b = seg(rc, C["s12"] / 30 + OFF, C["s12"], C["s21"], 0.3, 0.05); b = wall(b, f, [(0, 1), (C["s12"] + 20, 1), (C["s13"], 0), (TOTAL, 0)])
    p1 = seg(pi, 20.2, C["s23"], W["bus24"], 0.02, 0.004)           # the memory: sparse piano, cut dead when the boy vanishes
    p2 = seg(pi, 13.0 - (C["s31"] - C["s27"]) / 30, C["s27"], C["s33"] + 8, 0.05, 0.27)      # its swell (13.0 s) = the boy runs up
    LAST = C["s34"] + 3; p3 = seg(pi, CH - (LAST - C["s33"]) / 30, C["s33"], TOTAL, 0.25, 0.95)      # the C chord = "So...", rings to the last frame
    return [hp(x, 30) for x in (a, b, p1, p2 + p3)]


CH = 120.0


def onset(path, t0, r=0.35):
    x = st(U.load(path)).mean(0); h = ns(0.005); i = ns(t0 - r); y = x[i:i + ns(2 * r)]; e = np.sqrt((y[: len(y) // h * h].reshape(-1, h) ** 2).mean(1)); d = np.array([e[k:k + 6].mean() - e[max(0, k - 6):k].mean() if k > 5 else 0 for k in range(len(e) - 6)])
    return t0 - r + float(np.argmax(d)) * 0.005


def level_music(parts):
    """every part of the story gets its own steady loudness; the steps glide over 0.5 s"""
    m = sum(parts); ks = sorted(SEG.items(), key=lambda kv: kv[1]) + [("", TOTAL)]; xs, ys = [], []; last = 0.0
    for (k, a), (_, b) in zip(ks, ks[1:]):
        L = integrated(m[:, ns(a / 30): ns(b / 30)]); g = MUSL[k] - L if L > -65 and MUSL[k] > -59 else last; g = float(np.clip(g, -30, 24)); last = g; pad = min(7, (b - a) / 3); xs += [a + (pad if a else 0), b - pad]; ys += [g, g]
    return m * dbg(np.interp(np.arange(N) / SR * 30, xs, ys))[None]


def effects():
    r = rng(14); buf, wet, bed = np.zeros((2, N)), np.zeros((2, N)), np.zeros((2, N)); load, trim = U.load, U.trim
    L = lambda d, n, *a, **k: load(os.path.join(U.AS, d, n), *a, **k)
    KM = lambda n: load(os.path.join(U.GH, "impact-sounds", n + ".ogg")); KR = lambda n: load(os.path.join(U.GH, "rpg-audio", n + ".ogg"))
    RW = lambda n, *a, **k: load(os.path.join(U.AS, "sfx_rewind", "px_" + n + ".mp3"), *a, **k)
    PX = lambda n, *a, **k: load(os.path.join(SMID, "px_" + n + ".mp3"), *a, **k)
    NA = lambda n, *a, **k: load(os.path.join(GEN, "sfx", "natural", n + ".mp3"), *a, **k)
    rev_ = lambda x: st(np.asarray(x, float))[:, ::-1]

    def put(x, f, lufs, name, rev=0.0, p=0.0, fin=0.002, fout=0.04, dur=None, t=True, rate=1.0):
        x = st(np.asarray(x, float)); x = trim(x) if t else x
        if rate != 1.0: x = signal.resample(x, int(x.shape[1] / rate), axis=1)
        x = x[:, : ns(dur)] if dur else x; x = fades(x, fin, min(fout, x.shape[1] / SR * 0.5)); x = x * dbg(lufs - momentary_max(np.pad(x, ((0, 0), (ns(0.2), ns(0.4))))))
        if p: x = np.stack([x[0] * min(1, 1 - p), x[1] * min(1, 1 + p)])
        place(buf, x, f / 30)
        if rev: place(wet, x, f / 30, rev)
        CUES.append((f, name, lufs))

    def loop(x, f0, f1, lufs, name, fin=0.06, fout=0.06):
        n, xf = ns((f1 - f0) / 30), ns(0.4); x = st(np.asarray(x, float)); y = x.copy()
        while y.shape[1] < n: k = min(xf, x.shape[1] // 3); u = np.sqrt(ramp(k)); y = np.concatenate([y[:, :-k], y[:, -k:] * u[::-1] + x[:, :k] * u, x[:, k:]], axis=1)
        y = fades(y[:, :n], fin, fout); place(bed, y * dbg(lufs - integrated(y)), f0 / 30); CUES.append((f0, f"bed: {name} to {f1}", lufs))

    def peak_s(x):
        e = np.abs(st(trim(st(np.asarray(x, float))))).max(0); k = ns(0.01); return float(np.argmax(np.convolve(e, np.ones(k) / k, "same"))) / SR

    def hit(x, f, lufs, name, **k):                              # the loudest instant of x lands on frame f
        put(x, f - peak_s(x[:, : ns(k["dur"])] if "dur" in k else x) * 30 / k.get("rate", 1.0), lufs, name, **k)

    def back(x, f1, lufs, name, dur=0.8, rate=1.3, **k):          # x backwards, its attack (now the end) lands on frame f1
        y = trim(st(np.asarray(x, float)))[:, : ns(dur * rate)]; y = rev_(y); n = y.shape[1] / rate / SR; put(y, f1 - n * 30, lufs, name + " (backwards)", t=False, rate=rate, fin=min(0.15, n / 3), fout=0.01, **k)

    tape = RW("rew1", 1.0, 15.0)

    def rewind(f0, f1, lufs=-26, rate=1.0, click=True):
        """the button clicks, the tape runs, a soft stop"""
        if click: put(NA("A_01_tap"), f0 - 1, -24, "the button clicks", dur=0.2); put(KM("impactMetal_light_002"), f0 - 1, -31, "the button clicks")
        n = (f1 - f0) / 30; x = signal.resample(tape[:, : ns(n * rate * 1.02)], ns(n), axis=1); put(x, f0, lufs, "the tape runs back", t=False, fin=0.06, fout=0.12)
        put(KM("impactSoft_medium_001") if os.path.exists(os.path.join(U.GH, "impact-sounds", "impactSoft_medium_001.ogg")) else KM("impactSoft_heavy_001"), f1 - 2, -28, "the tape stops")

    WH = [PX(n) for n in ("swoosh_transition_0", "fast_whoosh_0", "swoosh_transition_3", "whoosh_1", "swoosh_transition_4", "fast_whoosh_5")]; pop = [PX(n) for n in ("bubble_pop_0", "bubble_pop_2", "bubble_pop_3", "pop_7")]; cloth = PX("cloth_rustle_0")
    whoosh = lambda f, i, l=-29.0, name="whoosh": hit(WH[i % 6], f - 1, l, name, p=0.3 * (-1) ** i, dur=0.9, fout=0.25)
    step = lambda f, i, l=-29.0, k="footstep_concrete": put(KM(f"{k}_00{i % 5}"), f, l, "a step")

    # ================ 1-2: the race, the crash, everything runs back to the baby
    HIT = E("crash", 40); eng = RW("kart2", 4.0, 20.0)
    loop(eng, 0, HIT + 2, -30, "the kart", 0.01, 0.05); put(RW("kart1"), 0, -31, "the kart roars by", dur=1.5, fout=0.4); put(L("sfx_ten", "tyre_screech.mp3"), max(0, HIT - 32), -26, "the tyres screech", dur=1.0, fout=0.1)
    hit(PX("cinematic_impact_5"), 1, -25, "the first frame", dur=1.2, fout=0.6); put(RW("cheer1"), 0, -33, "the stands", dur=2.2, fout=0.4)
    crash = RW("crash2", 1.42, 3.4); put(crash, HIT, -21, "into the tyre wall", dur=1.0, fout=0.3); hit(PX("body_fall_1"), HIT, -23, "tyres", dur=0.8)
    for i in range(6): put(KM(f"impactSoft_heavy_00{i % 5}"), HIT + 4 + i * 2.4, -24 - (i % 2) * 2, "a tyre bounces", p=0.3 * (-1) ** i, rate=0.8 + 0.06 * i)
    put(PX("gasp_5"), HIT + 5, -30, "the stands gasp", dur=0.7, fout=0.2)
    rewind(W["racing"], W["born"], -29, 1.15)
    back(crash, W["racing"] + 22, -21, "the crash", dur=0.75, rate=1.35); back(L("sfx_ten", "tyre_screech.mp3"), W["racing"] + 34, -26, "the screech", dur=0.8, rate=1.5)
    loop(rev_(eng), C["s2"], W["born"] - 2, -31, "the kart in reverse", 0.05, 0.1)
    for i, f in enumerate(E("ages", [C["s2"] + 14, C["s2"] + 24, C["s2"] + 34, W["born"]])): hit(pop[i % 4], f, -23, "younger", rate=1 + 0.08 * i, dur=0.4); whoosh(f, i, -31)
    hit(KM("impactSoft_heavy_002"), W["born"], -19, "the stop at BORN"); put(RW("baby1", 32.6, 34.2), W["born"] + 5, -24, "the baby", dur=0.75, fout=0.15)
    # ================ 3: coffee
    loop(L("sfx_mid" if os.path.isdir(os.path.join(U.AS, "sfx_mid")) else "sfx_ten", "museum_crowd_walla_loop.mp3") if False else L("sfx_ten", "museum_crowd_walla_loop.mp3"), C["s3"], C["s5"], -42, "the office")
    SP = E("splash", W["spill"] + 5); splash = L("sfx_ten", "coffee_drop_splash.mp3"); whoosh(C["s3"] + 2, 1, -31, "he turns"); hit(splash, SP, -20, "coffee", dur=0.9, fout=0.3); put(cloth, SP - 4, -30, "his sleeve", dur=0.4); put(PX("gasp_2"), SP + 5, -27, "she gasps", dur=0.6, fout=0.2)
    rewind(W["rw3"], C["s4"], -25, 1.2); back(splash, W["rw3"] + 18, -23, "the coffee", dur=0.8, rate=1.3)
    # ================ 4: Mom
    step(C["s4"] + 1, 1, -32); put(KR("cloth2"), C["s4"] + 4, -30, "his hand goes up"); T4 = E("turn4", W["mom"] + 7); put(RW("bench1", 4.9, 6.0), T4, -26, "chairs creak", dur=0.6, fout=0.2); put(cloth, T4, -28, "they all turn", dur=0.4); hit(PX("record_scratch_1"), T4 - 1, -28, "silence falls", dur=0.5, fout=0.2)
    rewind(W["rw4"], C["s5"], -25, 1.2); back(cloth, W["rw4"] + 14, -27, "they turn away", dur=0.5)
    # ================ 5: the lottery
    loop(L("sfx_sleep", "tv_next_room_loop.mp3"), C["s5"], W["rw5"], -36, "the TV"); bl = RW("balls1")
    for i, f in enumerate(E("balls", [C["s5"] + 3 + 6 * k for k in range(6)])): hit(KM(f"impactPlank_medium_00{i % 5}") if False else L("sfx_ten", f"k_impactWood_light_00{i % 5}.ogg"), f, -26, "a ball drops", rate=1.3 + 0.05 * i, p=0.1 * (i - 2.5)); put(bl, f - 3, -32, "a ball rolls", dur=0.35)
    hit(PX("ding_0"), E("balls", [0] * 5 + [C["s5"] + 33])[-1] + 3, -30, "the numbers", dur=0.9, fout=0.4)
    rewind(W["rw5"], C["s6"], -25, 1.3)
    for i in range(6): back(L("sfx_ten", f"k_impactWood_light_00{i % 5}.ogg"), W["rw5"] + 8 + 3 * i, -27, "a ball goes back", dur=0.3, rate=1.2)
    put(L("sfx_sleep", "pen_scribble.mp3"), E("ticket", W["rw5"] + 24), -25, "the ticket fills in", dur=0.6, fout=0.1)
    # ================ 6-7: rich, then the look at us
    whoosh(C["s6"], 2, -27); hit(PX("cash_register_kaching_1"), C["s6"] + 4, -20, "rich", dur=1.4, fout=0.4); put(PX("papers_flying_7"), C["s6"] + 4, -25, "bills", dur=1.3, fout=0.4); put(PX("papers_flying_2"), C["s6"] + 36, -27, "bills", dur=1.0, fout=0.3)
    put(L("sfx_sleep", "man_laugh.mp3"), C["s6"] + 8, -25, "they laugh", dur=1.4, fout=0.4, p=-0.2); put(PX("man_laughing_4"), C["s6"] + 20, -26, "they laugh", dur=1.6, fout=0.4, p=0.2)
    for i in range(4): put(KM(f"impactSoft_heavy_00{i}"), C["s6"] + 9 + 17 * i, -27, "they land", rate=1.1)
    loop(PX("heartbeat_1"), C["s7"] + 14, W["hold"], -30, "heart", 0.3, 0.05); whoosh(C["s7"] + 2, 3, -31, "everything slows down"); put(cloth, E("offer7", W["hold"] - 40), -30, "he holds out the button", dur=0.5, fout=0.2)
    # ================ 8-9: the button
    put(NA("A_01_tap"), W["hold"] + 3, -19, "CLICK", dur=0.2); put(KM("impactMetal_light_002"), W["hold"] + 3, -25, "CLICK"); hum = st(PX("riser_1")); hum = trim(hum)[:, -ns((W["long"] - W["hold"]) / 30):]; put(hum, W["hold"] + 4, -30, "the button hums up", t=False, fin=0.3, fout=0.05)
    rw = (C["s10"] - 4 - (W["hold"] + 8)) / 30; put(signal.resample(tape[:, : ns(rw * 1.5)], ns(rw), axis=1) * np.linspace(0.35, 1.0, ns(rw))[None], W["hold"] + 8, -28, "the tape runs faster and faster", t=False, fin=0.2, fout=0.06)
    for i, f in enumerate(E("shrink", [C["s9"] + 10, C["s9"] + 22, C["s9"] + 33])): hit(pop[i], f, -23, "smaller", rate=1 + 0.1 * i, dur=0.4)
    put(cloth, C["s9"] + 12, -27, "the sweater gets too big", dur=0.7, fout=0.3); hit(PX("whoosh_3"), C["s10"] - 4, -23, "down to zero", dur=1.0, fout=0.2)
    hit(KM("impactSoft_heavy_002"), C["s10"], -19, "BORN")
    # ================ 10-12: the baby
    loop(L("sfx_sleep", "clock_tick_loop.mp3"), C["s10"], C["s12"], -33, "the clock on the wall"); put(L("sfx_sleep", "woman_laugh.mp3"), C["s10"] + 8, -30, "mum", dur=1.2, fout=0.4); put(RW("baby2", 25.6, 27.2), C["s10"] + 26, -29, "a baby sound", dur=0.8, fout=0.2)
    for i in range(3): put(L("sfx_ten", f"k_impactWood_light_00{i}.ogg"), W["brain"] - 8 + 5 * i, -25, "a block clacks", rate=1.2)
    for i, f in enumerate(E("slaps", [W["no"], W["no"] + 11, W["ff"] + 12])): hit(KM(f"impactSoft_heavy_00{i}"), f, -20, "a slap on the button", rate=1.5); put(KM("impactPlate_light_001"), f, -26, "the button is dead", rate=0.8); put(KM("impactWood_medium_002"), f + 2, -30, "the bar bumps")
    put(L("sfx_space", "breath_hold_blowout.mp3", 0.5, 1.4), C["s12"] - 16, -31, "a sigh", dur=0.6, fout=0.3)
    for i, f in enumerate(E("marks", [C["s12"] + 3, C["s12"] + 24, C["s12"] + 40])): put(RW("pencil1", 2.9, 3.6), f, -21, "a pencil mark on the wood", dur=0.4, fout=0.08); hit(pop[i], f, -27, "older", rate=1.2 - 0.1 * i, dur=0.4)
    # ================ 13-17: he fixes everything
    put(NA("A_05_paper"), C["s13"] + 6, -21, "the list snaps open", dur=0.7, fout=0.2); put(PX("papers_flying_2"), C["s13"] + 5, -27, "paper", dur=0.5, fout=0.2); put(cloth, C["s13"] + 44, -27, "sleeves up", dur=0.6, fout=0.2); whoosh(C["s13"], 4, -29)
    hit(RW("stamp1"), E("aplus", C["s14"] + 8), -18, "A+"); put(NA("A_05_paper"), C["s14"] + 3, -26, "the sheet lands", dur=0.4, fout=0.1); put(L("sfx_sleep", "pen_scribble.mp3"), E("tick14", C["s14"] + 20), -24, "a tick", dur=0.3, fout=0.05); put(NA("EL21_class_yay"), C["s14"] + 9, -33, "the class", dur=0.9, fout=0.3)
    for f in (C["s15"] + 2, C["s15"] + 9, C["s15"] + 15): hit(RW("sciss1", 0.2, 0.8), f, -22, "snip", dur=0.4, fout=0.1)
    rewind(W["haircut"] - 4, C["s16"], -26, 1.2); hit(PX("ding_3"), W["haircut"] + 6, -29, "better", dur=0.8, fout=0.4)
    loop(L("sfx_last", "city_morning_birds_loop.mp3"), C["s16"], C["s17"], -36, "an autumn morning"); loop(RW("busidle1"), C["s16"], C["s18"], -33, "the bus"); put(PX("sneakers_running_0"), C["s16"], -23, "he runs", dur=0.8, fout=0.15)
    hit(KM("impactMetal_medium_001"), E("jump16", C["s16"] + 22), -23, "onto the step", rate=0.8); put(RW("busdoor1", 0.78, 2.6), E("door16", C["s16"] + 26), -21, "the doors fold shut", dur=0.7, fout=0.15)
    hit(PX("body_fall_3"), E("sit17", C["s17"] + 5), -23, "onto the back seat", dur=0.5, fout=0.2); put(KR("cloth3"), E("sit17", C["s17"] + 5), -25, "the seat"); put(L("sfx_luck", "bus_pull_away.mp3"), C["s17"] + 3, -25, "the bus pulls away", dur=1.4, fout=0.3); put(L("sfx_sleep", "pen_scribble.mp3"), C["s17"] + 22, -27, "a tick", dur=0.3, fout=0.05)
    # ================ 18-20: the party and the empty chair
    party = RW("party1", 20.0, 50.0); loop(party, C["s18"], C["s19"] + 26, -31, "the party", 0.05, 0.8); loop(lp(st(party), 700), C["s19"] + 4, C["s21"], -39, "the party far away", 0.8, 0.02)
    hit(PX("crowd_cheer_0"), C["s18"] + 14, -26, "cheers", dur=2.0, fout=0.8); put(RW("party2"), C["s18"] + 20, -29, "a party horn", dur=0.8, fout=0.1, p=0.35); hit(PX("tada_0"), C["s18"], -60, "-")
    for i, f in enumerate((C["s18"] + 30, C["s18"] + 47, C["s18"] + 60)): hit(L("sfx_last", f"k_impactGlass_light_00{i}.ogg"), f, -28, "glasses", rate=1.1, p=0.3 * (-1) ** i)
    whoosh(C["s18"] + 1, 5, -28); hit(PX("boom_impact_4"), E("chair", C["s19"] + 40), -28, "the empty chair", dur=1.2, fout=0.6); loop(L("sfx_last", "autumn_wind_leaves_loop.mp3"), C["s19"] + 30, C["s21"], -37, "wind", 0.6, 0.02)
    dial = RW("dial1")
    for i, f in enumerate(E("dial", [C["s20"] + 4 + 4 * k for k in range(6)])): put(NA("PB19_phone_typing", 0.3 + 0.35 * i, 0.55 + 0.35 * i), f, -28, "a key", dur=0.14, fout=0.03)
    put(cloth, C["s20"] + 32, -29, "the phone to his ear", dur=0.4)
    # ================ 21-24: who is this?
    loop(L("sfx_ten", "motel_room_loop.mp3"), C["s21"], C["s22"] if "s22" in C else C["s23"], -43, "a quiet kitchen"); put(L("sfx_ten", "k_handleSmallLeather.ogg"), C["s21"] + 2, -30, "he picks up")
    hit(PX("cinematic_impact_2"), W["hits"], -20, "it hits him", dur=2.2, fout=1.0, rev=0.3)
    for i, f in enumerate(E("lights", [W["hits"] + 6 + 6 * k for k in range(5)])): hit(PX("lights_turning_off_5"), f, -29, "a light goes out", dur=0.3, fout=0.1, p=0.3 * (-1) ** i)
    hit(PX("heartbeat_5"), W["hits"] + 22, -25, "heart")
    aut = L("sfx_last", "autumn_wind_leaves_loop.mp3"); loop(aut, C["s23"], C["s25"], -36, "leaves", 0.05, 0.03); put(L("sfx_sleep", "kids_laughing.mp3"), C["s23"] + 2, -26, "two boys laugh", dur=1.7, fout=0.2)
    put(L("sfx_luck", "boys_laugh_rain.mp3"), C["s24"] + 4, -26, "they laugh", dur=(W["bus24"] - C["s24"] - 4) / 30, fout=0.006); put(L("sfx_luck", "bus_pull_away.mp3", 1.2), C["s24"], -29, "the bus leaves", dur=1.0, fout=0.3); hit(PX("cinematic_impact_7"), W["bus24"], -27, "he is gone", dur=0.7, fout=0.3)
    # ================ 25-26: twenty years back
    put(NA("A_01_tap"), W["rw25"] + 2, -18, "CLICK", dur=0.2); put(KM("impactMetal_light_002"), W["rw25"] + 2, -24, "CLICK"); hit(PX("boom_impact_4"), W["rw25"] + 3, -23, "the big rewind", dur=1.5, fout=0.6)
    n = (C["s27"] - 6 - W["rw25"] - 4) / 30; x = signal.resample(tape[:, : ns(n * 1.35)], ns(n), axis=1) * np.interp(np.arange(ns(n)) / SR, [0, 0.6, n - 1.0, n], [0.5, 1, 1, 0.15])[None]; put(x, W["rw25"] + 4, -23, "the tape runs twenty years back", t=False, fin=0.1, fout=0.3)
    back(RW("kart1"), C["s26"] + 22, -26, "the car backs away", dur=0.9, rate=1.1); wd = RW("wood1")
    for i, f in enumerate(E("house", [C["s26"] + 8 + 7 * k for k in range(8)])): hit(RW("wood3") if i % 3 == 0 else L("sfx_ten", f"k_impactPlank_medium_00{i % 5}.ogg"), f, -23 - (i % 3), "a piece of the house comes off", p=0.3 * (-1) ** i, rate=0.85 + 0.05 * (i % 4), dur=0.5, fout=0.15); whoosh(f + 3, i, -30)
    back(PX("papers_flying_7"), W["money"] + 14, -25, "the money flies off", dur=0.9, rate=1.1); hit(PX("whoosh_2"), W["gone"] - 6, -26, "gone", dur=1.0, fout=0.4); loop(aut, W["gone"] - 4, C["s27"], -33, "wind on an empty lawn", 0.3, 0.05)
    # ================ 27-30: the bus stop
    loop(L("sfx_last", "city_morning_birds_loop.mp3"), C["s27"], TOTAL, -40, "an autumn morning", 0.05, 0.02); loop(aut, C["s27"], TOTAL, -40, "leaves", 0.05, 0.02)
    BUSGO = E("busgo", W["shoe"] - 4); put(RW("busarr1", 20.8, 25.0), C["s27"], -25, "the bus pulls up", dur=1.6, fout=0.4); hit(RW("airbrake1", 0.0, 2.2), E("stop27", W["opens"] - 16), -26, "the air brake", dur=0.9, fout=0.4); put(RW("busdoor2", 0.3, 1.5), E("door27", W["opens"] - 2), -21, "the doors fold open", dur=0.9, fout=0.2)
    loop(RW("busidle1"), E("stop27", W["opens"] - 16), BUSGO, -33, "the bus waits", 0.4, 0.2); put(RW("bench1", 9.0, 10.2), C["s28"] + 2, -30, "the driver's seat creaks", dur=0.7, fout=0.2)
    put(cloth, E("pull", C["s30"] + 6), -23, "he pulls the lace", dur=0.35, fout=0.1); put(KR("clothBelt"), E("pull", C["s30"] + 6) + 1, -23, "the bow comes undone", rate=1.2)
    for i, f in enumerate(E("laces", [W["tie"] - 6, W["tie"] + 12, W["shoe"] + 2])): put(KR(("cloth1", "cloth4", "clothBelt2")[i]), f, -25, "the lace")
    put(RW("busdoor1", 0.78, 2.6), E("close30", BUSGO - 16), -23, "the doors fold shut", dur=0.7, fout=0.2); put(RW("airbrake1", 0.0, 2.0), BUSGO - 2, -28, "the brake lets go", dur=0.7, fout=0.3); put(L("sfx_luck", "bus_pull_away.mp3"), BUSGO, -23, "the bus drives off without him", dur=2.6, fout=1.2, p=0.25)
    # ================ 31-34: the boy
    put(PX("running_footsteps_3"), C["s31"], -27, "running steps come closer", dur=1.2, fout=0.2); put(PX("sneakers_running_0"), E("near31", C["s31"] + 26), -23, "he runs up", dur=0.6, fout=0.1); put(L("sfx_inv", "court_sneakers.mp3"), E("brake31", C["s31"] + 44), -25, "he brakes", dur=0.3, fout=0.1); put(L("sfx_space", "jogging_steps.mp3"), C["s31"], -60, "-") if False else None
    put(RW("pant1"), E("brake31", C["s31"] + 44) + 4, -25, "out of breath", dur=1.6, fout=0.4, rate=1.35); put(RW("pant1", 2.0), C["s32"] + 26, -29, "out of breath", dur=1.0, fout=0.3, rate=1.35); put(L("sfx_luck", "bus_pull_away.mp3", 2.0), C["s32"], -37, "the bus far away", dur=1.6, fout=0.8)
    P33 = E("pat33", C["s33"] + 52); put(RW("bench1", 4.9, 6.0), P33 - 8, -27, "he moves over, the bench creaks", dur=0.6, fout=0.2); hit(L("sfx_ten", "k_impactWood_light_001.ogg"), P33, -24, "pat"); hit(L("sfx_ten", "k_impactWood_light_002.ogg"), P33 + 6, -26, "pat"); put(KR("cloth3"), E("sit33", C["s34"] - 8), -25, "the other boy sits down"); put(RW("bench1", 9.0, 10.2), E("sit33", C["s34"] - 8), -28, "the bench", dur=0.6, fout=0.2)
    put(L("sfx_sleep", "kids_laughing.mp3", 1.0), C["s34"] + 8, -31, "two boys laugh", dur=2.0, fout=0.6); hit(RW("bin1"), E("bin34", C["s34"] + 14), -19, "the button drops into the bin", dur=0.7, fout=0.2); put(KM("impactMetal_light_003"), E("bin34", C["s34"] + 14) + 4, -27, "it rattles", rate=0.8)
    for i, c in enumerate(("s3", "s5", "s10", "s14", "s15", "s16", "s18")): whoosh(C[c], i, -30 - (i % 3), "whoosh on the cut")
    sfx = buf + convolve_st(wet, make_ir(1.7, 21)) * 0.8
    return hp(sfx, 35), hp(bed, 35)


def level(v, most=5.0):
    h = ns(0.05); db = np.array([10 * np.log10(np.mean(np.sort(v[max(0, i - ns(1.5)): i + ns(1.5)] ** 2)[-ns(1.0):]) + 1e-9) for i in range(0, len(v), h)]); g = np.clip(np.median(db) - db, -most, most)
    k = np.hanning(21); g = np.convolve(np.pad(g, 10, mode="edge"), k / k.sum(), "valid"); return v * dbg(np.interp(np.arange(len(v)), np.arange(len(g)) * h, g))


def clear(v, act, m, s, bed, want=8.5, most=7.0):
    """under the words (only there) the effects of a scene step back until the voice is `want` dB over everything in the speech band; the music likewise to 12 dB"""
    B = lambda x: bp(st(x), 300, 5000); V, M, S = B(v), B(m), B(s + bed); ks = sorted(SEG.items(), key=lambda kv: kv[1]) + [("", TOTAL)]; cs, cm = np.zeros(N), np.zeros(N)
    for (k, a), (_, b) in zip(ks, ks[1:]):
        i, j = ns(a / 30), ns(b / 30); on = act[i:j] > 0.5
        if on.sum() < ns(0.1): continue
        P = lambda x: float((x[:, i:j][:, on] ** 2).mean()) + 1e-12; pv, pm, ps = P(V), P(M), P(S); gm = min(0.0, 10 * np.log10(pv / pm) - 12.0); pm *= 10 ** (gm / 10); room = pv / 10 ** (want / 10) - pm
        cm[i:j] = gm; cs[i:j] = float(np.clip(10 * np.log10(max(room, 1e-12) / ps), -most, 0.0))
    k = np.hanning(ns(0.12)); k /= k.sum(); sm = lambda c, a: dbg(signal.fftconvolve(c * a, k, "same"))[None]; full = np.ones(N); return m * sm(cm, full), s * sm(cs, act), bed * sm(cs, act)


def main():
    global CH
    sys.stdout.reconfigure(encoding="utf-8", errors="replace"); os.makedirs(AUD, exist_ok=True)
    v = U.load(os.path.join(VID, "voice", "voice.wav")).mean(0); v = hp(np.pad(v, (0, max(0, N - len(v))))[:N], 75); v *= dbg(-15.0 - integrated(v)); v = level(v); v *= dbg(-15.0 - integrated(v))
    CH = onset(MUS("theme_mix_discover"), 120.0); act = U.activity(v); s, bed = effects(); s = s * dbg(2.0); m = level_music(music())
    write_wav(os.path.join(AUD, "music.wav"), m); write_wav(os.path.join(AUD, "sfx.wav"), s + bed)
    md, sd, bd = U.duck(m, act, 2.0, 5.0), U.duck(s, act, 2.0, 3.5), U.duck(bed, act, 2.0, 2.0); md, sd, bd = clear(v, act, md, sd, bd); mix = st(v) + md + sd + bd; mix *= dbg(-14.0 - integrated(mix))
    for _ in range(3): mix = mix * dbg(-14.0 - integrated(U.limiter(mix, -1.4)))
    y = U.limiter(mix, -1.4); write_wav(os.path.join(AUD, "mix.wav"), y)
    sb = lambda x: bp(st(x), 300, 5000); ks = sorted(SEG.items(), key=lambda kv: kv[1]) + [("", TOTAL)]
    lines = [f"mix {integrated(y):.1f} LUFS, true peak {true_peak(y):.2f} dBTP, {N / SR:.3f} s; the C chord at {CH:.2f} s of the piano; effects {len([c for c in CUES if c[2] > -59])}"]
    for (k, a), (_, b) in zip(ks, ks[1:]):
        i, j = ns(a / 30), ns(b / 30); on = act[i:j] > 0.5; q = lambda x: 10 * np.log10((sb(x)[:, i:j][:, on] ** 2).mean() + 1e-12) if on.any() else -99
        lines.append(f"  {k:<5}{a:5d}-{b:<5d} voice over music {q(v) - q(md):5.1f} dB, over music + effects {q(v) - q(md + sd + bd):5.1f} | music {integrated(md[:, i:j]):6.1f} | sfx {integrated((sd + bd)[:, i:j]):6.1f} | mix {integrated(y[:, i:j]):6.1f}")
    print("\n".join(lines))
    with open(os.path.join(AUD, "cues.txt"), "w", encoding="utf-8") as fh: fh.write("\n".join(lines) + "\n\n" + "\n".join(f"{f:7.1f}  {f / 30:6.2f}s  {l:6.1f}  {n}" for f, n, l in sorted(CUES) if l > -59))


if __name__ == "__main__":
    main()
