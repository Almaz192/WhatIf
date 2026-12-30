#!/usr/bin/env bash
# raw_mike_v1.mp3 -> voice.wav (pauses by drama, atempo 1.05) + words.json. Run from anywhere.
set -e; cd "$(dirname "$0")"; source ../../../../Generations/tools/env.sh >/dev/null; P=../../../../Generations/tools; T="$STUDIO_TMP/whatif20-voice"; mkdir -p "$T"
H=""; for h in 2.15:.36 3.6:.28 4.9:.32 6.2:.4 7.9:.28 11.65:.4 13.6:.34 15.6:.36 17.55:.38 19.5:.44 22.0:.46 23.95:.46 26.25:.56 28.4:.38 30.85:.34 32.35:.28 33.5:.62 34.5:.4 35.4:.4 37.2:.2 38.2:.38 40.15:.56 41.5:.56 44.1:.6 45.2:.28 46.3:.34 48.25:.4 49.15:.42 49.95:.62 51.5:.24 52.2:.24 53.7:1.0 55.2:.62 57.1:.7 57.85:.28 59.0:.46 60.2:.8 62.0:.72 63.5:1.2; do H="$H --hold $h"; done
python $P/voice/tighten.py raw_mike_v1.mp3 "$T/t.wav" --keep 0.26 --min 0.19 --lead 0.06 $H
ffmpeg -v error -y -i "$T/t.wav" -af atempo=1.05 -ar 48000 -c:a pcm_s24le voice.wav
$P/asr/venv/Scripts/python.exe $P/asr/align.py voice.wav "$T/w.json" --text text_plain.txt --model small.en 2>&1 | tail -1
python - "$T/w.json" <<'PY'
import json, subprocess, sys, numpy as np
w = json.load(open(sys.argv[1], encoding="utf8"))["words"]; assert len(w) == 185, len(w)
x = np.frombuffer(subprocess.run(["ffmpeg","-v","error","-i","voice.wav","-ac","1","-ar","16000","-f","f32le","-"],capture_output=True).stdout, np.float32); h = 160
db = 20*np.log10(np.sqrt((x[:len(x)//h*h].reshape(-1,h)**2).mean(1))+1e-9); loud = db > -40; runs=[]; i=0
while i < len(loud):
    if loud[i]:
        j=i
        while j < len(loud) and (loud[j] or loud[j:j+12].any()): j+=1
        runs.append((i/100,j/100)); i=j
    else: i+=1
for p,q in zip(w,w[1:]):                       # a word starts with its own sound, not inside the pause before it
    for r0,r1 in runs:
        if q["start"] < r0-.03 and q["end"] > r0 and p["end"] <= r0+.12: q["start"]=round(r0,3)
    if p["end"] > q["start"]: p["end"]=q["start"]
    for r0,r1 in runs:
        if p["start"] < r1 < p["end"]-.04: p["end"]=round(r1+.02,3)
for p,q in zip(w,w[1:]):                       # no word shorter than 90 ms: it borrows from the next one
    if p["end"]-p["start"] < .09: p["end"]=round(p["start"]+.12,3); q["start"]=max(q["start"],p["end"])
json.dump({"words":[{**q,"w":q["w"].replace('"','')} for q in w]}, open("words.json","w",encoding="utf8"), ensure_ascii=False, indent=0)
print("runs", len(runs), "last", runs[-3:], "dur", len(x)/16000)
print(' '.join('%s@%.2f-%.2f'%(q['w'],q['start'],q['end']) for q in w))
PY
