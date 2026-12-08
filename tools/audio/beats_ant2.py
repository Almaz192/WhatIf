# What If video 01 "Ant" v2 beats for the sound (adapted from beats_ant.py): every frame the sound syncs to comes from
# the v2 edit itself. beats_ant2_dump.ts imports the same TS modules the render uses (ant2/timeline.ts, shots1_plan,
# shots23_plan + shots23_rain rainEvents, shots4_plan, shots5_plan, the cameras, the walk / run cycles) and prints
# them as JSON; this module bundles it with the app's esbuild, runs it in node and caches the result in
# videos/01-ant/audio_v2/beats.json (re-dumped whenever a source file is newer).
#   python tools/audio/beats_ant2.py          -> beat table (frame, seconds) + footfalls
#   python tools/audio/beats_ant2.py --dump   -> force a fresh dump first
import json
import math
import os
import subprocess
import sys
import tempfile
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
APP = os.path.join(ROOT, "app")
VID = os.path.join(ROOT, "videos", "01-ant")
AUD = os.path.join(VID, "audio_v2")
WORDS = os.path.join(VID, "voice", "words.json")
VOICE = os.path.join(VID, "voice", "voice.wav")
DUMP_TS = os.path.join(HERE, "beats_ant2_dump.ts")
CACHE = os.path.join(AUD, "beats.json")
SRC_DIRS = [os.path.join(APP, "src", d) for d in (os.path.join("videos", "ant2"), "engine", "cast", "world")]
FPS = 30


def _newest_source():
    t = max(os.path.getmtime(DUMP_TS), os.path.getmtime(WORDS))
    for d in SRC_DIRS:
        for fn in os.listdir(d):
            if fn.endswith((".ts", ".tsx")):
                t = max(t, os.path.getmtime(os.path.join(d, fn)))
    return t


def dump(force=False):
    """(re)build beats.json from the edit; falls back to the cached file if node / esbuild are unavailable"""
    if not force and os.path.exists(CACHE) and os.path.getmtime(CACHE) >= _newest_source():
        return json.load(open(CACHE, encoding="utf-8"))
    esb = os.path.join(APP, "node_modules", ".bin", "esbuild.cmd" if os.name == "nt" else "esbuild")
    with tempfile.TemporaryDirectory() as td:
        out = os.path.join(td, "dump.cjs")
        try:
            subprocess.run([esb, DUMP_TS, "--bundle", "--platform=node", "--format=cjs", f"--outfile={out}", "--log-level=error"],
                           check=True, capture_output=True, text=True, cwd=APP)
            r = subprocess.run(["node", out], check=True, capture_output=True, text=True, cwd=APP)
        except (OSError, subprocess.CalledProcessError) as e:
            if os.path.exists(CACHE):
                print(f"beats_ant2: dump failed ({e}); using the cached {CACHE}", file=sys.stderr)
                return json.load(open(CACHE, encoding="utf-8"))
            raise
    d = json.loads(r.stdout.strip().splitlines()[-1])
    os.makedirs(AUD, exist_ok=True)
    json.dump(d, open(CACHE, "w", encoding="utf-8"))
    return d


def _arr(a, w=3):
    return np.array([p if p is not None else [np.nan] * w for p in a], float)


class Beats:
    """B = all named beats (prefixed by owner: seg_*, s1_*, s23_*, db_*, rb_*, s4_*, k2_*, s5_*, k5_*, ...);
    fr = per-frame arrays; footfalls(); camera helpers (distance / pan of a world point from the camera at a frame)."""

    def __init__(self, force=False):
        d = self.d = dump(force)
        self.TOTAL = int(d["TOTAL"])
        self.DUR = self.TOTAL / FPS
        self.SEG = {k: int(v) for k, v in d["SEG"].items()}
        B = {}
        for pre, key in (("seg", "SEG"), ("s1", "B1"), ("s23", "B23"), ("db", "DB"), ("rb", "R_BEATS"), ("rd", "R"), ("s4", "B4"), ("k2", "K2"),
                         ("s5", "B5"), ("sh5", "S5"), ("k5", "K5"), ("dant", "DEW_ANT")):
            for k, v in d[key].items():
                if isinstance(v, (int, float)):
                    B[f"{pre}_{k}"] = int(round(v))
        for k in ("A_END", "BOLT0", "BOLT1", "CRAWL0", "CRAWL1", "HIDE0", "EXHALE", "SPIN0", "SPIN1", "WALK_IN0", "WALK_IN1", "ARRIVE", "GIANT_ON", "VOICE_END"):
            B[k.lower()] = int(d[k])
        for i, f in enumerate(d["DRUM"]):
            B[f"drum{i}"] = int(f)
        self.B = B
        self.impacts = d["IMPACTS"]
        self.puffs = d["PUFFS"]
        self.crumbs = d["CRUMBS"]
        F = self.F = d["frames"]
        nul = lambda a: np.array([np.nan if x is None else x for x in a], float)
        self.fr = {k: nul(F[k]) for k in ("camFov", "heroK", "shiver", "shK", "ant1", "colLead", "antRain", "bridge", "drip", "frost")}
        self.cam_pos, self.cam_look = _arr(F["camPos"]), _arr(F["camLook"])
        self.hero_pos = _arr(F["heroPos"])
        self.ant1_pos = _arr(F["ant1Pos"])
        self.dog_nose = _arr(F["dogNose"])
        self.walker_pos = _arr(F["walkerPos"])
        g = lambda key, sub, dflt=np.nan: np.array([x[sub] if x is not None else dflt for x in F[key]], float)
        for sub in ("ears", "taut", "speed", "body", "neck", "yaw", "roll"):
            self.fr[f"dog_{sub}"] = g("dog", sub, 0.0)
        for sub in ("pull", "wobble", "foot"):
            self.fr[f"drop_{sub}"] = g("drop", sub, 0.0)
        for key in ("cA", "cB1", "cB2"):
            self.fr[f"{key}_v"] = g(key, "v", 0.0)
            self.fr[f"{key}_s"] = g(key, "s")
            self.fr[f"{key}_near"] = np.array([x["near"] if x is not None else [np.nan] * 4 for x in F[key]], float)
        self.fr["cA_rev"] = g("cA", "rev", 0.0)
        self.fr["ant5_v"] = g("ant5", "v", 0.0)
        self.fr["ant5_ant"] = g("ant5", "ant", 0.0)
        self.words = json.load(open(WORDS, encoding="utf-8"))["words"]
        S = self.SEG
        self.shots = [("s1 shrink", 0, B["s1_f1"]), ("s1 ant", B["s1_f1"], B["s1_front"]), ("s1 coin", B["s1_front"], B["s1_walk"]), ("s1 walk", B["s1_walk"], B["s1_stomp"] - 6),
                      ("s1 giant", B["s1_stomp"] - 6, B["s1_tilt"]), ("s1 tilt", B["s1_tilt"], B["s1_down"]), ("s1 dog", B["s1_down"], S["rain"]),
                      ("s2 sky+D1", S["rain"], B["rd_D2"] - 30), ("s2 glass drop", B["rd_D2"] - 30, B["rd_D3"]), ("s2 knock+run", B["rd_D3"], B["rb_DIVE1"]),
                      ("s2 leaf", B["rb_DIVE1"], S["dew"]), ("s3 dew", S["dew"], B["db_reach2"]), ("s3 gum+glue", B["db_reach2"], B["db_slip"]), ("s3 fall in", B["db_slip"], S["monster"]),
                      ("s4 antennae", S["monster"], B["a_end"]), ("s4 legs+bus", B["a_end"], B["bolt0"]), ("s4 500 km/h", B["bolt0"], B["spin1"]),
                      ("s4 head+fangs", B["spin1"], B["crawl0"]), ("s4 hide+train", B["crawl0"], S["cold"]), ("s5 sunset", S["cold"], B["sh5_thermal"]),
                      ("s5 thermal", B["sh5_thermal"], B["sh5_night"]), ("s5 crumb", B["sh5_night"], B["s5_every"]), ("s5 night", B["s5_every"], B["sh5_dawn"]),
                      ("s5 dawn", B["sh5_dawn"], self.TOTAL)]
        self.scenes = [("1 street", 0, S["rain"]), ("2 rain", S["rain"], S["dew"]), ("3 dew", S["dew"], S["monster"]), ("4 monster", S["monster"], S["cold"]),
                       ("5 cold", S["cold"], self.TOTAL)]
        self.cuts = [S["rain"], S["dew"], S["monster"], B["a_end"], S["cold"], B["sh5_thermal"], B["sh5_night"], B["sh5_dawn"]]

    # ---------------------------------------------------------------- camera geometry
    def cam_speed(self, scaled=True):
        """camera speed per frame (in hero heights per second when scaled: AU/s divided by the hero scale)"""
        v = np.linalg.norm(np.diff(self.cam_pos, axis=0), axis=1) * FPS
        v = np.nan_to_num(np.concatenate([v, v[-1:]]))
        if scaled:
            v = v / np.maximum(self.fr["heroK"], 1.0)
        for f in self.cuts:
            for k in (f - 1, f):
                if 0 < k < len(v):
                    v[k] = v[k - 1]
        return v

    def cam_turn(self):
        """camera look-direction angular speed per frame (rad/s)"""
        d = self.cam_look - self.cam_pos
        d = d / (np.linalg.norm(d, axis=1, keepdims=True) + 1e-9)
        a = np.arccos(np.clip(np.sum(d[1:] * d[:-1], axis=1), -1, 1)) * FPS
        a = np.nan_to_num(np.concatenate([a, a[-1:]]))
        for f in self.cuts:
            for k in (f - 1, f):
                if 0 < k < len(a):
                    a[k] = a[k - 1]
        return a

    def rel(self, f, p):
        """(distance, pan -1..1, in-front 0..1) of world point p seen from the camera at frame f"""
        f = int(min(max(f, 0), self.TOTAL - 1))
        c, lk = self.cam_pos[f], self.cam_look[f]
        p = np.asarray(p, float)
        if not np.isfinite(c).all() or not np.isfinite(p).all():
            return 1e3, 0.0, 0.0
        fwd = lk - c
        fwd = fwd / (np.linalg.norm(fwd) + 1e-9)
        right = np.cross(fwd, [0.0, 1.0, 0.0])
        right = right / (np.linalg.norm(right) + 1e-9)
        v = p - c
        dist = float(np.linalg.norm(v))
        u = v / (dist + 1e-9)
        return dist, float(np.clip(np.dot(u, right) * 1.1, -1, 1)), float(max(0.0, np.dot(u, fwd)))

    def hero_rel(self, f, up=0.2):
        f = int(min(max(f, 0), self.TOTAL - 1))
        h = self.hero_pos[f]
        k = self.fr["heroK"][f]
        d, p, fr_ = self.rel(f, h + [0, up * k, 0])
        return d / max(k, 1.0), p, fr_

    # ---------------------------------------------------------------- walkers
    def footfalls(self, gait="walk", f0=0, f1=None, wmin=0.3, key=None, period=None):
        """heel strikes (fractional frame, weight 0..1, side) of a walk / run / scramble layer (rig.ts: heel strikes at
        t = period / 4 + k period / 2)"""
        per = float(period or self.d["RUN" if gait == "run" else "WALK"]["period"])
        if gait == "scramble":
            per = period or 0.5
        arr = self.F[key or gait]
        f1 = self.TOTAL if f1 is None else f1
        out = []
        for f in range(max(1, f0), min(f1, len(arr))):
            a, b = arr[f - 1], arr[f]
            if a is None or b is None:
                continue
            ta, tb = float(a["t"]), float(b["t"])
            if tb <= ta or tb - ta > 0.5:
                continue
            w = 0.5 * (float(a["w"]) + float(b["w"]))
            ka, kb = math.floor((ta - per / 4) / (per / 2)), math.floor((tb - per / 4) / (per / 2))
            for k in range(ka + 1, kb + 1):
                tk = per / 4 + k * per / 2
                ff = (f - 1) + (tk - ta) / (tb - ta)
                if w >= wmin:
                    out.append((ff, w, k % 2))
        return out

    def walker_steps(self):
        """the giant dog-walker's heel strikes while she comes in (slow motion) up to the stomp: (frame, world pos)"""
        out = []
        for ff, w, side in self.footfalls("walk", self.B["giant_on"], self.B["s1_stomp"] + 2, 0.5, key="walker"):
            f = int(min(ff, self.TOTAL - 1))
            out.append((ff, self.walker_pos[f]))
        return out

    def speech(self):
        return [(float(w["start"]), float(w["end"])) for w in self.words]


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:  # noqa
        pass
    bt = Beats(force="--dump" in sys.argv)
    print(f"TOTAL {bt.TOTAL} frames = {bt.DUR:.3f} s")
    for k, v in sorted(bt.B.items(), key=lambda kv: kv[1]):
        print(f"  {v:5d}  {v / FPS:7.3f}  {k}")
    for g in ("walk", "run", "scramble"):
        ff = bt.footfalls(g)
        print(f"footfalls {g}: {len(ff)}: " + " ".join(f"{x[0]:.1f}" for x in ff))
    print("walker steps:", " ".join(f"{t:.1f}" for t, _ in bt.walker_steps()))
    print("rain impacts:", len(bt.impacts))


if __name__ == "__main__":
    main()
