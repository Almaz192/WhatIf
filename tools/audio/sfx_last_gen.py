# Sound generators for What If 03 "Last Human" (a copy of sfx_inv_gen.py, which stays untouched; sfx_ant2_gen.py is
# imported read-only for its generic synth helpers). REAL recorded-sounding sounds: assets/sfx_last (ElevenLabs Sound
# Effects v3 generated for this video: empty-city morning birds, pigeons taking off, the plant alarm horn, breakers
# tripping, a turbine winding down, night wind + a far owl, a tap running dry, a pump hall, flies, eating from a tin
# can, a drill, a bike on leaves, autumn wind, deer hooves + a snort, spring field birds; Kenney CC0 foley; two
# Generations lamp sounds), falling back to assets/sfx_inv (the Invisible library: room tone, desert wind, crickets,
# gulp, Kenney steps / doors / creaks ...). Own numpy synthesis for what no recording covers (relay ticks, phone UI,
# cabinet hum, emergency-lamp buzz, power-down blips, far rumbles, gauge needles ...).
import os
import shutil
import subprocess
import numpy as np
from dsp_ant2 import SR, TAU, ns, tt, lp, hp, bp, peq, colored, smooth_noise, fades, phase, pan, st, widen, place
import sfx_ant2_gen as G0
from sfx_ant2_gen import pan_t, addm, texture, grain, ring, cloth, turn_air, low_hit, thermal_switch, thermal_hum, glow_hum, \
    bee_pass, tick, formant_voice, jingle

HERE = os.path.dirname(os.path.abspath(__file__))
ASSET_DIRS = [os.path.join(os.path.dirname(os.path.dirname(HERE)), "assets", d) for d in ("sfx_last", "sfx_inv")]
ASSET_DIR = ASSET_DIRS[0]
FFMPEG = shutil.which("ffmpeg") or os.path.join("G:" + os.sep, "Generations", "tools", "bin", "ffmpeg.exe")

# ================================================================ assets
_A = {}


def asset(name):
    """decode assets/sfx_last (else sfx_inv)/<name>.(mp3|ogg|wav) -> stereo float at SR (cached)"""
    if name not in _A:
        p = next((os.path.join(d, name + e) for d in ASSET_DIRS for e in (".mp3", ".ogg", ".wav") if os.path.exists(os.path.join(d, name + e))), None)
        if p is None:
            raise FileNotFoundError(name)
        r = subprocess.run([FFMPEG, "-v", "error", "-i", p, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True)
        _A[name] = np.frombuffer(r.stdout, np.float32).reshape(-1, 2).T.astype(np.float64)
    return _A[name]


def resample(x, rate):
    if rate == 1.0:
        return x
    n = int(x.shape[1] / rate)
    pos = np.arange(n) * rate
    i0 = np.floor(pos).astype(np.int64)
    fr_ = pos - i0
    i1 = np.minimum(i0 + 1, x.shape[1] - 1)
    return x[:, i0] * (1 - fr_)[None, :] + x[:, i1] * fr_[None, :]


def clip(name, a=0.0, b=None, rate=1.0, fin=0.004, fout=0.03):
    """the slice [a, b) s of an asset (short fades), at playback speed `rate`"""
    x = asset(name)
    i0, i1 = ns(a), (x.shape[1] if b is None else min(x.shape[1], ns(b)))
    return fades(resample(x[:, i0:i1].copy(), rate), fin, fout)


def tame(x, above=8.0, ratio=4.0, win=0.08):
    return G0.tame(x, above, ratio, win)


def _seamless(x, xfade):
    L = x.shape[1]
    X = min(ns(xfade), L // 3)
    u = np.linspace(0, 1, X)
    z = x[:, :L - X].copy()
    z[:, :X] = x[:, :X] * np.sqrt(u)[None, :] + x[:, L - X:] * np.sqrt(1 - u)[None, :]
    return z


_L = {}


def loop(name, n, r, xfade=1.2, rate=1.0, start=None, a=0.0, b=None, tame_db=None):
    """n samples of a seamless loop of the slice [a, b) s of an asset (tail cross-faded into the head); rate = playback
    speed, scalar or per-sample curve (varispeed)"""
    key = (name, a, b, xfade, tame_db)
    if key not in _L:
        x = asset(name)
        x = x[:, ns(a):(x.shape[1] if b is None else ns(b))]
        if tame_db is not None:
            x = tame(x, tame_db)
        _L[key] = _seamless(x, xfade)
    z = _L[key]
    Lz = z.shape[1]
    s0 = float(r.integers(0, Lz)) if start is None else float(ns(start) % Lz)
    if np.isscalar(rate) and rate == 1.0:
        return z[:, (int(s0) + np.arange(n)) % Lz]
    rt = np.broadcast_to(np.asarray(rate, float), (n,))
    pos = s0 + np.concatenate([[0.0], np.cumsum(rt[:-1])])
    i0 = np.floor(pos).astype(np.int64)
    fr_ = pos - i0
    return z[:, i0 % Lz] * (1 - fr_)[None, :] + z[:, (i0 + 1) % Lz] * fr_[None, :]


def fit(x, n):
    """pad / trim the last axis to n samples"""
    x = np.asarray(x, float)
    if x.shape[-1] >= n:
        return x[..., :n]
    return np.pad(x, [(0, 0)] * (x.ndim - 1) + [(0, n - x.shape[-1])])


def onset(x, k=0.25):
    """time (s) of the first sample above k x the peak"""
    m = np.abs(st(x)).max(0)
    return float(np.argmax(m >= k * m.max())) / SR


def kenney(r, base, n_var, rate=None, k=None):
    """one random variant of a Kenney one-shot (k_<base>_00i or k_<base>i), random small varispeed; -> (x, onset)"""
    i = int(r.integers(0, n_var)) if k is None else k
    for nm in (f"k_{base}_{i:03d}", f"k_{base}{i + 1}", f"k_{base}_{i + 1}", f"k_{base}"):
        if any(os.path.exists(os.path.join(d, nm + ".ogg")) for d in ASSET_DIRS):
            break
    else:
        raise FileNotFoundError(f"kenney {base} {i}")
    x = resample(asset(nm), float(r.uniform(0.93, 1.07)) if rate is None else rate)
    x = fades(x, 0.001, 0.02)
    return x, onset(x)


def kstep(r, surface="concrete", weight=1.0, rate=None):
    """a REAL footstep (Kenney CC0 'Impact Sounds': concrete, wood, carpet, snow = gravel crunch); anchor = the heel"""
    x, a = kenney(r, f"footstep_{surface}", 5, rate)
    return x * weight, a


# ================================================================ synth one-shots
def shimmer(r, dur=1.0):
    """the invisibility: a glassy shimmer swelling up (anchor = start): a cloud of high glass partials fading in one by
    one + a rising airy sweep + a soft low 'whum' under it"""
    n = ns(dur + 0.9)
    t = np.arange(n) / SR
    out = np.zeros((2, n))
    for k in range(22):
        f = r.uniform(1900, 7800)
        t0 = r.uniform(0, dur * 0.85)
        e = np.clip((t - t0) / 0.012, 0, 1) * np.exp(-np.maximum(t - t0, 0) / r.uniform(0.25, 0.7))
        y = (np.sin(TAU * f * t + r.uniform(0, TAU)) + 0.2 * np.sin(TAU * 2.76 * f * t)) * e * r.uniform(0.3, 1.0)
        out += pan(y, r.uniform(-0.8, 0.8))
    u = np.clip(t / dur, 0, 1)
    sw = G0.band_sweep(n, r, lambda T: np.interp(T, t, 1200 + 6000 * u ** 1.5), 0.6, 0.9) * (np.sin(np.pi * np.clip(t / (dur + 0.3), 0, 1)) ** 2)
    whum = np.sin(TAU * (90 + 40 * u) * t) * np.sin(np.pi * np.clip(t / (dur + 0.6), 0, 1)) ** 2 * 0.5
    return fades(out * 0.35 + widen(sw, r, 9, 0.7) * 0.6 + st(whum), 0.02, 0.3)


def scan_beep(r, f=2650.0, dur=0.085, g=1.0):
    """a handheld ticket / security scanner beep (bright square-ish tone + a tiny click)"""
    t = tt(dur)
    y = np.sign(np.sin(TAU * f * t)) * 0.35 + np.sin(TAU * f * t) * 0.65
    y = lp(y, 7000, 2) * np.clip(t / 0.003, 0, 1) * np.clip((dur - t) / 0.01, 0, 1)
    ck = r.standard_normal(len(t)) * np.exp(-t / 0.0015) * 0.3
    return fades((y + hp(ck, 1500)) * g, 0.0005, 0.005)


def servo_whirr(r, dur=0.35, f0=170.0, f1=240.0):
    """the ceiling camera turning: a small geared servo motor whirr (rising), a click at the stop"""
    n = ns(dur + 0.08)
    t = np.arange(n) / SR
    u = np.clip(t / dur, 0, 1)
    f = f0 + (f1 - f0) * np.sin(np.pi * u / 2)
    ph = phase(f)
    y = sum(np.sin(k * ph) / k for k in range(1, 14))
    y = bp(y, 250, 5000, 2) * (1 + 0.35 * np.sin(TAU * 38 * t))
    y += bp(colored(n, r, 0.3), 1500, 6000, 1) * 0.25 * (1 + 0.6 * np.sign(np.sin(TAU * 38 * t)))
    e = np.clip(t / 0.02, 0, 1) * np.clip((dur - t) / 0.03, 0, 1)
    ck = np.zeros(n)
    k0 = ns(dur)
    ck[k0:k0 + ns(0.02)] = hp(r.standard_normal(ns(0.02)), 2000) * np.exp(-np.arange(ns(0.02)) / SR / 0.003)
    return fades(y * e * 0.6 + ck * 0.8, 0.002, 0.02)


def ui_pop(r, g=1.0):
    """a soft UI pop (the ticket-app total appears): a round bubbly sine chirp up + a tiny click"""
    t = tt(0.16)
    f = 520 + 700 * (1 - np.exp(-t / 0.02))
    y = np.sin(phase(f)) * np.exp(-t / 0.04) * np.clip(t / 0.002, 0, 1)
    y += 0.3 * np.sin(phase(f * 2.0)) * np.exp(-t / 0.02)
    return fades(y * g, 0.0005, 0.03)


def swish(r, dur=0.18, lo=700.0, hi=4000.0, g=1.0):
    """a quick small whoosh (a toss, a hand, a head turn): band noise sweeping up then down (anchor = the peak, mid)"""
    n = ns(dur)
    t = np.arange(n) / SR
    u = t / dur
    fc = lo + (hi - lo) * np.sin(np.pi * u)
    y = G0.band_sweep(n, r, lambda T: np.interp(T, t, fc), 0.7, 0.8, 256) * np.sin(np.pi * u) ** 2
    return fades(st(y * g), 0.003, 0.01), dur / 2


def net_swish(r, g=1.0):
    """the ball through the net: a crisp 'swish' of cord (bright noise, a quick rattle of the strings)"""
    n = ns(0.32)
    t = np.arange(n) / SR
    e = np.clip(t / 0.01, 0, 1) * np.exp(-t / 0.07)
    y = bp(colored(n, r, 0.2), 2200, 9000, 2) * e * (1 + 0.5 * np.sin(TAU * 31 * t))
    y += bp(colored(n, r, 0.6), 600, 2500, 1) * e * 0.4
    return widen(fades(y * g, 0.001, 0.05), r, 7, 0.6)


def squeak(r, dur=0.09, f0=2100.0, g=1.0):
    """a basketball sneaker squeak on the hardwood: a rough rising chirp"""
    t = tt(dur)
    f = f0 * (1 + 0.25 * t / dur) * (1 + 0.04 * np.sin(TAU * 90 * t))
    y = np.sign(np.sin(phase(f))) * 0.4 + np.sin(phase(f))
    y = bp(y, 1200, 7000, 2) * np.sin(np.pi * t / dur) ** 0.6 * (0.8 + 0.4 * r.random(len(t)))
    return fades(y * g, 0.002, 0.01)


def gasp_h(r, dur=0.42, low=1.0, g=1.0):
    """a human gasp (a sharp breath in through an open mouth): breath noise through 'ha' formants, quick swell + cut;
    low < 1 = a bigger, deeper man, > 1 = a woman"""
    n = ns(dur)
    t = np.arange(n) / SR
    src = colored(n, r, 0.4)
    y = sum(a * G0.reson(src, f * low, q) for f, q, a in ((750, 6, 1.0), (1250, 7, 0.7), (2600, 9, 0.5), (3600, 8, 0.3)))
    y += bp(src, 4000, 9000, 1) * 0.25
    e = np.clip(t / (dur * 0.35), 0, 1) ** 1.4 * np.clip((dur - t) / (dur * 0.25), 0, 1)
    v = np.sin(phase(np.full(n, 190 * low))) * 0.05 * e
    return fades((y / (np.abs(y).max() + 1e-9) * e + v) * g, 0.005, 0.03)


def chuckle(r, n_syl=3, f0=150.0, g=1.0):
    """a soft, warm alien chuckle ('huh-huh-huh', low and kind, a touch higher than a man)"""
    dur = 0.16 * n_syl + 0.2
    pts, vw = [], []
    for k in range(n_syl):
        t0 = 0.16 * k
        pts += [(t0, f0 * (1.08 - 0.05 * k)), (t0 + 0.1, f0 * (0.96 - 0.05 * k))]
        vw += [(t0, "o"), (t0 + 0.08, "u")]
    y = formant_voice(r, dur, pts, vw, breath=0.35, jitter=0.02, tilt=1.4, fscale=1.12)
    t = np.arange(len(y)) / SR
    env = sum(np.exp(-0.5 * ((t - (0.16 * k + 0.06)) / 0.035) ** 2) for k in range(n_syl))
    return fades(y * env * g, 0.005, 0.05)


def blip(r, g=1.0):
    """the friendly alien wave: a tiny soft 'bwip' (two quick sine notes up)"""
    t = tt(0.22)
    f = np.where(t < 0.07, 880.0, 1320.0)
    y = np.sin(phase(f)) * (np.exp(-t / 0.05) * (t < 0.07) + np.exp(-(t - 0.07) / 0.06) * (t >= 0.07)) * np.clip(t / 0.003, 0, 1)
    return fades(y * g, 0.001, 0.04)


def slurp(r, dur=0.45, g=1.0):
    """a sip from a mug: airy slurp with bubbly gurgle"""
    n = ns(dur)
    t = np.arange(n) / SR
    am = 0.55 + 0.45 * np.sin(TAU * (22 + 8 * smooth_noise(n, r, 4.0)) * t)
    y = bp(colored(n, r, 0.3), 900, 3800, 2) * am * np.sin(np.pi * t / dur) ** 0.8
    return fades(y * g, 0.01, 0.06)


def ceramic(r, g=1.0):
    """a mug set down on a table: a short ceramic clink + knock"""
    y = ring(r, 0.35, [r.uniform(1900, 2300), r.uniform(3700, 4200), r.uniform(5600, 6300)], 0.045)
    t = tt(0.35)
    y = y * 0.4 + lp(r.standard_normal(len(t)), 600, 2) * np.exp(-t / 0.01) * 0.8
    return fades(y * g, 0.0005, 0.05)


def horn(r, dur=0.9, g=1.0):
    """the arena scoreboard horn (far, through the hall): a buzzy chord blast"""
    n = ns(dur)
    t = np.arange(n) / SR
    y = sum(np.sign(np.sin(TAU * f * t + r.uniform(0, TAU))) * a for f, a in ((233, 1.0), (294, 0.8), (349, 0.6)))
    y = bp(y, 300, 3500, 2) * np.clip(t / 0.02, 0, 1) * np.clip((dur - t) / 0.08, 0, 1)
    return fades(y * g, 0.002, 0.03)


def paper_flutter(r, dur=0.8, g=1.0):
    """a single banknote fluttering down: soft papery flaps (synth layer under the REAL banknotes)"""
    n = ns(dur)
    t = np.arange(n) / SR
    rate = 9 + 5 * smooth_noise(n, r, 2.0)
    fl = 0.5 + 0.5 * np.sin(phase(rate))
    y = bp(colored(n, r, 0.4), 1800, 9000, 1) * fl ** 3 * np.sin(np.pi * t / dur) ** 0.7
    return fades(y * g, 0.01, 0.08)


# ================================================================ synth beds (n samples)
def fluoro_hum(n, r):
    """night-store lights: 120 Hz mains buzz with harmonics, a faint unsteady ballast whine"""
    t = np.arange(n) / SR
    y = sum((0.9 / k ** 1.3) * np.sin(TAU * 120 * k * t + r.uniform(0, TAU)) for k in range(1, 18))
    y = bp(y, 100, 4000, 1) * (0.85 + 0.15 * smooth_noise(n, r, 0.4))
    y += 0.05 * np.sin(TAU * 7830 * t) * (0.5 + 0.5 * smooth_noise(n, r, 0.2))
    return widen(y * 0.5, r, 13, 0.4)


def lab_hum(n, r):
    """the white underground corridor / lab: ventilation air (pink noise, darkened) + a low 60 Hz hum + a faint whine"""
    t = np.arange(n) / SR
    air = lp(np.stack([colored(n, r, 1.0), colored(n, r, 1.0)]), 900, 2) * (0.9 + 0.1 * smooth_noise(n, r, 0.25))[None, :]
    hum = (np.sin(TAU * 60 * t) + 0.4 * np.sin(TAU * 120 * t + 0.5) + 0.15 * np.sin(TAU * 180 * t)) * 0.25
    wh = 0.015 * np.sin(TAU * 6250 * t)
    return air * 0.6 + st(hum + wh)


def monitor_hum(n, r):
    """the security monitor wall: a soft electronic hum + fine static"""
    t = np.arange(n) / SR
    y = 0.3 * np.sin(TAU * 60 * t) + 0.12 * np.sin(TAU * 15734 * t) + 0.3 * bp(colored(n, r, 0.1), 2000, 9000, 1) * (0.7 + 0.3 * smooth_noise(n, r, 3))
    return widen(y, r, 9, 0.5)


def night_air(n, r):
    """outside the store at night: soft open air + a far car passing now and then"""
    air = lp(np.stack([colored(n, r, 1.2), colored(n, r, 1.2)]), 1400, 2) * 0.5
    t = np.arange(n) / SR
    car = np.zeros(n)
    for t0 in np.arange(r.uniform(0, 3), n / SR, r.uniform(4, 7)):
        d = r.uniform(2.5, 4.0)
        e = np.exp(-0.5 * ((t - t0 - d / 2) / (d / 5)) ** 2)
        car += bp(colored(n, r, 0.9), 150, 1400, 1) * e * 0.6
    return air + st(car)


def clock_ticks(n, r, t0, period=1.0):
    """a wall clock: soft alternating tick / tock once a second (on the absolute second grid)"""
    y = np.zeros(n)
    k0 = int(np.ceil(t0 / period))
    for k in range(k0, k0 + int(n / SR / period) + 2):
        tk = k * period - t0
        if 0 <= tk < n / SR - 0.05:
            G0.put1(y, tick(r, 2600.0 if k % 2 else 2100.0, 1.0, 0.03), tk)
    return y


def heat_view(n, r):
    """the thermal view: sensor hum + soft hiss (sfx_ant2_gen.thermal_hum) + the warm chorus of his glow"""
    return thermal_hum(n, r) + 0.8 * glow_hum(n, r)


# ================================================================ voice v2 additions (wake-up, titles, the night base)
def alarm_beeps(r, dur=0.6, f=3150.0, rate=7.5):
    """a digital alarm clock: bursts of four quick beeps ('beep-beep-beep-beep'), a square-ish tone"""
    t = tt(dur)
    gate = ((t * rate) % 1.0 < 0.5).astype(float) * ((t % 1.0) < 0.55)
    y = (0.6 * np.sin(TAU * f * t) + 0.4 * np.sign(np.sin(TAU * f * t))) * gate
    y = lp(y, 7000, 2)
    return fades(y, 0.001, 0.01)


def dawn_air(n, r, birds=1.0):
    """morning outside the window: soft air + a few small birds (sfx_ant2_gen.dawn_air)"""
    return G0.dawn_air(n, r, birds)


def title_whoosh(r, dur=0.32):
    """a subtle air whoosh for a title popping in (anchor = the peak)"""
    return swish(r, dur, 450, 2600, 1.0)


def searchlight_hum(n, r):
    """big searchlights on towers: a deep electrical arc hum + a slow sweep whir"""
    t = np.arange(n) / SR
    y = sum((0.8 / k) * np.sin(TAU * 100 * k * t + r.uniform(0, TAU)) for k in range(1, 9))
    y = bp(y, 90, 2500, 1) * (0.8 + 0.2 * np.sin(TAU * 0.15 * t))
    y += 0.25 * bp(colored(n, r, 0.6), 300, 3000, 1) * (0.5 + 0.5 * np.sin(TAU * 0.11 * t + 1.0))
    return widen(y * 0.5, r, 13, 0.5)


def device_hum(n, r):
    """the alien scientists' test device: an unsettling wobbling tone (two detuned sines + a ring-mod shimmer) + a whine"""
    t = np.arange(n) / SR
    wob = 1 + 0.02 * np.sin(TAU * 5.5 * t)
    y = np.sin(phase(np.full(n, 220.0) * wob)) + 0.7 * np.sin(phase(np.full(n, 233.0) * wob))
    y += 0.3 * np.sin(TAU * 1760 * t) * np.sin(TAU * 7 * t) + 0.06 * np.sin(TAU * 5200 * t)
    return widen(y * 0.4, r, 9, 0.6)


def device_scan(r, n_beeps=5, f0=1400.0):
    """the device scanning him: rising electronic chirps"""
    out = np.zeros(ns(0.12 * n_beeps + 0.3))
    for k in range(n_beeps):
        t = tt(0.08)
        f = f0 * (1 + 0.08 * k) * (1 + 0.5 * t / 0.08)
        y = np.sin(phase(f)) * np.exp(-t / 0.03) * np.clip(t / 0.002, 0, 1)
        G0.put1(out, y, 0.12 * k)
    return fades(out, 0.001, 0.05)


def klaxon(n, r, period=1.6):
    """the base alarm: a two-tone wailing siren (rising / falling), far through concrete"""
    t = np.arange(n) / SR
    u = (t % period) / period
    f = 480 + 260 * np.sin(np.pi * u)
    y = np.sign(np.sin(phase(f))) * 0.5 + np.sin(phase(f))
    y = bp(y, 300, 3000, 2)
    return widen(y * 0.4, r, 17, 0.6)


def pew(r, f0=2600.0, g=1.0):
    """a synth blaster transient layer: a fast falling zap + a crackle (under the REAL blaster slice)"""
    t = tt(0.22)
    f = 300 + f0 * np.exp(-t / 0.035)
    y = (np.sin(phase(f)) + 0.4 * np.sign(np.sin(phase(f * 1.5)))) * np.exp(-t / 0.06) * np.clip(t / 0.001, 0, 1)
    y += hp(r.standard_normal(len(t)), 2500) * np.exp(-t / 0.02) * 0.4
    return fades(y * g, 0.0005, 0.03)


# ================================================================ final frames (agents W / D2): the lab and the chase
def probe_zap(r, dur=0.45, g=1.0):
    """an alien test probe zapping the glowing specimen: an electric arc (mains-buzz-modulated crackle) with a bright
    snap at the start and a fizzing tail"""
    n = ns(dur)
    t = np.arange(n) / SR
    buzz = 0.55 + 0.45 * np.sign(np.sin(TAU * 120 * t)) * np.abs(np.sin(TAU * 60 * t))
    crk = np.zeros(n)
    for _ in range(int(60 * dur)):
        k = int(r.integers(0, n - ns(0.004)))
        crk[k:k + ns(0.004)] += r.standard_normal(ns(0.004)) * np.exp(-np.arange(ns(0.004)) / SR / 0.0008) * r.uniform(0.3, 1.0)
    arc = bp(colored(n, r, 0.2), 1800, 9000, 2) * buzz * 0.5 + hp(crk, 1500) * 0.9
    tone = np.sin(TAU * 240 * t + 0.6 * np.sin(TAU * 60 * t)) * 0.25
    e = np.clip(t / 0.003, 0, 1) * np.exp(-t / (dur * 0.45))
    snap = hp(r.standard_normal(n), 3000) * np.exp(-t / 0.006) * 0.8
    return fades((arc + tone) * e * g + snap * g, 0.0005, 0.06)


def spark_hit(r, g=1.0):
    """a blaster bolt hitting the wall: a sharp crack + a shower of sparks crackling down (anchor = start)"""
    n = ns(0.7)
    t = np.arange(n) / SR
    crack = (hp(r.standard_normal(n), 1200) * np.exp(-t / 0.008) + np.sin(TAU * 140 * t) * np.exp(-t / 0.03) * 0.6)
    sp = np.zeros(n)
    for _ in range(40):
        t0 = r.uniform(0.01, 0.5) ** 1.3
        k = ns(t0)
        m = ns(0.003)
        if k + m < n:
            sp[k:k + m] += r.standard_normal(m) * np.exp(-np.arange(m) / SR / 0.0006) * r.uniform(0.2, 0.8) * np.exp(-t0 / 0.25)
    y = crack * 0.9 + hp(sp, 3500) * 0.8
    return fades(y * g, 0.0003, 0.05)


def charge_whine(r, dur=0.4, n_guns=4, g=1.0):
    """the aliens' blasters charging up: several detuned rising electric whines (+ a little crackle) ending in a held
    ready-hum (anchor = start)"""
    n = ns(dur + 0.25)
    t = np.arange(n) / SR
    u = np.clip(t / dur, 0, 1)
    out = np.zeros((2, n))
    for k in range(n_guns):
        f = (420 + 2100 * u ** 1.6) * r.uniform(0.94, 1.06)
        y = np.sin(phase(f)) + 0.35 * np.sin(phase(f * 2.01)) + 0.15 * np.sign(np.sin(phase(f * 0.5)))
        y *= 1 + 0.25 * np.sin(TAU * r.uniform(18, 26) * t)
        y += bp(r.standard_normal(n), 2500, 8000, 1) * 0.08 * u
        out += pan(y, -0.6 + 1.2 * k / max(1, n_guns - 1)) * r.uniform(0.6, 1.0)
    e = np.clip(t / (dur * 0.8), 0, 1) ** 1.5 * np.clip((dur + 0.25 - t) / 0.12, 0, 1)
    return fades(out * e[None, :] * 0.35 * g, 0.005, 0.05)


def bed_creak(r, rate=0.8, k=None):
    """a bed frame / mattress creak (a REAL Kenney creak, slowed)"""
    x, a = kenney(r, "creak", 3, rate, k)
    return lp(x if x.ndim == 1 else x.mean(0), 3500, 1), a


# ================================================================ What If 03 "Last Human": own synthesis
def relay_tick(r, g=1.0):
    """the amber signal's relay inside its metal controller box: a dry mechanical click + a small box resonance"""
    t = tt(0.12)
    click = hp(r.standard_normal(len(t)), 1800) * np.exp(-t / 0.0025)
    box = np.sin(TAU * 1250 * t) * np.exp(-t / 0.012) * 0.35 + np.sin(TAU * 310 * t) * np.exp(-t / 0.02) * 0.4
    return fades((click + box) * g, 0.0003, 0.02)


def phone_tick(r, f=2100.0, g=1.0):
    """a signal bar going out on the phone: a soft, short UI tick"""
    t = tt(0.07)
    y = np.sin(TAU * f * t) * np.exp(-t / 0.012) + 0.25 * np.sin(TAU * 2 * f * t) * np.exp(-t / 0.006)
    return fades(y * g, 0.0008, 0.02)


def no_service_blip(r, g=1.0):
    """'No service': a gentle two-note falling error blip (E6 -> C6), soft sine with a little body"""
    out = np.zeros(ns(0.45))
    for k, (f, t0) in enumerate(((1318.5, 0.0), (1046.5, 0.13))):
        t = tt(0.25)
        y = (np.sin(TAU * f * t) + 0.3 * np.sin(TAU * 2 * f * t)) * np.clip(t / 0.004, 0, 1) * np.exp(-t / 0.09)
        G0.put1(out, y * (1.0 if k == 0 else 0.85), t0)
    return fades(out * g, 0.001, 0.05)


def cabinet_hum(n, r):
    """the tower's battery / rectifier cabinet: a 50 Hz transformer hum with harmonics + a small cooling fan"""
    t = np.arange(n) / SR
    y = sum((0.9 / k ** 1.2) * np.sin(TAU * 50 * k * t + r.uniform(0, TAU)) for k in (2, 3, 4, 6, 8))
    fan = bp(colored(n, r, 0.4), 500, 4000, 1) * (1 + 0.25 * np.sin(TAU * 41 * t)) * 0.35
    return widen((y * 0.5 + fan) * 0.6, r, 11, 0.4)


def power_die(r, dur=0.35, f0=110.0, g=1.0):
    """a machine losing power: a relay clack + its hum dropping away in pitch (anchor = the clack)"""
    t = tt(dur + 0.1)
    f = f0 * np.exp(-t / (dur * 0.5)) + 18
    y = np.sin(phase(f)) * np.exp(-t / (dur * 0.6)) * 0.8 + 0.3 * np.sin(phase(3 * f)) * np.exp(-t / (dur * 0.3))
    ck = hp(r.standard_normal(len(t)), 1500) * np.exp(-t / 0.003) * 0.7
    return fades((y + ck) * g, 0.0005, 0.05)


def beacon_whir(n, r):
    """rotating warning beacons: a small motor whir + the slow rotation's amplitude sweep"""
    t = np.arange(n) / SR
    m = bp(colored(n, r, 0.5), 300, 2200, 1) * 0.5 + 0.3 * np.sin(TAU * 95 * t) + 0.15 * np.sin(TAU * 190 * t)
    return widen(m * (0.65 + 0.35 * np.sin(TAU * 1.3 * t)) * 0.5, r, 9, 0.6)


def panels_die(r, g=1.0):
    """the control-room panels die: an electronic power-down (a falling whistle) + crackle of static"""
    t = tt(0.6)
    f = 80 + 1400 * np.exp(-t / 0.12)
    y = np.sin(phase(f)) * np.exp(-t / 0.25) * 0.5
    y += hp(r.standard_normal(len(t)), 3000) * np.exp(-t / 0.05) * 0.4 * (r.random(len(t)) < 0.3)
    return fades(y * g, 0.001, 0.08)


def far_rumble(r, dur=1.6, f=38.0, g=1.0):
    """a far power-down boom over the city: a low thud + rolling low-passed rumble (anchor = start)"""
    n = ns(dur)
    t = np.arange(n) / SR
    thud = np.sin(TAU * f * (1 + 0.4 * np.exp(-t / 0.08)) * t) * np.exp(-t / 0.5)
    roll = lp(colored(n, r, 1.6), 180, 2) * (np.clip(t / 0.08, 0, 1) * np.exp(-t / (dur * 0.45)))
    roll = roll / (np.abs(roll).max() + 1e-9)
    return fades((thud * 0.7 + roll * 0.8) * g, 0.01, 0.3)


def city_mains(n, r):
    """the city's last electric hum at dusk (streetlights, substations), heard far off: a faint 100 / 150 Hz drone"""
    t = np.arange(n) / SR
    y = 0.6 * np.sin(TAU * 100 * t) + 0.35 * np.sin(TAU * 150 * t + 1.0) + 0.2 * np.sin(TAU * 200 * t + 2.0)
    y = y * (0.85 + 0.15 * smooth_noise(n, r, 0.3)) + 0.15 * lp(colored(n, r, 1.2), 400, 1)
    return widen(lp(y, 900, 1) * 0.4, r, 21, 0.5)


def gauge_drop(r, dur=0.47, g=1.0):
    """a pressure gauge needle sinking to zero: tiny mechanical ticks slowing down + a soft stop"""
    out = np.zeros(ns(dur + 0.15))
    tk, k = 0.0, 0
    while tk < dur:
        G0.put1(out, tick(r, 3800 - 60 * k, 0.25 + 0.03 * k, 0.012), tk)
        tk += 0.02 + 0.012 * k
        k += 1
    G0.put1(out, tick(r, 1600, 0.8, 0.03), dur)
    return fades(out * g, 0.0005, 0.03)


def exhale(r, dur=0.5, low=1.0, g=1.0):
    """a soft breath out ('hah'): breath noise through open-vowel formants, quick attack, slow decay"""
    n = ns(dur)
    t = np.arange(n) / SR
    src = colored(n, r, 0.5)
    y = sum(a * G0.reson(src, f * low, q) for f, q, a in ((700, 5, 1.0), (1150, 6, 0.6), (2500, 8, 0.35)))
    y += bp(src, 3000, 8000, 1) * 0.15
    e = np.clip(t / 0.03, 0, 1) * np.exp(-t / (dur * 0.4))
    return fades(y / (np.abs(y).max() + 1e-9) * e * g, 0.005, 0.05)


def grass_breeze(n, r):
    """a breeze moving through long grass, close: soft broadband rustle in slow swells, a little low air"""
    t = np.arange(n) / SR
    sw = 0.45 + 0.55 * np.clip(smooth_noise(n, r, 0.25) * 0.5 + 0.5, 0, 1)
    rust = bp(colored(n, r, 0.3), 1800, 9000, 1) * (0.6 + 0.4 * smooth_noise(n, r, 7.0))
    air = lp(colored(n, r, 1.5), 300, 1) * 0.4
    return widen((rust * 0.6 + air) * sw, r, 15, 0.8)


def tin_scrape(r, dur=0.25, g=1.0):
    """a tin can slid off a shelf: a short gritty metal scrape"""
    n = ns(dur)
    t = np.arange(n) / SR
    y = bp(r.standard_normal(n), 2500, 7000, 2) * (0.6 + 0.4 * (r.random(n) < 0.4)) * np.sin(np.pi * np.clip(t / dur, 0, 1))
    y += np.sin(TAU * 2900 * t) * 0.15 * np.sin(np.pi * np.clip(t / dur, 0, 1))
    return fades(y * g, 0.005, 0.03)
