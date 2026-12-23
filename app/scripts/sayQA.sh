#!/usr/bin/env bash
# What If 16: sayQA.mjs in the common GPU slot.  A=3 bash scripts/sayQA.sh coplanar 390 512 ...   |   A=3 bash scripts/sayQA.sh flicker 0.25 390 ...
cd "$(dirname "$0")/.."; source ../../Generations/tools/env.sh >/dev/null; L="$STUDIO_TMP/whatif16-stills.slot"
until mkdir "$L" 2>/dev/null; do sleep 3; done; trap 'rm -rf "$L"' EXIT; echo "qa $(date +%H:%M:%S)" > "$L/who"; node scripts/sayQA.mjs "$@" 2>&1 | cut -c1-260 | head -${LINES_MAX:-60}
