# What If 02 "Invisible" beats for the sound (pattern of beats_ant2.py + the robust dump of GlitchHistory beats_yama.py):
# every frame the sound syncs to comes from the edit itself. beats_inv_dump.ts imports the same TS modules the render
# uses (invisible/timeline.ts SEG / W / word anchors, the five shot tables, the beat tables of shotsB_plan / shotsC_plan /
# shotsD_plan / shotsD, the hero / cashier / star / steward per frame, the camera of every frame) and prints them as
# JSON; this module bundles it with the app's esbuild, runs it in node and caches the result in
# videos/02-invisible/audio/beats.json (re-dumped whenever a source file is newer than the cache).
# Robust while the edit is being built: the dump's module list is filled with every invisible module that bundles; if
# the full bundle fails, each module is tried on its own and only the ones that build are kept; if even that fails,
# the core dump (timeline only) - every cue then falls back to its word anchor (beat(name, "word#n+off")).
#   python tools/audio/beats_inv.py          -> beat table (frame, seconds) + footfalls
#   python tools/audio/beats_inv.py --dump   -> force a fresh dump first
import json
import math
import os
import re
import subprocess
import sys
import tempfile
import unicodedata
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
APP = os.path.join(ROOT, "app")
VID = os.path.join(ROOT, "videos", "02-invisible")
AUD = os.path.join(VID, "audio")
WORDS = os.path.join(VID, "voice", "words.json")
VOICE = os.path.join(APP, "public", "audio", "invisible", "voice.wav")
DUMP_TS = os.path.join(HERE, "beats_inv_dump.ts")
CACHE = os.path.join(AUD, "beats.json")
IDIR = os.path.join(APP, "src", "videos", "invisible")
SRC_DIRS = [IDIR, os.path.join(APP, "src", "engine"), os.path.join(APP, "src", "cast"), os.path.join(APP, "src", "world", "inv")]
SKIP = {"timeline", "WiInv", "placeholder"}
FPS = 30


def _newest_source():
    t = max(os.path.getmtime(DUMP_TS), os.path.getmtime(WORDS))
    for d in SRC_DIRS:
        if not os.path.isdir(d):
            continue
        for base, _dirs, files in os.walk(d):
            for fn in files:
                if fn.endswith((".ts", ".tsx")):
                    t = max(t, os.path.getmtime(os.path.join(base, fn)))
    return t


CORE_TS = (  # fallback entry while the edit does not build at all: the timeline only
    'import { SEG, W, TOTAL, VOICE_END, FPS, HOOK_SHIFT, TOTAL_V2, WAKE_END, A1_END_V1, H } from "../../app/src/videos/invisible/timeline";\n'
    'console.log(JSON.stringify({ FPS, SEG, W, TOTAL, VOICE_END, HOOK_SHIFT, TOTAL_V2, WAKE_END, A1_END_V1, H, titles: [], wake: null,'
    ' errors: ["core dump only: the edit did not build"], mods: [], shots: [],'
    ' tables: {}, scalars: {}, WALK: { period: 1.0, speed: 1.22 }, RUN: { period: 0.66, speed: 3.1 }, SNEAK: { D: 0.84, A: 1.5 }, frames: null }));\n')


def _req(name):
    return f'require("../../app/src/videos/invisible/{name}")'


def _source(mods):
    src = open(DUMP_TS, encoding="utf-8").read()
    return src.replace("/*@MODS@*/", "\n  ".join(f'{m}: load("{m}", () => {_req(m)}),' for m in mods))


def _esb():
    return os.path.join(APP, "node_modules", ".bin", "esbuild.cmd" if os.name == "nt" else "esbuild")


def _bundle(td, src, out="dump.cjs"):
    o = os.path.join(td, out)
    subprocess.run([_esb(), "--bundle", "--platform=node", "--format=cjs", f"--outfile={o}", "--log-level=error", "--loader=tsx",
                    f"--sourcefile={DUMP_TS}"], check=True, capture_output=True, text=True, cwd=HERE, input=src)
    return o


def _node(o):
    r = subprocess.run(["node", o], check=True, capture_output=True, text=True, cwd=APP, encoding="utf-8")
    return json.loads(r.stdout.strip().splitlines()[-1])


def _builds(td, name):
    try:
        _bundle(td, f"{_req(name)};\n", f"probe_{name}.cjs")
        return True
    except subprocess.CalledProcessError:
        return False


def dump(force=False):
    """(re)build beats.json from the edit: the full dump with every module that builds; the core dump (timeline only)
    if nothing builds; the cached file if node / esbuild are unavailable."""
    if not force and os.path.exists(CACHE) and os.path.getmtime(CACHE) >= _newest_source():
        return json.load(open(CACHE, encoding="utf-8"))
    mods = sorted(os.path.splitext(f)[0] for f in os.listdir(IDIR) if f.endswith((".ts", ".tsx")) and os.path.splitext(f)[0] not in SKIP)
    print(f"beats_inv: dumping the edit ({len(mods)} modules; esbuild + node) ...", file=sys.stderr, flush=True)
    with tempfile.TemporaryDirectory() as td:
        try:
            d = _node(_bundle(td, _source(mods)))
            d["mode"] = "full"
        except (OSError, subprocess.CalledProcessError) as e:
            msg = "; ".join(l.strip() for l in (getattr(e, "stderr", "") or "").splitlines() if "ERROR" in l or "rror:" in l)[:600]
            print(f"beats_inv: the full dump failed (edit mid-build?): {msg}", file=sys.stderr)
            ok = [m for m in mods if _builds(td, m)]
            print(f"beats_inv: modules that build: {', '.join(ok)}", file=sys.stderr)
            try:
                d = _node(_bundle(td, _source(ok)))
                d["mode"] = "partial"
                d["errors"].append(f"full bundle failed ({msg[:200]}); left out: {', '.join(m for m in mods if m not in ok) or '-'}")
            except (OSError, subprocess.CalledProcessError):
                try:
                    d = _node(_bundle(td, CORE_TS))
                    d["mode"] = "core"
                    d["errors"].append(msg.strip().replace("\n", " ")[:400])
                except (OSError, subprocess.CalledProcessError) as e3:
                    if os.path.exists(CACHE):
                        print(f"beats_inv: dump failed ({e3}); using the cached {CACHE}", file=sys.stderr)
                        return json.load(open(CACHE, encoding="utf-8"))
                    raise
    os.makedirs(AUD, exist_ok=True)
    json.dump(d, open(CACHE, "w", encoding="utf-8"))
    return d


_NORM = re.compile(r"[^\w]|_", re.UNICODE)
_ANCHOR = re.compile(r"^(?:@(-?\d+(?:\.\d+)?)|([^#>@]+?)(?:#(\d+))?(>)?)\s*([+-]\s*\d+)?$")
# table key "<module>:<name>" -> beat prefix
PREFIX = {"shotsB_plan:B": "b", "shotsB_plan:POP": "pop", "shotsC_plan:C": "c", "shotsC_plan:EV": "ev", "shotsD_plan:S": "ds",
          "shotsD_plan:B": "d", "shotsD_plan:LIFT": "lift", "shotsD:D_EVENTS": "dev"}


def norm(w):
    return _NORM.sub("", unicodedata.normalize("NFKD", w).lower())


# Reported frames for events the edit does not export as tables (name -> (frame, "v1" | "v2", what)). A beat of the same
# name exported by the edit (or entered from an agent's report) wins. Wake-up (agent W, v2 frames [0, WAKE_END)) and
# the reworked Area 51 (agent D2, v1 frames [871, 1486)): estimates until their sound-event frames arrive.
HOOKS = {
    # Final frames reported by the picture agents (2026-12-04) for events the edit does not export as tables.
    # ---- wake-up (agent W), v2 frames; shots W1 [0, 59) + W2 [59, 101); no alarm on screen (the clock just shows 7:00)
    "wake_eyes": (20, "v2", "his eyes open ('woke')"),
    "wake_sit0": (21, "v2", "the duvet rustles, he sits up (21-37)"),
    "wake_sit1": (37, "v2", "sit-up done"),
    "wake_yawn0": (27, "v2", "a yawn (27-36)"),
    "wake_yawn1": (36, "v2", "yawn end"),
    "wake_shimmer0": (30, "v2", "he turns to glass (30-56)"),
    "wake_shimmer1": (56, "v2", "glass shimmer end"),
    "wake_clock0": (64, "v2", "he glances at the clock (64-69)"),
    "wake_clock1": (69, "v2", "clock glance end"),
    "wake_eyesWide": (72, "v2", "his eyes go wide"),
    "wake_fling0": (79, "v2", "he flings the duvet off (79-85)"),
    "wake_fling1": (85, "v2", "fling end"),
    "wake_duvetLand": (87, "v2", "the duvet lands"),
    "wake_swivel0": (82, "v2", "he swivels round on the bed (82-91)"),
    "wake_swivel1": (91, "v2", "swivel end"),
    "wake_feet": (92, "v2", "his feet hit the floor"),
    "wake_lean": (89, "v2", "he leans forward (89-96)"),
    "wake_up": (96, "v2", "he springs up (96-101)"),
    # ---- Area 51 (agent D2), v1 frames; D_EVENTS / B tables carry sneeze, lift, door, zaps, turn, heat, raise, alarm,
    # run, doorClose / doorSlam
    "a51_search0": (871, "v1", "searchlights sweep the base (871-1030)"),
    "a51_search1": (1030, "v1", "searchlights end (cut to the lift)"),
    "a51_tank0": (880, "v1", "the tank's turret turns (880-990)"),
    "a51_tank1": (990, "v1", "the turret stops"),
    "a51_jet0": (938, "v1", "the jet low pass: visible 938-962, centred on 950"),
    "a51_jet": (950, "v1", "the jet passes overhead"),
    "a51_jet1": (962, "v1", "the jet is gone"),
    "a51_jeep0": (915, "v1", "a jeep drives past the gate (915-966)"),
    "a51_jeep1": (966, "v1", "the jeep is gone"),
    "a51_hum0": (1152, "v1", "the test device hums through D5 (1152-1210)"),
    "a51_hum1": (1210, "v1", "device hum end"),
    "a51_charge0": (1412, "v1", "they raise their blasters, the charge-up whines (1412-1421)"),
    "a51_charge1": (1421, "v1", "charge-up end"),
    "a51_bolt0": (1440, "v1", "a blaster bolt fires"), "a51_bolt1": (1446, "v1", ""), "a51_bolt2": (1451, "v1", ""),
    "a51_bolt3": (1456, "v1", ""), "a51_bolt4": (1461, "v1", ""), "a51_bolt5": (1466, "v1", ""),
    "a51_spark0": (1444, "v1", "the bolt sparks on the wall"), "a51_spark1": (1448, "v1", ""), "a51_spark2": (1454, "v1", ""),
    "a51_spark3": (1457, "v1", ""), "a51_spark4": (1463, "v1", ""), "a51_spark5": (1469, "v1", ""),
}


class Beats:
    """ALL IN VOICE-v2 FRAMES (the video as WiInv plays it, TOTAL_V2 long). The edit's shot files stay in v1 frames: every
    v1 frame >= A1_END_V1 maps to v2 = v1 + HOOK_SHIFT (v2(f)); the v1 hook shot A1 [0, A1_END_V1) is gone (its beats
    are dropped) and the wake-up shot(s) [0, WAKE_END) play in v2 frames (h_* beats of the new first line).
    B = all named beats in v2 frames (seg_*, w_*, h_*, title*_f0/f1, b_* / pop_* (arena), c_* / ev_* (store), ds_* / d_* /
    lift_* / dev_* (Area 51), scalars slam, slap, reveal, leanback ...) + the HOOKS placeholders (until the edit exports
    them); at("word#2+4") = word anchors of the v2 voice (words.json); beat(name, default) = a beat if known, else the
    default (an anchor string = v2 words, a number = a v1 frame, shifted); shots = [(id, a, b, xfade)] in v2; per-frame
    arrays (v2) of the camera, the hero, the cashier, the star, the steward; footfalls(who, gait)."""

    def __init__(self, force=False):
        d = self.d = dump(force)
        self.mode = d.get("mode", "full")
        self.errors = d.get("errors", [])
        self.SHIFT = int(d.get("HOOK_SHIFT", 0))
        self.A1 = int(d.get("A1_END_V1", 0))
        self.WAKE_END = int(d.get("WAKE_END", 0))
        self.TOTAL_V1 = int(d["TOTAL"])
        self.TOTAL = int(d.get("TOTAL_V2", d["TOTAL"]))
        self.DUR = self.TOTAL / FPS
        self.VOICE_END = int(d["VOICE_END"]) + self.SHIFT
        self.SEG = {k: (self.v2(int(v)) if int(v) > 0 else 0) for k, v in d["SEG"].items()}
        self.SEG["end"] = self.TOTAL
        self.W = {k: self.v2(int(v)) for k, v in d.get("W", {}).items() if int(v) >= self.A1}
        self.H = {k: int(v) for k, v in (d.get("H") or {}).items()}
        self.words = json.load(open(WORDS, encoding="utf-8"))["words"]
        self._index = {}
        for w in self.words:
            self._index.setdefault(norm(w["w"]), []).append(w)
        mods = set(d.get("mods", []))
        self.seg4_fallback = self.mode == "core" or not {"shotsD", "shotsD_plan"} <= mods
        B = {f"seg_{k}": v for k, v in self.SEG.items()}
        B.update({f"w_{k}": v for k, v in self.W.items()})
        B.update({f"h_{k}": v for k, v in self.H.items()})
        for i, t in enumerate(d.get("titles") or []):
            B[f"title{i}_f0"], B[f"title{i}_f1"] = int(t["f0"]), int(t["f1"])
        self.titles = [(t["text"], int(t["f0"]), int(t["f1"])) for t in (d.get("titles") or [])]
        for key, tb in d.get("tables", {}).items():
            mod, name = key.split(":")
            if name in ("SEG", "W") or not tb or max(abs(v) for v in tb.values()) < 2:
                continue
            if key not in PREFIX:
                continue                                       # positions / specs, not frames
            pre = PREFIX[key]
            for k, v in tb.items():
                if v >= self.A1:
                    B[f"{pre}_{k}"] = self.v2(int(round(v)))
        for key, v in d.get("scalars", {}).items():
            name = key.split(":")[1].lower()
            if v >= 100:                                       # frames (not chair indices / sizes)
                B.setdefault(name, self.v2(int(round(v))))
        B["voice_end"] = self.VOICE_END
        self.placeholders = []
        for k, (f, space, desc) in HOOKS.items():
            if k not in B:
                B[k] = int(f) if space == "v2" else self.v2(int(f))
                self.placeholders.append(k)
        self.B = B
        wk = (d.get("wake") or {})
        self.shots = [(s[0], int(s[1]), int(s[2]), int(s[3])) for s in (wk.get("shots") or [])]
        self.shots += [(s[0], self.v2(int(s[1])), self.v2(int(s[2])), int(s[3])) for s in d.get("shots", []) if int(s[1]) >= self.A1]
        if not wk.get("shots"):
            self.shots.insert(0, ("A0-wake", 0, self.WAKE_END, 0))
        self.shot = {s[0]: (s[1], s[2]) for s in self.shots}
        F1 = d.get("frames") or {}
        WF = wk.get("frames") or {}
        F = {}
        for key in set(F1) | {"cam", "shot"}:
            src = F1.get(key) or [None] * self.TOTAL_V1
            head = (WF.get(key) or [None] * self.WAKE_END) if key in ("cam", "shot") else [None] * self.WAKE_END
            F[key] = list(head[:self.WAKE_END]) + [src[g - self.SHIFT] if 0 <= g - self.SHIFT < len(src) else None
                                                   for g in range(self.WAKE_END, self.TOTAL)]
        self.F = F
        P, L, FV = [], [], []
        last = ([0.0, 1.6, 4.0], [0.0, 1.4, 0.0], 40.0)
        for c in F["cam"]:
            if c:
                last = (c[0], c[1], c[2])
            P.append(last[0])
            L.append(last[1])
            FV.append(last[2])
        self.cam_pos, self.cam_look, self.cam_fov = np.array(P, float), np.array(L, float), np.array(FV, float)
        self.shot_at = [(s[0] if s else None) for s in F["shot"]]
        S = self.SEG
        self.scenes = [("1 hook", 0, S["arena"]), ("2 arena", S["arena"], S["store"]), ("3 store", S["store"], S["area"]),
                       ("4 area 51", S["area"], S["finale"]), ("5 finale", S["finale"], self.TOTAL)]
        self.cuts = sorted({a for _s, a, _b, x in self.shots if a > 0 and not x})

    def v2(self, f):
        """a v1 frame (shot files) -> v2 (the video): + HOOK_SHIFT from the end of the old hook shot A1 on"""
        return f + self.SHIFT if f >= self.A1 else f

    # ---------------------------------------------------------------- word anchors (= engine/words.ts makeTimeline)
    def at(self, a):
        if isinstance(a, (int, float, np.integer)):
            return int(a)
        m = _ANCHOR.match(a.strip())
        if not m:
            raise ValueError(f"bad anchor {a!r}")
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
        """a beat exported by the edit (+ off), else the word-anchored default (an anchor string or a frame)"""
        if name in self.B:
            return self.B[name] + off
        if isinstance(default, (int, float, np.integer)):
            return self.v2(int(default)) + off            # a v1 frame (as the shot agents report them)
        return self.at(default) + off

    def span(self, prefix, default):
        sp = [(a, b) for s, a, b, _x in self.shots if s.startswith(prefix)]
        return (min(a for a, b in sp), max(b for a, b in sp)) if sp else tuple(int(x) for x in default)

    # ---------------------------------------------------------------- camera geometry
    def rel(self, f, p):
        """(distance m, pan -1..1, in-front 0..1) of world point p seen from the camera at frame f"""
        f = int(min(max(f, 0), self.TOTAL - 1))
        if p is None:
            return 3.0, 0.0, 1.0
        c, lk = self.cam_pos[f], self.cam_look[f]
        fwd = lk - c
        fwd = fwd / (np.linalg.norm(fwd) + 1e-9)
        right = np.cross(fwd, [0.0, 1.0, 0.0])
        right = right / (np.linalg.norm(right) + 1e-9)
        v = np.asarray(p, float) - c
        dist = float(np.linalg.norm(v))
        u = v / (dist + 1e-9)
        return dist, float(np.clip(np.dot(u, right) * 1.1, -1, 1)), float(max(0.0, np.dot(u, fwd)))

    def pos(self, who, f):
        f = int(min(max(f, 0), self.TOTAL - 1))
        arr = (self.F.get(who) or [None] * self.TOTAL)
        x = arr[f]
        if not x or not x.get("pos"):
            return None
        p = np.array(x["pos"], float)
        p[1] += 1.0                                       # body height (feet + 1 m)
        return p

    def who_rel(self, who, f):
        return self.rel(f, self.pos(who, f))

    # ---------------------------------------------------------------- footfalls
    def footfalls(self, who="hero", gait="walk", f0=0, f1=None, wmin=0.3):
        """heel strikes [(fractional frame, weight, side)] of a walk / run / sneak layer of `who` (rig.ts cycles:
        heel strikes at t = period/4 + k period/2; the sneak cycles of shotsD_plan / shotsA_end land the same way)"""
        arr = self.F.get(who) or []
        f1 = self.TOTAL if f1 is None else f1
        out = []
        for f in range(max(1, f0), min(f1, len(arr))):
            a, b = arr[f - 1], arr[f]
            if not a or not b or not a.get(gait) or not b.get(gait):
                continue
            if gait == "sneak":
                per = float(b.get("sneakP") or 0.84)
            else:
                per = float(self.d["RUN" if gait == "run" else "WALK"]["period"])
            ta, tb = float(a[gait]["t"]), float(b[gait]["t"])
            if tb <= ta or tb - ta > 0.25:
                continue
            w = 0.5 * (float(a[gait]["w"]) + float(b[gait]["w"]))
            if gait == "walk" and b.get("run"):                # the run layer on top takes over the legs
                w *= 1 - 0.5 * (float((a.get("run") or {"w": 0})["w"]) + float(b["run"]["w"]))
            ka, kb = math.floor((ta - per / 4) / (per / 2)), math.floor((tb - per / 4) / (per / 2))
            for k in range(ka + 1, kb + 1):
                tk = per / 4 + k * per / 2
                ff = (f - 1) + (tk - ta) / (tb - ta)
                if w >= wmin:
                    out.append((ff, w, k % 2))
        return out

    def speech(self):
        return [(float(w["start"]), float(w["end"])) for w in self.words]


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:  # noqa
        pass
    bt = Beats(force="--dump" in sys.argv)
    print(f"TOTAL {bt.TOTAL} frames (v2) = {bt.DUR:.3f} s, HOOK_SHIFT {bt.SHIFT}, WAKE_END {bt.WAKE_END}, voice end {bt.VOICE_END}; "
          f"dump mode {bt.mode}, modules {', '.join(bt.d.get('mods', []))}")
    if bt.seg4_fallback:
        print("  ! segment 4 (Area 51) did not load from the edit: its beats fall back to the timeline + HOOKS / v1 defaults")
    print("  titles: " + ", ".join(f"{t} {a}-{b}" for t, a, b in bt.titles))
    print("  reported frames (HOOKS, not in the edit tables): " + ", ".join(f"{k} {bt.B[k]}" for k in bt.placeholders))
    for e in bt.errors:
        print("  ! " + e)
    for k, v in sorted(bt.B.items(), key=lambda kv: kv[1]):
        print(f"  {v:5d}  {v / FPS:7.3f}  {k}")
    print("shots:", " ".join(f"{s}[{a},{b})x{x}" for s, a, b, x in bt.shots) or "(none: core dump)")
    for who in ("hero", "cashier", "star", "steward"):
        for g in ("walk", "run", "sneak"):
            ff = bt.footfalls(who, g)
            if ff:
                print(f"footfalls {who} {g}: {len(ff)}: " + " ".join(f"{x[0]:.1f}" for x in ff))


if __name__ == "__main__":
    main()
