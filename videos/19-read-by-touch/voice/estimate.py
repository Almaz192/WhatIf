# Provisional word timing (no voice yet): text with [p=seconds] pauses -> words.json + captions source. Replaced by align.py words once the take exists.
import json, re, sys
RATE = 3.5   # words/s inside a phrase (Mike Mills in 16 and 17)
TEXT = """What if you could read any book just by touching it? [p=0.45]
You touch your math book. [p=0.25] You don't even open it. [p=0.35] Now you know math. [p=0.45]
You touch a karate book. [p=0.45] You break your desk. [p=0.75]
You touch your sister's diary. [p=0.7] You wish you hadn't. [p=0.6]
You touch an Italian dictionary. [p=0.35] At a little restaurant, [p=0.12] you order pizza in Italian so well, [p=0.2] the chef cries. [p=0.6]
You eat there every night. [p=0.35] One night, [p=0.15] a man leaves, [p=0.15] and a little black notebook falls out of his coat. [p=0.35] You pick it up to give it back. [p=0.45]
But you touched it. [p=0.45] And it's in Italian. [p=0.5]
Now you know everything. [p=0.35] Every name. [p=0.4] Every bank his gang robbed. [p=0.4] Where they hid the money. [p=0.55] Where they hid Tony. [p=1.45]
The man comes back. [p=0.55] Did you read it? [p=0.7]
I didn't even open it. [p=0.5] That's the truth. [p=0.7]
Do you speak Italian? [p=0.8] No. [p=0.6] That's a lie. [p=0.9]
He smiles. [p=0.6] He takes the notebook. [p=0.35] He walks to the door. [p=0.5] You can breathe again. [p=0.8]
Then he stops. [p=0.6] He doesn't turn around. [p=0.45] He just says something in Italian. [p=0.35] Really quietly. [p=0.8]
Hai la scarpa slacciata. [p=1.3]
And you look at your shoe."""
t, out = 0.12, []
for tok in TEXT.split():
    m = re.fullmatch(r"\[p=([\d.]+)\]", tok)
    if m: t += float(m[1]); continue
    d = (0.55 + 0.45 * min(3, len(re.sub(r"\W", "", tok)) / 4.7)) / RATE
    if tok in ("Hai", "la", "scarpa", "slacciata."): d *= 1.35
    out.append({"w": tok, "start": round(t, 3), "end": round(t + d * 0.92, 3)}); t += d
json.dump({"words": out}, open(sys.argv[1], "w", encoding="utf8"), ensure_ascii=False, indent=0)
print(len(out), "words,", round(t, 2), "s,", round(t * 30), "frames")
