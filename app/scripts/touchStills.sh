#!/usr/bin/env bash
# What If 19: one sheet of stills; one user of the GPU at a time (the same slot as What If 18, waits by itself).  bash scripts/touchStills.sh <letter> <out.jpg> <frame | frame:px,py,pz:lx,ly,lz:fov> ... (up to 8)
#   entry = src/dev19<letter>.tsx, composition V.   env: COLS=4 SCALE=0.33 NOBUNDLE=1 (code unchanged since the last call)
cd "$(dirname "$0")/.."; source ../../Generations/tools/env.sh >/dev/null
A=$1; O=$2; shift 2; L="$STUDIO_TMP/whatif18-stills.slot"; mkdir -p "$(dirname "$O")"
tasklist 2>/dev/null | grep -qi "FortniteClient-Win64-Shipping" && { echo "Fortnite is running: no stills"; exit 3; }
grep "GPU-рендер" ../../Generations/docs/LOCKS.md | grep -qv whatif19 && { echo "a video is rendering (docs/LOCKS.md): no stills now, wait and retry"; exit 5; }
n=0; until mkdir "$L" 2>/dev/null; do n=$((n+1)); [ $n -gt 90 ] && { echo "slot busy ($(cat "$L/who" 2>/dev/null)): try again later"; exit 4; }; sleep 5; done
trap 'rm -rf "$L"' EXIT; echo "19 agent $A $(date +%H:%M:%S)" > "$L/who"
ENTRY=src/dev19$A.tsx B=touch$A T=touch$A COLS=${COLS:-4} timeout 280 node scripts/midStills.mjs "$O" V "$@" 2>&1 | cut -c1-300 | head -40
