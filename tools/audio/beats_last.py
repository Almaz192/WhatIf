# What If 03 "Last Human" beats for the sound (pattern of beats_inv.py, which stays untouched): the timeline
# (lasthuman/timeline.ts: SEG, W word beats, TOTAL, VOICE_END) and the merged shot table of WiLast (shotsA-D) come from
# the edit itself: beats_last_dump.ts is bundled with the app's esbuild, run in node and cached in
# videos/03-last-human/audio/beats.json (re-dumped whenever a source file is newer). If the shot modules do not
# build, the timeline alone is dumped (core mode). The event frames the picture agents / the coordinator reported are
# in EVENTS (absolute frames); a cue asks beat(name, default).
#   python tools/audio/beats_last.py          -> segment + event table
#   python tools/audio/beats_last.py --dump   -> force a fresh dump first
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
VID = os.path.join(ROOT, "videos", "03-last-human")
AUD = os.path.join(VID, "audio")
WORDS = os.path.join(VID, "voice", "words.json")
VOICE = os.path.join(APP, "public", "audio", "lasthuman", "voice.wav")
DUMP_TS = os.path.join(HERE, "beats_last_dump.ts")
CACHE = os.path.join(AUD, "beats.json")
IDIR = os.path.join(APP, "src", "videos", "lasthuman")
SRC_DIRS = [IDIR, os.path.join(APP, "src", "engine")]
MODS = ["shotsA", "shotsB", "shotsC", "shotsD"]
FPS = 30

# the event frames reported by the coordinator / picture agents (absolute frames, 2026-12-04)
EVENTS = {
    # s1 bedroom
    "s1_eyes": 15, "s1_sit0": 16, "s1_sit1": 34, "s1_turn0": 31, "s1_turn1": 41, "s1_view0": 44, "s1_view1": 74, "s1_window": 74,
    # s2 crossroad
    "s2_pigeons_up0": 175, "s2_pigeons_up1": 186,
    # s3 phone
    "s3_raise": 227, "s3_bar0": 240, "s3_bar1": 244, "s3_bar2": 249, "s3_bar3": 253, "s3_noservice": 255,
    # s3b tower cabinet
    "s3b_amber": 316, "s3b_die0": 333, "s3b_die1": 336,
    # s4 control room
    "s4_horn": 379, "s4_beacons": 386, "s4_breaker0": 395, "s4_breaker1": 413, "s4_turbine": 428,
    "s4_light0": 437, "s4_light1": 440, "s4_light2": 443, "s4_emerg0": 438, "s4_emerg1": 447, "s4_panels": 446,
    # s4b city goes dark
    "s4b_down0": 481, "s4b_down1": 505, "s4b_clunk": 500, "s4b_gasp": 484, "s4b_milky0": 550, "s4b_milky1": 580,
    # s6 tap
    "s6_lever": 616, "s6_water": 622, "s6_sputter0": 627, "s6_sputter1": 640, "s6_drop0": 641, "s6_drop1": 652, "s6_jiggle0": 649, "s6_jiggle1": 657,
    # s6b pumps
    "s6b_cut": 689, "s6b_lamps": 690, "s6b_gauge0": 693, "s6b_gauge1": 707,
    # s7 store (agent D re-staging 801-841: frames may move)
    "s7_flies0": 756, "s7_flies1": 801, "s7_sniff0": 778, "s7_sniff1": 786, "s7_can0": 806, "s7_can1": 833, "s7_drop": 818, "s7_land": 823,
    "s7_scrape0": 838, "s7_scrape1": 877, "s7_bite": 851, "s7_chew0": 854, "s7_chew1": 875,
    # s8 roof
    "s8_drill0a": 896, "s8_drill0b": 912, "s8_drill1a": 917, "s8_drill1b": 930, "s8_down": 936, "s8_night": 962,
    # s9 bike
    "s9_swerve0": 1061, "s9_swerve1": 1118, "s9_exhale": 1124,
    # s10 highway
    "s10_hoof0": 1152, "s10_hoof1": 1200, "s10_doeStop": 1180, "s10_snort": 1186, "s10_grass": 1200,
    # s11 dinner
    "s11_clink0": 1262, "s11_clink1": 1298, "s11_down0": 1339, "s11_down1": 1353,
    # s12 finale
    "s12_lantern": 1510, "s12_pull": 1524,
}

_NORM = re.compile(r"[^\w]|_", re.UNICODE)
_ANCHOR = re.compile(r"^(?:@(-?\d+(?:\.\d+)?)|([^#>@]+?)(?:#(\d+))?(>)?)\s*([+-]\s*\d+)?$")
CORE_TS = (
    'import { SEG, W, TOTAL, VOICE_END, TAIL, FPS } from "../../app/src/videos/lasthuman/timeline";\n'
    'console.log(JSON.stringify({ FPS, SEG, W, TOTAL, VOICE_END, TAIL, errors: ["core dump only: the shot modules did not build"], mods: [], shots: [] }));\n')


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
    return f'require("../../app/src/videos/lasthuman/{name}")'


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
    print("beats_last: dumping the edit (esbuild + node) ...", file=sys.stderr, flush=True)
    with tempfile.TemporaryDirectory() as td:
        try:
            d = _node(_bundle(td, _source(MODS)))
            d["mode"] = "full" if not d["errors"] else "partial"
        except (OSError, subprocess.CalledProcessError) as e:
            msg = "; ".join(l.strip() for l in (getattr(e, "stderr", "") or "").splitlines() if "rror" in l)[:400]
            print(f"beats_last: the shot dump failed ({msg}); timeline only", file=sys.stderr)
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
    """SEG (segment starts + end), W (word beats), TOTAL, VOICE_END, the picture fade FADE0-FADE1 (WiLast FadeOut:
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
