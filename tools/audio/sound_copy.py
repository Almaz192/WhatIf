# What If 20 "Copy Yourself": palette + music + effects + beds + mix.
#   python tools/audio/sound_copy.py palette  ->  assets/sfx_copy/*.wav + SOURCES.txt (cut from recordings that are already on disk)
#   python tools/audio/sound_copy.py          ->  videos/20-copy-yourself/audio/{music,sfx,mix}.wav, cues.txt, stems/{voice,sfx,beds,music}.wav
# No absolute frames: W / CUT / TOTAL are exported from app/src/videos/copy/timeline.ts on every run.
# Effects = recordings only (no synthesis, no ElevenLabs). Music = library tracks (Generations/assets/music).
# Buses: sfx = one-shots (dipped in the speech band under each word), beds = places (one level per place, steady.flat),
# music = one level per track, no ducking. Same layout as sound_touch.py (video 19).
import contextlib
import io
import json
import os
import subprocess
import sys
import numpy as np
from scipy import signal
import sound_usb as U
from dsp import SR, ns, dbg, hp, lp, bp, peq, fades, ramp, st, make_ir, convolve_st, integrated, momentary_max, true_peak, write_wav

VID = os.path.join(U.ROOT, "videos", "20-copy-yourself")
AUD = os.path.join(VID, "audio")
APP = os.path.join(U.ROOT, "app")
STUDIO = os.path.dirname(U.ROOT)
GEN = os.path.join(STUDIO, "Generations")
PAL = os.path.join(U.AS, "sfx_copy")
TMP = os.environ.get("STUDIO_TMP") or os.path.join(STUDIO, "remotion-tmp")
sys.path.append(os.path.join(GEN, "tools", "audio"))
import steady                                                      # noqa: E402

FPS = 30

# ================================================================ PALETTE
# name, source, from s, to s, options. Sources: n: Generations/assets/sfx/natural, l: Generations/assets/sfx_library,
# w: WhatIf/assets. Options: rate (>1 = higher and shorter), rev, lp, hp, st (stereo bed, -8 dBFS)
ROOTS = dict(n=os.path.join(GEN, "assets", "sfx", "natural"), l=os.path.join(GEN, "assets", "sfx_library"), w=U.AS)
CL, CR = "l:oga/202_more_sound_effects/cloth_0", "l:oga/7_eating_crunches/crunch_"
LIB = "l:oga/54_casino_sound_effects_cards_dice_chips/chips_collide_"


def rows():
    r = []

    def add(name, src, a=0.0, b=None, **o):
        r.append((name, src, a, b, o))

    def cut(prefix, src, spans, **o):
        for i, (a, b) in enumerate(spans, 1):
            add(f"{prefix}_{i}", src, a, b, **o)

    def each(prefix, srcs, **o):
        for i, s in enumerate(srcs, 1):
            add(f"{prefix}_{i}", s, **o)

    # ---- copier
    add("scan_pass_1", "n:PX30_servo_long", rate=0.8, lp=8000)
    add("scan_pass_2", "l:judy/motors_cu_servo_motor_bed_lower", 0.0, 1.8)
    each("eject", ["l:judy/motors_cu_enmotion_automatic_paper_towel_dispenser", "l:judy/machines_cu_uspo_register_receipt_printout",
                   "l:judy/machines_cu_cvs_register_reciept_printout"])
    cut("eject_short", "l:judy/motors_cu_enmotion_automatic_paper_towel_dispenser", [(0.0, 0.36), (0.5, 0.86), (1.0, 1.36), (1.5, 1.9)])
    add("print_1", "n:PB19_receipt_printer", 0.35, 2.95)
    add("print_ticks_1", "n:PX29_hard_drive", 0.0, 1.4)
    add("copier_click_1", "n:PX37_switch_toggle", 0.2, 0.5)
    add("copier_click_2", "l:oga/10_clicks_and_switches/click_3")
    add("copier_click_3", "l:oga/10_clicks_and_switches/click_7")
    add("copier_click_4", "n:PX22_cassette_button")
    add("glass_squeak_1", "n:TF25_glass_squeak_a")
    add("glass_squeak_2", "n:TF25_glass_squeak_b")
    # ---- paper comes alive
    add("flap_1", "n:TF25_box_flap")
    add("flap_2", "n:PX34_mail_flap")
    add("flap_3", "l:judy/paper_cu_clap_like")
    add("flap_4", "l:judy/paper_paper_01")
    add("flap_5", "n:HA30_paper_fly")
    add("flap_6", "n:PX30_duster_flutter", 0.0, 0.7)
    add("rustle_1", "n:HR29_paper_rustle")
    add("rustle_2", "w:sfx_ten/paper_rustle.mp3", 0.2, 1.1)
    add("rustle_3", "l:judy/paper_cu_paper_02")
    add("inflate_1", "n:HA30v_balloon_deflate", 0.0, 0.55, rev=1, rate=1.25, lp=5000)
    add("inflate_2", "n:HA30v_balloon_deflate", 0.55, 1.0, rev=1, rate=1.35, lp=5000)
    add("pop_1", "n:TF25_chpok")
    add("pop_2", "n:TF25_chpok_b")
    add("pop_3", "w:sfx_mid/px_pop_1.mp3", 0.1, 0.5)
    add("pop_4", "w:sfx_mid/px_pop_7.mp3", 0.06, 0.45)
    add("pop_5", "n:PX39_bubble_pop")
    add("pop_6", "l:oga/3_pop_sounds/pop2")
    add("whump_1", "n:PX30_pillow_pop")
    # ---- cloth
    each("cloth", [f"{CL}{i}" for i in (1, 2, 3, 4, 5, 6, 7)])
    add("sleeve_quick_1", "n:HA30_cloth_quick")
    add("sleeve_quick_2", "n:HA30_cloth_move")
    cut("scratch", "n:PX22_cloth_grab", [(2.28, 2.55), (2.55, 2.85), (2.9, 3.2), (7.38, 7.65)], rate=1.25, hp=350)
    add("cloth_grab_1", "n:PX22_cloth_grab", 0.35, 1.0)
    add("sleeve_slow_1", f"{CL}3", 0.1, 1.65, rate=0.68, hp=140)
    add("sleeve_slow_2", f"{CL}2", 0.1, 1.45, rate=0.7, hp=140)
    add("sleeve_slow_3", "n:PX22_cloth_grab", 2.25, 3.3, rate=0.72, hp=140)
    add("fabric_strain_1", "n:PX29_leather_stretch", 0.4, 1.6, rate=1.15, hp=300, lp=6000)
    add("blanket_1", "n:PB19_blanket_movement", 0.6, 2.1)
    add("blanket_2", "n:PB19_blanket_movement", 3.75, 4.7)
    add("blanket_3", "n:PB19_blanket_movement", 18.0, 19.0)
    # ---- steps, doors, street, bus, bed
    cut("step_tile", "w:sfx_touch/step_tile_1.wav", [(0, None)])
    for i in range(2, 9):
        add(f"step_tile_{i}", f"w:sfx_touch/step_tile_{i}.wav")
    for i in range(1, 7):
        add(f"step_man_{i}", f"w:sfx_touch/step_man_{i}.wav")
    cut("step_sock", "n:PX30_socks_steps", [(0.0, 0.34), (0.4, 0.74), (0.8, 1.14), (1.2, 1.54), (1.6, 2.0)])
    add("floor_creak_1", "n:PX29_floor_creak_a")
    add("floor_creak_2", "n:PX29_floor_creak_b")
    add("bus_door_1", "n:PX27_bus_door", 5.1, 6.3)
    add("bus_door_2", "w:sfx_rewind/px_busdoor2.mp3")
    add("bus_go_1", "w:sfx_luck/bus_pull_away.mp3", 0.0, 3.0)
    add("backpack_1", "w:sfx_unrob/px_backpack.mp3", 0.0, 1.0)
    add("bed_flop_1", "n:PX30_couch_flop")
    add("bed_spring_1", "n:PX29_bed_spring", 0.0, 1.5)
    add("bed_creak_1", "n:TF25_bed_creak")
    add("bed_creak_2", "n:PX29_bed_creak")
    add("pillow_1", "n:PX30_pillow_put")
    add("pillow_2", "n:PX29_pillow_poof")
    add("front_door_open_1", "n:PX30_front_door_open")
    add("front_door_close_1", "n:HA30_front_door_close")
    add("door_handle_1", "w:sfx_touch/door_handle_1.wav")
    add("door_creak_1", "w:sfx_touch/door_creak.wav")
    add("car_door_1", "n:PX30_car_door_modern")
    add("car_door_2", "w:sfx_mid/px_car_door_close_0.mp3")
    add("whoop_1", "w:sfx_ten/police_whoop_siren.mp3", 0.28, 1.25, lp=3500)
    add("radio_1", "n:PX35_radio_short", 0.0, 0.55, hp=600, lp=3200)
    add("radio_2", "n:PX35_radio_short", 3.0, 3.4, hp=600, lp=3200)
    add("blink_tick_1", "n:PX27_blinker", 4.15, 4.42)
    add("blink_tock_1", "n:PX27_blinker", 5.93, 6.2)
    # ---- pencil, paper work, pen
    for i in range(1, 5):
        add(f"pencil_{i}", f"w:sfx_touch/pencil_write_{i}.wav")
    add("scribble_1", "w:sfx_touch/scribble_1.wav")
    add("scribble_2", "w:sfx_touch/scribble_2.wav")
    add("pen_click_1", "n:PX22_pen_click")
    add("clipboard_1", "n:PX22_clipboard")
    add("page_flip_1", "w:sfx_touch/page_flip_1.wav")
    add("page_flip_2", "w:sfx_touch/page_flip_4.wav")
    for i in range(1, 5):
        add(f"pen_tap_{i}", f"w:sfx_touch/tap_finger_{i}.wav")
    add("gamepad_1", "n:PX23_pad_mash", 0.0, 1.3)
    add("gamepad_2", "n:PX23_pad_clicks", 0.0, 1.2)
    add("steam_1", "n:HA30v_steam_release", 0.0, 1.2)
    # ---- dishes and water
    for i in range(1, 6):
        add(f"plate_{i}", f"w:sfx_touch/plate_clink_{i}.wav")
    add("plate_stack_1", "w:sfx_touch/plate_stack_1.wav")
    add("plate_stack_2", "w:sfx_touch/plate_stack_2.wav")
    cut("dishes", "n:PB19_dishes_clink", [(2.3, 3.1), (7.8, 8.45), (14.25, 14.75)])
    add("slosh_1", "n:PX26_water_slosh", 0.0, 1.0)
    add("slosh_2", "n:PX26_water_slosh", 1.6, 2.6)
    add("bubble_1", "l:oga/bubble_sound_effects/bubbles_single1")
    add("bubble_2", "l:oga/bubble_sound_effects/bubbles_single2")
    # ---- grandma
    cut("needle", "l:judy/musical_cu_musical_spoons_fast_clacking_looped", [(0.115, 0.20), (0.335, 0.42), (0.545, 0.63), (0.935, 1.01), (1.135, 1.22)], rate=1.2, hp=1800, lp=9000)
    add("yarn_1", f"{CL}4")
    add("hum_woman_1", "n:PX29_question_mm", lp=3000)
    add("chuckle_woman_1", "n:PX29_woman_chuckle", lp=3500)
    add("frame_knock_1", "n:PX29_tap_wood", 0.0, 0.6)
    add("frame_knock_2", "n:PX38_desk_knock", 0.0, 0.7)
    add("hammer_1", "l:oga/100_cc0_metal_and_wood_sfx/hammer_02")
    add("hammer_2", "l:oga/100_cc0_metal_and_wood_sfx/hammer_03")
    add("swish_1", "w:sfx_touch/whoosh_swish_1.wav")
    add("swish_2", "w:sfx_touch/whoosh_swish_2.wav")
    add("swish_3", "w:sfx_touch/whoosh_swish_3.wav")
    add("swish_4", "w:sfx_touch/whoosh_swish_4.wav")
    add("whoosh_1", "w:sfx_touch/whoosh_1.wav")
    add("whoosh_2", "w:sfx_touch/whoosh_4.wav")
    add("basket_1", "n:PX26_box_fumble", 0.0, 0.8)
    # ---- bathroom, teeth
    cut("brush", "n:TF25_brush", [(0.17, 0.35), (0.40, 0.59), (0.63, 0.74), (0.75, 0.87)], hp=1200)
    add("brush_5", "n:TF25_brush", 0.17, 0.35, rate=0.9, hp=1200)
    add("brush_6", "n:TF25_brush", 0.40, 0.59, rate=0.9, hp=1200)
    add("brush_fast_1", "n:TF25_brush")
    add("spit_1", "n:PX39_spit")
    add("tooth_tick_1", "n:TF25_tooth_tick")
    add("tooth_click_1", "n:TF25_teeth_click")
    add("lolly_suck_1", "w:sfx_stop/px_slurp.mp3", 0.38, 1.15)
    add("lolly_pop_1", "n:PX30_suction_pop")
    add("ow_gasp_1", "n:TF25_gasp_kid_a")
    add("ow_gasp_2", "n:TF25_gasp_kid_b")
    add("ow_grunt_1", "w:sfx_unrob/px_grunt1.mp3", 0.55, 1.2, rate=1.3)
    add("heart_1", "n:HR29_heart_single")
    add("slap_1", "n:PX38_palm_hit", 1.08, 1.4, lp=4500)
    add("slap_2", "n:PX38_table_hits", 0.0, 0.45, lp=3500)
    add("slap_3", "n:PX39_rubber_slap", lp=3000)
    # ---- living room
    add("scold_1", "w:sfx_stop/px_muffled_talk.mp3", 1.12, 2.75, rev=1, rate=1.3, hp=260, lp=800)          # backwards: no words at all
    add("scold_2", "w:sfx_stop/px_muffled_talk.mp3", 12.15, 13.95, rev=1, rate=1.3, hp=260, lp=800)
    add("shards_1", "w:sfx_unrob/px_glass_steps.mp3", 1.25, 1.98)
    add("shards_2", "w:sfx_unrob/px_glass_steps.mp3", 3.63, 4.5)
    add("ball_1", "n:PX39_ball_one", rate=1.2, lp=2500)
    # ---- candy
    add("lever_1", "n:PB19_toaster_lever", 0.12, 0.6)
    add("lever_2", "n:PX28_ratchet", 0.2, 0.9, rate=0.8)
    add("candy_pour_1", "n:PX34_beans_pour")
    add("candy_pour_2", "n:PX34_pasta_pour")
    add("candy_pour_3", "n:PX30_popcorn_scatter_b", hp=500)
    add("candy_pour_4", "n:PX30_popcorn_scatter")
    add("candy_drop_1", "n:PX34_marble_bounce")
    each("candy_tick", [f"{LIB}{i}" for i in (1, 2, 3, 4)])
    add("sack_1", "n:PX30_bags_rustle", 0.0, 1.0)
    add("sack_2", "n:PX30_bags_rustle", 1.2, 2.2)
    add("flashlight_1", "n:PX29_flashlight_click")
    add("flashlight_2", "w:sfx_unrob/px_torch1.mp3")
    add("wrapper_1", "n:PX22_wrapper", 0.0, 1.0)
    each("crunch", [f"{CR}{i}" for i in (1, 3, 4, 5, 7)])
    for i in range(1, 4):
        add(f"chew_{i}", f"w:sfx_touch/chew_{i}.wav")
    # ---- class
    add("kids_laugh_1", "n:PX31_class_laugh1", 0.0, 3.1, lp=6000)
    add("kids_laugh_2", "n:PX31_class_laugh2", 0.0, 1.6, lp=6000)
    add("photo_1", "l:judy/paper_cu_card")
    add("hat_1", "n:PX30_pillow_put", 0.1, 0.45, rate=1.3)
    # ---- chairs, switch, night
    for i in range(1, 5):
        add(f"chair_creak_{i}", f"w:sfx_touch/chair_creak_{i}.wav")
    add("chair_creak_5", "n:PX30_seat_squeak", 1.0, 1.68)
    add("chair_creak_6", "n:PX22_chair_wood", 2.25, 3.35)
    add("chair_move_1", "w:sfx_touch/chair_move_1.wav")
    add("chair_scrape_1", "w:sfx_touch/chair_scrape_1.wav")
    add("switch_1", "n:PX22_light_switch")
    add("lamp_on_1", "n:HA30_lights_click")
    add("magnet_1", "n:PX31_magnet")
    add("magnet_2", "n:PX31_magnet", rate=0.85)
    add("cup_1", "w:sfx_touch/cup_saucer.wav")
    add("clap_1", "n:PX26_hand_clap", 0.0, 0.5, lp=3500)
    add("chest_1", "n:PX30_body_thud", 0.0, 0.5, rate=1.25, lp=2500)
    add("chest_2", "n:PX29_pillow_punch", 0.0, 0.5, lp=2500)
    add("glasses_1", "n:PX26_glasses")
    add("glasses_2", "w:sfx_ten/glasses_fold.mp3")
    add("table_knock_1", "w:sfx_touch/tap_cover_2.wav")
    # ---- breath, throat, finale
    add("gulp_1", "n:TF25_swallow")
    add("gulp_2", "n:PX30_gulp_held")
    add("sigh_1", "n:TF25_sigh")
    add("sigh_2", "w:sfx_touch/sigh_short.wav")
    add("sigh_relief_1", "w:sfx_touch/sigh_relief.wav")
    add("breath_in_1", "n:PX22_breath_in")
    add("breath_slow_1", "n:PX29_breath_slow", 0.3, 2.6)
    add("exhale_1", "w:sfx_touch/exhale_2.wav")
    add("hit_sub_1", "n:HR29_hit_sub_boom", lp=900)
    add("hit_body_1", "w:sfx_touch/hit_fist_low.wav", lp=1200)
    add("hit_wood_1", "w:sfx_touch/hit_door_boom.wav", lp=800)
    add("postcard_slide_1", "l:judy/paper_paper_slow", rate=0.86, hp=250)
    add("postcard_fall_1", "l:judy/paper_paper_slow", 0.34, 0.66, rate=0.86, hp=250)
    add("drip_1", "w:sfx_stop/px_drip.mp3", 0.0, 0.5)
    add("drip_2", "n:PX29_drip", 0.0, 0.5, rate=1.15)
    add("shush_1", "w:sfx_sleep/shush_baby.mp3", 0.25, 0.95, hp=800, lp=7000)
    add("giggle_1", "n:PX30v_boy_giggle", 0.2, 1.45, rate=0.95, lp=3000)
    add("postcard_slide_2", "l:judy/games_card_swipe_from_other_hand_01", rate=0.6)
    add("accent_scratch_1", "n:PX30_record_scratch")
    add("accent_slide_1", "l:judy/cartoon_cu_slide_down_02")
    # ---- beds (stereo)
    b = dict(st=1, b=13.0)                                         # 13 s of each place is enough for a loop and keeps git small
    add("amb_birds_room", "w:sfx_touch/amb_room_birds.wav", **b)
    add("amb_birds_street", "w:sfx_last/city_morning_birds_loop.mp3", **b)
    add("amb_copier_hum", "n:PX36_printer_motors", lp=2500, **b)
    add("amb_copier_fan", "n:PX36_printer_fan", lp=4000, **b)
    add("amb_bus_idle", "w:sfx_rewind/px_busidle1.mp3", **b)
    add("amb_kitchen_day", "n:PX30_kitchen_day", **b)
    add("amb_tap_water", "n:PX30v_tap_running", lp=6000, **b)
    add("amb_room_tone", "n:PX30_room_2026", **b)
    add("amb_clock", "n:PX29_clock_tick", **b)
    add("amb_drips", "n:PX27_drips", **b)
    add("amb_shop", "n:PX22_amb_mall", lp=1800, **b)
    add("amb_class", "n:PX26_amb_assembly", lp=1800, **b)
    add("amb_street_day", "w:sfx_ten/city_traffic_loop.mp3", lp=3500, **b)
    add("amb_car_inside", "n:PX27_amb_car", **b)
    add("amb_night_room", "n:PX29_room_night", **b)
    add("amb_fridge", "n:PX30_fridge_hum", **b)
    add("amb_lamp", "n:PX30_tube_hum", lp=3000, **b)
    return r


def decode(path, ch):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", str(ch), "-ar", str(SR), "-f", "f32le", "-"], check=True, capture_output=True).stdout
    return np.frombuffer(raw, np.float32).astype(float).reshape(-1, ch).T


def source(src):
    k, n = src.split(":", 1)
    p = os.path.join(ROOTS[k], n)
    for e in ("", ".mp3", ".ogg", ".wav"):
        if os.path.isfile(p + e):
            return p + e
    raise SystemExit("no source " + src)


def palette():
    os.makedirs(PAL, exist_ok=True)
    lines = ["Sources of assets/sfx_copy (What If 20). Cut by tools/audio/sound_copy.py palette: trim, fade, level; no synthesis.",
             "file | source (from-to s) | change"]
    for name, src, a, b, o in rows():
        path = source(src)
        x = decode(path, 2 if o.get("st") else 1)
        x = x[:, ns(a): ns(b) if b else None]
        if o.get("rev"):
            x = x[:, ::-1]
        if o.get("rate"):
            x = signal.resample_poly(x, 100, int(round(o["rate"] * 100)), axis=1)
        if o.get("hp"):
            x = hp(x, o["hp"], 4)
        if o.get("lp"):
            x = lp(x, o["lp"], 4)
        if not o.get("st"):
            e = np.abs(x).max(0)
            i = int(np.argmax(e > e.max() * dbg(-36)))
            j = len(e) - int(np.argmax(e[::-1] > e.max() * dbg(-48)))
            x = x[:, max(0, i - ns(0.004)): min(len(e), j + ns(0.02))]
        x = fades(x, 0.004, min(0.03, x.shape[1] / SR / 4))
        x = x * dbg(-8.0 if o.get("st") else -3.0) / max(np.abs(x).max(), 1e-9)
        write_wav(os.path.join(PAL, name + ".wav"), x, 16)
        rel = os.path.relpath(path, STUDIO).replace("\\", "/")
        chg = ", ".join(f"{k} {v}" for k, v in o.items() if k != "st")
        lines.append(f"{name}.wav | {rel} ({a}-{b if b else 'end'}) | {chg}")
    with open(os.path.join(PAL, "SOURCES.txt"), "w", encoding="utf-8") as fh:
        fh.write("\n".join(lines) + "\n")
    size = sum(os.path.getsize(os.path.join(PAL, f)) for f in os.listdir(PAL)) / 1e6
    print(f"{len(rows())} files, {size:.1f} MB in {PAL}")


# ================================================================ TIMELINE
def timeline():
    """W, CUT, TOTAL and the words, straight from timeline.ts (bundled by esbuild, run by node)"""
    os.makedirs(TMP, exist_ok=True)
    src, out = os.path.join(TMP, "whatif20-Z-tl.ts"), os.path.join(TMP, "whatif20-Z-tl.js")
    rel = os.path.relpath(os.path.join(APP, "src", "videos", "copy", "timeline"), TMP).replace("\\", "/")
    with open(src, "w", encoding="utf-8") as fh:
        fh.write(f'import {{ W, CUT, TOTAL, T }} from "{rel}";\nconsole.log(JSON.stringify({{ W, CUT, TOTAL, words: T.words }}));\n')
    esb = os.path.join(APP, "node_modules", ".bin", "esbuild.cmd" if os.name == "nt" else "esbuild")
    subprocess.run([esb, src, "--bundle", "--platform=node", "--log-level=warning", f"--outfile={out}"], check=True)
    return json.loads(subprocess.run(["node", out], check=True, capture_output=True, text=True, encoding="utf-8").stdout)


W, CUT, WORDS, SHOTS = {}, {}, [], []
TOTAL, N, F = 0, 0, None
VL = -15.0                                                         # narrator level before the final gain
CUES = []


def setup():
    global W, CUT, WORDS, SHOTS, TOTAL, N, F
    tl = timeline()
    W, CUT, TOTAL, WORDS = tl["W"], tl["CUT"], int(tl["TOTAL"]), tl["words"]
    N = ns(TOTAL / FPS)
    U.N = N
    F = np.arange(N) / SR * FPS                                    # video frame of every sample
    SHOTS = sorted((k for k in CUT if k != "end"), key=lambda k: CUT[k])


def S(f):
    return f / FPS


# ================================================================ EFFECTS
_snd = {}


def snd(name):
    if name not in _snd:
        _snd[name] = st(U.load(os.path.join(PAL, name + ".wav")))
    return _snd[name]


def ev(buf, f, name, lufs, p=0.0, rev=None, low=0, high=0, fin=0.002, fout=0.05, at="start", cap=-7.0, until=None, rate=1.0):
    """one recording at video frame f; lufs = its loudest 400 ms. at="peak": the loudest instant lands on f. until = frame by which it has ended"""
    x = snd(name)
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
    i = ns(S(f))
    a, b = max(0, i), min(N, i + x.shape[1])
    if b > a:
        buf[0][:, a:b] += x[:, a - i:b - i]
        if rev:
            buf[1][:, a:b] += rev * x[:, a - i:b - i]
    CUES.append((round(float(cue), 1), name, lufs))


def effects(hero, clean):
    """hero = (dry, room send) of the one-shots; clean = the finale (deep hit, postcard), not dipped and not cut at the last word"""
    c, w = CUT, W
    R = 0.12                                                       # room send

    def e(f, name, lufs, **k):
        ev(hero, f, name, lufs, **k)

    def end(f, name, lufs, **k):
        ev(clean, f, name, lufs, **k)

    # ---------------- h1: already in action: the light runs under him, the paper "him" comes out, stands, inflates
    h = c["h1"]
    e(h, "scan_pass_1", -20, until=w["copy1"] + 6)
    e(h + 1, "glass_squeak_1", -23, p=-0.2)
    e(h + 2, "eject_1", -21, p=0.15, until=w["copy1"] + 2)
    e(h + 6, "print_ticks_1", -28, p=-0.15, until=w["copy1"] + 4)
    e(w["copy1"] - 10, "flap_2", -19, p=0.2, at="peak")                       # the sheet hops out of the slit
    e(w["copy1"], "flap_1", -20, p=0.25, at="peak")                           # and lands on its feet
    e(w["copy1"] + 3, "rustle_1", -26, p=0.3, until=w["yourself"])
    e(w["yourself"], "inflate_1", -18, p=0.2, at="peak")
    e(w["yourself"], "pop_2", -15, p=0.2, at="peak", cap=-5)
    e(w["yourself"] + 1, "whump_1", -20, p=0.2, at="peak")
    e(w["yourself"] + 3, "ow_gasp_1", -23, p=-0.3)                            # he pushes himself up off the glass
    e(w["yourself"] + 6, "cloth_4", -28, p=-0.3, until=c["h2"] + 4)
    # ---------------- h2: nose to nose, mirrored tilt; the sleeve goes up: a printed 1
    h = c["h2"]
    e(h + 2, "cloth_1", -27, p=-0.2)
    e(h + 3, "cloth_2", -29, p=0.3)
    e(h + 9, "floor_creak_1", -31)
    e(w["copy2"] - 8, "sleeve_quick_2", -23, p=0.25)
    e(w["copy2"] - 1, "pop_6", -21, p=0.2, at="peak")
    e(w["copy2"] + 5, "cloth_6", -29, p=-0.2)
    # ---------------- h3: the bus: a wave from the door with the left arm
    h = c["h3"]
    e(h, "bus_door_1", -21, p=0.25, until=h + 24)
    e(h + 3, "swish_3", -26, p=0.1, at="peak")
    e(w["he"] + 3, "step_tile_2", -24, p=0.15, at="peak")
    e(w["he"] + 8, "backpack_1", -26, p=0.2, until=h + 28)
    e(w["school"] + 1, "cloth_5", -28)
    e(c["h4"] - 9, "bus_door_2", -25, p=0.2, until=c["h4"] + 2, fout=0.12)
    # ---------------- h4: flop on the bed, duvet to the nose, the copier glows beside him
    h = c["h4"]
    e(h + 5, "bed_flop_1", -18, at="peak", rev=R)
    e(h + 6, "bed_spring_1", -25, rev=R, until=h + 26)
    e(h + 8, "pillow_2", -24, p=-0.2)
    e(h + 9, "blanket_1", -23, until=c["n1"] - 6)
    e(h + 18, "sigh_relief_1", -25, p=-0.15, until=c["n1"])
    e(h + 26, "copier_click_2", -30, p=0.45)
    # ---------------- n1: the copier spits five sheets: out, rocking flight, lands, pops (LAUNCH in shots_home.tsx)
    h = c["n1"]
    e(h, "giggle_1", -26, p=-0.3, until=h + 20)                                  # he laughs on top of the copier
    for i in range(5):
        go, p = h - 9 + round(7.4 * i), (-0.45, -0.2, 0.05, 0.25, 0.45)[i]
        e(h + round(7.4 * i), f"copier_click_{(1, 3, 4, 1, 3)[i]}", -26)              # the lid bangs on the beat
        f = max(h, go)
        e(f, f"eject_short_{1 + i % 4}", -26, p=p * 0.4, low=6000, until=f + 6)
        e(go + 12, ("flap_1", "flap_3", "flap_5", "flap_4", "flap_6")[i], -24, p=p, at="peak", low=6500, until=go + 17)
        e(go + 14, f"pop_{(1, 3, 2, 4, 5)[i]}", -19, p=p, at="peak")
    # ---------------- n2: the camera glides along five forearms; a marker squeak on each number
    h = c["n2"]
    e(h + 1, "whoosh_1", -28, p=-0.3)
    for i in range(5):
        f, p = h + 6 + 12 * i, (-0.4, -0.2, 0.0, 0.2, 0.4)[i]
        e(f - 3, f"cloth_{(2, 4, 5, 6, 7)[i]}", -29, p=p, until=f + 8)
        e(f, f"glass_squeak_{1 + i % 2}", -28, p=p, until=f + 7, high=900, rate=(1.0, 1.12, 0.94, 1.06, 1.18)[i])
        e(f + 1, f"pop_{(6, 3, 5, 4, 1)[i]}", -26, p=p, at="peak")
    # ---------------- n3: the clipboard: pen taps on face after face, "hmm", then he scratches the left arm
    h = c["n3"]
    e(h, "clipboard_1", -26, until=h + 14)
    for i, d in enumerate((1, 8, 13, 18)):
        e(h + d, f"pen_tap_{1 + i % 4}", -23 - (i == 3), p=(-0.3, 0.0, 0.3, -0.15)[i], at="peak")
    e(h + 17, "hum_woman_1", -28, p=-0.1, rate=0.82)
    e(h + 24, "scribble_1", -27, until=h + 34)
    e(h + 33, "page_flip_1", -27, p=-0.2, until=h + 40)
    for i in range(3):
        e(h + 41 + 5 * i, f"scratch_{1 + i}", -24, p=0.2, until=c["g2"] + 2)
    # ---------------- g2: number two writes with both hands and smokes; the hero plays on the bed behind
    h = c["g2"]
    e(h, "pencil_1", -22, p=-0.35, until=c["g3"] - 2)
    e(h + 5, "pencil_3", -24, p=0.1, until=c["g3"] - 3)
    e(h + 3, "gamepad_1", -28, p=0.45, until=c["g3"] - 4)
    e(w["two1"] + 6, "page_flip_2", -25, p=-0.2)
    e(h + 11, "steam_1", -27, p=-0.2, until=c["g3"] - 1)
    e(w["homework"] + 4, "scribble_2", -25, p=-0.3, until=c["g3"] - 2)
    e(h + 28, "bed_creak_2", -31, p=0.45, until=c["g3"])
    # ---------------- g3: the dishes: water, clinks, the tower sways
    h = c["g3"]
    e(h + 1, "slosh_1", -24, p=-0.15)
    e(h + 5, "plate_1", -22, p=0.25, rev=R)
    e(h + 11, "glass_squeak_2", -29, p=-0.2)
    e(h + 15, "bubble_1", -27, p=-0.3)
    e(w["three"] + 4, "plate_2", -23, p=0.3, rev=R)
    e(w["three"] + 12, "slosh_2", -25, p=-0.2)
    e(w["dishes"] - 8, "plate_stack_1", -24, p=0.3, rev=R)
    e(w["dishes"] - 3, "plate_4", -25, p=0.35, rev=R)
    e(w["dishes"] - 1, "dishes_1", -21, p=0.35, rev=R)
    e(w["dishes"] + 7, "plate_3", -23, p=0.2, rev=R)
    e(w["dishes"] + 10, "bubble_2", -29, p=-0.2)
    e(w["dishesEnd"] + 4, "dishes_2", -23, p=0.4, rev=R, until=c["g4"] + 2)
    e(w["dishesEnd"] + 9, "plate_5", -25, p=0.3, until=c["g4"] + 2)
    # ---------------- g4: grandma knits (about three clicks a second), number four holds the skein, she melts
    h = c["g4"]
    for i in range(5):
        e(h + 2 + 10 * i, f"needle_{1 + i}", -27 - (i % 2), p=0.3, at="peak")
    e(w["four1"], "yarn_1", -29, p=-0.2)
    e(h + 24, "chair_creak_1", -31, p=0.3)
    e(h + 32, "hum_woman_1", -25, p=0.25, until=c["g4b"] + 3)                     # her happy sigh
    # ---------------- g4b: she takes his portrait off the nail, drops it into the wool basket, hangs number four's
    h = c["g4b"]
    e(h + 2, "frame_knock_1", -24, p=-0.2, rev=R)
    e(h + 10, "swish_2", -25, p=-0.1)
    e(h + 17, "basket_1", -22, p=0.45, rev=R, until=h + 34)
    e(h + 20, "ball_1", -29, p=0.45, at="peak")                                  # balls of wool bounce
    e(h + 24, "ball_1", -32, p=0.5, at="peak", rate=1.2)
    e(h + 25, "frame_knock_2", -23, rev=R, at="peak")                             # the new frame on the nail
    e(h + 27, "frame_knock_1", -30, at="peak", until=h + 32)                      # wiggled straight: two small ticks
    e(h + 30, "frame_knock_1", -31, at="peak", until=h + 36)
    e(h + 34, "clap_1", -30, p=0.2, at="peak")                                    # she clasps her hands
    e(h + 35, "chuckle_woman_1", -26, p=0.2, until=c["g5"] + 5)
    # ---------------- g5: number five brushes HIS OWN teeth; the hero sucks a lollipop and gives a thumbs up
    h = c["g5"]
    for i in range(7):
        f = h + 5 * i
        e(f, f"brush_{1 + i % 6}", -23 - (i % 2), p=-0.25, until=min(f + 6, h + 36))
    e(h + 6, "candy_tick_2", -28, p=0.35)                                         # the sweet clacks on his teeth
    e(h + 14, "lolly_suck_1", -29, p=0.35, until=h + 30)
    e(h + 35, "lolly_pop_1", -27, p=-0.25, at="peak")                             # the brush comes out
    e(h + 42, "glass_squeak_1", -23, p=-0.25, at="peak")                          # the shine: a squeak of enamel, no notes
    e(h + 42, "tooth_click_1", -27, p=-0.25, at="peak")
    e(h + 50, "candy_tick_3", -28, p=0.35)
    e(h + 50, "cloth_7", -27, p=0.3, until=c["g5b"] + 3)                          # the thumb up
    # ---------------- g5b: the lolly comes out; meme 1: the scratch; the dark tooth throbs four times, hand to cheek
    h = c["g5b"]
    e(h, "glass_squeak_2", -30, p=0.2, until=h + 8, rate=1.2)                   # the proud grin: a small squeak of the lips
    e(w["thats"], "accent_scratch_1", -18, at="peak")
    P0 = w["thats"] + 8                                                       # the four beats of pain (shots_jobs.tsx)
    e(P0, "tooth_tick_1", -22, at="peak")
    e(P0 + 1, "ow_gasp_1", -21)
    e(P0 + 3, "slap_3", -23, p=0.1, at="peak")
    e(P0 + 3, "cloth_grab_1", -29)
    e(P0 + 11, "heart_1", -21, at="peak")
    e(P0 + 21, "heart_1", -24, at="peak")
    e(P0 + 31, "heart_1", -25, at="peak")
    e(P0 + 31, "ow_grunt_1", -24, until=c["g6"] + 4)
    e(w["workEnd"] - 1, "scratch_1", -26, p=-0.15)                            # he scratches the LEFT arm
    e(w["workEnd"] + 4, "scratch_2", -26, p=-0.15, until=c["g6"] + 3)
    # ---------------- g6: mum tells number six off over the broken vase; water drips; the hero tiptoes away, "shh"
    h = c["g6"]
    e(h + 1, "scold_1", -23, p=-0.25, rev=R)
    e(h + 6, "shards_1", -29, p=-0.1, rev=R)
    e(w["six1"] + 9, "slap_2", -24, p=-0.25, at="peak", rev=R)
    e(w["yelled"] - 2, "scold_2", -23, p=-0.25, rev=R, until=c["c1"] - 1)
    e(w["yelled"] + 4, "cloth_1", -27, p=-0.1)
    for i, d in enumerate((2, 11, 20, 29, 38)):
        e(h + d, f"step_sock_{1 + i % 4}", -27, p=0.25 + 0.1 * i, at="peak")
    for i in range(6):
        e(h + 9 + 9 * i, f"drip_{1 + i % 2}", -30 - (i % 2), p=-0.35, at="peak", rate=(1.0, 0.93, 1.08, 1.02, 0.9, 1.12)[i])
    e(h + 31, "floor_creak_2", -31, p=0.35, until=c["c1"])
    e(h + 47, "shush_1", -27, p=0.4, until=c["c1"] - 2)                           # behind her back
    # ---------------- c1: the lever on the candy bin, the avalanche into the pillowcase, a muffled giggle
    h = c["c1"]
    e(h + 2, "lever_1", -21, p=-0.15, at="peak")
    e(h + 1, "lever_2", -25, p=-0.15)
    e(h + 3, "candy_pour_2", -19, p=-0.1)
    e(h + 5, "candy_pour_1", -20, p=0.2)
    e(h + 8, "giggle_1", -23, p=0.1, until=h + 30)
    e(h + 13, "candy_pour_3", -21, p=0.1)
    e(h + 16, "candy_drop_1", -25, p=-0.4)
    e(h + 21, "candy_pour_4", -23, until=c["c1b"] + 4, fout=0.2)
    e(h + 25, "candy_tick_1", -25, p=0.4)
    # ---------------- c1b: tiptoe with the huge sack; sweets drop; the torch from behind: he freezes
    h = c["c1b"]
    e(h, "sack_2", -26, until=h + 14)
    e(h + 1, "step_sock_2", -26, p=-0.15, at="peak")
    e(h + 2, "candy_drop_1", -26, p=0.25, until=h + 12)
    e(h + 8, "step_sock_3", -26, at="peak")
    e(h + 9, "candy_tick_2", -27, p=0.3)
    e(h + 14, "flashlight_1", -18, p=-0.4, at="peak")
    e(h + 16, "ow_gasp_2", -24, until=c["c3"] + 2)
    e(h + 17, "sack_1", -27, p=0.1, until=c["c3"] + 1)
    e(h + 20, "candy_tick_3", -28, p=0.25)
    e(h + 24, "candy_tick_4", -29, p=0.2)
    # ---------------- c3: the cop in the door with the photo; the whole class turns and points at number one, who waves
    h = c["c3"]
    e(h, "door_creak_1", -27, p=-0.4, rev=R, until=h + 14)
    e(h + 2, "pencil_2", -30, p=0.3, until=w["saw"] - 6)
    e(h + 9, "pencil_4", -31, p=-0.2, until=w["saw"] - 4)
    e(h + 10, "radio_1", -25, p=-0.3)
    e(w["thirty"] - 3, "photo_1", -26, p=-0.3)
    for i, n in enumerate((1, 3, 5, 2)):
        e(w["saw"] - 4 + i, f"chair_creak_{n}", -26, p=(-0.45, 0.2, 0.45, -0.1)[i], rev=R)
    e(w["saw"] + 1, "swish_1", -22, p=-0.2, at="peak")
    e(w["saw"] + 1, "cloth_3", -23, p=0.3)
    e(w["saw"] + 2, "cloth_5", -24, p=-0.4)
    e(w["saw"] + 5, "kids_laugh_2", -23, p=0.2, rev=R, until=c["c4"] + 2)
    e(w["saw"] + 7, "swish_4", -28, p=0.1, at="peak")                          # number one waves
    e(w["math"] + 8, "cloth_6", -29, p=0.35)
    e(w["classEnd"] - 3, "chair_creak_4", -30, p=0.3, until=c["c4"] + 2)
    # ---------------- c4: the police say sorry: cap to the chest; two sweets slip out of the sweatshirt (meme 2)
    h = c["c4"]
    e(h + 1, "radio_2", -28, p=-0.4)
    e(h + 2, "cloth_2", -29, p=-0.25)
    e(h + 2, "candy_tick_1", -27, p=0.25)
    e(h + 7, "hat_1", -24, p=-0.25, at="peak")
    e(h + 14, "candy_drop_1", -21, p=0.3, at="peak")
    e(w["sorry"] - 3, "sigh_2", -26, p=-0.25)
    e(h + 19, "accent_slide_1", -21, p=0.25, until=h + 33)
    e(h + 22, "candy_tick_2", -29, p=0.35)                                       # the first one rolls to the boot
    e(h + 31, "candy_drop_1", -22, p=0.25, at="peak")
    # ---------------- c5: the back seat: door, he chews and chews, a street lamp passes
    h = c["c5"]
    e(h, "car_door_2", -22, p=0.3)
    e(h + 4, "wrapper_1", -28, p=0.1, until=h + 16)
    for i, d in enumerate((4, 10, 16, 22, 28, 34)):
        e(h + d, f"crunch_{(1, 2, 4, 5, 1, 2)[i]}", -24 - (i % 2), p=0.05, until=c["k1"] + 2)
    e(h + 13, "chew_2", -27)
    e(h + 31, "chew_3", -27, until=c["k1"] + 2)
    e(h + 16, "whoosh_2", -30, p=-0.3, at="peak")                                  # a street lamp passes
    # ---------------- k1: the front door opens onto the dark kitchen
    h = c["k1"]
    e(h, "door_handle_1", -25, p=-0.3, rev=R)
    e(h + 2, "front_door_open_1", -22, p=-0.3, rev=R)
    e(w["home2"] + 8, "step_tile_1", -27, p=-0.25, at="peak", rev=R)
    e(w["dark"] - 8, "step_tile_3", -26, p=-0.2, at="peak", rev=R)
    e(w["dark"] + 4, "step_tile_4", -27, p=-0.1, at="peak", rev=R)
    e(w["darkEnd"] + 1, "front_door_close_1", -28, p=-0.35, rev=R, until=c["k2"] + 8)
    # ---------------- k2: the list and the postcard on the fridge
    h = c["k2"]
    e(h + 4, "step_tile_6", -29, at="peak", rev=R)
    e(w["postcard"], "rustle_3", -26, p=0.2)
    e(w["fridge"] - 1, "magnet_1", -24, p=0.25, at="peak")
    e(w["hawaii1"] - 4, "rustle_2", -28, p=0.2)
    e(w["hawaii1"] + 8, "cloth_2", -31, until=c["k3"] + 2)
    # ---------------- k3: he scratches the left sleeve all the way; behind him six pairs of eyes open one by one
    h = c["k3"]
    for i in range(6):
        e(h + 2 + 9 * i, f"scratch_{1 + i % 4}", -26, p=-0.15, until=c["k4"] + 2)
    for i, d in enumerate((5, 12, 18, 23, 28, 33)):                            # the eyes: tiny wet pops (PEEK)
        e(h + d, ("pop_5", "tooth_click_1")[i % 2], -28 - (i % 2), p=(-0.5, 0.4, -0.25, 0.55, 0.15, -0.4)[i], rev=0.3, at="peak", rate=(1.25, 1.0, 1.1, 0.9, 1.4, 1.15)[i])
    # ---------------- k4: the hand, the switch, the lamp
    h = c["k4"]
    e(h + 3, "cloth_1", -29, p=-0.3)
    e(click(), "switch_1", -15, p=-0.2, at="peak", cap=-5)
    e(click() + 2, "lamp_on_1", -23)
    # ---------------- k5: all six at the table under the lamp, staring
    h = c["k5"]
    e(h, "hit_wood_1", -27, low=260, until=h + 24, fout=0.3)                    # six of them: one very soft low thud
    e(h + 11, "bed_creak_1", -32, p=0.1, rev=R, until=h + 30)                 # the lamp still swings on its cord
    e(w["all"] + 2, "gulp_2", -24, rev=R)
    e(w["sitting"], "chair_creak_6", -27, p=0.3, rev=R)
    e(w["table"] + 2, "cup_1", -27, p=-0.35, rev=R)
    e(w["tableEnd"] + 1, "chair_creak_2", -30, p=-0.2, until=c["t1"] + 3)
    # ---------------- t1: "We had a meeting": number four folds his hands
    h = c["t1"]
    e(h + 2, "cloth_4", -28)
    e(w["we1"] + 4, "cloth_2", -28, p=0.1)                                     # he opens his hands
    e(w["meetingEnd"] + 8, "clap_1", -30, at="peak", rev=R)                    # and folds them
    e(w["meetingEnd"] + 1, "chair_creak_1", -29, p=-0.2)
    e(w["four2End"] + 3, "gulp_1", -26, until=c["t2"] + 3)
    # ---------------- t2: hand to cheek, one face after another (OUCH in shots_table.tsx)
    h = c["t2"]
    ouch = (w["somebody"] + 1, w["somebody"] + 12, w["dentist"] - 12, w["dentist"], w["dentist"] + 3, w["dentist"] + 4)
    for i, f in enumerate(ouch):
        p = (-0.4, 0.45, 0.2, -0.15, -0.5, 0.0)[i]
        e(f + 4, ("slap_1", "slap_3")[i % 2], -25 - (i % 2), p=p, at="peak", rev=R, rate=(1.0, 1.1, 0.92, 1.05, 0.96, 1.15)[i])
    e(h + 2, "chair_creak_5", -31, p=-0.3, rev=R)
    e(w["dentist"] - 6, "ow_grunt_1", -29, p=0.2, until=c["t3"])
    e(w["dentist"] + 4, "sigh_2", -28, p=0.2, until=c["t3"] + 4)
    # ---------------- t3: six left arms go up, one after another, the sixth last (VOTE in shots_table.tsx)
    h = c["t3"]
    e(h + 1, "chair_creak_3", -29, p=-0.3)
    for i, f in enumerate((h, h + 3, h + 5, h + 8, h + 10, w["voted"])):
        e(f, f"cloth_{(1, 2, 3, 5, 6, 7)[i]}", -24, p=(-0.5, -0.3, -0.1, 0.1, 0.3, 0.5)[i], until=c["t4"] + 2)
    e(w["voted"] + 3, "swish_2", -25, at="peak")
    # ---------------- t4: all six point at the camera, six chairs creak together
    h = c["t4"]
    point = w["its2"] + 3
    for i in range(6):
        e(point + (0, 1, 2, 0, 2, 1)[i], f"chair_creak_{i + 1}", -26, p=(-0.5, -0.3, -0.1, 0.1, 0.3, 0.5)[i], rev=R)
    e(point - 3, "swish_4", -21, p=-0.3, at="peak")
    e(point - 1, "swish_1", -22, p=0.3, at="peak")
    e(point + 2, "hit_body_1", -22, at="peak")
    # ---------------- t5: "You can't send me!"
    h = c["t5"]
    e(h + 1, "chair_scrape_1", -23, rev=R, until=h + 18)
    e(w["cant"] - 2, "swish_3", -23, at="peak")
    e(w["cant"], "cloth_3", -23, p=-0.3)
    e(w["send"] + 1, "cloth_5", -24, p=0.3)
    e(w["send"] + 9, "cloth_1", -25, p=-0.2)
    e(w["say2End"] - 6, "floor_creak_1", -30)
    # ---------------- t6: "I'm the real one!": he thumps his chest
    h = c["t6"]
    e(w["im"] + 1, "chest_1", -19, at="peak")
    e(w["im"] + 2, "cloth_6", -27)
    e(w["real"] + 1, "chest_2", -18, at="peak")
    e(w["real"] + 2, "cloth_1", -27)
    e(w["realEnd"] + 3, "breath_in_1", -27, until=c["t7"] + 2)
    # ---------------- t7: nobody says anything; they look at each other
    h = c["t7"]
    e(h + 11, "chair_creak_1", -31, p=-0.45, rev=R)
    e(w["nobody2"] + 17, "chair_creak_5", -32, p=0.45, rev=R)
    e(w["nobody2"] + 2, "cloth_4", -32, p=-0.2)                                # the heads turn
    e(w["anythingEnd"] - 2, "gulp_1", -29, until=c["t8"] + 2)
    # ---------------- t8: number two takes his glasses off and looks down
    h = c["t8"]
    e(w["two2"] - 2, "glasses_1", -23, p=0.15)
    e(w["looks"], "glasses_2", -25, p=0.15, until=w["floor"] + 10)
    e(w["floor"] - 2, "chair_creak_4", -30)
    e(w["floor"], "sigh_1", -29, until=c["t9"] + 2)
    # ---------------- t9 / t10: "Buddy" and the hand that points down
    e(c["t9"] + 4, "chair_creak_2", -29, rev=R)
    e(w["buddy"] + 6, "cloth_4", -30)
    e(w["four3End"] - 4, "exhale_1", -29, until=c["t10"] + 2)
    e(w["look"] + 1, "cloth_2", -27)
    e(w["look"] + 2, "swish_2", -30, at="peak")
    # ---------------- t11 .. t13: only the fridge, breath and cloth
    e(c["t11"] + 3, "breath_slow_1", -27, until=w["youve"] + 20, fin=0.1, fout=0.3)
    e(w["looked"] + 4, "cloth_6", -31)
    e(w["arm3End"] + 1, "breath_in_1", -26, until=c["t12"] + 4)
    e(c["t12"] + 5, "cloth_grab_1", -24)                                       # the fingers pinch the cuff
    e(w["pull"], "sleeve_slow_1", -21, fin=0.05, fout=0.25)
    e(w["pull"] + 14, "sleeve_slow_2", -20, fin=0.08, fout=0.25)
    e(w["sleeveEnd"] - 4, "fabric_strain_1", -27, until=w["seven"] - 4, fin=0.1)
    e(w["sleeveEnd"] - 1, "sleeve_slow_3", -17, fin=0.05, fout=0.2, cap=-5, until=w["seven"] - 1)
    e(w["sleeveEnd"] + 16, "sleeve_slow_1", -18, rate=1.15, fin=0.05, until=w["seven"] - 1, cap=-5)
    e(c["t13"] - 1, "sleeve_quick_1", -19, until=w["seven"] - 1, cap=-5)       # the last quick pull: the number is out
    # ---------------- "Seven": one dull low hit (three layers of the same blow), no chord, nothing else
    end(w["seven"], "hit_sub_1", -13, at="peak", low=420, cap=-4, until=c["e1"] + 14, fout=0.4)
    end(w["seven"], "hit_body_1", -18, at="peak", low=330, cap=-5)            # low-passed: the word "Seven" stays on top
    end(w["seven"], "hit_wood_1", -20, at="peak", low=330, cap=-6, until=c["e1"] + 6, fout=0.25)
    # ---------------- e1: the postcard slides down and stops under the magnet with a click. Nothing else
    end(c["e1"] + 5, "postcard_fall_1", -23, fin=0.03, fout=0.06, until=c["e1"] + 15)
    end(c["e1"] + 14, "magnet_2", -21, at="peak", p=0.1)


def click():
    """the frame of the light switch in k4"""
    return W["light"] + 1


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


def blinker(a, b):
    """the turn signal: one real click and one real clack of the recording in turn, every 0.38 s"""
    out = np.zeros((2, N))
    t, i = S(a), 0
    while t < S(b) - 0.2:
        x = snd(("blink_tick_1", "blink_tock_1")[i % 2])
        j = ns(t)
        x = x[:, : max(0, min(N - j, ns(0.34)))]
        out[:, j:j + x.shape[1]] += fades(x, 0.002, 0.03) * (0.8 if i % 2 else 1.0)
        t, i = t + 0.38, i + 1
    return out


def beds():
    out = np.zeros((2, N))
    c = CUT

    def place(name, a, b, db, offset=0.0, fin=3, fout=3, most=9.0):
        """one place from frame a to frame b, db = level against the narrator"""
        x = snd(name)
        x = level(looped(x, min(1.0, x.shape[1] / SR / 4)), most)
        ref = integrated(x)
        y = x[:, (np.arange(N) + ns(offset)) % x.shape[1]]
        g = dbg(VL + db - ref)
        out[:] += y * np.interp(F, [a - fin / 2, a + fin / 2 + 0.01, b - fout / 2, b + fout / 2 + 0.01], [0, g, g, 0], left=0, right=0)[None]
        CUES.append((a, "bed:" + name, VL + db))

    # the hero's room in the morning, the copier running
    place("amb_birds_room", -6, c["h3"], -23, offset=2.0)
    place("amb_copier_hum", -6, c["h3"], -21)
    place("amb_birds_street", c["h3"], c["h4"], -22, offset=1.0)
    place("amb_bus_idle", c["h3"], c["h4"], -20)
    place("amb_birds_room", c["h4"], c["g2"], -24, offset=6.0)
    place("amb_copier_fan", c["h4"], c["n1"], -28)
    place("amb_copier_hum", c["n1"], c["n2"], -19, offset=3.0)
    place("amb_copier_fan", c["n2"], c["g2"], -27, offset=2.0)
    # homework, dishes, grandma, bathroom, living room
    place("amb_room_tone", c["g2"], c["g3"], -23)
    place("amb_birds_room", c["g2"], c["g3"], -28, offset=9.0)
    place("amb_kitchen_day", c["g3"], c["g4"], -22)
    place("amb_tap_water", c["g3"], c["g4"], -25, offset=1.0)
    place("amb_clock", c["g4"], c["g5"], -24, offset=0.4)
    place("amb_room_tone", c["g4"], c["g5"], -27, offset=4.0)
    place("amb_room_tone", c["g5"], c["g6"], -25, offset=7.0)
    place("amb_tap_water", c["g5"], c["g5b"], -26, offset=3.0)
    place("amb_drips", c["g5"], c["g6"], -28)
    place("amb_room_tone", c["g6"], c["c1"], -23, offset=2.0)
    place("amb_clock", c["g6"], c["c1"], -29, offset=3.0)
    # the robbery
    place("amb_shop", c["c1"], c["c3"], -22)
    place("amb_class", c["c3"], c["c4"], -23, offset=2.0)
    place("amb_street_day", c["c4"], c["c5"], -21)
    place("amb_car_inside", c["c5"], c["k1"], -19)
    out += blinker(c["c5"] + 4, c["k1"] - 2) * dbg(VL - 12.0 - momentary_max(snd("blink_tick_1")))
    CUES.append((c["c5"] + 4, "bed:turn_signal", VL - 12.0))
    # home: the fridge from the door to the last picture; the lamp from the switch until he looks at his arm
    place("amb_night_room", c["k1"], click(), -23, fout=6)
    place("amb_fridge", c["k1"], TOTAL + 30, -22, offset=1.0)
    place("amb_clock", c["k1"], c["t7"], -34, offset=2.0, fin=6, fout=20)   # the wall clock in the kitchen
    place("amb_lamp", click(), c["t10"], -28, fin=2, fout=30)
    place("amb_night_room", click(), c["t11"], -29, offset=5.0, fin=6, fout=30)   # t11 .. t13: only the fridge
    keys = ("h3", "h4", "n1", "g2", "g3", "g4", "g5", "g6", "c1", "c3", "c4", "c5", "k1", "k5", "t11")
    cuts = [S(c[k]) for k in keys]
    return hp(out, 35), cuts


# ================================================================ MUSIC
# 1: toon_ace_2 (chosen by the video chat), played 8 % slower so that it tiptoes rather than bounces; stops for the teeth joke.
# 2: horror_mixkit_vertigo from 30 s (the robbery). 3: horror_pixabay_musicbox from 32 s (home): a hole at the switch,
# under water on "Look at your arm", gone by t11. From t11 to the end there is no music at all.
MUS = dict(toon=-9.2, vertigo=-9.2, box=-8.9)                   # track level against the narrator, LU
TOON_RATE, TOON_BEAT = 0.92, 60.0 / 110.0


def track(name, a=0.0):
    return st(U.load(os.path.join(GEN, "assets", "music", name + ".mp3")))[:, ns(a):]


def music():
    c, w = CUT, W
    out = np.zeros((2, N))

    def lay(x, start, pts):
        """x starts at video frame start; pts = [(frame, linear gain)]"""
        i = ns(S(start))
        y = np.zeros((2, N))
        n = min(N - i, x.shape[1])
        y[:, i:i + n] = x[:, :n]
        out[:] += y * np.interp(F, [q[0] for q in pts], [q[1] for q in pts], left=0, right=0)[None]

    # ---- 1
    t = track("toon_ace_2")
    bars = 8 * 4 * TOON_BEAT
    a = looped(t[:, : ns(bars + 0.25)], 0.25)                      # 8 bars, seamless
    a = np.concatenate([a, a, a], axis=1)
    a = signal.resample_poly(a, 100, int(TOON_RATE * 100), axis=1)
    a = lp(hp(a, 70), 6500)
    a = a * dbg(VL + MUS["toon"] - integrated(a))
    lay(a, 0, [(0, 1), (w["thats"] - 3, 1), (w["thats"], 0), (c["g6"] - 2, 0), (c["g6"] + 6, 1), (w["yelledEnd"] - 2, 1), (c["c1"] + 2, 0)])
    CUES.append((0, "music:toon_ace_2", VL + MUS["toon"]))
    # ---- 2
    v = track("horror_mixkit_vertigo", 30.0)[:, : ns(12)]
    v = hp(v, 70)
    v = v * dbg(VL + MUS["vertigo"] - integrated(v))
    lay(v, c["c1"] + 2, [(c["c1"] + 2, 0), (c["c1"] + 8, 1), (c["k1"] - 8, 1), (c["k1"] + 1, 0)])
    CUES.append((c["c1"] + 2, "music:horror_mixkit_vertigo", VL + MUS["vertigo"]))
    # ---- 3
    m = track("horror_pixabay_musicbox", 32.0)[:, : ns(S(c["t11"] - c["k1"]) + 2)]
    m = level(peq(hp(m, 110), 2200, 3.0, 0.7), 3.0)
    m = m * dbg(VL + MUS["box"] - integrated(m))
    deep = lp(m, 380, 4)                                           # under water
    k, sw = click(), c["t10"] + 2
    dry = [(c["k1"], 0), (c["k1"] + 10, 1), (k - 3, 1), (k, 0), (k + 30, 0), (k + 44, 1), (w["nobody2"] - 9, 1), (w["nobody2"] + 3, 0), (c["t9"] - 2, 0), (c["t9"] + 12, 1), (sw, 1), (sw + 10, 0), (c["t11"], 0)]
    wet = [(c["k1"], 0), (sw, 0), (sw + 10, 1.0), (c["t11"] - 6, 0.25), (c["t11"], 0)]
    lay(m, c["k1"], dry)
    lay(deep, c["k1"], wet)
    CUES.append((c["k1"], "music:horror_pixabay_musicbox", VL + MUS["box"]))
    return out, [S(c["c1"]), S(c["k1"])]


# ================================================================ VOICE
def spans():
    return [(ns(x["start"]), min(N, max(ns(x["end"]), ns(x["start"] + 0.1)))) for x in WORDS]


def narrator():
    v = U.load(os.path.join(VID, "voice", "voice.wav")).mean(0)
    assert len(v) <= N + SR // 2, f"voice ({len(v) / SR:.2f} s) is longer than the video ({N / SR:.2f} s): update words.json"
    v = np.pad(v[:N], (0, max(0, N - len(v))))
    v = hp(v, 75)
    v *= dbg(VL - integrated(v))
    v = level(v, 3.0)
    v *= dbg(VL - integrated(v))
    h = ns(0.002)                                                  # gentle 3:1 so that his peaks do not pump the limiter
    e = np.sqrt(np.convolve(v ** 2, np.ones(ns(0.008)) / ns(0.008), "same"))[::h]
    over = np.maximum(20 * np.log10(e + 1e-9) - (-20.0), 0) * (2 / 3)
    g, out = 0.0, np.empty_like(over)
    up, down = 1 - np.exp(-0.002 / 0.005), 1 - np.exp(-0.002 / 0.09)
    for i, x in enumerate(over):
        g += (x - g) * (up if x > g else down)
        out[i] = g
    v = v * dbg(-np.interp(np.arange(len(v)), np.arange(len(out)) * h, out))
    v *= dbg(VL - integrated(v))
    return U.limiter(st(v), -3.5)


# ================================================================ MIX
def pdb(x):
    return 10 * np.log10(np.mean(x ** 2) + 1e-12)


def protect(voice, fx, rest, room=6.7):
    """on every word the narrator stands `room` dB over everything else (speech band). First the speech band of the one-shot
    effects is dipped (the thumps keep their weight); where that is not enough, the whole effect; and only where the bed or the
    music alone is still too close do they give way for that one word, by 5 dB at most.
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
    setup()
    os.makedirs(os.path.join(AUD, "stems"), exist_ok=True)
    v = narrator()
    hero = (np.zeros((2, N)), np.zeros((2, N)))
    clean = (np.zeros((2, N)), np.zeros((2, N)))
    effects(hero, clean)
    bedw, bcuts = beds()
    mus, mcuts = music()
    ir = make_ir(0.6, 20)
    sfx = hp(hero[0] + convolve_st(hero[1], ir) * 0.6, 35)
    trim = dbg(np.clip((VL - 9.0) - integrated(sfx), -6.0, 8.0))   # the effects stem ~9 LU under the narrator
    sfx *= trim
    lift = np.zeros(N)                                             # sparse shots: the one-shots stay above the music
    for k in ("h2", "g2", "g4", "k1", "k2", "k3", "k4", "t1", "t9"):
        a, b = CUT[k], CUT[SHOTS[SHOTS.index(k) + 1]]
        lift = np.maximum(lift, np.interp(F, [a - 3, a, b - 3, b], [0.0, 2.5, 2.5, 0.0]))
    sfx *= dbg(lift)[None]
    with contextlib.redirect_stdout(io.StringIO()):
        bedw = steady.flat(v, bedw, WORDS, bcuts, lu=15.0, quiet=-19.0)
        mus = steady.flat(v, mus, WORDS, mcuts, lu=7.0, quiet=-9.0)
    sfx, under, dipped = protect(v, sfx, bedw + mus)
    bedw, mus = bedw * under[None], mus * under[None]
    hush = np.interp(F, [W["nobody2"] - 9, W["nobody2"] + 3, CUT["t9"] - 6, CUT["t9"] + 8], [0.0, -6.0, -6.0, 0.0])
    bedw = bedw * dbg(hush)[None]                                  # the room steps back too
    bedw = bedw * dbg(np.interp(F, [CUT["e1"] + 12, CUT["e1"] + 22], [0.0, 6.0]))[None]   # e1: the fridge comes forward, nothing drops out
    for i, (a, b) in enumerate(spans()):                            # three weak little words ("the table", "the floor", "a postcard"): the music steps back
        if WORDS[i]["w"].lower() in ("the", "a") and min(abs(a / SR * FPS - f) for f in (W["table"] - 4, W["floor"] - 6, W["postcard"] - 4)) < 4:
            mus = mus * dbg(np.interp(np.arange(N), [a - ns(0.08), a, b, b + ns(0.12)], [0.0, -2.2, -2.2, 0.0]))[None]
    fin = hp(clean[0], 30) * trim                                  # the finale: not cut and not dipped, except that
    a, b = ns(S(W["seven"])), ns(S(W["sevenEnd"]))                 # the tail of the blow steps back while "Seven" is said
    duck = np.interp(np.arange(N), [a - ns(0.01), a + ns(0.04), b, b + ns(0.25)], [0.0, 1.0, 1.0, 0.0])
    sos = signal.butter(2, 180, "highpass", fs=SR, output="sos")
    fin = fin * dbg(-6.0 * duck)[None]                             # all of it -6 dB,
    fin -= signal.sosfiltfilt(sos, fin, axis=1) * (duck * (1 - dbg(-6.0)))[None]   # its speech range another -6
    sfx += fin
    fade = np.interp(F, [TOTAL - 3, TOTAL], [1.0, 0.0])            # a hard cut, without a click
    sfx, bedw, mus = sfx * fade, bedw * fade, mus * fade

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
    write_wav(os.path.join(AUD, "mix.wav"), lim, 16)               # 16 bit: every file stays under 20 MB
    write_wav(os.path.join(AUD, "music.wav"), mo, 16)
    write_wav(os.path.join(AUD, "sfx.wav"), so + be, 16)
    for name, x in (("voice", vo), ("sfx", so), ("beds", be), ("music", mo)):
        write_wav(os.path.join(AUD, "stems", name + ".wav"), x, 16)
    report(lim, vo, so, be, mo, dipped)


def report(out, vo, so, be, mo, dipped):
    lu = integrated
    ones = [c for c in CUES if not c[1].startswith(("bed:", "music:"))]
    fr = sorted(c[0] for c in ones)
    mom, last = 0, -99.0
    for f in fr:
        if f - last >= 3:
            mom, last = mom + 1, f
    dur = N / SR
    head = [f"mix.wav {lu(out):.1f} LUFS, true peak {true_peak(out):.2f} dBTP, {dur:.2f} s ({TOTAL} frames)",
            f"stems (LUFS): voice {lu(vo):.1f} | effects {lu(so):.1f} | beds {lu(be):.1f} | music {lu(mo):.1f}",
            f"effects: {len(ones)} recordings placed, {mom} separate moments (layers closer than 3 frames counted once), "
            f"different recordings {len(set(c[1] for c in ones))}"]
    sb = lambda x: bp(x, 250, 5000)                                # the same band as tools/qa/word_margins.py
    vb, mb, fb, ab = sb(vo), sb(mo), sb(so), sb(so + be + mo)
    lines = ["", "shot  frames       events  kinds | voice-music  voice-effects (dB in the speech band on the words) | stems LUFS: voice effects beds music | mix"]
    thin = []
    cl = lambda x: "    -" if not np.isfinite(x) or x > 60 or x < -68 else f"{x:5.0f}"
    for i, k in enumerate(SHOTS):
        a, b = CUT[k], (CUT[SHOTS[i + 1]] if i + 1 < len(SHOTS) else TOTAL)
        here = [c for c in ones if a - 1.5 <= c[0] < b - 1.5]
        kinds = len(set(c[1] for c in here))
        if kinds < 3:
            thin.append(k)
        sp = [(p, q) for p, q in spans() if a <= p / SR * FPS < b]
        med = lambda x: (float(np.median([pdb(vb[:, p:q]) - pdb(x[:, p:q]) for p, q in sp])) if sp else float("nan"))
        r = [lu(x[:, ns(S(a)):ns(S(b))]) for x in (vo, so, be, mo, out)]
        lines.append(f" {k:3s}  {a:5d}-{b:<5d}  {len(here):4d}  {kinds:4d}  | {cl(med(mb))}  {cl(med(fb))}  | " + " ".join(cl(x) for x in r[:4]) + f" | {cl(r[4])}")
    lines.append("shots with fewer than 3 different sounds: " + (", ".join(thin) or "none"))
    room = sorted((pdb(vb[:, p:q]) - pdb(ab[:, p:q]), WORDS[i]["w"], p / SR * FPS) for i, (p, q) in enumerate(spans()))
    lines.append("words with the least room over everything else (speech band, dB): " + ", ".join(f"{w} {d:.1f} @f{f:.0f}" for d, w, f in room[:8]))
    lines.append(f"words under 6 dB: {sum(1 for d, *_ in room if d < 6)} of {len(room)}; words where the effects gave way: {dipped[0]} "
                 f"(broadband too: {dipped[1]}), where beds and music gave way as well (5 dB at most): {dipped[2]}")
    lines.append(f"music from t11 to the end: {pdb(mo[:, ns(S(CUT['t11']) + 0.05):]):.0f} dBFS; after the last word the mix holds {pdb(out[:, ns(S(W['sevenEnd']) + 0.2):]):.1f} dBFS (fridge, magnet, postcard)")
    print("\n".join(head + lines))
    cues = "\n".join(f"{f:7.1f}  {S(f):6.2f}s  {l:6.1f}  {n}" for f, n, l in sorted(CUES))
    with open(os.path.join(AUD, "cues.txt"), "w", encoding="utf-8") as fh:
        fh.write("\n".join(head + lines) + "\n\nframe    time    level  sound\n" + cues + "\n")


if __name__ == "__main__":
    if sys.argv[1:] == ["palette"]:
        palette()
    else:
        main()
