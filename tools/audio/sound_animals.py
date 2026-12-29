# What If 18 "What if you could talk to animals?": music + effects + mix. 1912 frames at 30 fps, no loop.
# Music = two library tracks (Generations/assets/music): toon_ins_sneaky (the investigation, s1-s24) and horror_pixabay_theremin (the cat, s25-s36,
# only its quiet opening). Silence while the goldfish swims round, on "I wasn't even there", in s37 and to the end.
# Effects = recordings only (assets/sfx_animals, sfx_say, sfx_stop, sfx_mid, sfx_unrob, Kenney copies, Generations natural + sfx_library). Nothing generated.
# Levels by the owner's rules: one level per place for beds and music (steady.flat, no pumping under words); one-shots make room for a word, and a few
# accents of a tune that would cover a word are trimmed by up to 7 dB.
#   python tools/audio/sound_animals.py   -> videos/18-talk-to-animals/audio/{music,sfx,mix}.wav, stems/, cues.txt (-14 LUFS, true peak <= -1.2 dBTP)
#
# MOVING A SOUND: every action has a name in E below; change its frame there. The shot agents' files videos/18-talk-to-animals/audio/events_*.json
# ([{"f": frame, "what": "..."}]) override it when "what" is a name from E (or is listed in ALIAS); the rest are printed in cues.txt.
import glob
import json
import os
import re
import sys
import numpy as np
from scipy import ndimage, signal
import sound_usb as U
from dsp import SR, ns, dbg, lp, hp, bp, ramp, fades, st, peq, shelf, place, make_ir, convolve_st, integrated, momentary_max, true_peak, write_wav

VID = os.path.join(U.ROOT, "videos", "18-talk-to-animals")
AUD = os.path.join(VID, "audio")
TOTAL = 1912
N = ns(TOTAL / 30)
U.N = N
F = np.arange(N) / SR * 30                                        # video frame of every sample
STUDIO = os.path.dirname(U.ROOT)
GEN = os.path.join(STUDIO, "Generations", "assets")
MUS = os.path.join(GEN, "music")
sys.path.insert(0, os.path.join(STUDIO, "Generations", "tools", "audio"))
import importlib.util                                                                           # steady.py imports Generations' dsp by name:
_sp = importlib.util.spec_from_file_location("gen_steady", os.path.join(STUDIO, "Generations", "tools", "audio", "steady.py"))
_own = sys.modules.pop("dsp")                                                                   # keep it apart from What If's dsp
steady = importlib.util.module_from_spec(_sp)
_sp.loader.exec_module(steady)
sys.modules["dsp"] = _own

TS = open(os.path.join(U.ROOT, "app", "src", "videos", "animals", "timeline.ts"), encoding="utf-8").read()
SHOTS = [(k, int(v)) for k, v in re.findall(r"(s\d+): (\d+)", re.search(r"export const CUT = \{(.*?)\};", TS, re.S).group(1))] + [("end", TOTAL)]
C = dict(SHOTS)
WORDS = json.load(open(os.path.join(VID, "voice", "words.json"), encoding="utf-8"))["words"]

# ================================================================ EVENT TABLE (video frames): edit here
E = dict(
    # s1 hook: street, the dog whispers into the hero's face
    psst=0, paws_on_knee=2, title_in=27, hero_recoils=46, woof_hook=52, title_out=66,
    # s2 jeweller: sparkle, light blinks, shadow, empty bust
    necklace_glint=74, light_blink=82, shadow=86, bust_empty=90, empty_stand=126,
    # s3 police wall: four witnesses
    wall=137, fish_tank=142, pigeon_munch=150, cat_looks_away=162, four_blink=171, voices_of_four=195,
    # s4 the call
    phone_rings=208, phone_pick=226, cop_waves=241,
    # s5-s9 the dog
    hero_squats=258, notepad=266, dog_sits=277, dog_woof_1=290, paw_points=311, dog_pant_1=343, pencil_up=358, pencil_writes=398,
    dog_looks_back=408, dog_leans=418, dog_pant_2=453, leash_brought=469, dog_shake=489, collar_glint=493, dog_happy=503,
    # s10 partners walk
    walk=514, woof_partner=545,
    # s11-s12 dentist
    dentist_door=555, mailman_chair=572, instruments=578, mailman_mumbles=590, finger_wags=600, clock_runs=616, clock_stops=655,
    # s13-s16 goldfish
    lean_to_tank=660, dog_ears_up=674, blub_before_line=689, splash_excited=732, dog_nervous=757, fish_circle=767, dog_whine=803,
    fish_hi_pop=823, fish_wiggle=835, dog_relief=858,
    # s17-s22 pigeon
    bench_sit=871, pigeon_coo_1=899, wing_out_1=908, coo_2=929, bread_taken=938, peck_1=958, peck_2=963, wing_out_2=967, coo_fat=999,
    bag_up=1008, bag_tips=1028, avalanche=1042, crumbs_settle=1069, wing_shrug=1093, coo_3=1113,
    # s23-s24 the dog again
    dog_pops_up=1128, dog_woof_2=1170, dog_nods=1180, hero_side_eye=1196,
    # s25-s30 the bookshop, the cat
    books_window=1210, dog_gulp=1240, cat_behind_glass=1245, shop_door_in=1254, hero_steps=1258, cat_mrr_1=1283, hero_leans=1293,
    cat_turns=1312, cat_mrr_2=1329, tail_flick=1369, hero_eyes=1374, dog_tail_stops=1377, cat_eyes_down=1404, empty_bowl=1430,
    # s31-s36 feeding
    bag_open=1443, kibble=1450, cat_blinks=1480, cat_mrr_3=1510, bowl_down=1524, can_click=1553, pupils=1561, cat_sniffs=1567,
    bite=1589, chew=1612, dog_at_door=1624, bell_faint=1636, cat_licks=1655, eyes_lift=1694,
    # s37-s39 the truth
    cushion_creak=1763, head_turns=1789, floor_creak=1810, bell_loud=1830, leash_settles=1847, door_swings=1852, pebble_glint=1879,
    claws_far=1877, bark_far=1889,
)
ALIAS = {}                                                        # "what" of a shot agent -> name in E
UNMATCHED = []
for _p in sorted(glob.glob(os.path.join(AUD, "events_*.json"))):
    for _e in json.load(open(_p, encoding="utf-8")):
        _k = ALIAS.get(_e.get("what"), _e.get("what"))
        if _k in E:
            E[_k] = _e["f"]
        else:
            UNMATCHED.append(f"{_e.get('f')}  {_e.get('what')}  [{os.path.basename(_p)}]")

A = U.AS
KEYS = dict(an=(os.path.join(A, "sfx_animals"), "px_%s.mp3"), say=(os.path.join(A, "sfx_say"), "px_%s.mp3"), stop=(os.path.join(A, "sfx_stop"), "px_%s.mp3"),
            mid=(os.path.join(A, "sfx_mid"), "px_%s.mp3"), un=(os.path.join(A, "sfx_unrob"), "px_%s.mp3"), ten=(os.path.join(A, "sfx_ten"), "k_%s.ogg"),
            inv=(os.path.join(A, "sfx_inv"), "k_%s.ogg"), last=(os.path.join(A, "sfx_last"), "k_%s.ogg"), pal=(os.path.join(GEN, "sfx", "natural"), "%s.mp3"),
            lib=(os.path.join(GEN, "sfx_library"), "%s"))
CUES = U.CUES
hero, wet = np.zeros((2, N)), np.zeros((2, N))


def raw(key):
    d, n = key.split(":", 1)
    return st(U.load(os.path.join(KEYS[d][0], KEYS[d][1] % n)))


# ================================================================ EFFECTS
def ev(f, key, a, b, lufs, name, rate=1.0, p=0.0, rev=0.0, low=0, high=0, fin=0.004, fout=0.05, at="start", cap=-9.0):
    """one recording (seconds a..b) at video frame f. at="peak": its loudest instant lands on f. cap = sample peak ceiling, dBFS"""
    x = raw(key)[:, ns(a): ns(b) if b else None]
    if a == 0 and at == "start":
        x = U.trim(x)
    if rate != 1.0:
        x = signal.resample(x, int(x.shape[1] / rate), axis=1)
    x = lp(x, low) if low else x
    x = hp(x, high) if high else x
    x = fades(x, fin, min(fout, x.shape[1] / SR * 0.45))
    x = x * dbg(lufs - momentary_max(np.pad(x, ((0, 0), (ns(0.2), ns(0.4))))))
    pk = np.abs(x).max()
    if pk > dbg(cap):
        x = x * (dbg(cap) / pk)
    f0 = f
    if at == "peak":
        k = ns(0.004)
        f0 = f - np.argmax(np.convolve(np.abs(x).max(0), np.ones(k) / k, "same")) / SR * 30
    if p:
        x = np.stack([x[0] * min(1, 1 - p), x[1] * min(1, 1 + p)])
    place(hero, x, f0 / 30)
    if rev:
        place(wet, x, f0 / 30, rev)
    CUES.append((round(float(f), 1), f"{name}  [{key} {a:.2f}-{b or 0:.2f}]", lufs))


def effects():
    CL = (("mid:cloth_rustle_0", 0.05, 0.6), ("last:cloth1", 0, 0.5), ("mid:cloth_rustle_0", 0.7, 1.4), ("last:cloth2", 0, 0.5), ("pal:HA30_cloth_quick", 0.05, 0.3), ("last:cloth3", 0, 0.5))
    JIN = (("pal:PX31_dog_tags", 3.21, 3.55), ("pal:PX31_dog_tags", 4.98, 5.30), ("pal:PX31_dog_tags", 5.65, 5.89), ("pal:PX31_dog_tags", 2.30, 2.45))
    COO = ((0.02, 0.40), (0.60, 1.49), (1.64, 1.97), (2.13, 2.41), (4.76, 5.38))

    def cloth(f, lufs, name, i=0, p=0.0, rate=1.0, **k):
        ev(f, *CL[i % len(CL)], lufs, name, rate=rate, p=p, fin=0.012, fout=0.1, low=k.pop("low", 7000), **k)

    def tags(f, lufs, name, i=0, p=0.0, rate=1.0, **k):
        ev(f, *JIN[i % 4], lufs, name, rate=rate, p=p, fin=0.008, fout=0.08, low=k.pop("low", 8000), **k)

    def thump(f, lufs, name, i=0, p=0.0, rate=1.0, low=1400):
        ev(f, f"ten:impactSoft_heavy_00{i % 5}", 0, 0.3, lufs, name, rate=rate, p=p, low=low, fout=0.1)

    def woodstep(f, lufs, name, i=0, p=0.0, rate=1.0, low=4500):
        ev(f, f"inv:footstep_wood_00{i % 5}", 0, 0.3, lufs, name, rate=rate, p=p, low=low, fout=0.08)

    def step(f, lufs, name, i=0, p=0.0, rate=1.0):
        ev(f, f"inv:footstep_concrete_00{i % 5}", 0, 0.3, lufs, name, rate=rate, p=p, low=5000, fout=0.08)

    def claws(f, lufs, name, a=0.05, d=0.4, p=0.0, rate=1.0, low=0, rev=0.0):
        ev(f, "pal:PX31_dog_walk", a, a + d, lufs, name, rate=rate, p=p, low=low, rev=rev, fin=0.02, fout=0.1)

    def bub(f, lufs, name, i=0, p=0.0, rate=1.0):
        ev(f, f"lib:oga/bubble_sound_effects/bubbles_single{1 + i % 3}.mp3", 0, 0.4, lufs, name, rate=rate, p=p, fout=0.06)

    def coo(f, lufs, name, i=0, p=0.0, rate=1.0):
        a, b = COO[i % 5]
        ev(f, "an:pigeon_coo", a, b, lufs, name, rate=rate, p=p, fin=0.015, fout=0.08, low=5000)

    def blink(f, lufs, name, i=0, p=0.0, rate=0.9):
        a = (1.08, 2.12, 3.58, 4.56)[i % 4]
        ev(f, "lib:judy/cartoon_cu_mouth_click_simulated_clock_cartoon.mp3", a, a + 0.1, lufs, name, rate=rate, p=p, low=4000)

    def air(f, lufs, name, i=0, p=0.0, rate=1.2, **k):
        src = (("mid:whoosh_2", 0.5, 1.25), ("mid:fast_whoosh_0", 0.32, 0.8), ("mid:whoosh_7", 0.2, 1.1))[i % 3]
        ev(f, *src, lufs, name, rate=rate, p=p, high=250, low=7000, fin=0.04, fout=0.18, **k)

    # ---------------- s1 HOOK: the dog on his hind legs, right in the hero's face
    f = E["psst"]
    ev(f, "pal:PX33_dog_sniff", 0.19, 0.75, -24, "PSST: the dog snuffles into his face", rate=1.15, fin=0.01, fout=0.1)
    f = E["paws_on_knee"]
    thump(f, -26, "paws land on his knee", 1, p=-0.15, rate=1.2)
    cloth(f + 1, -28, "claws in his trousers", 0, p=-0.15)
    tags(f + 7, -30, "collar tag jingles", 0, p=-0.2)
    ev(14, "pal:PX23_dog_pant_soft", 0.30, 1.25, -31, "the dog breathes in his face", p=-0.2, fin=0.08, fout=0.2)
    for i, f in enumerate((10, 21, 33)):
        thump(f, -31, "tail slaps the pavement", i + 2, p=-0.35, rate=1.5)
    for i, f in enumerate((4, 24, 44, 64)):
        ev(f, "pal:PX27_blinker", 0.14 if i % 2 == 0 else 1.36, 0.30 if i % 2 == 0 else 1.50, -36, "police light relay", p=0.45, low=4000, high=300)
    air(E["title_in"], -31, "ANIMALS? swings in", 1, rate=1.5, at="peak")
    f = E["hero_recoils"]
    cloth(f, -26, "he rears back", 2)
    ev(f + 1, "pal:TF25_inhale", 0.03, 0.45, -28, "a sharp breath in", fout=0.12)
    ev(E["woof_hook"], "an:dog_woof", 0.02, 0.45, -20, "WOOF (after the title question)", p=-0.15, rev=0.2)
    ev(58, "pal:PX23_dog_pant", 0.3, 0.75, -29, "happy panting", p=-0.2, fin=0.06, fout=0.12)
    air(E["title_out"], -34, "the title leaves", 0, rate=1.6)
    # ---------------- s2 jeweller: the necklace glints, the light blinks, gone
    air(C["s2"], -28, "cut into the jeweller's", 2, rate=1.4, at="peak")
    f = E["necklace_glint"]
    ev(f, "pal:PX28_glass_tink", 0.05, 0.5, -24, "the diamonds glint: crystal", rev=0.35)
    ev(f + 3, "pal:TF25_glass_tink", 0, 0.35, -28, "a second glint", rate=1.25, rev=0.35, p=0.2)
    ev(f + 5, "pal:TF25_fairy_chimes", 0.05, 0.7, -33, "a shimmer across the stones", rev=0.2, fout=0.3)
    f = E["light_blink"]
    ev(f, "pal:HA30_lights_click", 0.2, 0.4, -20, "the light blinks off", at="peak")
    ev(f + 3, "pal:PX22_light_switch", 0, 0.3, -24, "it blinks on", at="peak")
    ev(f + 5, "pal:HA30_lights_click", 0.0, 0.2, -26, "off again", at="peak")
    ev(E["shadow"], "mid:fast_whoosh_0", 0.32, 0.8, -18, "a shadow sweeps past", high=150, p=0.35, at="peak")
    cloth(E["shadow"] + 1, -30, "something brushes the stand", 4, p=0.3)
    f = E["bust_empty"]
    ev(f, "lib:oga/58_random_sound_effects/small_chain_rattle_01.mp3", 0.28, 0.8, -25, "the chain slips off", p=0.3, fout=0.15)
    ev(f + 4, "pal:PX22_light_switch", 0, 0.3, -28, "light back: the bust is bare", at="peak", low=6000)
    ev(E["empty_stand"], "say:floor_creak", 0.3, 0.7, -30, "a board creaks by the empty bust", low=4000)
    # ---------------- s3 the police wall: dog, goldfish, pigeon, cat
    air(E["wall"], -29, "cut to the line-up", 0, rate=1.4, at="peak")
    ev(E["wall"] + 1, "ten:impactWood_medium_001", 0, 0.3, -27, "the line-up board lands", low=3000)
    bub(E["fish_tank"], -28, "a bubble in the tank", 0, p=-0.2)
    ev(E["wall"] + 9, "pal:PX23_dog_pant_soft", 1.2, 1.9, -33, "the dog grins, panting", p=-0.45, fin=0.06, fout=0.15)
    f = E["pigeon_munch"]
    for i, d in enumerate((0, 5, 11)):
        ev(f + d, "lib:oga/58_random_sound_effects/crunch_04.mp3", 0, 0.3, -33, "the pigeon finishes a crumb", rate=1.3 + 0.1 * i, p=0.2, low=6000)
    cloth(E["cat_looks_away"], -32, "the cat turns her head away", 4, p=0.45, rate=0.8)
    for i in range(4):
        blink(E["four_blink"] + 3 * i, -28, f"witness {i + 1} blinks", i, p=-0.45 + 0.3 * i, rate=0.85 + 0.12 * i)
    f = E["voices_of_four"]
    ev(f, "an:dog_woof2", 0.06, 0.55, -24, "roll call: dog", p=-0.5, rate=1.1, fout=0.1)
    bub(f + 3.5, -23, "roll call: goldfish blub", 1, p=-0.2)
    coo(f + 6, -24, "roll call: pigeon", 0, p=0.2)
    ev(f + 9, "say:kitten_sfx", 0.05, 0.45, -27, "roll call: cat", rate=0.92, p=0.5)
    # ---------------- s4 the police call
    air(C["s4"], -30, "cut to the pavement", 1, rate=1.4, at="peak")
    f = E["phone_rings"]
    ev(f, "say:ring", 0.07, 0.55, -27, "the phone rings", low=6000, fin=0.01, fout=0.1)
    ev(f + 1, "pal:PX22_phone_vibrate_table", 0.14, 0.55, -31, "it buzzes in his hand", low=3500)
    ev(E["phone_pick"], "say:phone_pick", 0.05, 0.35, -26, "he answers", low=6000)
    cloth(E["phone_pick"] + 4, -32, "the phone to his ear", 1)
    cloth(E["cop_waves"], -30, "the officer waves", 2, p=0.4)
    ev(E["cop_waves"] + 3, "lib:oga/58_random_sound_effects/keys_02.mp3", 0, 0.5, -32, "keys on his belt", p=0.4, fout=0.1)
    ev(251, "un:police_radio", 6.0, 6.45, -30, "a radio squawk behind the tape", p=0.4, high=500, low=3000, fin=0.02, fout=0.08)
    # ---------------- s5-s6 "It was the mailman"
    air(C["s5"], -33, "cut to the dog", 0, rate=1.5, at="peak")
    f = E["hero_squats"]
    cloth(f, -26, "he crouches down", 0)
    ev(f + 4, "say:floor_creak3", 1.40, 1.54, -33, "a knee clicks", rate=1.2)
    ev(E["notepad"], "say:page_turn", 0.18, 0.62, -26, "the notepad flips open", p=0.2)
    ev(E["notepad"] + 6, "pal:PX22_pen_click", 0.10, 0.34, -28, "pencil ready", p=0.2)
    f = E["dog_sits"]
    thump(f, -26, "the dog sits bolt upright", 2, p=-0.2)
    tags(f + 3, -29, "tag settles on his chest", 1, p=-0.2)
    for i in range(2):
        thump(f + 7 + 6 * i, -30, "tail sweeps the pavement", i + 3, p=-0.4, rate=1.55)
    ev(E["dog_woof_1"], "an:dog_woof", 0.02, 0.40, -22, "WOOF before his statement", rate=0.96, p=-0.1, rev=0.15)
    ev(303, "pal:PX23_dog_pant_soft", 4.0, 4.8, -36, "he breathes as he talks", p=-0.2, fin=0.1, fout=0.2)
    f = E["paw_points"]
    cloth(f, -29, "the paw goes up to point", 4, p=-0.3, rate=0.9)
    tags(f + 1, -32, "tag swings", 3, p=-0.3)
    thump(330, -31, "the paw comes down", 0, p=-0.25, rate=1.6, low=2200)
    f = E["dog_pant_1"]
    ev(f, "pal:PX23_dog_pant", 1.0, 1.45, -26, "honest panting", p=-0.15, fin=0.05, fout=0.1)
    thump(f + 3, -30, "tail thumps", 1, p=-0.4, rate=1.5)
    thump(f + 9, -31, "tail thumps again", 4, p=-0.4, rate=1.5)
    # ---------------- s7 "Did you see him?"
    f = E["pencil_up"]
    cloth(f, -31, "he lifts the pencil", 1, p=0.2)
    ev(f + 7, "pal:PX22_pen_click", 0.48, 0.60, -31, "pencil taps the pad", p=0.2)
    ev(382, "say:floor_creak", 0.3, 0.66, -35, "he shifts on his heels", low=3000)
    ev(E["pencil_writes"], "pal:PX34_pen_write", 0.05, 0.55, -28, "the pencil waits, then scratches", low=6500, high=300, p=0.2)
    # ---------------- s8 "It's always the mailman"
    f = E["dog_looks_back"]
    tags(f, -28, "he checks over his shoulder", 2, p=-0.3)
    air(f + 1, -35, "a quick head turn", 1, rate=1.8, p=-0.3)
    claws(E["dog_leans"], -32, "a paw shuffles closer", 0.05, 0.25, p=-0.2)
    ev(E["dog_leans"] + 2, "pal:PX33_dog_sniff", 0.9, 1.55, -30, "conspiratorial nose breath", fin=0.05, fout=0.15)
    f = E["dog_pant_2"]
    ev(f, "pal:PX23_dog_pant", 2.0, 2.5, -24, "panting, very sure of himself", fin=0.04, fout=0.1)
    thump(f + 2, -30, "tail thumps", 2, p=-0.4, rate=1.5)
    thump(f + 8, -30, "tail thumps", 3, p=-0.4, rate=1.5)
    # ---------------- s9 the dog wants to help
    air(C["s9"], -31, "cut: the leash", 2, rate=1.5, at="peak")
    f = E["leash_brought"]
    ev(f, "pal:PX26_clip_in", 0, 0.25, -24, "the leash clasp", at="peak")
    ev(f + 3, "lib:oga/58_random_sound_effects/small_chain_rattle_01.mp3", 1.0, 1.35, -27, "the leash swings in his teeth", rate=1.1)
    claws(f + 5, -30, "he trots up with it", 0.3, 0.5)
    for i, d in enumerate((3, 10, 17)):
        thump(f + d, -30, "tail going like mad", i, p=-0.35 + 0.35 * (i % 2), rate=1.6)
    tags(f + 15, -28, "leash and tag jingle", 1)
    ev(E["dog_shake"], "say:dog_shake2", 0.08, 0.9, -20, "he shakes himself", fout=0.2)
    tags(E["dog_shake"] + 2, -29, "tags rattle in the shake", 0)
    ev(E["collar_glint"], "pal:PX28_glass_tink", 0.07, 0.4, -31, "something glints under his fur", rate=1.3, rev=0.4, p=0.1)
    ev(E["dog_happy"], "pal:PX33_puppy_whimper", 0.66, 1.05, -26, "an eager little whine", rate=0.95)
    # ---------------- s10 partners
    air(C["s10"], -29, "cut: partners", 0, rate=1.2, at="peak")
    for i, d in enumerate((0, 9.5, 19, 28.5, 38)):
        step(E["walk"] + d, -28, "walking shoulder to shoulder", i, p=0.25)
    claws(E["walk"] + 2, -30, "claws on the pavement", 0.05, 0.6, p=-0.25)
    claws(E["walk"] + 24, -31, "claws trot on", 0.6, 0.6, p=-0.25)
    ev(E["walk"] + 6, "pal:PX23_dog_pant_soft", 5.0, 5.9, -30, "he pants proudly", p=-0.25, fin=0.08, fout=0.2)
    tags(E["walk"] + 14, -31, "leash jingles in the hero's hand", 1, p=0.15)
    tags(E["walk"] + 33, -32, "leash jingles", 2, p=0.15)
    ev(E["woof_partner"], "an:dog_woof2", 0.06, 0.5, -23, "a proud woof", rate=1.05, p=-0.2, rev=0.15, fout=0.1)
    # ---------------- s11 the dentist
    air(C["s11"], -30, "cut to the dentist's", 1, rate=1.4, at="peak")
    ev(E["dentist_door"], "pal:PX29_floor_creak_b", 0.05, 0.6, -31, "over the threshold", low=5000)
    tags(563, -34, "the dog's tag by the door", 3, p=-0.35)
    ev(E["mailman_chair"], "pal:PX30_seat_squeak", 0, 0.45, -29, "the dentist chair squeaks", p=0.2)
    ev(E["instruments"], "lib:oga/58_random_sound_effects/spoon_on_cup_01.mp3", 0.15, 0.4, -29, "steel instruments on the tray", rate=1.3, p=0.35)
    ev(E["instruments"] + 5, "lib:oga/58_random_sound_effects/spoon_on_glass_01.mp3", 0, 0.3, -32, "another on the tray", rate=1.2, p=0.35)
    # ---------------- s12 "All day"
    air(C["s12"], -33, "closer: the mailman", 0, rate=1.6, at="peak")
    ev(E["mailman_mumbles"], "say:muffled", 1.12, 1.55, -30, "mmf: a mouth full of cotton", low=1800, fin=0.02, fout=0.08)
    cloth(E["finger_wags"], -30, "he wags a finger", 4, p=-0.15)
    cloth(E["finger_wags"] + 7, -31, "and wags it again", 4, p=-0.15, rate=1.15)
    ev(609, "stop:slurp", 0.58, 1.0, -32, "the suction tube", p=0.3, low=6000, fout=0.1)
    f0, f1 = E["clock_runs"], E["clock_stops"]
    ev(f0, "pal:PX22_clock_winding", 1.45, 2.95, -26, "the clock hands race", rate=1.25, p=0.2, fin=0.05, fout=0.2)
    gaps = (8.0, 7.0, 6.0, 5.0, 4.0, 3.5, 3.0, 2.5)
    f = float(f0)
    for i, g in enumerate((0.0,) + gaps):
        f += g * (f1 - f0) / sum(gaps)
        ev(f, "mid:clock_ticking_0", 0.04 + (i % 4), 0.2 + (i % 4), -24 - (i < 3), "tick, faster and faster", rate=1.0 + 0.04 * i, p=0.2, at="peak")
    ev(648, "say:muffled", 6.45, 6.9, -34, "mm-hm through the cotton", low=1500, fout=0.1)
    # ---------------- s13 the goldfish
    air(C["s13"], -30, "cut back to the jeweller's", 2, rate=1.4, at="peak")
    f = E["lean_to_tank"]
    cloth(f, -28, "he leans down to the tank", 0)
    ev(f + 4, "say:floor_creak3", 0.2, 0.8, -31, "the floor creaks", rate=1.1, low=4000)
    bub(f + 10, -29, "a bubble", 2, p=-0.2)
    f = E["dog_ears_up"]
    tags(f, -33, "two ears rise over the counter", 3, p=0.4)
    claws(f + 4, -32, "claws on the counter edge", 0.9, 0.25, p=0.4)
    f = E["blub_before_line"]
    bub(f, -20, "BLUB before the fish speaks", 0, rate=0.85)
    bub(f + 4, -23, "blub", 1)
    # ---------------- s14 the fish, breathless
    air(C["s14"], -35, "cut to the fish", 1, rate=1.7, at="peak")
    ev(C["s14"] + 8, "pal:PX26_water_slosh", 0.1, 0.9, -30, "the water stirs as he gushes", fin=0.05, fout=0.25)
    bub(716, -30, "bubbles of news", 2, p=0.2)
    f = E["splash_excited"]
    ev(f, "stop:cup_splash", 0.08, 0.3, -20, "his tail slaps the surface", at="peak")
    ev(f + 3, "pal:TF25_water_plop", 0, 0.3, -24, "plop", rate=0.9)
    bub(f + 7, -28, "bubbles", 1, p=-0.2)
    ev(E["dog_nervous"], "pal:PX33_puppy_whimper2", 0.03, 0.34, -24, "the dog: a tiny nervous whimper", rate=0.9, p=0.35)
    ev(E["dog_nervous"] + 5, "mid:gulp_5", 0.3, 0.75, -26, "the dog swallows", p=0.35, low=4000)
    # ---------------- s15 he swims around once (no music: only water)
    air(C["s15"], -36, "cut behind the tank", 0, rate=1.6, at="peak")
    f = E["fish_circle"]
    ev(f, "pal:PX26_water_slosh", 1.2, 2.5, -24, "swish: he starts his circle", p=-0.4, fin=0.1, fout=0.3)
    bub(f + 5, -26, "bubble", 0, p=-0.45)
    bub(f + 12, -27, "bubble", 2, p=-0.15, rate=1.15)
    ev(f + 20, "pal:PX26_water_slosh", 2.4, 3.45, -26, "round the far side", p=0.4, fin=0.1, fout=0.3)
    bub(f + 27, -26, "bubble", 1, p=0.45)
    bub(f + 34, -28, "bubble", 0, p=0.15, rate=1.25)
    tags(774, -36, "ears flatten: the tag clinks", 3, p=0.3)
    f = E["dog_whine"]
    ev(f, "pal:PX23_dog_whine", 9.66, 10.17, -24, "a frightened whine", p=0.35, rate=1.1)
    claws(f + 9, -33, "he shuffles his paws", 0.2, 0.3, p=0.35)
    bub(f + 17, -28, "last bubble of the lap", 2)
    # ---------------- s16 "Hi!"
    bub(E["fish_hi_pop"], -20, "pop: a fresh mind", 1, rate=1.2)
    f = E["fish_wiggle"]
    ev(f, "pal:TF25_water_plop", 0, 0.3, -26, "a happy flick", rate=1.3)
    bub(f + 4, -29, "bubble", 2, p=0.2, rate=1.2)
    f = E["dog_relief"]
    ev(f, "pal:PX23_dog_pant", 0.6, 1.0, -24, "the dog: relieved, cheerful", p=0.35, fin=0.04, fout=0.1)
    thump(f + 1, -28, "tail thumps again", 2, p=0.4, rate=1.5)
    thump(f + 6, -28, "tail", 3, p=0.4, rate=1.5)
    # ---------------- s17-s18 the pigeon on the bench
    air(C["s17"], -30, "cut to the bench", 2, rate=1.3, at="peak")
    f = E["bench_sit"]
    ev(f, "pal:PX22_chair_wood", 2.47, 2.95, -27, "he sits on the bench")
    cloth(f + 2, -30, "his hoodie", 2)
    ev(f + 6, "an:pigeon_flap", 0.05, 0.7, -28, "the pigeon steps along the backrest", p=0.3, fout=0.15)
    tags(f + 10, -34, "the dog flops at his feet", 0, p=-0.3)
    thump(f + 14, -31, "a happy tail on the path", 1, p=-0.35, rate=1.4)
    ev(884, "pal:PX23_dog_pant_soft", 8.9, 9.7, -37, "the dog pants, carefree", p=-0.3, fin=0.1, fout=0.2)
    coo(E["pigeon_coo_1"], -21, "COO before he answers", 1, p=0.2)
    f = E["wing_out_1"]
    ev(f, "stop:pigeons_flying", 1.16, 1.5, -26, "the wing snaps out, palm up", p=0.25, fout=0.12)
    ev(f + 5, "lib:oga/100_cc0_metal_and_wood_sfx/metal_sheet_03.ogg", 0.0, 0.08, -38, "claws scratch the backrest", rate=1.8, high=1500, p=0.25)
    coo(E["coo_2"], -22, "coo-coo: well?", 0, p=0.2, rate=1.08)
    # ---------------- s19 bread
    air(C["s19"], -35, "cut to the bread", 1, rate=1.6, at="peak")
    f = E["bread_taken"]
    ev(f, "pal:PX30_grocery_bag", 0.56, 1.05, -27, "the bread bag rustles", p=-0.3)
    ev(f + 9, "pal:PX22_bite_bread", 3.05, 3.45, -31, "a slice comes out", p=-0.2, low=6000)
    for i, k in enumerate(("peck_1", "peck_2")):
        ev(E[k], "pal:PX34_pipe_tock", 0, 0.12, -22, f"peck {i + 1}", rate=1.35, p=0.1 * i, at="peak", low=5000)
        ev(E[k] + 0.5, "lib:oga/58_random_sound_effects/crunch_0%d.mp3" % (i + 1), 0, 0.3, -27, f"crust tears {i + 1}", rate=1.2, p=0.1)
    # ---------------- s20 more
    f = E["wing_out_2"]
    ev(f, "stop:pigeons_flying", 1.5, 1.87, -25, "the wing again, fatter and closer", rate=0.85, p=0.15, fout=0.12)
    ev(f + 4, "pal:PX22_chair_wood", 0.11, 0.36, -33, "the backrest groans under him", rate=0.9, low=3000)
    coo(E["coo_fat"], -21, "a deeper, fuller coo", 4, rate=0.82)
    # ---------------- s21 the whole bag
    f = E["bag_up"]
    ev(f, "pal:HA30_crumbs_bag", 0.95, 1.5, -27, "he lifts the whole bag", fin=0.02, fout=0.1)
    cloth(f + 2, -32, "his sleeves", 1)
    ev(E["bag_tips"], "pal:PX30_grocery_bag", 0.56, 1.52, -26, "the bag turns upside down")
    f = E["avalanche"]
    ev(f, "pal:HA30_crumbs_bag", 0.95, 1.65, -19, "AVALANCHE of bread", rate=0.8, fout=0.2)
    ev(f + 2, "mid:whoosh_7", 0.25, 0.95, -29, "it pours down", rate=1.2, low=3000, high=150)
    for i, d in enumerate((3, 5, 7, 9, 11, 13.5, 16, 19)):
        thump(f + d, -23 - 0.6 * i, "a loaf thuds down", i, p=0.35 * (-1) ** i, rate=1.1 + 0.07 * (i % 3), low=2200)
    for i, d in enumerate((4, 10, 15)):
        ev(f + d, "lib:oga/58_random_sound_effects/crunch_0%d.mp3" % (i + 3), 0, 0.4, -27, "crusts crunch", rate=0.9, p=0.3 * (-1) ** i)
    ev(f + 6, "stop:pigeons_flying", 2.0, 2.72, -24, "frantic flapping under the bread", fout=0.2)
    coo(f + 17, -26, "a muffled coo from the heap", 2, rate=0.85)
    # ---------------- s22 "I wasn't even there" (music stops)
    f = E["crumbs_settle"]
    ev(f, "lib:oga/58_random_sound_effects/crunch_04.mp3", 0, 0.3, -35, "one last crumb rolls off", rate=1.5, p=0.3)
    f = E["wing_shrug"]
    ev(f, "an:pigeon_flap", 0.5, 1.1, -26, "the round pigeon shrugs his wings", rate=0.9)
    blink(f + 5, -31, "the hero's stone face: one blink", 1, p=-0.3)
    coo(E["coo_3"], -23, "a full, smug coo", 3, rate=0.85)
    ev(E["coo_3"] + 8, "pal:PX22_chair_wood", 4.78, 5.2, -35, "the bench creaks under the ball of bird", low=2500)
    # ---------------- s23-s24 "Told you"
    f = E["dog_pops_up"]
    air(f, -27, "the dog's muzzle shoots up", 1, rate=1.4, at="peak")
    tags(f + 2, -28, "tag jingles", 0)
    claws(f + 5, -33, "paws on the seat", 0.5, 0.3)
    ev(1143, "pal:PX23_dog_pant", 2.6, 2.95, -30, "smug panting", fin=0.04, fout=0.1)
    ev(E["dog_woof_2"], "an:dog_woof", 0.88, 1.28, -22, "WOOF: case closed", rev=0.1)
    f = E["dog_nods"]
    tags(f, -30, "nod, the tag rings", 1)
    tags(f + 9, -32, "another nod", 3)
    f = E["hero_side_eye"]
    cloth(f, -31, "the hero slowly turns his eyes", 5, rate=0.75)
    ev(f + 3, "pal:PX30_wood_creak_slow", 0.0, 0.6, -33, "the bench creaks slowly")
    ev(f + 8, "mid:gulp_3", 0.1, 0.45, -28, "the dog swallows")
    # ---------------- s25 the bookshop window
    air(C["s25"], -28, "cut to the bookshop", 2, rate=1.1, at="peak")
    ev(1225, "pal:PX23_dog_pant_soft", 10.2, 10.7, -37, "the dog stops panting", p=0.2, fin=0.05, fout=0.25)
    f = E["dog_gulp"]
    ev(f, "mid:gulp_5", 0.3, 0.75, -22, "the dog gulps", p=0.2)
    claws(f + 4, -29, "he takes a step back", 0.05, 0.35, p=0.25)
    tags(f + 6, -31, "tag", 3, p=0.25)
    ev(E["cat_behind_glass"], "say:cat_female", 0.05, 0.7, -25, "a mew behind the glass", rate=0.85, low=2500, rev=0.35, p=-0.1)
    # ---------------- s26 she is sitting in the window
    f = E["shop_door_in"]
    ev(f, "say:floor_creak3", 0.2, 0.9, -30, "the shop door eases open (no bell yet)", rate=1.25, p=0.4, low=4000)
    for i, d in enumerate((0, 11)):
        woodstep(E["hero_steps"] + d, -29, "a step inside", i + 1, p=0.35 - 0.1 * i)
    claws(E["hero_steps"] + 5, -33, "the dog's claws on the boards", 0.3, 0.45, p=0.4)
    cloth(1272, -34, "her tail sweeps the cushion", 0, p=-0.2, rate=0.8)
    ev(E["cat_mrr_1"], "say:kitten_sfx", 0.05, 0.75, -26, "mrrr: her majesty", rate=0.8, p=-0.15)
    # ---------------- s27 she doesn't even look at you
    f = E["hero_leans"]
    cloth(f, -28, "he leans in, ingratiating", 2, p=0.2)
    ev(f + 4, "pal:PX29_floor_creak_a", 0.06, 0.6, -31, "the floor creaks", p=0.2)
    f = E["cat_turns"]
    cloth(f, -27, "she turns her back on him", 0, p=-0.2, rate=0.85)
    ev(f + 3, "lib:judy/swooshes_cu_stick_small_swishes_x4.mp3", 1.07, 1.32, -30, "her tail flicks", low=4000, p=-0.3, fout=0.1)
    ev(E["cat_mrr_2"], "pal:PX28_cat_meow", 0.06, 0.5, -27, "a short, bored mew", rate=0.82, p=-0.15, fout=0.15)
    # ---------------- s28-s29 "I know who did it" / "Who?"
    air(C["s28"], -37, "closer on her", 0, rate=1.6, at="peak")
    ev(E["tail_flick"], "lib:judy/swooshes_cu_stick_small_swishes_x4.mp3", 2.46, 2.68, -29, "one slow flick of the tail", rate=0.85, low=3500, p=-0.2)
    f = E["hero_eyes"]
    cloth(f, -31, "he bends closer", 4, p=-0.1)
    for i, d in enumerate((-6, 0)):
        thump(E["dog_tail_stops"] + d, -30 - 4 * i, "far off, the tail beats and stops", i + 1, p=0.45, rate=1.6)
    ev(1388, "pal:TF25_inhale", 0.03, 0.55, -32, "the hero holds his breath", fout=0.15)
    # ---------------- s30 the bowl
    blink(E["cat_eyes_down"], -29, "her eyes slide down", 2, p=-0.2, rate=0.7)
    ev(E["empty_bowl"], "lib:oga/58_random_sound_effects/spoon_on_cup_01.mp3", 0.15, 0.6, -23, "the empty bowl rings: tink", rate=0.8, rev=0.2)
    # ---------------- s31-s32 dry food
    f = E["bag_open"]
    ev(f, "pal:HA30_crumbs_bag", 0.2, 0.42, -28, "the food bag opens", p=0.2)
    ev(E["kibble"], "an:kibble_pour", 0.17, 1.15, -20, "kibble pours into the bowl", fin=0.02, fout=0.18)
    ev(E["kibble"] + 22, "an:kibble_pour", 4.74, 5.05, -29, "the last pieces bounce")
    f = E["cat_blinks"]
    blink(f, -30, "she looks at the bowl", 3, p=-0.2, rate=0.75)
    blink(f + 13, -30, "at you", 0, p=-0.2, rate=0.75)
    blink(f + 22, -30, "at the bowl again", 2, p=-0.2, rate=0.75)
    thump(E["cat_mrr_3"] - 4, -33, "her tail slaps the cushion", 3, p=-0.3, rate=1.5)
    ev(E["cat_mrr_3"], "say:kitten_sfx", 1.58, 2.3, -26, "a disappointed mrow", rate=0.78, p=-0.15)
    # ---------------- s33 the good stuff
    air(C["s33"], -34, "cut: the grand serving", 2, rate=1.5, at="peak")
    f = E["bowl_down"]
    ev(f, "say:plate", 0.6, 1.2, -25, "the bowl of salmon is set down", at="peak", cap=-12)
    cloth(f + 8, -32, "he shows the golden tin", 1, p=0.25)
    ev(1538, "lib:oga/58_random_sound_effects/spoon_on_glass_01.mp3", 0, 0.3, -31, "the golden tin catches the light", rate=1.5, rev=0.3, p=0.25)
    f = E["can_click"]
    ev(f, "an:can_open", 0.05, 0.4, -18, "the tin opens: CLICK", at="peak", p=0.2)
    ev(f + 3, "an:can_open", 0.88, 1.2, -24, "the lid peels back", p=0.2)
    ev(E["pupils"], "mid:bubble_pop_2", 0.12, 0.2, -29, "her pupils grow", rate=0.75, low=2500, p=-0.2)
    # ---------------- s34-s35 she takes her time
    f = E["cat_sniffs"]
    ev(f, "pal:PX26_sniff", 0.72, 1.1, -28, "she sniffs the salmon", rate=1.35, p=-0.1)
    ev(f + 8, "say:floor_creak", 0.3, 0.66, -34, "she steps down to the bowl")
    claws(1580, -34, "behind him: claws edging away", 0.05, 0.3, p=0.5)
    ev(E["bite"], "an:cat_eat_soft", 4.92, 5.3, -20, "she takes a bite", at="peak")
    ev(E["bite"] + 6, "an:cat_eat_soft", 7.05, 7.85, -25, "chewing", fin=0.02, fout=0.1)
    claws(1601, -34, "another step towards the door", 0.7, 0.3, p=0.55)
    ev(E["chew"], "an:cat_eat_dry", 1.9, 2.5, -27, "a slow crunch", fin=0.02, fout=0.1, p=-0.1)
    ev(E["chew"] + 10, "an:cat_eat_dry", 4.1, 4.6, -29, "another, in no hurry", fout=0.1, p=-0.1)
    ev(E["chew"] + 22, "an:cat_eat_soft", 6.02, 6.65, -29, "munching", p=-0.1, fout=0.15)
    cloth(1617, -36, "the hero props his cheek on his hand", 3, rate=0.8)
    f = E["dog_at_door"]
    ev(f, "pal:PX29_hinge_groan", 0.1, 0.75, -34, "behind: the door eases open", p=0.55, low=4500, fout=0.2)
    claws(f + 4, -37, "a paw at the threshold", 0.2, 0.25, p=0.55)
    ev(E["bell_faint"], "pal:PB19_store_entrance_bell", 0.02, 0.7, -35, "the shop bell, barely: a CLUE", p=0.55, low=4500, rev=0.4, fout=0.35)
    ev(1645, "an:cat_eat_soft", 7.6, 7.95, -31, "last mouthful", p=-0.1)
    # ---------------- s36 then she looks at you
    f = E["cat_licks"]
    ev(f, "pal:PX37_dog_lick", 0.06, 0.55, -25, "she licks her chops", rate=1.45, fout=0.1)
    ev(f + 12, "pal:PX37_dog_lick", 0.45, 0.95, -29, "one more lick", rate=1.55, fout=0.1)
    blink(E["eyes_lift"], -31, "her eyes lift to the camera", 1, rate=0.65)
    # ---------------- s37 near silence
    ev(E["cushion_creak"], "pal:PX30_wood_creak_slow", 0.3, 1.2, -36, "one creak in the quiet", low=2500, fin=0.05, fout=0.2)
    # ---------------- s38 you turn around
    air(C["s38"], -39, "cut to his face", 0, rate=1.6, at="peak")
    cloth(E["head_turns"], -28, "he turns, slowly", 0, rate=0.7)
    ev(E["floor_creak"], "say:floor_creak3", 0.2, 1.15, -28, "the stool creaks as he comes round", rate=0.8, low=4000, fout=0.2)
    ev(E["bell_loud"], "pal:PB19_store_entrance_bell", 0.02, 1.4, -18, "the shop bell, clear", p=0.3, rev=0.25, fout=0.6, cap=-6)
    # ---------------- s39 the dog is gone
    ev(E["leash_settles"], "lib:oga/58_random_sound_effects/small_chain_rattle_01.mp3", 1.08, 1.35, -32, "the dropped leash settles", p=-0.3)
    ev(E["door_swings"], "pal:PX29_hinge_groan", 2.0, 2.9, -30, "the door still swinging", p=0.4, low=5000, fin=0.05, fout=0.3)
    ev(E["door_swings"] + 17, "ten:impactWood_light_001", 0, 0.2, -32, "it taps the frame", p=0.4, low=2500)
    ev(E["claws_far"], "pal:PX31_dog_walk", 0.1, 1.0, -31, "claws tick away down the pavement", rate=1.1, low=3500, high=500, p=0.45, rev=0.5, fin=0.05, fout=0.5)
    ev(E["pebble_glint"], "pal:PX28_glass_tink", 0.07, 0.4, -33, "one little stone glints by the door", rate=1.45, p=0.25, rev=0.4)
    ev(E["bark_far"], "un:dog_far2", 1.10, 1.55, -30, "a bark, far down the street", p=0.5, low=3000, rev=0.6, fout=0.2)


# ================================================================ BEDS: one recording, one level per place
def even(x, win=0.4, cut=10.0, lift=3.0):
    """keeps one loudness inside a recording: bumps and swells come down, holes come up a little (speech band, dB)"""
    e = np.sqrt(ndimage.uniform_filter1d(bp(x, 250, 5000).mean(0) ** 2, ns(win)) + 1e-12)
    g = np.clip(20 * np.log10(np.median(e[e > e.max() * 0.02]) / e), -cut, lift)
    return x * dbg(ndimage.uniform_filter1d(g, ns(win / 2)))[None]


def looped(x, xf=1.0):
    k = ns(xf)
    u = np.sqrt(ramp(k))
    y = x[:, : x.shape[1] - k].copy()
    y[:, :k] = y[:, :k] * u + x[:, -k:] * u[::-1]
    return y


BEDCUTS = ("s2", "s3", "s4", "s11", "s13", "s17", "s25", "s26", "s37")


def beds():
    out = np.zeros((2, N))

    def layer(key, f0, f1, lufs, name, a=0.2, b=None, low=0, high=0, fin=2.0, fout=2.0, steadier=True):
        """frames f0..f1 at `lufs` (integrated); fin / fout in frames"""
        x = raw(key)[:, ns(a): ns(b) if b else -ns(0.2)]
        x = lp(x, low) if low else x
        x = hp(x, high) if high else x
        x = even(x, 0.5, 10.0, 4.0) if steadier else x
        x = looped(x, min(1.0, x.shape[1] / SR / 4))
        x = x * dbg(lufs - integrated(x))
        i, j = ns(f0 / 30), min(N, ns(f1 / 30))
        y = np.tile(x, (1, (j - i) // x.shape[1] + 2))[:, : j - i]
        out[:, i:j] += fades(y, fin / 30, fout / 30)
        CUES.append((f0, f"bed: {name} to {f1:.0f}  [{key}]", lufs))

    # the evening street with the police outside the jeweller's
    for f0, f1 in ((0, C["s2"]), (C["s4"], C["s11"]), (C["s25"], C["s26"])):
        layer("stop:street", f0, f1, -40, "evening street", a=14.0, b=40.0, low=2000, high=80)
        layer("pal:PX26_crickets", f0, f1, -49, "evening crickets", low=5500)
    layer("un:police_radio", 0, C["s2"], -40, "police radio behind the tape", a=13.2, b=17.0, high=500, low=2800)
    layer("un:police_radio", C["s4"], C["s5"], -43, "police radio", a=2.0, b=5.0, high=500, low=2500)
    layer("pal:PX32_siren_far", 0, C["s2"], -44, "a siren far off", low=2200)
    # the jeweller's
    layer("stop:hum", C["s2"], C["s3"], -43, "jeweller's: showcase lamps hum", low=1800)
    layer("pal:PX30_office_amb", C["s3"], C["s4"], -42, "police station room", low=5000)
    # the dentist
    layer("pal:PX22_amb_fridge", C["s11"], C["s13"], -44, "dentist's surgery tone", low=3000)
    layer("an:dentist_drill", C["s11"], C["s12"], -34, "the drill, in the room", a=0.35, b=5.2, low=4500, high=400, fout=1.0)
    layer("an:dentist_drill", C["s12"], C["s13"], -42, "the drill next door", a=0.35, b=5.2, low=2200, high=300, fin=1.0, fout=12.0)
    # the jeweller's with the aquarium
    layer("stop:hum", C["s13"], C["s17"], -46, "jeweller's hum", low=1800)
    layer("pal:PX28_bubbling", C["s13"], C["s17"], -38, "aquarium air pump bubbles", a=0.1, b=4.5, low=6000)
    # the park bench at dusk
    layer("pal:PX30_birds_yard", C["s17"], C["s25"], -43, "park: evening birds", a=0.3, b=15.5, low=6000)
    layer("pal:PX26_crickets", C["s17"], C["s25"], -46, "park: crickets", low=5500)
    layer("mid:night_ambience_city_3", C["s17"], C["s25"], -46, "the city beyond the park", a=2.0, b=30.0, low=2500)
    # the bookshop: clock, warm room tone, the cat
    layer("pal:PX22_amb_fridge", C["s26"], TOTAL, -46, "bookshop room tone", low=1800, fout=3.0)
    layer("mid:clock_ticking_0", C["s26"], C["s37"], -40, "bookshop clock", a=0.95, b=7.95, low=5000, steadier=False)
    layer("mid:clock_ticking_0", C["s37"], TOTAL, -43, "the clock, alone", a=0.95, b=7.95, low=4000, fout=3.0, steadier=False)
    layer("an:cat_purr", C["s26"], C["s28"] + 8, -37, "she purrs", a=3.0, b=15.0, low=3000, high=60, fin=12.0, fout=10.0)
    layer("an:cat_purr", C["s28"] - 4, C["s30"], -42, "a low purr", a=3.0, b=15.0, low=2000, high=60, fin=10.0, fout=20.0)
    layer("an:cat_purr", E["cat_licks"] - 10, C["s37"], -39, "purring, content", a=3.0, b=15.0, low=3000, high=60, fin=10.0, fout=6.0)
    layer("stop:street", C["s38"] + 40, TOTAL, -46, "the street through the open door", a=14.0, b=40.0, low=2000, high=80, fin=14.0, fout=3.0)
    return hp(out, 40)


# ================================================================ MUSIC
def mus(name):
    return st(U.load(os.path.join(MUS, name + ".mp3")))


MUSIC = float(os.environ.get("MUS", "-29.0"))                    # level of a theme, LUFS, before the final gain (voice = -15)
MUSCUES = []
MUSCUTS = (756, 1062, 1196)


def stopped(x, sec=0.3):
    """tape stop on the last `sec` seconds"""
    n = ns(sec)
    body, tail = x[:, :-n], x[:, -n:]
    pos = np.cumsum(np.linspace(1, 0.1, n) ** 1.2)
    slow = np.stack([np.interp(pos, np.arange(n), tail[c]) for c in range(2)]) * np.linspace(1, 0, n)[None]
    return np.concatenate([body, slow], 1)


def music():
    out = np.zeros((2, N))
    sneak = shelf(peq(hp(mus("toon_ins_sneaky"), 45), 1500, 1.5, 0.7), 180, -3.0, "low")
    ther = hp(mus("horror_pixabay_theremin"), 60)
    # even out the tracks and leave a little room for speech, so that no accent sits on top of a word
    sneak = peq(even(sneak, 0.35, 8.0, 2.0), 2200, -2.5, 0.8)
    ther = peq(even(ther[:, : ns(24.0)], 0.35, 16.0, 7.0), 1800, -3.0, 0.8)
    ref_s = integrated(sneak[:, : ns(24.4)])
    ref_t = integrated(ther[:, ns(5.2): ns(21.7)])

    def lay(x, f0, lufs, ref, name, ride=(), fin=0.01, fout=0.03):
        x = fades(x, fin, fout) * dbg(lufs - ref)
        i = ns(f0 / 30)
        n = min(x.shape[1], N - i)
        x = x[:, :n]
        if ride:
            x = x * dbg(np.interp(f0 + np.arange(n) / SR * 30, [r[0] for r in ride], [r[1] for r in ride]))[None]
        out[:, i:i + n] += x
        MUSCUES.append(f"{f0:7.1f}-{f0 + n / SR * 30:7.1f}  {name}")

    def cut(x, a, b):
        return x[:, ns(a): ns(b)].copy()

    def join(x, y, xf=0.02):
        k = ns(xf)
        u = ramp(k)
        return np.concatenate([x[:, :-k], x[:, -k:] * (1 - u) + y[:, :k] * u, y[:, k:]], axis=1)

    # 1. the investigation: one unbroken run from frame 0, one bar (9.21-11.53) played twice so that the tape stops right after "It was a..."
    stop = 760
    a = cut(sneak, 0.24, 11.53)
    b = cut(sneak, 9.21 - 0.02, 9.21 - 0.02 + stop / 30 - a.shape[1] / SR + 0.02)
    lay(stopped(join(a, b), 0.35), 0, MUSIC, ref_s, "toon_ins_sneaky 0.24-11.53 + 9.21 on (one bar twice): tape stop after 'It was a...'", fin=0.01)
    # silence: the goldfish swims round; only bubbles until "Hi!"
    # 2. back after "Who are you?"; stops dead before "I wasn't even there"
    lay(stopped(cut(sneak, 2.57, 2.57 + (1063 - 862) / 30), 0.3), 862, MUSIC, ref_s, "toon_ins_sneaky 2.57 on: the pigeon; tape stop for 'I wasn't even there'", fin=0.15)
    # 3. "Told you" ... "Mailman"
    lay(cut(sneak, 16.13, 16.13 + (1212 - 1128) / 30), 1128, MUSIC, ref_s, "toon_ins_sneaky 16.13-18.93: 'Told you'", fin=0.05, fout=0.6)
    # 4. the cat: the soft theremin, before its first low hit (22 s); leaves during s36
    lay(cut(ther, 5.2, 5.2 + (1700 - 1198) / 30), 1198, MUSIC, ref_t, "horror_pixabay_theremin 5.2-21.9 s: the cat, quiet part only; fades out in s36", fin=1.0, fout=0.3,
        ride=[(1198, -2), (1240, 0), (1590, 0), (1653, -4), (1698, -45)])
    return hp(out, 40)


# ================================================================ MIX
SFX = float(os.environ.get("SFX", "1.0"))                        # trim of all one-shot effects, dB


def level(v, most=3.0):
    """a slow ride (3 s window) that pulls every phrase toward the same loudness"""
    h = ns(0.05)
    e = [v[max(0, i - ns(1.5)): i + ns(1.5)] ** 2 for i in range(0, len(v), h)]
    db = np.array([10 * np.log10(np.mean(np.sort(x)[len(x) // 2:]) + 1e-9) for x in e])
    g = np.clip(np.median(db) - db, -most, most)
    k = np.hanning(21)
    g = np.convolve(np.pad(g, 10, mode="edge"), k / k.sum(), "valid")
    return v * dbg(np.interp(np.arange(len(v)), np.arange(len(g)) * h, g))


def compress(v, thr=-20.0, ratio=3.0):
    """gentle 3:1 on the narrator (5 ms up, 90 ms down), so that his peaks do not make the final limiter pump"""
    h = ns(0.002)
    e = np.sqrt(np.convolve(v ** 2, np.ones(ns(0.008)) / ns(0.008), "same"))[::h]
    over = np.maximum(20 * np.log10(e + 1e-9) - thr, 0) * (1 - 1 / ratio)
    g, out = 0.0, np.empty_like(over)
    a, r = 1 - np.exp(-0.002 / 0.005), 1 - np.exp(-0.002 / 0.09)
    for i, x in enumerate(over):
        g += (x - g) * (a if x > g else r)
        out[i] = g
    return v * dbg(-np.interp(np.arange(len(v)), np.arange(len(out)) * h, out))


def protect(voice, fx, bg, words, room=7.0, floor=-16.0):
    """the one-shots make room on every word: voice >= everything else + room dB (speech band). Beds and music are never ducked."""
    vb, fb, bb = (bp(x, 250, 5000) for x in (voice, fx, bg))
    t, g = np.arange(N), np.zeros(N)
    for w in words:
        i, j = ns(w["start"]), min(N, ns(max(w["end"], w["start"] + 0.05)))
        pv, pf, pb = (float(np.mean(x[:, i:j] ** 2)) for x in (vb, fb, bb))
        allow = pv / 10 ** (room / 10) - pb
        need = max(floor, min(0.0, 10 * np.log10(max(allow, pv * 1e-3) / (pf + 1e-15))))
        if need < 0:
            g = np.minimum(g, np.interp(t, [i - ns(0.05), i, j, j + ns(0.10)], [0, need, need, 0], left=0, right=0))
    return fx * dbg(g)[None]


CEIL = float(os.environ.get("CEIL", "-1.8"))


def main():
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    os.makedirs(os.path.join(AUD, "stems"), exist_ok=True)
    v = U.load(os.path.join(VID, "voice", "voice.wav")).mean(0)
    v = hp(np.pad(v, (0, max(0, N - len(v))))[:N], 75)
    v *= dbg(-15.0 - integrated(v))
    v = compress(level(v))
    v *= dbg(-15.0 - integrated(v))
    v = U.limiter(st(v), -3.5)[0]
    vo = st(v)

    effects()
    s = hero + convolve_st(wet, make_ir(1.1, 16)) * 0.8
    s = shelf(hp(s[:, :N], 45), 7000, -2.0) * dbg(SFX)
    b = beds()
    m = music()
    md = steady.flat(vo, m, WORDS, [c / 30 for c in MUSCUTS], lu=8.0, talk="music")
    bd = steady.flat(vo, b, WORDS, [C[k] / 30 for k in BEDCUTS], lu=15.0, talk="beds")
    md = protect(vo, md, bd, WORDS, room=7.0, floor=-7.0)        # only the few accents of a tune that would sit on a word (a handful of short trims)
    sd = protect(vo, s, md + bd, WORDS)

    end = np.interp(F, [0, TOTAL - 4, TOTAL - 0.3, TOTAL], [1, 1, 0, 0])[None]      # an abrupt end
    parts = [q * end for q in (vo, md, sd, bd)]
    base = sum(parts)
    k = dbg(-14.0 - integrated(base))
    for _ in range(4):
        y = U.limiter(base * k, CEIL)
        k *= dbg(-14.0 - integrated(y))
    mix = base * k
    y = U.limiter(mix, CEIL)
    write_wav(os.path.join(AUD, "mix.wav"), y)
    # stems as they sit in the mix: the final gain and the limiter's own curve on each of them
    c = np.argmax(np.abs(mix), axis=0)
    a0, b0 = np.take_along_axis(mix, c[None], 0)[0], np.take_along_axis(y, c[None], 0)[0]
    gl = np.where(np.abs(a0) > 1e-7, b0 / np.where(np.abs(a0) > 1e-7, a0, 1), 1.0)
    vs, mo, so, be = (q * k * gl[None] for q in parts)
    for n, x in (("voice", vs), ("music", mo), ("sfx", so), ("beds", be)):
        write_wav(os.path.join(AUD, "stems", n + ".wav"), x)
    write_wav(os.path.join(AUD, "music.wav"), mo)
    write_wav(os.path.join(AUD, "sfx.wav"), so + be)

    # ---------------- report
    fx = [c for c in CUES if not c[1].startswith("bed")]
    mom, last = 0, -99.0
    for f in sorted(c[0] for c in fx):
        if f - last > 3:
            mom, last = mom + 1, f
    lu = integrated
    head = [f"mix {lu(y):.2f} LUFS, true peak {true_peak(y):.2f} dBTP, {y.shape[1]} samples = {y.shape[1] / SR * 30:.2f} frames, {len(fx)} effects ({mom} moments), {len(CUES) - len(fx)} beds",
            f"stems: voice {lu(vs):.1f} | music {lu(mo):.1f} | effects {lu(so):.1f} | beds {lu(be):.1f} LUFS  ->  against the voice: music {lu(mo) - lu(vs):+.1f}, effects {lu(so) - lu(vs):+.1f}, beds {lu(be) - lu(vs):+.1f} LU"]
    lines = ["", "shot  frames       voice  music    sfx   beds | mix"]
    cl = lambda x: f"{x:6.1f}" if np.isfinite(x) and x > -62 else "     -"
    for (nm, i0), (_, j0) in zip(SHOTS, SHOTS[1:]):
        i, j = ns(i0 / 30), ns(j0 / 30)
        lines.append(f" {nm:<4} {i0:4d}-{j0:<4d}  {cl(lu(vs[:, i:j]))} {cl(lu(mo[:, i:j]))} {cl(lu(so[:, i:j]))} {cl(lu(be[:, i:j]))} | {lu(y[:, i:j]):6.1f}")
    lines.append(f"end: last 0.3 s {lu(np.pad(y[:, -ns(0.3):], ((0, 0), (ns(0.1), 0)))):.1f} LUFS; clipped samples: {int((np.abs(y) >= 0.999).sum())}")
    lines += ["", "music:"] + ["  " + q for q in MUSCUES]
    if UNMATCHED:
        lines += ["", "events of the shot files with no name in E (not applied):"] + ["  " + q for q in UNMATCHED]
    print("\n".join(head + lines))
    with open(os.path.join(AUD, "cues.txt"), "w", encoding="utf-8") as fh:
        fh.write("\n".join(head + lines) + "\n\nframe   time    level  effect\n" + "\n".join(f"{f:7.1f}  {f / 30:6.2f}s  {l:6.1f}  {n}" for f, n, l in sorted(CUES)) + "\n")


if __name__ == "__main__":
    main()
