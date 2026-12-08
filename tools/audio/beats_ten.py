# What If 04 "Ten Million" beats for the sound (a copy of beats_last.py, which stays untouched): the timeline
# (tenmil/timeline.ts: SEG, W word beats, TOTAL, VOICE_END) and the merged shot table of WiTen (shotsA-D) + agent C's EV table come from
# the edit itself: beats_ten_dump.ts is bundled with the app's esbuild, run in node and cached in
# videos/04-ten-million/audio/beats.json (re-dumped whenever a source file is newer). If the shot modules do not
# build, the timeline alone is dumped (core mode). The event frames the picture agents / the coordinator reported are
# in EVENTS (absolute frames); a cue asks beat(name, default).
#   python tools/audio/beats_ten.py          -> segment + event table
#   python tools/audio/beats_ten.py --dump   -> force a fresh dump first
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
VID = os.path.join(ROOT, "videos", "04-ten-million")
AUD = os.path.join(VID, "audio")
WORDS = os.path.join(VID, "voice", "words.json")
VOICE = os.path.join(APP, "public", "audio", "tenmil", "voice.wav")
DUMP_TS = os.path.join(HERE, "beats_ten_dump.ts")
CACHE = os.path.join(AUD, "beats.json")
IDIR = os.path.join(APP, "src", "videos", "tenmil")
SRC_DIRS = [IDIR, os.path.join(APP, "src", "engine")]
MODS = ["shotsA", "shotsB", "shotsC", "shotsD", "shotsC_plan"]
FPS = 30

# the event frames reported by the picture agents (absolute frames, 2026-12-06), checked against the final shot files
# (shotsA / shotsA8 / shotsB_motel / shotsB_diner / shotsD_s4 / shotsD_airport); agent C's beats come from its own
# table shotsC_plan.EV (dumped, prefixed "c_"), so they follow the edit by themselves.
EVENTS = {
    # s1 sidewalk (shotsA: F, bump(), doorAt())
    "a_bump": 0, "a_doors": 3, "a_bag0": 17, "a_bag1": 19, "a_bag2": 21, "a_bag3": 24, "a_coffee": 70, "a_coffee_land": 74, "a_splash": 78,
    "a_squat": 76, "a_grip": 82, "a_grunt": 86, "a_run": 90, "a_siren": 90, "a_screech0": 100, "a_screech0e": 114, "a_screech1": 118, "a_screech1e": 130,
    # s2 motel (shotsB_motel: LIFT, FLOOR, S2, MIRROR)
    "b_grab": 214, "b_up": 236, "b_bagdrop": 248, "b_floor0": 250, "b_floor1": 258, "b_floorlow": 262, "b_floordrop": 265,
    "b_vent0": 274, "b_vent1": 298, "b_closet0": 298, "b_closet1": 322, "b_curtain0": 322, "b_curtain1": 346,
    # s3 the B3a mirror, v4 (shotsB_motel MIRROR: hair = W.look - 30, sag = W.broke, the jacket tug W.wear .. W.jacket)
    "b_hair": 365, "b_sag": 401, "b_jacket": 435, "b_jacket1": 456,
    # s3 the gas station at night, v4 2026-12-07 (shotsB_gas: GAS_START = W.jacket + 12, WALK 452-514, DOOR_SHUT, pumpAt,
    # PAY, GLANCE, TAKE, DROP); footsteps = where the walk cycle's phase crosses a half period
    "g_step0": 472, "g_step1": 485, "g_step2": 499, "g_step3": 509, "g_door": 475, "g_pump": 482, "g_pocket": 508, "g_tray": 524, "g_slide1": 534, "g_glance": 524,
    "g_grab": 552, "g_pull1": 560, "g_lift": 568, "g_drawer0": 571, "g_drawer1": 578, "g_lay": 586, "g_shut0": 590, "g_shut1": 595,
    # s4 shave / road / town (shotsD_s4: ST, S4)
    "d_razor0a": 602, "d_razor0b": 616, "d_razor1a": 618, "d_razor1b": 627, "d_passport": 626, "d_page": 636, "d_carpass": 682,
    # s8 home (shotsA8: F)
    "a_pat": 1261, "a_click": 1295, "a_chime": 1297, "a_unfold": 1311, "a_shades": 1319,
    # s9 airport (shotsD_airport: S9, ALERT, stand)
    "d_steps0": 1332, "d_steps1": 1360, "d_fold": 1364, "d_scan": 1374, "d_alert": 1393, "d_stand": 1426, "d_drop": 1437, "d_aside": 1463,
    # s10 flashback, v4 (shotsB_gas): the bank back room (LOAD, STOP = W.yourTen, the red row STOP+1..+5 / her turn
    # STOP+5..+20), then the gas station shop (G10.d 1650: the footage on the counter monitor; cashier points W.camera2-8..;
    # FREEZE = W.saw - 1; zoom W.saw+4 .. W.yourFace+2); s11a the evidence bag
    "g_reach": 1486, "g_take": 1492, "g_hopper": 1500, "g_riffle0": 1502, "g_stop": 1618, "g_red1": 1624, "g_turn": 1623,
    "g_shop": 1650, "g_lean": 1654, "g_point0": 1674, "g_point1": 1682, "g_freeze": 1705, "g_zoom0": 1710, "g_zoom1": 1724, "g_crinkle": 1744,
    # s11b cuffs (shotsD_airport)
    "d_cuff0": 1812, "d_cuff1": 1817, "d_look": 1840,
}

_NORM = re.compile(r"[^\w]|_", re.UNICODE)
_ANCHOR = re.compile(r"^(?:@(-?\d+(?:\.\d+)?)|([^#>@]+?)(?:#(\d+))?(>)?)\s*([+-]\s*\d+)?$")
CORE_TS = (
    'import { SEG, W, TOTAL, VOICE_END, TAIL, FPS } from "../../app/src/videos/tenmil/timeline";\n'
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
    return f'require("../../app/src/videos/tenmil/{name}")'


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
    print("beats_ten: dumping the edit (esbuild + node) ...", file=sys.stderr, flush=True)
    with tempfile.TemporaryDirectory() as td:
        try:
            d = _node(_bundle(td, _source(MODS)))
            d["mode"] = "full" if not d["errors"] else "partial"
        except (OSError, subprocess.CalledProcessError) as e:
            msg = "; ".join(l.strip() for l in (getattr(e, "stderr", "") or "").splitlines() if "rror" in l)[:400]
            print(f"beats_ten: the shot dump failed ({msg}); timeline only", file=sys.stderr)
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
    """SEG (segment starts + end), W (word beats), TOTAL, VOICE_END, the picture fade FADE0-FADE1 (WiTen FadeOut:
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
