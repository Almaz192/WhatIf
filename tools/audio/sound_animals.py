# What If 18 "What if you could talk to animals?": music + effects + mix. 1912 frames at 30 fps, no loop.
# Music = two library tracks (Generations/assets/music): toon_ins_sneaky (the investigation, s1-s24) and horror_pixabay_theremin (the cat, s25-s36,
# only its quiet opening). Silence while the goldfish swims round, on "I wasn't even there", in s37 and to the end.
# Effects = recordings only (assets/sfx_animals, sfx_say, sfx_stop, sfx_mid, sfx_unrob, Kenney copies, Generations natural + sfx_library). Nothing generated.
# Levels by the owner's rules: one level per place for beds and music (steady.flat, no pumping under words); one-shots make room for a word, and a few
# accents of a tune that would cover a word are trimmed by up to 7 dB.
#   python tools/audio/sound_animals.py   -> videos/18-talk-to-animals/audio/{music,sfx,mix}.wav, stems/, cues.txt (-14 LUFS, true peak <= -1.2 dBTP)
#
# MOVING A SOUND: every action has a name in E below. The shot agents' files videos/18-talk-to-animals/audio/events_*.json ([{"f": frame, "what": "..."}])
# override its frame through ALIAS (beginning of "what" -> name); SKIP lists the lines that are beds or silence; anything else is printed in cues.txt.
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

# ================================================================ EVENT TABLE (video frames): the real frames of the built shots; edit here
E = dict(
    # s1 hook: the dog whispers into the hero's face
    psst=0, dog_whisper=0, hero_breath=14, hero_gasp=30, psst_gone=31, title_in=34, jolt=48, title_out=66,
    # s2 jeweller: glitter, the lights dip, the thief, the empty print
    necklace_glint=72, light_dip=86, thief=87, snatch=89, lights_back=91, sparkles_fall=92,
    # s3 police wall
    pant_wall=138, bubbles_wall=139, pigeon_munch=140, cat_looks_away=153, dog_blink=170, fish_blink=174, pigeon_blink=178, cat_blink=182, dog_glance=200,
    # s4 the call
    phone_line=207, cop_waves=210, tape_flutter=216, cop_murmur=222, hero_turns_back=236,
    # s5-s8 the interrogation
    knee_down=257, knee_touch=270, pen_touch=281, dog_woof_1=300, paw_points=308, dog_nod=337, pen_taps=382,
    look_one=410, look_two=417, lean_in=428, slow_nod=457,
    # s9-s10 the leash, partners
    trot_in=468, tail_wags=470, dog_shake=483, collar_glint=492, walk=512, leash_steps=512,
    # s11-s12 dentist
    dog_growl=556, notebook=569, suction=590, fingers=604, mumble=610, clock_runs=616, clock_stops=643,
    # s13-s16 goldfish
    lean_to_tank=657, leash_clink=660, bowl_bubbles=664, nose_whine=680, fish_shimmy=698, fish_leans=741, fish_forgets=756,
    fish_circle=768, behind_castle=791, dog_gulp_counter=800, fish_stops=815, fish_hi=826, blank_stare=834, fish_wiggle=846,
    # s17-s22 pigeon
    pant_park=870, bench_sit=878, coo_1=893, wing_out_1=906, coo_2=917, peck_1=947, peck_2=956, gulp_bread=962, wing_out_2=969, coo_fat=979,
    bag_up=1007, avalanche=1011, bonk_1=1021, slaps=1034, bonk_2=1036, bag_shake=1047, wing_shrug=1064, wings_fold=1093, awkward_gulp=1112,
    # s23-s24 the dog again
    dog_pops_up=1125, pop_jingle=1131, pant_told=1146, nod_1=1181, nod_2=1190, hero_side_eye=1192,
    # s25-s33 the bookshop, the cat, the food
    dog_gulp=1219, dog_steps_back=1229, door_bell=1252, steps_in=1258, cat_turns=1296, hero_bends=1374, tail_stops=1382, eyes_down=1406,
    kibble=1445, kibble_last=1470, eye_1=1486, eye_2=1498, bowl_down=1538, pupils=1543,
    # s34-s36 she eats, the dog leaves
    dog_creeps=1565, bite=1583, chew_1=1592, chew_2=1609, hero_waits=1610, door_far=1626, bell_faint=1629, dog_slips=1632, cat_licks=1653, lids_lift=1665,
    # s37-s39 the truth
    gulp_end=1794, head_turns=1800, door_swings=1838, bell_clear=1837, diamond=1866,
)
# "what" of a shot agent (beginning of the line) -> name in E; the shot files override the table above
ALIAS = {
    "PSST! bubble pops": "psst", "dog whispers excitedly": "dog_whisper", "hero small surprised": "hero_breath", "hero gasps": "hero_gasp",
    "PSST! bubble shrinks": "psst_gone", "hero jolts back": "jolt", "hero goes down on one knee": "knee_down", "knee touches": "knee_touch",
    "pen touches the notepad": "pen_touch", "dog talks: small low woof": "dog_woof_1", "dog lifts his paw": "paw_points", "dog nods, collar": "dog_nod",
    "pen taps the notepad": "pen_taps", "dog looks to one side": "look_one", "dog looks to the other": "look_two", "dog leans in close": "lean_in",
    "dog gives a slow wise nod": "slow_nod", "dog trots in": "trot_in", "tail wags wildly": "tail_wags", "dog shakes himself": "dog_shake",
    "very quiet tiny glint": "collar_glint", "hero and dog walk": "walk", "leash hook and collar": "leash_steps",
    "diamond necklace glitters": "necklace_glint", "lights dip": "light_dip", "unseen thief": "thief", "necklace snatched": "snatch",
    "lights pop back": "lights_back", "a few sparkles": "sparkles_fall", "dog pants happily": "pant_wall", "fish bowl: small bubbles": "bubbles_wall",
    "pigeon munches": "pigeon_munch", "cat turns her head away": "cat_looks_away", "dog blinks": "dog_blink", "fish blinks": "fish_blink",
    "pigeon blinks and gulps": "pigeon_blink", "cat blinks": "cat_blink", "dog glances at the cat": "dog_glance", "phone line": "phone_line",
    "officer behind the tape": "cop_waves", "police tape flutters": "tape_flutter", "small phone-speaker": "cop_murmur", "hero slowly turns his eyes": "hero_turns_back",
    "hero leans over the counter": "lean_to_tank", "leash hangs and sways": "leash_clink", "fish bowl bubbles": "bowl_bubbles", "dog gets nervous": "nose_whine",
    "fish shimmies": "fish_shimmy", "she leans to the side": "fish_leans", "she forgets": "fish_forgets", "fish starts her round": "fish_circle",
    "she passes behind": "behind_castle", "dog behind the counter gulps": "dog_gulp_counter", "she stops at the front": "fish_stops", "'Hi!'": "fish_hi",
    "blank stare": "blank_stare", "'Who are you?'": "fish_wiggle",
    "low suspicious dog growl": "dog_growl", "notebook tilts": "notebook", "dental suction": "suction", "muffled mumble": "mumble",
    "clock hands race": "clock_runs", "clock stops": "clock_stops", "happy dog panting, until 905": "pant_park", "he sits down on the wooden": "bench_sit",
    "short pigeon coo": "coo_1", "wing snaps open, palm": "wing_out_1", "pigeon coo, demanding": "coo_2", "first peck": "peck_1", "second peck": "peck_2",
    "pigeon gulp": "gulp_bread", "wing snaps open again": "wing_out_2", "deeper fatter coo": "coo_fat", "paper bag swings": "bag_up",
    "avalanche of bread": "avalanche", "slice bonks": "bonk_1", "slices land": "slaps", "second slice bonks": "bonk_2", "empty bag shaken": "bag_shake",
    "both wings out": "wing_shrug", "wings fold back": "wings_fold", "awkward silence": "awkward_gulp", "dog's head pops up": "dog_pops_up",
    "dog collar and leash ring": "pop_jingle", "happy dog panting, until 1176": "pant_told", "nod one": "nod_1", "nod two": "nod_2",
    "slow suspicious turn": "hero_side_eye",
    "dog gulps nervously": "dog_gulp", "dog paws step back": "dog_steps_back", "shop door opens": "door_bell", "hero footsteps and dog claws": "steps_in",
    "cat fur rustle, she slowly": "cat_turns", "dog tail thumping": "tail_stops", "soft comic slide": "eyes_down", "dry kibble pours": "kibble",
    "last pieces of kibble": "kibble_last", "tiny eye movement tick: cat glances": "eye_1", "tiny eye movement tick: cat looks": "eye_2",
    "china bowl set down": "bowl_down", "small sparkle": "pupils",
    "dog far behind creeps": "dog_creeps", "cat bites": "bite", "cat chews slowly": "chew_1", "cat chews with": "chew_2", "hero waits": "hero_waits",
    "shop door creaks open": "door_far", "brass door bell, one faint": "bell_faint", "dog slips out": "dog_slips", "cat licks": "cat_licks",
    "cat turns her head and lifts": "lids_lift", "hero blinks, the smile": "gulp_end", "hero slowly turns his head": "head_turns",
    "empty shop": "door_swings", "one diamond": "diamond",
}
# lines that are not one-shot effects: why
SKIP = {
    "evening street ambience, distant police radio": "bed (street, police radio); the tail swishes are in s1",
    "quiet jewelry store": "bed (jeweller's hum)", "cut to the police line-up": "bed (police station room)",
    "cut to the evening street": "bed (evening street)", "cut to the jewelry store": "bed (hum + aquarium)",
    "cut close to the bowl": "bed (aquarium, louder)", "dentist room tone": "bed (dentist's room)", "evening street ambience, birds": "bed (park)",
    "evening street ambience outside": "bed (street)", "tiny silence": "intended silence", "cat speaks, very close": "beds drop at s37",
    "cat's eyes slide past": "left silent on purpose: only eyes move, under the question", "brass door bell, last faint": "the tail of the s39 bell (bell_clear)",
}
UNMATCHED, SKIPPED = [], []
for _p in sorted(glob.glob(os.path.join(AUD, "events_*.json"))):
    for _e in json.load(open(_p, encoding="utf-8")):
        _w = _e.get("what", "")
        _s = next((v for k, v in SKIP.items() if _w.startswith(k)), None)
        _k = _w if _w in E else next((v for k, v in ALIAS.items() if _w.startswith(k)), None)
        if _s:
            SKIPPED.append(f"{_e['f']:5}  {_w[:60]}  -> {_s}")
        elif _k:
            E[_k] = _e["f"] if _k != "bell_clear" else E[_k]
        else:
            UNMATCHED.append(f"{_e.get('f')}  {_w}  [{os.path.basename(_p)}]")

A = U.AS
KEYS = dict(an=(os.path.join(A, "sfx_animals"), "px_%s.mp3"), say=(os.path.join(A, "sfx_say"), "px_%s.mp3"), stop=(os.path.join(A, "sfx_stop"), "px_%s.mp3"),
            mid=(os.path.join(A, "sfx_mid"), "px_%s.mp3"), un=(os.path.join(A, "sfx_unrob"), "px_%s.mp3"), ten=(os.path.join(A, "sfx_ten"), "k_%s.ogg"),
            inv=(os.path.join(A, "sfx_inv"), "k_%s.ogg"), last=(os.path.join(A, "sfx_last"), "k_%s.ogg"), pal=(os.path.join(GEN, "sfx", "natural"), "%s.mp3"),
            toon=(os.path.join(GEN, "sfx", "cartoon"), "%s.mp3"), lib=(os.path.join(GEN, "sfx_library"), "%s"))
CUES = U.CUES
hero, wet = np.zeros((2, N)), np.zeros((2, N))
acc, accwet = np.zeros((2, N)), np.zeros((2, N))            # accents that must be heard even on a word (hook hit, the clue, the s39 bell): ducked a little only


def raw(key):
    d, n = key.split(":", 1)
    return st(U.load(os.path.join(KEYS[d][0], KEYS[d][1] % n)))


# ================================================================ EFFECTS
def ev(f, key, a, b, lufs, name, rate=1.0, p=0.0, rev=0.0, low=0, high=0, fin=0.004, fout=0.05, at="start", cap=-9.0, keep=False):
    """one recording (seconds a..b) at video frame f. at="peak": its loudest instant lands on f. cap = sample peak ceiling, dBFS.
    p = (from, to) pans across; keep=True: the accent bus"""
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
    if isinstance(p, tuple):
        q = np.linspace(p[0], p[1], x.shape[1])
        x = np.stack([x[0] * np.minimum(1, 1 - q), x[1] * np.minimum(1, 1 + q)])
    elif p:
        x = np.stack([x[0] * min(1, 1 - p), x[1] * min(1, 1 + p)])
    place(acc if keep else hero, x, f0 / 30)
    if rev:
        place(accwet if keep else wet, x, f0 / 30, rev)
    CUES.append((round(float(f), 1), f"{name}  [{key} {a:.2f}-{b or 0:.2f}]", lufs))


def effects():
    CL = (("mid:cloth_rustle_0", 0.05, 0.6), ("last:cloth1", 0, 0.5), ("mid:cloth_rustle_0", 0.7, 1.4), ("last:cloth2", 0, 0.5), ("pal:HA30_cloth_quick", 0.05, 0.3), ("last:cloth3", 0, 0.5))
    JIN = (("pal:PX31_dog_tags", 3.21, 3.55), ("pal:PX31_dog_tags", 4.98, 5.30), ("pal:PX31_dog_tags", 5.65, 5.89), ("pal:PX31_dog_tags", 2.30, 2.45))
    COO = ((0.02, 0.40), (0.60, 1.49), (1.64, 1.97), (2.13, 2.41), (4.76, 5.38))
    SWISH = ((1.07, 1.32), (2.46, 2.68))
    BELL = "pal:PB19_store_entrance_bell"                   # one bell for the whole story: coming in, the clue, the empty shop

    def cloth(f, lufs, name, i=0, p=0.0, rate=1.0, **k):
        ev(f, *CL[i % len(CL)], lufs, name, rate=rate, p=p, fin=0.012, fout=0.1, low=k.pop("low", 7000), **k)

    def tags(f, lufs, name, i=0, p=0.0, rate=1.0, **k):
        ev(f, *JIN[i % 4], lufs, name, rate=rate, p=p, fin=0.008, fout=0.08, low=k.pop("low", 8000), **k)

    def thump(f, lufs, name, i=0, p=0.0, rate=1.0, low=1400, **k):
        ev(f, f"ten:impactSoft_heavy_00{i % 5}", 0, 0.3, lufs, name, rate=rate, p=p, low=low, fout=0.1, **k)

    def woodstep(f, lufs, name, i=0, p=0.0, rate=1.0, low=4500):
        ev(f, f"inv:footstep_wood_00{i % 5}", 0, 0.3, lufs, name, rate=rate, p=p, low=low, fout=0.08)

    def step(f, lufs, name, i=0, p=0.0, rate=1.0):
        ev(f, f"inv:footstep_concrete_00{i % 5}", 0, 0.3, lufs, name, rate=rate, p=p, low=5000, fout=0.08)

    def claws(f, lufs, name, a=0.05, d=0.4, p=0.0, rate=1.0, low=0, rev=0.0, **k):
        ev(f, "pal:PX31_dog_walk", a, a + d, lufs, name, rate=rate, p=p, low=low, rev=rev, fin=0.02, fout=0.1, **k)

    def swish(f, lufs, name, i=0, p=0.0, rate=1.0):
        ev(f, "lib:judy/swooshes_cu_stick_small_swishes_x4.mp3", *SWISH[i % 2], lufs, name, rate=rate, p=p, low=3500, fout=0.1)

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

    def crumbs(f, lufs, name, i=1, p=0.0, rate=1.0, low=0):
        ev(f, f"lib:oga/58_random_sound_effects/crunch_0{i}.mp3", 0, 0.3, lufs, name, rate=rate, p=p, low=low)

    # ---------------- s1 HOOK
    f = E["psst"]
    ev(f + 1, "mid:pop_1", 0, 0.4, -27, "PSST! the bubble pops in", at="peak", p=0.2)
    f = E["dog_whisper"]
    ev(f, "pal:PX33_dog_sniff", 0.19, 0.75, -24, "the dog snuffles his secret into his face", rate=1.15, fin=0.01, fout=0.1)
    ev(f + 16, "pal:PX23_dog_pant_soft", 0.30, 1.25, -30, "breathy dog whisper", p=-0.2, fin=0.08, fout=0.2)
    ev(f + 38, "pal:PX33_puppy_whimper", 0.66, 1.05, -32, "a tiny excited whine", rate=1.1, p=-0.15, low=5000)
    for i, d in enumerate((8, 22, 40, 56)):
        swish(d, -36, "soft tail swish", i, p=-0.4, rate=0.85)
    ev(E["hero_breath"], "pal:TF25_inhale", 0.03, 0.35, -32, "a small surprised breath", p=0.15, rate=1.2, fout=0.1)
    ev(E["hero_gasp"], "pal:TF25_gasp", 0, 0.4, -25, "he gasps", p=0.2, at="peak")
    ev(E["psst_gone"], "mid:pop_1", 0, 0.4, -33, "the bubble shrinks away", rate=1.5, at="peak")
    air(E["title_in"], -32, "ANIMALS? slams in", 1, rate=1.5, at="peak")
    f = E["jolt"]
    ev(f, "mid:fast_whoosh_0", 0.32, 0.8, -19, "he jolts back: the hook hit", rate=1.25, at="peak", high=150, p=0.25, keep=True)
    thump(f, -22.5, "the hit under it", 1, rate=1.15, low=900, at="peak", keep=True)
    cloth(f + 1, -24, "his hands fly up", 2, p=0.2)
    air(E["title_out"], -35, "the title leaves", 0, rate=1.6)
    # ---------------- s2 the jeweller's
    air(C["s2"], -30, "cut into the jeweller's", 2, rate=1.4, at="peak")
    f = E["necklace_glint"]
    ev(f, "pal:PX28_glass_tink", 0.05, 0.5, -25, "the diamonds glitter", rev=0.35)
    ev(f + 4, "pal:TF25_glass_tink", 0, 0.35, -29, "a second glint", rate=1.25, rev=0.35, p=0.2)
    ev(f + 7, "pal:TF25_fairy_chimes", 0.05, 0.6, -34, "a shimmer across the stones", rev=0.2, fout=0.3)
    ev(E["light_dip"], "pal:HA30_lights_click", 0.2, 0.4, -20, "the lights dip: a flicker click", at="peak")
    ev(E["thief"], "mid:fast_whoosh_0", 0.32, 0.8, -17, "the thief whips past, right to left", high=150, p=(0.7, -0.7), at="peak")
    ev(E["snatch"], "lib:oga/58_random_sound_effects/small_chain_rattle_01.mp3", 0.28, 0.65, -25, "the necklace is snatched", rate=1.2, fout=0.1)
    ev(E["lights_back"], "pal:PX22_light_switch", 0, 0.3, -25, "the lights pop back on", at="peak")
    ev(E["sparkles_fall"], "pal:TF25_fairy_chimes", 0.6, 1.5, -33, "a few sparkles fall over the empty print", rate=0.9, rev=0.3, fout=0.45)
    # ---------------- s3 the police wall
    air(E["pant_wall"] - 1, -30, "cut to the line-up", 0, rate=1.4, at="peak")
    for i, d in enumerate((0, 25, 47)):
        ev(E["pant_wall"] + d, "pal:PX23_dog_pant_soft", 1.2, 1.9, -33, "the dog pants, far too friendly", p=-0.45, fin=0.06, fout=0.15)
    for i, d in enumerate((0, 24, 51)):
        bub(E["bubbles_wall"] + d, -30 - 2 * i, "a bubble in the bowl", i, p=-0.2)
    for i, d in enumerate((0, 6, 13, 21)):
        crumbs(E["pigeon_munch"] + d, -33, "the last crumbs: beak clicks", 4, p=0.2, rate=1.35 + 0.08 * i, low=6000)
    cloth(E["cat_looks_away"], -31, "the cat turns her head away", 4, p=0.45, rate=0.8)
    blink(E["dog_blink"], -29, "dog blinks", 0, p=-0.45)
    bub(E["fish_blink"], -31, "fish blinks", 2, p=-0.15, rate=1.35)
    f = E["pigeon_blink"]
    ev(f, "pal:TF25_swallow", 0, 0.5, -30, "the pigeon gulps", p=0.2)
    coo(f + 2, -30, "a low coo", 3, p=0.2, rate=0.85)
    blink(E["cat_blink"], -29, "cat blinks", 2, p=0.45, rate=1.1)
    ev(E["dog_glance"], "pal:PX33_dog_sniff", 0.9, 1.25, -33, "the dog glances: a quick breath", p=-0.4, rate=1.2, fout=0.1)
    # ---------------- s4 the police call
    air(C["s4"], -31, "cut to the pavement", 1, rate=1.4, at="peak")
    f = E["phone_line"]
    ev(f, "pal:PX31_ringback", 0.05, 0.30, -29, "ring-back in the phone", high=300, low=3500, fout=0.03)
    ev(f + 7, "say:phone_pick", 0.05, 0.35, -27, "picked up: click", low=6000)
    for i, d in enumerate((0, 10, 20, 30, 40)):
        cloth(E["cop_waves"] + d, -34 + (i == 0) * 3, "the officer waves", i, p=0.4)
    ev(E["tape_flutter"], "pal:PX27_flag_flap", 0.1, 1.0, -36, "the police tape flutters", low=5000, p=0.25, fin=0.1, fout=0.3)
    ev(E["cop_murmur"], "pal:PX29_muffled_talk", 1.15, 1.9, -35, "the officer, small in the phone", high=500, low=2800, p=-0.1, fin=0.03, fout=0.1)
    cloth(E["hero_turns_back"], -31, "he slowly turns toward the officer", 1)
    # ---------------- s5-s6 the dog, "It was the mailman"
    cloth(E["knee_down"], -27, "he goes down on one knee: jeans", 0)
    thump(E["knee_touch"], -28, "the knee touches the pavement", 2, p=0.1, rate=1.2)
    ev(E["pen_touch"], "pal:PX38_pencil_tap_dry", 0, 0.3, -29, "the pen touches the pad", p=0.2)
    ev(E["dog_woof_1"], "an:dog_woof", 0.02, 0.40, -27, "a small low woof under his statement", rate=0.92, p=-0.1, rev=0.12)
    f = E["paw_points"]
    swish(f, -31, "the paw swings out to point", 0, p=-0.3, rate=0.9)
    cloth(f, -33, "fur", 4, p=-0.3, rate=0.85)
    tags(f + 2, -33, "tag swings", 3, p=-0.3)
    tags(E["dog_nod"], -31, "he nods: collar ring", 1, p=-0.2)
    tags(E["dog_nod"] + 11, -33, "nods again", 3, p=-0.2)
    # ---------------- s7 "Did you see him?"
    for i, d in enumerate((0, 10, 20)):
        ev(E["pen_taps"] + d, "pal:PX38_pencil_tap_dry", 0, 0.3, -30, "impatient pen tap", p=0.2, rate=1.0 + 0.04 * i)
    # ---------------- s8 "It's always the mailman"
    tags(E["look_one"], -29, "he checks one side", 2, p=-0.3)
    air(E["look_one"] + 1, -37, "quick head turn", 1, rate=1.8, p=-0.3)
    tags(E["look_two"], -30, "and the other", 0, p=0.25)
    air(E["look_two"] + 1, -37, "quick head turn", 1, rate=1.9, p=0.25)
    cloth(E["lean_in"], -31, "he leans in close: fur", 0, rate=0.85)
    ev(E["lean_in"] + 5, "pal:PX33_dog_sniff", 0.9, 1.55, -31, "conspiratorial nose breath", fin=0.05, fout=0.15)
    tags(E["slow_nod"], -31, "a slow wise nod", 1, rate=0.92)
    # ---------------- s9 the dog wants to help
    f = E["trot_in"]
    claws(f, -28, "he trots in, claws on the pavement", 0.05, 0.4)
    ev(f + 2, "lib:oga/58_random_sound_effects/small_chain_rattle_01.mp3", 1.0, 1.35, -28, "the leash swings in his teeth", rate=1.1)
    for i, d in enumerate((0, 6, 34, 40)):
        swish(E["tail_wags"] + d, -33, "tail going like mad", i, p=-0.35 + 0.3 * (i % 2), rate=1.25)
    f = E["dog_shake"]
    ev(f, "say:dog_shake2", 0.08, 0.7, -20, "he shakes himself: ears and fur", fout=0.2)
    tags(f + 2, -29, "the leash hook rattles", 0)
    tags(f + 10, -31, "and rattles", 2)
    ev(E["collar_glint"], "pal:PX28_glass_tink", 0.07, 0.3, -46, "very quiet: a glint under his fur", rate=1.3, rev=0.3, p=0.1)
    # ---------------- s10 partners: his steps land where the feet do
    for i, d in enumerate((0, 12, 27, 40)):
        step(E["walk"] + d, -28, "walking in step", i, p=0.25)
    claws(E["walk"] + 3, -31, "claws beside him", 0.05, 0.6, p=-0.25)
    claws(E["walk"] + 23, -32, "claws trot on", 0.6, 0.6, p=-0.25)
    for i, d in enumerate((1, 13, 28, 41)):
        tags(E["leash_steps"] + d, -33, "leash hook on the step", i, p=0.1)
    # ---------------- s11-s12 the dentist
    air(C["s11"], -32, "cut to the dentist's", 1, rate=1.4, at="peak")
    ev(E["dog_growl"], "pal:PX27_wolf_growl", 0.9, 2.1, -30, "a low suspicious growl", rate=1.2, high=120, low=3500, p=0.1, fin=0.08, fout=0.2)
    ev(E["notebook"], "say:page_turn", 0.18, 0.5, -31, "the notepad tilts: paper", p=-0.2)
    cloth(573, -27, "the mailman takes his cap off", 1, p=0.3)
    cloth(E["fingers"], -36, "he wiggles his fingers", 4, p=-0.15)
    ev(E["mumble"], "say:muffled", 1.12, 1.55, -29, "mmf: a mouth full of cotton", low=1800, fin=0.02, fout=0.08)
    f0, f1 = E["clock_runs"], E["clock_stops"]
    ev(f0, "pal:PX22_clock_winding", 1.45, 2.4, -26, "the clock hands race: whirr", rate=1.1, p=0.2, fin=0.05, fout=0.15)
    gaps = (6.0, 5.0, 4.0, 3.5, 3.0, 2.5, 2.0)
    f = float(f0)
    for i, g in enumerate((0.0,) + gaps):
        f += g * (f1 - f0 - 2) / sum(gaps)
        ev(f, "mid:clock_ticking_0", 0.04 + (i % 4), 0.2 + (i % 4), -25 - (i < 3), "tick, faster and faster", rate=1.0 + 0.04 * i, p=0.2, at="peak")
    ev(f1, "mid:ding_0", 0, 0.9, -24, "five o'clock: one clear ding", p=0.2, fout=0.5, at="peak")
    # ---------------- s13 the goldfish
    air(C["s13"], -32, "cut back to the jeweller's", 2, rate=1.4, at="peak")
    f = E["lean_to_tank"]
    cloth(f, -28, "he leans over the counter: sweater", 0)
    thump(f + 9, -33, "his hand on the velvet", 3, p=0.15, rate=1.4, low=900)
    tags(E["leash_clink"], -34, "the hanging leash clinks", 3, p=0.3)
    bub(E["bowl_bubbles"], -30, "a bubble", 2, p=-0.2)
    bub(E["bowl_bubbles"] + 22, -31, "a bubble", 0, p=-0.2)
    ev(E["nose_whine"], "pal:PX33_puppy_whimper2", 0.03, 0.34, -29, "a small nervous whine through the nose", rate=0.9, p=0.4, low=3500)
    # ---------------- s14 the fish, breathless
    f = E["fish_shimmy"]
    for i, d in enumerate((0, 14, 28)):
        ev(f + d, "pal:TF25_water_plop", 0, 0.3, -30, "she shimmies: little water swishes", rate=1.2 + 0.1 * i, p=0.2 * (-1) ** i)
    ev(f + 10, "pal:PX26_water_slosh", 0.1, 0.9, -30, "the water stirs as she gushes", fin=0.05, fout=0.25)
    bub(f + 21, -31, "bubbles of news", 1, p=0.2)
    ev(E["fish_leans"], "pal:PX26_water_slosh", 1.2, 1.7, -28, "she leans aside: a water swirl", p=0.2, fin=0.05, fout=0.15)
    bub(E["fish_forgets"], -23, "one single bubble pop: forgotten", 1, rate=1.25)
    # ---------------- s15 she swims round once
    f = E["fish_circle"]
    ev(f, "pal:PX26_water_slosh", 1.2, 2.2, -25, "she starts her round", p=(-0.45, -0.1), fin=0.12, fout=0.3)
    bub(f + 9, -29, "bubble", 0, p=-0.35)
    ev(E["behind_castle"], "pal:PX26_water_slosh", 2.4, 3.1, -28, "behind the castle: muffled swish", p=(0.1, 0.45), low=900, fin=0.1, fout=0.25)
    ev(E["dog_gulp_counter"], "mid:gulp_5", 0.3, 0.75, -27, "the dog behind the counter gulps", p=0.4, low=4000)
    ev(E["fish_stops"], "pal:TF25_water_plop", 0, 0.3, -31, "she settles at the glass", rate=0.8)
    # ---------------- s16 "Hi!"
    f = E["fish_hi"]
    ev(f, "stop:cup_splash", 0.08, 0.3, -22, "Hi!: a cheerful splash", at="peak")
    bub(f + 2, -23, "a bubble burst", 1, rate=1.2)
    bub(E["blank_stare"], -30, "blank stare: a slow bubble", 0, rate=0.8)
    bub(E["blank_stare"] + 7, -32, "another", 2, rate=0.75, p=0.2)
    ev(E["fish_wiggle"], "pal:PX26_water_slosh", 0.1, 0.55, -30, "a happy little wiggle", rate=1.25, fin=0.04, fout=0.12)
    # ---------------- s17 he sits down by the pigeon
    air(C["s17"], -32, "cut to the bench", 2, rate=1.3, at="peak")
    ev(E["pant_park"], "pal:PX23_dog_pant_soft", 8.9, 10.0, -33, "happy panting", p=-0.3, fin=0.1, fout=0.2)
    f = E["bench_sit"]
    ev(f, "pal:PX22_chair_wood", 2.47, 2.95, -27, "the bench creaks")
    thump(f, -28, "he sits: soft thump", 2, low=900)
    coo(E["coo_1"], -23, "a short coo", 2, p=0.2)
    # ---------------- s18-s20 bread
    f = E["wing_out_1"]
    ev(f, "stop:pigeons_flying", 1.16, 1.5, -26, "the wing snaps out, palm up", p=0.25, fout=0.12)
    air(f + 2, -32, "whoosh", 1, rate=1.7, p=0.2, at="peak")
    coo(E["coo_2"], -22, "coo: bread!", 0, p=0.2, rate=1.08)
    for i, k in enumerate(("peck_1", "peck_2")):
        ev(E[k], "pal:PX34_pipe_tock", 0, 0.12, -22, f"peck {i + 1}", rate=1.35, p=0.1 * i, at="peak", low=5000)
        crumbs(E[k] + 0.5, -27, "crust tears", i + 1, p=0.1, rate=1.2)
    ev(E["gulp_bread"], "pal:TF25_swallow", 0, 0.5, -28, "the pigeon gulps it", p=0.1, rate=1.15)
    f = E["wing_out_2"]
    ev(f, "stop:pigeons_flying", 1.5, 1.87, -25, "the wing again, heavier", rate=0.85, p=0.15, fout=0.12)
    coo(E["coo_fat"], -21, "a deeper, fatter coo", 4, rate=0.82)
    # ---------------- s21 the whole bag
    f = E["bag_up"]
    ev(f, "pal:PX30_grocery_bag", 0.56, 1.05, -26, "the paper bag swings up", fin=0.02, fout=0.1)
    f = E["avalanche"]
    ev(f, "pal:HA30_crumbs_bag", 0.95, 1.65, -20, "AVALANCHE of bread", rate=0.8, fout=0.2)
    ev(f + 2, "mid:whoosh_7", 0.25, 0.95, -30, "it pours down", rate=1.2, low=3000, high=150)
    for i, d in enumerate((3, 5, 7, 14, 18, 30, 36, 41)):
        thump(f + d, -23 - 0.5 * i, "a slice thuds down", i, p=0.35 * (-1) ** i, rate=1.2 + 0.07 * (i % 3), low=2200)
    for i, d in enumerate((4, 16, 33)):
        crumbs(f + d, -28, "crusts crunch", i + 3, p=0.3 * (-1) ** i, rate=0.9)
    for i, k in enumerate(("bonk_1", "bonk_2")):
        ev(E[k], "ten:impactWood_light_001", 0, 0.2, -23, "a slice bonks him on the head", rate=0.9 - 0.08 * i, low=2500, at="peak")
    ev(E["slaps"], "un:toon_slap2", 0, 0.3, -25, "a slice slaps down by the lens", p=-0.3, at="peak", low=6000)
    ev(E["slaps"] + 3, "un:toon_slap1", 0, 0.3, -28, "and another", p=0.3, at="peak", low=6000)
    f = E["bag_shake"]
    ev(f, "pal:PX30_grocery_bag", 0.9, 1.4, -28, "he shakes the empty bag", rate=1.15, fout=0.1)
    crumbs(f + 5, -33, "last crumbs", 4, rate=1.5, p=0.3)
    # ---------------- s22 "I wasn't even there" (music stops)
    ev(E["wing_shrug"], "an:pigeon_flap", 0.5, 0.95, -27, "both wings out: a shrug", rate=0.9, fout=0.15)
    ev(E["wings_fold"], "an:pigeon_flap", 0.05, 0.35, -32, "the wings fold back", rate=0.85, fout=0.12)
    ev(E["awkward_gulp"], "mid:gulp_3", 0.1, 0.45, -28, "awkward silence: one small gulp")
    # ---------------- s23-s24 "Told you"
    f = E["dog_pops_up"]
    air(f + 3, -27, "the dog's head pops up", 1, rate=1.4, at="peak")
    ev(f + 1, "pal:HA30_spring_boing", 0, 0.45, -32, "springy", rate=1.3, fout=0.15)
    tags(E["pop_jingle"], -28, "collar and leash ring", 0)
    ev(E["pant_told"], "pal:PX23_dog_pant_soft", 2.0, 3.0, -31, "happy panting", fin=0.06, fout=0.2)
    tags(E["nod_1"], -30, "nod: collar", 1)
    tags(E["nod_2"], -32, "nod: collar", 3)
    f = E["hero_side_eye"]
    cloth(f, -33, "the hero slowly turns", 5, rate=0.75)
    ev(f + 2, "pal:PX30_wood_creak_slow", 0.0, 0.4, -34, "a tiny slow creak", fout=0.1)
    # ---------------- s25 the bookshop window
    air(C["s25"], -30, "cut to the bookshop", 2, rate=1.1, at="peak")
    ev(E["dog_gulp"], "mid:gulp_5", 0.3, 0.75, -22, "the dog gulps", p=0.2)
    f = E["dog_steps_back"]
    claws(f, -29, "a step back", 0.05, 0.2, p=0.25)
    claws(f + 8, -30, "and another", 0.3, 0.2, p=0.3)
    # ---------------- s26-s27 she doesn't even look at you
    f = E["door_bell"]
    ev(f - 2, "say:floor_creak3", 0.2, 0.9, -31, "the shop door opens", rate=1.25, p=0.4, low=4000)
    ev(f, BELL, 0.02, 1.1, -25, "the door bell jingles as they come in", p=0.35, rev=0.2, fout=0.4)
    for i, d in enumerate((2, 24)):
        woodstep(E["steps_in"] + d, -30, "a step on the wooden floor", i + 1, p=0.35 - 0.1 * i)
    claws(E["steps_in"], -33, "claws on the boards", 0.3, 0.45, p=0.4)
    claws(E["steps_in"] + 17, -34, "claws", 0.9, 0.4, p=0.35)
    f = E["cat_turns"]
    cloth(f, -27, "she slowly turns her head away: fur", 0, p=-0.2, rate=0.85)
    swish(f + 6, -32, "her tail", 0, p=-0.3)
    # ---------------- s29-s30 "Who?" and the empty bowl
    cloth(E["hero_bends"], -32, "he bends closer", 4, p=-0.1)
    f = E["tail_stops"]
    for i, d in enumerate((-8, -4, 0)):
        thump(f + d, -29 - i, "far behind the tail thumps ... and stops dead", i + 1, p=0.45, rate=1.6)
    ev(E["eyes_down"], "toon:JU21_slide_down", 0, 0.65, -32, "soft comic slide down to the bowl", p=-0.2, low=4000, fout=0.15)
    # ---------------- s31-s33 the food
    ev(E["kibble"], "an:kibble_pour", 0.17, 1.0, -20, "kibble pours into the bowl", fin=0.02, fout=0.18)
    ev(E["kibble_last"], "an:kibble_pour", 4.74, 5.05, -27, "the last pieces click in")
    blink(E["eye_1"], -31, "her eyes: to you", 3, p=-0.2, rate=0.75)
    blink(E["eye_2"], -31, "back to the bowl", 0, p=-0.2, rate=0.75)
    air(C["s33"], -35, "cut: the grand serving", 2, rate=1.5, at="peak")
    f = E["bowl_down"]
    ev(f, "say:plate", 0.6, 1.2, -26, "the china bowl is set on the book: clink", at="peak", cap=-12)
    thump(f, -31, "the book takes the weight", 0, rate=1.5, low=900, at="peak")
    ev(E["pupils"], "pal:TF25_fairy_chimes", 0.55, 1.15, -31, "her pupils grow: a small sparkle", p=-0.2, rev=0.25, fout=0.3)
    # ---------------- s34-s35 she takes her time; behind him the dog leaves
    for i, d in enumerate((1, 15, 30)):
        claws(E["dog_creeps"] + d, -36, "behind: soft paws creep backwards", 0.05 + 0.3 * i, 0.25, p=0.5, low=4000)
    f = E["bite"]
    ev(f, "an:cat_eat_soft", 4.92, 5.3, -20, "she bites into it", at="peak")
    ev(f + 1, "pal:PX22_plate_down", 0, 0.3, -33, "the bowl clinks on the book", rate=1.4, at="peak")
    ev(E["chew_1"], "an:cat_eat_soft", 7.05, 7.6, -26, "chewing", fin=0.02, fout=0.1)
    f = E["chew_2"]
    ev(f, "an:cat_eat_soft", 6.02, 6.65, -28, "slow chewing, eyes nearly shut", p=-0.1, fout=0.15)
    ev(f + 36, "an:cat_eat_soft", 7.6, 7.95, -35, "in no hurry (after the clue)", p=-0.1)      # nothing covers the bell at 1629
    cloth(E["hero_waits"], -35, "he waits, cheek on his fist", 3, rate=0.8)
    # the clue: barely there, but there (accent bus: a word does not wipe it out)
    ev(E["door_far"], "pal:PX29_hinge_groan", 2.0, 2.45, -42, "behind: the door creaks a little wider", p=0.55, low=4500, fin=0.05, fout=0.15, keep=True)
    ev(E["bell_faint"], BELL, 0.02, 0.8, -41, "the door bell, one faint tinkle: the CLUE", p=0.55, low=6000, rev=0.4, fout=0.35, keep=True)
    f = E["dog_slips"]
    claws(f, -42, "paws slip out: on wood", 0.2, 0.3, p=0.55, low=4000, keep=True)
    claws(f + 10, -44, "then on stone, far", 0.9, 0.35, p=0.6, low=3000, rev=0.4, keep=True)
    # ---------------- s36 then she looks at you
    ev(E["cat_licks"], "pal:PX37_dog_lick", 0.06, 0.55, -25, "one lick of the chops", rate=1.45, fout=0.1)
    cloth(E["lids_lift"], -34, "her head comes round: fur", 4, p=-0.1, rate=0.7)
    # ---------------- s38 you turn around
    ev(E["gulp_end"], "mid:gulp_3", 0.1, 0.45, -29, "a small dry gulp")
    cloth(E["head_turns"], -28, "he slowly turns his head", 0, rate=0.7)
    # ---------------- s39 the dog is gone
    ev(E["bell_clear"], BELL, 0.02, 2.2, -18.5, "the door bell, clear, ringing away", p=0.25, rev=0.3, fout=1.0, cap=-6, keep=True)
    ev(E["door_swings"], "pal:PX29_hinge_groan", 1.75, 2.95, -24, "the door still swinging: hinge", p=0.4, low=5500, fin=0.03, fout=0.3, keep=True)
    ev(E["door_swings"] + 40, "pal:PX29_hinge_groan", 2.95, 3.65, -30, "the creak dies out", p=0.4, low=4000, rate=0.85, fin=0.08, fout=0.45, keep=True)
    ev(E["diamond"], "pal:PX28_glass_tink", 0.07, 0.4, -35, "one little stone glints by the door", rate=1.45, p=0.25, rev=0.4, keep=True)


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


BEDCUTS = ("s2", "s3", "s4", "s11", "s13", "s14", "s17", "s25", "s26", "s37")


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
    layer("pal:PX36_slurp_long", E["suction"], C["s13"], -45, "dental suction gurgle", low=4000, high=200, fin=4.0, fout=4.0)
    # the jeweller's with the aquarium: louder close to the bowl, thins out when she forgets
    layer("stop:hum", C["s13"], C["s17"], -46, "jeweller's hum", low=1800)
    layer("pal:PX28_bubbling", C["s13"], C["s14"], -39, "aquarium air pump bubbles", a=0.1, b=4.5, low=6000, fin=2.0, fout=2.0)
    layer("pal:PX28_bubbling", C["s14"], E["fish_forgets"], -35, "underwater bubbling, close", a=0.1, b=4.5, low=3500, fin=2.0, fout=5.0)
    layer("pal:PX28_bubbling", E["fish_forgets"], C["s16"], -48, "the water nearly still", a=0.1, b=4.5, low=2500, fin=8.0, fout=4.0)
    layer("pal:PX28_bubbling", C["s16"], C["s17"], -41, "aquarium bubbles", a=0.1, b=4.5, low=6000, fin=2.0, fout=2.0)
    # the park bench at dusk
    layer("pal:PX30_birds_yard", C["s17"], C["s25"], -43, "park: evening birds", a=0.3, b=15.5, low=6000)
    layer("pal:PX26_crickets", C["s17"], C["s25"], -46, "park: crickets", low=5500)
    layer("mid:night_ambience_city_3", C["s17"], C["s25"], -46, "the city beyond the park", a=2.0, b=30.0, low=2500)
    # the bookshop: clock, warm room tone, the cat
    layer("pal:PX22_amb_fridge", C["s26"], C["s37"], -46, "bookshop room tone", low=1800, fout=3.0)
    layer("pal:PX22_amb_fridge", C["s37"], TOTAL, -52, "the room drops away", low=1200, fin=3.0, fout=3.0)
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
ACC_DUCK = 7.5                                                    # the most an accent gives way to a word, dB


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
    s2 = acc + convolve_st(accwet, make_ir(1.1, 16))[:, :N] * 0.8
    s2 = shelf(hp(s2[:, :N], 45), 7000, -2.0) * dbg(SFX)
    b = beds()
    m = music()
    md = steady.flat(vo, m, WORDS, [c / 30 for c in MUSCUTS], lu=8.0, talk="music")
    bd = steady.flat(vo, b, WORDS, [C[k] / 30 for k in BEDCUTS], lu=15.0, talk="beds")
    md = protect(vo, md, bd, WORDS, room=7.0, floor=-7.0)        # only the few accents of a tune that would sit on a word (a handful of short trims)
    sd = protect(vo, s, md + bd, WORDS)
    sd = sd + protect(vo, s2, md + bd, WORDS, room=8.0, floor=-ACC_DUCK)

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
    else:
        lines += ["", "UNMATCHED: none"]
    lines += ["", "events with no one-shot of their own:"] + ["  " + q for q in SKIPPED]
    print("\n".join(head + lines))
    with open(os.path.join(AUD, "cues.txt"), "w", encoding="utf-8") as fh:
        fh.write("\n".join(head + lines) + "\n\nframe   time    level  effect\n" + "\n".join(f"{f:7.1f}  {f / 30:6.2f}s  {l:6.1f}  {n}" for f, n, l in sorted(CUES)) + "\n")


if __name__ == "__main__":
    main()
