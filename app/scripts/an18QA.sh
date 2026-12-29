#!/usr/bin/env bash
# What If 18: picture checks, same queue as an18Stills.sh.  bash scripts/an18QA.sh <letter> coplanar <frame> [frame...]   |   time <view> [view...] (needs the `hold` prop in dev18<letter>.tsx)
cd "$(dirname "$0")/.."; source ../../Generations/tools/env.sh >/dev/null
A=$1; shift; L="$STUDIO_TMP/whatif18own-stills.slot"
tasklist 2>/dev/null | grep -qi "FortniteClient-Win64-Shipping" && { echo "Fortnite is running: no stills"; exit 3; }
grep -q "GPU-рендер" ../../Generations/docs/LOCKS.md && { echo "a video is rendering (docs/LOCKS.md): wait and retry"; exit 5; }
find "$L" -maxdepth 0 -mmin +8 -exec rm -rf {} \; 2>/dev/null
n=0; until mkdir "$L" 2>/dev/null; do n=$((n+1)); [ $n -gt 90 ] && { echo "slot busy"; exit 4; }; sleep 5; done
trap 'rm -rf "$L"' EXIT; echo "agent $A QA $(date +%H:%M:%S)" > "$L/who"
ENTRY=src/dev18$A.tsx B=an18$A T=an18$A timeout 420 node scripts/an18QA.mjs "$@" 2>&1 | cut -c1-420 | head -150
