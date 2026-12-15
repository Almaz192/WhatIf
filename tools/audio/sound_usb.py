# What If 09 "Bitcoin USB": music + effects + mix in ONE compact script (dsp.py / instruments.py helpers are imported read-only).
# All music is synthesized here (original, D minor, 100 bpm: one beat = 18 frames). Effects: our own library (assets/sfx_*),
# Kenney CC0 one-shots and small synths; no new paid generations. Event frames = EV (read from shotsA / shotsB).
#   python tools/audio/sound_usb.py   -> videos/09-bitcoin-usb/audio/{music,sfx,mix}.wav, cues.txt (-14 LUFS, peak <= -1.2 dBTP)
import glob
import os
import subprocess
import sys
import numpy as np
from scipy import ndimage, signal
from dsp import SR, TAU, ns, tt, dbg, rng, lp, hp, bp, colored, smooth_noise, ramp, fades, phase, pan, st, place, make_ir, convolve_st, \
    integrated, momentary_max, true_peak, write_wav
from instruments import pluck, vibes, pad, timpani, brush

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
VID = os.path.join(ROOT, "videos", "09-bitcoin-usb")
AUD = os.path.join(VID, "audio")
AS = os.path.join(ROOT, "assets")
GEN = os.path.join(os.path.dirname(ROOT), "Generations")
GH = os.path.join(os.path.dirname(ROOT), "GlitchHistory", "assets", "sfx", "kenney")
FPS, TOTAL = 30, 2046
N = ns(TOTAL / FPS)
SEG = dict(s1=0, s2=113, s3=315, s4=468, s5=531, s6=583, s7=691, s8=956, s9=1056, s10=1135, s11=1301, s12=1442, s13=1653, s14=1798, s15=1911, s16=1972)
# picture events (absolute frames)
EV = dict(grab=11, turn=172, plug=333, wake=338, keys=[385, 389, 393, 397, 401, 405, 409], open=422, roll0=588, grate=641, idlamp=675, bump=665,
          burst=738, boxes=764, swap=805, race=850, calm=935, noodle=980, call=1003, facedown=1049, sun=1056, pick=1140, post=1222, tap=1318,
          dread=1385, flash=1421, eyes=1446, relight=1543, public=1613, forever=1643, vault=1653, stream=1672, stolen=1718, dot=1894, you=1961, police=1974)


def S(f):
    return f / FPS


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


_c = {}


def load(path, a=0.0, b=None, rate=1.0):
    """decode any audio file to stereo 48 kHz (cached), seconds a..b, optional varispeed"""
    if path not in _c:
        raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], check=True, capture_output=True).stdout
        _c[path] = np.frombuffer(raw, np.float32).astype(float).reshape(-1, 2).T
    x = _c[path][:, ns(a): (ns(b) if b else None)]
    if rate != 1.0:
        x = signal.resample(x, int(x.shape[1] / rate), axis=1)
    return x


def trim(x, db=-38):
    """cut the leading silence so the attack sits on the cue frame"""
    e = np.abs(x).max(0)
    i = int(np.argmax(e > e.max() * dbg(db)))
    return x[:, max(0, i - ns(0.004)):]


# ================================================================ MUSIC
def kick(r, v=0.6):
    t = tt(0.32)
    y = np.sin(phase(52 * (1 + 0.9 * np.exp(-t / 0.018)))) * np.exp(-t / 0.13) * np.clip(t / 0.002, 0, 1)
    return fades((y + lp(r.standard_normal(len(t)), 1500) * np.exp(-t / 0.004) * 0.25) * v, 0.0003, 0.04)


def hat(r, v=0.2):
    t = tt(0.05)
    return fades(hp(r.standard_normal(len(t)), 7000) * np.exp(-t / 0.012) * v, 0.0002, 0.01)


def rim(r, v=0.3, f=1650.0):
    t = tt(0.06)
    return fades((np.sin(TAU * f * t) + 0.4 * np.sin(TAU * 2.7 * f * t)) * np.exp(-t / 0.008) * v, 0.0002, 0.01)


def bass(m, r, v=0.6, d=0.42):
    f = hz(m)
    y = pluck(f, v, r, d + 0.15, bright=0.35, pos=0.2)
    t = np.arange(len(y)) / SR
    return fades(lp((y + np.sin(TAU * f * t) * np.exp(-t / 0.2) * 0.5 * v) * np.clip((d + 0.12 - t) / 0.08, 0, 1) ** 1.5, 3000, 1), 0.0005, 0.03)


def boom(r, v=1.0, f=41.0, d=2.4):
    t = tt(d)
    y = np.sin(phase(f * (1 + 1.2 * np.exp(-t / 0.03)))) * np.exp(-t / (d * 0.28))
    return fades((y + lp(r.standard_normal(len(t)), 500) * np.exp(-t / 0.05) * 0.5) * v, 0.0005, 0.2)


def riser(r, d, v=0.4):
    n = ns(d)
    u = np.linspace(0, 1, n)
    x = r.standard_normal(n)
    lo, hi = bp(x, 300, 1200), bp(x, 1800, 7000)
    return fades((lo * (1 - u) + hi * u) * u ** 2.2 * v, 0.02, 0.015)


def heart(r, v=0.8):
    t = tt(0.5)
    y = np.zeros(len(t))
    for t0, g in ((0, 1.0), (0.2, 0.7)):
        u = np.clip(t - t0, 0, None)
        y += g * (t >= t0) * np.sin(phase(46 * (1 + 0.5 * np.exp(-u / 0.02)))) * np.exp(-u / 0.07) * np.clip(u / 0.004, 0, 1)
    return fades(y * v, 0.001, 0.05)


D2, A1, G1, BB1, F1 = 38, 33, 31, 34, 29
RIFF = [(0, D2), (1.5, D2), (2, 41), (3, 40), (4, A1), (5.5, A1), (6, 36), (7, 37)]    # 8 beats, sneaky chromatic walk


def music():
    r = rng(909)
    dry, wet = np.zeros((2, N)), np.zeros((2, N))

    def put(x, f, g=1.0, rev=0.15, p=0.0):
        x = pan(x, p) if np.ndim(x) == 1 else x
        place(dry, x, S(f), g)
        if rev:
            place(wet, x, S(f), g * rev)

    def riff(f0, f1, v=0.6, kicks=True, hats=True, sparse=False):
        for k in range(int((f1 - f0) / 144) + 2):
            for bt, m in RIFF:
                f = f0 + k * 144 + bt * 18
                if f < f1 - 4 and not (sparse and bt in (1.5, 3, 5.5, 7)):
                    put(bass(m, r, v * r.uniform(0.9, 1.05)), f, 0.9, 0.08)
            for b in range(8):
                f = f0 + k * 144 + b * 18
                if f >= f1 - 4:
                    break
                if kicks and b % 2 == 0:
                    put(kick(r, 0.5), f, 0.9, 0)
                if b % 2 == 1:
                    put(rim(r, 0.16), f, 1, 0.3, 0.25)
                if hats:
                    put(hat(r, 0.10), f + 9, 1, 0.1, -0.3)
                    put(hat(r, 0.05), f, 1, 0.1, -0.3)

    def arp(f0, f1, notes, v0, v1, step=4.5, fout=0):
        n = int((f1 - f0) / step)
        for i in range(n):
            u = i / max(1, n)
            v = v0 + (v1 - v0) * u
            if fout and f1 - (f0 + i * step) < fout:
                v *= max(0, (f1 - f0 - i * step) / fout)
            put(pluck(hz(notes[i % len(notes)]), v, r, 0.3, bright=0.6), f0 + i * step, 1, 0.35, 0.5 * np.sin(i * 0.7))

    # hook: a hit, a low pulse and three questioning plucks
    put(boom(r, 0.7), 0, 1, 0.2)
    put(pad([hz(38), hz(45), hz(50)], 3.4, 0.16, r, 0.3, 0.6, 500), 0)
    for f in range(0, 108, 18):
        put(kick(r, 0.42), f, 1, 0)
        put(hat(r, 0.07), f + 9, 1, 0.1, -0.3)
    for f, m in ((14, 62), (32, 65), (50, 69), (86, 68)):
        put(vibes(hz(m), 0.34, r, 1.4), f, 1, 0.5)
    put(riser(r, 0.9, 0.12), 86)
    # the find / the password: sparse riff, a held minor pad
    riff(113, 410, 0.55, kicks=False, hats=True, sparse=True)
    put(pad([hz(50), hz(53), hz(57)], 9.5, 0.10, r, 2.0, 0.6, 700), 113)
    for f, m in ((224, 74), (236, 73), (292, 69)):
        put(vibes(hz(m), 0.3, r, 1.6), f, 1, 0.6)
    put(riser(r, 1.0, 0.22), 392)
    # 3,000 BTC: the golden hit, a wide major bloom that darkens on "nobody knows"
    put(boom(r, 0.9), 422, 1, 0.25)
    put(pad([hz(46), hz(53), hz(58), hz(62), hz(69)], 3.4, 0.24, r, 0.08, 0.7, 1500), 422)
    for i, m in enumerate((70, 74, 77, 81, 86)):
        put(vibes(hz(m), 0.32, r, 1.8), 422 + i * 4, 1, 0.6, -0.4 + 0.2 * i)
    put(timpani(hz(34), 0.55, r), 486, 1, 0.3)
    put(pad([hz(45), hz(49), hz(52), hz(58)], 1.6, 0.16, r, 0.3, 0.4, 900), 531)
    # the plan: the full sneaky groove; the maze = a running arpeggio that dissolves into silence at "follow it"
    riff(583, 850, 0.66)
    arp(738, 850, (62, 65, 69, 74, 69, 65), 0.10, 0.20)
    arp(850, 952, (62, 65, 69, 72, 74, 77, 74, 69), 0.22, 0.12, fout=80)
    put(pad([hz(38), hz(50), hz(57)], 3.2, 0.14, r, 0.5, 1.2, 600), 850)
    put(boom(r, 0.55), 738, 1, 0.2)
    # you don't tell anyone: the thin riff, it stops on "mom"
    riff(956, 1038, 0.5, kicks=False, hats=False, sparse=True)
    put(vibes(hz(61), 0.3, r, 1.6), 1041, 1, 0.6)
    # six months later: warm F major
    put(pad([hz(41), hz(53), hz(57), hz(60), hz(64)], 2.5, 0.20, r, 0.4, 0.5, 1300), 1056)
    put(pad([hz(46), hz(53), hz(58), hz(62), hz(65)], 4.6, 0.18, r, 0.4, 0.6, 1200), 1135)
    for i, (f, m) in enumerate(((1056, 65), (1074, 69), (1092, 72), (1110, 76), (1137, 74), (1155, 70), (1173, 77), (1191, 74), (1218, 70), (1245, 69))):
        put(vibes(hz(m), 0.30, r, 1.4), f, 1, 0.5, 0.3 * (-1) ** i)
    for k, f in enumerate(range(1056, 1262, 36)):
        put(bass((41, 45, 46, 43, 46, 45)[k % 6] - 0, r, 0.45), f, 0.9, 0.05)
        put(brush(0.22, r), f + 18, 1, 0.2, 0.3)
    # "just woke up": everything drops, a sour note; the date
    put(boom(r, 0.85, 37), 1280, 1, 0.3)
    put(pad([hz(38), hz(39), hz(50)], 5.2, 0.17, r, 0.6, 0.6, 500), 1280)
    for f in range(1301, 1442, 36):
        put(heart(r, 0.75), f, 1, 0.05)
    put(vibes(hz(68), 0.3, r, 2.0), 1336, 1, 0.7)
    put(vibes(hz(67), 0.3, r, 2.0), 1375, 1, 0.7)
    put(riser(r, 1.15, 0.2), 1407)
    # the bots: a ticking machine pulse that grows; two hits on "public" / "forever"
    put(boom(r, 0.7), 1442, 1, 0.2)
    for i, f in enumerate(np.arange(1442, 1650, 9)):
        u = i / 23
        put(bass(D2 if (i // 8) % 2 == 0 else 39, r, 0.32 + 0.25 * u, 0.2), f, 0.9, 0.05)
        put(hat(r, 0.06 + 0.06 * u), f + 4.5, 1, 0.1, 0.4)
    arp(1541, 1648, (62, 65, 68, 74, 68, 65), 0.10, 0.26)
    put(pad([hz(38), hz(44), hz(50), hz(53)], 3.6, 0.20, r, 1.0, 0.3, 900), 1541)
    for f, v in ((1613, 0.85), (1643, 1.0)):
        put(boom(r, v), f, 1, 0.3)
        put(timpani(hz(38), 0.7 * v, r), f, 1, 0.35)
    # stolen: wide and dark; then the waiting office, a clock and a slow swell into the dot
    put(pad([hz(26), hz(38), hz(45), hz(53)], 4.7, 0.26, r, 0.5, 0.6, 650), 1655)
    for f in (1655, 1691, 1718, 1755):
        put(timpani(hz(38 if f != 1755 else 34), 0.5 if f != 1718 else 0.8, r), f, 1, 0.4)
    put(boom(r, 0.8), 1718, 1, 0.3)
    put(pad([hz(38), hz(45), hz(46)], 3.4, 0.15, r, 0.5, 0.3, 450), 1798)
    for i, f in enumerate(range(1800, 1896, 15)):
        put(rim(r, 0.18, 2100 if i % 2 else 1700), f, 1, 0.5, 0.2)
    put(riser(r, 1.1, 0.2), 1863)
    put(boom(r, 0.9), 1896, 1, 0.3)
    # the hacker is you: almost nothing, the last hit on "you", then a low drone and a slow heart
    put(pad([hz(26), hz(38), hz(39)], 4.0, 0.16, r, 0.8, 0.35, 380), 1911)
    put(boom(r, 1.0, 36, 3.0), EV["you"], 1, 0.4)
    for f in (1984, 2012):
        put(heart(r, 0.8), f, 1, 0.1)
    out = dry + convolve_st(wet, make_ir(1.9, 7)) * 0.9
    out = hp(out, 28)
    out[:, ns(S(TOTAL - 12)):] *= ramp(N - ns(S(TOTAL - 12)))[::-1]
    return out


# ================================================================ EFFECTS
CUES = []


def effects():
    r = rng(99)
    buf, wet, bed = np.zeros((2, N)), np.zeros((2, N)), np.zeros((2, N))
    L = lambda d, n, *a, **k: load(os.path.join(AS, d, n), *a, **k)
    KM = lambda n: load(os.path.join(GH, "impact-sounds", n))
    KR = lambda n: load(os.path.join(GH, "rpg-audio", n))

    def put(x, f, lufs, name, rev=0.0, p=0.0, fin=0.002, fout=0.04, dur=None, t=True):
        x = st(np.asarray(x, float))
        x = trim(x) if t else x
        x = x[:, : ns(dur)] if dur else x
        x = fades(x, fin, min(fout, x.shape[1] / SR * 0.5))
        m = momentary_max(np.pad(x, ((0, 0), (ns(0.2), ns(0.4)))))
        x = x * dbg(lufs - m)
        if p:
            x = np.stack([x[0] * min(1, 1 - p), x[1] * min(1, 1 + p)])
        place(buf, x, S(f))
        if rev:
            place(wet, x, S(f), rev)
        CUES.append((f, name, lufs))

    def loop(x, f0, f1, lufs, name, fin=0.12, fout=0.12):
        n = ns(S(f1 - f0))
        xf = ns(0.4)
        x = st(np.asarray(x, float))
        y = x.copy()
        while y.shape[1] < n:
            k = min(xf, x.shape[1] // 3)
            u = np.sqrt(ramp(k))
            y = np.concatenate([y[:, :-k], y[:, -k:] * u[::-1] + x[:, :k] * u, x[:, k:]], axis=1)
        y = fades(y[:, :n], fin, fout)
        place(bed, y * dbg(lufs - integrated(y)), S(f0))
        CUES.append((f0, f"bed: {name} to {f1}", lufs))

    def tick(f=2600.0, g=1.0, d=0.03):
        t = tt(d)
        return (np.sin(TAU * f * t) * np.exp(-t / 0.005) + 0.4 * bp(r.standard_normal(len(t)), 2000, 7000) * np.exp(-t / 0.002)) * g

    def key():
        t = tt(0.07)
        a = bp(r.standard_normal(len(t)), 1500, 6000) * np.exp(-t / 0.004)
        b = lp(r.standard_normal(len(t)), 500) * np.exp(-t / 0.012) * 1.6
        return a + b

    def whoosh(d, f0=500, f1=2800, k=0.8):
        n = ns(d)
        u = np.linspace(0, 1, n)
        x = r.standard_normal(n)
        y = bp(x, f0, f0 * 2.5) * (1 - u) + bp(x, f1 * 0.6, f1 * 1.6) * u
        return y * np.sin(np.pi * u ** k) ** 2

    def ding(f, d=1.2):
        t = tt(d)
        return sum(g * np.sin(TAU * f * m * t) * np.exp(-t / (0.35 / m ** 0.5)) for m, g in ((1, 1), (2.01, 0.4), (3.02, 0.18)))

    def low(d, f=46):
        t = tt(d)
        return np.sin(TAU * f * t + 0.6 * np.sin(TAU * 0.7 * t)) + 0.35 * np.sin(TAU * 2 * f * t) + 0.25 * lp(colored(len(t), r, 1.5), 300)

    E = EV
    # ---- ambiences
    loop(L("sfx_inv", "amb_dusk_crickets.mp3"), 0, 315, -38, "night crickets")
    loop(L("sfx_inv", "apartment_tone_loop.mp3"), 315, 583, -41, "room tone")
    loop(low(6.0, 60), 345, 583, -42, "laptop hum")
    loop(low(5.0, 49), 583, 956, -40, "dark space")
    loop(L("sfx_inv", "apartment_tone_loop.mp3"), 956, 1056, -41, "room tone")
    loop(L("sfx_last", "city_morning_birds_loop.mp3"), 1056, 1371, -38, "morning birds outside")
    loop(L("sfx_inv", "apartment_tone_loop.mp3"), 1371, 1442, -42, "room tone")
    loop(low(6.0, 41), 1442, 1653, -37, "maze hum")
    loop(L("sfx_space", "station_hum_loop.mp3"), 1653, 1798, -39, "vault hum")
    loop(L("sfx_space", "lab60s_loop.mp3"), 1798, 1911, -40, "dark office hum")
    loop(L("sfx_inv", "apartment_tone_loop.mp3"), 1911, TOTAL, -42, "room tone")
    # ---- the hook, the stick
    put(L("sfx_ten", "title_whoosh_hit.mp3"), 0, -23, "title hit", fout=0.3, dur=1.2)
    put(whoosh(0.35, 400, 2200), E["grab"] - 5, -25, "the hand snatches")
    put(KR("metalClick.ogg"), E["grab"], -22, "grab: small metal click")
    put(load(os.path.join(AS, "sfx_ten", "k_handleSmallLeather.ogg")), 30, -30, "jacket cloth")
    put(load(os.path.join(AS, "sfx_ten", "k_handleSmallLeather2.ogg")), 138, -28, "thumb wipes the dust")
    put(whoosh(0.4, 600, 2600), E["turn"], -28, "the stick turns over")
    put(L("sfx_sleep", "pen_scribble.mp3"), 222, -27, "marker squeak on the text", dur=0.55, fout=0.1)
    put(L("sfx_sleep", "pen_scribble.mp3", 0.6), 290, -27, "marker squeak 2", dur=0.6, fout=0.1)
    # ---- the laptop
    put(KR("metalLatch.ogg"), E["plug"], -20, "USB slides in")
    put(np.concatenate([ding(660, 0.16), ding(880, 0.5)]), E["wake"], -26, "soft connect chime", rev=0.2)
    for f in E["keys"]:
        put(key(), f, -26 + r.uniform(-1.5, 1), "key", p=r.uniform(-0.2, 0.2), t=False)
    put(L("sfx_luck", "coin_magic_shimmer.mp3"), E["open"], -22, "3,000 BTC shimmer", rev=0.2, dur=2.2, fout=0.8)
    put(L("sfx_inv", "cash_register.mp3"), E["open"] + 2, -22, "unlock ka-ching", dur=1.2, fout=0.3)
    put(L("sfx_hole", "gasp_helmet.mp3"), 476, -27, "he gasps", dur=0.9, fout=0.2)
    put(KM("impactMetal_light_002.ogg"), 506, -32, "chair rolls back")
    # ---- the cashier
    roll = bp(r.standard_normal(ns(1.6)), 900, 4200) * (0.6 + 0.4 * np.sin(TAU * 9 * tt(1.6))) * np.linspace(0.4, 1, ns(1.6))
    put(roll, E["roll0"], -32, "coin rolls on the counter", fin=0.1, fout=0.1, t=False)
    put(KM("impactMetal_heavy_001.ogg"), E["grate"], -18, "steel grate slams", rev=0.35)
    put(KM("impactMetal_medium_003.ogg"), E["grate"] + 4, -24, "grate rattle", rev=0.3)
    t = tt(0.5)
    put(np.sign(np.sin(TAU * 155 * t)) * 0.5 * np.exp(-t / 0.25), E["idlamp"], -27, "ID? buzzer", rev=0.1, t=False)
    put(L("sfx_luck", "coin_clink.mp3"), E["bump"] - 12, -24, "coin bumps, wobbles", dur=0.9, fout=0.3)
    # ---- the maze
    put(L("sfx_luck", "case_cash_spill.mp3"), E["burst"], -23, "coin bursts into hundreds", dur=1.5, fout=0.6, rev=0.15)
    for i in range(26):
        put(tick(2200 + 90 * (i % 9), 1, 0.05), E["boxes"] + i * 1.7, -33, "box tick", p=r.uniform(-0.7, 0.7), t=False)
    put(whoosh(1.2, 400, 3000), E["swap"], -26, "colour wave")
    for i, m in enumerate((74, 77, 81, 86)):
        put(ding(hz(m), 0.6), E["swap"] + i * 6, -31, "colour flip", p=-0.5 + i * 0.33, rev=0.3)
    put(whoosh(1.4, 500, 3600, 0.6), E["race"], -25, "lights race off", p=-0.2)
    put(whoosh(1.2, 700, 3000, 0.6), E["race"] + 34, -28, "lights race 2", p=0.3)
    # ---- nobody knows
    put(load(os.path.join(AS, "sfx_inv", "chips_chew.mp3")), E["noodle"], -31, "eats noodles", dur=1.0, fout=0.2)
    put(L("sfx_ten", "phone_vibrate_carpet.mp3"), E["call"], -25, "mom is calling (buzz)", dur=1.0, fout=0.1)
    put(load(os.path.join(AS, "sfx_ten", "k_impactPlank_medium_001.ogg")), E["facedown"], -23, "phone face down")
    # ---- month 6
    put(KM("impactMetal_light_000.ogg"), 1066, -34, "chair leans back")
    put(L("sfx_sleep", "man_yawn_groan.mp3"), 1074, -30, "relaxed sigh", dur=1.2, fout=0.4)
    for f in (1160, 1172, 1184, 1198, 1205, 1211):
        put(tick(1500, 1, 0.02), f, -34, "scroll tick", t=False)
    put(ding(988, 0.7), E["post"], -27, "the post lands", rev=0.2)
    put(tick(2100), E["tap"], -25, "thumb taps the date", t=False)
    put(whoosh(0.4, 400, 1800), E["tap"] + 6, -28, "the date grows")
    put(L("sfx_inv", "nervous_gulp.mp3"), E["dread"] + 4, -28, "gulp", dur=0.7, fout=0.15)
    put(L("sfx_luck", "case_cash_spill.mp3", rate=0.8), E["flash"] + 2, -26, "flashback: the burst, slower", dur=1.1, fout=0.4, rev=0.5)
    # ---- the bots
    for i in range(30):
        put(tick(900 + 60 * (i % 7), 1, 0.05), E["eyes"] + i * 2.8, -31 + i * 0.1, "eye opens", p=r.uniform(-0.8, 0.8), t=False)
    put(L("sfx_last", "sodium_lamp_on.mp3"), E["relight"], -26, "trails light up", dur=1.6, fout=0.5)
    for f, g in ((E["public"], -20), (E["forever"], -18)):
        put(KM("impactMetal_heavy_003.ogg"), f, g - 4, "power clunk", rev=0.5)
        put(L("sfx_hole", "edge_whoomp.mp3"), f, g, "wave of light", dur=1.2, fout=0.5, rev=0.2)
    # ---- 2016
    put(L("sfx_inv", "vault_door_open.mp3"), E["vault"], -22, "vault door", dur=1.6, fout=0.4, rev=0.25)
    put(load(os.path.join(AS, "sfx_luck", "case_cash_spill.mp3"), rate=0.92), E["stream"], -24, "river of coins", dur=2.0, fout=0.6, rev=0.25)
    put(load(os.path.join(AS, "sfx_inv", "k_handleCoins.ogg")), E["stolen"] + 8, -25, "coins into the stick", rev=0.25)
    put(load(os.path.join(GH, "rpg-audio", "handleCoins2.ogg")), E["stolen"] + 34, -26, "coins into the stick 2", rev=0.25)
    put(KR("metalClick.ogg"), 1786, -24, "the stick is full: click", rev=0.2)
    # ---- the office
    put(L("sfx_space", "panel_ding.mp3"), E["dot"], -22, "the dot wakes", dur=1.2, fout=0.4, rev=0.3)
    put(load(os.path.join(AS, "sfx_ten", "k_handleSmallLeather.ogg")), E["dot"] + 5, -28, "jackets turn")
    # ---- the hacker is you
    sir = lp(L("sfx_ten", "police_whoop_siren.mp3"), 620, 4)
    put(sir, E["police"] + 4, -31, "a far, muffled siren behind the glass", fin=0.3, fout=0.7, dur=2.3, rev=0.35, t=False)
    put(L("sfx_inv", "nervous_gulp.mp3"), 2005, -29, "he swallows", dur=0.7, fout=0.15)
    sfx = buf + convolve_st(wet, make_ir(1.3, 21)) * 0.8
    cut = ns(S(TOTAL - 10))
    for x in (sfx, bed):
        x[:, cut:] *= ramp(N - cut)[::-1]
    return hp(sfx, 35), hp(bed, 35)


# ================================================================ MIX
def activity(v):
    hop = ns(0.005)
    db = 10 * np.log10(ndimage.uniform_filter1d(v ** 2, ns(0.02))[::hop] + 1e-12)
    ref = np.percentile(db[db > -80], 95)
    a = ndimage.maximum_filter1d(np.clip((db - (ref - 30)) / 12, 0, 1), 37)
    e, out = 0.0, np.empty_like(a)
    for i, x in enumerate(a):
        e += (x - e) * (0.34 if x > e else 0.0155)
        out[i] = e
    return np.interp(np.arange(N), np.arange(len(out)) * hop - ns(0.025), out)


def duck(x, act, broad, pres):
    """broadband dip + an extra dip around 2.2 kHz (speech presence) while the voice is on"""
    f, t, Z = signal.stft(x, fs=SR, nperseg=2048)
    a = np.interp(t, np.arange(N) / SR, act)
    band = np.exp(-0.5 * (np.log2(np.maximum(f, 20) / 2200) / 0.95) ** 2)
    _, y = signal.istft(Z * 10 ** (-(broad + pres * band[:, None]) * a[None, :] / 20)[None], fs=SR, nperseg=2048)
    return np.pad(y, ((0, 0), (0, max(0, N - y.shape[1]))))[:, :N]


def limiter(x, ceil_db):
    up = np.abs(signal.resample_poly(x, 4, 1, axis=-1)).max(0)[: 4 * N].reshape(N, 4).max(1)
    g = np.minimum(1.0, dbg(ceil_db) / np.maximum(up, 1e-12))
    g = ndimage.minimum_filter1d(g, 2 * ns(0.004) + 1)
    k = ns(0.06)
    g = np.minimum(g, ndimage.uniform_filter1d(ndimage.minimum_filter1d(g, k), k))
    return x * ndimage.uniform_filter1d(g, ns(0.004))[None]


def main():
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    os.makedirs(AUD, exist_ok=True)
    v = load(os.path.join(VID, "voice", "voice.wav")).mean(0)
    v = np.pad(v, (0, max(0, N - len(v))))[:N]
    v = hp(v, 75)
    v *= dbg(-15.0 - integrated(v))
    act = activity(v)
    m = music()
    m *= dbg(-21.5 - integrated(m))
    # section ride (dB): keeps the words 8+ dB over the bed where the melody sits in the speech band
    ride = [(0, -5), (105, -5), (118, 0), (420, -1), (465, -1), (475, 0), (525, 0), (540, 3), (583, 1), (1045, 1), (1060, -5.5), (1130, -5.5), (1145, -2),
            (1275, -1), (1290, -4), (1436, -4), (1446, 0), (1650, 0), (1660, -3), (1790, -2), (1805, 2), (TOTAL, 2)]
    m *= dbg(np.interp(np.arange(N) / SR * FPS, [x[0] for x in ride], [x[1] for x in ride]))[None]
    s, bed = effects()
    write_wav(os.path.join(AUD, "music.wav"), m)
    write_wav(os.path.join(AUD, "sfx.wav"), s + bed)
    md, sd, bd = duck(m, act, 4.0, 5.0), duck(s, act, 1.5, 4.0), duck(bed, act, 2.0, 2.0)
    mix = st(v) + md + sd + bd
    mix *= dbg(-14.0 - integrated(mix))
    for _ in range(3):
        y = limiter(mix, -1.3)
        mix = mix * dbg(-14.0 - integrated(y))
    y = limiter(mix, -1.3)
    write_wav(os.path.join(AUD, "mix.wav"), y)
    # report: loudness, peak and how far the bed stays under the voice per segment (speech band)
    sb = lambda x: bp(st(x), 300, 5000)
    ks = sorted(SEG.items(), key=lambda kv: kv[1]) + [("end", TOTAL)]
    lines = [f"mix {integrated(y):.1f} LUFS, true peak {true_peak(y):.2f} dBTP, {N / SR:.3f} s"]
    for (k, a), (_, b) in zip(ks, ks[1:]):
        i, j = ns(S(a)), ns(S(b))
        on = act[i:j] > 0.5
        rv, rb = sb(v)[:, i:j][:, on], sb(md + sd + bd)[:, i:j][:, on]
        marg = 10 * np.log10((rv ** 2).mean() / ((rb ** 2).mean() + 1e-12)) if on.any() else float("nan")
        lines.append(f"  {k:<4}{a:5d}-{b:<5d} voice over bed {marg:5.1f} dB | music {integrated(md[:, i:j]):6.1f} | sfx {integrated((sd + bd)[:, i:j]):6.1f}")
    print("\n".join(lines))
    with open(os.path.join(AUD, "cues.txt"), "w", encoding="utf-8") as fh:
        fh.write("\n".join(lines) + "\n\n" + "\n".join(f"{f:7.1f}  {f / FPS:6.2f}s  {l:6.1f}  {n}" for f, n, l in sorted(CUES)))


if __name__ == "__main__":
    main()
