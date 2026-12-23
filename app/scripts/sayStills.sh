#!/usr/bin/env bash
# What If 16: one sheet of half-size stills; one user at a time (waits for the slot by itself).  bash scripts/sayStills.sh <1..5|all> <out.jpg> <frame | frame:px,py,pz:lx,ly,lz:fov> ... (up to 8)
#   env: COLS=4 SCALE=0.33 NOBUNDLE=1 (code unchanged since the last call)
cd "$(dirname "$0")/.."; source ../../Generations/tools/env.sh >/dev/null
A=$1; O=$2; shift 2; L="$STUDIO_TMP/whatif16-stills.slot"; [ "$A" = all ] && E=src/devSay.tsx || E=src/devSay$A.tsx
tasklist 2>/dev/null | grep -qi "FortniteClient-Win64-Shipping" && { echo "Fortnite is running: no stills"; exit 3; }
n=0; until mkdir "$L" 2>/dev/null; do n=$((n+1)); [ $n -gt 60 ] && { echo "slot busy for 5 minutes ($(cat "$L/who" 2>/dev/null)): try again later"; exit 4; }; sleep 5; done
trap 'rm -rf "$L"' EXIT; echo "agent $A $(date +%H:%M:%S)" > "$L/who"
ENTRY=$E B=say$A T=say$A COLS=${COLS:-4} timeout 280 node scripts/midStills.mjs "$O" V "$@" 2>&1 | cut -c1-300 | head -40
