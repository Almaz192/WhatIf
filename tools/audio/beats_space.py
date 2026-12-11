# What If 06 "No Spacesuit" beats for the sound (a copy of beats_sleep.py, which stays untouched): the timeline
# (space/timeline.ts: SEG, W word beats, TOTAL, VOICE_END) and the shot table of WiSpace (shotsA-D) come from
# the edit itself: beats_space_dump.ts is bundled with the app's esbuild, run in node and cached in
# videos/06-no-spacesuit/audio/beats.json (re-dumped whenever a source file is newer). If the shot modules do not
# build, the timeline alone is dumped (core mode). The event frames the picture agents / the coordinator reported are
# in EVENTS (absolute frames); a cue asks beat(name, default).
#   python tools/audio/beats_space.py          -> segment + event table
#   python tools/audio/beats_space.py --dump   -> force a fresh dump first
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
VID = os.path.join(ROOT, "videos", "06-no-spacesuit")
AUD = os.path.join(VID, "audio")
WORDS = os.path.join(VID, "voice", "words.json")
VOICE = os.path.join(VID, "voice", "voice.wav")
DUMP_TS = os.path.join(HERE, "beats_space_dump.ts")
CACHE = os.path.join(AUD, "beats.json")
IDIR = os.path.join(APP, "src", "videos", "space")
SRC_DIRS = [IDIR, os.path.join(APP, "src", "engine")]
MODS = ["shotsA", "shotsB", "shotsC", "shotsD"]
FPS = 30

# the event frames the picture agents reported (absolute frames, 2026-12-09, videos/06-no-spacesuit/audio/EVENTS.md); the
# cues in sfx_space.py read them with beat(name, default). Frames below are taken from EVENTS.md (checked against shots*.tsx).
# v3 (2026-12-11): the myth montage + the NASA beat + the new ending have NO picture yet (the dump has an "M-stub" shot for 126-325):
# every value below is a GUESS from the words / the v3 shot table; the coordinator will send the exact frames, then edit THIS dict only.
EVENTS = {
    # A1b: the cord (no rail any more): it snaps tight (shotsA_open TAUT = OUT0 + 42)
    "cord_taut": 107,
    # sM myth montage (black and white, old-cartoon sounds): words: eyes 142, pop 152, blood 177, boils 187, and 210, explode 215-224
    # (read from shotsA_myth.tsx MYTH_EVENTS: eyesPop W.mPop, steamStart M2_0 = W.mBlood - 3, steamEnd M3_0 - 1, inflateStart M3_0 = W.mExplode - 9, bang W.mExplode + 2)
    "m_start": 126,          # hard cut into the montage (the projector starts)
    "m_pop": 152,            # eyes shoot out on springs: cork pop (W.mPop)
    "m_wobble": 163,         # the eyes bob on the springs, a second smaller boing
    "m_kettle_on": 177,      # blood boils: the kettle starts to sing + bubbling (W.mBlood); M2 starts at 174
    "m_steam": 175,          # steam jets from both ears: first puff (steamStart = 174), the next ones every ~9 frames
    "m_kettle_off": 205,     # steamEnd (M3_0 - 1): the kettle part ends
    "m_inflate": 206,        # inflateStart (M3_0): the rubber stretch / inflate squeak starts (ends at the bang)
    "m_bang": 217,           # the balloon pops (W.mExplode + 2), confetti follows
    "m_cut": 246,            # SEG.sN: everything cuts to a short clean silence
    # sN NASA says no (colour back, silence + a small ding)
    "n_ding": 252,           # the ding / soft title hit on "NASA" (W.nasaSays)
    "n_pat1": 259, "n_pat2": 265, "n_pat3": 271, "n_pat4": 277,   # chest pats (CHEST in shotsA_myth.tsx)
    "n_pat5": 290, "n_pat6": 296,                                  # both hands on the sides of the head (HEADP)
    "n_shrug": 303,          # a relieved little shrug (wShrug ss(300, 310))
    # s11 end: the chamber (shotsD: POP = W.lost 2231, B_END = W.woke - 7 = 2254, LEVER = B_END + 6, C_END = W.cameBack - 10 = 2292, MIST0 = C_END - 4)
    "c_buzz1": 2233, "c_buzz2": 2247, "c_buzz3": 2261, "c_buzz4": 2275,   # the alarm bursts follow the pulsing red lamps (POP + 2 .. LEVER + 28)
    "c_lever": 2260,         # the lever clunks
    "c_air": 2289,           # the air mist pours into the chamber (MIST0 + 1)
    "c_wake": 2299,          # the head comes up (MIST0 + 9..20): a soft gasp
    "c_wave": 2310,          # he waves (MIST0 + 21..28)
}


def v2(f):
    """a draft-2 (script v2) frame -> the same moment in v3. Kept blocks only: A1 0-126 as is, 127-1203 +198, 1306-2019 +95,
    the 1960s hall 2167-2307 -53. The removed scenes (sB 1204-1305, s10 2020-2166) and anything after 2307 raise."""
    if f <= 126:
        return f
    if 127 <= f <= 1203:
        return f + 198
    if 1306 <= f <= 2019:
        return f + 95
    if 2167 <= f <= 2307:
        return f - 53
    raise ValueError(f"v2 frame {f} is in a scene that was removed in v3 (or moved by the picture): give it a new anchor")

_NORM = re.compile(r"[^\w]|_", re.UNICODE)
_ANCHOR = re.compile(r"^(?:@(-?\d+(?:\.\d+)?)|([^#>@]+?)(?:#(\d+))?(>)?)\s*([+-]\s*\d+)?$")
CORE_TS = (
    'import { SEG, W, TOTAL, VOICE_END, TAIL, FPS } from "../../app/src/videos/space/timeline";\n'
    'console.log(JSON.stringify({ FPS, SEG, W, TOTAL, VOICE_END, TAIL, errors: ["core dump only: the shot modules did not build"], EVC: {}, mods: [], shots: [] }));\n')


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
    return f'require("../../app/src/videos/space/{name}")'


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
    print("beats_space: dumping the edit (esbuild + node) ...", file=sys.stderr, flush=True)
    with tempfile.TemporaryDirectory() as td:
        try:
            d = _node(_bundle(td, _source(MODS)))
            d["mode"] = "full" if not d["errors"] else "partial"
        except (OSError, subprocess.CalledProcessError) as e:
            msg = "; ".join(l.strip() for l in (getattr(e, "stderr", "") or "").splitlines() if "rror" in l)[:400]
            print(f"beats_space: the shot dump failed ({msg}); timeline only", file=sys.stderr)
            try:
                d = _node(_bundle(td, CORE_TS))
                d["mode"] = "core"
                d["errors"].append(msg)
                if os.path.exists(CACHE):             # keep the last good shot table (the picture agents may be mid-edit)
                    old = json.load(open(CACHE, encoding="utf-8"))
                    if old.get("shots"):
                        d["shots"], d["mods"], d["EVC"] = old["shots"], old.get("mods", []), old.get("EVC", {})
                        d["mode"] = "stale-shots"
                        print("beats_space: kept the cached shot table (timeline is fresh)", file=sys.stderr)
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
