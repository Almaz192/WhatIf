# Sound generators for What If 05 "No Sleep" (a copy of sfx_ten_gen.py, which stays untouched; REAL recordings first: assets/sfx_sleep
# = ElevenLabs SFX v3 generated for this video (baby crying, guitar, sash window, snoring, diner door bell, clock, calendar tear,
# pan sizzle + flame, dumbbells, wedding cheer, laughs ...) + Kenney CC0 foley, then sfx_ten / sfx_last / sfx_inv / sfx;
# sfx_ant2_gen.py and sfx_last_gen.py are imported read-only for their synth helpers; the old header follows:
# sfx_last_gen.py and sfx_ant2_gen.py are imported read-only for their synth helpers). REAL recorded-sounding sounds:
# assets/sfx_ten (ElevenLabs Sound Effects v3 generated for this video: morning city traffic, police sirens, a tyre
# screech, the armored truck hitting the pothole, cash bags thudding, a diner, a car wash, an airport hall, a razor, a
# car passing, handcuffs, a coffee cup dropped, a motel room; copies of Generations / Glitch History ElevenLabs sounds:
# glasses folding, paper rustle, phone vibrating, drawers, a museum crowd murmur; Kenney CC0 foley), falling back to
# assets/sfx_last and assets/sfx_inv (room tone, birds, wind, banknotes, cash register, Kenney steps / cloth / clicks).
# Own numpy synthesis for what no recording covers (scanner / alarm beeps, UI blips and chimes, a till bell, the police
# light hum, monitor hum, floorboard creaks, the vent grille, curtain rings, chair casters, grunts, a tension tick ...).
import os
import shutil
import subprocess
import numpy as np
from dsp_ant2 import SR, TAU, ns, tt, lp, hp, bp, peq, colored, smooth_noise, fades, phase, pan, st, widen, place
import sfx_ant2_gen as G0
from sfx_ant2_gen import pan_t, addm, texture, grain, ring, cloth, turn_air, low_hit, tick, formant_voice
from sfx_last_gen import scan_beep, swish, gasp_h, exhale, ceramic, fluoro_hum, monitor_hum, clock_ticks, relay_tick,     phone_tick, ui_pop, tin_scrape, paper_flutter, power_die, servo_whirr, lab_hum

HERE = os.path.dirname(os.path.abspath(__file__))
ASSET_DIRS = [os.path.join(os.path.dirname(os.path.dirname(HERE)), "assets", d) for d in ("sfx_sleep", "sfx_ten", "sfx_last", "sfx_inv", "sfx")]
ASSET_DIR = ASSET_DIRS[0]
FFMPEG = shutil.which("ffmpeg") or os.path.join("G:" + os.sep, "Generations", "tools", "bin", "ffmpeg.exe")

# ================================================================ assets
_A = {}


def asset(name):
    """decode assets/sfx_sleep (else sfx_ten, sfx_last, sfx_inv, sfx)/<name>.(mp3|ogg|wav) -> stereo float at SR (cached)"""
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



# ================================================================ What If 04 "Ten Million": own synthesis
def alarm_beep(r, n_beeps=2, f=880.0, gap=0.16, dur=0.12, g=1.0):
    """passport control flags him: a low, hard two-tone error buzzer (square-ish, slightly detuned), n short beeps"""
    out = np.zeros(ns(n_beeps * (dur + gap) + 0.15))
    for k in range(n_beeps):
        t = tt(dur)
        y = np.sign(np.sin(TAU * f * t)) * 0.5 + 0.5 * np.sign(np.sin(TAU * f * 1.26 * t + 0.4))
        y = lp(y, 5000, 2) * np.clip(t / 0.003, 0, 1) * np.clip((dur - t) / 0.008, 0, 1)
        G0.put1(out, y, k * (dur + gap))
    return fades(out * g, 0.0005, 0.02)


def chime(r, notes=(1318.5, 1760.0), step=0.075, g=1.0):
    """a soft app chime (booking confirmed): two round sine notes up, a little bell overtone"""
    out = np.zeros(ns(step * len(notes) + 0.7))
    for k, f in enumerate(notes):
        t = tt(0.6)
        y = (np.sin(TAU * f * t) + 0.18 * np.sin(TAU * 2.76 * f * t) * np.exp(-t / 0.05)) * np.exp(-t / 0.18) * np.clip(t / 0.003, 0, 1)
        G0.put1(out, y * (1.0 if k else 0.8), k * step)
    return fades(out * g, 0.001, 0.05)


def alert_blip(r, g=1.0):
    """a red warning pops on the bank monitor: a short descending double 'bdup' error blip"""
    out = np.zeros(ns(0.4))
    for k, (f, t0) in enumerate(((990.0, 0.0), (740.0, 0.09))):
        t = tt(0.16)
        y = (0.7 * np.sin(TAU * f * t) + 0.3 * np.sign(np.sin(TAU * f * t))) * np.exp(-t / 0.05) * np.clip(t / 0.002, 0, 1)
        G0.put1(out, lp(y, 6000, 1), t0)
    return fades(out * g, 0.0005, 0.03)


def till_bell(r, f=2350.0, g=1.0):
    """the cash drawer's little bell (ding): a bright struck bell, inharmonic partials, long-ish ring"""
    t = tt(1.2)
    y = sum(a * np.exp(-t / tau) * np.sin(TAU * f * m * t + r.uniform(0, TAU)) for m, a, tau in ((1.0, 1.0, 0.45), (2.32, 0.45, 0.2), (4.1, 0.25, 0.08), (5.4, 0.12, 0.05)))
    y += hp(r.standard_normal(len(t)), 3000) * np.exp(-t / 0.001) * 0.3
    return fades(y * np.clip(t / 0.0008, 0, 1) * g, 0.0003, 0.1)


def pad_click(r, g=1.0):
    """a laptop trackpad click: a tight plastic tick with a tiny low body"""
    t = tt(0.05)
    y = hp(r.standard_normal(len(t)), 2500) * np.exp(-t / 0.0012) + np.sin(TAU * 420 * t) * np.exp(-t / 0.006) * 0.5
    return fades(y * g, 0.0002, 0.01)


def tension_tick(r, g=1.0):
    """the waitress's stare: one dry clock tick + a soft low thump under it (anchor = the tick)"""
    t = tt(0.5)
    tk = hp(r.standard_normal(len(t)), 2000) * np.exp(-t / 0.0015) + np.sin(TAU * 1900 * t) * np.exp(-t / 0.01) * 0.4
    th = np.sin(TAU * 55 * t * (1 + 0.3 * np.exp(-t / 0.02))) * np.exp(-t / 0.15) * np.clip(t / 0.004, 0, 1)
    return fades(tk * 0.6 + th * 0.9, 0.0003, 0.05) * g


def creak(r, dur=0.6, f0=170.0, g=1.0):
    """a floorboard / old wood creak: a slow stick-slip (irregular pulses at ~f0) through wood resonances"""
    n = ns(dur)
    t = np.arange(n) / SR
    f = f0 * (1 + 0.25 * smooth_noise(n, r, 3.0)) * (1 + 0.2 * np.sin(np.pi * t / dur))
    ph = phase(f)
    pulses = np.maximum(np.sin(ph), 0) ** 12 * (0.6 + 0.4 * smooth_noise(n, r, 25.0))
    y = sum(G0.reson(pulses, fr_, q) * a for fr_, q, a in ((420, 8, 1.0), (980, 10, 0.6), (1900, 12, 0.35), (3100, 14, 0.2)))
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.7
    y = y / (np.abs(y).max() + 1e-9) * e
    return fades(y * g, 0.01, 0.05)


def grille_scrape(r, dur=0.5, g=1.0):
    """the vent: a bag shoved into a sheet-metal duct - a hollow tinny scrape with the duct ringing"""
    n = ns(dur)
    t = np.arange(n) / SR
    fr_ = bp(colored(n, r, 0.4), 600, 6000, 2) * (0.5 + 0.5 * np.abs(smooth_noise(n, r, 14.0)))
    duct = sum(G0.reson(fr_, f, 25) * a for f, a in ((310, 1.0), (640, 0.7), (1150, 0.5), (2300, 0.3)))
    y = fr_ * 0.5 + duct / (np.abs(duct).max() + 1e-9) * 0.7
    e = np.clip(t / 0.03, 0, 1) * np.clip((dur - t) / 0.08, 0, 1)
    return fades(y / (np.abs(y).max() + 1e-9) * e * g, 0.005, 0.04)


def curtain_rings(r, dur=0.45, n_rings=9, g=1.0):
    """a shower curtain drawn: metal rings sliding along the rod (a run of tiny bright clicks) + plastic swish"""
    n = ns(dur + 0.1)
    out = np.zeros(n)
    for k in range(n_rings):
        t0 = dur * (k / n_rings) ** 0.8 + r.uniform(-0.01, 0.01)
        G0.put1(out, ring(r, 0.05, [r.uniform(3200, 4400), r.uniform(6500, 7600)], 0.008, 0.4) * r.uniform(0.4, 1.0), max(0.0, t0))
    t = np.arange(n) / SR
    sw = bp(colored(n, r, 0.5), 1500, 8000, 1) * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.5 * 0.5
    return fades(out + sw * 0.6, 0.002, 0.04) * g


def caster_roll(r, dur=0.6, g=1.0):
    """an office chair pushed back: casters rolling on a hard floor (a low rumbly grind) + a seat creak at the start"""
    n = ns(dur)
    t = np.arange(n) / SR
    rumble = lp(colored(n, r, 1.0), 900, 2) * (0.6 + 0.4 * np.sin(TAU * 23 * t) ** 2)
    grit = texture(n, r, 220 + 0 * t, [grain(r, 0.004, 800, 5000, 0.0012) for _ in range(5)], sigma=0.6) * 0.3
    e = np.clip(t / 0.04, 0, 1) * np.exp(-t / (dur * 0.6))
    y = (rumble / (np.abs(rumble).max() + 1e-9) + grit) * e
    G0.put1(y, creak(r, 0.25, 230, 0.4), 0.0)
    return fades(y * g, 0.003, 0.05)


def grunt(r, dur=0.35, low=1.0, g=1.0):
    """an effort grunt ('hnh!'): a short voiced push through closed vowels + breath, pitch falling"""
    pts = [(0.0, 150 * low), (dur * 0.3, 165 * low), (dur, 110 * low)]
    y = formant_voice(r, dur, pts, [(0.0, "u"), (dur, "e")], breath=0.4, jitter=0.03, tilt=1.4, fscale=0.95)
    t = np.arange(len(y)) / SR
    e = np.clip(t / 0.02, 0, 1) * np.exp(-t / (dur * 0.45))
    return fades(y / (np.abs(y).max() + 1e-9) * e * g, 0.003, 0.04)


def strain(r, dur=0.5, g=1.0):
    """lifting a 50-pound bag: a held strained 'nnngh' (low, through the nose) rising in effort"""
    pts = [(0.0, 120), (dur, 150)]
    y = formant_voice(r, dur, pts, [(0.0, "u"), (dur, "u")], breath=0.5, jitter=0.04, tilt=1.6, fscale=0.9)
    t = np.arange(len(y)) / SR
    e = np.clip(t / (dur * 0.5), 0, 1) ** 1.3 * np.clip((dur - t) / 0.06, 0, 1)
    return fades(y / (np.abs(y).max() + 1e-9) * e * g, 0.01, 0.04)


def foam_blast(r, dur=1.3, g=1.0):
    """the foam cannon hits the car: a pressurised hiss burst + wet fizzing bubbles (anchor = start)"""
    n = ns(dur)
    t = np.arange(n) / SR
    hiss = bp(colored(n, r, 0.2), 1500, 11000, 2) * np.clip(t / 0.015, 0, 1) * np.exp(-t / (dur * 0.5))
    fizz = texture(n, r, 900 * np.exp(-t / 0.8) + 40, [grain(r, 0.003, 2500, 9000, 0.0009) for _ in range(6)], sigma=0.5) * 0.6
    thump = np.sin(TAU * 70 * t) * np.exp(-t / 0.05) * 0.6
    return widen(fades(hiss + fizz + thump, 0.002, 0.2) * g, r, 9, 0.6)


def police_glow(n, r):
    """the flashback: a police car parked outside the diner at night - no siren, only its light bar: a faint electrical
    hum swelling with each red / blue sweep (~1.4 Hz), heard through the glass"""
    t = np.arange(n) / SR
    sw = 0.5 + 0.5 * np.sin(TAU * 1.4 * t) ** 2
    y = (0.5 * np.sin(TAU * 120 * t) + 0.25 * np.sin(TAU * 240 * t + 0.4) + 0.15 * bp(colored(n, r, 0.6), 300, 2500, 1)) * sw
    y += lp(colored(n, r, 1.4), 250, 2) * 0.4
    return widen(lp(y, 2500, 1) * 0.5, r, 13, 0.6)


def bathroom_tone(n, r):
    """a small tiled bathroom: dark room tone (pink air, a faint fan) + a slow drip from the tap"""
    t = np.arange(n) / SR
    air = lp(np.stack([colored(n, r, 1.1), colored(n, r, 1.1)]), 1200, 2) * 0.5
    fan = bp(colored(n, r, 0.5), 200, 1800, 1) * (1 + 0.15 * np.sin(TAU * 29 * t)) * 0.12
    drip = np.zeros(n)
    for t0 in np.arange(r.uniform(0.3, 1.0), n / SR, 1.9):
        k = ns(t0)
        tl = tt(0.08)
        d = np.sin(phase(1200 + 900 * np.exp(-tl / 0.01))) * np.exp(-tl / 0.02)
        if k + len(d) < n:
            drip[k:k + len(d)] += d * r.uniform(0.5, 1.0)
    return air + st(fan + drip * 0.25)


def kitchen_far(n, r):
    """the closed diner at night: the fridge compressor through the kitchen door, low"""
    t = np.arange(n) / SR
    y = 0.5 * np.sin(TAU * 50 * t) + 0.25 * np.sin(TAU * 100 * t + 0.5) + 0.3 * lp(colored(n, r, 1.0), 400, 1)
    return widen(y * (0.9 + 0.1 * smooth_noise(n, r, 0.2)) * 0.5, r, 17, 0.5)


def thaw_drips(n, r, rate=2.5):
    """the snow melting outside the window (time lapse): drips and a soft trickle"""
    out = np.zeros(n)
    tm = r.uniform(0.05, 0.3)
    while tm < n / SR - 0.1:
        tl = tt(0.07)
        d = np.sin(phase(r.uniform(900, 2200) * (1 + np.exp(-tl / 0.008)))) * np.exp(-tl / 0.018)
        G0.put1(out, d * r.uniform(0.3, 1.0), tm)
        tm += r.exponential(1.0 / rate)
    tr = bp(colored(n, r, 0.4), 1500, 6000, 1) * (0.5 + 0.5 * smooth_noise(n, r, 4.0)) * 0.15
    return widen(lp(out + tr, 5000, 1), r, 9, 0.7)


# ================================================================ v4 ending (2026-12-07): the gas station, the bank back room, the evidence bag
def pump_run(r, dur=0.8, g=1.0):
    """the fuel pump running (motor hum, the flow in the hose, the display's counter ticking over), stopping dead at the
    end: the motor drops away (mono; anchor = the stop, i.e. `dur`)"""
    n = ns(dur + 0.3)
    t = np.arange(n) / SR
    f = np.where(t < dur, 118.0, 118.0 * np.exp(-np.maximum(t - dur, 0) / 0.09) + 25.0)
    ph = phase(f)
    motor = bp(sum(np.sin(k * ph) / k ** 1.2 for k in range(1, 10)), 90, 2500, 1) * 0.5
    flow = bp(colored(n, r, 0.6), 300, 2200, 1) * 0.35 * (0.85 + 0.15 * smooth_noise(n, r, 6.0))
    on = np.where(t < dur, np.clip(t / 0.2, 0, 1), np.exp(-np.maximum(t - dur, 0) / 0.05))
    ticks = np.zeros(n)
    for t0 in np.arange(0.03, dur - 0.02, 0.06):
        G0.put1(ticks, tick(r, 3300, 0.22, 0.02), t0)
    return fades((motor + flow) * on * g + ticks * g, 0.01, 0.05)


def car_door(r, g=1.0):
    """a car door pushed shut: a REAL Kenney door close slowed + darkened (the body), a low thump of the car body, the
    latch (REAL Kenney metalLatch); stereo, anchor = the slam"""
    x, a = kenney(r, "doorClose", 1, rate=0.74, k=0)
    y = lp(x, 2600, 1)
    n = y.shape[1]
    tl = tt(0.25)
    th = np.sin(TAU * 64 * tl) * np.exp(-tl / 0.08) * 0.6
    place(y, th, a)
    la, la0 = kenney(r, "metalLatch", 1, rate=0.85, k=0)
    place(y, hp(la, 1200, 1) * 0.35, a + 0.012 - la0)
    return fades(y[:, :n] * g, 0.001, 0.05), a


def bill_counter(r, dur=3.9, g=1.0):
    """a banknote counting machine: its motor whirring up, the bills riffling through (grains of the REAL
    banknotes_rustle flick, ~26 per second, crisp), stopping dead at `dur` (the motor drops away); mono, anchor = start"""
    n = ns(dur + 0.35)
    t = np.arange(n) / SR
    spin = np.clip(t / 0.25, 0, 1)
    f = np.where(t < dur, 140 + 40 * spin, 180 * np.exp(-np.maximum(t - dur, 0) / 0.08) + 20)
    ph = phase(f)
    on = np.where(t < dur, spin, np.exp(-np.maximum(t - dur, 0) / 0.07))
    motor = bp(sum(np.sin(k * ph) / k for k in range(1, 12)), 150, 4000, 1) * 0.22 * on
    motor += 0.03 * np.sin(14 * ph) * on
    flick = clip("banknotes_rustle", 0.64, 0.80, 1.0, 0.002, 0.03)
    rif = np.zeros(n)
    tm = 0.12
    while tm < dur - 0.02:
        gr = resample(flick, float(r.uniform(1.15, 1.45))).mean(0)[:ns(0.06)]
        G0.put1(rif, fades(gr, 0.001, 0.015), tm, float(r.uniform(0.6, 1.0)) * min(1.0, (tm - 0.1) / 0.3))
        tm += float(r.uniform(0.85, 1.15)) / 26
    rif = hp(rif, 1200, 2)
    rif /= np.abs(rif).max() + 1e-9
    return fades(rif * 0.8 + motor, 0.01, 0.05) * g


def plastic_crinkle(r, dur=0.7, g=1.0):
    """a sealed plastic evidence bag: crisp crinkles (dense random crackle in bursts, bright) over a soft plastic
    swish (mono; the cue layers the REAL paper_rustle, high-passed, under it); anchor = start"""
    n = ns(dur)
    t = np.arange(n) / SR
    imp = (r.random(n) < 1100 / SR) * r.uniform(0.3, 1.0, n)
    kern = np.exp(-np.arange(ns(0.004)) / SR / 0.0008)
    ce = np.convolve(imp, kern)[:n]
    cr = bp(r.standard_normal(n) * ce, 2000, 11000, 2)
    sw = bp(colored(n, r, 0.3), 1500, 7000, 1) * 0.12
    env = (0.35 + 0.65 * np.clip(smooth_noise(n, r, 9.0), 0, None)) * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.5
    y = (cr / (np.abs(cr).max() + 1e-9) + sw) * env
    return fades(y * g, 0.004, 0.06)


def freeze_beep(r, g=1.0):
    """the security footage pauses: a short digital 'pause' beep + a tiny glitch of the frame freezing (anchor = start)"""
    b1 = scan_beep(r, 1560.0, 0.07, 1.0)
    n = ns(0.16)
    t = np.arange(n) / SR
    y = G0.crush(bp(r.standard_normal(n), 800, 7000, 1), 5, 6) * np.exp(-t / 0.03) * 0.35
    y[:len(b1)] += b1
    return fades(y * g, 0.0005, 0.02)


def digital_zoom(r, dur=0.47, g=1.0):
    """the digital zoom into the frozen frame (subtle): a soft rising electronic whir with fine digital grain (anchor = start)"""
    n = ns(dur + 0.1)
    t = np.arange(n) / SR
    u = np.clip(t / dur, 0, 1)
    f = 600 * 2 ** (1.5 * u)
    y = (np.sin(phase(f)) + 0.3 * np.sin(phase(2 * f))) * 0.3
    y += bp(colored(n, r, 0.2), 3000, 9000, 1) * 0.3 * (0.5 + 0.5 * np.sign(np.sin(TAU * 45 * t)))
    e = np.sin(np.pi / 2 * u) ** 2 * np.clip((dur + 0.1 - t) / 0.1, 0, 1)
    return fades(y * e * g, 0.01, 0.03)



# ================================================================ What If 05 "No Sleep": own synthesis
def moth_flutter(n, r):
    """a moth circling a lamp: soft, fast, papery wing flaps in swelling bursts that pan around (bed, n samples)"""
    t = np.arange(n) / SR
    out = np.zeros(n)
    k = 0.0
    while k < n / SR - 0.3:
        d = float(r.uniform(0.35, 0.9))
        m = ns(d)
        tt_ = np.arange(m) / SR
        rate = 38 + 10 * np.sin(TAU * 1.3 * tt_ + r.uniform(0, TAU))
        fl = (0.5 + 0.5 * np.sin(phase(rate))) ** 2
        y = bp(colored(m, r, 0.3), 900, 5200, 1) * fl * np.sin(np.pi * tt_ / d) ** 1.5
        i = ns(k)
        out[i:i + m] += y[: max(0, min(m, n - i))] if i + m <= n else y[: n - i]
        k += d + float(r.uniform(0.1, 0.8))
    return st(out) * pan_curve(n, r)


def pan_curve(n, r):
    t = np.arange(n) / SR
    p = np.sin(TAU * float(r.uniform(0.18, 0.3)) * t + float(r.uniform(0, TAU)))
    return np.stack([np.sqrt(0.5 * (1 - 0.7 * p)), np.sqrt(0.5 * (1 + 0.7 * p))])


def timelapse_whoosh(r, dur=1.7, g=1.0):
    """the night turns to day in a smooth time-lapse: a long airy rising sweep, soft (no flashing) - band noise gliding up"""
    n = ns(dur)
    t = np.arange(n) / SR
    u = t / dur
    fc = 250 + 3600 * u ** 1.6
    y = G0.band_sweep(n, r, lambda T: np.interp(T, t, fc), 0.9, 0.9, 1024)
    e = np.sin(np.pi * u) ** 1.6
    return fades(st(y * e) * g, 0.05, 0.4)


def pump_whoosh(r, dur=0.3, g=1.0):
    """the muscle 'pump': a quick airy rise and a soft low pop (anchor = the pop)"""
    n = ns(dur)
    t = np.arange(n) / SR
    u = t / dur
    y = G0.band_sweep(n, r, lambda T: np.interp(T, t, 400 + 2500 * u ** 2), 0.8, 0.8, 512) * u ** 1.5 * np.exp(-((u - 1) / 0.5) ** 2)
    pop = np.sin(TAU * 90 * t * (1 - 0.3 * u)) * np.exp(-np.clip(t - dur * 0.7, 0, None) / 0.05) * (t > dur * 0.7)
    return fades(st(y * 0.8 + pop * 0.7) * g, 0.005, 0.06)


def tv_on_pop(r, g=1.0):
    """an old TV switching on: a soft thump + a short rising electronic whine that settles into a hum"""
    t = tt(0.7)
    thump = np.sin(TAU * 60 * t) * np.exp(-t / 0.05)
    whine = np.sin(phase(np.where(t < 0.25, 600 + 14000 * (t / 0.25) ** 2, 15700))) * np.exp(-t / 0.18) * 0.15
    return fades(st((thump * 0.6 + whine) * g), 0.001, 0.2)


def yes_ding(r, g=1.0):
    """YES: a warm positive two-note bell ding (major third up)"""
    out = np.zeros(ns(1.4))
    for k, f in enumerate((1046.5, 1568.0)):
        t = tt(1.2)
        y = (np.sin(TAU * f * t) + 0.2 * np.sin(TAU * 2.76 * f * t) * np.exp(-t / 0.08)) * np.exp(-t / 0.45) * np.clip(t / 0.002, 0, 1)
        G0.put1(out, y * (0.8 if k == 0 else 1.0), k * 0.09)
    return fades(st(out * g), 0.001, 0.15)


def no_buzz(r, g=1.0):
    """NO: a low, soft, comic 'bzzt' (two detuned low saws through a low-pass), not harsh"""
    t = tt(0.42)
    y = 0.6 * ((t * 118) % 1.0 * 2 - 1) + 0.6 * ((t * 123) % 1.0 * 2 - 1)
    y = lp(y, 900, 2) * np.clip(t / 0.01, 0, 1) * np.clip((0.42 - t) / 0.05, 0, 1)
    return fades(st(y * g), 0.002, 0.04)


def soft_breath(r, dur=0.9, g=1.0):
    """a soft sleeping breath out (very quiet): low-passed breath noise, slow swell"""
    n = ns(dur)
    t = np.arange(n) / SR
    y = lp(colored(n, r, 0.6), 1800, 2) * np.sin(np.pi * t / dur) ** 2
    return fades(st(y * g), 0.05, 0.2)


def comic_boing(r, g=1.0):
    """the eyebrow sting: a tiny comic 'boing' - a short rising-falling tone with a vibrato (soft, round)"""
    t = tt(0.35)
    f = 330 * (1 + 0.45 * np.exp(-t / 0.05)) * (1 + 0.04 * np.sin(TAU * 22 * t))
    y = np.sin(phase(f)) * np.exp(-t / 0.12) * np.clip(t / 0.004, 0, 1)
    return fades(st(y * g), 0.001, 0.08)


def room_hum(n, r):
    """a quiet room hum at night (fridge + mains, very soft, warm)"""
    t = np.arange(n) / SR
    y = 0.5 * np.sin(TAU * 100 * t + 0.5) + 0.3 * np.sin(TAU * 200 * t) + lp(colored(n, r, 1.0), 300, 2) * 0.8
    return st(y * (0.8 + 0.2 * smooth_noise(n, r, 0.2)))


def day_air(n, r):
    """a quiet daytime outside-the-window ambience: soft far traffic and wind (synth bed, very soft)"""
    return st(lp(colored(n, r, 0.9), 900, 2) * (0.6 + 0.4 * smooth_noise(n, r, 0.3)))



# ================================================================ draft 2 additions
def marker_tick(r, dur=0.14, g=1.0):
    """a felt marker's short squeaky stroke on paper ('tsk'): a bright papery scratch with a soft squeak under it"""
    n = ns(dur)
    t = np.arange(n) / SR
    sc = bp(colored(n, r, 0.1), 2500, 9000, 1) * np.exp(-t / (dur * 0.5)) * np.clip(t / 0.004, 0, 1)
    sq = np.sin(phase(1900 + 700 * t / dur)) * 0.12 * np.sin(np.pi * t / dur)
    return fades((sc + sq) * g, 0.002, 0.03)


def clock_race(r, dur=0.85, g=1.0):
    """a wall clock spinning through the night: ticks that accelerate into a whirr, then stop dead (anchor = the start)"""
    n = ns(dur)
    y = np.zeros(n)
    t_ = 0.0
    gap = 0.22
    while t_ < dur - 0.03:
        G0.put1(y, tick(r, 2300.0 if int(t_ * 40) % 2 else 2900.0, 1.0, 0.03), t_)
        t_ += gap
        gap = max(0.022, gap * 0.82)
    tt_ = np.arange(n) / SR
    u = tt_ / dur
    wh = G0.band_sweep(n, r, lambda T: np.interp(T, tt_, 500 + 2600 * u ** 2), 0.8, 0.8, 512) * u ** 2 * 0.5
    return st(y + wh) * g


def pump_swell(r, dur=0.6, g=1.0):
    """a muscle 'pump' swell: a slow airy rise with a low throb (anchor = the start)"""
    n = ns(dur)
    t = np.arange(n) / SR
    u = t / dur
    y = G0.band_sweep(n, r, lambda T: np.interp(T, t, 300 + 1800 * u), 0.8, 0.8, 512) * np.sin(np.pi * u * 0.5 + 0.1) ** 2
    th = np.sin(TAU * 62 * t) * (0.5 + 0.5 * np.sin(TAU * 7 * t)) * u * 0.6
    return fades(st(y * 0.7 + th) * g, 0.05, 0.15)


def sparkle(r, notes=(2093.0, 2637.0, 3136.0, 4186.0), step=0.05, g=1.0):
    """a tiny bright twinkle / 'ta-da' (rising bell notes)"""
    out = np.zeros(ns(step * len(notes) + 0.9))
    for k, f in enumerate(notes):
        t = tt(0.8)
        y = (np.sin(TAU * f * t) + 0.15 * np.sin(TAU * 2.76 * f * t) * np.exp(-t / 0.05)) * np.exp(-t / 0.22) * np.clip(t / 0.002, 0, 1)
        G0.put1(out, y * (0.6 + 0.1 * k), k * step)
    return fades(st(out * g), 0.001, 0.1)


def inhale(r, dur=0.37, g=1.0):
    """an old man's slow tired inhale: low-passed breath noise swelling in (close, soft)"""
    n = ns(dur)
    t = np.arange(n) / SR
    y = lp(colored(n, r, 0.5), 2400, 2) * (t / dur) ** 1.4 * np.clip((dur - t) / 0.05, 0, 1)
    return fades(st(y * g), 0.03, 0.03)


def long_exhale(r, dur=0.8, g=1.0):
    """an old man's long soft exhale / sigh: breath through a relaxed 'hhaah', falling, soft"""
    n = ns(dur)
    t = np.arange(n) / SR
    src = colored(n, r, 0.6)
    y = sum(a * G0.reson(src, f, q) for f, q, a in ((600, 5, 1.0), (1000, 6, 0.5), (2200, 8, 0.25)))
    e = np.clip(t / 0.08, 0, 1) * np.exp(-t / (dur * 0.45))
    return fades(st(lp(y, 3000, 1) / (np.abs(y).max() + 1e-9) * e * g), 0.02, 0.15)
from sfx_last_gen import squeak as shoe_squeak
