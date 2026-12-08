"""Voice v2 for What If 02: new first line "What if you woke up invisible... for one day?" (owner 2026-12-04).

Replaces the first line of voice v1 (cut in silence at 1.50 s, after the tail of "invisible?") with the new take,
shifts all later words. Run from this folder: python splice_hook_v2.py
Keeps v1 as voice_v1.wav / words_v1.json.
"""
import json, os, shutil, subprocess, wave
import numpy as np

SR = 48000
# shared ffmpeg of the studio: <ROOT>/Generations/tools/bin (this file is <ROOT>/WhatIf/videos/<NN>/voice/...)
FF = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "..", "Generations", "tools", "bin", "ffmpeg.exe")
TEMPO = 1.03          # same as voice v1
OLD_CUT = 1.50        # silence after "invisible?" tail (envelope: tail to 1.45, "No" from 1.57)
NEW_IN, NEW_OUT = 0.08, 3.30       # raw take speech span (envelope)
PAUSE_CUT = (2.04, 2.12)           # trim 0.08 s from the 0.36 s pause after "invisible..."
BREATH = 0.15                      # extra silence before "No tickets"


def load(path, tempo=None):
    af = ["-af", f"atempo={tempo}"] if tempo else []
    raw = subprocess.run([FF, "-v", "error", "-i", path, *af, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


if not os.path.exists("voice_v1.wav"):
    shutil.copy("voice.wav", "voice_v1.wav")
    shutil.copy("words.json", "words_v1.json")
old = load("voice_v1.wav")
words_old = json.load(open("words_v1.json", encoding="utf-8"))["words"]

raw = load("raw_mike_hook_v2.mp3")
a, b = int(NEW_IN * SR), int(NEW_OUT * SR)
p0, p1 = int(PAUSE_CUT[0] * SR), int(PAUSE_CUT[1] * SR)
head_raw = np.concatenate([raw[a:p0], raw[p1:b]])
tmp = "_head_raw.wav"
with wave.open(tmp, "wb") as w:
    w.setnchannels(1); w.setsampwidth(4); w.setframerate(SR)
    w.writeframes((np.clip(head_raw, -1, 1) * (2 ** 31 - 1)).astype("<i4").tobytes())
head = load(tmp, TEMPO); os.remove(tmp)


def speech_db(x):
    fr = x[: len(x) // 960 * 960].reshape(-1, 960)
    r = np.sqrt((fr ** 2).mean(axis=1)); r = r[r > r.max() * 0.1]
    return 20 * np.log10(np.sqrt((r ** 2).mean()))


g = 10 ** ((speech_db(old[: int(1.45 * SR)]) - speech_db(head)) / 20)
head *= g
f = int(0.005 * SR); head[:f] *= np.linspace(0, 1, f); head[-f:] *= np.linspace(1, 0, f)
head = np.concatenate([head, np.zeros(int(BREATH * SR), np.float32)])
tail = old[int(OLD_CUT * SR):]
out = np.concatenate([head, tail])
delta = len(head) / SR - OLD_CUT
print(f"gain {20*np.log10(g):+.1f} dB, head {len(head)/SR:.3f} s, delta {delta:+.3f} s, total {len(out)/SR:.3f} s")

# word timings of the new line (raw take alignment, speech ends from the envelope)
new_raw = [("What", .16, .24), ("if", .32, .40), ("you", .48, .64), ("woke", .76, .88), ("up", .96, 1.04),
           ("invisible...", 1.12, 1.96), ("for", 2.40, 2.56), ("one", 2.64, 2.80), ("day?", 2.88, 3.26)]
cut_len = PAUSE_CUT[1] - PAUSE_CUT[0]
def tmap(t):
    t = t - NEW_IN
    if t + NEW_IN >= PAUSE_CUT[1]:
        t -= cut_len
    return round(t / TEMPO, 3)
words = [{"w": w_, "start": tmap(s), "end": tmap(e)} for w_, s, e in new_raw]
first_kept = next(i for i, w_ in enumerate(words_old) if w_["start"] >= OLD_CUT)
assert words_old[first_kept]["w"].lower().startswith("no"), words_old[first_kept]
for w_ in words_old[first_kept:]:
    words.append({"w": w_["w"], "start": round(w_["start"] + delta, 3), "end": round(w_["end"] + delta, 3)})

with wave.open("voice.wav", "wb") as w:
    w.setnchannels(1); w.setsampwidth(4); w.setframerate(SR)
    w.writeframes((np.clip(out, -1, 1) * (2 ** 31 - 1)).astype("<i4").tobytes())
json.dump({"words": words}, open("words.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
shutil.copy("voice.wav", "../../../app/public/audio/invisible/voice.wav")
subprocess.run([FF, "-v", "error", "-y", "-i", "voice.wav", "-c:a", "libmp3lame", "-b:a", "192k", "voice_preview_v2.mp3"], check=True)
print("words", len(words), "first:", " ".join(w_["w"] for w_ in words[:12]))
print("last:", words[-1])
