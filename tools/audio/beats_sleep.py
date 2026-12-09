# What If 05 "No Sleep" beats for the sound (a copy of beats_ten.py, which stays untouched): the timeline
# (sleep/timeline.ts: SEG, W word beats, TOTAL, VOICE_END) and the merged shot table of WiSleep (shotsA-E) come from
# the edit itself: beats_sleep_dump.ts is bundled with the app's esbuild, run in node and cached in
# videos/05-no-sleep/audio/beats.json (re-dumped whenever a source file is newer). If the shot modules do not
# build, the timeline alone is dumped (core mode). The event frames the picture agents / the coordinator reported are
# in EVENTS (absolute frames); a cue asks beat(name, default).
#   python tools/audio/beats_sleep.py          -> segment + event table
#   python tools/audio/beats_sleep.py --dump   -> force a fresh dump first
import json
import os
import re
import subprocess
import sys
import tempfile
import unicodedata

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
APP = os.path.join(ROOT, "app")
VID = os.path.join(ROOT, "videos", "05-no-sleep")
AUD = os.path.join(VID, "audio")
WORDS = os.path.join(VID, "voice", "words.json")
VOICE = os.path.join(VID, "voice", "voice.wav")
DUMP_TS = os.path.join(HERE, "beats_sleep_dump.ts")
CACHE = os.path.join(AUD, "beats.json")
IDIR = os.path.join(APP, "src", "videos", "sleep")
SRC_DIRS = [IDIR, os.path.join(APP, "src", "engine")]
MODS = ["shotsA", "shotsB", "shotsC", "shotsD", "shotsE", "shotsA2", "shotsB2", "shotsC2"]
FPS = 30

# the event frames the picture agents reported (absolute frames, 2026-12-09, videos/05-no-sleep/audio/EVENTS.md); the
# cues in sfx_sleep.py read them with beat(name, default). Frames below are taken from EVENTS.md (checked against shots*.tsx).
EVENTS = {}

_NORM = re.compile(r"[^\w]|_", re.UNICODE)
_ANCHOR = re.compile(r"^(?:@(-?\d+(?:\.\d+)?)|([^#>@]+?)(?:#(\d+))?(>)?)\s*([+-]\s*\d+)?$")
CORE_TS = (
    'import { SEG, W } from "../../app/src/videos/sleep/timeline";\n'
    'import { SEG2, W2, TOTAL, VOICE_END, TAIL, FPS, MAP } from "../../app/src/videos/sleep/timeline2";\n'
    'console.log(JSON.stringify({ FPS, SEG, W, SEG2, W2, MAP, TOTAL, VOICE_END, TAIL, errors: ["core dump only: the shot modules did not build"], EVC: {}, mods: [], shots: [] }));\n')


def norm(w):
    return _NORM.sub("", unicodedata.normalize("NFKD", w).lower())


def _newest_source():
    t = max(os.path.getmtime(DUMP_TS), os.path.getmtime(WORDS))
    for d in SRC_DIRS:
        for base, _dirs, files in os.walk(d):
            for fn in files:
                if fn.endswith((".ts", ".tsx")):
                    t = max(t, os.path.getmtime(os.path.join(base, fn)))
    return t


def _req(name):
    return f'require("../../app/src/videos/sleep/{name}")'


def _source(mods):
    return open(DUMP_TS, encoding="utf-8").read().replace("/*@MODS@*/", "\n  ".join(f'{m}: load("{m}", () => {_req(m)}),' for m in mods))


def _bundle(td, src, out="dump.cjs"):
    esb = os.path.join(APP, "node_modules", ".bin", "esbuild.cmd" if os.name == "nt" else "esbuild")
    o = os.path.join(td, out)
    subprocess.run([esb, "--bundle", "--platform=node", "--format=cjs", f"--outfile={o}", "--log-level=error", "--loader=tsx",
                    f"--sourcefile={DUMP_TS}"], check=True, capture_output=True, text=True, cwd=HERE, input=src)
    return o


def _node(o):
    r = subprocess.run(["node", o], check=True, capture_output=True, text=True, cwd=APP, encoding="utf-8")
    return json.loads(r.stdout.strip().splitlines()[-1])


def dump(force=False):
    if not force and os.path.exists(CACHE) and os.path.getmtime(CACHE) >= _newest_source():
        return json.load(open(CACHE, encoding="utf-8"))
    print("beats_sleep: dumping the edit (esbuild + node) ...", file=sys.stderr, flush=True)
    with tempfile.TemporaryDirectory() as td:
        try:
            d = _node(_bundle(td, _source(MODS)))
            d["mode"] = "full" if not d["errors"] else "partial"
        except (OSError, subprocess.CalledProcessError) as e:
            msg = "; ".join(l.strip() for l in (getattr(e, "stderr", "") or "").splitlines() if "rror" in l)[:400]
            print(f"beats_sleep: the shot dump failed ({msg}); timeline only", file=sys.stderr)
            try:
                d = _node(_bundle(td, CORE_TS))
                d["mode"] = "core"
                d["errors"].append(msg)
            except (OSError, subprocess.CalledProcessError):
                if os.path.exists(CACHE):
                    return json.load(open(CACHE, encoding="utf-8"))
                raise
    os.makedirs(AUD, exist_ok=True)
    json.dump(d, open(CACHE, "w", encoding="utf-8"))
    return d


class Beats:
    """SEG (segment starts + end), W (word beats), TOTAL, VOICE_END, the picture fade FADE0-FADE1 (WiSleep FadeOut:
    TOTAL-26 .. TOTAL-6), words (words.json), at("word#n>+off"), beat(name, default), shots [(id, a, b, xfade)],
    scenes [(name, a, b)], cuts."""

    def __init__(self, force=False):
        d = self.d = dump(force)
        self.mode, self.errors = d.get("mode", "full"), d.get("errors", [])
        self.TOTAL = int(d["TOTAL"])
        self.DUR = self.TOTAL / FPS
        self.VOICE_END = int(d["VOICE_END"])
        self.FADE0, self.FADE1 = self.TOTAL - 26, self.TOTAL - 6
        self.SEG = {k: int(v) for k, v in d["SEG"].items()}
        self.W = {k: int(v) for k, v in d["W"].items()}
        self.SEG2 = {k: int(v) for k, v in d.get("SEG2", {}).items()}
        self.W2 = {k: int(v) for k, v in d.get("W2", {}).items()}
        self.MAP = [(int(m["from"]), int(m["to"]), int(m["at"])) for m in d.get("MAP", [])]
        self.words = json.load(open(WORDS, encoding="utf-8"))["words"]
        self._index = {}
        for w in self.words:
            self._index.setdefault(norm(w["w"]), []).append(w)
        B = {f"seg_{k}": v for k, v in self.SEG.items()}
        B.update({f"w_{k}": v for k, v in self.W.items()})
        B.update(EVENTS)
        B.update({f"c_{k}": int(v) for k, v in d.get("EVC", {}).items()})
        self.B = B
        self.shots = [(s[0], int(s[1]), int(s[2]), int(s[3])) for s in d.get("shots", [])]
        segs = sorted(((k, v) for k, v in self.SEG.items() if k != "end"), key=lambda kv: kv[1])
        self.scenes = [(k, a, (segs[i + 1][1] if i + 1 < len(segs) else self.TOTAL)) for i, (k, a) in enumerate(segs)]
        self.cuts = sorted({a for _s, a, _b, x in self.shots if a > 0 and not x})

    def at(self, a):
        if isinstance(a, (int, float)):
            return int(a)
        m = _ANCHOR.match(a.strip())
        off = int(m.group(5).replace(" ", "")) if m.group(5) else 0
        if m.group(1) is not None:
            return int(round(float(m.group(1)) * FPS)) + off
        k, n = norm(m.group(2)), int(m.group(3) or 1)
        lst = self._index.get(k, [])
        if not 1 <= n <= len(lst):
            raise KeyError(f"words: {a!r} not found ({len(lst)} occurrence(s) of {k!r})")
        w = lst[n - 1]
        return int(round((w["end"] if m.group(4) else w["start"]) * FPS)) + off

    def beat(self, name, default, off=0):
        if name in self.B:
            return self.B[name] + off
        return self.at(default) + off

    def shot(self, prefix, default):
        """(from, to) of the first shot whose id starts with `prefix` (e.g. "D4b"), else `default`"""
        for s, a, b_, _x in self.shots:
            if s.startswith(prefix):
                return a, b_
        return default

    def word_spans(self):
        return [(float(w["start"]), float(w["end"])) for w in self.words]


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:  # noqa
        pass
    bt = Beats(force="--dump" in sys.argv)
    print(f"mode {bt.mode}; errors {bt.errors}; TOTAL {bt.TOTAL} ({bt.DUR:.3f} s), VOICE_END {bt.VOICE_END}, fade {bt.FADE0}-{bt.FADE1}")
    for name, a, b in bt.scenes:
        print(f"  {name:<5} {a:5d}-{b:<5d} " + ", ".join(f"{s}[{x},{y})" for s, x, y, _ in bt.shots if a <= x < b))


if __name__ == "__main__":
    main()
