// What If 01 "Ant" v2 - segment 2-3 plan (owner: shots23.tsx + shots23_*.ts(x)): beats anchored to words, the set
// layouts, the hero's moves / poses / faces and the two continuous cameras. Pure math (no scene access), so the stills,
// the QA and the scene all read the same numbers.
//   SHOT RAIN [SEG.rain, SEG.dew): from the grey sky tilt down with the first giant drop -> big splash in the puddle
//     behind him (he flinches); dolly back under the curled dry leaf: a glass-ball drop bigger than him falls slowly
//     beside him (side-on), an ant runs past the lens to shelter; the rain thickens, a splash beside him knocks him
//     onto his seat, he scrambles up, runs at the lens and dives under the leaf; drops drum on it (fear -> relief),
//     the puddle fills behind him; push into a drip hanging under the leaf (frame filled by water).
//   SHOT DEW [SEG.dew, SEG.monster): morning: pull out of the big dew drop (frame filled by water) as he walks up;
//     "Thirsty?" licks his lips; kneels, touches it, a ball of water sticks to his hand, he sips (happy); "be careful"
//     - he reaches again and the water stretches after his hand like gum; "like glue" - it snaps, he shakes his hand,
//     the blob won't come off; an ant pulls its antenna out of a little drop; "fall in" - he stands, his foot slides
//     into the drop, he windmills and grabs a blade - his face seen distorted through the drop (oh no -> relief);
//     push into the drop (frame filled by refracted water -> shots4).
import * as THREE from "three";
import { T, SEG } from "./timeline";
import { RAIN } from "../../world/scale";
import { yardHeight } from "../../world/terrain";
import { DEW, leafPoint } from "../../world/grass";
import { MOODS, sunAt } from "../../world/moods";
import type { Mood } from "../../world/moods";
import { RUN, WALK, DRINK, drinkWater } from "../../cast/rig";
import type { PoseDef, PoseInput } from "../../cast/rig";
import type { ExprName } from "../../cast/face";
import type { CamKey } from "../../engine/camera";
import { glide } from "../../engine/camera";
import { add3, clamp, lerp, nrm3, smooth, sub3, V3 } from "../../world/util";

const at = T.at;
export const B = {
  s2: SEG.rain, s3: SEG.dew, end: SEG.monster,
  rain: at("rain"), every: at("every"), raindrop: at("raindrop"), heavier: at("heavier"), are: at("are"), so: at("so#2"),
  hits: at("hits"), bathtub: at("bathtub"), falling: at("falling"), sky: at("sky"),
  thirsty: at("thirsty"), one2: at("one#2"), drop: at("drop"), dew: at("dew"), water2: at("water#2"), whole: at("whole"), day: at("day"),
  but: at("but#1"), careful: at("careful"), because: at("because#2"), size: at("size#2"), water3: at("water#3"), sticks: at("sticks"),
  glue: at("glue"), fall: at("fall"), cant: at("can't"), get: at("get"), out: at("out"),
};

// ================================================================ small math
export const ramp = (f: number, f0: number, f1: number) => glide((f - f0) / Math.max(1, f1 - f0));
export const tw = (f: number, keys: [number, number][]) => {
  if (f <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (f < keys[i][0]) {
    const [f0, v0] = keys[i - 1], [f1, v1] = keys[i];
    return v0 + (v1 - v0) * glide((f - f0) / Math.max(1, f1 - f0));
  }
  return keys[keys.length - 1][1];
};
/** a pulse 0 -> 1 -> 0: rises over [a, b], holds, falls over [c, d] */
export const pulse = (f: number, a: number, b: number, c: number, d: number) => ramp(f, a, b) * (1 - ramp(f, c, d));
export const UP: V3 = [0, 1, 0];
export const mixV = (a: V3, b: V3, w: number): V3 => [lerp(a[0], b[0], w), lerp(a[1], b[1], w), lerp(a[2], b[2], w)];
const flat = (v: V3): V3 => nrm3([v[0], 0, v[2]]);
/** yaw (deg) for <You rotationY> / <Ant rotationY> so the body faces horizontal direction d */
export const yawOf = (d: V3) => (Math.atan2(d[0], d[2]) * 180) / Math.PI;
const gnd = (p: V3): V3 => [p[0], yardHeight(p[0], p[2]), p[2]];
/** a person facing d: world direction of his left (person +x) */
export const leftOf = (d: V3): V3 => [d[2], 0, -d[0]];

export type HeroState = { pos: V3; yaw: number; pose: PoseInput; expr: ExprName | [ExprName, ExprName, number]; look?: [number, number, number?]; t: number; water?: number | { size: number; spray?: number }; reachL?: { hand: V3; pole?: V3; rot?: V3 }; reachR?: { hand: V3; pole?: V3; rot?: V3 } };

// ================================================================ cameras: per-frame states, blended with glides
export type CamS = { pos: V3; dir: V3; fov: number };
export const lookTo = (pos: V3, look: V3, fov: number): CamS => ({ pos, dir: nrm3(sub3(look, pos)), fov });
const slerpDir = (a: V3, b: V3, w: number): V3 => {
  const qa = new THREE.Vector3(...a), qb = new THREE.Vector3(...b);
  const d = clamp(qa.dot(qb), -1, 1), th = Math.acos(d);
  if (th < 1e-4) return a;
  const s = Math.sin(th), k0 = Math.sin((1 - w) * th) / s, k1 = Math.sin(w * th) / s;
  return nrm3([a[0] * k0 + b[0] * k1, a[1] * k0 + b[1] * k1, a[2] * k0 + b[2] * k1]);
};
export const mixCam = (a: CamS, b: CamS, w: number): CamS => (w <= 0 ? a : w >= 1 ? b : { pos: mixV(a.pos, b.pos, w), dir: slerpDir(a.dir, b.dir, w), fov: lerp(a.fov, b.fov, w) });
/** cache a camera function per frame and wrap it as one engine key */
function asKeys(from: number, fn: (f: number) => CamS): { keys: CamKey[]; at: (f: number) => CamS } {
  const m = new Map<number, CamS>();
  const get = (f: number) => { let c = m.get(f); if (!c) { c = fn(f); m.set(f, c); } return c; };
  return { at: get, keys: [{ f: from, pos: (f) => get(f).pos, look: (f) => add3(get(f).pos, get(f).dir, 10), fov: (f) => get(f).fov }] };
}

// ================================================================ moods (custom copies of the world presets)
/** rain: the world's grey rain light with a closer haze (the far flat dirt melts into the grey) */
export const RAIN_MOOD: Mood = { ...MOODS.rain, fogNear: 30, fogFar: 900, bgI: 0.8 };
/** morning after the rain: low warm sun through the lawn, fresh green */
export const MORNING: Mood = { ...MOODS.green, sunDir: sunAt(112, 30), sunCol: "#ffe7bf", sunI: 2.6, hemiSky: "#c8dcb4", hemiI: 0.9, fog: "#c4d4b0", fogNear: 60, fogFar: 1800 };

// ================================================================ RAIN set
const PB: V3 = gnd([RAIN.puddles[0][0], 0, RAIN.puddles[0][1]]);
/** "north": out of the shelter's opening toward the big puddle; "east" = screen-left when looking north */
export const RN: V3 = nrm3([0.2425, 0, 0.9701]);
export const RE: V3 = [RN[2], 0, -RN[0]];
/** the shelter: a curled dry leaf lying on one long edge (u = -1), its free edge (u = +1) raised: a lean-to open
 *  toward RN. u across (-1 grounded .. +1 free edge), t along (0 stem .. 1 tip). */
export const SH = { o: add3(PB, RN, -19), L: 19, W: 13.5, H: 2.65 };
export const shelterHW = (t: number) => (SH.W / 2) * Math.pow(Math.sin(Math.PI * clamp(t)), 0.55) + 0.06;
export const shelterE = (t: number) => SH.H * Math.pow(Math.sin(Math.PI * clamp(t)), 0.5) + 0.1;
const SHAPE_K = 0.62;
const shelterShape = (u: number) => { const a = (clamp(u, -1, 1) + 1) / 2; return Math.sin(a * Math.PI * SHAPE_K) / Math.sin(Math.PI * SHAPE_K); };
const crinkle = (u: number, t: number) => 0.06 * Math.sin(t * 31 + u * 4) + 0.05 * Math.sin(t * 13 - u * 9 + 1.3) + 0.04 * Math.sin(u * 17 + t * 7);
/** world point on the shelter leaf (upper surface) */
export function shelterPoint(u: number, t: number): V3 {
  const along = (t - 0.5) * SH.L, across = u * shelterHW(t) * 0.85;
  const x = SH.o[0] + RE[0] * along + RN[0] * across, z = SH.o[2] + RE[2] * along + RN[2] * across;
  const lift = shelterE(t) * shelterShape(u) * (1 - 0.06 * u * u * (u > 0 ? 1 : 0)) + crinkle(u, t) * smooth(-1, -0.6, u);
  return [x, yardHeight(x, z) + lift + 0.04, z];
}
/** leaf-local (u, t) of a world xz point (u may fall outside [-1, 1]) */
export function shelterLocal(x: number, z: number) {
  const dx = x - SH.o[0], dz = z - SH.o[2];
  const along = dx * RE[0] + dz * RE[2], across = dx * RN[0] + dz * RN[2];
  const t = along / SH.L + 0.5;
  return { t, u: across / (shelterHW(t) * 0.85) };
}
/** height of the leaf's top over (x, z), or null where the leaf isn't */
export function shelterTop(x: number, z: number): number | null {
  const { u, t } = shelterLocal(x, z);
  if (t < 0.03 || t > 0.97 || Math.abs(u) > 1) return null;
  return shelterPoint(u, t)[1];
}
/** the free edge mid-point (top of the opening) */
export const SH_EDGE: V3 = shelterPoint(1, 0.5);
const so = (n: number, e = 0): V3 => gnd(add3(add3(SH.o, RN, n), RE, e));

export const R = {
  H0: so(8.8, 0.2),                                   // where he stands when the rain starts
  // scripted drops: impact point / frame / radius / fall speed (AU per frame) / start height
  D1: { at: add3(PB, RE, -2.1), n: B.rain, r: 0.95, fall: 0.9, H: 44, big: 1.35 },
  D2: { at: so(8.95, 2.6), n: B.are - 20, r: 1.05, fall: 0.15, H: 9, big: 0.9 },
  D3: { at: so(9.15, -2.05), n: B.hits - 2, r: 0.82, fall: 0.55, H: 24, big: 1.2 },
  SIT: so(3.1, 0.35),                                 // where he sits under the leaf after the dive
};
export const R_FILL = (f: number) => 0.32 + 0.68 * ramp(f, B.s2, B.s3 - 4);
export const R_RATE = (f: number) => tw(f, [[B.s2 - 50, 0.1], [B.s2 + 20, 0.16], [B.every, 0.32], [B.so, 0.5], [B.hits + 6, 2.1], [B.s3, 2.2]]);
/** drum beats on the leaf above him (scripted impacts on the leaf, frames) */
export const DRUM = [B.sky - 11, B.sky - 5];
export const DRIP = (() => { const p = shelterPoint(0.965, 0.507); return { top: p, r: 0.34 }; })();
/** drip centre this frame: a bead swelling under the leaf, then hanging a little lower */
export const dripAt = (f: number) => {
  const g = ramp(f, B.falling - 10, B.sky + 8), r = DRIP.r * (0.4 + 0.6 * g);
  const hang = 0.18 * ramp(f, B.sky, B.s3);
  return { c: [DRIP.top[0], DRIP.top[1] - 0.04 - r * (0.8 + hang), DRIP.top[2]] as V3, r, s: 1 + 0.25 * hang };
};

// ---- hero path in the rain
const H0 = R.H0;
const HS: V3 = gnd(add3(add3(H0, RE, 0.75), RN, -0.15));          // knocked onto his seat here (D3 lands to his west)
const K0 = B.hits + 1, K1 = K0 + 11;                                // knocked over
const UPF = B.bathtub - 2;                                           // scrambles up
const RUN0 = UPF + 10;
const DIVE0 = B.falling - 2, DIVE1 = DIVE0 + 12;
const SITF = DIVE1 + 4;
// run: HS -> just outside the free edge -> under it; the dive covers the last stretch
const RUNPTS: V3[] = [HS, gnd(add3(add3(SH.o, RN, 7.4), RE, 0.55)), gnd(add3(add3(SH.o, RN, 5.9), RE, 0.4))];
const DIVE_END: V3 = R.SIT;
type Mover = { pos: (f: number) => V3; dir: (f: number) => V3; s: (f: number) => number; v: (f: number) => number; L: number; f0: number; f1: number };
/** move through xz points from f0 to f1 (eases in over acc frames, out over dec frames), feet on `ground` */
function mover(pts: V3[], f0: number, f1: number, ground: (x: number, z: number) => number, acc = 8, dec = 8): Mover {
  const P = [pts[0], ...pts, pts[pts.length - 1]];
  const curve = new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(p[0], 0, p[2])), false, "centripetal");
  const L = curve.getLength(), D = f1 - f0, vmax = L / Math.max(1, D - acc / 2 - dec / 2);
  const s = (f: number) => {
    const t = clamp(f - f0, 0, D);
    if (t < acc) return (0.5 * vmax * t * t) / Math.max(1, acc);
    const sa = 0.5 * vmax * acc;
    if (t < D - dec) return sa + vmax * (t - acc);
    const td = t - (D - dec), sm = sa + vmax * (D - dec - acc);
    return Math.min(L, sm + vmax * td - (0.5 * vmax * td * td) / Math.max(1, dec));
  };
  const v = (f: number) => { const t = f - f0; if (t <= 0 || t >= D) return 0; return t < acc ? (vmax * t) / acc : t > D - dec ? (vmax * (D - t)) / dec : vmax; };
  const pt = (u: number): V3 => { const q = curve.getPointAt(clamp(u / L)); return [q.x, ground(q.x, q.z), q.z]; };
  const pos = (f: number) => pt(s(f));
  const dir = (f: number) => { const u = s(f); const a = pt(Math.max(0, u - 0.3)), b = pt(Math.min(L, u + 0.3)); return flat(sub3(b, a)); };
  return { pos, dir, s, v, L, f0, f1 };
}
const RUNW = mover(RUNPTS, UPF, DIVE0 + 1, yardHeight, 10, 0);
const heroRainPos = (f: number): V3 => {
  if (f < K0) return H0;
  if (f < UPF) { const k = 1 - Math.pow(1 - clamp((f - K0) / 10), 3); return gnd(mixV(H0, HS, k)); }
  if (f <= DIVE0) return RUNW.pos(f);
  // the dive: a low leap that ends sliding on his belly under the leaf
  const a = RUNW.pos(DIVE0), u = clamp((f - DIVE0) / (DIVE1 - DIVE0)), k = 1 - Math.pow(1 - u, 2.2);
  const p = gnd(mixV(a, DIVE_END, k));
  return [p[0], p[1] + 0.32 * Math.sin(Math.PI * clamp(u / 0.55)), p[2]];
};
/** knocked onto his seat by the splash: legs out toward it, hands behind on the ground, leaning back */
const SEAT: PoseDef = {
  ground: true, root: [0, -0.74, -0.12], pelvis: [-26, 0, 0], spine: [6, 0, 0], neck: [6, 0, 0], head: [8, 0, 0],
  ikFL: { ankle: [0.16, 0.08, 0.62], pole: [0.3, 1.2, 1.0], yaw: 10 }, ikFR: { ankle: [-0.14, 0.12, 0.5], pole: [-0.3, 1.2, 1.0], yaw: 8 },
  ikL: { hand: [0.24, 0.02, -0.3], pole: [0.8, 0.4, -0.4], rot: [10, 0, 20] },
  ikR: { hand: [-0.24, 0.02, -0.28], pole: [-0.8, 0.4, -0.4], rot: [10, 0, -20] },
};
/** after the dive: sitting under the leaf, knees up, hands on the knees, looking up at the drumming roof */
const SHELTER_SIT: PoseDef = {
  ground: true, root: [0, -0.78, -0.16], pelvis: [-12, 0, 0], spine: [24, 0, 0], neck: [-12, 0, 0], head: [-14, 0, 0],
  ikFL: { ankle: [0.13, 0.08, 0.34], pole: [0.3, 1.4, 0.5], yaw: 6 }, ikFR: { ankle: [-0.13, 0.08, 0.33], pole: [-0.3, 1.4, 0.5], yaw: 6 },
  ikL: { hand: [0.15, 0.2, 0.36], pole: [0.6, 0.4, 0.2], rot: [-30, 20, 0] },
  ikR: { hand: [-0.15, 0.2, 0.36], pole: [-0.6, 0.4, 0.2], rot: [-30, -20, 0] },
};
export function heroRain(f: number): HeroState {
  const t = f / 30, pos = heroRainPos(f);
  const D2land = R.D2.n, D3land = R.D3.n;
  // ---- standing beats
  const lookUp = pulse(f, B.s2 - 20, B.s2 - 10, B.rain - 2, B.rain + 4) + 0.85 * pulse(f, B.raindrop - 8, B.heavier - 4, D2land - 2, D2land + 6);
  const flinch1 = pulse(f, B.rain, B.rain + 5, B.rain + 14, B.rain + 26);
  const back = pulse(f, D2land, D2land + 6, B.so - 8, B.so + 4);
  const ohNo = pulse(f, B.so - 2, B.so + 10, D3land - 2, D3land + 2);
  const knock = ramp(f, K0, K0 + 8);
  const scr = ramp(f, UPF, UPF + 7);
  const dive = ramp(f, DIVE0 - 1, DIVE0 + 4);
  const sit = ramp(f, DIVE1 - 2, SITF + 4);
  const drum = DRUM.reduce((a, d) => Math.max(a, pulse(f, d, d + 3, d + 7, d + 16)), 0) * sit;
  // run layer (feet follow the distance: no sliding)
  const sp = RUNW.v(f), vmax = RUNW.L / Math.max(1, RUNW.f1 - RUNW.f0 - 5);
  const runW = f > UPF && f < DIVE0 + 2 ? clamp(sp / (vmax * 0.6)) : 0;
  const runT = RUNW.s(f) / RUN.speed;
  const pose: PoseInput = [
    "stand",
    { pose: "lookUp", w: 0.8 * lookUp, mask: "upper" },
    { pose: "flinch", w: flinch1 },
    { pose: "stepBack", w: 0.85 * back },
    { pose: "ohNo", w: 0.9 * ohNo, mask: "upper" },
    { pose: SEAT, w: knock },
    { pose: "scramble", w: scr * (1 - runW), t: RUNW.s(f) / 0.9 },
    { pose: "run", w: runW, t: runT },
    { pose: "dive", w: dive * (1 - sit) },
    { pose: SHELTER_SIT, w: sit },
    { pose: "flinch", w: 0.55 * drum, mask: "upper" },
  ];
  // facing: toward the camera (-RN) while standing; the knock turns him to face the splash (west), the run / dive
  // face the leaf (-RN again)
  let dir: V3 = [-RN[0], 0, -RN[2]];
  if (f >= K0 && f < UPF + 4) dir = flat(mixV([-RN[0], 0, -RN[2]], [-RE[0], 0, -RE[2]], ramp(f, K0, K0 + 6) * (1 - ramp(f, UPF - 2, UPF + 6))));
  else if (f >= UPF + 4 && f <= DIVE0) dir = RUNW.dir(Math.max(f, UPF + 6));
  // faces
  let expr: HeroState["expr"] = "wonder";
  if (f >= B.rain) expr = ["gasp", "scared", ramp(f, B.rain + 6, B.rain + 14)];
  if (f >= B.rain + 30) expr = "curious";
  if (f >= B.raindrop - 6) expr = "wonder";
  if (f >= D2land - 4) expr = "gasp";
  if (f >= D2land + 16) expr = "curious";
  if (f >= B.so - 4) expr = "ohno";
  if (f >= D3land) expr = "scared";
  if (f >= RUN0) expr = "determined";
  if (f >= DIVE0) expr = "scared";
  if (f >= DRUM[1] + 5) expr = ["scared", "relieved", ramp(f, DRUM[1] + 5, DRUM[1] + 11)];
  // head: up at the sky, back over the shoulder at the first splash, up at the falling glass ball, at the ant, up at the roof
  const ly = 55 * pulse(f, B.rain + 2, B.rain + 8, B.rain + 22, B.rain + 34) - 38 * pulse(f, B.raindrop - 6, B.heavier, D2land + 10, D2land + 22)
    + 30 * pulse(f, D2land + 14, D2land + 22, B.so - 6, B.so + 2);
  const lp = 6 * pulse(f, B.s2 - 20, B.s2 - 10, B.rain - 2, B.rain + 4) + 10 * pulse(f, B.raindrop - 8, B.heavier, D2land - 4, D2land + 4)
    + 26 * pulse(f, B.so, B.so + 8, D3land - 6, D3land) + 30 * sit * (0.6 + 0.4 * drum) * (1 - ramp(f, DRUM[1] + 5, DRUM[1] + 13) * 0.7);
  return { pos, yaw: yawOf(dir), pose, expr, look: [ly, lp], t };
}
export const R_BEATS = { K0, K1, UPF, RUN0, DIVE0, DIVE1, SITF };
/** spreading puddles (water films that fill the low ground): centre, max radius, grow 0..1 over [f0, f1] */
export const FILMS = [
  { c: so(8.9, -0.9), R: 3.1, f0: R.D3.n + 2, f1: B.s3 },
  { c: so(9.6, 2.9), R: 2.7, f0: R.D2.n + 2, f1: B.s3 },
  { c: so(7.4, -3.6), R: 2.4, f0: B.hits + 10, f1: B.s3 + 10 },
];
export const filmGrow = (i: number, f: number) => { const F = FILMS[i]; return Math.pow(clamp((f - F.f0) / (F.f1 - F.f0)), 0.6); };
export const heroRainPosX = heroRainPos;
export { add3 as add3x };

// ---- the ant that runs to shelter past the lens (and rests inside)
const ANT_PATH: V3[] = [so(10.8, 7.8), so(8.5, 5.3), so(6.9, 3.6), so(6.25, 2.1)];
const ANT_L = (() => { let l = 0; for (let i = 1; i < ANT_PATH.length; i++) l += Math.hypot(ANT_PATH[i][0] - ANT_PATH[i - 1][0], ANT_PATH[i][2] - ANT_PATH[i - 1][2]); return l; })();
export const ANT_SPEED = 0.16;
/** the ant's arc length along ANT_PATH (it runs in under the leaf's edge and stops there) */
export const antRain = (f: number) => {
  const v = ANT_SPEED, dd = 1.2, t = Math.max(0, f - (B.raindrop + 4)), t1 = (ANT_L - dd) / v, t2 = (2 * dd) / v;
  if (t < t1) return { s: v * t, speed: v * 30, L: ANT_L };
  const tau = Math.min(t - t1, t2);
  return { s: ANT_L - dd + v * tau - (v * v * tau * tau) / (4 * dd), speed: v * 30 * (1 - tau / t2), L: ANT_L };
};
export { ANT_PATH };

// ---- the rain camera
const rainCamFn = (f: number): CamS => {
  // a) from the grey sky tilting down with the first drop (it lands in the puddle behind him)
  const c0: V3 = add3(add3(add3(H0, RN, -2.92), RE, -0.1), UP, 0.55);
  const d1 = R.D1;
  const pitch = tw(f, [[B.s2, 66], [B.rain + 3, 4], [B.rain + 30, 2]]) * Math.PI / 180;
  const hd = flat(sub3(d1.at, c0));
  const yawMix = flat(mixV(hd, flat(sub3(mixV(H0, d1.at, 0.12), c0)), ramp(f, B.rain - 22, B.rain + 6)));
  const skyDir = nrm3([yawMix[0] * Math.cos(pitch), Math.sin(pitch), yawMix[2] * Math.cos(pitch)]);
  const sky: CamS = { pos: add3(c0, RN, -0.012 * Math.max(0, f - B.s2)), dir: skyDir, fov: 40 };
  // b) dolly back under the leaf's free edge: him and the falling glass ball side by side (side-on to the pair),
  //    then a slow push in on his face
  const mid = mixV(H0, R.D2.at, 0.5);
  const pin = ramp(f, R.D2.n + 8, B.so + 6);
  const side = lookTo(mixV(add3(add3(mid, RN, -7.6), UP, 0.9), add3(add3(add3(H0, RN, -4.8), RE, 0.5), UP, 0.95), pin),
    mixV(add3(mid, UP, 1.75 - 0.35 * ramp(f, R.D2.n - 4, R.D2.n + 10)), add3(add3(H0, UP, 1.15), RE, 0.35), pin), 42);
  // c) D3 lands to his west, he is knocked over: the frame follows him
  const hk = heroRainPos(Math.min(f, UPF + 4)), kk = ramp(f, K0 + 2, K0 + 16);
  const lk = add3(mixV(hk, R.D3.at, lerp(0.42, 0.12, kk)), UP, lerp(0.95, 0.75, kk));
  const knock = lookTo(add3(add3(lk, RN, -lerp(7.4, 5.4, kk)), UP, -0.05), lk, 42);
  // d) he runs at the lens: the camera backs into the cave a little, holds on him sitting under the leaf, creeps in
  const hp = heroRainPos(Math.min(f, DIVE1 + 4));
  const back = ramp(f, RUN0 - 4, DIVE1 + 2), creep = ramp(f, SITF, B.s3 - 14);
  const cp = add3(add3(SH.o, RN, lerp(0.95, -0.75, back) + 0.6 * creep), RE, lerp(0.1, 0.4, back));
  const cpos: V3 = [cp[0], yardHeight(cp[0], cp[2]) + lerp(0.95, 0.82, back), cp[2]];
  const run = lookTo(cpos, add3(mixV(hp, R.SIT, ramp(f, DIVE0, SITF)), UP, lerp(0.95, 0.66, ramp(f, DIVE0, SITF))), lerp(42, 40, back));
  // e) over his head into the drip hanging from the leaf's edge (backlit; frame filled by water -> the dew)
  const dp = dripAt(B.s3);
  const into = ramp(f, B.s3 - 13, B.s3 + 1);
  const toD = nrm3(sub3(dp.c, run.pos));
  const dpos = mixV(run.pos, add3(dp.c, toD, -dp.r * 1.06), Math.pow(into, 1.25));
  const lift: V3 = [0, 0.55 * Math.sin(Math.PI * clamp(into)), 0];
  const drip = lookTo(add3(dpos, lift, 1), mixV(add3(R.SIT, UP, 0.7), dp.c, ramp(f, B.s3 - 15, B.s3 - 6)), lerp(40, 36, into));
  let c = sky;
  c = mixCam(c, side, ramp(f, B.rain + 14, B.raindrop + 14));
  c = mixCam(c, knock, ramp(f, B.so + 4, B.hits - 3));
  c = mixCam(c, run, ramp(f, RUN0 - 8, RUN0 + 8));
  c = mixCam(c, drip, ramp(f, B.s3 - 15, B.s3 - 7));
  return c;
};
export const CAM_R = asKeys(B.s2, rainCamFn);
export const focusRain = (f: number): V3 => {
  const h = add3(heroRainPos(f), UP, f < R_BEATS.K0 ? 1.2 : 0.8);
  let p = mixV(add3(R.D1.at, UP, 1.0), h, ramp(f, B.rain + 2, B.rain + 12));
  p = mixV(p, add3(R.D2.at, UP, 1.0), 0.4 * pulse(f, R.D2.n - 10, R.D2.n, R.D2.n + 8, R.D2.n + 18));
  return mixV(p, dripAt(f).c, ramp(f, B.s3 - 14, B.s3 - 3));
};

// ================================================================ DEW set
export const DR = 1.22;                                                           // the big drop's radius (bigger than him)
export const LX: V3 = [Math.cos(DEW.yaw), 0, -Math.sin(DEW.yaw)];                 // leaf local +x (across) in world
export const LZ: V3 = [Math.sin(DEW.yaw), 0, Math.cos(DEW.yaw)];                  // leaf local +z (along)
export const DC: V3 = (() => { const p = leafPoint(DEW.dropLocal[0], DEW.dropLocal[1]); return [p[0], p[1] + DR * 0.62, p[2]]; })();
/** leaf surface under (x, z), else the ground (the hero kneels at the leaf's edge) */
export function surfY(x: number, z: number) {
  const b = leafPoint(0, 0), c = Math.cos(DEW.yaw), s = Math.sin(DEW.yaw);
  const dx = x - b[0], dz = z - b[2], lx = dx * c - dz * s, lz = dx * s + dz * c;
  const t = lz / DEW.L, hw = DEW.W * 0.5 * Math.pow(Math.sin(Math.PI * Math.pow(clamp(t), 0.8)), 0.75);
  if (t > 0.01 && t < 0.99 && Math.abs(lx) < hw - 0.05) return leafPoint(lx, lz)[1];
  return yardHeight(x, z);
}
/** inside test for the drop's shape (ellipsoid R, 0.9R, R; flat contact patch) */
const dropF = (p: V3) => { const x = (p[0] - DC[0]) / DR, y = (p[1] - DC[1]) / (0.9 * DR), z = (p[2] - DC[2]) / DR; return x * x + y * y + z * z; };
export const KD: V3 = nrm3(add3(LX, LZ, -0.18));                                 // from the drop toward where he kneels
export const KF: V3 = [-KD[0], 0, -KD[2]];                                        // he faces the drop
export const KL: V3 = leftOf(KF);                                                 // his left (toward the leaf's tip)
export const SD: V3 = [-KL[0], 0, -KL[2]];                                        // his right: the camera's side
const rotP = (p: V3, d: V3): V3 => { const l = leftOf(d); return [l[0] * p[0] + d[0] * p[2], p[1], l[2] * p[0] + d[2] * p[2]]; };
/** where his outstretched right hand touches the drop (person space: wrist goal; fingertips ~0.1 further) */
const TOUCH_W: V3 = [-0.12, 0.64, 0.52];
const TOUCH_TIP: V3 = [TOUCH_W[0], TOUCH_W[1] - 0.02, TOUCH_W[2] + 0.12];
/** kneeling spot: his fingertips just touch the drop with the arm stretched out (his face stays well away) */
export const KP: V3 = (() => {
  const tip: V3 = TOUCH_TIP;
  let lo = 0.5, hi = 4;
  for (let i = 0; i < 40; i++) {
    const m = (lo + hi) / 2, x = DC[0] + KD[0] * m, z = DC[2] + KD[2] * m, y = surfY(x, z), q = rotP(tip, KF);
    if (dropF([x + q[0], y + q[1], z + q[2]]) < 1) lo = m; else hi = m;
  }
  const x = DC[0] + KD[0] * (hi + 0.12), z = DC[2] + KD[2] * (hi + 0.12);
  return [x, surfY(x, z), z];
})();
/** local frame round the drop: x toward the hero (KD), y toward his right (SD), h above the surface there */
export const dl = (x: number, y: number, h: number): V3 => { const px = DC[0] + KD[0] * x + SD[0] * y, pz = DC[2] + KD[2] * x + SD[2] * y; return [px, surfY(px, pz) + h, pz]; };
/** person space -> world for a person at KP facing KF */
export const kWorld = (p: V3, base: V3 = KP): V3 => { const q = rotP(p, KF); return [base[0] + q[0], base[1] + q[1], base[2] + q[2]]; };
/** world -> person space for a person at `base` facing KF */
export const kLocal = (w: V3, base: V3 = KP): V3 => { const d = sub3(w, base); return [d[0] * KL[0] + d[2] * KL[2], d[1], d[0] * KF[0] + d[2] * KF[2]]; };
/** the blade he grabs: a single blade on his left, a little ahead */
export const GRAB_BLADE: V3 = (() => { const p = add3(add3(KP, KD, 0.4), SD, 0.32); return [p[0], yardHeight(p[0], p[2]), p[2]]; })();
export const GRAB_AT: V3 = [GRAB_BLADE[0], GRAB_BLADE[1] + 1.05, GRAB_BLADE[2]];

// ---- dew beats
export const DB = {
  stop: B.one2 - 2,                     // arrives at the drop
  kneel0: B.drop - 4, kneel1: B.drop + 12,
  u0: B.dew - 2,                        // drink u 0 -> 0.24 (reach + touch)
  u1: B.water2 + 2,                     // 0.24 -> 0.4 (the blob comes away)
  u2: B.day - 4,                        // 0.4 -> 0.7 (sip)
  reach2: B.but + 2, touch2: B.careful + 2,
  pull0: B.careful + 6, snap: B.size + 2,
  shake0: B.water3 - 2, shake1: B.glue + 6,
  stand0: B.glue + 4, stand1: B.fall - 6,
  slip: B.fall - 3, grab: B.fall + 8,
  pullOut: B.cant + 6, safe: B.get + 4,
};
const WALK_FROM: V3 = dl(3.25, 0.95, 0);
const DW = mover([WALK_FROM, dl(2.35, 0.35, 0), KP], B.s3 - 26, DB.stop, surfY, 6, 12);
/** standing up from the kneel, a step toward the drop: the foot slides into it, he pitches forward (face close to the
 *  drop), arms windmilling; k = 0..1 */
const FALL = (k: number, wm: number, t: number): PoseDef => {
  const w1 = Math.sin(t * 2 * Math.PI * 1.7), w2 = Math.sin(t * 2 * Math.PI * 1.7 + 1.9);
  return {
    root: [0, -0.05 * k, 0.12 * k], pelvis: [12 * k, -6 * k, 0], spine: [14 * k, 4 * k, 0], neck: [-6 * k, 0, 0], head: [-20 * k, 0, 0],
    ikFL: { ankle: [0.13, 0.08, -0.22 * k], pole: [0.3, 0.6, 1.2], yaw: 6 }, ikFR: { ankle: [-0.11, 0.09, 0.98 * k], pole: [-0.3, 0.7, 1.4], toe: -10 * k },
    shL: [-110 * wm + 70 * wm * w1, 0, 30 + 45 * wm * w2], elL: -20 - 30 * wm, shR: [-120 * wm - 80 * wm * w2, 0, -35 - 45 * wm * w1], elR: -25 - 25 * wm,
  };
};
export function heroDew(f: number): HeroState {
  const t = f / 30;
  const walkW = f < DB.stop + 2 ? clamp(DW.v(f) / (DW.L / Math.max(1, DW.f1 - DW.f0 - 9) * 0.85)) : 0;
  const kneel = ramp(f, DB.kneel0, DB.kneel1) * (1 - ramp(f, DB.stand0, DB.stand1));
  // drink progress (u 0..1, the cast's drink pose), with the second reach and the shake re-using its ranges
  let u = tw(f, [[DB.kneel1, 0], [DB.u0 + 22, 0.24], [DB.u1 + 14, 0.4], [DB.u2, 0.7]]);
  if (f >= DB.reach2) u = tw(f, [[DB.reach2, 0.7], [DB.touch2, 0.215]]);
  if (f >= DB.shake0 - 2) u = tw(f, [[DB.shake0 - 2, 0.215], [DB.shake0 + 4, 0.79], [DB.shake1, 0.94]]);
  // "be careful": after touching again he pulls the hand back slowly, the water stretching after it (IK override)
  const pull = ramp(f, DB.pull0, DB.snap) * (1 - ramp(f, DB.shake0 - 4, DB.shake0 + 2));
  const restP: V3 = [-0.17, 0.66, 0.16], sipP: V3 = [-0.03, 1.02, 0.3], backP: V3 = [-0.3, 0.8, 0.06];
  const reach1 = pulse(f, DB.u0, DB.u0 + 16, DB.u1 - 4, DB.u1 + 8), reach2 = ramp(f, DB.reach2, DB.touch2) * (1 - ramp(f, DB.pull0, DB.snap));
  const sipW = pulse(f, DB.u1 + 4, DB.u1 + 16, DB.u2 - 2, DB.u2 + 8);
  let hand = mixV(restP, TOUCH_W, Math.max(reach1, reach2));
  hand = mixV(hand, sipP, sipW);
  hand = mixV(hand, backP, pull);
  // "like glue": shaking the hand out to his side, the ball stays on
  const shk = pulse(f, DB.shake0, DB.shake0 + 6, DB.shake1 - 6, DB.shake1 + 2), sw = Math.sin(f * 2 * Math.PI * 0.2);
  hand = mixV(hand, [-0.42 + 0.06 * sw, 0.92 + 0.07 * Math.sin(f * 2 * Math.PI * 0.2 + 1.2), 0.12], shk);
  const handW = kneel;
  let reachR = handW > 0.01 ? { hand: mixV(restP, hand, handW), pole: [-0.7, 0.3, -0.3] as V3, rot: [lerp(-30, -110, sipW), 0, -15 + 30 * shk * sw] as V3 } : undefined;
  // standing up and the slip
  const stand = ramp(f, DB.stand0, DB.stand1);
  const slip = ramp(f, DB.slip, DB.slip + 8) * (1 - ramp(f, DB.pullOut, DB.safe));
  const wm = pulse(f, DB.slip + 1, DB.slip + 5, DB.grab - 3, DB.grab + 4);
  const grab = ramp(f, DB.grab - 4, DB.grab + 1) * (1 - ramp(f, DB.safe - 2, DB.safe + 8));
  const base = f < DB.stop ? DW.pos(f) : KP;
  if (grab > 0) reachR = { hand: mixV([-0.42, 1.0, 0.2], kLocal(GRAB_AT, base), grab), pole: [-0.9, 1.0, 0.2] as V3, rot: [-60, 0, -30] as V3 };
  const reachL = undefined;
  const pose: PoseInput = [
    "stand",
    { pose: "walk", w: walkW, t: DW.s(f) / WALK.speed },
    { pose: "drink", w: kneel, t: Math.min(u, 0.02) },
    { pose: FALL(slip, wm, t), w: stand * slip },
  ];
  // water on his hand: the blob from the cast's drink until the second reach, then held (it won't come off)
  let water: HeroState["water"] = { size: drinkWater(u).size, spray: 0 };
  if (f >= DB.reach2) {
    const grow = ramp(f, DB.touch2 - 2, DB.snap + 2);
    const sz = f < DB.touch2 ? 0.45 * (1 - ramp(f, DB.reach2, DB.touch2 - 2)) : 0.35 + 1.25 * grow;
    water = { size: sz, spray: 0 };
  }
  let expr: HeroState["expr"] = "neutral";
  if (f >= B.s3 + 4) expr = "curious";
  if (f >= B.thirsty + 4) expr = ["wonder", "laugh", ramp(f, B.thirsty + 12, B.thirsty + 20)];
  if (f >= DB.kneel0) expr = "curious";
  if (f >= DB.u1 + 4) expr = "relieved";
  if (f >= B.whole) expr = "laugh";
  if (f >= DB.pull0 + 2) expr = "gasp";
  if (f >= DB.snap + 2) expr = "determined";
  if (f >= B.glue - 6) expr = "ohno";
  if (f >= DB.stand0 + 8) expr = "curious";
  if (f >= DB.slip + 2) expr = "scared";
  if (f >= DB.grab + 4) expr = "ohno";
  if (f >= DB.safe - 6) expr = ["ohno", "relieved", ramp(f, DB.safe - 6, DB.safe + 2)];
  const ly = -14 * pulse(f, DB.stop - 8, DB.stop, DB.kneel0 - 2, DB.kneel0 + 4) + 30 * pulse(f, DB.snap + 6, DB.snap + 12, DB.shake0 + 2, DB.shake0 + 10);
  const lp = 8 * pulse(f, DB.stop - 8, DB.stop, DB.kneel0 - 2, DB.kneel0 + 4) + 12 * pulse(f, DB.pull0, DB.pull0 + 6, DB.snap, DB.snap + 6) - 10 * pulse(f, DB.u1 + 6, DB.u1 + 16, DB.u2 - 2, DB.u2 + 8) - 8 * pulse(f, DB.u0, DB.u0 + 12, DB.u1 - 4, DB.u1 + 6);
  const yaw = yawOf(f < DB.stop - 4 ? DW.dir(f) : flat(mixV(DW.dir(DB.stop - 4), KF, ramp(f, DB.stop - 6, DB.stop + 2))));
  return { pos: base, yaw, pose, expr, look: [ly, lp], t, water, reachL, reachR };
}
/** the drop's state: pull toward his hand (touch / gum), the foot, wobble after the snap and the foot pulling out */
export function dropState(f: number, hand: V3, foot: V3) {
  const touch1 = pulse(f, DB.u0 + 14, DB.u0 + 22, DB.u1, DB.u1 + 10);
  const touch2 = ramp(f, DB.touch2 - 4, DB.touch2 + 2) * (1 - smooth(DB.snap - 1, DB.snap + 1, f));
  const pull = Math.max(touch1 * 0.6, touch2);
  const wob = (f0: number, a: number) => (f > f0 ? a * Math.exp(-(f - f0) / 11) * Math.sin((f - f0) * 0.9) : 0);
  const footIn = ramp(f, DB.slip + 3, DB.slip + 9) * (1 - ramp(f, DB.pullOut, DB.pullOut + 6));
  return { pull, pullAt: hand, wobble: wob(DB.snap, 0.07) + wob(DB.pullOut + 5, 0.06) + wob(DB.u1 + 6, 0.03), footIn, footAt: foot };
}
/** the gum bridge between the drop and the blob on his hand: 0 = none; >0 thickness while stretched */
export const bridgeAmt = (f: number) => (f >= DB.touch2 + 1 && f < DB.snap ? 1 - 0.75 * ramp(f, DB.pull0, DB.snap) : 0);

// ---- the ant pulling its antenna out of a little drop (behind him on his left, seen as the camera circles the drop)
export const ANT_DROP: V3 = (() => { const p = dl(3.55, -1.95, 0); return [p[0], p[1] + 0.3, p[2]]; })();
export const ANT_DROP_R = 0.42;
export const ANT_POS: V3 = dl(4.45, -3.1, 0);

// ---- the dew camera (local frame dl: x toward him, y toward his right). Side-on / 3/4 views only, the whole drop
//      beside the whole hero on "Thirsty?" and "for a whole day"
const dewCamFn = (f: number): CamS => {
  // a) out of the big drop (its side surface) back to the wide two-shot: the whole drop | him walking up
  const pb = ramp(f, B.s3 - 1, DB.stop - 2);
  const s0 = add3(DC, SD, DR * 1.06);
  const W1 = dl(0.55, 8.8, 1.05), L1 = dl(0.55, 0, 0.9);
  const wide = lookTo(mixV(s0, W1, Math.pow(pb, 0.7)), mixV(DC, L1, ramp(f, B.s3 + 2, DB.stop - 6)), lerp(34, 42, pb));
  // b) kneel, reach, the ball of water comes away on his hand: medium side view
  const touch = lookTo(dl(1.25, 5.0, 0.95), dl(1.3, 0, 0.78), 40);
  // c) "for a whole day": he sips from his hand, happy - a 3/4-front two-shot, the whole drop beside him
  const sip = lookTo(dl(-0.35, 7.4, 1.05), dl(0.55, 0, 0.88), 46);
  // d) "be careful": the water stretches after his hand like gum (medium-close, side)
  const gum = lookTo(dl(1.15, 3.7, 0.9), dl(1.25, 0, 0.8), 40);
  // e) "like glue": shaking the hand (a little wider)
  const glue = lookTo(dl(1.3, 4.6, 0.95), dl(1.35, 0, 0.85), 40);
  // f) "if you fall in": side-on wide-medium - the foot in the drop, the windmill, the grab, pulling free
  const fall = lookTo(dl(1.15, 6.0, 1.0), dl(1.15, 0, 0.88), 40);
  // g) push into the drop's side (frame filled by refracted water -> shots4)
  const pi = ramp(f, DB.safe - 3, B.end + 1);
  const tgt = add3(DC, nrm3(sub3(fall.pos, DC)), DR * 1.02);
  const into = lookTo(mixV(fall.pos, [tgt[0], DC[1] + 0.05, tgt[2]], Math.pow(pi, 1.3)), mixV(add3(fall.pos, fall.dir, 6), DC, ramp(f, DB.safe - 3, DB.safe + 6)), lerp(40, 34, pi));
  let c = wide;
  c = mixCam(c, touch, ramp(f, DB.kneel0 - 2, DB.u0 + 4));
  c = mixCam(c, sip, ramp(f, DB.u1 + 2, B.whole - 6));
  c = mixCam(c, gum, ramp(f, DB.reach2 - 6, DB.touch2 + 4));
  c = mixCam(c, glue, ramp(f, DB.snap, DB.shake0 + 6));
  c = mixCam(c, fall, ramp(f, DB.stand0 - 2, DB.slip));
  c = mixCam(c, into, ramp(f, DB.safe - 4, DB.safe + 2));
  const g = surfY(c.pos[0], c.pos[2]) + 0.25;
  return c.pos[1] < g ? { ...c, pos: [c.pos[0], g, c.pos[2]] } : c;
};
export const CAM_D = asKeys(B.s3, dewCamFn);
export const focusDew = (f: number): V3 => {
  let p = mixV(add3(DC, UP, 0.1), dl(1.4, 0, 0.95), ramp(f, B.s3 + 6, DB.stop - 6));
  p = mixV(p, dl(1.5, 0, 0.8), ramp(f, DB.kneel1, DB.u0 + 8));
  p = mixV(p, dl(1.0, 0, 0.8), ramp(f, DB.u1 + 2, B.whole - 6) * (1 - ramp(f, DB.reach2 - 6, DB.touch2)));
  p = mixV(p, dl(1.3, 0, 0.8), ramp(f, DB.stand0, DB.slip));
  return mixV(p, add3(DC, SD, DR), ramp(f, DB.safe - 2, B.end));
};
export const DEW_WALK = DW;
