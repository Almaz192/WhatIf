#!/usr/bin/env bash
# captions.json from voice/words.json + groups.txt; the hook is the title (no captions), the Italian line shows only its translation
cd "$(dirname "$0")/../../.."; V=videos/19-read-by-touch
python ../Generations/tools/captions/make_captions.py $V/voice/words.json $V/captions --manual $V/captions/groups.txt --drop "What if you could" --drop "read any book" --drop "just by touching it?" --drop "That's" --drop "the truth" --drop "That's a lie" --max-px 960
python - $V/captions/captions.json <<'P'
import json,sys
p=sys.argv[1]; d=json.load(open(p,encoding="utf8")); g=d["groups"]
i=next(i for i,x in enumerate(g) if x["text"].startswith("Hai la")); g[i]={"text":"Your shoe's untied","f0":g[i]["f0"],"f1":g[i+1]["f0"]-2,"sub":True}
json.dump(d,open(p,"w",encoding="utf8"),indent=1,ensure_ascii=False); print("sub",g[i])
P
