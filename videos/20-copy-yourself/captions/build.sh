#!/usr/bin/env bash
# captions.json from voice/words.json + groups.txt; the hook is the title (no captions)
cd "$(dirname "$0")/../../.."; V=videos/20-copy-yourself
python ../Generations/tools/captions/make_captions.py $V/voice/words.json $V/captions --manual $V/captions/groups.txt --drop "What if you could" --drop "copy yourself?" --max-px 960
