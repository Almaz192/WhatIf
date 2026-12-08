"""Dialogue v3 for What If 03: new channel-narrator hook (clean voice) + reused lines from dialogue_v1.wav.

Run from this folder:  python assemble_v3.py
Writes dialogue_v3.wav, lines_v3.json, dialogue_preview_v3.mp3.
"""
import json, os, subprocess, sys
import numpy as np

SR = 48000
TEMPO = 1.05
# shared ffmpeg of the studio: <ROOT>/Generations/tools/bin (this file is <ROOT>/WhatIf/videos/<NN>/voice/...)
FF = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "..", "Generations", "tools", "bin", "ffmpeg.exe")


def load(path):
    raw = subprocess.run([FF, "-v", "error", "-i", path, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()


def rms_db(x):
    return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)


def env(x, win=0.02):
    n = int(win * SR)
    m = np.abs(x).max(axis=1)
    k = len(m) // n
    return np.array([m[i * n:(i + 1) * n].max() for i in range(k)])


v1 = load("dialogue_v1.wav")
L1 = {l["id"]: l for l in json.load(open("lines_v1.json"))["lines"]}
nar = load("raw_narrator_v3.mp3")

# split the new narrator take at the longest silence between 3.0 and 4.6 s
e = env(nar)
# cut only in true silence (< -62 dB for 5+ frames): keeps the soft tail of "Earth..." and of "one?"
thr = 10 ** (-62 / 20)
lo, hi = int(3.0 / 0.02), int(4.6 / 0.02)
quiet = [i for i in range(lo, hi) if all(e[i:i + 5] < thr)]
if not quiet:
    sys.exit("no silence found in narrator take")
a_end = quiet[0] * 0.02 + 0.04
b_start = (quiet[-1] + 4) * 0.02 - 0.02
speech = np.where(e > thr)[0]
a_start = max(0.0, speech[0] * 0.02 - 0.03)
b_end = min(len(nar) / SR, (speech[-1] + 1) * 0.02 + 0.04)
print(f"narrator A {a_start:.2f}-{a_end:.2f}  B {b_start:.2f}-{b_end:.2f}")


def cut(x, s, e_):
    seg = x[int(s * SR):int(e_ * SR)].copy()
    f = int(0.006 * SR)
    seg[:f] *= np.linspace(0, 1, f)[:, None]
    seg[-f:] *= np.linspace(1, 0, f)[:, None]
    return seg


NA = cut(nar, a_start, a_end)
NB = cut(nar, b_start, b_end)
# level-match the clean narrator to Jake's clean lines
jake_ref = np.concatenate([cut(v1, L1[k]["start"], L1[k]["end"]) for k in ("J3", "J6", "J7", "J8")])
def speech_db(x):
    fr = x[: len(x) // 960 * 960].reshape(-1, 960, 2)
    r = np.sqrt((fr ** 2).mean(axis=(1, 2)))
    r = r[r > r.max() * 0.1]
    return 20 * np.log10(np.sqrt((r ** 2).mean()))
g = 10 ** ((speech_db(jake_ref) - speech_db(np.concatenate([NA, NB]))) / 20)
NA *= g; NB *= g
print(f"narrator gain {20*np.log10(g):+.1f} dB")

# (id, source, gap BEFORE this line in seconds, pre-tempo)
PLAN = [
    ("N1", "NA", 0.15), ("J3", None, 0.35), ("N2", "NB", 0.60),
    ("J4", None, 0.90), ("J6", None, 0.90), ("J7", None, 0.35), ("J8", None, 1.10),
    ("J9", None, 1.00), ("J10", None, 0.40), ("A1", None, 0.30), ("J11", None, 0.40),
    ("A2", None, 0.30), ("J12", None, 1.00), ("A3", None, 2.00), ("J13", None, 0.40),
    ("B1", None, 1.00),
]
TAIL = 0.40

out, lines, t = [], [], 0.0
for lid, src, gap in PLAN:
    out.append(np.zeros((int(gap * SR), 2), np.float32)); t += gap
    if src == "NA": seg, dev = NA, None
    elif src == "NB": seg, dev = NB, None
    else:
        l = L1[lid]; seg, dev = cut(v1, l["start"], l["end"]), l["device"]
    out.append(seg)
    d = len(seg) / SR
    lines.append({"id": lid, "start": round(t / TEMPO, 3), "end": round((t + d) / TEMPO, 3), "device": dev})
    t += d
out.append(np.zeros((int(TAIL * SR), 2), np.float32))
mix = np.concatenate(out)
peak = np.abs(mix).max()
if peak > 0.89:
    mix *= 0.89 / peak

tmp = "_v3_pre.wav"
import wave
with wave.open(tmp, "wb") as w:
    w.setnchannels(2); w.setsampwidth(4); w.setframerate(SR)
    w.writeframes((np.clip(mix, -1, 1) * (2 ** 31 - 1)).astype("<i4").tobytes())
subprocess.run([FF, "-v", "error", "-y", "-i", tmp, "-af", f"atempo={TEMPO}", "-c:a", "pcm_s32le", "dialogue_v3.wav"], check=True)
subprocess.run([FF, "-v", "error", "-y", "-i", "dialogue_v3.wav", "-c:a", "libmp3lame", "-b:a", "192k", "dialogue_preview_v3.mp3"], check=True)
import os; os.remove(tmp)
total = round(len(mix) / SR / TEMPO, 2)
json.dump({"lines": lines, "total": total, "tempo": TEMPO, "source": "dialogue_v1.wav + raw_narrator_v3.mp3"},
          open("lines_v3.json", "w"), indent=1)
for l in lines:
    print(f'{l["id"]:>4} {l["start"]:6.2f}-{l["end"]:6.2f} {l["device"] or ""}')
print("total", total)
