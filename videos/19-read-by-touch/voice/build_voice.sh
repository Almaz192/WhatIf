#!/usr/bin/env bash
# raw_mike_v1.mp3 -> voice.wav (pauses by drama, atempo 1.04) + words.json. Run from anywhere.
set -e; cd "$(dirname "$0")"; source ../../../../Generations/tools/env.sh >/dev/null; P=../../../../Generations/tools; T="$STUDIO_TMP/whatif19-voice"; mkdir -p "$T"
H=""; for h in 3.25:.42 4.7:.27 5.9:.36 7.7:.44 9.2:.42 10.75:.68 12.6:.62 14.0:.58 16.2:.34 20.9:.58 22.7:.46 26.8:.36 28.5:.44 29.7:.44 31.05:.5 32.96:.4 33.95:.38 35.7:.4 36.96:.52 38.4:1.42 39.8:.57 40.75:.68 42.1:.52 43.3:.68 44.65:.84 45.4:.62 46.5:.9 47.65:.6 48.9:.36 50.25:.52 51.95:.84 53.15:.62 54.45:.46 56.3:.42 57.65:.84 59.5:1.3; do H="$H --hold $h"; done
python $P/voice/tighten.py raw_mike_v1.mp3 "$T/t.wav" --keep 0.26 --min 0.19 --lead 0.12 $H
ffmpeg -v error -y -i "$T/t.wav" -af atempo=1.04 -ar 48000 -c:a pcm_s24le voice.wav
$P/asr/venv/Scripts/python.exe $P/asr/align.py voice.wav "$T/w.json" --text text_v2.txt --model small.en 2>&1 | tail -1
python - "$T/w.json" <<'PY'
import json, subprocess, sys, numpy as np
w = json.load(open(sys.argv[1], encoding="utf8"))["words"]; assert len(w) == 182, len(w)
x = np.frombuffer(subprocess.run(["ffmpeg","-v","error","-i","voice.wav","-ac","1","-ar","16000","-f","f32le","-"],capture_output=True).stdout, np.float32); h = 160
db = 20*np.log10(np.sqrt((x[:len(x)//h*h].reshape(-1,h)**2).mean(1))+1e-9); loud = db > -38; runs=[]; i=0
while i < len(loud):
    if loud[i]:
        j=i
        while j < len(loud) and (loud[j] or loud[j:j+12].any()): j+=1
        runs.append((i/100,j/100)); i=j
    else: i+=1
# the English model cannot hear the Italian line: its four words share the last-but-one run of sound, by length
k = next(i for i,q in enumerate(w) if q["w"].strip('"').startswith("Hai")); a,b = runs[-2]; L=[3,2,7,10]; t=a
for q,l in zip(w[k:k+4],L): q["start"]=round(t,3); t+=(b-a)*l/22; q["end"]=round(t-.01,3)
a2,b2 = runs[-1]
if w[k+4]["start"] < a2-.05: w[k+4]["start"]=round(a2,3)
for p,q in zip(w,w[1:]):                       # a word starts with its own sound, not inside the pause before it
    for r0,r1 in runs:
        if q["start"] < r0-.03 and q["end"] > r0 and p["end"] <= r0+.12: q["start"]=round(r0,3)
    if p["end"] > q["start"]: p["end"]=q["start"]
    for r0,r1 in runs:
        if p["start"] < r1 < p["end"]-.04: p["end"]=round(r1+.02,3)
for p,q in zip(w,w[1:]):                       # no word shorter than 90 ms: it borrows from the next one
    if p["end"]-p["start"] < .09: p["end"]=round(p["start"]+.12,3); q["start"]=max(q["start"],p["end"])
json.dump({"words":[{**q,"w":q["w"].replace('"','')} for q in w]}, open("words.json","w",encoding="utf8"), ensure_ascii=False, indent=0)
print("runs", len(runs), "last", runs[-2:], "dur", len(x)/16000)
PY
