#!/usr/bin/env bash
# What If 19: render in chunks (ready chunks are skipped, a stopped run goes on), one user of the GPU at a time (the slot of What If 18 / 19 stills).
#   bash render19.sh part <from> <to>       frames [from, to) -> $W/<from>-<to>.mp4 chunks of 180
#   bash render19.sh drop <from> <to>       forget the chunks that touch these frames (after a fix)
#   bash render19.sh join <name>            check that nothing is missing, join, mux with audio/mix.wav, phone copy
#   quick look: QUICK=1 W=<other dir> SCALE=0.35 SSAA=1 bash render19.sh part ...; QUICK=1 W=... FROM= TO= bash render19.sh join <name> -> <W>/<name>.mp4 (silent)
#   env: C=2 (concurrency), CHUNK=180, NOBUNDLE=1. The final render needs the line "GPU-рендер" in docs/LOCKS.md and tools/gpu_guard.ps1 -Hot 80 -Cool 72 running
set -e
cd "$(dirname "$0")/../.."; source ../Generations/tools/env.sh >/dev/null
W="${W:-$STUDIO_TMP/whatif19-render}"; V=videos/19-read-by-touch; O=$V/out; L="$STUDIO_TMP/whatif18-stills.slot"; mkdir -p "$W" $O
N=${N:-$(cd app && node "$STUDIO_TMP/whatif19-cuts.mjs" 2>/dev/null | grep -oE '\) [0-9]+ tony' | grep -oE '[0-9]+')}
fort() { tasklist 2>/dev/null | grep -qi "FortniteClient-Win64-Shipping"; }
chunks() { ls "$W" | grep -E '^[0-9]{5}-[0-9]{5}\.mp4$' || true; }
case "$1" in
part)
  A=$2; B=$3; BD="$W/bundle"; [ "$B" = end ] && B=$N
  [ -n "$NOBUNDLE" ] || ( cd app && npx remotion bundle src/devTouch.tsx --out-dir "$BD" --log=error >/dev/null )
  echo "{\"voice\":false,\"post\":{\"ssaa\":${SSAA:-2}}}" > "$W/props.json"; S=${CHUNK:-180}
  for ((a=A; a<B; a+=S)); do b=$((a+S)); [ $b -gt $B ] && b=$B; F=$(printf '%05d-%05d' $a $b); [ -s "$W/$F.mp4" ] && continue
    while fort; do sleep 60; done; until mkdir "$L" 2>/dev/null; do sleep 3; done; trap 'rm -rf "$L"' EXIT; echo "19 render $F $(date +%H:%M:%S)" > "$L/who"; s=$(date +%s)
    ( cd app && npx remotion render "$BD" V "$W/$F.tmp.mp4" --frames=$a-$((b-1)) --props="$W/props.json" --concurrency=${C:-2} --gl=angle --codec=h264 --crf=16 --scale=${SCALE:-1} --image-format=jpeg --jpeg-quality=96 --muted --timeout=180000 --log=error > "$W/$F.log" 2>&1 ) && mv "$W/$F.tmp.mp4" "$W/$F.mp4"
    rm -rf "$L"; trap - EXIT; echo "$F $(( $(date +%s)-s )) s, $(date +%H:%M:%S)"
  done; echo "PART DONE $A-$B";;
drop) for c in $(chunks); do a=$((10#${c:0:5})); b=$((10#${c:6:5})); if [ $a -lt $3 ] && [ $b -gt $2 ]; then rm "$W/$c"; echo "dropped $c"; fi; done;;
join)
  p=${FROM:-0}; : > "$W/list.txt"; for c in $(chunks); do a=$((10#${c:0:5})); b=$((10#${c:6:5})); [ $a -lt $p ] && continue; [ $a = $p ] || { echo "MISSING frames $p-$a"; exit 5; }; echo "file '$c'" >> "$W/list.txt"; p=$b; [ $p -ge ${TO:-$N} ] && break; done
  [ $p = ${TO:-$N} ] || { echo "MISSING frames $p-${TO:-$N}"; exit 5; }
  if [ -n "$QUICK" ]; then ffmpeg -v error -y -f concat -safe 0 -i "$W/list.txt" -c copy "$W/$2.mp4"; echo "DONE $W/$2.mp4"; exit 0; fi
  F=$O/whatif19_$2
  ffmpeg -v error -y -f concat -safe 0 -i "$W/list.txt" -i $V/audio/mix.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 320k -movflags +faststart $F.mp4
  ffmpeg -v error -y -i $F.mp4 -c:v libx264 -preset slow -crf ${CRF:-26} -pix_fmt yuv420p -c:a aac -b:a 256k -movflags +faststart ${F}_phone.mp4
  ls -la $O | awk '{print $5,$9}'; ffprobe -v error -count_packets -show_entries stream=codec_type,nb_read_packets,duration -of csv=p=0 $F.mp4; echo DONE;;
esac
