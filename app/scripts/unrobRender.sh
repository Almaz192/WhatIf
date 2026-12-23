#!/usr/bin/env bash
# What If 17: the silent picture.  bash scripts/unrobRender.sh <out.mp4|-> [from-to]   env: SCALE=0.35 + PROPS='{"post":{"ssaa":1}}' = a quick draft, C = concurrency, NOBUNDLE=1 keeps the bundle, SEQ=1 = frames as jpegs into <out> (a folder)
# needs the GPU line in LOCKS.md and tools/gpu_guard.ps1 running
set -e
cd "$(dirname "$0")/.."; source /c/Studio/Generations/tools/env.sh >/dev/null
B="$STUDIO_TMP/unrob-bundleR"; [ -n "$NOBUNDLE" ] || npx remotion bundle src/devUnrob.tsx --out-dir "$B" --log=error
[ "$1" = "-" ] || npx remotion render "$B" V "$1" ${2:+--frames=$2} ${SCALE:+--scale=$SCALE} ${PROPS:+--props="$PROPS"} --concurrency=${C:-3} --gl=angle --codec=h264 --crf=${CRF:-15} --image-format=jpeg --jpeg-quality=96 --muted --timeout=180000 --log=info
