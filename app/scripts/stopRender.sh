#!/usr/bin/env bash
# What If 15: the silent picture, full size.  bash scripts/stopRender.sh <out.mp4> [from-to]   (needs the GPU line in LOCKS.md and tools/gpu_guard.ps1 running; NOBUNDLE=1 keeps the bundle)
set -e
cd "$(dirname "$0")/.."; source ../../Generations/tools/env.sh >/dev/null
B="$STUDIO_TMP/stop-bundleR"; [ -n "$NOBUNDLE" ] || npx remotion bundle src/devStop.tsx --out-dir "$B" --log=error
[ -z "$1" ] || npx remotion render "$B" V "$1" ${2:+--frames=$2} --concurrency=${C:-3} --gl=angle --codec=h264 --crf=15 --image-format=jpeg --jpeg-quality=96 --muted --timeout=180000 --log=info
