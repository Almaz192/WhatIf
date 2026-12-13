# What If 08 "Infinite Luck" final mix (a copy of mix_hole.py, which stays untouched): voice (UNTOUCHED: no leveller, no EQ, only the master
# gain) + SFX (sfx_luck.py: REAL recordings for the key sounds + small synthesized ticks / dings, buses main / hits ducked under speech and
# a "solo" bus for the net swish of the slow-mo, ducked only lightly) + original synthesized music (music_luck.py: a bright lucky groove that
# grows with each win, the turn, a sad piano, a warm lift) - sidechain-ducked under the voice. Safety net: SFX and then music dip wherever a
# spoken word would be less than PROTECT_LU above them in the speech band. Master to -14 LUFS integrated, own 4x-oversampled look-ahead
# limiter (<= -1 dBTP), exactly the video length (TOTAL frames of luck/timeline.ts), 48 kHz / stereo / 24-bit. THE VIDEO LOOPS: there is no
# fade to black and no digital silence at the end: the music fades out by the last frame, the s1 wet-street ambience carries across the cut
# (sfx_luck.py makes the last 0.6 s cross-fade into the sound before frame 0).
#
#   source <ROOT>/Generations/tools/env.sh    (ffmpeg, ffprobe)   + node on PATH for beats_luck.py's dump
#   python tools/audio/mix_luck.py     # -> videos/08-infinite-luck/audio/{mix,sfx,music}.wav, stems/{voice,sfx,music}.wav, cues.txt, levels.png
#        [--music-db 0] [--music-duck 6] [--sfx-db 0] [--target -14] [--fresh]
# also copied to app/public/audio/luck/mix.wav. sfx.wav / music.wav = the dry renders (before ducking); stems/* = ducked, at mix gain.
import argparse
import json
import os
import subprocess
import sys
import time
import zlib
import numpy as np
from scipy import ndimage, signal
from dsp_ant2 import SR, ns, st, dbg, bp, read_wav, write_wav, integrated, momentary, short_term, lra, true_peak, fades
import beats_luck

BT = beats_luck.Beats()
B = BT.B
FPS = beats_luck.FPS
N = ns(BT.DUR)
DUR = BT.DUR
VID = beats_luck.VID
AUD = beats_luck.AUD
STEMS = os.path.join(AUD, "stems")
CACHE = os.path.join(AUD, "_cache")
VOICE = beats_luck.VOICE
CUT = BT.VOICE_END                     # the voice's end (its last word rings out past it)
FADE0, FADE1 = BT.FADE0, BT.FADE1       # the picture's fade to black

TARGET_LUFS = -14.0
CEIL_DBTP = -1.2
SFX_DUCK = {"main": (3.5, 5.0), "hits": (1.5, 3.0), "solo": (0.5, 0.0)}
MUSIC_DUCK, MUSIC_PRES_DB = 6.0, 3.0
PROTECT_LU, PROTECT_MAX = 7.5, 15.0
SPEECH_BAND = (250.0, 5000.0)
VOICE_GATE = 12.0
SCENES = BT.scenes
SHOTS = [(s, a, b_) for s, a, b_, _x in BT.shots]


def log(*a):
    print(f"[{time.strftime('%H:%M:%S')}]", *a, flush=True)


def read_any(path):
    try:
        return read_wav(path)
    except Exception:  # noqa  (WAVE_FORMAT_EXTENSIBLE / float)
        from scipy.io import wavfile
        sr, x = wavfile.read(path)
        if x.dtype.kind == "i":
            x = x.astype(np.float64) / float(np.iinfo(x.dtype).max + 1)
        elif x.dtype.kind == "u":
            x = (x.astype(np.float64) - 128) / 128.0
        else:
            x = x.astype(np.float64)
        return (x[None, :] if x.ndim == 1 else x.T), sr


def voice_activity(v, att=0.012, rel=0.32, hold=0.09, look=0.025, knee=12.0, below=30.0):
    hop = ns(0.005)
    pw = ndimage.uniform_filter1d(v ** 2, ns(0.02))[::hop]
    db = 10 * np.log10(pw + 1e-12)
    ref = np.percentile(db[db > -80], 95)
    a = np.clip((db - (ref - below)) / knee, 0, 1)
    a = ndimage.maximum_filter1d(a, int(hold / 0.005) * 2 + 1)
    ka, kr = 1 - np.exp(-0.005 / att), 1 - np.exp(-0.005 / rel)
    e, out = 0.0, np.empty_like(a)
    for i, x in enumerate(a):
        e += (x - e) * (ka if x > e else kr)
        out[i] = e
    sh = int(look / 0.005)
    out = np.concatenate([out[sh:], np.full(sh, out[-1])])
    return np.interp(np.arange(N), np.arange(len(out)) * hop, out)


def duck(x, act, broad_db, pres_db, f0=2200.0, oct_w=0.95, nper=2048):
    x = st(x)
    hop = nper // 4
    f, t, Z = signal.stft(x.astype(np.float32), fs=SR, window="hann", nperseg=nper, noverlap=nper - hop, boundary="zeros", padded=True)
    a = np.interp(t, np.arange(N) / SR, act).astype(np.float32)
    band = np.exp(-0.5 * (np.log2(np.maximum(f, 20) / f0) / oct_w) ** 2).astype(np.float32)
    g = 10 ** (-(broad_db + pres_db * band[:, None]) * a[None, :] / 20)
    _, y = signal.istft(Z * g[None, :, :], fs=SR, window="hann", nperseg=nper, noverlap=nper - hop, boundary=True)
    y = y[:, :N].astype(np.float64)
    if y.shape[1] < N:
        y = np.pad(y, ((0, 0), (0, N - y.shape[1])))
    return y


def sband(x):
    return bp(x, *SPEECH_BAND, 2)


def protect(bed, Mvb, vmask, fixed=None, req=PROTECT_LU, mx=PROTECT_MAX, passes=6):
    total = np.zeros(len(Mvb))
    fx = 0.0 if fixed is None else fixed
    for _ in range(passes):
        Mb = momentary(sband(fx + bed * dbg(np.interp(np.arange(N), np.arange(len(total)) * ns(0.01) + ns(0.2), total))[None, :]))
        need = np.where(vmask & (Mb > -70), req - (Mvb - Mb[: len(Mvb)]), 0.0)
        if need.max() <= 0.05:
            break
        total = np.maximum(total - np.clip(need, 0, None), -mx)
    d = ndimage.minimum_filter1d(total, 41)
    d = ndimage.uniform_filter1d(d, 7)
    g = np.interp(np.arange(N), np.arange(len(d)) * ns(0.01) + ns(0.2), d)
    return band_gain(bed, g), g


def band_gain(x, g_db, lo=200.0, hi=6500.0, out=0.35, nper=2048):
    """apply a dip curve (dB per sample) fully inside the voice's band (lo..hi, half-octave skirts) and only `out` of it
    outside: the safety net keeps the words clear without flattening the low weight (stomps, the train, the world
    swell) or the air on top"""
    x = st(x)
    hop = nper // 4
    f, t, Z = signal.stft(x.astype(np.float32), fs=SR, window="hann", nperseg=nper, noverlap=nper - hop, boundary="zeros", padded=True)
    gd = np.interp(t, np.arange(N) / SR, g_db).astype(np.float32)
    lf = np.log2(np.maximum(f, 20))
    w = np.ones_like(f)
    w = np.where(f < lo, np.exp(-0.5 * ((lf - np.log2(lo)) / 0.5) ** 2), w)
    w = np.where(f > hi, np.exp(-0.5 * ((lf - np.log2(hi)) / 0.5) ** 2), w)
    w = (out + (1 - out) * w).astype(np.float32)
    G = 10 ** (gd[None, :] * w[:, None] / 20)
    _, y = signal.istft(Z * G[None, :, :], fs=SR, window="hann", nperseg=nper, noverlap=nper - hop, boundary=True)
    y = y[:, :N].astype(np.float64)
    if y.shape[1] < N:
        y = np.pad(y, ((0, 0), (0, N - y.shape[1])))
    return y


def word_margins(v, bed, words, vI):
    Mv, Mb = momentary(sband(v)), momentary(sband(bed))
    Mf = momentary(v)
    tc = np.arange(len(Mv)) * 0.01 + 0.2
    out = []
    for w in words:
        k = (tc >= float(w["start"])) & (tc <= float(w["end"])) & (Mf > vI - VOICE_GATE) & (Mb > -70)
        if k.any():
            out.append((float(np.min(Mv[k] - Mb[k])), w["w"], float(w["start"])))
    return sorted(out)


# ================================================================ limiter
def limiter(x, ceil_db=CEIL_DBTP, look=0.003, rel=0.08):
    c = dbg(ceil_db)
    n = x.shape[1]
    up = np.abs(signal.resample_poly(x, 4, 1, axis=-1)).max(0)
    pk = np.pad(up, (0, max(0, 4 * n - len(up))))[: 4 * n].reshape(n, 4).max(1)
    gr = np.minimum(1.0, c / np.maximum(pk, 1e-12))
    La = max(1, ns(look))
    g1 = ndimage.minimum_filter1d(gr, 2 * La + 1, mode="nearest")
    g2 = g1.copy()
    idx = np.flatnonzero(g1 < 1.0)
    if len(idx):
        kr = 1 - np.exp(-1 / (rel * SR))
        gap = ns(rel * 8)
        brk = np.flatnonzero(np.diff(idx) > gap)
        starts = np.concatenate([[idx[0]], idx[brk + 1]])
        ends = np.concatenate([idx[brk], [idx[-1]]])
        for a, b_ in zip(starts, ends):
            e = min(n, b_ + gap)
            seg = g1[a:e]
            out = np.empty(len(seg))
            g = 1.0
            for k in range(len(seg)):
                g = min(seg[k], g + (1 - g) * kr)
                out[k] = g
            g2[a:e] = out
    g3 = np.minimum(ndimage.uniform_filter1d(g2, 2 * La + 1, mode="nearest"), 1.0)
    return x * g3[None, :], g3


# ================================================================ measuring
def beats_luck_silence():
    import sfx_luck
    return sfx_luck.SILENCE


def lufs(x):
    v = integrated(x)
    return v if np.isfinite(v) else -99.0


def scene_table(v, s, m, words, spans=None):
    """per span: integrated voice / sfx / music / bed, speech-window margins (full band and speech band)"""
    bed = s + m
    Mv, Mb = momentary(v), momentary(bed)
    Mvs, Mbs = momentary(sband(v)), momentary(sband(bed))
    tc = np.arange(len(Mv)) * 0.01 + 0.2
    speak = np.zeros(len(tc), bool)
    for w in words:
        speak |= (tc >= float(w["start"]) + 0.03) & (tc <= float(w["end"]) - 0.03)
    speak &= Mv > lufs(v) - 10
    rows = []
    for name, a, b in (spans or SCENES):
        ta, tb = a / FPS, b / FPS
        seg = slice(ns(ta), ns(tb))
        k = speak & (tc >= ta) & (tc < tb) & (Mb > -70)
        ks = k & (Mbs > -70)
        q = lambda arr, sel, p: float(np.percentile(arr[sel], p)) if sel.sum() > 5 else float("nan")
        rows.append(dict(name=name, a=a, b=b, voice=lufs(v[:, seg]), sfx=lufs(s[:, seg]), music=lufs(m[:, seg]), bed=lufs(bed[:, seg]),
                         med=q(Mv - Mb, k, 50), p10=q(Mv - Mb, k, 10), sp10=q(Mvs - Mbs, ks, 10),
                         smin=float(np.min((Mvs - Mbs)[ks])) if ks.sum() > 5 else float("nan")))
    return rows


def ffmpeg_report(path):
    out = {}
    try:
        r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"],
                           capture_output=True, text=True, timeout=300)
        txt = r.stderr
        i = txt.rfind("Summary:")
        lines = []
        for line in txt[i:].splitlines():
            if line.strip():
                lines.append(line.rstrip())
            if line.strip().startswith("Peak:"):
                break
        out["ebur128"] = "\n".join(lines)
    except Exception as e:  # noqa
        out["error"] = f"ffmpeg check failed: {e}"
    return out


def png_plot(path, curves, W=1800, H=520, lo=-60.0, hi=-5.0):
    """no-matplotlib fallback: 1 s loudness curves drawn straight into a PNG (x = 0..video length, y = lo..hi LUFS,
    grid every 10 LU; dark verticals = world cuts, light = shots)"""
    import struct
    import zlib as zl
    from dsp_ant2 import _blocks
    img = np.full((H, W, 3), 255, np.uint8)
    X_ = lambda tsec: np.clip((np.asarray(tsec) / DUR * (W - 1)).astype(int), 0, W - 1)
    Y_ = lambda L: np.clip(((hi - np.asarray(L)) / (hi - lo) * (H - 1)).astype(int), 0, H - 1)
    for L in range(int(lo), int(hi) + 1, 10):
        img[Y_(L), :] = (225, 225, 225)
    for sid, a, b, _x in BT.shots:
        img[:, X_(a / FPS)] = (220, 220, 235)
    for name, a, b in SCENES:
        img[:, X_(a / FPS)] = (90, 90, 90)
    for x, col in curves:
        L, _ = _blocks(x, 1.0, 0.02)
        t = np.arange(len(L)) * 0.02 + 0.5
        xs = np.arange(W)
        yv = Y_(np.interp(xs / (W - 1) * DUR, t, np.maximum(L, lo)))
        for i in range(W - 1):
            a_, b_ = sorted((yv[i], yv[i + 1]))
            img[a_:b_ + 2, i:i + 2] = col
    # labels (a tiny built-in 3x5 pixel font, x3): time every 5 s, LUFS on the grid, scene names, a legend
    def text(s_, x0, y0, col=(60, 60, 60), k=3):
        for ch in s_.lower():
            g = FONT35.get(ch)
            if g:
                for r_, row in enumerate(g):
                    for c_, bit in enumerate(row):
                        if bit == "1":
                            img[y0 + r_ * k:y0 + (r_ + 1) * k, x0 + c_ * k:x0 + (c_ + 1) * k] = col
            x0 += 4 * k
    for sec in range(0, int(DUR) + 1, 5):
        xx = int(X_(sec))
        img[H - 14:H, xx:xx + 2] = (120, 120, 120)
        text(f"{sec}s", min(xx + 4, W - 40), H - 20)
    for L in range(int(lo) + 10, int(hi), 10):
        text(f"{L}", 4, int(Y_(L)) + 3, (150, 150, 150))
    for name, a, b in SCENES:
        text(name, int(X_(a / FPS)) + 6, H - 44, (90, 90, 90))
    lx, ly = W - 330, H - 150
    for i, (lab, col) in enumerate(zip(("mix", "voice", "sfx", "music"), [c for _, c in curves])):
        img[ly + 5 + 20 * i:ly + 8 + 20 * i, lx:lx + 30] = col
        text(lab, lx + 38, ly + 20 * i, col)
    text("lufs 1s window", lx + 120, ly, (90, 90, 90))
    raw = b"".join(b"\x00" + img[r].tobytes() for r in range(H))
    ck = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zl.crc32(t + d) & 0xFFFFFFFF)
    with open(path, "wb") as f:
        f.write(b"\x89PNG\r\n\x1a\n" + ck(b"IHDR", struct.pack(">IIBBBBB", W, H, 8, 2, 0, 0, 0)) + ck(b"IDAT", zl.compress(raw, 9)) + ck(b"IEND", b""))
    return True


FONT35 = {k: v.split() for k, v in {
    "0": "111 101 101 101 111", "1": "010 110 010 010 111", "2": "111 001 111 100 111", "3": "111 001 111 001 111", "4": "101 101 111 001 001",
    "5": "111 100 111 001 111", "6": "111 100 111 101 111", "7": "111 001 010 010 010", "8": "111 101 111 101 111", "9": "111 101 111 001 111",
    "-": "000 000 111 000 000", ".": "000 000 000 000 010", " ": "000 000 000 000 000",
    "a": "010 101 111 101 101", "b": "110 101 110 101 110", "c": "011 100 100 100 011", "d": "110 101 101 101 110", "e": "111 100 110 100 111",
    "f": "111 100 110 100 100", "g": "011 100 101 101 011", "h": "101 101 111 101 101", "i": "111 010 010 010 111", "j": "001 001 001 101 010",
    "k": "101 101 110 101 101", "l": "100 100 100 100 111", "m": "101 111 111 101 101", "n": "110 101 101 101 101", "o": "010 101 101 101 010",
    "p": "110 101 110 100 100", "q": "010 101 101 110 011", "r": "110 101 110 101 101", "s": "011 100 010 001 110", "t": "111 010 010 010 010",
    "u": "101 101 101 101 111", "v": "101 101 101 101 010", "w": "101 101 111 111 101", "x": "101 101 010 101 101", "y": "101 101 010 010 010",
    "z": "111 001 010 100 111"}.items()}


def voice_end_sample(v):
    """where the voice's last word has really died away after the cut frame (10 ms RMS 55 dB under its loud parts)"""
    k1 = ns(CUT / FPS)
    h = ns(0.01)
    e = np.sqrt(np.maximum(ndimage.uniform_filter1d(v ** 2, h)[::h], 0.0))
    ref = np.percentile(20 * np.log10(e[e > 0] + 1e-12), 95)
    db = 20 * np.log10(e + 1e-12)
    i = k1 // h
    while i < len(db) and db[i] > ref - 55:
        i += 1
    return min(len(v), i * h + ns(0.02))


def load_voice():
    """the voice file exactly as recorded (no processing): placed at 0, padded to the video length; after its last
    word has died away (just past VOICE_END) it is zero (a 20 ms fade over the room noise)"""
    x, sr = read_any(VOICE)
    assert sr == SR, sr
    v = x.mean(0)
    out = np.zeros(N)
    out[: min(N, len(v))] = v[:N]
    k = voice_end_sample(out)
    out[k - ns(0.02):k] *= np.linspace(1, 0, ns(0.02))
    out[k:] = 0.0
    return out


def plot_levels(path, v, s, m, y):
    return png_plot(path, [(y, (150, 150, 150)), (v, (31, 119, 180)), (s, (214, 39, 40)), (m, (44, 160, 44))])


def cached(name, mod, key_extra, build, fresh):
    os.makedirs(CACHE, exist_ok=True)
    key = f"{name}_{mod.source_hash()}_{key_extra}"
    cp = os.path.join(CACHE, key + ".npz")
    if os.path.exists(cp) and not fresh:
        z = np.load(cp, allow_pickle=False)
        meta = json.load(open(os.path.join(CACHE, key + ".json"), encoding="utf-8"))
        log(f"{name} cache hit {key}")
        return {k: z[k].astype(np.float64) for k in z.files}, meta
    arrs, meta = build()
    for f in os.listdir(CACHE):
        if f.startswith(name + "_"):
            os.remove(os.path.join(CACHE, f))
    np.savez(cp, **{k: v.astype(np.float32) for k, v in arrs.items()})
    json.dump(meta, open(os.path.join(CACHE, key + ".json"), "w", encoding="utf-8"))
    return arrs, meta


def main():
    ap = argparse.ArgumentParser(description="What If 08 Infinite Luck mix: voice + SFX + music")
    ap.add_argument("--music-db", type=float, default=4.0)
    ap.add_argument("--music-duck", type=float, default=MUSIC_DUCK)
    ap.add_argument("--sfx-db", type=float, default=3.0)
    ap.add_argument("--target", type=float, default=TARGET_LUFS)
    ap.add_argument("--fresh", action="store_true")
    a = ap.parse_args()
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:  # noqa
        pass
    import sfx_luck
    import music_luck
    t0 = time.time()
    os.makedirs(STEMS, exist_ok=True)
    log(f"video {BT.TOTAL} frames = {DUR:.3f} s (voice ends {CUT}, fade to black {FADE0}-{FADE1}), {len(BT.words)} words; voice {VOICE}")
    v1 = load_voice()
    v = st(v1)
    v_ref = integrated(v)
    vend = (int(np.flatnonzero(v1)[-1]) + 1) / SR
    log(f"voice {v_ref:.2f} LUFS (as stereo), TP {true_peak(v):.2f} dBTP, untouched; last word dies away at {vend:.3f} s (frame {vend * FPS:.1f})")
    act = voice_activity(v1)
    Mv = momentary(v)
    tc = np.arange(len(Mv)) * 0.01 + 0.2
    vmask = np.zeros(len(Mv), bool)
    for w in BT.words:
        vmask |= (tc >= float(w["start"])) & (tc <= float(w["end"]))
    vmask &= Mv > v_ref - VOICE_GATE
    Mvb = momentary(sband(v))
    vs = os.stat(VOICE)
    vkey = f"{zlib.crc32(f'{vs.st_size}|{int(vs.st_mtime)}|{v_ref:.3f}'.encode()):08x}"

    def build_sfx():
        buses, C = sfx_luck.render(v_ref, log, Mvb, vmask)
        meta = [dict(t=c.t, frame=c.frame, name=c.name, desc=c.desc, lvl=c.lvl, trim=c.trim, kind=c.kind, bus=c.bus) for c in C]
        return buses, meta

    def build_music():
        mm, parts = music_luck.render(v_ref, log)
        meta = [dict(name=p.name, f0=p.f0, f1=p.f1, level=p.level, mode=p.mode, desc=p.desc) for p in parts]
        return {"music": mm}, meta

    buses, cue_meta = cached("sfx", sfx_luck, vkey, build_sfx, a.fresh)
    marr, part_meta = cached("music", music_luck, vkey, build_music, a.fresh)
    s_dry = (buses["main"] + buses["hits"] + buses["solo"]) * dbg(a.sfx_db)
    m_dry = marr["music"] * dbg(a.music_db)
    write_wav(os.path.join(AUD, "sfx.wav"), s_dry)
    write_wav(os.path.join(AUD, "music.wav"), m_dry)
    s = sum(duck(buses[k], act, *SFX_DUCK[k]) for k in ("main", "hits")) * dbg(a.sfx_db)
    solo = duck(buses["solo"], act, *SFX_DUCK["solo"]) * dbg(a.sfx_db)             # the net swish: not touched by the safety net
    m = duck(m_dry, act, a.music_duck, MUSIC_PRES_DB)
    log(f"sfx {lufs(s_dry):.2f} LUFS dry -> {lufs(s):.2f} ducked; music {lufs(m_dry):.2f} dry -> {lufs(m):.2f} ducked")

    s, gp = protect(s, Mvb, vmask)
    m, gpm = protect(m, Mvb, vmask, fixed=s + solo, mx=PROTECT_MAX + 4)
    s, gp2 = protect(s, Mvb, vmask, fixed=m + solo, mx=8.0)
    gp = gp + gp2
    s = s + solo
    log(f"protect: sfx dips {(gp < -0.5).mean() * 100:.1f} % (max {-gp.min():.1f} dB), music dips {(gpm < -0.5).mean() * 100:.1f} % (max {-gpm.min():.1f} dB)")
    kc = N                                               # the loop: nothing is zeroed at the end (the music is already faded out by the last frame)
    import sfx_luck
    m = m * sfx_luck.silence_mask()[None, :]             # the slow-mo (s8): digital silence (2-frame ramps; the net swish rides the solo bus)

    mix0 = v + s + m
    G = a.target - lufs(mix0)
    for it in range(8):
        y, g3 = limiter(mix0 * dbg(G))
        L = lufs(y)
        log(f"master iter {it}: gain {G:+.2f} dB -> {L:.2f} LUFS, TP {true_peak(y):.2f} dBTP, max GR {-20 * np.log10(g3.min()):.2f} dB")
        if abs(L - a.target) < 0.02:
            break
        G += a.target - L
    y = fades(y, 0.002, 0.004)
    kv = int(np.flatnonzero(np.abs(v1) > 0)[-1]) + 1 if np.any(v1) else kc
    gv, gs, gm = v * dbg(G), s * dbg(G), m * dbg(G)
    write_wav(os.path.join(AUD, "mix.wav"), y)
    write_wav(os.path.join(STEMS, "voice.wav"), gv)
    write_wav(os.path.join(STEMS, "sfx.wav"), gs)
    write_wav(os.path.join(STEMS, "music.wav"), gm)
    log("wrote mix.wav, sfx.wav, music.wav, stems/{voice,sfx,music}.wav")
    pub = os.path.join(beats_luck.APP, "public", "audio", "luck", "mix.wav")
    os.makedirs(os.path.dirname(pub), exist_ok=True)
    import shutil
    shutil.copyfile(os.path.join(AUD, "mix.wav"), pub)
    log(f"copied to {pub}")
    # the slow-mo check: levels of the mix (and each stem) frame by frame around s8 (908-953 in draft 3); everything but the net swish must be digital silence
    def seg_db(x, f0, f1):
        z = x[:, ns(f0 / FPS):ns(f1 / FPS)]
        return 20 * np.log10(np.sqrt(np.mean(z ** 2)) + 1e-12)
    S_slow = {nm_: [seg_db(x_, f0, f1) for f0, f1 in ((895, 907), (908, 919), (919, 933), (933, 950), (950, 957))] for nm_, x_ in (("mix", y), ("voice", gv), ("sfx", gs), ("music", gm))}
    log("SLOW-MO check (rms dBFS, frames 895-907 / 908-919 / 919-933 / 933-950 / 950-957): " + "; ".join(f"{k} " + " ".join(f"{d:.0f}" for d in v) for k, v in S_slow.items()))

    I_, TP, LRA = lufs(y), true_peak(y), lra(y)
    grdb = -20 * np.log10(g3)
    tail = float(np.abs(y[:, -ns(0.02):]).max())
    S_ = dict(I=I_, TP=TP, LRA=LRA, Mmax=float(np.max(momentary(y))), Smax=float(np.max(short_term(y))), G=G, gr_max=float(grdb.max()),
              gr_pct=float((grdb > 0.1).mean() * 100), voice=lufs(gv), sfx=lufs(gs), music=lufs(gm), tail=tail, vend=kv / SR,
              mono=lufs(st(y.mean(0))) - I_, protect_sfx=float((gp < -0.5).mean() * 100), protect_music=float((gpm < -0.5).mean() * 100),
              samples=y.shape[1])
    rows = scene_table(gv, gs, gm, BT.words)
    shots = scene_table(gv, gs, gm, BT.words, SHOTS)
    wm = word_margins(gv, gs + gm, BT.words, S_["voice"])
    S_["words_min"], S_["words_under"], S_["words_n"] = wm[0][0], sum(1 for x in wm if x[0] < 6.0), len(wm)
    S_["words_p10"] = float(np.percentile([x[0] for x in wm], 10))
    from dsp_ant2 import _blocks
    Lb, _ = _blocks((gs + gm)[:, :kc], 1.0, 0.1)
    tb = np.arange(len(Lb)) * 0.1 + 0.5
    order = np.argsort(Lb)
    S_["bed_floor"] = [(float(tb[i]), float(Lb[i])) for i in order[:400:40]]
    S_["bed_min"] = float(Lb.min())
    ff = ffmpeg_report(os.path.join(AUD, "mix.wav"))
    png = os.path.join(AUD, "levels.png")
    plotted = plot_levels(png, gv, gs, gm, y)
    log(f"MIX: I {I_:.2f} LUFS, TP {TP:.2f} dBTP, LRA {LRA:.1f} LU; voice {S_['voice']:.1f}, sfx {S_['sfx']:.1f}, music {S_['music']:.1f}; "
        f"{y.shape[1]} samples = {y.shape[1] / SR:.4f} s (video {TOTAL_S:.4f} s); last 20 ms peak {20 * np.log10(tail + 1e-12):.0f} dBFS")
    log(f"VOICE MARGIN (speech band, 400 ms, every word): min {wm[0][0]:.1f} LU, p10 {S_['words_p10']:.1f}; {S_['words_under']} of {len(wm)} words under 6 LU; "
        "tightest: " + ", ".join(f"'{w}' {t:.2f}s {d:.1f}" for d, w, t in wm[:6]))
    for r in rows:
        log(f"{r['name']:<16} voice {r['voice']:6.1f} sfx {r['sfx']:6.1f} music {r['music']:6.1f}  speech median {r['med']:5.1f} p10 {r['p10']:5.1f}  band p10 {r['sp10']:5.1f} min {r['smin']:5.1f}")
    print(ff.get("ebur128", ff.get("error", "")))
    write_cues(cue_meta, part_meta, S_, rows, shots, ff, wm, a, plotted)
    log(f"done in {time.time() - t0:.0f} s")


TOTAL_S = BT.TOTAL / FPS


def write_cues(cues, parts, S_, rows, shots, ff, wm, a, plotted):
    L = []
    w = L.append
    w('What If 08 "Infinite Luck" - sound cue table')
    w("=" * 100)
    w("Generated by tools/audio/mix_luck.py (do not edit by hand: change sfx_luck.py / music_luck.py and re-run).")
    w("THE IDEA: a lucky, bright world: every WIN of the hero has a crisp sound and ticks the WINS counter; the FRIEND's bad luck has no sound at all.")
    w("Slow-mo (new frames 908-953; old 863-908): all beds / cues / music are digital silence, only the net swish (922); then the bang (953). The loop: the wet-street ambience of s1")
    w("is one bed over the whole video, the last 0.6 s cross-fade into the sound before frame 0; the music is faded out by the last frame.")
    w("Sounds: assets/sfx_luck (ElevenLabs, made for this video), sfx_inv / sfx_sleep / sfx_ten / sfx_last, Generations ElevenLabs copies (pencil, paper slap, suburb, office,")
    w("bedroom, arcade, bus stop), Kenney CC0 foley; only small things (WINS ticks / dings, whooshes, a low thump, pneumatic hiss, sparkles) and ALL music are")
    w("synthesized in numpy/scipy (own code; no real songs). Voice = videos/08-infinite-luck/voice/voice_v2.wav (draft 3, with the silent windows) UNTOUCHED (only the master gain).")
    w("Timing = beats_luck.py: the timeline + shot table dumped from the TS edit (app/src/videos/luck), old (v1) frames moved to the final video by toNew (EXT windows: aplus 591-636, car 1041-1131, case 1307-1427, bus 1561-1636, photos 1747-1777) + the new-window events of SOUND_D3.md in new frames.")
    w("")
    w("Re-run:  source <ROOT>/Generations/tools/env.sh && cd tools/audio && python mix_luck.py   (--fresh re-renders SFX + music; --music-db / --sfx-db trims)")
    w("")
    w("LOUDNESS")
    w(f"  mix: integrated {S_['I']:.1f} LUFS, true peak {S_['TP']:.1f} dBTP, LRA {S_['LRA']:.1f} LU, max momentary {S_['Mmax']:.1f}, max short-term {S_['Smax']:.1f}")
    w(f"  length {S_['samples']} samples = {S_['samples'] / SR:.4f} s = {BT.TOTAL} frames at 30 fps, 48 kHz stereo 24-bit")
    w(f"  stems at mix gain: voice {S_['voice']:.1f}, sfx {S_['sfx']:.1f}, music {S_['music']:.1f} LUFS; mix gain {S_['G']:+.2f} dB; limiter max GR {S_['gr_max']:.2f} dB "
      f"({S_['gr_pct']:.2f} % of samples); mono fold {S_['mono']:+.2f} dB")
    w(f"  VOICE ON TOP, all {S_['words_n']} words (speech band 250-5000 Hz, 400 ms windows, voice minus sfx+music): min {S_['words_min']:.1f} LU, "
      f"10th percentile {S_['words_p10']:.1f} LU; {S_['words_under']} words under 6 LU; safety-net dips active sfx {S_['protect_sfx']:.1f} % / music {S_['protect_music']:.1f} %")
    w(f"  background never empty: quietest 1 s of sfx+music before the cut {S_['bed_min']:.1f} LUFS; quietest stretches: "
      + ", ".join(f"{t:.1f}s {L:.1f}" for t, L in S_['bed_floor']))
    w(f"  ducking: solo (net swish) -{SFX_DUCK['solo'][0]} dB, sfx main -{SFX_DUCK['main'][0]} dB (+{SFX_DUCK['main'][1]} in the speech band), hits -{SFX_DUCK['hits'][0]} (+{SFX_DUCK['hits'][1]}); "
      f"music -{a.music_duck} dB (+{MUSIC_PRES_DB} speech band) while he speaks, back up in his pauses")
    w(f"  the end: the voice ends at frame {CUT} ({CUT / FPS:.3f} s, its last word dies away at {S_['vend']:.3f} s); the picture holds to {BT.TOTAL} (no fade); the music is faded out "
      f"by {FADE1}; the street ambience continues to the last sample (peak of the last 20 ms {20 * np.log10(S_['tail'] + 1e-12):.0f} dBFS)")
    w("  ffmpeg ebur128:")
    for line in ff.get("ebur128", ff.get("error", "")).splitlines():
        w("    " + line)
    w("")
    w("PER SCENE (LUFS at mix gain; margins = voice minus sfx+music on spoken-word windows, LU)")
    w(f"  {'scene':<17}{'frames':<11}{'voice':>7}{'sfx':>7}{'music':>7}{'med':>7}{'p10':>7}{'band p10':>10}{'band min':>10}")
    for r in rows:
        w(f"  {r['name']:<17}{r['a']:>4}-{r['b']:<6}{r['voice']:7.1f}{r['sfx']:7.1f}{r['music']:7.1f}{r['med']:7.1f}{r['p10']:7.1f}{r['sp10']:10.1f}{r['smin']:10.1f}")
    w("")
    w("PER SHOT")
    for r in shots:
        w(f"  {r['name']:<17}{r['a']:>4}-{r['b']:<6}{r['voice']:7.1f}{r['sfx']:7.1f}{r['music']:7.1f}{r['med']:7.1f}{r['p10']:7.1f}{r['sp10']:10.1f}{r['smin']:10.1f}")
    w("")
    w("  tightest words: " + ", ".join(f"'{wd}' {t:.2f}s {d:.1f}" for d, wd, t in wm[:8]))
    if plotted:
        w("  plot: audio/levels.png (1 s loudness of voice / sfx / music / mix, scenes + shots marked)")
    w("")
    w("MUSIC PARTS (original; level = LU vs the voice before ducking; int = integrated, mom = max momentary)")
    w(f"  {'time s':>13}  {'frames':<11} {'part':<16} {'level':>6}  what")
    for p in sorted(parts, key=lambda p: p["f0"]):
        w(f"  {p['f0'] / FPS:6.2f}-{p['f1'] / FPS:<6.2f}  {p['f0']:>4}-{p['f1']:<6} {p['name']:<16} {p['level']:+5.0f} {p['mode']:<3}  {p['desc']}")
    w("")
    w("AMBIENCE BEDS (level = integrated LU vs the voice on the bed's own span, after its automation curve; equal-power fades)")
    for c in sorted([c for c in cues if c["kind"] == "bed"], key=lambda c: c["frame"]):
        w(f"  {c['t']:7.3f}  {c['frame']:>5}  {c['name']:<18} {c['lvl']:+4.0f}  {c['desc']}")
    w("")
    ev = sorted([c for c in cues if c["kind"] == "event"], key=lambda c: (c["t"], c["name"]))
    w(f"SFX CUES ({len(ev)}; time = sync point in s, frame = 30 fps; level = max momentary LU vs voice before ducking; trim = auto cut to keep the voice on top)")
    w(f"  {'#':>3} {'time s':>7} {'frame':>6}  {'cue':<16} {'level':>5} {'trim':>5} {'bus':<4}  what")
    for i, c in enumerate(ev):
        tr = "" if c["trim"] > -0.05 else f"{c['trim']:.1f}"
        w(f"  {i + 1:>3} {c['t']:7.3f} {c['t'] * FPS:6.1f}  {c['name']:<16} {c['lvl']:+5.0f} {tr:>5} {c['bus']:<4}  {c['desc']}")
    w("")
    w("BEATS (beats_luck.py: segments, word beats)")
    for k, v in sorted(B.items(), key=lambda kv: kv[1]):
        w(f"  {v:5d}  {v / FPS:7.3f}  {k}")
    open(os.path.join(AUD, "cues.txt"), "w", encoding="utf-8").write("\n".join(L) + "\n")


if __name__ == "__main__":
    main()
