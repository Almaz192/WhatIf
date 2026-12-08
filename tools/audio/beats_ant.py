# What If video 01 "Ant" beats for the sound (adapted from <ROOT>/GlitchHistory/tools/audio/beats_onoda.py): every frame the
# sound syncs to comes from the edit itself. beats_ant_dump.ts imports the same TS modules the render uses (timeline.ts
# word anchors, shots1_plan B / STOMPS / FEET / SH / TILT / DIVE, tags.tsx ANT_TAGS, shots23_plan B / BEAT3 / JAWS /
# drop3, shots45_beats B4, shots45_plan K4 / K5 / K_CENTI / K_ANT / the centipede curves / cameras, shots45 TH /
# END_FROM, the heroes' walk / run cycles) and prints them as JSON; this module bundles it with the app's esbuild, runs it
# in node and caches the result in videos/01-ant/audio/beats.json (re-dumped whenever a source file is newer).
#   python tools/audio/beats_ant.py          -> beat table (frame, seconds) + footfalls
#   python tools/audio/beats_ant.py --dump   -> force a fresh dump first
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
AUD = os.path.join(VID, "audio")
WORDS = os.path.join(VID, "voice", "words.json")
VOICE = os.path.join(VID, "voice", "voice.wav")
DUMP_TS = os.path.join(HERE, "beats_ant_dump.ts")
CACHE = os.path.join(AUD, "beats.json")
SRC_DIRS = [os.path.join(APP, "src", d) for d in (os.path.join("videos", "ant"), "engine", "cast", "world")]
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
                print(f"beats_ant: dump failed ({e}); using the cached {CACHE}", file=sys.stderr)
                return json.load(open(CACHE, encoding="utf-8"))
            raise
    d = json.loads(r.stdout.strip().splitlines()[-1])
    os.makedirs(AUD, exist_ok=True)
    json.dump(d, open(CACHE, "w", encoding="utf-8"))
    return d


# the two far passers-by of shot 1 (shots1.tsx Street1: <Giant from heading phase speed>, world/giants.tsx walk cycle:
# period 34 frames, hip = sin(ph) -> heel strikes at t = (0.25 + k / 2 - phase) * 34); mirrored here (not exported there)
ANT_U = 350.0
SHOT1_GIANTS = [dict(frm=(-110.0, 0.0, -4600.0), heading=0.0, phase=0.2, v=1.3 * ANT_U / 30), dict(frm=(190.0, 0.0, -6900.0), heading=0.0, phase=0.6, v=1.15 * ANT_U / 30)]


class Beats:
    """B = all named beats (prefixed by owner: seg_*, s1_*, s23_*, b3_*, s4_*, k4_*, k5_*, ...); fr = per-frame arrays;
    footfalls(); camera helpers (distance / pan of a world point from the camera at a frame)."""

    def __init__(self, force=False):
        d = self.d = dump(force)
        self.TOTAL = int(d["TOTAL"])
        self.DUR = self.TOTAL / FPS
        self.SEG = {k: int(v) for k, v in d["SEG"].items()}
        B = {}
        for pre, key in (("seg", "SEG"), ("s1", "B1"), ("s23", "B23"), ("b3", "BEAT3"), ("s4", "B4"), ("k4", "K4"), ("k5", "K5"), ("kc", "K_CENTI"), ("ka", "K_ANT")):
            for k, v in d[key].items():
                if isinstance(v, (int, float)):
                    B[f"{pre}_{k}"] = int(v)
        for k in ("SHOT5_FROM", "XFADE5", "RISE0", "RISE1", "MOSS_AT", "TH", "END_FROM", "FADE0", "ARRIVE", "VOICE_END"):
            B[k.lower()] = int(d[k])
        self.B = B
        self.stomps = [(int(f), float(k)) for f, k in d["STOMPS"]]
        self.tags = d["TAGS"]
        self.puffs = d["PUFFS"]
        F = d["frames"]
        self.F = F
        nul = lambda a: np.array([np.nan if x is None else x for x in a], float)
        self.fr = {k: nul(F[k]) for k in ("camFov", "heroK", "shiver", "shK", "shU", "tilt", "dive", "jawRise", "jawOpen", "sip", "pull", "wobble",
                                          "cSpeed", "cReveal", "cAnt", "antSpeed", "cloud", "night")}
        self.fr["cS"] = nul(F["cS"])
        self.cam_pos = np.array([p if p is not None else [np.nan] * 3 for p in F["camPos"]], float)
        self.cam_look = np.array([p if p is not None else [np.nan] * 3 for p in F["camLook"]], float)
        self.hero_pos = np.array([p if p is not None else [np.nan] * 3 for p in F["heroPos"]], float)
        self.c_near = np.array([p if p is not None else [np.nan] * 4 for p in F["cNear"]], float)
        self.words = json.load(open(WORDS, encoding="utf-8"))["words"]
        S = self.SEG
        self.shots = [("s1 shrink", 0, B["s1_f1"]), ("s1 street", B["s1_f1"], B["s1_stomp"] - 12), ("s1 giants", B["s1_stomp"] - 12, B["s1_turn"]),
                      ("s1 into crack", B["s1_turn"], S["crater"]), ("s2 crater", S["crater"], B["s23_antlion"] - 10), ("s2 jaws", B["s23_antlion"] - 10, S["dew"]),
                      ("s3 dew", S["dew"], B["b3_lift0"]), ("s3 glue + moss", B["b3_lift0"], S["monster"]), ("s4 stone", S["monster"], B["s4_has"]),
                      ("s4 centipede", B["s4_has"], B["k4_run"]), ("s4 dive + train", B["k4_run"], B["shot5_from"]), ("s5 sunset", B["shot5_from"], B["th"]),
                      ("s5 thermal", B["th"], B["rise0"]), ("s5 rise", B["rise0"], B["end_from"]), ("end card", B["end_from"], self.TOTAL)]

    # ---------------------------------------------------------------- camera geometry
    def cam_speed(self, scaled=True):
        """camera speed per frame (in hero heights per second when scaled: AU/s divided by the hero scale)"""
        p = self.cam_pos
        v = np.linalg.norm(np.diff(p, axis=0), axis=1) * FPS
        v = np.concatenate([v, v[-1:]])
        v = np.nan_to_num(v)
        if scaled:
            v = v / np.maximum(self.fr["heroK"], 1.0)
        # no speed on the cuts between segments (the camera jumps)
        for f in (self.SEG["crater"], self.SEG["dew"], self.SEG["monster"], self.B["shot5_from"], self.B["end_from"]):
            for k in (f - 1, f):
                if 0 <= k < len(v):
                    v[k] = v[k - 1] if k > 0 else 0
        return v

    def cam_turn(self):
        """camera look-direction angular speed per frame (rad/s)"""
        d = self.cam_look - self.cam_pos
        d = d / (np.linalg.norm(d, axis=1, keepdims=True) + 1e-9)
        a = np.arccos(np.clip(np.sum(d[1:] * d[:-1], axis=1), -1, 1)) * FPS
        a = np.nan_to_num(np.concatenate([a, a[-1:]]))
        for f in (self.SEG["crater"], self.SEG["dew"], self.SEG["monster"], self.B["shot5_from"], self.B["end_from"]):
            for k in (f - 1, f):
                if 0 < k < len(a):
                    a[k] = a[k - 1]
        return a

    def rel(self, f, p):
        """(distance, pan -1..1, in-front 0..1) of world point p seen from the camera at frame f"""
        f = int(min(max(f, 0), self.TOTAL - 1))
        c, lk = self.cam_pos[f], self.cam_look[f]
        if not np.isfinite(c).all() or not np.isfinite(np.asarray(p, float)).all():
            return 1e3, 0.0, 0.0
        fwd = lk - c
        fwd = fwd / (np.linalg.norm(fwd) + 1e-9)
        right = np.cross(fwd, [0.0, 1.0, 0.0])
        right = right / (np.linalg.norm(right) + 1e-9)
        v = np.asarray(p, float) - c
        dist = float(np.linalg.norm(v))
        u = v / (dist + 1e-9)
        return dist, float(np.clip(np.dot(u, right) * 1.1, -1, 1)), float(max(0.0, np.dot(u, fwd)))

    def hero_rel(self, f, up=0.2):
        h = self.hero_pos[int(f)]
        k = self.fr["heroK"][int(f)]
        d, p, fr_ = self.rel(f, h + [0, up * k, 0])
        return d / max(k, 1.0), p, fr_

    # ---------------------------------------------------------------- walkers
    def footfalls(self, gait="walk", f0=0, f1=None, wmin=0.3):
        """heel strikes (fractional frame, weight 0..1, side) of the hero's walk / run layer (rig.ts: hip = -23 sin(p) /
        -40 sin(p) - 10, p = 2 pi t / period -> heel strikes at t = period / 4 + k period / 2)"""
        per = float(self.d["WALK" if gait == "walk" else "RUN"]["period"])
        arr = self.F[gait]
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

    def giant_steps(self, f0, f1):
        """heel strikes of the two far passers-by of shot 1: (frame, giant index, world position)"""
        out = []
        for gi, g in enumerate(SHOT1_GIANTS):
            for k in range(0, 200):
                t = (0.25 + k / 2 - g["phase"]) * 34
                if t < 0:
                    continue
                if t >= f1:
                    break
                if t >= f0:
                    x = g["frm"][0] - math.sin(g["heading"]) * g["v"] * t
                    z = g["frm"][2] - math.cos(g["heading"]) * g["v"] * t
                    out.append((t, gi, np.array([x, 0.0, z])))
        return sorted(out, key=lambda s: s[0])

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
    print("stomps:", bt.stomps)
    print("tags:", [(t["id"], t["f0"]) for t in bt.tags])
    for g in ("walk", "run"):
        ff = bt.footfalls(g)
        print(f"footfalls {g}: {len(ff)}: " + " ".join(f"{x[0]:.1f}" for x in ff))
    print("giant steps:", " ".join(f"{t:.0f}/{gi}" for t, gi, _ in bt.giant_steps(0, bt.SEG["crater"])))


if __name__ == "__main__":
    main()
