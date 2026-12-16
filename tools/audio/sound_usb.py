# What If 09 "Bitcoin USB": music + effects + mix in ONE compact script (dsp.py / instruments.py helpers are imported read-only).
# All music is synthesized here (original, D minor, 100 bpm: one beat = 18 frames). Effects: our own library (assets/sfx_*),
# Kenney CC0 one-shots and small synths; no new paid generations. Event frames = EV (read from shotsA / shotsB).
#   Draft 3: python tools/audio/sound_usb.py clubbed|heist|heistdark|heistholes -> mix_clubbed.wav / mix_heist.wav (the user's tracks, music_usb3.py); no argument = draft 2
#   python tools/audio/sound_usb.py   -> videos/09-bitcoin-usb/audio/{music,sfx,mix}.wav, cues.txt (-14 LUFS, peak <= -1.2 dBTP)
import glob
import json
import os
import subprocess
import sys
import numpy as np
from scipy import ndimage, signal
from dsp import SR, TAU, ns, tt, dbg, rng, lp, hp, bp, colored, smooth_noise, ramp, fades, phase, pan, st, place, make_ir, convolve_st, \
    integrated, momentary_max, true_peak, write_wav
from music_usb2 import music as score
from music_usb3 import music as track, dark, gate

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
VID = os.path.join(ROOT, "videos", "09-bitcoin-usb")
AUD = os.path.join(VID, "audio")
AS = os.path.join(ROOT, "assets")
GEN = os.path.join(os.path.dirname(ROOT), "Generations")
GH = os.path.join(os.path.dirname(ROOT), "GlitchHistory", "assets", "sfx", "kenney")
FPS, TOTAL = 30, 2046                        # TOTAL, SEG, EV = draft 1 frames; S() maps them to voice v2 (voice/retime_v2.json, from app/.../retime.ts)
MAP = np.array(json.load(open(os.path.join(VID, "voice", "retime_v2.json"))), float)
M2 = lambda f: float(np.interp(f, MAP[:, 0], MAP[:, 1]))
TOTAL2 = int(MAP[-1, 1])
N = ns(TOTAL2 / FPS)
SEG = dict(s1=0, s2=113, s3=315, s4=468, s5=531, s6=583, s7=691, s8=956, s9=1056, s10=1135, s11=1301, s12=1442, s13=1653, s14=1798, s15=1911, s16=1972)
# picture events (absolute frames)
EV = dict(grab=21, goldburst=82, goldland=97, turn=172, plug=333, wake=338, keys=[385, 389, 393, 397, 401, 405, 409], open=422, roll0=588, grate=641, idlamp=675, bump=665,
          burst=738, boxes=764, swap=805, race=850, calm=935, noodle=980, call=1003, facedown=1049, sun=1056, pick=1140, post=1222, tap=1318,
          dread=1385, flash=1421, eyes=1446, relight=1543, public=1613, forever=1643, vault=1653, stream=1672, stolen=1718, dot=1894, you=1961, police=1974)


def S(f):
    return M2(f) / FPS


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
        n = ns(S(f1) - S(f0))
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
    put(L("sfx_luck", "coin_magic_shimmer.mp3"), E["goldburst"] - 4, -21, "gold bursts out of the stick", rev=0.25, dur=1.1, fout=0.4)
    put(L("sfx_luck", "case_cash_spill.mp3"), E["goldburst"] + 4, -21, "coin fountain rains on the street", dur=1.2, fout=0.45, rev=0.2)
    for i in range(9):
        put(L("sfx_luck", "coin_clink.mp3"), E["goldland"] + i * 1.9, -29 + r.uniform(-2, 2), "coin lands", p=r.uniform(-0.7, 0.7), dur=0.35, fout=0.1)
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


MUS = -18.0
RIDE = [(0, 0.5), (112, 0.5), (118, -2), (410, -2), (422, 0), (528, 1), (536, 3.5), (580, 3.5), (590, 1.5), (686, 1.5), (694, -4.5), (738, -6), (950, -6), (960, 5), (1050, 5), (1058, -1.5),
        (1270, 0), (1282, 0), (1304, -5), (1436, -5), (1446, -3), (1650, -3), (1656, 0), (1795, 0), (1802, 1), (1908, 1), (1914, 1), (1968, 0), (1990, -4), (TOTAL, -5)]


# draft 3: how far the voice stays over music + effects in the speech band, dB; s16 (no voice) = plain music loudness, LUFS
TARGET = dict(s1=5.0, s4=7.0, s6=7.5, s13=7.0)
END_LUFS = -19.0


def auto_ride(m, v, act, s, bed, cap=None):
    """one gain per scene (both tracks have loud and quiet parts), glided over 0.7 s; the steps are softened so that the level does not jump"""
    sb = lambda x: bp(st(x), 300, 5000)
    md, o, sv = sb(duck(m, act, 2.5, 4.5)), sb(duck(s, act, 1.5, 4.0) + duck(bed, act, 2.0, 2.0)), sb(v)
    ks = sorted(SEG.items(), key=lambda kv: kv[1]) + [("end", TOTAL)]
    ts, gs = [], []
    for (k, a), (_, b) in zip(ks, ks[1:]):
        i, j = ns(S(a)), ns(S(b))
        on = act[i:j] > 0.5
        P = lambda x: (x[:, i:j][:, on] ** 2).mean()
        if k == "s16":
            g = END_LUFS - integrated(m[:, i:j])
        else:
            room = max(P(sv) * dbg(-TARGET.get(k, 7.5)) ** 2 - P(o), P(sv) * dbg(-11) ** 2)
            g = 10 * np.log10(room / P(md))
        ts += [S(a) + (0.35 if a else 0), S(b) - 0.35]
        gs += [g, g]
    med = float(np.median(gs[:-2]))
    gs = [min(g + 2.2, med + 2.0 + 0.6 * (g - med)) for g in gs[:-2]] + gs[-2:]
    if cap is not None:                                          # a bass-heavy track: also keep its plain loudness in check
        for q, ((k, a), (_, b)) in enumerate(zip(ks, ks[1:])):
            top = cap + dict(s1=3, s4=2, s13=1.5, s16=1).get(k, 0) - integrated(duck(m, act, 2.5, 4.5)[:, ns(S(a)):ns(S(b))])
            gs[2 * q] = gs[2 * q + 1] = min(gs[2 * q], top)
    return dbg(np.interp(np.arange(N) / SR, ts, gs))[None], gs[::2]


def main():
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    which = sys.argv[1] if len(sys.argv) > 1 else ""
    tag = "_" + which if which else ""
    os.makedirs(AUD, exist_ok=True)
    v = load(os.path.join(VID, "voice", "voice_v2.wav")).mean(0)
    v = np.pad(v, (0, max(0, N - len(v))))[:N]
    v = hp(v, 75)
    v *= dbg(-15.0 - integrated(v))
    act = activity(v)
    s, bed = effects()
    if which:
        src = lambda n: load(os.path.join(AUD, "music_src", n))
        solo = None
        if which in ("heistdark", "heistholes"):
            m = dark(src, load(os.path.join(AS, "sfx_space", "heartbeat_inside.mp3"), 0.15, 0.9), N, which == "heistholes")
            if which == "heistholes":
                m, solo = m
        else:
            m = track(which, src, N)
        m *= dbg(MUS - integrated(m))
        g, gs = auto_ride(m, v, act, s, bed, -20.0 if which.startswith("heistd") or solo is not None else None)
        m *= g
        if solo is not None:                                     # the ride is set on the full music; only then the silences are cut
            m = gate(m) + solo
        print("ride:", " ".join(f"{k}{x:+.1f}" for k, x in zip(SEG, gs)))
    else:
        m = score(M2, N)
        m *= dbg(MUS - integrated(m))
        # section ride (dB, draft 1 frames)
        m *= dbg(np.interp(np.arange(N) / SR * FPS, [M2(x[0]) for x in RIDE], [x[1] for x in RIDE]))[None]
    write_wav(os.path.join(AUD, f"music{tag}.wav"), m)
    write_wav(os.path.join(AUD, "sfx.wav"), s + bed)
    md, sd, bd = duck(m, act, 2.5, 4.5), duck(s, act, 1.5, 4.0), duck(bed, act, 2.0, 2.0)
    mix = st(v) + md + sd + bd
    mix *= dbg(-14.0 - integrated(mix))
    for _ in range(3):
        y = limiter(mix, -1.3)
        mix = mix * dbg(-14.0 - integrated(y))
    y = limiter(mix, -1.3)
    write_wav(os.path.join(AUD, f"mix{tag}.wav"), y)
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
    with open(os.path.join(AUD, f"cues{tag}.txt"), "w", encoding="utf-8") as fh:
        fh.write("\n".join(lines) + "\n\n" + "\n".join(f"{f:7.1f}  {f / FPS:6.2f}s  {l:6.1f}  {n}" for f, n, l in sorted(CUES)))


if __name__ == "__main__":
    main()
