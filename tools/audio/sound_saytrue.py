# What If 16 "Everything you said came true": music + effects + mix.
# Music = two library tracks (Generations/assets/music): 20s_ins_bedroom (rainy window, the opening and the end are ONE piece of it across the loop),
# toon_ins_bouncy (the wishes, laid bar by bar from the bedroom door), silence before "forget it", the first tune returns with the click.
# Effects = recordings only (assets/sfx_say, sfx_stop, sfx_mid, Kenney k_*, Generations natural + sfx_library). Nothing generated.
# THE LOOP: every bus is circular (frame 1970 = frame 0): events wrap, filters / ducking / limiter run on a wrapped copy.
#   python tools/audio/sound_saytrue.py   -> videos/16-words-come-true/audio/{music,sfx,mix}.wav, cues.txt (-14 LUFS, true peak <= -1.2 dBTP)
import json
import os
import sys
import numpy as np
from scipy import signal
import sound_usb as U
from dsp import SR, ns, dbg, lp, hp, bp, ramp, fades, st, make_ir, convolve_st, integrated, momentary_max, true_peak, write_wav

VID = os.path.join(U.ROOT, "videos", "16-words-come-true")
AUD = os.path.join(VID, "audio")
TOTAL = 1970
N = ns(TOTAL / 30)
PAD = ns(4.0)                                                     # wrapped margin for every filter
U.N = N + 2 * PAD
GEN = os.path.join(os.path.dirname(U.ROOT), "Generations", "assets")
CUT = [0, 76, 152, 238, 327, 374, 410, 484, 533, 596, 658, 704, 753, 806, 872, 906, 937, 1004, 1049, 1082, 1122, 1184, 1258, 1317, 1355, 1402, 1436, 1466,
       1496, 1541, 1606, 1678, 1764, 1811, 1850, TOTAL]
CLICK = 1742
F = np.arange(N) / SR * 30                                        # video frame of every sample

DIRS = dict(say=os.path.join(U.AS, "sfx_say"), stop=os.path.join(U.AS, "sfx_stop"), mid=os.path.join(U.AS, "sfx_mid"), ten=os.path.join(U.AS, "sfx_ten"),
            inv=os.path.join(U.AS, "sfx_inv"), last=os.path.join(U.AS, "sfx_last"), pal=os.path.join(GEN, "sfx", "natural"), lib=os.path.join(GEN, "sfx_library"))
CUES = U.CUES


def path(key):
    """'say:horse_snort' -> the file"""
    d, n = key.split(":", 1)
    tries = {"say": ["px_%s.mp3"], "stop": ["px_%s.mp3"], "mid": ["px_%s.mp3"], "ten": ["k_%s.ogg"], "inv": ["k_%s.ogg"], "last": ["k_%s.ogg"],
             "pal": ["%s.mp3"], "lib": ["%s"]}[d]
    for t in tries:
        p = os.path.join(DIRS[d], t % n)
        if os.path.exists(p):
            return p
    raise FileNotFoundError(key)


def raw(key):
    return st(U.load(path(key)))


def wrap(x):
    """the video buffer (2, N) with a wrapped margin on both sides"""
    return np.concatenate([x[:, -PAD:], x, x[:, :PAD]], axis=1)


def crop(x):
    return x[:, PAD:PAD + N]


def cplace(buf, x, f, gain=1.0):
    """add x at video frame f, round the loop"""
    i = ns(f / 30) % N
    k = 0
    while k < x.shape[1]:
        n = min(x.shape[1] - k, N - i)
        buf[:, i:i + n] += gain * x[:, k:k + n]
        k += n
        i = 0


# ================================================================ EFFECTS
hero, wet = np.zeros((2, N)), np.zeros((2, N))


def ev(f, key, a, b, lufs, name, rate=1.0, p=0.0, rev=0.0, low=0, high=0, back=False, fin=0.003, fout=0.04, at="start", cap=-10.0):
    """one recording (seconds a..b) at video frame f. at="peak": its loudest instant lands on f. cap = sample peak ceiling, dBFS"""
    x = raw(key)[:, ns(a): ns(b) if b else None]
    if a == 0 and at == "start":
        x = U.trim(x)
    if rate != 1.0:
        x = signal.resample(x, int(x.shape[1] / rate), axis=1)
    if back:
        x = x[:, ::-1]
    if low:
        x = lp(x, low)
    if high:
        x = hp(x, high)
    x = fades(x, fin, min(fout, x.shape[1] / SR * 0.45))
    x = x * dbg(lufs - momentary_max(np.pad(x, ((0, 0), (ns(0.2), ns(0.4))))))
    pk = np.abs(x).max()
    if pk > dbg(cap):
        x = x * (dbg(cap) / pk)
    if at == "peak":
        k = ns(0.01)
        e = np.convolve(np.abs(x).max(0), np.ones(k) / k, "same")
        f = f - np.argmax(e) / SR * 30
    if p:
        x = np.stack([x[0] * min(1, 1 - p), x[1] * min(1, 1 + p)])
    cplace(hero, x, f)
    if rev:
        cplace(wet, x, f, rev)
    CUES.append((round(float(f) % TOTAL, 1), f"{name}  [{key} {a:.2f}-{b or 0:.2f}]", lufs))


def effects():
    # ---------------- ingredients
    def flutter(f, lufs, name, i=0, p=0.0, rate=1.2, d=0.55):
        a = (0.1, 0.62, 1.15, 1.5, 0.4, 0.9)[i % 6]
        ev(f, "pal:PX30_duster_flutter", a, a + d, lufs, name, rate=rate + 0.06 * (i % 3), p=p, high=300, fin=0.08, fout=0.2)

    def air(f, lufs, name, i=0, p=0.0, rate=1.25, **k):
        src = (("mid:whoosh_2", 0.5, 1.25), ("mid:fast_whoosh_0", 0.32, 0.85), ("mid:whoosh_7", 0.2, 1.2))[i % 3]
        ev(f, *src, lufs, name, rate=rate, p=p, high=250, fin=0.05, fout=0.2, **k)

    def cloth(f, lufs, name, i=0, p=0.0, rate=1.0):
        src = (("pal:HA30_cloth_move", 0.03, 0.68), ("mid:cloth_rustle_0", 0.05, 0.6), ("mid:cloth_rustle_0", 0.7, 1.4), ("pal:HA30_cloth_quick", 0.05, 0.3))[i % 4]
        ev(f, *src, lufs, name, rate=rate, p=p, fin=0.015, fout=0.1)

    def soft(f, lufs, name, i=0, p=0.0, rate=1.0, low=2500, **k):
        ev(f, f"ten:impactSoft_heavy_00{i % 5}", 0, 0.4, lufs, name, rate=rate, p=p, low=low, fout=0.1, **k)

    def drop(f, lufs, name, i=0, p=0.0, rate=1.0):
        a = (0.50, 1.69, 2.12, 3.39, 3.73, 4.33, 5.13, 0.20)[i % 8]
        ev(f, "say:drops", a, a + 0.11, lufs, name, rate=rate, p=p, fout=0.04)

    def tap_umb(f, lufs, name, i=0, p=0.0):
        a = (1.4, 3.1, 5.6, 8.2, 11.0, 13.7)[i % 6]
        ev(f, "say:rain_umbrella", a, a + 0.45, lufs, name, p=p, high=400, fin=0.04, fout=0.2)

    def meow(f, lufs, name, i=0, p=0.0, rate=1.0, low=0, rev=0.0, d=None):
        src = (("say:cat_female", 0.02, 0.70), ("say:kitten_sfx", 0.02, 0.80), ("pal:PX28_cat_meow", 0.06, 0.85), ("say:cat_cute", 0.2, 1.2),
               ("say:kitten_sfx", 1.55, 2.30), ("say:cat_real", 0.35, 1.0))[i % 6]
        ev(f, src[0], src[1], src[2] if d is None else src[1] + d, lufs, name, rate=rate, p=p, low=low, rev=rev, fin=0.015, fout=0.12)

    def yip(f, lufs, name, i=0, p=0.0, rate=1.0, low=0):
        src = (("say:dog_small", 0.31, 0.52), ("pal:PX27_dog_yip", 0.03, 0.30), ("say:dog_small", 1.98, 2.22), ("say:dog_small", 0.94, 1.15))[i % 4]
        ev(f, *src, lufs, name, rate=rate, p=p, low=low, fin=0.008, fout=0.07)

    def pant(f, d, lufs, name, a=0.6, p=0.0, rate=1.0):
        ev(f, "pal:PX23_dog_pant_soft", a, a + d, lufs, name, rate=rate, p=p, low=5000, fin=0.1, fout=0.2)

    def clink(f, lufs, name, i=0, p=0.0, rate=1.0):
        src = (("say:forks_clink", 0.48, 0.7), ("say:forks_clink", 1.76, 1.95), ("lib:oga/100_cc0_sfx/dishes_01.ogg", 0.02, 0.45),
               ("lib:oga/100_cc0_sfx/dishes_02.ogg", 0.04, 0.3), ("lib:oga/58_random_sound_effects/spoon_on_cup_01.mp3", 0.15, 0.29), ("lib:oga/100_cc0_sfx/dishes_03.ogg", 0.03, 0.5))[i % 6]
        ev(f, *src, lufs, name, rate=rate, p=p, low=9000, fout=0.08, cap=-12)

    def steps_wood(f, lufs, name, i=0, p=0.0, rate=1.0):
        a = (0.08, 0.60, 1.10, 1.58)[i % 4]
        ev(f, "say:walk_wood", a, a + 0.22, lufs, name, rate=rate, p=p, fout=0.07)

    # ================ 1 (frames 0-76): the window; the tiny umbrella is already swinging (it starts at 1958, see the end)
    flutter(1, -36, "tiny umbrella outside the glass", 0, p=0.25)
    ev(0, "say:umbrella_open", 0.74, 1.07, -38, "its cloth fills", rate=1.2, p=0.25, low=5000)
    tap_umb(8, -37, "drops on the little umbrella", 0, p=0.3)
    flutter(22, -31, "it rocks to one side", 1, p=0.3, d=0.45)
    ev(44, "pal:PX29_breath_slow", 1.15, 2.1, -33, "a bored breath through the nose", low=3500, fin=0.12, fout=0.3)
    ev(44, "mid:pop_1", 0.14, 0.22, -34, "CAME TRUE? lands", rate=0.75, low=3000, at="peak")
    air(44, -33, "the title swings in", 1, rate=1.6)
    flutter(58, -31, "it rocks back and sinks", 2, p=0.3, d=0.5)
    ev(71, "mid:swoosh_transition_1", 0, 0.45, -35, "the title leaves", rate=1.3, high=600, fout=0.15)
    # ================ 2 (76-152): from the street
    air(75, -30, "cut to the street side", 2, rate=1.5, at="peak")
    for i, f in enumerate((79, 101, 129, 145)):
        drop(f, -31 - (i % 2), "a drop hits the glass close by", i, p=0.45 * (-1) ** i)
    flutter(88, -28, "the umbrella floats in, top right", 3, p=0.45)
    ev(106, "lib:judy/cartoon_cu_mouth_click_simulated_clock_cartoon.mp3", 1.08, 1.16, -38, "a slow blink", rate=0.8, low=3000)
    air(113, -28, "it passes level with his face", 0, p=0.2, rate=1.2)
    tap_umb(112, -30, "drops tap on its cloth", 1, p=0.25)
    flutter(126, -31, "it sinks past", 4, p=0.3, d=0.45)
    ev(140, "say:umbrella_close", 0.29, 0.40, -33, "it dips out of the frame", p=0.35, low=4000)
    # ================ 3 (152-238): close up, "Wow. It's raining cats and dogs"
    cloth(154, -35, "his sleeve on the sill", 3)
    ev(171, "lib:judy/cartoon_cu_mouth_click_simulated_clock_cartoon.mp3", 2.12, 2.2, -39, "a lazy blink", rate=0.8, low=3000)
    meow(224.5, -26, "a cat meows above him, behind the glass", 0, p=0.2, low=2200, rev=0.3, d=0.58)
    cloth(225, -29, "he lifts his head off his fist", 1, rate=1.1)
    ev(230, "mid:bubble_pop_2", 0.12, 0.18, -33, "eyes widen", rate=1.5, at="peak")
    # ================ 4 (238-327): the street, the cat, then the dog
    air(237, -30, "cut to the street", 1, rate=1.3, at="peak")
    flutter(240, -28, "a cat comes down under a yellow umbrella", 0, p=-0.2)
    tap_umb(245, -33, "rain on the yellow umbrella", 2, p=-0.2)
    for i, (f, g) in enumerate(((262, -24), (265, -30))):
        soft(f, g, "cat paws touch the car roof", i + 1, rate=1.25 + 0.1 * i, p=-0.2)
        ev(f, f"lib:oga/100_cc0_metal_and_wood_sfx/metal_sheet_0{6 - 3 * i}.ogg", 0.0, 0.4, g - 3, "sheet metal gives", rate=0.75, p=-0.2, low=3500, cap=-12)
    ev(264, "pal:PX29_bed_spring", 1.05, 1.5, -33, "the springs squeak", rate=1.5, p=-0.2)
    ev(266, "say:umbrella_close", 0.30, 0.42, -30, "the yellow umbrella tips over", rate=0.8, p=-0.35)
    cloth(266.5, -31, "it flops on the roof", 3, p=-0.35, rate=0.8)
    soft(275, -33, "the cat sits down", 3, rate=1.4, p=-0.2)
    ev(283.5, "say:kitten_short", 0.12, 0.40, -29, "a short content meow", p=-0.2, rate=1.05)
    flutter(281, -30, "a dog under a blue umbrella comes into view", 2, p=0.3)
    ev(284, "pal:PX23_dog_whine", 6.04, 6.32, -33, "a happy little whimper", rate=1.25, p=0.3)
    for i, (f, g) in enumerate(((308, -22), (311, -25))):
        soft(f, g, "dog paws land on the bonnet", i, rate=0.95 + 0.12 * i, p=0.3)
        ev(f, f"lib:oga/100_cc0_metal_and_wood_sfx/metal_sheet_0{3 + 3 * i}.ogg", 0.0, 0.5, g - 3, "the bonnet thumps", rate=0.6, p=0.3, low=3000, cap=-11)
    ev(310, "pal:PX29_bed_spring", 2.28, 2.94, -30, "the car bounces on its springs", rate=1.15, p=0.3)
    ev(313, "say:umbrella_close", 0.30, 0.42, -29, "the blue umbrella tips over", rate=0.65, p=0.45)
    cloth(314, -30, "it flops on the bonnet", 3, p=0.45, rate=0.7)
    pant(319, 0.55, -32, "the dog sits, panting", p=0.3)
    ev(321, "ten:impactSoft_heavy_004", 0, 0.2, -33, "its tail pats the metal", rate=1.5, p=0.4, low=1800)
    ev(325, "ten:impactSoft_heavy_002", 0, 0.2, -34, "its tail again", rate=1.6, p=0.4, low=1800)
    # ================ 5 (327-374): the sky is full of them
    air(326, -28, "cut: the whole sky", 2, rate=1.1, at="peak")
    for i, f in enumerate((328, 335, 343, 351, 361)):
        flutter(f, -31 - (i % 3), "an umbrella overhead", i + 1, p=0.6 * (-1) ** i, rate=1.0 + 0.1 * (i % 4))
    tap_umb(329, -30, "rain shimmers on cloth", 3, p=-0.3)
    tap_umb(349, -32, "rain shimmers on cloth", 4, p=0.3)
    meow(319, -34, "a far meow", 3, p=-0.6, low=2500, d=0.3)
    meow(364.5, -28, "meow, near left", 4, p=-0.55, rate=1.05, d=0.38)
    yip(369, -28, "a small bark, near right", 0, p=0.55, rate=1.1)
    # ================ 6-7 (374-484): into the bedroom
    for i, f in enumerate((374, 377.5, 381, 384)):
        steps_wood(f, -27, "he runs in", i, p=-0.2 + 0.1 * i, rate=1.15)
    air(380, -28, "the door swings shut", 1, rate=1.0, at="peak")
    ev(391, "pal:TF25_slam_door", 0.0, 0.5, -23, "door slam", low=3500, at="peak", rev=0.15, cap=-9)
    soft(392, -26, "his back hits the door", 0, rate=0.9)
    ev(393, "lib:oga/100_cc0_metal_and_wood_sfx/metal_spring_02.ogg", 0.0, 0.3, -38, "the handle rattles", rate=0.8)
    for i, (f, a, b) in enumerate(((396, 0.30, 0.95), (416, 1.94, 2.36), (423, 2.70, 3.0))):
        ev(f, "pal:PX29_breath_scared", a, b, -31 - 2 * i, "he pants", fin=0.05, fout=0.15, low=5000)
    cloth(408, -34, "he slides off the door", 2)
    for i, f in enumerate((446, 451, 456)):
        ev(f, "pal:HA30_cloth_quick", 0.05, 0.22, -32, "he rubs his hands", rate=1.5 + 0.1 * i, p=0.1 * (-1) ** i, high=500)
    ev(470, "mid:gulp_5", 0.36, 0.62, -34, "a sly swallow", rate=1.1, low=2000)
    cloth(477, -34, "he shrugs", 3)
    # ================ 8 (484-533): the money
    ev(491, "say:long_whoosh", 0.1, 1.0, -28, "something heavy falls from above", rate=1.5, back=True, at="peak", low=3000)
    soft(491, -20, "BIG HIT: money lands on the bed", 2, rate=0.75, low=1400, at="peak", cap=-9)
    ev(491, "pal:PX30_pillow_fall", 0.42, 0.93, -21, "the mattress takes it", at="peak", rate=0.85)
    ev(491.5, "mid:paper_stack_drop_0", 0.05, 0.40, -22, "stacks of paper money", at="peak", p=-0.15)
    ev(493, "say:bed_jump", 1.20, 1.66, -27, "the mattress springs bounce")
    ev(494, "say:bed_creak", 33.26, 33.6, -31, "the frame creaks", rate=1.1)
    for i, f in enumerate((495, 498, 500.5, 503, 506, 508.5)):
        ev(f, "mid:paper_stack_drop_0", 0.05, 0.30, -28 - i * 0.7, "bundles patter down", rate=1.15 + 0.07 * ((i * 3) % 5), p=0.45 * (-1) ** i, at="peak")
    ev(497, "mid:papers_flying_2", 0.34, 1.2, -26, "a burst of notes", p=0.2)
    ev(498, "mid:cash_register_kaching_0", 0.09, 0.91, -31, "$1,000,000", low=7000)
    ev(507, "mid:papers_flying_7", 2.0, 3.45, -31, "notes flutter down", fin=0.1, fout=0.3, p=-0.25)
    ev(525, "mid:papers_flying_2", 0.86, 1.17, -34, "the last notes", p=0.35)
    # ================ 9 (533-596): six foot five
    cloth(534, -35, "he straightens up", 1)
    ev(581, "pal:HA30_plastic_stretch_a", 0.0, 0.5, -34, "he stretches up", rate=1.2, low=3500, fin=0.03)
    air(580, -27, "rising whoosh", 0, rate=1.35)
    ev(578, "say:floor_creak3", 0.16, 0.6, -34, "the floor creaks under him", rate=0.9)
    ev(587, "lib:judy/cartoon_bonk_metal.mp3", 0.05, 0.7, -23, "soft bonk, head on the lamp", at="peak", low=2600, rev=0.15, cap=-10)
    soft(587, -30, "bonk body", 4, rate=1.3)
    ev(589, "say:lamp_swing", 0.2, 1.3, -30, "the lamp swings", fout=0.4)
    ev(591, "lib:oga/58_random_sound_effects/small_chain_rattle_01.mp3", 0.28, 0.82, -34, "its chain squeaks")
    ev(594, "lib:oga/58_random_sound_effects/small_chain_rattle_01.mp3", 1.08, 1.30, -37, "its chain again", rate=0.85)
    # ================ 10 (596-658): flying
    cloth(620, -32, "he crouches", 0, rate=0.9)
    ev(632, "mid:magic_sparkle_1", 0.2, 0.95, -31, "a soft lift off the floor", low=7000, fout=0.3)
    air(632, -26, "lift-off whoosh", 0, rate=0.95)
    for i, f in enumerate((640, 647, 653)):
        flutter(f, -31, "notes circle round him", i + 2, p=0.55 * (-1) ** i, rate=1.35)
        ev(f + 2, "mid:papers_flying_7", 0.3 + 0.7 * i, 0.85 + 0.7 * i, -33, "paper flaps", p=-0.55 * (-1) ** i, fin=0.04, fout=0.15)
    cloth(650, -33, "he turns under the ceiling", 2, rate=0.9)
    # ================ 11-12 (658-753): homework
    ev(658, "pal:PX22_pencil_write", 0.3, 0.62, -27, "the line writes itself", rate=1.25, p=0.1)
    ev(667, "say:page_turn", 0.07, 0.55, -27, "a page turns", p=-0.1)
    ev(672, "say:page_turn2", 0.34, 0.66, -30, "and another", rate=1.15)
    ev(677, "pal:PX22_pencil_write", 1.4, 2.05, -27, "it writes fast", rate=1.3, p=0.15)
    ev(689, "pal:PX29_marker_line", 0.10, 0.34, -27, "red marker: A", p=0.1)
    ev(693.5, "pal:PX29_marker_line", 0.2, 0.46, -26, "red marker: plus", rate=1.2, p=0.15)
    ev(698, "mid:bell_ding_5", 0.09, 0.55, -31, "a small bright ding", at="peak", low=8000, cap=-14)
    for i, f in enumerate((662, 682)):
        ev(f, "ten:bookFlip1" if i == 0 else "ten:bookFlip2", 0, 0.35, -34, "books stack up", p=0.3)
    ev(718, "say:page_turn", 0.1, 0.5, -30, "he picks up the sheet", rate=0.9)
    cloth(719, -34, "his arm comes up", 3)
    ev(738, "pal:TF25_fairy_chimes", 0.4, 1.4, -33, "a proud sparkle", low=8000, fin=0.05, fout=0.4, cap=-16)
    # ================ 13-14 (753-872): the best day, then it cools
    ev(754, "pal:PX30_sofa_fabric", 1.9, 2.8, -33, "he sinks into the bed", fin=0.05, fout=0.3)
    for i, f in enumerate((758, 768, 779, 793)):
        ev(f, "mid:papers_flying_2", 0.06 + 0.3 * (i % 3), 0.36 + 0.3 * (i % 3), -36, "a note lands", rate=1.1 - 0.05 * i, p=0.4 * (-1) ** i)
    ev(752, "say:kitten_short", 0.1, 0.34, -34, "the cat murmurs at his side", p=-0.45, rate=0.7, low=1600)
    for i, f in enumerate((780, 786, 792)):
        soft(f, -31 - i, "the dog's tail thumps the quilt", i + 2, rate=1.3 + 0.08 * i, p=0.45, low=1000)
    ev(795, "pal:PX30_sigh_sit", 0.1, 1.0, -34, "a happy sigh", fin=0.05, fout=0.3)
    ev(806, "say:bed_creak", 12.28, 12.6, -35, "the bed creaks as we go close")
    ev(833, "stop:thunder", 2.8, 5.6, -30, "a low far rumble as the smile fades", low=500, fin=0.7, fout=0.9)
    ev(836, "lib:judy/cartoon_cu_mouth_click_simulated_clock_cartoon.mp3", 3.58, 3.68, -37, "the smile drops", rate=0.7, low=2500)
    ev(852, "lib:judy/cartoon_cu_mouth_click_simulated_clock_cartoon.mp3", 4.56, 4.68, -34, "his lips close tight", rate=0.75, low=2500)
    ev(855, "pal:PX29_breath_deep", 1.2, 2.3, -33, "one slow breath", fin=0.2, fout=0.35, low=4000)
    # ================ 15 (872-906): the call
    ev(872, "pal:PX22_phone_vibrate_table", 0.14, 0.40, -24, "the phone buzzes on the worktop", cap=-10)
    ev(883, "pal:PX22_phone_vibrate_table", 1.11, 1.22, -24, "second buzz, cut off", cap=-10)
    clink(873, -36, "a cup shivers next to it", 4)
    soft(889, -30, "his hand grabs the phone", 3, rate=1.3)
    ev(889.5, "ten:impactWood_light_001", 0, 0.2, -32, "a small knock on the wood")
    cloth(891, -30, "his sleeve", 3, rate=1.2)
    air(893, -29, "the phone leaves the frame", 1, rate=1.35)
    # ================ 16 (906-937): the friend in the cafe
    air(905, -32, "cut to the cafe", 2, rate=1.7, at="peak")
    ev(908, "lib:judy/air_cu_steam_release_acme_windmaster.mp3", 0.5, 1.5, -34, "the espresso machine", high=900, fin=0.08, fout=0.4)
    cloth(926, -33, "the friend lifts his open hand", 1, rate=1.2)
    ev(931, "pal:PX22_plate_down", 0.11, 0.32, -30, "a cup set down on a saucer", p=0.4, cap=-12)
    clink(932.5, -36, "the spoon rings", 4, p=0.4)
    # ================ 17 (937-1004): "I could eat a horse"
    cloth(940, -35, "phone to his ear", 2)
    ev(982, "say:horse_walk", 2.09, 2.24, -27, "a hoof clop behind him", p=0.6, rev=0.2)
    ev(985, "say:horse_walk", 2.31, 2.45, -31, "a second clop", p=0.6, rev=0.2)
    ev(989, "say:fork_strike", 0.43, 0.68, -27, "a fork dings on a plate", p=0.55, cap=-12, rev=0.2)
    cloth(994, -35, "he freezes and looks aside", 3, rate=0.8)
    # ================ 18-19 (1004-1082): the horse
    ev(1002, "mid:record_scratch_0", 0, 0.45, -28, "the record scratches: a horse", low=5000, fout=0.15, cap=-12)
    ev(1005, "pal:HA30_spring_boing", 0.40, 0.85, -33, "a soft comic sting", rate=0.85, low=2500)
    ev(1012, "say:horse_snort2", 0.36, 0.60, -38, "it raises its head, a tiny breath", p=0.15, rate=1.2, low=2000)
    ev(1021, "say:horse_walk", 0.47, 0.60, -36, "a hoof shifts", p=0.2)
    ev(1038, "lib:judy/cartoon_cu_mouth_click_simulated_clock_cartoon.mp3", 0.52, 0.64, -38, "the horse blinks", rate=0.6, low=1800)
    ev(1043.5, "say:horse_snort", 0.35, 0.60, -28, "a calm snort", p=0.15, low=4500, fout=0.15)
    cloth(1050, -33, "it lifts a front leg with a fork", 0, p=0.15)
    clink(1052, -33, "the fork", 4, p=0.2, rate=1.2)
    ev(1059, "ten:impactWood_medium_001", 0, 0.3, -25, "the hoof lands on the table", at="peak", low=3500, p=0.15)
    clink(1060, -29, "the fork rattles", 0, p=0.2)
    ev(1061.5, "say:plate", 0.95, 1.55, -30, "the plate clinks", p=0.1, cap=-13)
    ev(1069, "pal:PX26_sniff", 0.73, 0.9, -34, "a polite nod, a small nose breath", rate=0.85, p=0.15)
    ev(1074, "say:horse_walk", 1.82, 1.95, -36, "its weight shifts", p=0.2)
    # ================ 20-21 (1082-1184): "No, no, no!", up the wall
    for i, f in enumerate((1086, 1099, 1109)):
        steps_wood(f, -24, "a step back", i + 1, p=-0.15 + 0.15 * i, rate=0.95 + 0.05 * i)
        cloth(f - 1, -33, "hands thrown up", i, rate=1.15)
    ev(1122, "pal:PX26_hand_clap", 0, 0.16, -27, "palms slap the sides of his head", rate=0.8, low=4000, p=-0.1)
    soft(1122, -30, "head in his hands", 1, rate=1.4)
    ev(1123, "pal:TF25_inhale", 0.03, 0.6, -32, "a breath in through his teeth", fout=0.2)
    ev(1140, "stop:thunder", 3.0, 4.6, -26, "a low rumble starts in the room", low=350, fin=0.9, fout=0.4)
    for i, f in enumerate((1141, 1148, 1154, 1159)):
        clink(f, -37 + 2.2 * i, "dishes begin to rattle", i + 2, p=0.5 * (-1) ** i, rate=0.95 + 0.04 * i)
    ev(1145, "say:lamp_swing", 0.9, 1.9, -31, "the lamp creaks", rate=0.85, fin=0.1)
    ev(1163, "pal:PB19_dishes_clink", 4.55, 5.30, -27, "china rattling hard", fin=0.02, fout=0.15, cap=-11)
    for i, f in enumerate((1164, 1168, 1172, 1176)):
        clink(f, -30, "china rattles", i, p=0.55 * (-1) ** i, rate=1.0 + 0.03 * i)
    ev(1163, "say:lamp_swing", 0.2, 1.0, -29, "the lamp swings wide", rate=1.1)
    ev(1176, "say:long_whoosh", 0.1, 0.9, -23, "he is yanked up and away", rate=1.7, back=True, at="peak", low=5000)
    ev(1174, "pal:PX30_coat_flap", 0.0, 0.45, -29, "cloth flaps", rate=1.2, fout=0.15)
    # ================ 22 (1184-1258): in a car, on the wall
    soft(1184, -21, "he drops into a car seat", 3, rate=0.9, low=2000, cap=-10)
    ev(1184, "ten:dropLeather", 0, 0.4, -25, "leather thump", rate=0.85)
    ev(1186, "pal:PX29_bed_spring", 3.19, 3.88, -30, "the seat springs squeak", rate=1.25)
    ev(1191, "pal:PX30_seat_squeak", 0.0, 0.45, -34, "he settles at the wheel", low=4000)
    cloth(1199, -35, "hands on the wheel", 3)
    ev(1228, "say:long_whoosh", 0.1, 1.7, -27, "the camera turns: a slow rising whoosh", rate=1.15, back=True, at="peak", low=2500, fin=0.2)
    for i, f in enumerate((1211, 1217, 1224)):
        ev(f, "lib:judy/wood_cu_board_scrape_on_concrete.mp3", 0.3 + 0.8 * i, 0.62 + 0.8 * i, -37 + i, "things start to slide on the shelves", p=-0.4, rate=1.3, fin=0.06, fout=0.1)
    ev(1236, "stop:metal_groan", 3.05, 4.3, -29, "a deep metal groan: the car stands on the wall", rate=0.8, low=3000, fin=0.05, fout=0.4, rev=0.2)
    falls = ((1239, "ten:impactPlank_medium_000", 1.3, "a book"), (1241, "last:impactMetal_light_001", 0.9, "the robot"), (1242, "ten:impactPlank_medium_002", 0.85, "the globe"),
             (1244, "ten:impactWood_light_000", 1.1, "a second book"), (1244.6, "ten:impactWood_light_003", 1.25, "a third book"), (1245, "last:impactGlass_light_000", 0.8, "the vase"),
             (1246, "mid:bell_ding_5", 1.1, "the little bell"), (1247, "ten:impactWood_light_002", 0.95, "another book"), (1248, "last:impactTin_medium_001", 1.0, "a tin"),
             (1251, "lib:oga/58_random_sound_effects/spoon_on_cup_03.mp3", 0.9, "the cup"))
    for i, (f, key, rate, what) in enumerate(falls):
        ev(f, key, 0.09 if key.startswith("mid") else 0, 0.35, -30 - (i % 3), f"{what} hops onto the floor", rate=rate, p=-0.55 + 0.11 * i, rev=0.15, cap=-11)
    ev(1249, "say:wood_crack", 1.04, 1.16, -36, "one last creak of the car body", rate=0.6, low=1800)
    # ================ 23 (1258-1317): he covers his mouth (events_5 from here to 1850)
    def tick(f, on, lufs, pan=0.3):
        ev(f, "pal:PX27_blinker", 0.14 if on else 1.36, 0.30 if on else 1.50, lufs, "hazard relay tick" if on else "hazard relay tock", p=pan, cap=-12, fout=0.02)

    soft(1256, -37, "sneakers thump down on the wood", 2, rate=1.1)
    cloth(1259, -37, "both arms fly up", 0, rate=1.35)
    ev(1267, "pal:PX26_hand_clap", 0, 0.16, -28, "both palms clap over his mouth, muffled", rate=0.7, low=2500, at="peak")
    soft(1267, -34, "soft slap", 4, rate=1.6)
    for i, f in enumerate((1270, 1279, 1291, 1300, 1311, 1320, 1331, 1340, 1351, 1360)):
        tick(f, i % 2 == 0, -38 - (i % 2))
    cloth(1276, -37, "eyes and head go to one side", 3, rate=1.2)
    ev(1279.5, "pal:PX30_plastic_squeak_a", 0.0, 0.3, -39, "a muffled squeak through his hands", rate=0.8, low=1400)
    for i, f in enumerate((1284, 1291, 1298)):
        cloth(f, -36 - i, "he shakes his head, sleeves rub", i + 1, rate=1.35)
    # ================ 24 (1317-1355): the whole mess, one second of awkward silence
    for i, f in enumerate((1322, 1331, 1340, 1348)):
        ev(f, f"ten:impactWood_light_00{i}", 0, 0.2, -37, "the dog's tail pats the floor", rate=0.75, p=0.35, low=1500)
    cloth(1328, -37, "he turns his head a little", 3, rate=0.9)
    ev(1337, "say:horse_snort3", 0.36, 0.7, -37, "the horse blinks and breathes out", p=-0.55, low=1800)
    clink(1344, -37, "the fork rattles lightly", 1, p=-0.45)
    meow(1349.5, -33, "a small meow", 2, p=0.3, rate=1.1, d=0.36)
    # ================ 25 (1355-1402): Mom walks in
    ev(1357, "inv:metalLatch", 0, 0.3, -30, "the handle clicks, the latch opens", p=0.45, cap=-12)
    ev(1359, "stop:door_open2", 0.30, 0.95, -27, "the front door swings in", p=0.45)
    ev(1362, "pal:PX29_hinge_groan", 0.0, 0.55, -36, "a light hinge creak", p=0.45, low=5000, fout=0.15)
    for i, f in enumerate((1363, 1376, 1389)):
        ev(f, f"inv:footstep_wood_00{i}", 0, 0.3, -27, "Mom's wet boot on the wood", rate=0.9, p=0.4 - 0.08 * i, rev=0.2, low=4500)
        drop(f + 0.5, -37, "a wet squelch under the boot", i + 1, p=0.35, rate=0.7)
    ev(1376.5, "ten:impactWood_light_004", 0, 0.25, -33, "the door comes to rest", p=0.55)
    ev(1377, "lib:oga/58_random_sound_effects/spoon_on_glass_01.mp3", 0, 0.25, -39, "its glass rattles", rate=0.75, p=0.55, cap=-16)
    ev(1379, "pal:PX30_grocery_bag", 0.55, 1.15, -32, "the paper bag crinkles as she shifts it", p=0.4, fin=0.02, fout=0.15)
    for i, f in enumerate((1381, 1390, 1399)):
        drop(f, -35, "a drop from her wet umbrella", i + 4, p=0.3, rate=1.3)
    ev(1394, "pal:PX30_gasp_woman", 0, 0.45, -32, "a short intake of breath: she freezes", p=0.3, low=6000)
    ev(1395, "pal:PX30_grocery_bag", 1.2, 1.55, -36, "the bag crackles", p=0.4)
    # ================ 26 (1402-1436): the couch
    ev(1402, "pal:HA30_spring_boing", 0.40, 0.80, -34, "a soft comic sting: the couch", rate=1.15, low=2500)
    ev(1401.5, "say:kitten_short", 0.0, 0.7, -39, "a low contented murmur on the couch", p=-0.25, rate=0.55, low=900)
    pant(1412, 0.8, -35, "the dog pants softly", a=4.4, p=0.3)
    for i, f in enumerate((1417, 1424, 1431)):
        soft(f, -34, "its tail pats the cushion", i + 3, rate=1.45 + 0.1 * i, p=0.3, low=900)
    ev(1425, "pal:PX30_duster_flutter", 1.2, 1.45, -36, "an ear flicks", rate=1.6, p=0.25, high=500, fin=0.02)
    drop(1427, -34, "a drop runs off a drying umbrella", 1, p=-0.3)
    meow(1431.5, -29, "a short friendly meow from the couch", 0, p=-0.2, rate=1.1, d=0.42)
    # ================ 27 (1436-1466): the horse nods
    ev(1436, "say:horse_snort2", 0.36, 0.60, -36, "the horse breathes", p=-0.3, low=2200)
    ev(1446, "pal:HA30_cloth_move", 0.03, 0.45, -33, "its bib rustles as it nods", p=-0.2, rate=1.1)
    ev(1453, "lib:judy/cartoon_cu_mouth_click_simulated_clock_cartoon.mp3", 1.60, 1.72, -39, "it blinks at the bottom of the nod", rate=0.6, low=1800, p=-0.2)
    ev(1457, "say:horse_snort3", 0.36, 0.70, -30, "a soft polite snort", p=-0.15, low=4000, fout=0.15)
    ev(1459, "say:fork_strike", 1.33, 1.55, -33, "the fork clinks once on the plate", p=-0.25, cap=-14)
    # ================ 28 (1466-1496): the car on the wall
    for f, on in ((1471, 1), (1481, 0), (1491, 1)):
        tick(f, on, -28 if on else -31, 0.1)
    ev(1475, "stop:metal_groan", 2.26, 2.66, -34, "metal creaks on the wall", rate=0.7, low=2500, fin=0.03, fout=0.15)
    # ================ 29 (1496-1541): "What is going on here?"
    ev(1496, "pal:PX30_grocery_bag", 0.95, 1.3, -36, "the paper bag crackles", p=-0.2)
    cloth(1498, -32, "her umbrella hand swings out", 0, p=0.2, rate=1.25)
    ev(1501, "say:umbrella_close", 0.29, 0.40, -34, "the folded cloth flaps", p=0.3, rate=0.9)
    tick(1501, 0, -36, -0.4)
    for i, f in enumerate((1507, 1525)):
        drop(f, -35, "a drop from her umbrella hits the wood", i + 2, p=0.3, rate=1.25)
    ev(1511, "pal:PX30_plastic_crinkle_a", 0.05, 0.45, -37, "her raincoat rustles as her head turns", rate=0.8, low=5000, p=0.1)
    # ================ 30 (1541-1606): he wants to explain
    cloth(1543, -32, "his hands slide off his mouth", 1)
    ev(1546, "pal:HA30_cloth_quick", 0.05, 0.3, -38, "skin and sleeve", rate=0.8)
    ev(1552, "pal:TF25_inhale", 0.03, 0.75, -29, "he breathes in to speak", fin=0.08, fout=0.15)
    cloth(1553, -37, "one finger goes up", 3, rate=1.2)
    air(1572, -34, "both hands fly back", 1, rate=1.8, at="peak")
    ev(1577, "pal:PX26_hand_clap", 0, 0.16, -25, "palms slap over his mouth, muffled", rate=0.75, low=3000, at="peak")
    soft(1577, -31, "soft slap", 2, rate=1.5)
    for i, f in enumerate((1585, 1592, 1598)):
        cloth(f, -36 - i, "a small frantic head shake", i + 1, rate=1.35)
    # ================ 31 (1606-1678): puffed cheeks, no music
    ev(1606, "pal:PX30_plastic_squeak_long", 0.0, 0.85, -34, "cheeks fill: a balloon squeak, rising", rate=0.85, low=3500, fin=0.1, fout=0.1)
    ev(1620, "stop:squeak", 0.64, 1.07, -33, "it squeaks higher", rate=1.15, low=5000)
    for i, f in enumerate((1624, 1637, 1649)):
        ev(f, "pal:HA30_vinyl_rub", 0.2 + 0.35 * i, 0.6 + 0.35 * i, -35, "palms slide slowly down his face", rate=0.8, low=2800, fin=0.08, fout=0.12)
    for i, f in enumerate((1640, 1652, 1663, 1673)):
        ev(f, "pal:PX30_heartbeat_one", 0.0, 0.45, -29 + i, "heartbeat, close", low=600)
    ev(1654, "say:muffled", 14.28, 14.50, -36, "a strained hum through closed lips", rate=0.85, low=700, fin=0.05, fout=0.1)
    ev(1662, "say:muffled", 12.82, 13.02, -35, "the hum goes up", rate=1.1, low=900, fin=0.04, fout=0.12)
    # ================ 32 (1678-1764): "Ugh... forget it", the click
    cloth(1678, -34, "he turns away from Mom", 2, rate=0.9)
    ev(1681, "pal:PX22_sneaker_squeak", 0, 0.22, -37, "a sneaker squeaks", low=5000, cap=-16)
    ev(1684, "stop:exhale_dramatic", 0.05, 0.6, -31, "all the air bursts out of his cheeks", rate=1.35, fin=0.01, fout=0.15)
    cloth(1701, -35, "his hand comes up loosely", 1)
    air(1719, -32, "a tired throw of the hand", 1, rate=1.45, at="peak")
    cloth(1731, -36, "the arm drops", 0, rate=0.9)
    soft(1750, -36, "his hand meets his side", 4, rate=1.6, low=1200)
    ev(CLICK, "say:finger_snap", 0.165, 0.45, -24, "THE CLICK of the world", low=5000, rev=0.35, at="peak", cap=-10)
    soft(CLICK, -27, "deep under the click", 1, rate=0.7, low=500, at="peak")
    ev(CLICK, "pal:PX22_light_switch", 0, 0.3, -32, "a soft switch under it", low=4000, at="peak")
    ev(CLICK + 1, "mid:magic_sparkle_7", 0.1, 1.0, -33, "a warm airy ripple runs out", low=5000, fin=0.04, fout=0.4)
    air(CLICK + 2, -33, "the air moves", 2, rate=1.0)
    ev(1745, "lib:judy/cartoon_cu_mouth_click_simulated_clock_cartoon.mp3", 2.59, 2.72, -38, "he blinks", rate=0.7, low=2500)
    ev(1748.5, "lib:judy/cartoon_cu_mouth_click_simulated_clock_cartoon.mp3", 3.07, 3.19, -40, "Mom blinks", rate=0.9, low=3000)
    cloth(1756, -38, "he looks about", 3, rate=0.8)
    # ================ 33 (1764-1811): everybody forgets. 47 frames: the puffs lead, the small things stay far under them
    for f, rate, pan, lv, what in ((1768, 1.25, -0.2, -27, "the ginger cat vanishes: poof"), (1770, 1.6, 0.05, -30, "the kitten vanishes: tiny poof"),
                                   (1773, 1.0, 0.35, -26, "the dog on the couch vanishes: poof"), (1776, 0.9, -0.55, -26, "the white dog vanishes: poof")):
        ev(f, "say:poof", 0.52, 0.95, lv, what, rate=rate, p=pan, low=6000, at="peak", cap=-10)
    for i, f in enumerate((1771, 1774, 1777)):
        ev(f, "say:umbrella_close", 0.30, 0.42, -37, "umbrellas go: fft", rate=1.15 + 0.2 * i, p=-0.45 + 0.4 * i)
    ev(1778, "lib:judy/cartoon_cu_mouth_click_simulated_clock_cartoon.mp3", 4.56, 4.68, -43, "Mom blinks, forgetting", rate=0.9, low=3000)
    ev(1781, "say:poof_smoke", 0.25, 0.8, -23, "the horse goes: a big soft airy poof", p=-0.5, at="peak", cap=-10)
    ev(1784, "say:horse_snort2", 0.36, 0.66, -40, "one last quiet nose breath", p=-0.5, low=1500, rev=0.6)
    ev(1783, "pal:PX30_plastic_crinkle_a", 0.05, 0.45, -40, "Mom turns: her raincoat", rate=0.75, p=0.35, low=4000)
    ev(1789, "say:poof_smoke", 0.25, 0.8, -22, "the car goes: a deep soft whoomp", rate=0.7, p=0.15, at="peak", cap=-9, low=3000)
    ev(1791, "say:vanish", 0.2, 1.2, -38, "shimmer after the car", rate=0.8, low=5000, fout=0.4)
    ev(1793, "say:floor_creak3", 1.40, 1.54, -40, "the wall creaks once", rate=0.7, p=0.15)
    ev(1786, "say:long_whoosh", 0.1, 0.9, -37, "the fallen things rise back to the shelves", rate=1.4, back=True, low=3000, p=-0.3)
    for i, f in enumerate((1804, 1806, 1808)):
        ev(f, f"ten:impactWood_light_00{i}", 0, 0.2, -39, "back on the shelf: tiny taps", rate=1.25 + 0.12 * i, p=-0.6 + 0.15 * i)
    for i, f in enumerate((1798, 1808)):
        ev(f, f"inv:footstep_wood_00{3 + i}", 0, 0.3, -32 - 2 * i, "Mom steps to the open door", rate=0.9, p=0.45 + 0.1 * i, rev=0.25, low=3500)
    # ================ 34 (1811-1850): even you (only the rain and a quiet room)
    ev(1821, "say:finger_snap", 0.165, 0.45, -36, "a very soft click, an echo: he has forgotten", rate=0.85, low=2000, rev=0.6, at="peak")
    ev(1826, "pal:PX30_sigh_sit", 0.2, 1.0, -36, "a calm breath out, the shoulders sink", low=4000, fin=0.1, fout=0.3)
    cloth(1836, -37, "he turns toward the window: collar", 3, rate=0.8)
    # ================ 35 (1850-1970): the window again
    cloth(1852, -35, "his cheek back on his fist", 0, rate=0.85)
    ev(1869, "pal:PX29_breath_slow", 5.5, 6.1, -33, "a bored breath", low=3500, fin=0.1, fout=0.2)
    ev(1870, "lib:judy/cartoon_cu_mouth_click_simulated_clock_cartoon.mp3", 1.08, 1.16, -38, "a slow blink", rate=0.8, low=3000)
    ev(1957, "pal:PX30_sigh_sit", 0.2, 0.9, -34, "a soft sigh, eyes to the sill", fin=0.04, fout=0.25)
    air(1959, -32, "the tiny umbrella swings out from behind his head", 0, p=0.3, rate=1.3)
    flutter(1960, -35, "its flutter runs on into frame 0", 3, p=0.3, d=0.65, rate=1.0)


# ================================================================ BEDS
def looped(x, dur_s=None, xf=1.0):
    """a recording made into a seamless circle"""
    k = ns(xf)
    u = np.sqrt(ramp(k))
    y = x[:, : x.shape[1] - k].copy()
    y[:, :k] = y[:, :k] * u + x[:, -k:] * u[::-1]
    return y


def beds():
    out = np.zeros((2, N))
    t = np.arange(N) / SR
    wt = np.where(F >= 1850, t - N / SR, t)                       # window time: one take runs from 1850 through the loop into the living room of shot 1

    def layer(key, keys, name, src_t=None, a=0.2, low=0, high=0):
        """keys = [(frame, LUFS or None)], linear between them, round the loop. src_t = seconds into the circle for every sample"""
        x = raw(key)[:, ns(a): -ns(0.2)]
        x = looped(x, xf=min(1.0, x.shape[1] / SR / 4))
        ref = integrated(x)
        if low or high:                                          # filter the circle itself, so that it stays seamless
            z = np.concatenate([x[:, -SR:], x], axis=1)
            z = lp(z, low) if low else z
            z = hp(z, high) if high else z
            x = z[:, SR:]
        src_t = t if src_t is None else src_t
        y = x[:, np.round(src_t * SR).astype(np.int64) % x.shape[1]]
        fr = [k[0] for k in keys]
        g = np.array([0.0 if k[1] is None else dbg(k[1] - ref) for k in keys])
        out[:] += y * np.interp(F, fr, g, period=TOTAL)[None]
        CUES.append((keys[0][0], f"bed: {name}", max(k[1] for k in keys if k[1] is not None)))

    # rain on the window: the window take (continuous over the loop), and another stretch of the same record elsewhere
    layer("stop:rain_window", [(0, -30), (72, -30), (80, -35), (148, -35), (156, -30), (234, -30), (242, None), (370, None), (374, None), (1850, None), (1862, -30)],
          "rain on the window (loop take)", src_t=wt + 12.0)
    layer("stop:rain_window", [(370, None), (376, -34), (480, -36), (810, -36), (850, -32), (872, -35), (902, -35), (908, -39), (934, -39), (940, -36), (1180, -36), (1186, -40),
                               (1214, -40), (1240, -35), (1262, -33), (1354, -33), (1362, -36), (1680, -36), (1700, -34), (1712, -39), (1740, -39), (1748, -33), (1850, -31), (1862, None), (1969, None)],
          "rain on the window (rooms)", src_t=t + 3.0)
    layer("stop:rain_window", [(1182, None), (1186, -31), (1214, -31), (1238, None)], "rain muffled by the car glass", src_t=t + 21.0, low=600)
    # open street
    layer("stop:rain_street", [(73, None), (78, -31), (149, -31), (155, None), (235, None), (240, -29), (323, -29), (330, -31), (370, -31), (376, None)],
          "open rain on the street", a=0.5)
    layer("stop:rain_street", [(1357, None), (1366, -30), (1402, -31), (1440, -35), (1496, -36), (1700, -39), (1712, -46), (1740, -46), (1750, -37), (1790, -37), (1812, -40), (1835, None)],
          "rain through the open front door", a=0.5, low=4500)
    layer("say:rain_umbrella", [(80, None), (90, -38), (140, -38), (148, None), (238, None), (246, -39), (322, -39), (328, -33), (370, -34), (376, None)],
          "drops on umbrella cloth", a=1.2, high=400)
    # rooms
    layer("pal:PX30_room_2026", [(0, -43), (72, -43), (78, None), (150, None), (154, -43), (234, -43), (240, None), (1258, None), (1264, -43), (1842, -43), (1850, None), (1860, -43), (1969, -43)],
          "warm quiet living room", src_t=wt + 6.0)
    layer("pal:PX29_room_night", [(370, None), (378, -40), (806, -40), (850, -37), (870, -40), (876, None)], "bedroom")
    layer("pal:PX30_kitchen_day", [(868, None), (874, -39), (903, -39), (908, None), (933, None), (939, -39), (1003, -37), (1120, -39), (1182, -39), (1188, None), (1216, None),
                                   (1240, -40), (1260, None)], "kitchen")
    layer("pal:PX30_kitchen_day", [(1314, None), (1320, -40), (1352, -40), (1360, None), (1434, None), (1440, -40), (1464, -40), (1470, None)], "warm kitchen hum", src_t=t + 3.0)
    layer("stop:cafe", [(903, None), (907, -28), (933, -28), (938, None)], "cafe murmur", a=1.0)
    return hp(wrap(out), 35)


# ================================================================ MUSIC
def music():
    mus = lambda n: st(U.load(os.path.join(GEN, "music", n + ".mp3")))
    bed, toon = mus("20s_ins_bedroom"), mus("toon_ins_bouncy")
    bed = bed * dbg(-16.0 - integrated(bed))
    toon = toon * dbg(-16.0 - integrated(toon))
    # ---- theme A: one continuous take from the click (its first chord) over the loop to the bedroom door. source second = (frame - CLICK) / 30
    a = np.zeros((2, N))
    n1 = N - ns(CLICK / 30)                                       # click .. end of the video
    n2 = ns(382 / 30)                                             # frame 0 .. the door
    take = bed[:, : n1 + n2]
    a[:, ns(CLICK / 30):] = take[:, :n1]
    a[:, :n2] = take[:, n1: n1 + n2]
    a *= np.interp(F, [0, 371, 379, 382, CLICK - 1, CLICK, CLICK + 4, CLICK + 24, 1850, TOTAL], [1, 1, 0, 0, 0, 0.2, 0.4, 0.6, 0.8, 1])[None]
    # ---- theme B: bars of the bouncy tune from the bedroom door (bar = 4 beats at 132 bpm)
    BAR = 4 * 60 / 132
    T0 = 374 / 30
    b = np.zeros((2, N))

    def bars(video_bar, src_bar, count, fin=0.008):
        i, j = ns(T0 + video_bar * BAR), ns(src_bar * BAR)
        n = ns(count * BAR)
        y = fades(toon[:, j: j + n + ns(0.06)], fin, 0.06)
        n = min(y.shape[1], N - i)
        b[:, i:i + n] += y[:, :n]

    bars(0, 0, 13)                                                # 374 .. 1083
    bars(13, 0, 9.4)                                              # 1083 ("No, no, no!") the tune starts again
    # the story rides it: (frame, gain dB, low-pass Hz)
    ride = [(374, 0, 16000), (806, 0, 16000), (812, -2, 4000), (840, -5, 600), (872, -7, 700), (896, -6, 1500), (906, -3, 3000), (937, -1, 8000), (976, -1, 16000),
            (1000, -1, 16000), (1003, -60, 16000), (1027, -60, 16000), (1029, -1, 16000), (1178, 0, 16000), (1186, -5, 700), (1214, -5, 700), (1240, -1, 16000),
            (1256, -2, 16000), (1270, -6, 1800), (1350, -6, 1800), (1368, -7, 2500), (1494, -7, 2500), (1545, -9, 1800), (1575, -18, 900), (1600, -60, 600)]
    fr = [r[0] for r in ride]
    g = np.interp(F, fr, [r[1] for r in ride])
    cutoff = np.exp(np.interp(F, fr, np.log([r[2] for r in ride])))
    # a smooth low-pass sweep: a bank of fixed filters, crossfaded
    bank = [500, 900, 1800, 3500, 7000, 16000]
    lev = np.interp(np.log(cutoff), np.log(bank), np.arange(len(bank)))
    mixed = np.zeros((2, N))
    for k, fc in enumerate(bank):
        w = np.clip(1 - np.abs(lev - k), 0, 1)
        if w.any():
            mixed += (lp(b, fc) if fc < 16000 else b) * w[None]
    on = ((F >= 373.9) & (F < 1600)).astype(float)
    b = mixed * (dbg(g) * on)[None]
    b[:, ns(1598 / 30): ns(1602 / 30)] *= ramp(ns(1602 / 30) - ns(1598 / 30))[::-1]
    b[:, ns(1602 / 30):] = 0
    return a, b


# ================================================================ MIX
def level(v, most=4.0):
    """a slow ride (3 s window) that pulls every phrase toward the same loudness"""
    h = ns(0.05)
    e = [v[max(0, i - ns(1.5)): i + ns(1.5)] ** 2 for i in range(0, len(v), h)]
    db = np.array([10 * np.log10(np.mean(np.sort(x)[len(x) // 2:]) + 1e-9) for x in e])
    g = np.clip(np.median(db) - db, -most, most)
    k = np.hanning(21)
    g = np.convolve(np.pad(g, 10, mode="edge"), k / k.sum(), "valid")
    return v * dbg(np.interp(np.arange(len(v)), np.arange(len(g)) * h, g))


SFX = float(os.environ.get("SFX", "5.3"))                        # trim of all one-shot effects, dB
MUSIC = float(os.environ.get("MUS", "-23.5"))                    # theme level while it plays, LUFS, before the final gain


def compress(v, thr=-20.0, ratio=3.0):
    """gentle 3:1 on the narrator (5 ms up, 90 ms down): his peaks stand 19 dB over his loudness and would make the final limiter pump"""
    h = ns(0.002)
    e = np.sqrt(np.convolve(v ** 2, np.ones(ns(0.008)) / ns(0.008), "same"))[::h]
    over = np.maximum(20 * np.log10(e + 1e-9) - thr, 0) * (1 - 1 / ratio)
    g, out = 0.0, np.empty_like(over)
    a, r = 1 - np.exp(-0.002 / 0.005), 1 - np.exp(-0.002 / 0.09)
    for i, x in enumerate(over):
        g += (x - g) * (a if x > g else r)
        out[i] = g
    return v * dbg(-np.interp(np.arange(len(v)), np.arange(len(out)) * h, out))


def main():
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    os.makedirs(AUD, exist_ok=True)
    v = U.load(os.path.join(VID, "voice", "voice.wav")).mean(0)
    assert len(v) <= N + SR // 10, f"voice is longer than the video: {len(v) / SR:.2f} s"
    v = np.pad(v[:N], (0, max(0, N - len(v))))
    v = hp(wrap(st(v))[0], 75)
    v *= dbg(-15.0 - integrated(crop(v[None])[0]))
    v = level(v)
    v *= dbg(-15.0 - integrated(v[PAD:PAD + N]))
    v = compress(v)
    v *= dbg(-15.0 - integrated(v[PAD:PAD + N]))
    v = U.limiter(st(v), -3.5)[0]
    act = U.activity(v)

    effects()
    hero[:] *= dbg(SFX)
    wet[:] *= dbg(SFX)
    bedw = beds()
    s = hp(wrap(hero) + convolve_st(wrap(wet), make_ir(1.2, 16)) * 0.8, 40)
    a, b = music()
    # one level for each tune, measured where it plays at full
    a *= dbg(MUSIC - integrated(a[:, : ns(370 / 30)]))
    b *= dbg(MUSIC - integrated(b[:, ns(380 / 30): ns(806 / 30)]))
    m = hp(wrap(a + b), 35)

    md = U.duck(m, act, 2.0, 4.5)
    sd = U.duck(s, act, 1.5, 3.5)
    bd = U.duck(bedw, act, 2.0, 2.0)
    # the voice always wins: in every shot the music stays 11.5 dB and the effects 7.5 dB under him in the speech band
    sb = lambda x: bp(st(x), 300, 5000)
    db = lambda x: 10 * np.log10((x ** 2).mean() + 1e-12)
    vb = sb(v)
    for x, room in ((md, 11.5), (sd, 7.5), (bd, 12.0)):
        q = sb(x)
        xs, ys = [], []
        for i0, j0 in zip(CUT, CUT[1:]):
            i, j = PAD + ns(i0 / 30), PAD + ns(j0 / 30)
            on = act[i:j] > 0.5
            c = min(0.0, db(vb[:, i:j][:, on]) - db(q[:, i:j][:, on]) - room) if on.any() else 0.0
            xs += [i0 + 2, j0 - 2]
            ys += [max(-7.0, c)] * 2
        g = np.interp(np.arange(-PAD, N + PAD) / SR * 30, xs, ys, period=TOTAL)
        x *= dbg(g * np.clip(act * 1.6, 0, 1))[None]

    # and on every single word the voice stands at least 6.5 dB over everything else together (speech band): a short, soft dip only where it does not
    words = json.load(open(os.path.join(VID, "voice", "words.json"), encoding="utf-8"))["words"]
    spans = [(PAD + ns(w["start"]), PAD + max(ns(w["end"]), ns(w["start"] + 0.1))) for w in words]
    spans = [(i + k, j + k) for i, j in spans for k in (-N, 0, N)]      # round the loop as well
    spans = [(i, j) for i, j in spans if j > 0 and i < N + 2 * PAD]
    t = np.arange(N + 2 * PAD)
    for _ in range(2):
        q = sb(md + sd + bd)
        g = np.zeros(N + 2 * PAD)
        for i, j in spans:
            need = min(0.0, db(vb[:, max(0, i):j]) - db(q[:, max(0, i):j]) - 6.6)
            if need < 0:
                g = np.minimum(g, np.interp(t, [i - ns(0.06), i, j, j + ns(0.12)], [0, need, need, 0], left=0, right=0))
        for x in (md, sd, bd):
            x *= dbg(g)[None]

    mix = st(v) + md + sd + bd
    mix *= dbg(-14.0 - integrated(crop(mix)))
    for _ in range(3):
        y = U.limiter(mix, -1.5)
        mix *= dbg(-14.0 - integrated(crop(y)))
    y = crop(U.limiter(mix, -1.5))
    write_wav(os.path.join(AUD, "mix.wav"), y)
    # stems as they sit in the mix: the final gain and the limiter's own gain curve on each of them
    lim = U.limiter(mix, -1.5)
    base = st(v) + md + sd + bd
    k = float(np.sqrt((mix ** 2).mean() / (base ** 2).mean()))
    c = np.argmax(np.abs(mix), axis=0)
    a0, b0 = np.take_along_axis(mix, c[None], 0)[0], np.take_along_axis(lim, c[None], 0)[0]
    gl = np.where(np.abs(a0) > 1e-7, b0 / np.where(np.abs(a0) > 1e-7, a0, 1), 1.0)
    vo, mo, so, be = (crop(q * k * gl[None]) for q in (st(v), md, sd, bd))
    write_wav(os.path.join(AUD, "music.wav"), mo)
    write_wav(os.path.join(AUD, "sfx.wav"), so + be)

    # ---------------- report
    lu = lambda x: integrated(x)
    head = [f"mix {lu(y):.1f} LUFS, true peak {true_peak(y):.2f} dBTP, {N / SR:.3f} s, {sum(1 for c in CUES if not c[1].startswith('bed'))} effects, "
            f"{sum(1 for c in CUES if c[1].startswith('bed'))} beds",
            f"stems: voice {lu(vo):.1f} | music {lu(mo):.1f} | effects {lu(so):.1f} | beds {lu(be):.1f} | effects+beds {lu(so + be):.1f} LUFS"]
    lines = ["shot  frames      voice  music    sfx   beds | voice-music voice-sfx (speech band, only while he speaks, dB) | mix"]
    ob = sb(so + be)
    mbb, vbb = sb(mo), sb(vo)
    cl = lambda x: f"{x:6.1f}" if np.isfinite(x) and x > -65 else "     -"
    gap = lambda x: f"{x:.1f}" if x < 60 else "-"                # no figure when there is no music under the words
    for n, (i0, j0) in enumerate(zip(CUT, CUT[1:]), 1):
        i, j = ns(i0 / 30), ns(j0 / 30)
        on = act[PAD + i:PAD + j] > 0.5
        rel = lambda x: db(vbb[:, i:j][:, on]) - db(x[:, i:j][:, on]) if on.any() else float("nan")
        lines.append(f" {n:2d}  {i0:4d}-{j0:<4d}  {cl(lu(vo[:, i:j]))} {cl(lu(mo[:, i:j]))} {cl(lu(so[:, i:j]))} {cl(lu(be[:, i:j]))} | {gap(rel(mbb)):>8} {rel(ob):9.1f} | {lu(y[:, i:j]):6.1f}")
    # words against everything behind them
    bg, ve = sb(so + be + mo), sb(vo)
    hot = []
    for wd in words:
        i, j = ns(wd["start"]), min(N, ns(max(wd["end"], wd["start"] + 0.1)))
        hot.append((db(ve[:, i:j]) - db(bg[:, i:j]), wd["w"], wd["start"]))
    hot.sort()
    lines.append("")
    lines.append("words with the least room over everything else (speech band, dB): " + ", ".join(f"{w_} {c:.1f} @f{t0 * 30:.0f}" for c, w_, t0 in hot[:8]))
    # sound moments: recordings within 3 frames of each other are one effect
    fr = sorted(c[0] for c in CUES if not c[1].startswith("bed"))
    mom, last = 0, -99.0
    for f in fr:
        if f - last > 3:
            mom, last = mom + 1, f
    lines.append(f"sound moments (layers within 3 frames counted once): {mom}")
    # the loop: the seam against its neighbourhood
    w = ns(0.1)
    d = np.abs(np.diff(y, axis=1)).max(0)
    seam = np.abs(y[:, 0] - y[:, -1]).max()
    near = np.percentile(np.concatenate([d[:ns(0.2)], d[-ns(0.2):]]), 99.9)
    lv = lambda x: 10 * np.log10((x ** 2).mean() + 1e-12)
    lines.append(f"loop: sample step at the seam {seam:.5f} (99.9 % of the steps within 0.2 s: {near:.5f}); level last 100 ms {lv(y[:, -w:]):.1f} dB, first 100 ms {lv(y[:, :w]):.1f} dB; "
                 f"bed last/first {lv((so + be)[:, -w:]):.1f}/{lv((so + be)[:, :w]):.1f}, music {lv(mo[:, -w:]):.1f}/{lv(mo[:, :w]):.1f}")
    write_wav(os.path.join(os.path.dirname(U.ROOT), "remotion-tmp", "whatif16-snd-loop.wav"), np.concatenate([y[:, -2 * SR:], y[:, :2 * SR]], axis=1))
    print("\n".join(head + lines))
    with open(os.path.join(AUD, "cues.txt"), "w", encoding="utf-8") as fh:
        fh.write("\n".join(head + lines) + "\n\nframe   time    level  effect\n" + "\n".join(f"{f:7.1f}  {f / 30:6.2f}s  {l:6.1f}  {n}" for f, n, l in sorted(CUES)))


if __name__ == "__main__":
    main()
