# What If 17 "What if you had to un-rob a bank?": music + effects + mix. 2012 frames at 30 fps, no loop.
# Music = library tracks only (Generations/assets/music), laid by bars: 50s_mix_jazz1 (the heist theme and the last chord), 50s_ace_2 (the smug groove),
# theme_mix_discover (Grandma, the hug, the low note), toon_mix_holiday (the tidying waltz), toon_mix_smiling (the fight). Silence at "stuck", at the glass, at the cop.
# Effects = recordings only (assets/sfx_unrob, sfx_say, sfx_stop, sfx_mid, Kenney, Generations natural + sfx_library). Nothing generated.
#   python tools/audio/sound_unrob.py   -> videos/17-unrob-bank/audio/{music,sfx,mix}.wav, cues.txt (-14 LUFS, true peak <= -1.5 dBTP)
import json
import os
import re
import subprocess
import sys
import tempfile
import numpy as np
from scipy import signal
import sound_usb as U
from dsp import SR, ns, dbg, lp, hp, bp, ramp, fades, st, peq, shelf, place, make_ir, convolve_st, integrated, momentary, momentary_max, true_peak, write_wav

VID = os.path.join(U.ROOT, "videos", "17-unrob-bank")
AUD = os.path.join(VID, "audio")
TOTAL = 2012
N = ns(TOTAL / 30)
U.N = N
F = np.arange(N) / SR * 30                                        # video frame of every sample
GEN = os.path.join(os.path.dirname(U.ROOT), "Generations", "assets")
MUS = os.path.join(GEN, "music")
TS = open(os.path.join(U.ROOT, "app", "src", "videos", "unrob", "timeline.ts"), encoding="utf-8").read()
SHOTS = [(k, int(v)) for k, v in re.findall(r"(s\d+[ab]?): (\d+)", re.search(r"export const CUT = \{(.*?)\};", TS, re.S).group(1))] + [("end", TOTAL)]
WORDS = json.load(open(os.path.join(VID, "voice", "words.json"), encoding="utf-8"))["words"]

KEN = os.path.join(os.path.dirname(U.ROOT), "GlitchHistory", "assets", "sfx", "kenney")
LIB = os.path.join(GEN, "sfx_library")
PATHS = dict(un=(os.path.join(U.AS, "sfx_unrob"), "px_%s.mp3"), say=(os.path.join(U.AS, "sfx_say"), "px_%s.mp3"), stop=(os.path.join(U.AS, "sfx_stop"), "px_%s.mp3"),
             mid=(os.path.join(U.AS, "sfx_mid"), "px_%s.mp3"), pal=(os.path.join(GEN, "sfx", "natural"), "%s.mp3"), ki=(os.path.join(KEN, "impact-sounds"), "%s.ogg"),
             kr=(os.path.join(KEN, "rpg-audio"), "%s.ogg"), judy=(os.path.join(LIB, "judy"), "%s.mp3"), oga=(os.path.join(LIB, "oga"), "%s"))
CUES = U.CUES
hero, wet, hall = np.zeros((2, N)), np.zeros((2, N)), np.zeros((2, N))


def raw(key):
    d, n = key.split(":", 1)
    return st(U.load(os.path.join(PATHS[d][0], PATHS[d][1] % n)))


# ================================================================ EFFECTS
def ev(f, key, a, b, lufs, name, rate=1.0, p=0.0, rev=0.0, bank=None, low=0, high=0, fin=0.003, fout=0.04, at="start", cap=-9.0, back=False):
    """one recording (seconds a..b) at video frame f. at="peak": its loudest instant lands on f. bank = send into the marble hall. cap = sample peak ceiling, dBFS"""
    x = raw(key)[:, ns(a): ns(b) if b else None]
    if a == 0 and at == "start":
        x = U.trim(x)
    if rate != 1.0:
        x = signal.resample(x, int(x.shape[1] / rate), axis=1)
    if back:
        x = x[:, ::-1]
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
    inside = f < 76 or 700 <= f < 740 or 868 <= f < 926 or f >= 957
    b_ = (0.30 if inside else 0.0) if bank is None else bank
    if b_:
        place(hall, x, f0 / 30, b_)
    if rev:
        place(wet, x, f0 / 30, rev)
    CUES.append((round(float(f), 1), f"{name}  [{key} {a:.2f}-{b or 0:.2f}]", lufs))


def effects():
    CL = (("mid:cloth_rustle_0", 0.05, 0.6), ("kr:cloth1", 0, 0.5), ("mid:cloth_rustle_0", 0.7, 1.4), ("kr:cloth2", 0, 0.5), ("pal:PX22_cloth_grab", 0.45, 0.85), ("kr:cloth3", 0, 0.5), ("kr:cloth4", 0, 0.5))
    NO = (("pal:PX23_notes_grab", 0.12, 0.42), ("pal:PX23_notes_rustle", 0.5, 0.95), ("pal:PX23_notes_grab", 2.55, 2.95), ("pal:PX23_notes_rustle", 1.8, 2.15), ("pal:PX23_notes_grab", 4.75, 5.3),
          ("pal:PX23_notes_rustle", 6.8, 7.25), ("pal:PX23_notes_grab", 6.05, 6.5))
    GL = (("un:glass_stand", 0.36, 0.7), ("un:glass_walk", 0.36, 0.72), ("un:glass_stand", 0.7, 1.02), ("un:glass_steps", 4.05, 4.4), ("un:glass_walk", 1.08, 1.45), ("un:glass_stand", 2.1, 2.45),
          ("un:glass_steps", 9.05, 9.4), ("un:glass_stand", 4.5, 4.85), ("un:glass_walk", 3.05, 3.4), ("un:glass_steps", 10.95, 11.3), ("un:glass_stand", 7.38, 8.0))

    def cloth(f, lufs, name, i=0, p=0.0, rate=1.0, **k):
        ev(f, *CL[i % len(CL)], lufs, name, rate=rate, p=p, fin=0.012, fout=0.1, low=k.pop("low", 7000), **k)

    def notes(f, lufs, name, i=0, p=0.0, rate=1.0, **k):
        ev(f, *NO[i % len(NO)], lufs, name, rate=rate, p=p, fin=0.01, fout=0.08, low=k.pop("low", 7500), **k)

    def soft(f, lufs, name, i=0, p=0.0, rate=1.0, low=1800, **k):
        ev(f, f"ki:impactSoft_heavy_00{i % 5}", 0, 0.45, lufs, name, rate=rate, p=p, low=low, fout=0.12, **k)

    def step(f, lufs, name, i=0, p=0.0, rate=1.0, low=5000, **k):
        ev(f, f"ki:footstep_concrete_00{i % 5}", 0, 0.3, lufs, name, rate=rate, p=p, low=low, fout=0.08, **k)

    def stack(f, lufs, name, i=0, p=0.0, **k):
        """a bundle of notes set down on a metal shelf"""
        ev(f, "mid:paper_stack_drop_0", 0.05, 0.3, lufs, name, rate=1.0 + 0.08 * ((i * 2) % 3 - 1), p=p, low=6500, fout=0.1, **k)
        ev(f, f"kr:bookPlace{i % 3 + 1}", 0, 0.3, lufs - 3, name + " (weight)", p=p, rate=0.95 + 0.05 * (i % 3), fout=0.08)

    def crunch(f, lufs, name, i=0, p=0.0, **k):
        ev(f, *GL[i % len(GL)], lufs, name, p=p, low=8000, fin=0.01, fout=0.1, **k)

    def grunt(f, a, b, lufs, name, rate=1.0, **k):
        ev(f, "un:strain1", a, b, lufs, name, rate=rate, low=3800, fin=0.03, fout=0.12, **k)

    # ---------------- 1. HOOK: one bundle goes BACK on the shelf, with the fingertips (0-76)
    ev(0, "mid:whoosh_2", 0.5, 1.1, -30, "the title is there", high=200, fin=0.02, fout=0.2)
    notes(3, -27, "a bundle between his fingertips", 1)
    stack(27, -19, "the bundle touches the shelf", 0)
    ev(30, "say:floor_creak3", 0.2, 0.75, -26, "the shelf gives a small creak", rate=1.15, low=5000, fout=0.15)
    notes(33, -30, "a nudge", 3)
    ev(38, "ki:impactGeneric_light_001", 0, 0.2, -26, "nudged straight: tick", low=5000)
    cloth(43, -32, "his hands come away", 3)
    ev(50, "judy:human_cu_sigh", 0, 0.8, -31, "he breathes out, looks round", low=5000, fin=0.05, fout=0.25)

    # ---------------- 2. ten million on the coffee table (76-161). the fan swings every 16 frames
    ev(76, "say:bed_creak", 0, 0.6, -29, "the couch", low=3500, fout=0.2)
    for i, f in enumerate((79, 95, 111, 128, 144, 156)):
        notes(f, -26 - (i > 3), "the fan of notes", i, p=-0.25 + 0.1 * (i % 3))
    soft(115, -21, "$10,000,000 lands", 0)
    ev(115, "mid:paper_stack_drop_0", 0.05, 0.4, -24, "$10,000,000 (paper)", low=6500, fout=0.12)
    ev(118, "mid:cash_register_kaching_1", 0, 1.0, -31, "a small ka-ching", low=6000, fout=0.4)
    ev(121, "mid:man_laughing_4", 0.45, 1.75, -30, "he chuckles", low=4500, fin=0.03, fout=0.2)

    # ---------------- 3. nobody saw, nobody knows (161-232): looks left 164, right 184, leans back 206-224
    cloth(164, -29, "he looks left", 1, p=-0.3)
    cloth(185, -29, "he looks right", 3, p=0.3)
    cloth(205, -29, "he leans back", 0)
    ev(209, "say:bed_creak", 0, 0.7, -27, "the couch takes him", rate=0.85, low=3500, fout=0.2)
    ev(219, "stop:exhale_dramatic", 0.3, 1.25, -30, "a happy sigh", low=5000, fin=0.06, fout=0.25)
    soft(224, -30, "a pat on the cash", 2, rate=1.3)

    # ---------------- 4. the phone buzzes on the table among the bundles (buzz 245-268, 276-294, 299-303)
    ev(233, "mid:whoosh_7", 0.2, 0.9, -33, "down to the table", rate=0.9, high=200, fin=0.08, fout=0.25)
    for n, (a, b, s0) in enumerate(((245, 268, 2.12), (276, 294, 4.08), (299, 303.5, 2.12))):
        ev(a, "pal:PX22_phone_vibrate_table", s0, s0 + (b - a) / 30, -21, "phone buzzes on the wood", low=4500, fin=0.012, fout=0.03)
        ev(a, "pal:PX22_phone_vibrate_table", s0, s0 + (b - a) / 30, -26, "the table hums along", rate=0.5 if n < 2 else 1.0, low=500, fin=0.02, fout=0.05)
        if n < 2:
            for j in range(2):
                ev(a + 4 + 9 * j, f"ki:impactGeneric_light_00{j}", 0, 0.12, -34, "it rattles against a bundle", rate=1.2, low=4000)
    soft(247, -26, "he jumps", 3, rate=1.1)
    ev(248, "say:bed_creak", 0.0, 0.35, -28, "he jumps on the couch", rate=1.3, low=3500, fout=0.1)
    notes(270, -32, "a loose note slides", 1)
    ev(300, "say:phone_pick", 0.25, 0.6, -25, "he picks it up", low=6000)
    ev(302, "pal:PX23_screen_tap", 0, 0.2, -24, "answers", low=5000)

    # ---------------- 5. Grandma on the screen: everything through a phone speaker (303-388), then his face
    tel = dict(high=480, low=3100, fin=0.03, fout=0.15, bank=0)
    ev(305, "un:cry_soft", 1.45, 2.05, -30, "Grandma sobs (phone speaker)", rate=0.9, **tel)
    ev(327, "un:cry_adult2", 2.95, 3.75, -23, "Grandma sobs (phone speaker)", rate=0.86, **tel)
    ev(350, "un:cry_soft", 6.3, 7.3, -35, "a shaky breath under her words", rate=0.9, **tel)
    ev(386, "un:sniff", 0.35, 0.75, -26, "she sniffs", rate=0.9, high=500, low=3300, fin=0.02, fout=0.06, bank=0)
    ev(406, "un:cry_soft", 2.2, 3.2, -36, "small sobs from the phone in his hand", rate=0.9, high=800, low=2800, fin=0.03, fout=0.15, bank=0)
    ev(429, "un:cry_adult2", 3.8, 4.35, -30, "small sobs from the phone in his hand", rate=0.86, high=800, low=2800, fin=0.03, fout=0.15, bank=0)
    ev(419, "mid:cinematic_impact_2", 0.08, 1.4, -27, "his smile drops", low=220, fout=0.6)
    ev(421, "judy:cartoon_mcu_groan_tube_low_tone", 0, 0.4, -31, "the corners of his mouth sink", rate=0.8, low=2500, fout=0.12)
    ev(433, "mid:gulp_5", 0.3, 0.75, -23, "he gulps", at="peak", low=4000, fout=0.1)

    # ---------------- 6. the slow look at the bag (442-522)
    cloth(444, -32, "the phone comes down", 2)
    ev(453, "say:floor_creak3", 0.2, 1.15, -26, "his head turns, slowly", rate=0.72, low=3500, fout=0.2)
    ev(480, "mid:whoosh_7", 0.2, 1.1, -34, "the camera slides to the bag", rate=0.7, high=150, low=2500, fin=0.15, fout=0.35)
    for f, g in ((492, -25), (507, -24)):
        ev(f, "mid:heartbeat_1", 1.85, 2.5, g, "his heart", rate=1.15, low=700, fout=0.12)
    ev(497, "pal:PX23_notes_rustle", 3.25, 3.6, -30, "the envelope between the bundles", low=6000, fin=0.02, fout=0.1)

    # ---------------- 7. the hat, the bag (522-566), the bank at night (566-614)
    ev(532, "pal:PX27_zip_short", 0.1, 0.8, -24, "the bag zips shut", rate=1.3, low=5500, fin=0.03, fout=0.06)
    ev(523, "un:rope_stretch", 0.25, 0.6, -28, "the hat stretches", low=3000, fin=0.03, fout=0.08)
    cloth(525, -25, "the hat goes on", 4)
    soft(531, -24, "the hat snaps down", 1, rate=1.4)
    cloth(535, -30, "he leans to the bag", 5)
    ev(541, "kr:handleSmallLeather", 0, 0.4, -24, "he grabs the handles", low=5000)
    ev(545, "un:grunt_heavy", 0.08, 0.5, -28, "heavy", low=3000, fin=0.03, fout=0.1)
    ev(549, "kr:clothBelt", 0, 0.5, -28, "the straps take the weight", low=4000)
    notes(553, -30, "bundles slide inside", 5, low=4500)
    step(561, -27, "up and out", 1)
    ev(567, "pal:PX27_wind_whistle", 3.0, 5.0, -33, "a night gust", low=1400, fin=0.4, fout=0.6)
    cloth(587, -31, "he peeks from behind a column", 2, p=0.25)
    ev(603, "un:dog_far2", 1.05, 1.75, -30, "a dog far away", p=-0.5, low=2600, fin=0.02, fout=0.25, rev=0.4)
    ev(609, "say:lamp_swing", 0, 0.5, -34, "the sign creaks", low=4000, fout=0.15)

    # ---------------- 8. sneaking under the lamp (614-700)
    for i, f in enumerate((618, 634, 649.5, 665.5, 681.5, 697)):
        step(f, -24 - (i % 2), "sneaking: heel", i, p=-0.35 + 0.12 * i, rate=1.08, low=3800)
        ev(f + 3.5, f"ki:footstep_concrete_00{(i + 2) % 5}", 0, 0.2, -30, "sneaking: toe", rate=1.25, p=-0.35 + 0.12 * i, low=3000)
        cloth(f + 7, -30, "the huge bag sways against the wall", i, p=-0.3 + 0.12 * i, rate=0.85, low=3500)
    soft(628, -22, "3:00 AM lands", 2)
    ev(630, "mid:church_bell_0", 0, 2.2, -35, "a clock tower strikes, far", low=1600, fout=1.0, rev=0.4)
    ev(655, "un:dog_far1", 0.1, 0.85, -36, "the dog again", p=0.5, low=2200, fout=0.15, rev=0.3)
    # "Again.": from the dark hall, the same window goes up (700-740)
    cloth(705, -28, "his head comes up behind the glass", 2, low=4000)
    ev(725.5, "un:window_cr1", 0.22, 0.62, -22, "the window creaks up", low=5500, fin=0.02, fout=0.06)
    ev(727, "un:window_open", 0.28, 0.75, -23, "the sash slides", low=6000, fin=0.01, fout=0.1)
    ev(735, "ki:impactWood_medium_002", 0, 0.3, -22, "the sash knocks at the top", low=3500)

    # ---------------- 9. head first (740-789), stuck (789-868)
    ev(742, "ki:impactPlank_medium_001", 0, 0.25, -26, "hands on the sill", low=3000)
    cloth(745, -26, "he hauls himself in", 0)
    ev(752, "ki:footstep_concrete_003", 0, 0.2, -28, "a shoe on the wall outside", rate=0.9, low=3000)
    grunt(759, 0.25, 0.95, -28, "second push", rate=1.05)
    ev(762, "un:window_cr6", 3.1, 3.6, -29, "the frame creaks", low=4500, fin=0.02, fout=0.08)
    cloth(767, -27, "in he goes", 2)
    ev(778, "un:bag_drop", 0.45, 0.8, -18, "the bag jams under the sash", at="peak", low=4500, fout=0.15)
    ev(778, "ki:impactWood_heavy_001", 0, 0.35, -21, "the frame takes the hit", low=2500)
    ev(781, "ki:impactGlass_light_004", 0, 0.25, -30, "the pane rattles", low=5000)
    ev(793, "un:rope_stretch", 1.2, 1.75, -27, "the straps pull tight", low=4000, fin=0.03, fout=0.1)
    for i, f in enumerate((800, 812, 824.5, 837, 849.5)):
        cloth(f - 2, -26 - (i == 4), "his legs kick: trousers", i, p=0.2 * (-1) ** i, rate=1.1, low=5000)
        step(f + 1, -28, "his legs kick: a heel on the wall", i, p=0.2 * (-1) ** i, rate=0.95, low=3000)
    ev(806, "un:window_cr6", 0.3, 0.8, -28, "the frame creaks", low=4500, fin=0.02, fout=0.08)
    grunt(814, 1.4, 2.05, -23, "nngh!")
    ev(831, "un:window_cr6", 4.2, 4.8, -28, "the frame creaks", low=4500, fin=0.02, fout=0.08)
    grunt(854, 11.9, 12.4, -22, "a long push")
    cloth(861, -24, "one last kick", 0, rate=1.2)
    ev(864, "un:window_cr6", 1.0, 1.25, -25, "a creak, and nothing", low=5000, fin=0.02, fout=0.03)

    # ---------------- 10. stone face. Silence (868-926)
    ev(870, "pal:PX27_wind_whistle", 0.0, 1.6, -30, "wind through the gap", low=1500, fin=0.35, fout=0.6)
    ev(874, "un:window_cr3", 2.75, 3.15, -29, "the frame, slowly", rate=0.7, low=3500, fin=0.03, fout=0.1)
    ev(908, "un:window_cr6", 4.9, 5.35, -27, "one last creak", rate=0.8, low=4000, fin=0.02, fout=0.1)
    ev(913, "oga:58_random_sound_effects/tongue_click_01.mp3", 0, 0.12, -31, "he blinks", low=5000)
    ev(917, "stop:exhale_dramatic", 0.4, 1.1, -27, "he sighs through his nose", rate=1.25, low=4000, fin=0.05, fout=0.08)

    # ---------------- 11. the wiggle (926-957) and the fall (957-989)
    ev(927, "stop:squeak", 0.42, 1.1, -24, "wiggle: the frame squeaks", low=5000, fin=0.01, fout=0.05)
    for i, f in enumerate((928, 934.5, 941, 947.5, 954)):
        cloth(f, -25, "wiggle", i, p=0.25 * (-1) ** i, rate=1.2, low=5500)
        ev(f + 1, f"ki:footstep_concrete_00{i % 5}", 0, 0.18, -28, "legs", p=0.25 * (-1) ** i, low=3500)
    grunt(934, 2.35, 3.0, -26, "hnng", rate=1.1)
    ev(946, "stop:squeak", 0.42, 0.95, -23, "wiggle: faster", rate=1.2, low=5000, fout=0.05)
    grunt(948, 6.8, 7.5, -24, "nnNGH!", rate=1.15)
    ev(957, "pal:A_03_pop", 0, 0.2, -21, "pop: he is through", low=5000)
    ev(959, "judy:swooshes_cu_fly_by_short", 0, 0.45, -24, "down he goes", low=5000, fout=0.1)
    ev(968, "mid:body_fall_1", 0.3, 1.2, -15, "he hits the floor", low=5500, fout=0.3)
    soft(968, -17, "he hits the floor", 0, low=900)
    ev(970.5, "un:bag_drop", 1.45, 1.95, -18, "the bag lands on him", at="peak", low=4500, fout=0.2)
    ev(971, "stop:grunt2", 1.24, 1.65, -23, "oof", low=3500, fout=0.1)
    notes(974, -26, "bundles", 2)
    ev(978, "un:window_cr1", 1.74, 2.3, -26, "the window drops shut behind him", low=4000, fout=0.2)
    cloth(983, -28, "he gets up", 5)

    # ---------------- 12. the vault (989-1022): wheel, bolts, the heavy door; then the shelves (1022-1058)
    ev(988, "un:dial_clicks", 7.32, 8.05, -25, "the wheel spins", low=5000, rate=1.25, fout=0.05)
    ev(996, "un:vault_dep", 0.08, 0.6, -19, "the bolts slide", at="peak", low=5500, fout=0.12)
    ev(1004, "un:vault_big3", 0.6, 3.6, -18, "the heavy door swings", at="peak", low=4500, fin=0.1, fout=0.8, bank=0.4)
    ev(1005, "stop:metal_groan", 2.2, 3.0, -29, "hinges", low=2500, fin=0.05, fout=0.2)
    for i, f in enumerate((1026.5, 1035.5, 1044.5, 1053.5)):
        stack(f, -21 - (i % 2), "a bundle back on the shelf", i, p=-0.3 + 0.2 * i)
        notes(f + 4, -28, "the next bundle", i + 1, p=0.1)
    ev(1038, "ki:impactMetal_light_001", 0, 0.3, -33, "the shelf rings", low=4000)

    # ---------------- 13. one crooked bundle (1058-1097)
    notes(1063, -26, "a crooked bundle turns", 3, rate=0.9)
    notes(1070, -28, "a little more", 6, rate=0.85)
    ev(1076, "kr:bookPlace2", 0, 0.2, -28, "a little less", low=5000)
    ev(1082, "ki:impactGeneric_light_002", 0, 0.2, -20, "tick: perfectly straight", low=6500, bank=0.4)
    ev(1082, "pal:A_01_tap", 0, 0.12, -25, "tick (edge)", low=6500)

    # ---------------- 14. the mop on the marble (1097-1135)
    for i, (f, n) in enumerate(((1097, 0.24), (1104, 0.44), (1117, 0.44), (1130, 0.3))):
        a, b = (0.68, 8.62, 13.75, 6.8)[i], (2.25, 4.45, 5.02, 8.75)[i]
        ev(f, "un:mop_tile", a, a + n, -21, "the mop sweeps", p=0.35 * (-1) ** i, low=5500, fin=0.04, fout=0.08)
        ev(f, "un:mop_long", b, b + n, -27, "wet strands", p=0.35 * (-1) ** i, low=4500, fin=0.04, fout=0.08)
    ev(1113, "pal:PX22_sneaker_squeak", 3.05, 3.35, -30, "his shoe on the clean floor", low=4500)

    # ---------------- 15. tiptoe out (1135-1184)
    ev(1137, "ki:impactWood_medium_000", 0, 0.3, -25, "the mop leans on the counter", low=4000)
    for i, f in enumerate((1140, 1153, 1166, 1178.5)):
        step(f, -26, "tiptoe", i, p=0.3 - 0.15 * i, rate=1.3, low=4000)
        cloth(f + 5, -30, "the empty bag flaps", i, p=0.2 - 0.12 * i, low=5000)
    ev(1161, "say:floor_creak", 0.3, 0.7, -25, "a board creaks", low=4500, fout=0.05)
    ev(1173, "un:floor_creak", 0.05, 0.45, -28, "another one", low=4000, fin=0.02, fout=0.05)

    # ---------------- 16. he freezes (1184-1214). GLASS on 1218
    ev(1185, "ki:impactPlank_medium_002", 0, 0.25, -27, "a shoe on the sill", low=3000)
    cloth(1196, -30, "his head turns", 3)
    ev(1187, "mid:gasp_5", 0.3, 0.7, -31, "a held breath", low=4500, fout=0.1)
    g = dict(p=0.15, bank=0.35, cap=-5.0)
    ev(1218, "ki:impactGlass_heavy_002", 0, 0.5, -17, "GLASS: the hit", low=9000, fout=0.2, **g)
    ev(1218, "un:glass_break6", 0.085, 1.05, -13, "GLASS: the door bursts", low=9000, fout=0.3, fin=0.001, **g)
    ev(1218, "un:glass_break4", 1.21, 2.2, -16, "GLASS: the sheet comes down", low=9000, fout=0.3, fin=0.001, **g)
    soft(1218, -18, "GLASS: the frame", 2, low=900)
    ev(1225, "un:glass_break1", 0.35, 1.5, -20, "shards", low=8500, fin=0.02, fout=0.4, p=-0.2)
    ev(1229, "un:glass_break6", 1.17, 2.0, -21, "the second sheet", low=8500, fout=0.3, p=0.3)
    for i, f in enumerate((1232, 1235, 1237, 1240, 1243, 1247, 1252)):
        ev(f, f"ki:impactGlass_light_00{i % 5}", 0, 0.3, -27 - 0.7 * i, "a shard tinkles", p=(-0.5, 0.4, -0.1, 0.6, -0.4, 0.2, 0.5)[i], low=8000, rate=1.0 + 0.07 * (i % 3), fout=0.12)

    ev(1235.5, "oga:75_cc0_breaking_falling_hit_sfx/bfh1_rock_falling_02.ogg", 0, 0.9, -23, "the brick lands on the marble", low=5000, bank=0.35)

    # ---------------- 17. three masks walk in over the glass (1246-1302)
    for i, (f, who) in enumerate(((1250, 1), (1253.5, 0), (1258.5, 2), (1261.5, 1), (1269, 0), (1272.3, 1), (1284, 1), (1285.5, 2), (1295, 1), (1299, 2), (1300.5, 0))):
        q = (0.4, 0.0, -0.4)[who]
        crunch(f, -24 - (i % 3), "boots on glass", i, p=q)
        step(f, -28, "boots", i, p=q, rate=(0.75, 0.9, 0.8)[who], low=2500)
    ev(1256, "un:torch1", 0.08, 0.3, -24, "a flashlight clicks on", p=-0.4, low=7000)
    ev(1265, "un:torch3", 0.06, 0.3, -24, "a flashlight clicks on", p=0.05, low=7000)
    ev(1274, "un:torch4", 0.55, 0.9, -25, "a flashlight clicks on", p=0.4, low=7000)
    ev(1288, "un:backpack", 9.0, 9.35, -30, "their gear", p=-0.3, low=5000, fout=0.1)
    ev(1297, "ki:impactGlass_light_003", 0, 0.3, -32, "a kicked shard", p=0.6, low=8000)

    # ---------------- 18. they look at the vault (1302-1386)
    for i, f in enumerate((1304, 1309)):
        step(f, -29, "they stop", i, p=(-0.35, 0.35)[i], rate=0.85, low=3000)
    ev(1316, "judy:human_inhale_comedy", 0, 0.6, -28, "the first one breathes in", low=4500, fout=0.12)
    ev(1331, "mid:gasp_5", 0.3, 0.75, -23, "three of them gasp", p=-0.3, low=5000, fout=0.1)
    ev(1333, "judy:human_cu_gasp_long", 0, 0.9, -26, "three of them gasp", rate=0.85, p=0.35, low=4500, fin=0.02, fout=0.2)
    ev(1337, "un:wow_whoo", 0.05, 0.85, -25, "whoa", rate=0.85, low=3500, fin=0.04, fout=0.2)
    step(1352, -26, "the short one spins round", 1, rate=0.9, low=3000)
    cloth(1354, -28, "his arm shoots out at the shelves", 0)

    # ---------------- 19. NO! (1386-1447)
    ev(1388, "mid:boom_impact_4", 0.06, 1.2, -16, "NO!", low=2500, fout=0.4, bank=0.35)
    ev(1388, "mid:cinematic_impact_2", 0.08, 1.2, -18, "NO! (low)", low=180, fout=0.5)
    for i, f in enumerate((1396, 1399)):
        step(f, -28, "the masks jump", i, p=0.4 * (-1) ** i, rate=0.9)
    ev(1401, "oga:100_cc0_metal_and_wood_sfx/metal_falling_02.ogg", 0, 0.7, -25, "a flashlight hits the floor", p=0.4, low=6000, fout=0.2)
    ev(1413, "mid:fast_whoosh_0", 0.32, 0.8, -26, "his arm shoots out", high=200, low=6000, fout=0.12)
    ev(1418, "ki:impactWood_heavy_003", 0, 0.3, -20, "he grabs the mop", low=4000)
    ev(1418, "oga:58_random_sound_effects/hand_clap_01.mp3", 0, 0.12, -24, "his palm on the handle", low=5000)
    ev(1424, "judy:swooshes_cu_stick_small_swishes_x4", 0, 0.7, -21, "the mop swings up", low=6000, fout=0.1)
    ev(1431, "un:mop_long", 6.0, 6.3, -28, "wet strands whip", low=5000, fin=0.03, fout=0.08)
    ev(1440, "ki:footstep_concrete_002", 0, 0.25, -24, "he plants his foot", rate=0.8, low=3000)

    # ---------------- 20. he flies at them (1447-1492), the cloud (1492-1530)
    for i, f in enumerate((1450.5, 1460, 1469.5, 1479, 1488.5)):    # the drawn run: a sole every 9.45 frames
        step(f, -21, "he runs", i, rate=0.95, p=0.12 * (-1) ** i)
        ev(f + 3, f"ki:footstep_concrete_00{(i + 3) % 5}", 0, 0.15, -29, "he runs: the push-off", rate=1.25, p=0.12 * (-1) ** i, low=3500)
    for i, f in enumerate((1455, 1467, 1479)):
        ev(f, "judy:swooshes_cu_stick_small_swishes_x4", (0.9, 1.8, 2.7)[i], (1.5, 2.4, 3.3)[i], -23, "the mop whirls", p=0.4 * (-1) ** i, low=6000, fin=0.02, fout=0.1)
    cloth(1462, -29, "hoodie", 1)
    ev(1474, "judy:foley_cu_skids_concrete_gravel_pavement", 0.0, 0.5, -29, "the masks back away", p=0.4, low=4500, fout=0.1)
    ev(1483, "mid:whoosh_1", 0, 0.5, -23, "into the lens", high=150, low=6000, fin=0.05, fout=0.12)
    ev(1492, "say:poof_smoke", 0.22, 0.6, -18, "POOF", low=5500, fout=0.15)
    ev(1492, "say:thud", 0.27, 1.0, -21, "the pile-up", low=1500, fout=0.4)
    fight = [(1495, "un:toon_slap2", 0.04, 0.4, -19, "slap", -0.3, 1.0), (1498, "ki:impactPunch_medium_001", 0, 0.3, -20, "thump", 0.3, 1.0), (1500.5, "judy:toys_cu_single_squeak", 0, 0.3, -22, "squeak", -0.1, 1.0),
             (1503, "un:toon_punch", 0.55, 0.9, -18, "bap", 0.4, 1.0), (1506, "judy:cartoon_bonk_metal", 0, 0.7, -20, "bonk", -0.4, 1.0), (1508.5, "ki:impactPunch_medium_003", 0, 0.3, -21, "thump", 0.1, 1.1),
             (1511, "un:toon_slap1", 0.17, 0.55, -20, "slap", 0.35, 1.05), (1513.5, "un:punch1", 0.12, 0.34, -21, "swish-bap", -0.35, 1.0), (1515.5, "say:boing", 0.09, 0.55, -24, "boing", 0.0, 1.15),
             (1518, "un:toon_slap2", 0.04, 0.4, -20, "slap", -0.2, 1.15), (1520, "judy:toys_cu_single_squeak", 0, 0.3, -23, "squeak", 0.3, 1.2), (1522, "ki:impactWood_heavy_000", 0, 0.3, -20, "the mop handle", -0.3, 1.0),
             (1524, "un:toon_punch", 1.05, 1.4, -19, "bap", 0.2, 0.92), (1526.5, "ki:impactPunch_heavy_002", 0, 0.35, -20, "thump", -0.1, 0.9)]
    for f, k, a, b, l, nm, p, rt in fight:
        ev(f, k, a, b, l - 3, "cloud: " + nm, p=p, rate=rt, low=5500, fout=0.08, bank=0.2)
    ev(1500, "stop:grunt2", 1.24, 1.6, -27, "cloud: oof", p=0.4, rate=1.1, low=3500)
    ev(1512, "un:grunt1", 0.55, 1.0, -27, "cloud: ugh", p=-0.4, low=3500)
    ev(1521, "un:grunt_heavy", 0.08, 0.5, -27, "cloud: hey", p=0.2, rate=1.15, low=3500)
    for i, f in enumerate((1497, 1505, 1514, 1523)):
        cloth(f, -26, "cloud: scuffle", i, p=0.4 * (-1) ** i, rate=1.2)
    ev(1529, "mid:body_fall_3", 0.4, 1.0, -19, "three of them drop", low=4500, fout=0.2)

    # ---------------- 21. ten minutes later (1530-1606): tight rope, breathing
    soft(1530, -20, "10 MINUTES LATER lands", 1)
    ev(1535, "un:rope_knot14", 0.15, 0.75, -25, "the rope is pulled tight", low=5500, fin=0.02, fout=0.1)
    ev(1547, "un:rope_knot1", 0.25, 0.9, -26, "the knot", low=5500, fout=0.08)
    ev(1552, "ki:impactWood_medium_001", 0, 0.3, -24, "he leans on the mop", low=3500)
    ev(1555, "judy:human_cu_sigh", 0, 0.7, -27, "phew", rate=1.1, low=4500, fin=0.03, fout=0.15)
    ev(1558, "say:muffled", 1.12, 1.75, -28, "mmf!", p=-0.35, low=1800, fin=0.02, fout=0.1)
    cloth(1566, -29, "he wipes his forehead", 1)
    ev(1572, "un:rope_stretch", 1.3, 2.2, -28, "they pull at the rope", low=5000, fin=0.03, fout=0.15)
    ev(1581, "stop:pant_man", 0.05, 1.2, -32, "out of breath", p=0.3, low=4000, fin=0.05, fout=0.2)
    ev(1587, "say:muffled", 6.45, 7.0, -31, "mmf", p=0.35, low=1800, fin=0.02, fout=0.1)
    ev(1595, "un:rope_knot9", 0.4, 1.1, -26, "still tight", low=5000, fin=0.02, fout=0.1)
    ev(1604, "say:muffled", 8.85, 9.15, -28, "mmf", p=-0.35, low=1800, fin=0.02, fout=0.08)

    # ---------------- 22. the police (1606-1636), the hero (1636-1666)
    ev(1598, "mid:car_door_close_0", 0, 0.8, -28, "a car door outside", low=2500, fout=0.2, rev=0.3, bank=0)
    ev(1605, "mid:car_door_close_0", 0, 0.8, -26, "a second car door", rate=0.92, low=2500, fout=0.2, rev=0.3, bank=0)
    for i, (f, q) in enumerate(((1612.3, 0.3), (1616.3, -0.3), (1623.2, 0.3), (1627.2, -0.3), (1634, 0.3))):      # the drawn walk of the two
        ev(f, "un:boots_man", (3.3, 3.93, 0.18, 1.83, 10.93)[i], (3.55, 4.25, 0.45, 2.1, 11.2)[i], -23, "police boots", p=q, low=4500, rate=0.92)
        step(f, -28, "police boots (weight)", i, p=q, rate=0.75, low=1800)
    crunch(1612.3, -28, "on the glass", 3)
    crunch(1627.2, -29, "on the glass", 7)
    ev(1616, "oga:58_random_sound_effects/keys_02.mp3", 0, 0.5, -31, "keys on a belt", low=6000, p=0.3, fout=0.1)
    ev(1631, "un:police_radio", 13.2, 14.3, -30, "a police radio", high=500, low=2800, fin=0.02, fout=0.06, p=0.35)
    for i, f in enumerate((1648, 1657)):
        soft(f, -25 - i, "the officer pats his shoulder", 1, p=0.2, rate=1.2)
    ev(1637, "ki:impactWood_heavy_002", 0, 0.35, -22, "the mop planted like a flag", low=3500, bank=0.45)
    ev(1660, "un:sniff", 0.35, 0.75, -30, "a proud sniff", low=4500, fin=0.02, fout=0.05)

    # ---------------- 23. Grandma hugs him (1666-1752)
    soft(1670, -22, "she runs into him", 3, rate=1.1)
    cloth(1670, -23, "the hug", 0)
    ev(1672, "stop:grunt2", 1.24, 1.55, -29, "squeezed", rate=1.2, low=3000)
    for i, f in enumerate((1684, 1701, 1722, 1738)):
        cloth(f, -29, "knitted cardigan on a hoodie", (3, 5, 2, 1)[i], rate=0.85, low=4500)
    ev(1709, "un:cry_soft", 1.45, 1.95, -24, "a happy sob", low=4500, rate=0.92, fin=0.03, fout=0.1)
    ev(1729, "un:sniff", 0.35, 0.75, -31, "she sniffs", low=4500, fin=0.02, fout=0.05)
    ev(1745, "un:cry_adult2", 3.72, 4.4, -25, "a sob that is a laugh", rate=0.88, low=3800, fin=0.03, fout=0.15)

    # ---------------- 24. the pen (1752-1808) stops on 1784 (picture: STOP = "writing" - 8)
    ev(1753, "say:scribble", 0.02, 1.05, -23, "the pen writes", low=6500, high=250, fin=0.01, fout=0.01, bank=0.15)
    ev(1783.4, "kr:drawKnife1", 0, 0.05, -30, "the pen stops dead", low=5000, fout=0.02)
    ev(1784, "ki:impactGeneric_light_000", 0, 0.12, -23, "the tip stays on the paper", low=5000)

    # ---------------- 25. silence. The question (1808-1965)
    cloth(1826, -35, "his head comes up", 3, rate=0.8, low=3500)
    ev(1844, "un:police_radio", 2.1, 2.8, -42, "a radio outside", high=500, low=2000, fin=0.05, fout=0.1, p=0.5)
    ev(1883, "un:floor_creak", 0.05, 0.45, -26, "a sole creaks on the marble", rate=0.85, low=3800, fin=0.02, fout=0.08)
    ev(1892, "pal:PX22_pen_click", 0.05, 0.35, -28, "the pen clicks", low=6000)

    # ---------------- 26. the frozen smile (1936-2012)
    ev(1966, "un:rope_knot14", 1.0, 1.6, -29, "three tied heads turn: the rope creaks", p=-0.3, low=4500, fin=0.03, fout=0.12)
    ev(1994, "mid:gulp_5", 0.3, 0.75, -21, "GULP", at="peak", low=4000, fout=0.1, bank=0.35)


def looped(x, xf=1.0):
    k = ns(xf)
    u = np.sqrt(ramp(k))
    y = x[:, : x.shape[1] - k].copy()
    y[:, :k] = y[:, :k] * u + x[:, -k:] * u[::-1]
    return y


def beds():
    out = np.zeros((2, N))

    def layer(key, keys, name, a=0.2, b=None, low=0, high=0):
        x = raw(key)[:, ns(a): ns(b) if b else -ns(0.2)]
        x = lp(x, low) if low else x
        x = hp(x, high) if high else x
        x = looped(x, min(1.0, x.shape[1] / SR / 4))
        ref = integrated(x)
        y = np.tile(x, (1, N // x.shape[1] + 2))[:, :N]
        fr = [k[0] for k in keys]
        gl = np.array([0.0 if k[1] is None else dbg(k[1] - ref) for k in keys])
        out[:] += y * np.interp(F, fr, gl)[None]
        CUES.append((keys[0][0], f"bed: {name}  [{key}]", max(k[1] for k in keys if k[1] is not None)))

    # the empty bank at night: a low hum of the hall
    layer("stop:hum", [(0, -40), (74, -40), (77, None), (699, None), (702, -42), (738, -42), (742, None), (867, None), (870, -46), (924, -46), (927, None), (956, None), (959, -40), (1184, -40), (1190, -42), (1300, -40),
                       (1750, -41), (1808, -46), (1965, -46), (1990, -46), (2002, None)], "the empty hall hums", low=1500)
    # home at night
    layer("pal:PX22_amb_fridge", [(75, None), (78, -41), (300, -41), (304, -46), (386, -46), (390, -42), (562, -42), (567, None)], "quiet flat at night", low=3000)
    layer("pal:PX26_crickets", [(75, None), (79, -45), (560, -45), (567, None)], "crickets outside the window", low=5000)
    # the street
    layer("say:crickets", [(564, None), (568, -43), (698, -44), (702, -53), (738, -53), (742, -46), (864, -46), (872, -35), (924, -35), (928, -47), (955, -47), (959, None)], "crickets", low=5500)
    layer("stop:street", [(564, None), (568, -38), (698, -38), (702, None), (739, None), (743, -40), (866, -40), (870, None), (925, None), (928, -40), (955, -40), (959, None)], "the city far away", a=14.0, b=40.0, low=1200)
    layer("mid:neon_sign_buzz_0", [(612, None), (618, -36), (690, -37), (700, None)], "the street lamp hums", low=2500)
    layer("pal:PX27_amb_blizzard", [(564, None), (580, -44), (690, -44), (702, None), (740, None), (746, -44), (866, -42), (874, -37), (924, -37), (930, None), (1216, None), (1224, -40), (1246, -40), (1300, -44), (1640, -46), (1700, None)],
          "night air through the gap", a=3.0, low=1100)
    # sirens: far from 1586, they arrive, die away
    layer("un:siren_roof", [(1583, None), (1600, -35), (1612, -31), (1628, -31), (1640, -37), (1662, None)], "sirens come closer", a=3.5, b=16.0, low=2200)
    # red and blue light outside: a relay ticks, very far
    layer("pal:PX27_blinker", [(1636, None), (1650, -48), (1752, -48), (1800, -43), (1960, -43), (1985, -48), (1998, None)], "the police lights tick outside", low=2200, high=250)
    return hp(out, 35) * dbg(4.0)


# ================================================================ MUSIC
def mus(name):
    return st(U.load(os.path.join(MUS, name + ".mp3")))


def atempo(x, k):
    """time stretch without a pitch change (ffmpeg), for the 2.5 s hook only"""
    with tempfile.TemporaryDirectory() as d:
        a, b = os.path.join(d, "a.wav"), os.path.join(d, "b.wav")
        write_wav(a, x)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", a, "-af", f"atempo={k:.6f}", "-c:a", "pcm_s24le", b], check=True)
        return np.array(U.load(b))


MUSIC = float(os.environ.get("MUS", "-23.0"))                    # level of a theme while it plays, LUFS, before ducking and the final gain
MUSCUES = []


def music():
    out = np.zeros((2, N))

    def lay(x, f0, lufs, name, ride=(), fin=0.01, fout=0.03, ref=None):
        """x from frame f0; its integrated loudness is set to `lufs`; ride = [(frame, dB)] on top"""
        x = fades(x, fin, fout)
        x = x * dbg(lufs - integrated(x if ref is None else x[:, ns(ref[0]): ns(ref[1])]))
        i = ns(f0 / 30)
        n = min(x.shape[1], N - i)
        x = x[:, :n]
        if ride:
            x = x * dbg(np.interp(f0 + np.arange(n) / SR * 30, [r[0] for r in ride], [r[1] for r in ride]))[None]
        out[:, i:i + n] += x
        MUSCUES.append(f"{f0:7.1f}-{f0 + n / SR * 30:7.1f}  {name}")

    # tone: basses down, middles up, so the tunes are heard on a phone and stay out of the voice's chest
    jazz = shelf(peq(hp(mus("50s_mix_jazz1"), 45), 1100, 3.0, 0.7), 170, -5.0, "low")
    ace = shelf(peq(hp(mus("50s_ace_2"), 45), 1300, 3.0, 0.7), 180, -6.0, "low")
    disc = shelf(hp(mus("theme_mix_discover"), 45), 170, -2.0, "low")
    hol = shelf(peq(hp(mus("toon_mix_holiday"), 45), 1500, 3.0, 0.7), 190, -7.0, "low")
    smi = shelf(hp(mus("toon_mix_smiling"), 45), 6000, -2.0)

    def cut(x, a, b):
        return x[:, ns(a): ns(b)].copy()

    # 1. hook: the heist bass from the pick-up before bar 2 (beat 4), five beats = 76 frames (110 -> 118.4 bpm), with the track's own count-in clicks on every beat
    k = (8.740 - 6.013) / (76 / 30)
    h = atempo(cut(jazz, 6.000, 8.740), k)
    click = hp(cut(mus("50s_mix_jazz1"), 2.17, 2.30), 700)
    lay(h, 0, MUSIC - 1.0, "50s_mix_jazz1 6.00-8.74 s (tempo x%.3f): the heist bass" % k, fin=0.012, fout=0.03)
    for i in range(5):
        c = fades(click, 0.002, 0.05)
        c = c * dbg(-31 - momentary_max(np.pad(c, ((0, 0), (ns(0.2), ns(0.4))))))
        place(out, c, (i * 15.2 + 0.6) / 30)

    # 2. home: the smug groove, bars of 50s_ace_2 from its first melody bar; the phone kills it (a tape stop at 243-252)
    a0 = 4.030
    body = cut(ace, a0, a0 + (243 - 76) / 30 + 0.6)
    n1, n2 = ns((243 - 76) / 30), ns(10 / 30)
    pos = n1 + np.cumsum(np.linspace(1, 0.05, n2) ** 1.2)
    slow = np.stack([np.interp(pos, np.arange(body.shape[1]), body[c]) for c in range(2)]) * np.linspace(1, 0.25, n2)[None]
    lay(np.concatenate([body[:, :n1], slow], 1), 76, MUSIC - 1.0, "50s_ace_2 4.03-9.60 s: the smug groove, stopped by the phone", fin=0.004, fout=0.06)

    # 3. Grandma: the lonely string line that opens theme_mix_discover; its second note falls on the cut to his face (388)
    lay(cut(disc, 5.33, 11.0), 303, MUSIC - 1.0, "theme_mix_discover 5.33-11.0 s: Grandma cries", ride=[(303, -3), (330, 0), (410, 0), (440, -3), (473, -30)], fin=0.25, fout=0.3)

    # 4. back to the bank: one unbroken take of the heist theme, 8.736-19.64 s; its own full stop (the hit at 19.64 s) lands on "stuck" (867.5)
    f0 = 867.5 - (19.640 - 8.736) * 30
    lay(cut(jazz, 8.720, 20.25), f0 - 0.5, MUSIC, "50s_mix_jazz1 8.72-20.25 s: the break-in, its own stop at 'stuck'",
        ride=[(f0, -12), (560, -9), (575, -5), (606, -4), (700, -2), (740, 0.5), (790, 1.5), (830, 2.0), (860, 3.5), (870, 2), (880, -14), (886, -40)], fin=0.012, fout=0.2)
    for i in range(4):                                            # its count-in clicks once more, before the bass opens up
        c = fades(click, 0.002, 0.05)
        c = c * dbg(-34 - momentary_max(np.pad(c, ((0, 0), (ns(0.2), ns(0.4))))))
        place(out, c, (f0 + i * 16.364) / 30)

    # 5. the wiggle, the shelves, the mop: the opening of toon_mix_holiday, 20 notes, cut on a note when he hears something (1185)
    lay(cut(hol, 0.060, 8.700), 926, MUSIC, "toon_mix_holiday 0.06-8.70 s: the tidying waltz", ride=[(926, 0), (960, 0), (966, -3), (985, -1.5), (1100, 0.5), (1137, 0.5), (1180, 0.0)], fin=0.004, fout=0.05)

    # 6. the masks: the same heist bass, 0.8 speed (four semitones lower, darker); stops on a bar line, just before NO!
    d = signal.resample(cut(jazz, 13.727, 17.480), int(ns(17.480 - 13.727) / 0.8), axis=1)
    lay(lp(d, 2600), 1386 - d.shape[1] / SR * 30 + 0.5, MUSIC - 0.5, "50s_mix_jazz1 13.73-17.48 s at 0.8 speed: the masks", ride=[(1246, -4), (1300, -1), (1344, -2.0), (1386, -3.0)], fin=0.25, fout=0.04)

    # 7. the fight: toon_mix_smiling 45.6-53.6 s in one take; its cadence (49.87 s) is "ten minutes later" (1530), its light woodwinds (50.92 s) start when he has said it (1561)
    f0 = 1530 - (49.870 - 45.600) * 30
    lay(cut(smi, 45.600, 53.700), f0, MUSIC + 1.0, "toon_mix_smiling 45.60-53.70 s: the fight and the easy win",
        ride=[(1402, -2), (1440, 0), (1492, 0.5), (1528, 1.0), (1545, 0), (1556, 5), (1600, 5), (1622, 0), (1640, -24)], fin=0.006, fout=0.15, ref=(0.0, 4.2))

    # 8. a hero, Grandma: theme_mix_discover, B flat - C on the hug (1666) - F, home, on the cop (1751); gone when the pen stops
    f0 = 1666 - (74.470 - 73.45) * 30
    lay(cut(disc, 73.45, 79.30), f0, MUSIC, "theme_mix_discover 73.45-79.30 s: the hug (IV-V-I)", ride=[(1636, -3), (1668, 0), (1740, 0), (1754, 0), (1776, -5), (1783, -16), (1800, -40)], fin=0.5, fout=0.2)

    # 9. the question: one low note of the same track (the ring of its piano chord), barely there
    lay(lp(cut(disc, 13.90, 16.2), 500), 1893, MUSIC - 13.0, "theme_mix_discover 13.90-16.20 s: one low note under the question", fin=0.6, fout=0.5)

    # 10. the last two notes of the heist theme: ba-DUM, and its own ring to the last frame
    f0 = 1983 - (131.745 - 131.235) * 30
    x = cut(jazz, 131.235, 133.6)
    x = x[:, : N - ns(f0 / 30)]
    m = x.shape[1]
    x = x * np.interp(np.arange(m), [0, m - ns(0.42), m - ns(0.02), m], [1, 1, 0, 0])[None]
    lay(x, f0, MUSIC + 2.0, "50s_mix_jazz1 131.24-132.72 s: ba-DUM", fin=0.008, fout=0.02)
    return hp(out, 38)


# ================================================================ MIX
SFX = float(os.environ.get("SFX", "2.0"))                        # trim of all one-shot effects, dB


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


CEIL = float(os.environ.get("CEIL", "-1.9"))


def main():
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    os.makedirs(AUD, exist_ok=True)
    v = U.load(os.path.join(VID, "voice", "voice.wav")).mean(0)
    v = hp(np.pad(v, (0, max(0, N - len(v))))[:N], 75)
    v *= dbg(-15.0 - integrated(v))
    v = compress(level(v))
    v *= dbg(-15.0 - integrated(v))
    v = U.limiter(st(v), -3.5)[0]
    act = U.activity(v)

    effects()
    s = hero + convolve_st(wet, make_ir(1.2, 16)) * 0.8 + convolve_st(hall, make_ir(1.7, 21, hf=1.5)) * 0.8
    s = shelf(hp(s, 40), 6500, -2.5) * dbg(SFX)                   # no hiss, no bite
    b = beds()
    m = music()

    md, sd, bd = U.duck(m, act, 2.0, 4.0), U.duck(s, act, 1.5, 3.5), U.duck(b, act, 2.0, 2.0)
    sb = lambda x: bp(st(x), 300, 5000)
    db = lambda x: 10 * np.log10((x ** 2).mean() + 1e-12)
    vb = sb(v)
    # in every shot the music stays 11.5 dB and the effects 7.5 dB under the voice (speech band, only while he speaks)
    for x, room in ((md, 11.5), (sd, 7.5), (bd, 12.0)):
        q, xs, ys = sb(x), [], []
        for (_, i0), (_, j0) in zip(SHOTS, SHOTS[1:]):
            i, j = ns(i0 / 30), ns(j0 / 30)
            on = act[i:j] > 0.5
            c = min(0.0, db(vb[:, i:j][:, on]) - db(q[:, i:j][:, on]) - room) if on.any() else 0.0
            xs += [i0 + 2, j0 - 2]
            ys += [max(-7.0, c)] * 2
        x *= dbg(np.interp(F, xs, ys) * np.clip(act * 1.6, 0, 1))[None]
    # and on every word he stands at least 6.5 dB over everything else together; the glass may shout over "break", the boom over "NO!"
    spans = [(ns(w["start"]), max(ns(w["end"]), ns(w["start"] + 0.1)), 2.5 if abs(w["start"] * 30 - 1216) < 2 else 4.5 if abs(w["start"] * 30 - 1388) < 2 else 6.6) for w in WORDS]
    t = np.arange(N)
    for _ in range(2):
        q, g = sb(md + sd + bd), np.zeros(N)
        for i, j, room in spans:
            need = min(0.0, db(vb[:, i:j]) - db(q[:, i:j]) - room)
            if need < 0:
                g = np.minimum(g, np.interp(t, [i - ns(0.06), i, j, j + ns(0.12)], [0, need, need, 0], left=0, right=0))
        for x in (md, sd, bd):
            x *= dbg(g)[None]

    end = np.interp(F, [0, TOTAL - 9, TOTAL - 0.6, TOTAL], [1, 1, 0, 0])[None]      # the last 0.3 s go to zero
    parts = [q * end for q in (st(v), md, sd, bd)]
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
    vo, mo, so, be = (q * k * gl[None] for q in parts)
    write_wav(os.path.join(AUD, "music.wav"), mo)
    write_wav(os.path.join(AUD, "sfx.wav"), so + be)

    # ---------------- report
    n_ev = sum(1 for c in CUES if not c[1].startswith("bed"))
    fr = sorted(c[0] for c in CUES if not c[1].startswith("bed"))
    mom, last = 0, -99.0
    for f in fr:
        if f - last > 3:
            mom, last = mom + 1, f
    lu = integrated
    head = [f"mix {lu(y):.2f} LUFS, true peak {true_peak(y):.2f} dBTP, {y.shape[1]} samples = {y.shape[1] / SR * 30:.2f} frames, {n_ev} effects ({mom} moments), {len(CUES) - n_ev} beds",
            f"stems: voice {lu(vo):.1f} | music {lu(mo):.1f} | effects {lu(so):.1f} | beds {lu(be):.1f} | effects+beds {lu(so + be):.1f} LUFS"]
    lines = ["", "shot  frames       voice  music    sfx   beds | voice-music voice-sfx (speech band, while he speaks, dB) | voice-music LU | mix"]
    ob, mbb, vbb = sb(so + be), sb(mo), sb(vo)
    cl = lambda x: f"{x:6.1f}" if np.isfinite(x) and x > -62 else "     -"
    gap = lambda x: f"{x:.1f}" if x < 45 else "-"
    for (nm, i0), (_, j0) in zip(SHOTS, SHOTS[1:]):
        i, j = ns(i0 / 30), ns(j0 / 30)
        on = act[i:j] > 0.5
        rel = lambda x: db(vbb[:, i:j][:, on]) - db(x[:, i:j][:, on]) if on.any() else float("nan")
        lv, lm = lu(vo[:, i:j]), lu(mo[:, i:j])
        lines.append(f" {nm:<4} {i0:4d}-{j0:<4d}  {cl(lv)} {cl(lm)} {cl(lu(so[:, i:j]))} {cl(lu(be[:, i:j]))} | {gap(rel(mbb)):>8} {gap(rel(ob)):>9} | {gap(lv - lm) if lv > -40 else '-':>8} | {lu(y[:, i:j]):6.1f}")
    bg, ve, hot = sb(so + be + mo), sb(vo), []
    for w in WORDS:
        i, j = ns(w["start"]), min(N, ns(max(w["end"], w["start"] + 0.1)))
        hot.append((db(ve[:, i:j]) - db(bg[:, i:j]), w["w"], w["start"]))
    hot.sort()
    lines += ["", "words with the least room over everything else (speech band, dB): " + ", ".join(f"{w} {c:.1f} @f{t0 * 30:.0f}" for c, w, t0 in hot[:9])]
    # clicks: the largest sample steps of the music against its own neighbourhood; the end
    d = np.abs(np.diff(mo, axis=1)).max(0)
    w5 = ns(0.1)
    worst = []
    for q in MUSCUES:
        for f in map(float, re.findall(r"[\d.]+", q[:17])):
            i = min(max(ns(f / 30), w5), N - w5 - 1)
            worst.append((d[i - ns(0.01): i + ns(0.01)].max() / (np.percentile(d[i - w5: i + w5], 99) + 1e-6), f))
    worst.sort(reverse=True)
    lines.append("music joins, sample step over the 99th percentile around it: " + ", ".join(f"f{f:.0f} x{r:.1f}" for r, f in worst[:6]))
    lines.append(f"end: last 0.3 s {lu(np.pad(y[:, -ns(0.3):], ((0, 0), (ns(0.1), 0)))):.1f} LUFS, last 20 ms peak {20 * np.log10(np.abs(y[:, -ns(0.02):]).max() + 1e-9):.0f} dBFS; clipped samples: {int((np.abs(y) >= 0.999).sum())}")
    lines += ["", "music:"] + ["  " + q for q in MUSCUES]
    print("\n".join(head + lines))
    with open(os.path.join(AUD, "cues.txt"), "w", encoding="utf-8") as fh:
        fh.write("\n".join(head + lines) + "\n\nframe   time    level  effect\n" + "\n".join(f"{f:7.1f}  {f / 30:6.2f}s  {l:6.1f}  {n}" for f, n, l in sorted(CUES)) + "\n")


if __name__ == "__main__":
    main()
