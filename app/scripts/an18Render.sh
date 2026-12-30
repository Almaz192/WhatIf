#!/usr/bin/env bash
# What If 18: the silent picture in parts cut on whole shots.  bash scripts/an18Render.sh <parts dir> [part numbers, default all]   env: SCALE=0.35 + PROPS='{"post":{"ssaa":1}}' = quick draft, C = concurrency (2), NOBUNDLE=1
# RANGES="72-136 257-297" = only these frames (one file per range) instead of the parts.
# a part that exists is skipped. The final needs the GPU line in LOCKS.md and tools/gpu_guard.ps1 -Hot 80 -Cool 72.
cd "$(dirname "$0")/.."; source ../../Generations/tools/env.sh >/dev/null
CUTS=(0 207 408 590 765 936 1129 1291 1474 1653 1786 1912); D=$1; shift; mkdir -p "$D"
B="$STUDIO_TMP/whatif18-bundleR"; [ -n "$NOBUNDLE" ] || npx remotion bundle src/dev18all.tsx --out-dir "$B" --log=error || exit 1
one() { npx remotion render "$B" V "$D/tmp_$1.mp4" --frames=$1-$2 ${SCALE:+--scale=$SCALE} ${PROPS:+--props="$PROPS"} --concurrency=${C:-2} --gl=angle --codec=h264 --crf=${CRF:-15} --image-format=jpeg --jpeg-quality=96 --muted --timeout=180000 --log=error && mv "$D/tmp_$1.mp4" "$D/p_$1.mp4"; }
if [ -n "$RANGES" ]; then for r in $RANGES; do one ${r%-*} ${r#*-} && echo "$r ok" || exit 1; done; exit 0; fi
for i in ${@:-0 1 2 3 4 5 6 7 8 9 10}; do a=${CUTS[$i]}; z=$((CUTS[i+1]-1)); O="$D/p_$a.mp4"; [ -s "$O" ] && continue
  tasklist 2>/dev/null | grep -qi "FortniteClient-Win64-Shipping" && { echo "Fortnite is running: stopped before part $i"; exit 3; }
  s=$(date +%s); npx remotion render "$B" V "$D/tmp_$a.mp4" --frames=$a-$z ${SCALE:+--scale=$SCALE} ${PROPS:+--props="$PROPS"} --concurrency=${C:-2} --gl=angle --codec=h264 --crf=${CRF:-15} --image-format=jpeg --jpeg-quality=96 --muted --timeout=180000 --log=error || { echo "part $i FAILED"; exit 1; }
  mv "$D/tmp_$a.mp4" "$O"; echo "part $i: $a-$z $(( $(date +%s)-s )) s"
done
