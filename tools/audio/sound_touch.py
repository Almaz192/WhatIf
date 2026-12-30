# What If 19 "Read by Touch": music + effects + beds + mix.
#   python tools/audio/sound_touch.py  ->  videos/19-read-by-touch/audio/{music,sfx,mix}.wav, cues.txt, stems/{voice,sfx,beds,music}.wav
# No absolute frames: W / CUT / TOTAL are exported from app/src/videos/touch/timeline.ts on every run, so a new voice take
# (voice/voice.wav + voice/words.json) rebuilds everything with this one command. Picture events mirror shots_home/table/man.tsx.
# Without voice/voice.wav the mix holds no voice; pink noise at the word positions (-16 LUFS) stands in for the narrator only to
# balance the levels and to fill stems/voice.wav (it never goes into mix.wav).
# Effects = recordings only (assets/sfx_touch). Music = library tracks (Generations/assets/music).
# Buses: sfx = one-shots (dipped in the speech band under each word), beds = places (one level per place, steady.flat),
# music = one level per track, no ducking.
import contextlib
import io
import json
import os
import subprocess
import sys
import numpy as np
from scipy import signal
import sound_usb as U
from dsp import SR, ns, dbg, hp, lp, bp, peq, fades, ramp, st, kfilt, make_ir, convolve_st, integrated, momentary_max, true_peak, write_wav

VID = os.path.join(U.ROOT, "videos", "19-read-by-touch")
AUD = os.path.join(VID, "audio")
APP = os.path.join(U.ROOT, "app")
STUDIO = os.path.dirname(U.ROOT)
GEN = os.path.join(STUDIO, "Generations")
PAL = os.path.join(U.AS, "sfx_touch")
TMP = os.environ.get("STUDIO_TMP") or os.path.join(STUDIO, "remotion-tmp")
sys.path.append(os.path.join(GEN, "tools", "audio"))
import steady                                                      # noqa: E402

FPS = 30


def timeline():
    """W, CUT, TOTAL and the words, straight from timeline.ts (bundled by esbuild, run by node)"""
    os.makedirs(TMP, exist_ok=True)
    src, out = os.path.join(TMP, "whatif19-Z-tl.ts"), os.path.join(TMP, "whatif19-Z-tl.js")
    rel = os.path.relpath(os.path.join(APP, "src", "videos", "touch", "timeline"), TMP).replace("\\", "/")
    with open(src, "w", encoding="utf-8") as fh:
        fh.write(f'import {{ W, CUT, TOTAL, T }} from "{rel}";\nconsole.log(JSON.stringify({{ W, CUT, TOTAL, words: T.words }}));\n')
    esb = os.path.join(APP, "node_modules", ".bin", "esbuild.cmd" if os.name == "nt" else "esbuild")
    subprocess.run([esb, src, "--bundle", "--platform=node", "--log-level=warning", f"--outfile={out}"], check=True)
    return json.loads(subprocess.run(["node", out], check=True, capture_output=True, text=True, encoding="utf-8").stdout)


TL = timeline()
W, CUT, TOTAL, WORDS = TL["W"], TL["CUT"], int(TL["TOTAL"]), TL["words"]
N = ns(TOTAL / FPS)
U.N = N
F = np.arange(N) / SR * FPS                                        # video frame of every sample
SHOTS = sorted((k for k in CUT if k != "end"), key=lambda k: CUT[k])
VOICE = os.environ.get("TOUCH_VOICE") or os.path.join(VID, "voice", "voice.wav")
HAS_VOICE = os.path.exists(VOICE)
VL = -15.0 if HAS_VOICE else -16.0                                 # narrator level before the final gain
CUES = []


def S(f):
    return f / FPS


def ss(a, b, f):
    u = min(1.0, max(0.0, (f - a) / max(1e-6, b - a)))
    return u * u * (3 - 2 * u)


# ================================================================ EFFECTS
hero, wet, tail = np.zeros((2, N)), np.zeros((2, N)), np.zeros((2, N))   # tail = what may ring past the last word


def put(buf, x, f, gain=1.0):
    i = ns(S(f))
    a, b = max(0, i), min(N, i + x.shape[1])
    if b > a:
        buf[:, a:b] += gain * x[:, a - i:b - i]


# a few library recordings that are not in this video's own palette: "pal:NAME" and "mid:NAME"
EXTRA = dict(pal=os.path.join(GEN, "assets", "sfx", "natural"), mid=os.path.join(U.AS, "sfx_mid"))


def snd(name):
    if ":" in name:
        d, n = name.split(":", 1)
        return st(U.trim(U.load(os.path.join(EXTRA[d], n + ".mp3"))))
    return st(U.load(os.path.join(PAL, name + ".wav")))


def ev(f, name, lufs, rate=1.0, p=0.0, rev=0.0, low=0, high=0, fin=0.002, fout=0.05, at="start", cap=-7.0, a=0.0, b=None, until=None, buf=None):
    """one recording at video frame f; lufs = its loudest 400 ms. at="peak": the loudest instant lands on f. until = frame by which it has ended"""
    x = snd(name)[:, ns(a): ns(b) if b else None]
    if rate != 1.0:
        x = signal.resample(x, int(x.shape[1] / rate), axis=1)
    if low:
        x = lp(x, low)
    if high:
        x = hp(x, high)
    cue = f
    if at == "peak":
        k = ns(0.01)
        e = np.convolve(np.abs(x).max(0), np.ones(k) / k, "same")
        f = f - np.argmax(e) / SR * FPS
    if until is not None:
        x = x[:, : max(ns(0.05), ns(S(until - f)))]
        fout = max(fout, min(0.15, x.shape[1] / SR * 0.4))
    x = fades(x, fin, min(fout, x.shape[1] / SR * 0.45))
    x = x * dbg(lufs - momentary_max(np.pad(x, ((0, 0), (ns(0.2), ns(0.4))))))
    pk = np.abs(x).max()
    if pk > dbg(cap):
        x = x * (dbg(cap) / pk)
    if p:
        x = np.stack([x[0] * min(1, 1 - p), x[1] * min(1, 1 + p)])
    put(hero if buf is None else buf, x, f)
    if rev:
        put(wet, x, f, rev)
    CUES.append((round(float(cue), 1), name, lufs))


def footfalls(dist, f0, f1, L, D):
    """frames on which a sole lands in walkAct: the walked distance x passes (m + 0.4) * L, plus the last one when he stops"""
    out = []
    for f in range(int(f0), int(f1)):
        x0, x1 = dist(f - 1), dist(f)
        if (np.floor(x1 / L - 0.4) > np.floor(x0 / L - 0.4) and x1 < D - 0.05) or (x0 < D - 0.01 <= x1):
            out.append(f)
    return out


def effects():
    w, c = W, CUT
    R = 0.12                                                       # room send
    # ---------------- h1: from frame 0 the palm is on the closed book, the pages storm out
    ev(c["h1"], "hand_on_book_1", -19)
    ev(c["h1"], "whoosh_deep_2", -18, fout=0.3)
    ev(c["h1"] + 1, "page_riffle_1", -20, p=-0.2)
    ev(c["h1"] + 3, "page_snap_1", -23, p=0.3)
    ev(c["h1"] + 5, "wind_swirl_1", -24, fin=0.1)
    ev(c["h1"] + 8, "gasp", -25, p=0.1)
    ev(c["h1"] + 10, "cloth_1", -28, p=-0.2)
    ev(c["h1"] + 14, "page_fast_1", -22, p=0.3)
    ev(c["h1"] + 18, "page_flutter_3", -22, p=-0.3, b=2.2, fout=0.4)
    ev(c["h1"] + 22, "paper_toss_1", -25, p=0.5, b=1.6, fout=0.3)
    ev(c["h1"] + 30, "page_flip_2", -24, p=-0.4)
    ev(c["h1"] + 36, "paper_swoosh_1", -24, p=0.4)
    ev(c["h1"] + 42, "chair_creak_1", -29, p=0.2, rev=R)
    ev(c["h1"] + 48, "page_flip_4", -25, p=0.1)
    # ---------------- h2: the hand close, pages from under the fingers
    ev(c["h2"] + 1, "tap_cover_1", -21)
    ev(w["touching"], "hand_on_book_2", -22)
    ev(c["h2"] + 2, "page_sweep_3", -21, p=-0.3)
    ev(c["h2"] + 6, "whoosh_1", -22, p=0.3)
    ev(c["h2"] + 12, "page_flip_9", -23, p=0.4)
    ev(c["h2"] + 18, "page_snap_2", -24, p=-0.4)
    ev(c["h2"] + 24, "page_flip_3", -25, p=0.2, until=c["m1"] + 3)
    # ---------------- m1: a bored poke, silence, the maths pages burst out
    ev(c["m1"] + 3, "exhale_1", -27, until=w["touch1"])
    ev(c["m1"] + 6, "chair_creak_3", -30, p=-0.2, until=w["touch1"] + 4)
    ev(w["touch1"], "tap_finger_1", -19, at="peak")
    go = w["math1"] + 13
    ev(go, "tap_cover_3", -18, at="peak")
    ev(go, "whoosh_2", -18, p=-0.2)
    ev(go + 1, "page_fast_2", -19, rate=1.1, p=0.2)
    ev(go + 4, "page_flip_1", -22, rate=1.1, p=-0.5)
    ev(go + 7, "page_snap_1", -22, p=0.4)
    ev(go + 8, "gasp", -29)
    ev(go + 10, "page_flip_3", -22, rate=1.15, p=0.5)
    ev(go + 13, "pencil_write_1", -27, p=-0.3)
    ev(go + 16, "page_snap_3", -23, p=-0.4)
    ev(go + 19, "page_flutter_1", -23, rate=1.1, p=0.1, until=c["m2"] + 8)
    ev(go + 24, "page_flip_5", -24, rate=1.1, p=-0.2)
    ev(w["open1"], "tap_cover_4", -27, p=0.2)
    # ---------------- m2: the pencil fills the sheet, the full stop
    dot = w["math2"] + 1
    ev(c["m2"], "page_flip_2", -26, p=-0.4)
    ev(c["m2"] + 1, "pencil_write_2", -21, p=-0.15, until=dot - 6)
    ev(c["m2"] + 7, "scribble_1", -25, p=0.2, until=dot - 6)
    ev(c["m2"] + 15, "pencil_write_3", -23, p=0.1, until=dot - 7)
    ev(dot, "pencil_dot_1", -18, at="peak")
    ev(dot + 3, "pen_click", -30, p=0.3)
    ev(dot + 9, "sigh_short", -27)
    # ---------------- k1: one finger, diagrams, the hands go up by themselves
    hit, go = w["touch2"] + 4, w["touch2"] + 8
    ev(c["k1"] + 1, "chair_creak_2", -31, p=0.2)
    ev(hit, "tap_finger_2", -19, at="peak")
    ev(go, "page_flutter_2", -20, p=-0.2, until=go + 34)
    ev(go, "whoosh_swish_1", -20, p=0.4)
    ev(go + 2, "chair_scrape_1", -29, p=-0.3, rev=R)
    ev(go + 3, "whoosh_swish_2", -21, p=-0.4)
    ev(w["touch2"] + 13, "cloth_4", -23, p=-0.2)
    ev(go + 6, "page_sweep_1", -22, p=0.3)
    ev(w["touch2"] + 15, "sleeve_quick", -23, p=0.3)
    ev(w["touch2"] + 17, "cloth_5", -23, p=0.2)
    ev(go + 11, "whoosh_swish_3", -22, p=-0.2)
    ev(w["touch2"] + 21, "cloth_7", -24, p=-0.1)
    ev(go + 16, "page_snap_2", -24, p=0.5)
    # ---------------- k2: the chop. Impact and crack exactly on "break"
    br = w["break1"]
    ev(c["k2"], "cloth_1", -26, until=br - 2)
    ev(c["k2"] + 2, "chair_creak_1", -29, p=0.2, until=br - 1)
    ev(br - 2, "whoosh_swish_4", -19, at="peak")
    ev(br, "desk_break_1", -13, at="peak", rev=R, cap=-5)
    ev(br, "desk_break_2", -15, at="peak", p=0.15, rev=R, cap=-5)
    ev(br, "hit_stone", -16, at="peak", low=900, cap=-5)
    ev(br, "hit_fist_low", -17, at="peak", cap=-5)
    ev(br + 1, "wood_crack_1", -18, p=-0.2)
    ev(br + 3, "desk_debris", -23, p=0.2)
    ev(br + 4, "wood_crack_2", -20, p=0.3)
    ev(br + 5, "book_close", -23, p=-0.3)
    ev(br + 6, "wood_fall_1", -19, p=-0.3, rev=R)
    ev(br + 7, "wood_crack_3", -23, p=0.1)
    ev(br + 9, "cup_saucer", -25, p=0.45, rev=R)
    ev(br + 10, "pencils_fall_1", -23, p=0.3)
    ev(br + 12, "wood_fall_2", -21, p=0.3, rev=R)
    ev(br + 13, "pencil_fall_1", -24, p=-0.45, rev=R)
    ev(br + 15, "pencils_roll", -25, p=0.2)
    ev(br + 18, "wood_fall_3", -23, p=-0.1, rev=R)
    ev(br + 20, "pencil_fall_2", -26, p=0.5, rev=R)
    ev(br + 22, "gulp", -24)
    ev(br + 24, "wood_crack_4", -27, p=0.4)
    # ---------------- d1: glances over the wreckage, a finger on the diary
    hit, go = w["diary"] - 4, w["diary"] - 1
    ev(c["d1"] + 2, "wood_crack_2", -29, rate=0.85, p=-0.4)
    ev(c["d1"] + 12, "wood_crack_3", -30, rate=0.9, p=0.4)
    ev(c["d1"] + 16, "chair_creak_4", -31)
    ev(hit - 2, "latch_1", -22, p=-0.1)
    ev(hit, "tap_finger_3", -20, at="peak")
    ev(hit + 3, "latch_2", -23, p=0.1)
    ev(go, "diary_flap", -21)
    ev(go + 1, "page_flip_6", -24, rate=1.2, p=-0.4)
    ev(go + 4, "page_snap_4", -25, rate=1.2, p=0.4)
    ev(go + 7, "page_flip_7", -25, rate=1.2, p=0.2)
    ev(go + 10, "page_flutter_5", -24, rate=1.2, p=-0.2, until=c["d2"] + 20)
    ev(go + 14, "page_snap_5", -26, rate=1.2, p=0.5)
    ev(go + 18, "page_flip_8", -26, rate=1.2, p=-0.5)
    # ---------------- d2: horror, the hand jumps back, wipes itself on the sweatshirt
    h = w["wish"] - 5
    ev(c["d2"] + 2, "latch_3", -28, p=0.2)
    ev(h, "whoosh_swish_4", -22, p=0.3, at="peak")
    ev(h + 1, "gasp", -20)
    ev(h + 2, "cloth_grab", -23)
    ev(h + 6, "chair_move_1", -26, p=-0.2, rev=R)
    ev(w["hadnt"], "accent_record_scratch", -17, at="peak")
    ev(h + 15, "cloth_2", -23, p=-0.15)
    ev(h + 18, "cloth_6", -24, p=0.1)
    ev(h + 21, "cloth_3", -24, p=-0.1)
    ev(w["hadnt"] + 9, "page_flip_7", -28, p=0.5)
    # ---------------- i1: the fat dictionary
    hit, go = w["italian1"] - 3, w["italian1"]
    ev(c["i1"] + 1, "book_heavy_drop", -18, at="peak", rev=R)
    ev(hit, "tap_cover_2", -19, at="peak")
    ev(go, "page_riffle_2", -20, rate=0.9, p=-0.2, until=c["r1"] + 4)
    ev(go + 2, "wind_swirl_2", -23, rate=0.9, until=c["r1"] + 4)
    ev(go + 6, "page_flutter_4", -23, rate=0.9, p=0.3, until=c["r1"])
    ev(go + 10, "page_riffle_3", -22, rate=0.9, p=0.4, until=c["r1"] + 4)
    ev(go + 16, "whoosh_4", -24, p=-0.4)
    ev(w["dictionary"] + 6, "page_snap_3", -24, p=-0.3)
    ev(c["r1"] - 5, "page_close_1", -23)
    # ---------------- r1: the trattoria; he orders, the cook stops writing
    opn, kiss = w["italian2"] - 3, w["italian2"] + 16
    ev(c["r1"] + 4, "cup_saucer", -27, p=0.4, rev=R)
    ev(c["r1"] + 14, "glass_tink", -28, p=-0.4, rev=R)
    ev(c["r1"] + 30, "plate_clink_2", -30, p=0.55, rev=R)
    ev(w["restaurant"], "fork_plate_1", -28, p=-0.3, rev=R)
    ev(w["order"] - 3, "chair_creak_2", -29, p=0.15)
    ev(w["order"], "scribble_2", -26, p=0.35, until=w["pizza"] + 4)
    ev(w["order"] + 5, "sleeve_quick", -27, p=-0.1)
    ev(c["r1"] + 6, "pencil_write_2", -29, p=0.35, until=c["r1"] + 32)         # the chef writes the whole time, to pizza+5
    ev(c["r1"] + 33, "pencil_write_3", -29, p=0.35, until=w["order"])
    ev(w["pizza"] + 5, "pencil_dot_3", -26, p=0.35, at="peak")
    ev(kiss, "pal:PX30_suction_pop", -24, at="peak")                              # the kiss off the fingertips
    ev(w["restaurant"] - 5, "cloth_5", -29, p=-0.15)
    ev(opn, "cloth_3", -27)
    ev(kiss - 7, "cloth_7", -28)
    ev(kiss + 7, "whoosh_swish_3", -27, at="peak")
    ev(w["italian2"] + 18, "chef_sniff_2", -24, p=0.3)
    ev(kiss + 6, "plate_down", -28, p=-0.5, rev=R)
    # ---------------- r2: the cook cries
    ev(c["r2"], "cloth_4", -26, p=0.1)
    ev(w["chef"], "chef_sniff_1", -21)
    ev(w["cries"], "chef_cry_1", -18, rev=R)
    ev(w["cries"] + 14, "chef_cry_3", -21, p=0.15, rev=R, until=c["n1"] + 6)
    ev(w["cries"] + 3, "chef_wail", -23, p=-0.1, rev=R, until=c["n1"] + 4)
    # ---------------- n1: every night: plates, crust, cheese
    b = c["n1"] + 7
    ev(c["n1"] + 1, "plate_stack_1", -22, p=-0.35, rev=R)
    ev(c["n1"] + 5, "chair_creak_4", -31, p=0.2)
    ev(c["n1"] + 8, "plate_stack_2", -25, p=-0.3, rev=R)
    ev(b, "bite_crust_1", -20)
    ev(b + 3, "cheese_stretch_1", -26, p=0.1, until=b + 14)
    ev(b + 11, "cheese_stretch_2", -27, p=-0.1, until=b + 21)
    ev(b + 20, "chew_1", -24)
    ev(b + 26, "chew_2", -26)
    ev(b + 30, "plate_clink_1", -28, p=0.4, rev=R)
    ev(b + 33, "chew_3", -26, until=c["n2"] + 6)
    # ---------------- n2 / n3: the man gets up and walks past (the same clock as the picture)
    go = w["man1"] - 6
    path = [(1.32, -1.22), (0.92, -0.86), (0.44, -0.22), (0.52, 0.7), (0.95, 1.75), (1.5, 2.6)]
    D = float(sum(np.hypot(q[0] - p[0], q[1] - p[1]) for p, q in zip(path, path[1:])))

    def walked(f):
        t, r = max(0.0, f - go), 12.0
        return min(D, 0.0305 * (t * t / (2 * r) if t < r else t - r / 2))

    ev(c["n2"] + 2, "chair_move_2", -23, p=0.45, rev=R)
    ev(c["n2"] + 8, "chew_4", -28, p=-0.1)
    ev(go - 6, "coat_flap_1", -22, p=0.4)
    ev(go + 1, "coat_swish", -24, p=0.35)
    ev(go + 10, "cloth_2", -30, p=0.2)
    ev(c["n2"] + 30, "fork_plate_2", -30, p=-0.4, rev=R)
    steps = footfalls(walked, c["n2"], c["n3"], 0.53, D)
    for i, f in enumerate(steps):
        ev(f, f"step_man_{1 + i % 6}", -23 - 0.3 * i, p=0.35 - 0.1 * i, rev=R * 1.4, at="peak")
    fall_from, hit = w["falls"] - 11, w["falls"] + 1
    for i, f in enumerate(footfalls(lambda f: walked(f + 27), c["n3"], min(hit + 26, c["p1"]), 0.53, D)):
        ev(f, f"step_man_{7 + i % 2}", -26 - 1.5 * i, p=0.3 + 0.1 * i, rev=R * 1.6, at="peak")
    ev(fall_from - 2, "coat_swish", -26, p=0.25, rate=1.15)
    ev(fall_from, "whoosh_3", -23)
    ev(hit, "notebook_slap_1", -15, at="peak", rev=R, cap=-5)
    ev(hit, "hit_heart", -22, at="peak")
    ev(hit + 9, "notebook_slap_2", -25, at="peak", rev=R)
    ev(hit + 13, "tap_cover_3", -29, at="peak")
    # ---------------- p1: he picks it up and waves it after the man
    grab, up, out = w["pick"] + 1, w["up"] + 5, w["give"] + 3
    ev(c["p1"] + 1, "chair_creak_1", -28)
    ev(c["p1"] + 3, "cloth_2", -26, p=-0.1)
    ev(grab, "notebook_pickup_1", -21)
    ev(up, "cloth_7", -25)
    ev(w["give"] + 4, "sleeve_quick", -24, p=0.3)                        # his "hey": only the arm, no second voice
    ev(out + 6, "step_man_8", -31, p=0.6, rev=0.3)
    # ---------------- b1: touched. Riser, a low note, the hall goes away, pages crawl out
    hit, go = w["touched"], w["touched"] + 4
    ev(hit, "riser_cymbal", -20, at="peak", a=0.9, fin=0.2)
    ev(hit, "hand_on_book_3", -20, at="peak")
    ev(hit, "tap_finger_4", -23, at="peak")
    ev(hit, "hit_piano_low", -16, at="peak", rev=R, until=c["b2"] + 24, cap=-6)
    ev(go, "whoosh_deep_3", -19, until=c["b2"] + 10, fout=0.5)
    ev(go + 2, "page_snap_2", -23, rate=0.8, p=-0.4)
    ev(go + 4, "page_flutter_3", -23, rate=0.75, p=0.3, until=c["b2"] + 6)
    ev(go + 10, "page_riffle_4", -24, rate=0.85, p=-0.3, until=c["b2"] + 14)
    # ---------------- b2: it is in Italian
    ev(c["b2"], "page_flip_6", -21, rate=0.85)
    ev(c["b2"] + 3, "pencil_write_4", -26, p=-0.2, until=w["italian3End"])
    ev(w["italian3"], "hit_heart", -19, at="peak")
    ev(w["italian3"] + 9, "page_snap_4", -25, p=0.4)
    ev(w["italian3End"] - 2, "page_flip_5", -24, p=0.2)
    # ---------------- e1: everything: the black storm
    ev(c["e1"], "whoosh_deep_1", -18, until=c["e2"] + 12, fout=0.6)
    ev(c["e1"] + 1, "page_flutter_4", -20, rate=0.75, p=-0.35, until=c["e2"] + 8)
    ev(c["e1"] + 4, "page_riffle_4", -21, rate=0.9, p=0.35, until=c["e2"] + 8)
    ev(c["e1"] + 8, "paper_spin_1", -24, p=-0.2, until=c["e2"] + 10)
    ev(c["e1"] + 12, "wind_gust_1", -23, until=c["e2"] + 14, fin=0.15)
    ev(w["everything"], "gasp", -21)
    ev(w["everything"] + 8, "page_snap_5", -24, rate=0.85, p=0.5)
    ev(w["everything"] + 14, "page_flip_8", -24, rate=0.8, p=-0.5)
    # ---------------- e2: names and faces: six pages slap past until name+6
    for i, n in enumerate(("page_snap_1", "page_snap_2", "page_snap_3", "page_snap_4", "page_snap_5", "page_flip_4")):
        ev(c["e2"] + 1 + i * (w["name"] + 5 - c["e2"]) / 5, n, -21, p=(-0.4, 0.3, -0.2, 0.4, -0.3, 0.1)[i], at="peak")
    ev(w["name"] + 1, "scribble_3", -27, p=0.2, until=c["e3"] + 4)
    ev(w["name"] + 6, "hit_fist_low", -21, at="peak")
    # ---------------- e3: the banks crossed out one after another (the picture's own four strikes)
    d = (w["robbed"] - w["bank"]) / 2
    ev(c["e3"], "page_sweep_5", -21)
    for i, f in enumerate([w["bank"], w["bank"] + d, w["robbed"], w["robbed"] + min(d, 9)]):
        ev(f, f"scribble_{1 + i % 3}", -20 - (i == 3), rate=1.15, p=(-0.35, 0.0, 0.35, 0.15)[i], until=f + 8)
        ev(f + 3, "tap_finger_4", -27, at="peak", p=(-0.35, 0.0, 0.35, 0.15)[i])
    ev(w["robbed"], "hit_door_boom", -21, at="peak", until=c["e4"] + 8)
    # ---------------- e4: the drawn barrel, then the real one: the lamp clicks on and rings (hid1+3 .. money+2)
    ev(c["e4"] + 1, "page_flip_1", -22)
    ev(w["hid1"], "pencil_dot_2", -23, at="peak")
    ev(w["hid1"] + 3, "pal:PX22_light_switch", -20, at="peak", p=0.35)
    ev(w["money"] - 2, "mid:px_ding_0", -23, p=0.4, rev=R, until=w["money"] + 26, fout=0.4)
    ev(w["money"] - 2, "chair_creak_2", -28)
    ev(w["money"], "hit_stone", -25, at="peak", rate=0.8, low=1200)
    ev(w["money"] + 2, "wood_crack_3", -27, p=0.45)
    ev(w["money"] + 8, "gulp", -26)
    # ---------------- e5: the cross at tony-4; the storm dies from tony-9; at tony+12 the chair creaks and all goes still
    ev(c["e5"] + 1, "page_flutter_6", -24, p=-0.3, until=w["tony"], fout=0.3)
    ev(c["e5"] + 2, "scribble_2", -24, until=w["tony"] - 5)
    ev(w["tony"] - 4, "pencil_dot_3", -19, at="peak")
    ev(w["tony"], "hit_thunder", -21, at="peak", until=w["tony"] + 12, fout=0.25)
    ev(w["tony"] + 2, "whoosh_swish_2", -28, rate=0.8)
    ev(w["tony"] + 12, "chair_creak_3", -24, p=-0.15)
    # ---------------- e6: under the table, in the hush: both feet slowly go up, the lace hangs
    up = c["e6"] + 6
    ev(up, "cloth_5", -28, p=0.15)
    ev(up + 12, "chair_creak_4", -29, p=0.2)
    ev(up + 16, "cloth_1", -31, rate=0.9, until=c["c1"] + 4)
    ev(up + 27, "gulp", -29, rate=0.9, until=c["c1"] + 4)
    # ---------------- c1: the man comes back; four heavy steps to the table (picture: z 2.5 -> 1.12)
    z = lambda f: 1.38 * ss(c["c1"] - 8, c["c2"] - 12, f)
    st_ = footfalls(z, c["c1"], c["c2"] - 12, 0.69, 9.0)
    for i, f in enumerate(st_):
        ev(f, f"step_man_{1 + i % 4}", -24 + 1.2 * i, rev=R, at="peak")
    ev(c["c2"] - 12, "step_shoe_7", -19, rev=R, at="peak")
    ev(c["c1"] + 4, "coat_swish", -26, p=-0.2)
    ev(w["comes"], "hit_heart", -20, at="peak")
    ev(c["c1"] + 18, "cloth_1", -31)
    # ---------------- c2: "Did you read it?"
    ev(c["c2"] + 2, "coat_swish", -27)
    ev(w["did"] + 4, "chair_creak_1", -30, p=-0.3)
    ev(w["did"] + 8, "cloth_4", -31)
    ev(w["read2"], "hit_piano_low", -25, at="peak", until=c["c3"] + 18, fout=0.4)
    # ---------------- c3: the notebook held out with both hands
    ev(c["c3"], "cloth_1", -27)
    ev(c["c3"] + 5, "notebook_pickup_2", -24)
    ev(c["c3"] + 13, "chair_creak_2", -29, p=0.2)
    ev(w["open2End"] + 2, "gulp", -26, until=c["c4"] + 6)
    # ---------------- c4: that is the truth
    ev(c["c4"] + 1, "chair_creak_1", -28)
    ev(w["truth"] + 1, "cloth_4", -27)
    ev(w["truth"] + 9, "exhale_2", -26, until=c["c5"] + 4)
    # ---------------- c5: he leans in; the cook freezes with a pizza
    ev(c["c5"], "chair_creak_3", -28, rate=0.85)
    ev(c["c5"] + 4, "cloth_6", -27, p=0.2)
    ev(c["c5"] + 8, "plate_clink_3", -29, p=-0.55, rev=0.25)
    ev(c["c5"] + 18, "hand_on_book_4", -23, at="peak")                         # the palm on the cloth, the table creaks
    ev(c["c5"] + 18, "chair_creak_4", -27, rate=0.75, p=0.2)
    ev(c["c6"], "riser_violin", -28, at="peak", a=2.4, fin=0.6, until=c["c6"] + 3)
    # ---------------- c6: "No."
    ev(c["c6"] + 1, "glass_tink", -33, p=0.4)
    ev(c["c6"] + 4, "tap_finger_4", -33, rate=1.5)
    ev(w["noEnd"] + 2, "gulp", -27, until=c["c7"] + 4)
    # ---------------- c7: a lie: the cook sinks behind the counter
    ev(c["c7"] + 4, "accent_slide_down", -22)
    ev(c["c7"] + 4, "cloth_3", -27, p=0.2)                                     # the apron, the whole way down
    ev(c["c7"] + 16, "cloth_1", -29, p=0.2)
    ev(c["c7"] + 26, "cloth_2", -29, p=0.15, until=c["g1"] - 9)
    ev(c["c7"] + 12, "plate_down", -26, p=-0.2, rev=0.25)
    ev(c["c7"] + 16, "wood_crack_4", -30, p=0.3)
    ev(c["c7"] + 22, "plate_clink_4", -29, p=0.2, rev=0.25)
    # ---------------- g1: the smile takes its time
    t0 = w["smiles"] - 4
    ev(c["g1"] + 5, "chair_creak_3", -31, p=-0.2)
    ev(t0, "cloth_7", -29)
    ev(t0 + 14, "hit_heart", -23, at="peak")
    # ---------------- g2: he takes the notebook; it does not come at once
    ev(c["g2"] + 1, "coat_swish", -28)
    ev(w["takes"] + 2, "cloth_grab", -23)
    ev(w["takes"] + 2, "pal:PX29_leather_stretch", -21, a=0.45, b=1.5, until=w["notebook2"])
    ev(w["takes"] + 5, "notebook_pickup_1", -23)
    ev(w["notebook2"], "cloth_3", -25, p=-0.3)
    ev(w["notebook2"] + 3, "sleeve_quick", -27, p=0.2)
    # ---------------- g3: to the door
    ev(c["g3"], "coat_flap_1", -25, p=0.15)
    ev(c["g3"] + 1, "step_tile_8", -23, p=0.05, rev=0.25, at="peak")
    ev(c["g3"] + 26, "coat_swish", -30, p=0.35)
    walk = lambda f: 0.25 + 0.036 * (f - c["g3"])
    for i, f in enumerate(footfalls(walk, c["g3"] + 1, c["g4"], 0.594, 2.14)):
        ev(f, f"step_tile_{1 + i % 6}", -23 - 1.0 * i, p=0.1 + 0.08 * i, rev=0.25, at="peak")
    ev(c["g3"] + 10, "coat_swish", -30, p=0.25)
    ev(c["g3"] + 26, "chair_creak_4", -32, p=-0.4)
    # ---------------- g4: he breathes out and goes slack; the left leg slides out
    ev(c["g4"] + 1, "cloth_2", -28)
    ev(w["breathe"] - 4, "sigh_relief", -21, until=w["breathe"] + 24, fout=0.25)
    ev(w["breathe"] + 2, "chair_creak_1", -26)
    ev(w["again"] + 9, "chair_creak_2", -26)
    ev(w["again"] + 12, "exhale_3", -27, until=c["s1"] + 6)
    ev(w["again"] + 15, "step_shoe_2", -29, p=-0.3, rate=0.85)
    # ---------------- s1: the palm on the brass at s1+8; everything stops on "stops"
    ev(c["s1"] + 1, "step_tile_7", -28, rev=0.25, at="peak")
    ev(c["s1"] + 8, "hand_on_book_5", -28, at="peak", until=w["stops"])
    ev(c["s1"] + 8, "door_handle_1", -27, rev=R, until=w["stops"])
    ev(c["s1"] + 10, "door_creak", -29, rev=R, until=w["stops"], fout=0.03)
    # ---------------- s2: his back, his face in the dark glass (very quiet: the hush holds)
    ev(c["s2"] + 2, "cloth_4", -33)
    ev(w["turn"], "door_handle_4", -32, rev=R)
    ev(c["s2"] + 30, "cloth_7", -33, until=c["s3"])
    # ---------------- s3: from the street, through the glass: a muffled street, a far car
    ev(c["s3"] + 2, "pal:PX30_car_modern_away", -29, p=-0.4, high=60, low=1200, fin=0.5, until=c["s3b"] + 8, fout=0.5)
    ev(c["s3"] + 3, "wind_gust_2", -30, fin=0.15, low=3000)
    ev(c["s3"] + 20, "cloth_6", -34, low=3000)
    ev(w["quietly"] + 6, "door_handle_5", -35, low=2500)
    # ---------------- s3b: inside again: he suspects nothing, turns in the chair and relaxes; the dark back at the door
    ev(c["s3b"] + 2, "chair_creak_4", -33, rate=0.85, p=-0.2)
    ev(c["s3b"] + 9, "cloth_1", -33, rate=0.9, p=0.15, low=5000)
    ev(c["s3b"] + 17, "exhale_2", -33, until=c["s4"] + 2)
    # ---------------- s4: the Italian phrase: as good as silence
    ev(c["s4"] + 2, "chair_creak_2", -34, until=w["hai"])
    ev(c["s4"] + 9, "cloth_6", -35, low=4000)
    ev(w["slacciataEnd"] + 2, "latch_1", -33, until=c["s5"] + 6)
    # ---------------- s5: the eyes and the head go down by themselves
    ev(c["s5"] + 2, "gulp", -31)
    ev(c["s5"] + 13, "cloth_6", -32)
    ev(c["s5"] + 18, "chair_creak_1", -31, until=c["s6"] + 8)
    # ---------------- s6: a low hit on the cut to the glass, chopped off by the end of the film; no sound after the words
    end = w["shoeEnd"]
    ev(c["s6"], "hit_door_boom", -17, at="start", low=600, buf=tail, cap=-8)
    ev(c["s6"] + 1, "cloth_1", -31, until=end)
    ev(c["s6"] + 4, "chair_creak_3", -33, until=end)


# ================================================================ BEDS
def level(v, most=4.0):
    """a slow ride (3 s window) that pulls every stretch toward the same loudness"""
    mono = v if v.ndim == 1 else v.mean(0)
    h = ns(0.05)
    e = [mono[max(0, i - ns(1.5)): i + ns(1.5)] ** 2 for i in range(0, len(mono), h)]
    db = np.array([10 * np.log10(np.mean(np.sort(x)[: max(1, int(len(x) * 0.9))]) + 1e-12) for x in e])
    g = np.clip(np.median(db) - db, -most, most)
    k = np.hanning(21)
    g = np.convolve(np.pad(g, 10, mode="edge"), k / k.sum(), "valid")
    return v * dbg(np.interp(np.arange(len(mono)), np.arange(len(g)) * h, g))


def looped(x, xf=1.0):
    """a recording made into a seamless circle"""
    k = ns(xf)
    u = np.sqrt(ramp(k))
    y = x[:, : x.shape[1] - k].copy()
    y[:, :k] = y[:, :k] * u + x[:, -k:] * u[::-1]
    return y


def beds():
    out = np.zeros((2, N))
    c, w = CUT, W

    def layer(name, keys, offset=0.0, low=0, high=0, most=6.0):
        """keys = [(frame, dB against the voice level or None)], linear between them"""
        x = snd(name)
        x = level(looped(x, min(1.0, x.shape[1] / SR / 4)), most)
        if low:
            x = lp(x, low)
        if high:
            x = hp(x, high)
        ref = integrated(x)
        y = x[:, (np.arange(N) + ns(offset)) % x.shape[1]]
        g = np.array([0.0 if k[1] is None else dbg(VL + k[1] - ref) for k in keys])
        out[:] += y * np.interp(F, [k[0] for k in keys], g)[None]
        CUES.append((keys[0][0], "bed:" + name, max(VL + k[1] for k in keys if k[1] is not None)))

    r1, b1, c1, s1, s3, s5 = c["r1"], w["touched"], c["c1"], c["s1"], c["s3"], c["s3b"]
    # the room at sunset: h1..i1, over before "At a little restaurant"
    nxt = min((x["start"] for x in WORDS if x["start"] * FPS >= r1 - 1), default=S(r1))
    room_end = min(r1 + 1, nxt * FPS)
    keep = out.copy()
    out[:] = 0
    layer("amb_room_birds", [(0, -23), (room_end, -23), (room_end + 1, None)], offset=2.0, most=9.0)
    layer("amb_room_clock", [(0, -30), (room_end, -30), (room_end + 1, None)])
    steady.until(out, S(room_end), 0.25)
    out += keep
    # the trattoria: quiet voices and crockery, the oven, a candle. The hum dies as the man comes, and all goes still on "stops"
    c2, g1, g4, tony, stops = c["c2"], c["g1"], c["g4"], w["tony"], w["stops"]
    layer("amb_trattoria_1", [(r1 - 6, None), (r1 + 1, -21), (b1 - 2, -21), (b1 + 14, None), (c1 - 4, None), (c1 + 4, -22), (c2 - 12, -34), (g1, -34), (g4 + 8, -26),
                              (s1 - 2, -26), (s1 + 10, None)], offset=4.0, most=9.0)
    layer("amb_oven_fire", [(r1 - 6, None), (r1 + 1, -27), (b1, -27), (b1 + 14, -25), (c1 + 8, -26), (stops - 2, -25), (stops + 3, -34), (s3 - 2, -34), (s3 + 2, -36),
                            (s5 - 2, -36), (s5 + 2, -29), (TOTAL, -29)], offset=1.0)
    layer("amb_candle", [(r1 - 6, None), (r1 + 1, -30), (b1, -30), (b1 + 14, None), (c1 + 8, -30), (stops - 2, -30), (stops + 3, -40), (s3 - 2, -40), (s3 + 2, None),
                         (s5 - 2, None), (s5 + 2, -34), (TOTAL, -34)])
    # the hall goes away under the black notebook: a low rumble instead of it (it sinks in the hush after "Tony")
    layer("rumble_low", [(b1 - 2, None), (b1 + 14, -24), (tony + 8, -24), (tony + 14, -33), (c1 - 4, -33), (c1 + 20, -31), (w["breathe"], -32), (w["againEnd"], None)], offset=0.5, most=9.0)
    layer("heartbeat_slow", [(c["e1"] - 2, None), (c["e1"] + 20, -25), (tony + 8, -25), (tony + 14, -30), (c1 - 4, -28), (c["c5"], -26), (c["c6"] + 3, -22), (c["c7"] + 6, -22),
                             (g1, -27), (w["breathe"] - 6, -28), (w["breathe"] + 8, None)], most=3.0)
    # through the glass we stand in the street
    layer("amb_street_quiet", [(s3 - 2, None), (s3 + 2, -24), (s5 - 2, -24), (s5 + 2, None)], offset=3.0, low=2500, most=9.0)
    cuts = [S(r1), S(b1 + 8), S(c1), S(s1), S(s3), S(s5)]                     # s5 here = s3b: back inside
    return hp(out, 35), cuts


# ================================================================ MUSIC
# Sneaky tiptoe tune (A major/minor, ~52 bpm in bars of 4.61 s) under the books and the restaurant: mysterious, not creepy
# (the music box of the library is a minor-key "creepy music box"). From "touched": a very even low drone. Nothing from the door on.
BAR = 4.61
MUS = dict(a=-11.5, b=-13.0)                                      # track level against the narrator, LU


def music():
    c, w = CUT, W
    mus = lambda n: st(U.load(os.path.join(GEN, "assets", "music", n + ".mp3")))
    out = np.zeros((2, N))
    a = mus("toon_ins_sneaky")[:, : ns(5 * BAR + 0.5)]
    a = looped(a, 0.5)                                            # 5 bars, seamless
    a = a * dbg(VL + MUS["a"] - integrated(a))

    def lay(x, pts):
        """pts = [(frame, linear gain)]; the source starts at the first of them"""
        i = ns(S(pts[0][0]))
        y = np.zeros((2, N))
        y[:, i:] = x[:, np.arange(N - i) % x.shape[1]]
        out[:] += y * np.interp(F, [q[0] for q in pts], [q[1] for q in pts], left=0, right=0)[None]

    lay(a, [(0, 1), (w["hadnt"] - 3, 1), (w["hadnt"], 0)])        # stops dead under the record scratch
    lay(a, [(c["i1"], 0), (c["i1"] + 4, 1), (w["touched"] - 16, 1), (w["touched"] - 1, 0)])
    CUES.append((0, "music:toon_ins_sneaky", VL + MUS["a"]))
    b = mus("horror_pixabay_anomaly")[:, ns(22.0):]
    b = peq(hp(b, 110), 1400, 6.0, 0.7)                           # the phone does not play its low end
    b = level(b, 4.0)
    b = b * dbg(VL + MUS["b"] - integrated(b[:, : ns(40)]))
    src = np.zeros((2, N))
    i = ns(S(w["touched"] + 4))
    src[:, i:] = b[:, : N - i]
    fade = dbg(-12.0)
    g = [(w["touched"] + 4, 0), (w["touched"] + 34, 1), (w["tony"] - 5, 1), (w["tony"] - 1, 0),     # a hole on "Tony"
         (c["c1"], 0), (c["c1"] + 12, 1), (w["no"] - 7, 1), (w["no"] - 3, 0),                       # and on "No" / "a lie"
         (c["g1"], 0), (c["g1"] + 12, 1), (w["againEnd"] - 6, 1), (w["againEnd"] + 6, fade), (c["s1"] - 6, 0)]
    out += src * np.interp(F, [q[0] for q in g], [q[1] for q in g], left=0, right=0)[None]
    CUES.append((w["touched"] + 4, "music:horror_pixabay_anomaly", VL + MUS["b"]))
    return out, [S(w["touched"])]


# ================================================================ VOICE
def spans():
    return [(ns(x["start"]), min(N, max(ns(x["end"]), ns(x["start"] + 0.1)))) for x in WORDS]


def ride(v):
    """the take gets louder on some lines ("He just says something", "He smiles"): a slow fader pulls those down (never up).
    From "Then he stops" to the Italian line he is held lower: it is the hush before it. voice.wav itself is not touched."""
    said = np.zeros(N)
    for i, j in spans():
        said[i:j] = 1
    k = kfilt(st(v))
    p = (k ** 2).sum(0) * said
    h, win = ns(0.05), ns(1.0)
    cp, cn = np.concatenate([[0], np.cumsum(p)]), np.concatenate([[0], np.cumsum(said)])
    at = np.arange(0, N, h)
    a, b = np.maximum(at - win // 2, 0), np.minimum(at + win // 2, N)
    loud = -0.691 + 10 * np.log10((cp[b] - cp[a]) / np.maximum(cn[b] - cn[a], 1) + 1e-12)
    cap = np.where((at >= ns(S(CUT["s1"]))) & (at < ns(S(CUT["s4"]))), VL - 0.6, VL + 2.0)
    cap = np.where((at >= ns(S(CUT["s3"]))) & (at < ns(S(CUT["s3b"]))), VL - 1.6, cap)     # "He just says something": his loudest line there
    g = np.where(cn[b] - cn[a] > 0, np.clip(cap - loud, -5.0, 0.0), 0.0)
    w = np.hanning(9)
    g = np.convolve(np.pad(g, 4, mode="edge"), w / w.sum(), "valid")
    return v * dbg(np.interp(np.arange(N), at, g))


def narrator():
    if HAS_VOICE:
        v = U.load(VOICE).mean(0)
        assert len(v) <= N + SR // 2, f"voice ({len(v) / SR:.2f} s) is longer than the video ({N / SR:.2f} s): update words.json"
        v = np.pad(v[:N], (0, max(0, N - len(v))))
        v = hp(v, 75)
        v *= dbg(VL - integrated(v))
        v = level(v)
        v *= dbg(VL - integrated(v))
        h = ns(0.002)                                             # gentle 3:1 so that his peaks do not pump the limiter
        e = np.sqrt(np.convolve(v ** 2, np.ones(ns(0.008)) / ns(0.008), "same"))[::h]
        over = np.maximum(20 * np.log10(e + 1e-9) - (-20.0), 0) * (2 / 3)
        g, out = 0.0, np.empty_like(over)
        up, down = 1 - np.exp(-0.002 / 0.005), 1 - np.exp(-0.002 / 0.09)
        for i, x in enumerate(over):
            g += (x - g) * (up if x > g else down)
            out[i] = g
        v = v * dbg(-np.interp(np.arange(len(v)), np.arange(len(out)) * h, out))
        v *= dbg(VL - integrated(v))
        v = ride(v)
        v *= dbg(VL - integrated(v))
        return U.limiter(st(v), -3.5)
    # stand-in: pink noise in the places of the words
    r = np.random.default_rng(19)
    f = np.fft.rfftfreq(N, 1 / SR)
    z = np.fft.irfft(np.fft.rfft(r.standard_normal(N)) / np.sqrt(np.maximum(f, 40.0)), N)
    z = bp(z, 120, 6000)
    env = np.zeros(N)
    for i, j in spans():
        k = min(ns(0.012), (j - i) // 3)
        env[i:j] = 1
        env[i:i + k] = ramp(k)
        env[j - k:j] = ramp(k)[::-1]
    v = z * env
    return st(v * dbg(VL - integrated(v)))


# ================================================================ MIX
def pdb(x):
    return 10 * np.log10(np.mean(x ** 2) + 1e-12)


def protect(voice, fx, rest, room=6.7):
    """on every word the narrator stands `room` dB over everything else (speech band). First the speech band of the one-shot
    effects is dipped (the thumps keep their weight); where that is not enough, the whole effect; and only where the bed or the
    music alone is still too close (quiet little words like "to", "you") they give way for that one word, by 5 dB at most.
    Returns fx, the gain for beds + music, and the words that needed each step"""
    sos = signal.butter(2, [160, 7500], "bandpass", fs=SR, output="sos")
    vb = bp(voice, 250, 5000)
    t = np.arange(N)
    hit = [set(), set(), set()]

    def dips(q, floor, pick, most):
        g = np.zeros(N)
        for n, (i, j) in enumerate(spans()):
            need = min(0.0, pdb(vb[:, i:j]) - pdb(q[:, i:j]) - floor)
            if need < -0.1:
                need = max(most, need * pick)
                lo, hi = max(0, i - ns(0.09)), min(N, j + ns(0.16))
                g[lo:hi] = np.minimum(g[lo:hi], np.interp(t[lo:hi], [i - ns(0.08), i, j, j + ns(0.14)], [0, need, need, 0]))
                dips.who.add(n)
        return g

    for _ in range(3):
        dips.who = hit[0]
        band = signal.sosfiltfilt(sos, fx, axis=1)
        fx = fx - band * (1 - dbg(dips(bp(fx + rest, 250, 5000), room, 1.15, -24.0)))[None]
    dips.who = hit[1]
    fx = fx * dbg(dips(bp(fx + rest, 250, 5000), room - 0.2, 1.5, -18.0))[None]
    under = np.zeros(N)
    for _ in range(2):
        dips.who = hit[2]
        under = np.maximum(under + dips(bp(fx + rest * dbg(under)[None], 250, 5000), room - 0.3, 1.2, -5.0), -5.0)
    return fx, dbg(under), [len(h) for h in hit]


def main():
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    os.makedirs(os.path.join(AUD, "stems"), exist_ok=True)
    v = narrator()
    effects()
    bedw, bcuts = beds()
    mus, mcuts = music()
    sfx = hp(hero + convolve_st(wet, make_ir(0.8, 19)) * 0.6, 35)
    trim = dbg(np.clip((VL - 9.0) - integrated(sfx), -6.0, 8.0))  # the effects stem ~9 LU under the narrator
    sfx *= trim
    with contextlib.redirect_stdout(io.StringIO()):
        bedw = steady.flat(v, bedw, WORDS, bcuts, lu=15.0, quiet=-19.0)
        mus = steady.flat(v, mus, WORDS, mcuts, lu=11.5)
    steady.until(sfx, S(W["shoeEnd"]) + 0.05, 0.12)               # after the last word: no new sound, no tail
    steady.until(mus, S(CUT["s1"]), 0.2)
    sfx += tail * trim
    sfx, under, dipped = protect(v, sfx, bedw + mus)
    bedw, mus = bedw * under[None], mus * under[None]

    base = v + sfx + bedw + mus
    mix = base * dbg(-14.0 - integrated(base))
    for _ in range(3):
        y = U.limiter(mix, -1.9)
        mix = mix * dbg(-14.0 - integrated(y))
    lim = U.limiter(mix, -1.9)
    k = float(np.sqrt((mix ** 2).mean() / (base ** 2).mean()))
    idx = np.argmax(np.abs(mix), axis=0)
    a0, b0 = np.take_along_axis(mix, idx[None], 0)[0], np.take_along_axis(lim, idx[None], 0)[0]
    gl = np.where(np.abs(a0) > 1e-7, b0 / np.where(np.abs(a0) > 1e-7, a0, 1), 1.0)
    vo, so, be, mo = (q * k * gl[None] for q in (v, sfx, bedw, mus))
    out = lim if HAS_VOICE else so + be + mo
    write_wav(os.path.join(AUD, "mix.wav"), out, 16)            # 16 bit: every file stays under 20 MB
    write_wav(os.path.join(AUD, "music.wav"), mo, 16)
    write_wav(os.path.join(AUD, "sfx.wav"), so + be, 16)
    for name, x in (("voice", vo), ("sfx", so), ("beds", be), ("music", mo)):
        write_wav(os.path.join(AUD, "stems", name + ".wav"), x, 16)
    report(out, lim, vo, so, be, mo, dipped)


def report(out, full, vo, so, be, mo, dipped):
    lu = integrated
    ones = [c for c in CUES if not c[1].startswith(("bed:", "music:"))]
    fr = sorted(c[0] for c in ones)
    mom, last = 0, -99.0
    for f in fr:
        if f - last > 3:
            mom, last = mom + 1, f
    dur = N / SR
    head = [("voice: voice/voice.wav" if HAS_VOICE else "NO VOICE YET: pink-noise stand-in (stems/voice.wav is the stand-in; it is NOT in mix.wav)"),
            f"mix.wav {lu(out):.1f} LUFS, true peak {true_peak(out):.2f} dBTP, {dur:.2f} s ({TOTAL} frames)"
            + ("" if HAS_VOICE else f"; with the stand-in {lu(full):.1f} LUFS, {true_peak(full):.2f} dBTP"),
            f"stems (LUFS): voice {lu(vo):.1f} | effects {lu(so):.1f} | beds {lu(be):.1f} | music {lu(mo):.1f}",
            f"effects {len(ones)} ({len(ones) * 60 / dur:.0f} per minute; layers within 3 frames counted once: {mom}, {mom * 60 / dur:.0f} per minute), "
            f"different recordings {len(set(c[1] for c in ones))}"]
    sb = lambda x: bp(x, 250, 5000)                               # the same band as tools/qa/word_margins.py
    vb, mb, fb, ab = sb(vo), sb(mo), sb(so), sb(so + be + mo)
    lines = ["", "shot  frames       events  kinds | voice-music  voice-effects (dB in the speech band on the words) | mix LUFS"]
    thin = []
    for i, k in enumerate(SHOTS):
        a, b = CUT[k], (CUT[SHOTS[i + 1]] if i + 1 < len(SHOTS) else TOTAL)
        here = [c for c in ones if a - 1.5 <= c[0] < b - 1.5]
        kinds = len(set(c[1] for c in here))
        if kinds < 3:
            thin.append(k)
        sp = [(p, q) for p, q in spans() if a <= p / SR * FPS < b]
        rel = lambda x: (min(pdb(vb[:, p:q]) - pdb(x[:, p:q]) for p, q in sp) if sp else float("nan"))
        med = lambda x: (float(np.median([pdb(vb[:, p:q]) - pdb(x[:, p:q]) for p, q in sp])) if sp else float("nan"))
        cl = lambda x: "-" if not np.isfinite(x) or x > 60 else f"{x:.0f}"
        lines.append(f" {k:3s}  {a:5d}-{b:<5d}  {len(here):4d}  {kinds:4d}  | {cl(med(mb)):>8}  {cl(med(fb)):>10}  | {lu(out[:, ns(S(a)):ns(S(b))]):6.1f}")
    lines.append("shots with fewer than 3 different sounds: " + (", ".join(thin) or "none"))
    room = sorted((pdb(vb[:, p:q]) - pdb(ab[:, p:q]), WORDS[i]["w"], p / SR * FPS) for i, (p, q) in enumerate(spans()))
    lines.append("words with the least room over everything else (speech band, dB): " + ", ".join(f"{w} {d:.1f} @f{f:.0f}" for d, w, f in room[:8]))
    lines.append(f"words under 6 dB: {sum(1 for d, *_ in room if d < 6)} of {len(room)}; words where the effects gave way: {dipped[0]} "
                 f"(broadband too: {dipped[1]}), where beds and music gave way as well (5 dB at most): {dipped[2]}")
    lines.append("")
    lines.append("shot  stems, LUFS: voice  effects  beds  music | mix")
    loud = []
    for i, k in enumerate(SHOTS):
        a, b = CUT[k], (CUT[SHOTS[i + 1]] if i + 1 < len(SHOTS) else TOTAL)
        r = [lu(x[:, ns(S(a)):ns(S(b))]) for x in (vo, so, be, mo, out)]
        if max(r[2], r[3]) > r[1]:
            loud.append(k)
        cl = lambda x: f"{x:6.1f}" if np.isfinite(x) and x > -68 else "     -"
        lines.append(f" {k:3s}             " + " ".join(cl(x) for x in r[:4]) + f" | {cl(r[4])}")
    lines.append("shots where the bed or the music is louder than the effects: " + (", ".join(loud) or "none"))
    # holes in the background: 0.25 s windows of the beds
    step = ns(0.25)
    levels = [(pdb(be[:, i:i + step]), i / SR) for i in range(0, N - step, step)]
    holes = [f"{t:.1f} s" for d, t in levels if d < -65]
    lines.append(f"beds: quietest 0.25 s {min(levels)[0]:.1f} dBFS at {min(levels)[1]:.1f} s; holes under -65 dBFS: {', '.join(holes) or 'none'}")
    tail = out[:, ns(S(W["shoeEnd"]) + 0.2):]
    lines.append(f"after the last word: {pdb(tail):.1f} dBFS (room tone and the chopped low hit of s6); music after s1: {pdb(mo[:, ns(S(CUT['s1'])):]):.0f} dBFS")
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        sw = []
        for name, x in (("beds", be), ("music", mo)):
            d = [q for _, q in steady.swing(x, WORDS)]
            sw.append(f"{name} {np.median(d):+.1f}" if d else f"{name} -")
    lines.append(f"steady.py swing (pause minus words, dB, limit +{steady.SWING_MAX:g}): " + ", ".join(sw))
    print("\n".join(head + lines))
    cues = "\n".join(f"{f:7.1f}  {S(f):6.2f}s  {l:6.1f}  {n}" for f, n, l in sorted(CUES))
    with open(os.path.join(AUD, "cues.txt"), "w", encoding="utf-8") as fh:
        fh.write("\n".join(head + lines) + "\n\nframe    time    level  sound\n" + cues + "\n")


if __name__ == "__main__":
    main()
