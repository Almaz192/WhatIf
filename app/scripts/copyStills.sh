#!/usr/bin/env bash
# What If 20: one sheet of stills; one user of the GPU at a time (the same slot as What If 18 / 19, waits by itself up to ~9 min).
#   bash scripts/copyStills.sh <letter> <out.jpg> <frame | frame:px,py,pz:lx,ly,lz:fov> ... (up to 8)     entry = src/dev20<letter>.tsx, composition V
#   env: COLS=4 SCALE=0.33 SSAA=1 NOBUNDLE=1 (code unchanged since the last call).   Give the Bash tool timeout 600000.
cd "$(dirname "$0")/.."; source ../../Generations/tools/env.sh >/dev/null
A=$1; O=$2; shift 2; L="$STUDIO_TMP/whatif18-stills.slot"; mkdir -p "$(dirname "$O")"
n=0; while :; do
  n=$((n+1)); [ $n -gt 105 ] && { echo "still busy (render: $(grep 'GPU-рендер' ../../Generations/docs/LOCKS.md); slot: $(cat "$L/who" 2>/dev/null)): go on with the code and try again"; exit 4; }
  if [ -e "$STUDIO_TMP/whatif20-hold" ] || tasklist 2>/dev/null | grep -qi "FortniteClient-Win64-Shipping" || grep "GPU-рендер" ../../Generations/docs/LOCKS.md | grep -qv whatif20; then sleep 5; continue; fi
  mkdir "$L" 2>/dev/null && break; sleep 5
done
trap 'rm -rf "$L"' EXIT; echo "20 agent $A $(date +%H:%M:%S)" > "$L/who"
ENTRY=src/dev20$A.tsx B=copy$A T=copy$A COLS=${COLS:-4} timeout 290 node scripts/midStills.mjs "$O" V "$@" 2>&1 | cut -c1-300 | head -40
