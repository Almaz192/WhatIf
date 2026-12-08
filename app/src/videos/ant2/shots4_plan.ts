// What If 01 "Ant" v2, segment 4 [SEG.monster, SEG.cold): the plan (pure math, no React). Every beat is a word.
// Places (world = the yard in ant units, world/scale.ts):
//   the big flat stone (STONE): the centipede comes out of its dark gap (60 AU north of the hiding pebble)
//   the hiding pebble (HIDE / HidePebble): pebble-local frame pl(lx, lz), +z = into the gap (HIDE_POINTS.dir); the
//     front edge is at lz ~ -3; the hero crawls in along the HIDE_POINTS line and hides at HS (hide pose)
//   HA   the hero's spot in shot A and during the "bus" pass (in front of the right half of the pebble)
//   H1   where he ends his spin (on the crawl line, facing the pebble), HD where he drops to all fours
// Shot A [start, A_END): pull out of a dew drop -> the hero, the stone far behind him; two antennae probe out of the
// gap, he freezes and gasps; crash zoom into the dark gap.  Shot B [A_END, end): from behind a dark boulder: side-on
// legs pair after pair -> it flows past him like a bus past a bus stop -> it bolts (dust), gone -> the camera glides
// to the pebble while he spins round -> it is back, right behind him (head and fangs, his terrified face) -> it turns
// to him, antennae feeling -> he crawls into the pebble toward the camera, which backs in under the stone with him ->
// the legs rush past outside like a train -> gone, he exhales -> push toward the bright warm opening (hand-off).
// The centipede never comes near him (checked by safety4()): path 1 passes 8.8 AU from him (legs reach <= 6.3),
// path 2 stops >= 10.6 AU from him and its "train" runs ~8 AU outside the pebble.
import type { CamKey } from "../../engine/camera";
import type { PoseInput, ExprName } from "../../cast";
import type { PoseDef } from "../../cast/rig";
import { CENTI, WALK } from "../../cast";
import { HIDE, HIDE_POINTS, STONE, yardHeight } from "../../world";
import { SEG, T } from "./timeline";

const at = T.at;
// ---------------------------------------------------------------- beats (absolute frames, from words)
export const B = {
  start: SEG.monster,
  crawls: at("crawls"),            // "Then something crawls out from under a rock"
  under: at("under#1"),
  rock: at("rock"),
  it: at("it#3"),                  // "It has thirty legs"
  thirty: at("thirty"),
  its: at("its#1"),                // "it's as long as a bus"
  long: at("long"),
  bus: at("bus"),
  and: at("and#4"),                // "and at your size it runs like a car doing five hundred kilometers an hour"
  runs: at("runs"),
  car: at("car"),
  five: at("five#2"),
  hour: at("hour"),
  centi: at("its#2"),              // "It's a centipede"
  centipede: at("centipede"),
  and5: at("and#5"),               // "and it hunts things exactly your size"
  hunts: at("hunts"),
  exactly: at("exactly"),
  size: at("size#4"),
  hide: at("hide"),                // "so you hide under a stone until it's gone"
  stone: at("stone"),
  itsGone: at("its#3"),
  gone: at("gone"),
  end: SEG.cold,
};
export const A_END = B.it + 4;     // cut through darkness: the gap's black throat -> a dark boulder

// ---------------------------------------------------------------- small math
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const ramp = (f: number, a: number, b: number) => { const x = clamp01((f - a) / Math.max(1e-6, b - a)); return x * x * (3 - 2 * x); };
export const ramp5 = (f: number, a: number, b: number) => { const x = clamp01((f - a) / Math.max(1e-6, b - a)); return x * x * x * (x * (6 * x - 15) + 10); };
export const add3 = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub3 = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mix3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
export const up3 = (p: V3, h: number): V3 => [p[0], p[1] + h, p[2]];
export const flat = (v: V3): V3 => { const l = Math.hypot(v[0], v[2]) || 1; return [v[0] / l, 0, v[2] / l]; };
const D2R = Math.PI / 180;
/** You rotationY (deg) that faces direction d (person +z forward) */
export const yawTo = (d: V3) => Math.atan2(d[0], d[2]) / D2R;
/** monotone cubic through [frame, value] keys (zero end slopes: eases in and out, never overshoots) */
export function spline(f: number, keys: [number, number][]): number {
  const n = keys.length;
  if (n === 1 || f <= keys[0][0]) return keys[0][1];
  if (f >= keys[n - 1][0]) return keys[n - 1][1];
  const h: number[] = [], d: number[] = [];
  for (let i = 0; i < n - 1; i++) { h[i] = keys[i + 1][0] - keys[i][0]; d[i] = (keys[i + 1][1] - keys[i][1]) / h[i]; }
  const m: number[] = new Array(n).fill(0);
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) m[i] = 0;
    else { const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1]; m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]); }
  }
  let i = 0;
  while (i < n - 2 && f >= keys[i + 1][0]) i++;
  const t = (f - keys[i][0]) / h[i], t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * keys[i][1] + (t3 - 2 * t2 + t) * h[i] * m[i] + (-2 * t3 + 3 * t2) * keys[i + 1][1] + (t3 - t2) * h[i] * m[i + 1];
}
/** distance travelled by frame f for a speed profile (AU per frame) from f0 (table built once) */
export function travel(f0: number, f1: number, speed: (f: number) => number) {
  const n = Math.max(1, f1 - f0 + 1), cum = new Float64Array(n + 1);
  for (let i = 1; i <= n; i++) cum[i] = cum[i - 1] + 0.5 * (speed(f0 + i - 1) + speed(f0 + i));
  return (f: number) => {
    if (f <= f0) return 0;
    const x = Math.min(n, f - f0), i = Math.floor(x), t = x - i;
    return cum[i] + (cum[Math.min(n, i + 1)] - cum[i]) * t;
  };
}
export const gp = (x: number, z: number, h = 0): V3 => [x, yardHeight(x, z) + h, z];
const hash = (n: number) => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x); };

// ---------------------------------------------------------------- the hiding pebble frame
export const PX: V3 = [Math.cos(HIDE.yaw), 0, -Math.sin(HIDE.yaw)];
export const PZ: V3 = [Math.sin(HIDE.yaw), 0, Math.cos(HIDE.yaw)];
/** pebble-local (lx, lz) -> world point on the ground (+ height) */
export const pl = (lx: number, lz: number, h = 0): V3 => gp(HIDE.center[0] + PX[0] * lx + PZ[0] * lz, HIDE.center[2] + PX[2] * lx + PZ[2] * lz, h);
/** pebble-local coordinates of a world point */
export const toPl = (p: V3): [number, number] => { const dx = p[0] - HIDE.center[0], dz = p[2] - HIDE.center[2]; return [dx * PX[0] + dz * PX[2], dx * PZ[0] + dz * PZ[2]]; };
export const DIR = HIDE_POINTS.dir;                           // into the pebble
const onLine = (k: number): V3 => { const p = add3(HIDE_POINTS.inside, DIR, k); return gp(p[0], p[2]); };
export const HS = onLine(-1.5);                               // where he hides (hide pose, lz ~ -1.1)
export const HD = onLine(-4.9);                               // he drops to all fours here (lz ~ -4.5)
export const H1 = onLine(-7.0);                               // he ends his spin here, facing the pebble
export const HA: V3 = pl(2.6, -6.6);                          // shot A + the bus pass

// ---------------------------------------------------------------- the big stone's gap
const SY = STONE.yaw, SC = STONE.center;
const stoneXZ = (lx: number, lz: number): [number, number] => [SC[0] + lx * Math.cos(SY) + lz * Math.sin(SY), SC[2] - lx * Math.sin(SY) + lz * Math.cos(SY)];
const GLX = -12;                                              // the centipede comes out here (stone-local x)
export const GAP_EXIT: V3 = (() => { const p = stoneXZ(GLX, -STONE.size[2] / 2); return gp(p[0], p[1]); })();
export const THROAT: V3 = (() => { const p = stoneXZ(GLX, -STONE.size[2] / 2 + 3.6); return gp(p[0], p[1]); })();

// ---------------------------------------------------------------- centipede paths
/** dense ground polyline through Catmull-Rom control points; narrow cracks are bridged (the feet land on the rims) */
function densePath(ctrl: [number, number][], step = 0.7): V3[] {
  const out: V3[] = [];
  const P = [ctrl[0], ...ctrl, ctrl[ctrl.length - 1]];
  for (let i = 1; i < P.length - 2; i++) {
    const p0 = P[i - 1], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2];
    const L = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), n = Math.max(1, Math.ceil(L / step));
    for (let k = 0; k < n; k++) {
      const u = k / n, u2 = u * u, u3 = u2 * u;
      const cr = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u2 + (-a + 3 * b - 3 * c + d) * u3);
      out.push([cr(p0[0], p1[0], p2[0], p3[0]), 0, cr(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  const last = ctrl[ctrl.length - 1];
  out.push([last[0], 0, last[1]]);
  return out.map((p, i) => {
    const a = out[Math.max(0, i - 1)], b = out[Math.min(out.length - 1, i + 1)];
    const d = flat([b[0] - a[0], 0, b[2] - a[2]]), side: V3 = [-d[2], 0, d[0]];
    const h0 = yardHeight(p[0], p[2]);
    const hb = 0.5 * (yardHeight(p[0] + d[0] * 2.4, p[2] + d[2] * 2.4) + yardHeight(p[0] - d[0] * 2.4, p[2] - d[2] * 2.4));
    const hs = 0.5 * (yardHeight(p[0] + side[0] * 0.6, p[2] + side[2] * 0.6) + yardHeight(p[0] - side[0] * 0.6, p[2] - side[2] * 0.6));
    return [p[0], Math.max(h0, Math.min(hb, hs + 3)), p[2]] as V3;
  });
}
export type Track = { pts: V3[]; cum: number[]; L: number };
const track = (pts: V3[]): Track => {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
  return { pts, cum, L: cum[cum.length - 1] };
};
/** point + unit heading at arc length s (straight beyond the ends) */
export function trackAt(tr: Track, s: number): { p: V3; d: V3 } {
  const { pts, cum, L } = tr, n = pts.length;
  if (s <= 0) { const d = flat(sub3(pts[1], pts[0])); return { p: add3(pts[0], d, s), d }; }
  if (s >= L) { const d = flat(sub3(pts[n - 1], pts[n - 2])); return { p: add3(pts[n - 1], d, s - L), d }; }
  let i = 1; while (cum[i] < s) i++;
  const u = (s - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]);
  return { p: mix3(pts[i - 1], pts[i], u), d: flat(sub3(pts[i], pts[i - 1])) };
}
const sNear = (tr: Track, p: V3) => { let b = 0, bd = 1e9; tr.pts.forEach((q, i) => { const d = Math.hypot(q[0] - p[0], q[2] - p[2]); if (d < bd) { bd = d; b = i; } }); return tr.cum[b]; };

// path 1: out of the stone's gap, curving south; passes the hero ~8.8 AU to his east (x = P1X), bolts away south
export const P1X = 616.2;
export const PATH1 = track(densePath([
  stoneXZ(GLX, -STONE.size[2] / 2 + 10), stoneXZ(GLX, -STONE.size[2] / 2 + 3.6), stoneXZ(GLX, -STONE.size[2] / 2),
  [GAP_EXIT[0] - 0.343 * 4, GAP_EXIT[2] - 0.939 * 4], [619.4, 238], [617.4, 228], [616.4, 217], [P1X, 206], [P1X, 194], [P1X, 180],
  [616, 164], [615.2, 140], [613.6, 110], [611, 70], [608, 20], [604, -40],
]));
export const S1_THROAT = sNear(PATH1, THROAT);
export const S1_EXIT = sNear(PATH1, GAP_EXIT);
export const B1Z = 193.6;                                     // the side-on camera's line (world z)
const S1_CAM = sNear(PATH1, [P1X, 0, B1Z]);

// path 2: it comes back from behind-right of him (seen past him from the pebble), stops angled, turns to point at
// him, then charges, swerves and runs along the front of the pebble (the "train") and away west
const PL = (lx: number, lz: number): [number, number] => { const p = pl(lx, lz); return [p[0], p[2]]; };
export const FA_L: [number, number] = [-4.4, -18.0];          // it stops here (pebble-local), angled to his side
export const PATH2 = track(densePath([
  PL(42, -42), PL(28, -38), PL(17, -32.5), PL(7.5, -26), PL(0.6, -21.5), PL(FA_L[0], FA_L[1]),
  PL(-4.95, -16.9), PL(-4.75, -15.4), PL(-5.3, -13.9), PL(-7.0, -12.0), PL(-9.8, -10.9), PL(-14, -10.45), PL(-21, -10.3), PL(-33, -10.2), PL(-52, -10.1), PL(-90, -10),
], 0.6));
export const S2_FA = sNear(PATH2, pl(FA_L[0], FA_L[1]));
export const S2_FB = S2_FA + 0.8;

// ---------------------------------------------------------------- centipede schedules (head arc length per frame)
// shot A: the antennae, then the head, come out of the gap (seen far behind the hero)
const SA_KEYS: [number, number][] = [[B.start, S1_THROAT - 5.6], [B.crawls - 6, S1_THROAT - 5.1], [B.crawls + 24, S1_THROAT - 0.9], [B.rock + 2, S1_THROAT + 1.3], [A_END, S1_EXIT + 1.0]];
export const centiSA = (f: number) => spline(f, SA_KEYS);
// shot B, path 1: creeping past (bus), then the bolt (time compressed by the cut: it has crossed to him)
const P1_SLOW = 0.15;                                          // AU per frame while it creeps past (4.5 AU/s)
export const BOLT0 = B.and + 8, BOLT1 = BOLT0 + 14;
const P1_FAST = 3.4;                                           // "500 km/h": ~100 AU/s at ant scale - gone in a blink
const sp1 = (f: number) => lerp(P1_SLOW, P1_FAST, ramp(f, BOLT0, BOLT1) ** 1.6);
const tr1 = travel(A_END - 30, B.centi, sp1);
const HEAD_AT_CAM = B.it + 12;                                 // the head crosses the side-on camera's line
export const centiS1 = (f: number) => S1_CAM + tr1(f) - tr1(HEAD_AT_CAM);
export const p1On = (f: number) => f >= A_END && f < BOLT1 + 28;
// shot B, path 2: dash in and stop, creep and turn to him, hold (antennae), charge + train
export const K2 = { in0: B.hour - 6, stop: B.centi - 2, turn0: B.hunts - 2, turn1: B.exactly + 14, go: B.hide + 2 };
const tr3 = travel(K2.go, B.end + 10, (f) => lerp(0, 1.05, ramp(f, K2.go, K2.go + 12)));
export const centiS2 = (f: number) => {
  if (f < K2.stop) return S2_FA - 28 * (1 - clamp01((f - K2.in0) / (K2.stop - K2.in0))) ** 3;
  if (f < K2.go) return S2_FA + 0.15 * ramp(f, K2.stop, K2.turn0) + (S2_FB - S2_FA - 0.15) * ramp(f, K2.turn0, K2.turn1);
  return S2_FB + tr3(f);
};
export const p2On = (f: number) => f >= K2.in0 && centiS2(f) < S2_FB + 70;
/** gait speed (AU/s) for <Centipede> from a schedule (capped: the leg wave must not strobe at 30 fps) */
export const gait = (s: (f: number) => number, f: number, cap = 9) => Math.min(cap, Math.max(0, (s(f + 0.5) - s(f - 0.5)) * 30));
/** body segments out of the throat (the black throat card hides the rest) */
export const revealA = (f: number) => Math.min(15, Math.max(0.001, (centiSA(f) - S1_THROAT - 0.62) / 0.6 + 0.4));
/** the head (a world point, `h` above the path ground) for a track and arc length */
export const headOf = (tr: Track, s: number, h = 0.75): V3 => up3(trackAt(tr, s - 0.3).p, h);
export const antennaeAmp = (f: number) => (f < A_END ? lerp(1.5, 1.1, ramp(f, B.rock, A_END)) : lerp(0.9, 1.5, ramp(f, B.hunts, B.exactly)) * (1 - 0.4 * ramp(f, K2.go, K2.go + 10)));

// ---------------------------------------------------------------- the hero
export type HeroState = { pos: V3; rotY: number; pose: PoseInput; t: number; expr: ExprName | [ExprName, ExprName, number]; look?: [number, number, number?]; shiver?: number; breathe?: boolean };
/** crawling on hands and knees (person space), t in seconds (fast scared scramble), `amp` 0..1 limb swing */
export const crawlPose = (t: number, amp = 1): PoseDef => {
  const p = (2 * Math.PI * t) / 0.42, a = 0.15 * amp;
  const limb = (ph: number) => ({ z: a * Math.sin(ph), y: 0.06 * amp * Math.max(0, Math.cos(ph)) });
  const hL = limb(p), hR = limb(p + Math.PI), kL = limb(p + Math.PI), kR = limb(p);
  return {
    root: [0, -0.4, -0.02], pelvis: [80, 4 * Math.sin(p) * amp, 3 * Math.sin(p) * amp], spine: [4, -5 * Math.sin(p) * amp, 0], neck: [-34, 0, 0], head: [-30, 4 * Math.sin(p) * amp, 0],
    ikFL: { ankle: [0.12, 0.08 + kL.y, -0.47 + kL.z], pole: [0.14, -0.6, 0.7], toe: 150 },
    ikFR: { ankle: [-0.12, 0.08 + kR.y, -0.47 + kR.z], pole: [-0.14, -0.6, 0.7], toe: 150 },
    ikL: { hand: [0.18, 0.1 + hL.y, 0.42 + hL.z], pole: [0.7, 0.7, -0.1], rot: [-78, 0, 0] },
    ikR: { hand: [-0.18, 0.1 + hR.y, 0.42 + hR.z], pole: [-0.7, 0.7, -0.1], rot: [-78, 0, 0] },
  };
};
// shot A camera geometry: from the gap through the hero onward to the camera (the stone stays behind him)
export const CAM_A_DIR: V3 = flat(sub3(HA, GAP_EXIT));
export const CAM_A_SIDE: V3 = [-CAM_A_DIR[2], 0, CAM_A_DIR[0]];
export const CAM_A: V3 = up3(add3(add3(HA, CAM_A_DIR, 12), CAM_A_SIDE, 0.75), 1.32);
const rotA = yawTo(flat(sub3(CAM_A, HA))) - 20;               // 3/4 to the camera
const rotBus = yawTo([1, 0, 0]) + 10;                         // facing the path (east), a little toward its head
export const rotIn = yawTo(DIR);                              // facing the pebble (and the camera inside it)
const SPIN0 = B.car - 2, SPIN1 = B.hour + 6;                  // he spins round looking for it
const SPIN_FROM = rotBus - 40;
const SPIN_TO = SPIN_FROM - (360 + ((((SPIN_FROM - rotIn) % 360) + 360) % 360));   // a full turn and more, ending on rotIn
const WALK_IN0 = B.hunts + 12, WALK_IN1 = B.size + 2;         // he walks toward the pebble (away from it), scared
export const CRAWL0 = B.size + 2, CRAWL1 = B.hide + 12;       // drops and crawls in
const crawlTr = travel(CRAWL0 + 6, CRAWL1, (f) => 0.115 * ramp(f, CRAWL0 + 6, CRAWL0 + 12) * (1 - ramp(f, CRAWL1 - 6, CRAWL1)));
const CRAWL_LEN = Math.hypot(HS[0] - HD[0], HS[2] - HD[2]);
export const HIDE0 = CRAWL1 - 4;                              // curls up (hide pose)
export const EXHALE = B.itsGone - 2;                          // the legs are gone: he breathes out

export function hero4(f: number): HeroState {
  const t = f / 30;
  if (f < A_END) {
    // calm after the drink -> hears something -> freezes -> gasp -> looks over his shoulder
    const gasp = ramp(f, B.under - 2, B.under + 8), back = ramp(f, B.rock - 2, B.rock + 12);
    const look: [number, number, number] = [lerp(lerp(-8, 14, ramp(f, B.crawls + 4, B.crawls + 14)), 62, back), lerp(-4, 4, gasp), 0];
    const expr: HeroState["expr"] = f < B.crawls + 4 ? "relieved" : f < B.under - 2 ? ["relieved", "curious", ramp(f, B.crawls + 4, B.crawls + 12)] : ["curious", "gasp", gasp];
    return { pos: HA, rotY: rotA + 30 * back, pose: [{ pose: "stand" }, { pose: "gasp", w: gasp * (1 - 0.4 * back) }], t, expr, look, breathe: f < B.under };
  }
  if (f < SPIN0) {
    // the bus: watching it pass (stepping back, arms up against the wind), then the bolt (follows it, flinches at the dust)
    const back = ramp(f, A_END, B.thirty), wind = ramp(f, B.its + 4, B.long + 6) * (1 - ramp(f, B.and - 6, B.and + 4));
    const bolt = ramp(f, BOLT0 - 2, BOLT0 + 6), dust = ramp(f, BOLT0 + 4, BOLT0 + 12) * (1 - ramp(f, B.runs + 4, B.car - 4));
    const pose: PoseInput = [{ pose: "stand" }, { pose: "stepBack", w: back * (1 - 0.6 * dust) }, { pose: "flinch", w: 0.28 * wind + 0.7 * dust }];
    const followHead = lerp(14, -10, ramp(f, B.thirty, B.and)) - 40 * bolt * (1 - dust * 0.4);
    const expr: HeroState["expr"] = f < B.its ? "scared" : f < BOLT0 ? ["scared", "ohno", ramp(f, B.its, B.long)] : f < B.runs ? ["ohno", "gasp", bolt] : ["gasp", "wonder", ramp(f, B.runs, B.car)];
    return { pos: HA, rotY: rotBus - 40 * bolt, pose, t, expr, look: [followHead, lerp(0, -6, wind), 0] };
  }
  if (f < B.hour + 8) {
    // spins round looking for it, stumbling over to the pebble
    const u = ramp(f, SPIN0, SPIN1);
    const pos = mix3(HA, H1, ramp(f, SPIN0 + 4, SPIN1 - 2));
    const scan = 26 * Math.sin((f - SPIN0) * 0.21) * (1 - u);
    return { pos: gp(pos[0], pos[2]), rotY: lerp(SPIN_FROM, SPIN_TO, u), pose: [{ pose: "stand" }, { pose: "scramble", t: t * 0.8, w: 0.55 * Math.sin(Math.PI * u) }, { pose: "ohNo", w: 0.5 * ramp(f, SPIN1 - 12, SPIN1 + 2), mask: "arms" }], t, expr: u < 0.5 ? ["wonder", "scared", ramp(f, SPIN0, SPIN0 + 8)] : ["scared", "ohno", ramp(f, SPIN1 - 12, SPIN1)], look: [scan, 2, 0] };
  }
  if (f < CRAWL0) {
    // standing in front of the pebble, it is behind him: senses it, terrified; walks toward the pebble, crouches
    const sense = ramp(f, B.centipede, B.centipede + 10), ohno = ramp(f, B.hunts, B.hunts + 12);
    const walk = ramp(f, WALK_IN0, WALK_IN1), down = ramp(f, CRAWL0 - 10, CRAWL0);
    const pos = mix3(H1, HD, ramp5(f, WALK_IN0, WALK_IN1));
    const look: [number, number, number] = [lerp(lerp(16 * Math.sin((f - B.hour) * 0.12), 24, sense), 0, ramp(f, B.exactly, WALK_IN0 + 8)), lerp(lerp(2, -8, ohno), -8, down), 0];
    const pose: PoseInput = [{ pose: "stand" }, { pose: "ohNo", w: 0.5 * (1 - sense), mask: "arms" }, { pose: "gasp", w: sense * (1 - ohno) }, { pose: "ohNo", w: ohno * (1 - 0.5 * walk) },
      { pose: "walk", t: t * 1.5, w: 0.6 * Math.sin(Math.PI * walk), mask: "legs" }, { pose: "crouch", w: down }];
    const expr: HeroState["expr"] = f < B.centipede ? "ohno" : f < B.hunts ? ["ohno", "gasp", sense] : ["gasp", "ohno", ohno];
    return { pos: gp(pos[0], pos[2]), rotY: rotIn, pose, t, expr, look, shiver: 0.35 * ohno * (1 - walk) };
  }
  // on all fours, crawling in -> hide pose (the train outside) -> exhale
  const d = Math.min(CRAWL_LEN, crawlTr(f));
  const pos = add3(HD, DIR, d);
  const down = ramp(f, CRAWL0, CRAWL0 + 8), hide = ramp(f, HIDE0, HIDE0 + 9), relief = ramp(f, EXHALE, EXHALE + 10);
  const moving = 1 - ramp(f, CRAWL1 - 6, CRAWL1);
  const pose: PoseInput = [{ pose: "crouch" }, { pose: crawlPose(t, moving), w: down * (1 - hide) }, { pose: "hide", w: hide }, { pose: "crouch", w: 0.5 * relief, mask: "upper" }];
  const flinch = ramp(f, K2.go + 8, K2.go + 14) * (1 - relief);
  const expr: HeroState["expr"] = f < EXHALE ? (f < HIDE0 ? ["ohno", "scared", ramp(f, CRAWL0, CRAWL0 + 6)] : ["scared", "ohno", flinch]) : ["ohno", "relieved", relief];
  return { pos: gp(pos[0], pos[2]), rotY: rotIn, pose, t, expr, look: [0, lerp(lerp(-8, 4, ramp(f, CRAWL0, CRAWL0 + 8)), 16, relief) + 22 * hide * (1 - relief), 0], shiver: 0.5 * flinch };
}

// ---------------------------------------------------------------- cameras
export type Rig = { pos: V3; look: V3; fov: number };
type Seg = { f: number; dur: number; rig: (f: number) => Rig };
/** moving rigs as engine keys: each glides in (smootherstep over `dur`) from wherever the camera is */
const rigs = (segs: Seg[]): CamKey[] => segs.map((s) => ({ f: s.f, dur: s.dur, pos: (f: number) => s.rig(f).pos, look: (f: number) => s.rig(f).look, fov: (f: number) => s.rig(f).fov }));
// ----- shot A: the dew drop sits on a grain between the start camera and the hero
const DROP_C: V3 = (() => { const p = add3(add3(HA, CAM_A_DIR, 6.2), CAM_A_SIDE, 1.9); return gp(p[0], p[2], 0.62); })();
export const DROP = { c: DROP_C, r: 0.42 };
const toHero = flat(sub3(HA, DROP_C));
const A0: V3 = add3(DROP_C, toHero, -0.7);
const headA = (f: number) => up3(HA, 1.5 - 0.05 * ramp(f, B.under, B.under + 8));
export const gapA = (f: number) => headOf(PATH1, centiSA(f), 0.9);
export const CAM_A_KEYS: CamKey[] = rigs([
  { f: B.start, dur: 1, rig: () => ({ pos: A0, look: add3(DROP_C, toHero, 3), fov: 47 }) },
  // rise up and back over the drop: it slides out of the bottom of the frame, the hero is revealed
  { f: B.start + 2, dur: 30, rig: (f) => ({ pos: add3(CAM_A, CAM_A_DIR, 0.6 - 0.015 * (f - B.start)), look: mix3(headA(f), up3(gapA(f), 0.8), 0.2), fov: 17 }) },
  // the antennae come out behind him: a slow push, the framing shares him and the gap
  { f: B.crawls + 4, dur: 30, rig: (f) => ({ pos: add3(add3(CAM_A, CAM_A_DIR, 0.15 - 0.025 * (f - B.crawls)), CAM_A_SIDE, -0.12), look: mix3(headA(f), up3(gapA(f), 1.3), 0.38), fov: 14.5 }) },
  // crash zoom into the dark gap as the head comes out
  { f: B.rock + 2, dur: A_END - B.rock - 2, rig: (f) => ({ pos: add3(CAM_A, CAM_A_DIR, -0.6), look: up3(gapA(f), 0.05), fov: 1.6 }) },
]);
export const focusA = (f: number): V3 => mix3(mix3(DROP_C, headA(f), ramp(f, B.start + 4, B.start + 22)), gapA(f), clamp01(ramp(f, B.crawls + 6, B.crawls + 18) * (1 - ramp(f, B.under - 6, B.under + 2)) + ramp(f, B.rock, B.rock + 8)));
export const blurA = (f: number) => spline(f, [[B.start, 9], [B.start + 20, 13], [B.crawls + 10, 10], [B.under, 12], [B.rock + 6, 7], [A_END, 5]]);

// ----- shot B
export const BOULDER: V3 = gp(P1X + 6.7, B1Z + 0.15, 0);       // the dark rock the side-on camera peeks from behind
const CB1: V3 = gp(P1X + 7.7, B1Z, 0);
const CB2: V3 = gp(P1X + 10.4, B1Z + 1.4, 0);
const bodyAt = (f: number, back: number, h = 0.7): V3 => up3(trackAt(PATH1, centiS1(f) - back).p, h);
const heroFace = (f: number) => up3(hero4(f).pos, 1.48);
/** the lagged look after the bolting head (the camera can't keep up; it settles on the dust trail) */
const boltLook = (f: number): V3 => { const s0 = centiS1(BOLT0), d = Math.min(centiS1(f), s0 + 40) - s0; return up3(trackAt(PATH1, s0 + d * 0.7).p, lerp(0.8, 1.6, clamp01(d / 40))); };
// the pebble camera (pebble-local spots): in front of the gap, under its edge, deep inside, then the push out
const CP0 = pl(0.0, -3.6, 0.86), CP1 = pl(0.05, -1.7, 0.72), CP3 = pl(0.95, -2.6, 0.55);
const CP2: V3 = (() => { const p = add3(HS, DIR, 2.5); return gp(p[0], p[2], 0.46); })();
/** "It's a centipede": the zoom past his hip onto its head and back to his face (0..1) */
const revealZ = (f: number) => ramp(f, B.centipede - 6, B.centipede + 8) * (1 - ramp(f, B.and5 - 6, B.and5 + 8));
export const headB2 = (f: number) => headOf(PATH2, centiS2(f), 0.62);
export const CAM_B_KEYS: CamKey[] = rigs([
  // peeking from behind the dark boulder (start in darkness), rising: side-on to the legs, pair after pair
  { f: A_END, dur: 1, rig: (f) => ({ pos: up3(CB1, 0.24), look: [P1X, CB1[1] + 0.3, B1Z + 0.2 - 0.01 * (f - A_END)], fov: 32 }) },
  { f: A_END + 2, dur: 18, rig: (f) => ({ pos: [CB1[0], CB1[1] + 0.88, CB1[2] + 0.02 * (f - A_END)], look: [P1X, CB1[1] + 0.7, B1Z + 0.3 + 0.012 * (f - A_END)], fov: 31 }) },
  // the bus: up and back, across the "street": the hero beyond, the long body flowing between
  { f: B.its - 4, dur: 26, rig: (f) => ({ pos: [CB2[0] + 0.01 * (f - B.its), CB2[1] + 1.95, CB2[2]], look: mix3(heroFace(f), bodyAt(f, 6, 0.9), 0.1), fov: 17 }) },
  // the bolt: the camera swings after it, too slow; the dust whips back over him
  { f: BOLT0 - 4, dur: 22, rig: (f) => ({ pos: [CB2[0] - 0.4, CB2[1] + 1.8, CB2[2] - 0.5], look: boltLook(f), fov: 30 }) },
  { f: BOLT1 + 4, dur: 24, rig: (f) => ({ pos: add3(HA, [5.4, 1.25, 1.6 - 0.02 * (f - BOLT1)]), look: up3(hero4(f).pos, 1.25), fov: 30 }) },
  // he spins round looking for it: the camera follows him over to the pebble
  { f: SPIN0 - 4, dur: 26, rig: (f) => ({ pos: add3(hero4(f).pos, [4.9, 1.1, -0.8]), look: up3(hero4(f).pos, 1.05), fov: 34 }) },
  // the pebble camera: low in front of the gap; "It's a centipede": a zoom past his hip onto its head, then his face
  { f: SPIN1 - 12, dur: 32, rig: (f) => { const z = revealZ(f); return { pos: CP0, look: mix3(up3(hero4(f).pos, 1.22), up3(headB2(f), 0.05), z), fov: lerp(32, 10.5, z) }; } },
  // he walks toward us: we back in under the stone's edge
  { f: B.hunts + 8, dur: 26, rig: (f) => ({ pos: mix3(CP0, CP1, ramp(f, WALK_IN0, WALK_IN1 + 4)), look: up3(hero4(f).pos, lerp(1.25, 0.75, ramp(f, CRAWL0 - 10, CRAWL0 + 4))), fov: 32 }) },
  // he crawls in toward us: we keep backing in, deep under the stone (the opening behind him)
  { f: CRAWL0 - 2, dur: CRAWL1 - CRAWL0 + 4, rig: (f) => ({ pos: CP2, look: up3(hero4(f).pos, lerp(0.55, 0.62, ramp(f, HIDE0, HIDE0 + 9))), fov: 44 }) },
  // gone: push toward the bright opening past him (hand-off: warm glare)
  { f: EXHALE + 6, dur: B.end - EXHALE - 6, rig: () => ({ pos: CP3, look: pl(0.9, -14, 0.75), fov: 50 }) },
]);
export const focusB = (f: number): V3 => {
  const legs: V3 = [P1X, CB1[1] + 0.6, B1Z], hero = up3(hero4(f).pos, f >= CRAWL0 ? 0.55 : 1.3);
  let p = mix3(legs, heroFace(f), ramp(f, B.its, B.long + 4));
  p = mix3(p, boltLook(f), ramp(f, BOLT0, BOLT0 + 6) * (1 - ramp(f, BOLT1 + 4, BOLT1 + 20)));
  p = mix3(p, hero, ramp(f, BOLT1 + 4, BOLT1 + 20));
  p = mix3(p, headB2(f), clamp01(revealZ(f) * 1.6));
  p = mix3(p, pl(0.5, -9, 0.8), ramp(f, EXHALE + 6, B.end - 3));
  return p;
};
export const blurB = (f: number) => spline(f, [[A_END, 12], [B.thirty, 12], [B.its, 10], [B.long + 4, 10], [BOLT0, 9], [B.car, 11], [B.hour, 12], [B.centipede, 9], [B.and5, 10], [B.hunts, 12], [CRAWL0, 13], [B.stone, 13], [EXHALE, 13], [B.end, 10]]);

// ---------------------------------------------------------------- dust (puffs kicked up by the legs and the bolt)
export type Puff = { f0: number; p: V3; v: V3; life: number; s0: number; s1: number; a: number };
export const PUFFS: Puff[] = (() => {
  const out: Puff[] = [];
  // the bus pass: small puffs from the feet on the hero's side, drifting toward him (the wind of the passing body)
  for (let f = B.it; f < B.and + 6; f += 2) {
    const s = centiS1(f), k = hash(f);
    const q = trackAt(PATH1, s - 1.2 - 8.5 * hash(f * 1.7)).p;
    const side = hash(f * 3.1) > 0.25 ? -1 : 1;              // mostly the hero's (west) side
    out.push({ f0: f, p: [q[0] + side * (3.4 + 2.4 * k), q[1] + 0.12, q[2]], v: [-0.05 - 0.04 * hash(f * 5.3), 0.008, 0.01 * (hash(f * 7.7) - 0.5)], life: 34 + 14 * k, s0: 0.25, s1: 1.1 + 0.6 * k, a: 0.4 });
  }
  // the bolt: a long burst along the launch, billowing out, whipping west over the hero
  for (let i = 0; i < 46; i++) {
    const f = BOLT0 + Math.floor(i / 3), k = hash(i + 101);
    const q = trackAt(PATH1, centiS1(f) - 2 - 7 * hash(i * 2.3 + 5)).p, side = hash(i * 4.1) > 0.4 ? -1 : 1;
    out.push({ f0: f, p: [q[0] + side * (1.5 + 4 * k), q[1] + 0.2, q[2]], v: [side < 0 ? -0.09 - 0.06 * k : 0.04, 0.012 + 0.01 * k, 0.05 + 0.08 * hash(i * 6.6)], life: 60 + 30 * k, s0: 0.6, s1: 3.2 + 2.6 * k, a: 0.75 });
  }
  for (let i = 0; i < 26; i++) {
    const f = BOLT0 + 2 + Math.floor(i / 2), k = hash(i * 3.7 + 9);
    out.push({ f0: f, p: [P1X - 2 - 3 * k, HA[1] + 0.3, HA[2] - 4 + 8 * hash(i * 5.1)], v: [-0.16 - 0.08 * k, 0.01, 0.03 * (hash(i * 2.2) - 0.5)], life: 44 + 20 * k, s0: 0.8, s1: 2.6 + 2 * k, a: 0.55 });
  }
  // the train past the pebble: dust blown toward the gap
  for (let f = K2.go + 6; f < K2.go + 30; f += 1) {
    const k = hash(f * 9.1), q = trackAt(PATH2, centiS2(f) - 1.5 - 8 * hash(f * 2.9)).p;
    const toPeb = flat(sub3(HS, q));
    out.push({ f0: f, p: add3([q[0], q[1] + 0.15, q[2]], toPeb, 3.5 + 2.5 * k), v: add3(add3([0, 0.006, 0], toPeb, 0.05 + 0.04 * k), PX, -0.03), life: 40 + 20 * k, s0: 0.3, s1: 1.6 + 1.2 * k, a: 0.5 });
  }
  return out;
})();

// ---------------------------------------------------------------- background life
/** a line of ants walking across the dirt far behind the hero (shot A) */
export const ANTS_A: V3[] = [gp(584, 224), gp(598, 221), gp(612, 218.5), gp(626, 217), gp(642, 216)];
/** a bee crossing far behind him while the camera settles at the pebble */
export const BEE_B: V3[] = [gp(587, 168, 6.2), gp(584, 186, 5.6), gp(586, 204, 6.4), gp(592, 222, 7.4)];

// ---------------------------------------------------------------- safety: nothing of the centipede comes near him
/** min clearances (AU) between the hero and the centipede's body / leg reach / antenna tips over the segment, plus
 *  the train's leg reach vs the pebble front. Dev check (scratch script); not used by the render. */
export function safety4() {
  let minLeg = 1e9, minAnt = 1e9, minBody = 1e9, minPeb = 1e9; const atf = [0, 0, 0, 0];
  const check = (f: number, tr: Track, s: number) => {
    const h = hero4(f).pos;
    for (let i = 0; i <= CENTI.segs; i++) {
      const back = i === 0 ? 0 : CENTI.headLen + (i - 0.5) * CENTI.segLen, k = Math.max(0, (i - 1) / (CENTI.segs - 1));
      const q = trackAt(tr, s - back).p, d = Math.hypot(q[0] - h[0], q[2] - h[2]), reach = 3.7 + 2.6 * k;
      if (d - reach < minLeg) { minLeg = d - reach; atf[0] = f; }
      if (d < minBody) { minBody = d; atf[2] = f; }
      const lz = toPl(q)[1], lx = toPl(q)[0];
      if (Math.abs(lx) < 6 && -3.2 - lz - reach < minPeb) { minPeb = -3.2 - lz - reach; atf[3] = f; }
    }
    const hd = trackAt(tr, s), dir = hd.d;
    for (const sd of [-1, 1]) for (const u of [0.5, 0.75, 1]) {
      const tip = add3(add3(hd.p, dir, 8 * u), [-dir[2], 0, dir[0]], sd * 2.6 * u);
      const dd = Math.hypot(tip[0] - h[0], tip[2] - h[2]);
      if (dd < minAnt) { minAnt = dd; atf[1] = f; }
    }
  };
  for (let f = A_END; f < B.end; f++) {
    if (p1On(f)) check(f, PATH1, centiS1(f));
    if (p2On(f)) check(f, PATH2, centiS2(f));
  }
  return { minLeg, minAnt, minBody, minPeb, at: atf };
}
void WALK;
