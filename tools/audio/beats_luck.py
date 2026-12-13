# What If 08 "Infinite Luck" beats for the sound (a copy of beats_hole.py, which stays untouched): the timeline
# (luck/timeline.ts: SEG, W word beats, TOTAL, VOICE_END) and the shot table of WiLuck (shotsA, shotsB) come from
# the edit itself: beats_luck_dump.ts is bundled with the app's esbuild, run in node and cached in
# videos/08-infinite-luck/audio/beats.json (re-dumped whenever a source file is newer). If the shot modules do not
# build, the timeline alone is dumped (core mode). The event frames the picture agents / the coordinator reported are
# in EVENTS (absolute frames); a cue asks beat(name, default).
#   python tools/audio/beats_luck.py          -> segment + event table
#   python tools/audio/beats_luck.py --dump   -> force a fresh dump first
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
VID = os.path.join(ROOT, "videos", "08-infinite-luck")
AUD = os.path.join(VID, "audio")
WORDS = os.path.join(VID, "voice", "words_v2.json")      # draft 3: the voice with the silent windows
VOICE = os.path.join(VID, "voice", "voice_v2.wav")
DUMP_TS = os.path.join(HERE, "beats_luck_dump.ts")
CACHE = os.path.join(AUD, "beats.json")
IDIR = os.path.join(APP, "src", "videos", "luck")
SRC_DIRS = [IDIR, os.path.join(APP, "src", "engine")]
MODS = ["shotsA", "shotsB"]
FPS = 30

# the event frames of the picture (absolute; read from shots*.tsx / the agents' reports); sfx_luck.py reads them as BT.EV
EVENTS = dict(coin_pick=232, scribble0=404, scribble1=441, slap=492, spot=738, hush0=760, hush1=863, ball_leave=842, slow0=863, swish=877, bang=908,
              bill=1082, cashbox=1088, painting=1091, magn_drop=1134, magn_table=1141, magn_floor=1160, ticks=[1182, 1191, 1200, 1209, 1218],
              claw0=1222, claw_grab=1234, claw_drop=1250, claw1=1250, toy_out=1258, bus0=1266, bus1=1276, coin_back=1715, rain0=1804, rain_full=1817,
              wings0=1838, land=1849, flyoff=1904, laugh0=1888, laugh1=1925, foot0=2056, foot1=2092)
# THE FRIEND RULE: his bad luck has NO sound (F 510, phone slip 944/958, bike theft 1122-1172, bus doors in his face 1296-1304): nothing is placed there.

_NORM = re.compile(r"[^\w]|_", re.UNICODE)
_ANCHOR = re.compile(r"^(?:@(-?\d+(?:\.\d+)?)|([^#>@]+?)(?:#(\d+))?(>)?)\s*([+-]\s*\d+)?$")
CORE_TS = (
    'import { SEG, W, TOTAL, VOICE_END, TAIL, FPS, EXT, TOTAL_NEW } from "../../app/src/videos/luck/timeline";\n'
    'console.log(JSON.stringify({ FPS, SEG, W, TOTAL, VOICE_END, TAIL, EXT, TOTAL_NEW, errors: ["core dump only: the shot modules did not build"], EVC: {}, mods: [], shots: [] }));\n')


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
    return f'require("../../app/src/videos/luck/{name}")'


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
    print("beats_luck: dumping the edit (esbuild + node) ...", file=sys.stderr, flush=True)
    with tempfile.TemporaryDirectory() as td:
        try:
            d = _node(_bundle(td, _source(MODS)))
            d["mode"] = "full" if not d["errors"] else "partial"
        except (OSError, subprocess.CalledProcessError) as e:
            msg = "; ".join(l.strip() for l in (getattr(e, "stderr", "") or "").splitlines() if "rror" in l)[:400]
            print(f"beats_luck: the shot dump failed ({msg}); timeline only", file=sys.stderr)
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
    """SEG (segment starts + end), W (word beats), TOTAL, VOICE_END, the picture fade FADE0-FADE1 (no picture fade in 08), words (words.json), at("word#n>+off"), beat(name, default), shots [(id, a, b, xfade)],
    scenes [(name, a, b)], cuts."""

    def __init__(self, force=False):
        d = self.d = dump(force)
        self.mode, self.errors = d.get("mode", "full"), d.get("errors", [])
        # DRAFT 3: the picture / voice got silent windows (timeline.ts EXT). SEG_OLD / W_OLD / EV (EVENTS) stay in OLD (v1) frames, SEG / W / B / shots / TOTAL
        # are in NEW frames (toNew); the cue lists author old-frame events through toNew and the window events directly in new frames.
        self.EXT = [(e["id"], int(e["at"]), int(e["len"])) for e in d["EXT"]]
        self.TOTAL_OLD = int(d["TOTAL"])
        self.TOTAL = int(d["TOTAL_NEW"])
        self.DUR = self.TOTAL / FPS
        self.VOICE_END = self.toNew(int(d["VOICE_END"]))
        self.FADE0, self.FADE1 = self.TOTAL - 20, self.TOTAL - 1   # no picture fade (the video loops): only the music fades here
        self.SEG_OLD = {k: int(v) for k, v in d["SEG"].items()}
        self.W_OLD = {k: int(v) for k, v in d["W"].items()}
        self.SEG = {k: (self.TOTAL if k == "end" else self.toNew(v)) for k, v in self.SEG_OLD.items()}
        self.W = {k: self.toNew(v) for k, v in self.W_OLD.items()}
        self.words = json.load(open(WORDS, encoding="utf-8"))["words"]
        self._index = {}
        for w in self.words:
            self._index.setdefault(norm(w["w"]), []).append(w)
        B = {f"seg_{k}": v for k, v in self.SEG.items()}
        B.update({f"w_{k}": v for k, v in self.W.items()})
        B.update({k: self.toNew(v) for k, v in EVENTS.items() if isinstance(v, int)})
        B.update({f"ext_{i}": self.toNew(a) - n for i, a, n in self.EXT})
        self.EV = EVENTS                                          # OLD frames
        B.update({f"c_{k}": int(v) for k, v in d.get("EVC", {}).items()})
        self.B = B
        # shots: main shots mapped (a -> toNew(a); b -> just after the mapped last frame, so a shot before a window ends where the window starts); + one pseudo-shot per window
        sh = [(s[0], self.toNew(int(s[1])), self.toNew(int(s[2]) - 1) + 1, int(s[3])) for s in d.get("shots", [])]
        sh += [(f"ext-{i}", self.toNew(a) - n, self.toNew(a), 0) for i, a, n in self.EXT]
        self.shots = sorted(sh, key=lambda t: t[1])
        segs = sorted(((k, v) for k, v in self.SEG.items() if k != "end"), key=lambda kv: kv[1])
        self.scenes = [(k, a, (segs[i + 1][1] if i + 1 < len(segs) else self.TOTAL)) for i, (k, a) in enumerate(segs)]
        self.cuts = sorted({a for _s, a, _b, x in self.shots if a > 0 and not x})

    def toNew(self, f):
        """old (v1) frame -> new frame: f + the lengths of all windows with at <= f (ints and fractional frames)"""
        return f + sum(n for _i, a, n in self.EXT if a <= f)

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
