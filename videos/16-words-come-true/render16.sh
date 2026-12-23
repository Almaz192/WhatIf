#!/usr/bin/env bash
# What If 16: render in parts of ~180 frames cut at shot boundaries, join, mux with the mix, phone copy. In the background, one render at a time (Generations/docs/LOCKS.md), gpu_guard beside it.
#   bash videos/16-words-come-true/render16.sh draft1          all parts that are missing   |   ... draft1 3 5   only these parts again, then join
#   SCALE=0.35 SSAA=1 W=<dir> OUT=<file> ...                   the quick silent look at the whole video
# Gentle mode (Devokrite: the PC must not heat up): concurrency 1, PAUSE seconds between the parts. Ready parts stay in $STUDIO_TMP/whatif16-render and a stopped run goes on.
set -e
cd "$(dirname "$0")/../.."; source ../Generations/tools/env.sh >/dev/null
NAME=${1:-draft1}; shift || true
W="${W:-$STUDIO_TMP/whatif16-render}"; V=videos/16-words-come-true; O=$V/out; mkdir -p "$W" $O
fort() { tasklist 2>/dev/null | grep -qi "FortniteClient-Win64-Shipping"; }
if fort; then echo "Fortnite is running: no render"; exit 3; fi
CUTS=($(node -e '
const fs=require("fs"),s=fs.readFileSync("app/src/videos/saytrue/timeline.ts","utf8"),m=s.slice(s.indexOf("export const CUT")).match(/s\d+: \d+/g).map(x=>+x.split(": ")[1]),T=+s.match(/TOTAL = (\d+)/)[1];
const o=[0];let last=0;for(let i=1;i<m.length;i++){const next=m[i+1]??T;if(next-last>215){o.push(m[i]);last=m[i];}}o.push(T);console.log(o.join(" "))'))
NP=$((${#CUTS[@]}-1)); echo "cuts: ${CUTS[*]} ($NP parts)"; [ -z "$DRY" ] || exit 0
PARTS=("$@"); if [ ${#PARTS[@]} -eq 0 ]; then for n in $(seq 1 $NP); do [ -s "$W/$n.mp4" ] || PARTS+=($n); done; else for n in "${PARTS[@]}"; do rm -f "$W/$n.mp4"; done; fi
[ ${#PARTS[@]} -eq 0 ] || [ -n "$NOBUNDLE" ] || ( cd app && npx remotion bundle src/devSay.tsx --out-dir "$W/bundle" --log=error >/dev/null )
echo "{\"voice\":false,\"post\":{\"ssaa\":${SSAA:-2}}}" > "$W/props.json"
first=1
for n in "${PARTS[@]}"; do
  [ -n "$first" ] || sleep ${PAUSE:-15}; first=
  while fort; do sleep 60; done
  a=${CUTS[$((n-1))]}; b=$((${CUTS[$n]}-1)); s=$(date +%s)
  ( cd app && npx remotion render "$W/bundle" V "$W/$n.tmp.mp4" --frames=$a-$b --props="$W/props.json" --concurrency=1 --gl=angle --codec=h264 --crf=16 --scale=${SCALE:-1} --image-format=jpeg --jpeg-quality=96 --muted --timeout=180000 --log=error ) && mv "$W/$n.tmp.mp4" "$W/$n.mp4"
  echo "part $n [$a-$b] $(( $(date +%s)-s )) s, $(date +%H:%M:%S)"
done
: > "$W/list.txt"; for n in $(seq 1 $NP); do echo "file '$n.mp4'" >> "$W/list.txt"; done
if [ -n "$OUT" ]; then ffmpeg -v error -y -threads 6 -f concat -safe 0 -i "$W/list.txt" -c copy "$OUT"; echo "DONE $OUT"; exit 0; fi
F=$O/whatif16_$NAME
ffmpeg -v error -y -threads 6 -f concat -safe 0 -i "$W/list.txt" -i $V/audio/mix.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 320k -movflags +faststart $F.mp4
ffmpeg -v error -y -threads 6 -i $F.mp4 -c:v libx264 -threads 6 -preset slow -crf 27 -pix_fmt yuv420p -c:a aac -b:a 256k -movflags +faststart ${F}_phone.mp4
ls -la $O | awk '{print $5,$9}'; ffprobe -v error -count_packets -show_entries stream=codec_type,nb_read_packets,duration -of csv=p=0 $F.mp4
echo DONE
