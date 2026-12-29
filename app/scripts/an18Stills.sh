#!/usr/bin/env bash
# What If 18: one sheet of half-size stills; one user at a time (waits for the slot by itself).  bash scripts/an18Stills.sh <letter> <out.jpg> <frame | frame:px,py,pz:lx,ly,lz:fov> ... (up to 8)
#   entry = src/dev18<letter>.tsx, composition V.   env: COLS=4 SCALE=0.33 NOBUNDLE=1 (code unchanged since the last call)
cd "$(dirname "$0")/.."; source ../../Generations/tools/env.sh >/dev/null
A=$1; O=$2; shift 2; L="$STUDIO_TMP/whatif18own-stills.slot"; mkdir -p "$(dirname "$O")"
tasklist 2>/dev/null | grep -qi "FortniteClient-Win64-Shipping" && { echo "Fortnite is running: no stills"; exit 3; }
grep -q "GPU-рендер" ../../Generations/docs/LOCKS.md && { echo "a video is rendering (docs/LOCKS.md): no stills now, wait and retry"; exit 5; }
find "$L" -maxdepth 0 -mmin +8 -exec rm -rf {} \; 2>/dev/null
n=0; until mkdir "$L" 2>/dev/null; do n=$((n+1)); [ $n -gt 90 ] && { echo "slot busy ($(cat "$L/who" 2>/dev/null)): try again later"; exit 4; }; sleep 5; done
trap 'rm -rf "$L"' EXIT; echo "agent $A $(date +%H:%M:%S)" > "$L/who"
ENTRY=src/dev18$A.tsx B=an18$A T=an18$A COLS=${COLS:-4} timeout 280 node scripts/midStills.mjs "$O" V "$@" 2>&1 | cut -c1-300 | head -40
