// Segment 5 plan [SEG.cold, TOTAL): beats (word anchors), the stage around the hiding pebble, light / moods, the
// hero's and the ants' states per frame, crumbs, and the camera keys. Pure math (no scene): fx / zone / shots read it.
//   A  1431  warm glare clears: in front of the pebble he crawls out from under it on hands and knees (warm side light)
//      ~1455 he stands, turns his back to the low sun and stretches; the camera orbits with him so the sun sets behind
//            him through a gap in the far giant blades, his long shadow comes at us
//      1476  "the real danger starts": the light drains fast to blue, he hugs himself and shivers (frosty breath)
//   C  1522  thermal camera: he glows, heat leaves him in wisps, the glow shrinks; the ant beside him stays cold
//   D  1595  normal night: he spots a breadcrumb as big as himself, walks over, hugs it, kneels and munches;
//      1693  "every couple of hours": time-lapse - the moon races up the sky, he snatches crumb after crumb, yawns,
//            flops asleep face-down on the crumb
//   F  1762  dawn: an ant slows down and stops in the frost, the low sun comes up behind the ants and touches them;
//            the camera slides to the sleeper and an ant taps him with its antenna. End ~1 s after the last word.
// Layout (azimuths, deg: 0 = -z, 90 = +x): he stands at H0 facing STAND_AZ = 300 (his back to the sunset at 120),
// the pebble behind his left (south-west); the big crumb C1 ahead-right (335); the thermal ant at his right (28);
// the moon rises in the east over the far grass (104 -> 117); the dawn sun comes up at 80 behind the crumb pile.
import * as THREE from "three";
import type { PoseInput, ExprName } from "../../cast";
import type { PoseDef } from "../../cast/rig";
import { youHead } from "../../cast";
import type { CamKey } from "../../engine/camera";
import { glide } from "../../engine/camera";
import { MOODS, MOOD_GRADES, blendMood, hideMatrix, sunAt, yardHeight } from "../../world";
import type { Mood } from "../../world";
import type { GradeArg } from "../../engine/post";
import { SEG, T, TOTAL } from "./timeline";

export type V3 = [number, number, number];
const at = T.at;

// ---------------------------------------------------------------- helpers
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const ramp = (f: number, a: number, b: number) => glide((f - a) / Math.max(1, b - a));
export const bump = (f: number, a: number, b: number, c: number, d: number) => ramp(f, a, b) * (1 - ramp(f, c, d));
/** smootherstep over a fractional range (ramp() is for frames) */
export const sm = (x: number, a: number, b: number) => glide((x - a) / (b - a));
const bumpU = (x: number, a: number, b: number, c: number, d: number) => sm(x, a, b) * (1 - sm(x, c, d));
export const add3 = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
/** horizontal unit vector at azimuth az (deg): 0 = -z, 90 = +x (moods.ts sunAt convention) */
export const dirAz = (az: number): V3 => [Math.sin((az * Math.PI) / 180), 0, -Math.cos((az * Math.PI) / 180)];
export const azOf = (d: V3) => (Math.atan2(d[0], -d[2]) * 180) / Math.PI;
/** <You> / <Ant> rotationY (deg, 0 = facing +z) that faces azimuth az */
export const faceAz = (az: number) => 180 - az;
/** a point on the yard ground */
export const g = (x: number, z: number): V3 => [x, yardHeight(x, z), z];
export const onG = (p: V3): V3 => g(p[0], p[2]);
/** from a ground point: azimuth / distance on the ground, then `h` up */
export const around = (c: V3, az: number, d: number, h = 0): V3 => { const p = onG(add3(c, dirAz(az), d)); return [p[0], p[1] + h, p[2]]; };
export const up = (p: V3, h: number): V3 => [p[0], p[1] + h, p[2]];
const angMix = (a: number, b: number, k: number) => { const d = ((b - a + 540) % 360) - 180; return a + d * k; };
/** time-lapse clock (s): runs normally, then FF x faster between f0 and f1 (eased in / out) */
const ffClock = (f: number, f0: number, f1: number, ff: number) => {
  let t = 0;
  for (let k = f0 - 40; k < f; k++) t += 1 + (ff - 1) * bump(k, f0 - 8, f0 + 4, f1 - 6, f1 + 6);
  return (f0 - 40) / 30 + t / 30;
};

// ---------------------------------------------------------------- beats (word anchors)
export const B5 = {
  start: SEG.cold,               // 1431 warm glare (shots4 hands off on a frame of orange glare)
  but: at("but#2"),              // 1435
  sun: at("sun#1"),              // 1445 "the sun goes down"
  down: at("down#1"),            // 1459
  real: at("real#1"),            // 1480 "the real danger starts" -> the light drains
  danger: at("danger#1"),        // 1487
  starts: at("starts#2"),        // 1496
  because: at("because#3"),      // 1524 -> thermal view
  tiny: at("tiny#1"),
  lose: at("lose#1"),            // 1549
  heat: at("heat#1"),
  fast: at("fast#1"),            // 1582
  to: at("to#3"),                // 1597 "To stay warm" -> normal night, the crumb
  stay: at("stay#1"),
  warm: at("warm#1"),            // 1617
  youd: at("youd#1"),            // 1639
  eat: at("eat#1"),              // 1651
  own: at("own#1"),
  weight: at("weight#1"),        // 1669
  food: at("food#1"),
  every: at("every#2"),          // 1693 "every couple of hours" -> time-lapse
  hours: at("hours#2"),          // 1721
  all: at("all#1"),              // 1731 "all night long" -> yawn, asleep
  night: at("night#1"),
  long: at("long#2"),            // 1750
  whileW: at("while#1"),         // 1768 -> dawn, the frozen ants
  ants: at("ants#1"),            // 1774
  slow: at("slow#1"),            // 1793
  downW: at("down#2"),           // 1804
  wait: at("wait#1"),            // 1823
  sunW: at("sun#2"),             // 1837
  end: TOTAL,
};
/** shot boundaries */
export const S5 = { thermal: B5.because - 2, night: B5.to - 2, dawn: B5.whileW - 6 };

// ---------------------------------------------------------------- the stage (around the hiding pebble)
const HM = hideMatrix();
/** a point in the pebble's local frame (x along it, z: -3 = its raised front edge) on the ground */
const peb = (lx: number, lz: number): V3 => { const v = new THREE.Vector3(lx, 0, lz).applyMatrix4(HM); return g(v.x, v.z); };
const P0 = peb(-1, -3), P1 = peb(-1, -5), OL = Math.hypot(P1[0] - P0[0], P1[2] - P0[2]);
/** the way out of the gap (horizontal unit vector) */
export const O: V3 = [(P1[0] - P0[0]) / OL, 0, (P1[2] - P0[2]) / OL];
export const O_AZ = azOf(O);                         // ~22.5 deg
/** his knees start 0.5 under the raised front edge; he crawls out and stands up in front of it */
const CRAWL_FROM = peb(-1, -2.45), CRAWL_TO = peb(-1, -3.95);
export const E = peb(-1, -3);                        // the mouth (front edge)
export const H0 = peb(-1, -4.6);                     // where he stands
export const SUN_AZ = 120;                           // the sunset: low over the far lawn (a gap in the blades)
export const DAWN_AZ = 80;                           // the sunrise, behind the crumb pile
export const STAND_AZ = 300;                         // his back to the sunset
/** the big breadcrumb (as big as he is) ahead-left of him, and where he hugs / kneels at it */
export const C1 = around(H0, 335, 2.2);
export const HUG_AZ = azOf([C1[0] - H0[0], 0, C1[2] - H0[2]]);
export const HUG = onG(add3(C1, dirAz(HUG_AZ), -0.66));
/** crumbs: position, size, yaw, tilt, the frame he snatches it (0 = stays) */
export type Crumb = { p: V3; s: number; yaw: number; tilt: number; eat: number; seed: number };
const cH = (az: number, d: number, s: number, yaw: number, eat: number, seed: number, tilt = 0): Crumb => ({ p: around(HUG, HUG_AZ + az, d), s, yaw, tilt, eat, seed });
const cA = (az: number, d: number, s: number, yaw: number, seed: number, tilt = 0): Crumb => ({ p: around(HUG, az, d), s, yaw, tilt, eat: 0, seed });
export const CRUMBS: Crumb[] = [
  { p: C1, s: 1.0, yaw: 0.3, tilt: 0, eat: 0, seed: 1 },
  // in reach of his left hand (he snatches them in the time-lapse)
  cH(-62, 0.98, 0.42, 1.2, 1702, 2, 0.2), cH(-92, 1.02, 0.36, 2.2, 1714, 3, -0.3), cH(-118, 1.1, 0.3, 0.6, 1726, 4, 0.4), cH(-40, 1.25, 0.32, 2.9, 1738, 5, 0.1),
  // the rest of the pile (absolute azimuths from where he stands at it): east and south of him
  cA(58, 1.35, 0.34, 1.7, 6, 0.25), cA(150, 2.3, 0.4, 0.2, 7, -0.2), cA(178, 1.35, 0.24, 1.1, 8, 0.5), cA(32, 3.7, 0.3, 2.6, 9, 0.3),
];
/** the big crumb's size (fraction) through the night: he eats it down */
export const bigCrumbSize = (f: number) => lerp(1, 0.62, ramp(f, B5.eat - 2, B5.long));

// ---------------------------------------------------------------- light: sunset -> night -> thermal -> night (time-lapse) -> dawn
const sunEl = (f: number) => lerp(lerp(8, 4.8, ramp(f, B5.start, B5.real)), -2.5, ramp(f, B5.real - 2, B5.starts + 10));
const drain = (f: number) => ramp(f, B5.real - 2, B5.starts + 8);
/** the moon: low in the east over the far grass at first, racing up the sky in the time-lapse */
export const moonDir = (f: number): V3 => {
  const u = ramp(f, B5.every - 6, B5.long + 2);
  return sunAt(lerp(104, 117, u), lerp(9, 44, Math.pow(u, 0.85)));
};
const NIGHT: Mood = { ...MOODS.night, disc: 0, glowI: 0.55, glow: "#a8bcf0", sunI: 1.5, sunCol: "#a8bcff", hemiI: 0.95, hemiSky: "#3c5088", hemiGround: "#141a2a" };
const DAWN: Mood = {
  ...MOODS.dusk, photo: 0.85, photoI: 0.75, sunDir: sunAt(DAWN_AZ, 2.2), sunCol: "#ffb486", sunI: 2.4, hemiSky: "#8a8cb4", hemiGround: "#3a3040",
  hemiI: 0.75, fog: "#c89c98", zenith: "#4a5a92", horizon: "#ffb08a", haze: "#d4a09a", glow: "#ffa070", glowI: 1.3, disc: 6,
};
const dawnT = (f: number) => ramp(f, B5.ants + 2, B5.wait + 6);
const nrm = (v: V3): V3 => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
/** the key light swings from one direction to another while it is dim (k 0..1) */
const swing = (a: V3, b: V3, k: number): V3 => nrm(lerp3(a, b, k));
export function mood5(f: number): Mood {
  if (f >= S5.thermal && f < S5.night) return { ...MOODS.thermal, sunDir: moonDir(f) };
  if (f < S5.thermal) {
    // sunset: the sun sinks into the far grass; "the real danger starts": it drains to the blue moonlit night
    const t = drain(f), m = blendMood(MOODS.dusk, NIGHT, t), el = sunEl(f);
    const sunK = clamp01((el - 0.2) / 2.4), k = sm(t, 0.45, 0.85);
    const dir = swing(sunAt(SUN_AZ, Math.max(el, 0.2)), moonDir(f), k);
    return { ...m, sunDir: dir, sunI: lerp(MOODS.dusk.sunI * sunK, NIGHT.sunI, k) * (1 - 0.7 * bumpU(t, 0.4, 0.6, 0.7, 0.9)), disc: lerp(MOODS.dusk.disc, 0, clamp01(t * 1.6)) };
  }
  // night (the moon), then dawn: the sun comes up behind the crumb pile and the light reaches the frozen ants
  const t = dawnT(f), m = blendMood(NIGHT, DAWN, t), el = lerp(-1.5, 3.4, t);
  const k = sm(t, 0.2, 0.6), sunK = clamp01((el - 0.2) / 2.0);
  return { ...m, sunDir: swing(moonDir(f), sunAt(DAWN_AZ, Math.max(el, 0.4)), k), sunI: lerp(NIGHT.sunI, DAWN.sunI * sunK, k) * (1 - 0.6 * bumpU(t, 0.15, 0.3, 0.45, 0.6)),
    stars: lerp(1, 0, t), disc: DAWN.disc * sunK };
}
export function grade5(f: number): GradeArg {
  if (f >= S5.thermal && f < S5.night) return MOOD_GRADES.thermal;
  if (f < S5.thermal) return { from: MOOD_GRADES.dusk, to: MOOD_GRADES.night, t: drain(f) };
  return { from: MOOD_GRADES.night, to: MOOD_GRADES.dusk, t: dawnT(f) * 0.8 };
}
export const bloom5 = (f: number) => (f >= S5.thermal && f < S5.night ? 0.9 : f < S5.thermal ? lerp(0.75, 0.7, drain(f)) + 1.2 * (1 - ramp(f, B5.start, B5.start + 16)) : lerp(0.7, 0.6, dawnT(f)));
/** the hero's print-light response (toon gain / key-colour tint) */
export const heroLight = (f: number) => {
  if (f < S5.thermal) return { gain: lerp(1.0, 0.7, drain(f)), tint: lerp(0.5, 0.42, drain(f)) };
  const d = dawnT(f);
  return { gain: lerp(0.72, 0.94, d), tint: lerp(0.4, 0.5, d) };
};
/** frost on the ground / the ants (grows through the night, glints at dawn) */
export const frost = (f: number) => ramp(f, B5.every + 10, B5.whileW + 4);

// ---------------------------------------------------------------- poses (person space, rig.ts conventions)
const TAU = Math.PI * 2;
const CRAWL_T = 0.36, DUTY = 0.62;
export const CRAWL_SPEED = 0.052;                   // AU per frame while crawling (1.56 m/s: scrambling out)
const STRIDE = CRAWL_SPEED * 30 * DUTY * CRAWL_T;   // planted limbs never slide
/** hands-and-knees crawl, t in seconds: diagonal pairs (left hand + right knee), planted limbs move back with the body */
const limb = (t: number, ph0: number) => {
  const ph = (((t / CRAWL_T + ph0) % 1) + 1) % 1;
  if (ph < DUTY) return { dz: STRIDE * (0.5 - ph / DUTY), lift: 0 };
  const u = (ph - DUTY) / (1 - DUTY), e = u * u * (3 - 2 * u);
  return { dz: STRIDE * (-0.5 + e), lift: Math.sin(Math.PI * u) };
};
export const crawl = (t: number): PoseDef => {
  const hl = limb(t, 0), kr = limb(t, 0.02), hr = limb(t, 0.5), kl = limb(t, 0.52), sw = Math.sin((TAU * t) / CRAWL_T);
  return {
    ground: true, root: [0, -0.4, 0],
    pelvis: [70, 5 * sw, 0], spine: [8, -6 * sw, 0], neck: [-36, 3 * sw, 0], head: [-42, 0, 0],
    ikFL: { ankle: [0.1, 0.09 + 0.05 * kl.lift, -0.44 + kl.dz], pole: [0.12, 0.0, 1.0], toe: 150 },
    ikFR: { ankle: [-0.1, 0.09 + 0.05 * kr.lift, -0.44 + kr.dz], pole: [-0.12, 0.0, 1.0], toe: 150 },
    ikL: { hand: [0.18, 0.1 + 0.07 * hl.lift, 0.36 + hl.dz], pole: [0.7, 0.4, -0.5], rot: [-70, 0, 0] },
    ikR: { hand: [-0.18, 0.1 + 0.07 * hr.lift, 0.36 + hr.dz], pole: [-0.7, 0.4, -0.5], rot: [-70, 0, 0] },
  };
};
/** a big lazy stretch: arms straight up, back arched, face to the sky */
export const STRETCH: PoseDef = {
  pelvis: [-4, 0, 0], spine: [-12, 0, 0], neck: [-2, 0, 0], head: [-4, 0, 0], hipL: [0, 0, 3], hipR: [0, 0, -3], knL: 2, knR: 2,
  ikL: { hand: [0.14, 2.1, -0.06], pole: [0.9, 1.3, -0.3], rot: [0, 0, -10] },
  ikR: { hand: [-0.14, 2.1, -0.06], pole: [-0.9, 1.3, -0.3], rot: [0, 0, 10] },
};
/** standing, hugging the big crumb in front of him (hands round its sides), biting its top (bite 0..1) */
const standHug = (size: number, bite: number, chew: number): PoseDef => ({
  pelvis: [4, 0, 0], spine: [14 + 8 * bite, 2 * chew, 0], neck: [4 + 12 * bite, 0, 0], head: [-8 + 16 * bite - 3 * chew, 0, 3 * chew],
  hipL: [-4, 0, 3], hipR: [4, 0, -3], knL: 8, knR: 6,
  ikL: { hand: [0.33, 0.92 * size + 0.08, 0.38], pole: [0.8, 0.9, -0.3], rot: [0, -60, 0] },
  ikR: { hand: [-0.33, 0.88 * size + 0.08, 0.4], pole: [-0.8, 0.9, -0.3], rot: [0, 60, 0] },
});
const KNEEL_LEGS = {
  ikFL: { ankle: [0.1, 0.03, -0.3] as V3, pole: [0.15, 0.0, 1.0] as V3, toe: 150 }, ikFR: { ankle: [-0.1, 0.03, -0.3] as V3, pole: [-0.15, 0.0, 1.0] as V3, toe: 150 },
};
/** kneeling at the (smaller) crumb, hugging it, biting its top */
const kneelHug = (size: number, bite: number, chew: number): PoseDef => ({
  ground: true, root: [0, -0.39, 0.06], pelvis: [8, 0, 0], spine: [12 + 10 * bite, 2 * chew, 0], neck: [6 + 10 * bite, 0, 0], head: [-6 + 14 * bite - 3 * chew, 0, 3 * chew],
  ...KNEEL_LEGS,
  ikL: { hand: [0.3, 0.9 * size + 0.02, 0.4], pole: [0.8, 0.6, -0.3], rot: [0, -55, 0] },
  ikR: { hand: [-0.3, 0.86 * size + 0.02, 0.42], pole: [-0.8, 0.6, -0.3], rot: [0, 55, 0] },
});
/** asleep: kneeling, folded forward over the crumb, cheek on it, arms draped round it */
const SLEEP: PoseDef = {
  ground: true, root: [0, -0.39, 0.12], pelvis: [12, 0, 0], spine: [16, 0, 4], neck: [16, 0, 0], head: [14, 28, 24],
  ikFL: { ankle: [0.1, 0.03, -0.22], pole: [0.15, 0.0, 1.0], toe: 150 }, ikFR: { ankle: [-0.1, 0.03, -0.22], pole: [-0.15, 0.0, 1.0], toe: 150 },
  ikL: { hand: [0.34, 0.5, 0.52], pole: [0.9, 0.3, 0.1], rot: [0, -60, 0] },
  ikR: { hand: [-0.06, 0.84, 0.52], pole: [-0.9, 0.7, 0.1], rot: [-70, 30, 0] },
};
/** a big yawn (kneeling): arms up and out, head back */
const YAWN: PoseDef = {
  ground: true, root: [0, -0.39, 0.0], pelvis: [4, 0, 0], spine: [-6, 0, 0], neck: [-12, 0, 0], head: [-16, 0, 0], ...KNEEL_LEGS,
  ikL: { hand: [0.42, 1.55, -0.05], pole: [0.9, 1.0, -0.4], rot: [0, 0, -20] },
  ikR: { hand: [-0.42, 1.55, -0.05], pole: [-0.9, 1.0, -0.4], rot: [0, 0, 20] },
};

// ---------------------------------------------------------------- the hero
export type IKGoal = { hand: V3; pole?: V3 };
export type HeroState = {
  pos: V3; rotY: number; pose: PoseInput; t: number; expr: ExprName | [ExprName, ExprName, number];
  look?: [number, number, number?]; shiver?: number; blink?: number; reachL?: IKGoal;
};
const crawlLen = Math.hypot(CRAWL_TO[0] - CRAWL_FROM[0], CRAWL_TO[2] - CRAWL_FROM[2]);
const WALK_V = 0.044, WALK_E = 6;                              // AU per frame (1.3 m/s), ease frames
const walkLen = Math.hypot(HUG[0] - H0[0], HUG[2] - H0[2]);
export const K5 = {
  crawlEnd: B5.start + Math.round(crawlLen / CRAWL_SPEED),   // ~1460
  rise: 0, stand: 0, turn0: 0, turn1: 0,
  walk0: B5.to + 14, walk1: 0,                                 // walk to the crumb (walk1 from the distance)
  kneel0: B5.every + 8, kneel1: B5.every + 22,                 // he kneels as the crumb gets lower (time-lapse)
  yawn0: B5.all + 2, yawn1: B5.night + 6, sleep0: B5.long - 6, sleep1: B5.whileW - 4,
};
K5.rise = K5.crawlEnd - 8; K5.stand = K5.rise + 15; K5.turn0 = K5.rise + 2; K5.turn1 = K5.stand + 12;
K5.walk1 = K5.walk0 + Math.round(walkLen / WALK_V + WALK_E);
/** distance walked by frame f: constant speed with short eases (the walk cycle is driven by it: feet stay planted) */
const walked = (f: number) => {
  const T = K5.walk1 - K5.walk0, v = walkLen / (T - WALK_E), x = clamp01((f - K5.walk0) / T) * T;
  if (x < WALK_E) return (v * x * x) / (2 * WALK_E);
  if (x <= T - WALK_E) return (v * WALK_E) / 2 + v * (x - WALK_E);
  return walkLen - (v * (T - x) * (T - x)) / (2 * WALK_E);
};

export function hero5(f: number): HeroState {
  const t = f / 30;
  // A: crawl out, rise; turn the back to the sun, stretch; the cold hits: hug yourself, shiver
  if (f < S5.night) {
    const cu = clamp01(((f - B5.start) * CRAWL_SPEED) / crawlLen);
    const riseW = ramp(f, K5.rise, K5.stand);
    const pos = onG(lerp3(onG(lerp3(CRAWL_FROM, CRAWL_TO, cu)), H0, riseW));
    const rotY = angMix(faceAz(O_AZ), faceAz(STAND_AZ), ramp(f, K5.turn0, K5.turn1));
    const stretchW = bump(f, K5.stand - 6, K5.stand + 6, B5.danger - 6, B5.danger + 4);
    const cold = ramp(f, B5.danger + 2, B5.starts + 4);
    const pose: PoseInput = [{ pose: crawl, t }, { pose: "stand", w: riseW }, { pose: STRETCH, w: stretchW }, { pose: "hugSelf", w: cold }];
    const expr: HeroState["expr"] = f < K5.rise ? "determined" : f < B5.danger - 2 ? "relieved" : f < B5.starts ? "gasp" : "cold";
    return {
      pos, rotY, pose, t, expr, shiver: 0.4 * cold + 0.6 * ramp(f, B5.because - 10, B5.lose),
      look: [lerp(0, 12, cold), 4 - 10 * cold, 0], blink: f >= K5.stand - 4 && f < B5.danger - 2 ? 1 : undefined,
    };
  }
  // D: looks round, spots the crumb, walks to it, hugs it; kneels and munches; time-lapse; yawns; asleep
  const wd = walked(f), pos = onG(lerp3(H0, HUG, wd / walkLen));
  const rotY = angMix(faceAz(STAND_AZ), faceAz(HUG_AZ), ramp(f, K5.walk0 - 8, K5.walk0 + 6));
  const walkW = bump(f, K5.walk0 - 4, K5.walk0 + 4, K5.walk1 - 8, K5.walk1);
  const hugW = ramp(f, K5.walk1 - 6, K5.walk1 + 4), kneelW = ramp(f, K5.kneel0, K5.kneel1), size = bigCrumbSize(f);
  const tc = ffClock(f, B5.every, B5.all, 4);                 // chew clock (fast-forward in the time-lapse)
  const eatK = ramp(f, B5.youd + 2, B5.youd + 10);
  const chewS = Math.sin(TAU * 2.2 * tc) * eatK, bite = (0.5 + 0.5 * Math.sin(TAU * 0.55 * tc)) * eatK;
  const yawnW = bump(f, K5.yawn0, K5.yawn0 + 10, K5.yawn1 - 4, K5.yawn1 + 6), sleepW = ramp(f, K5.sleep0, K5.sleep1 - 6);
  const pose: PoseInput = [
    { pose: "hugSelf" }, { pose: "walk", t: wd / 1.22, w: walkW }, { pose: standHug(size, bite, chewS), w: hugW },
    { pose: kneelHug(size, bite, chewS), w: kneelW }, { pose: YAWN, w: yawnW }, { pose: SLEEP, w: sleepW },
  ];
  // the time-lapse: his left hand darts out to a crumb and back to his mouth
  let reachL: IKGoal | undefined;
  for (const c of CRUMBS) if (c.eat) {
    const k = bump(f, c.eat - 6, c.eat - 1, c.eat + 1, c.eat + 6);
    if (k > 0.01) {
      const l = toPerson(c.p, pos, rotY), mouth: V3 = [0.04, 1.02 - 0.42 * kneelW, 0.3];
      reachL = { hand: lerp3(mouth, [l[0], l[1] + 0.14, l[2]], k), pole: [0.9, 0.4, -0.2] };
    }
  }
  const lookAround = bump(f, B5.to + 2, B5.to + 8, B5.stay - 4, B5.stay + 4);
  let expr: HeroState["expr"] = "cold", blink: number | undefined;
  if (f >= B5.to + 9) expr = f < B5.stay + 2 ? "wonder" : "determined";
  if (f >= K5.walk1 - 4) expr = "laugh";
  const chewOpen = Math.sin(TAU * 2.2 * tc) > 0.2;
  if (f >= B5.eat - 2) { expr = chewOpen ? "relieved" : "neutral"; blink = 1; }
  if (f >= B5.food - 4 && f < B5.every) { expr = chewOpen ? "laugh" : "neutral"; blink = undefined; }
  if (yawnW > 0.3) { expr = "gasp"; blink = 1; }
  if (sleepW > 0.5) { expr = "relieved"; blink = 1; }
  return {
    pos, rotY, pose, t, expr, blink, reachL,
    shiver: 0.7 * (1 - ramp(f, K5.walk0 - 6, K5.walk0 + 6)),
    look: [lerp(0, 30, lookAround), 4 * lookAround, 0],
  };
}
/** a world point in a person space (no pose); and back */
export function toPerson(p: V3, pos: V3, rotY: number): V3 {
  const a = (rotY * Math.PI) / 180, dx = p[0] - pos[0], dz = p[2] - pos[2];
  return [dx * Math.cos(a) - dz * Math.sin(a), p[1] - pos[1], dx * Math.sin(a) + dz * Math.cos(a)];
}
export function fromPerson(l: V3, pos: V3, rotY: number): V3 {
  const a = (rotY * Math.PI) / 180;
  return [pos[0] + l[0] * Math.cos(a) + l[2] * Math.sin(a), pos[1] + l[1], pos[2] - l[0] * Math.sin(a) + l[2] * Math.cos(a)];
}
/** <You> placement props of a state (for youHead / youHand / youMats) */
export const placed = (s: HeroState) => ({ pose: s.pose, t: s.t, look: s.look as [number, number, number] | undefined, shiver: s.shiver, reachL: s.reachL, position: s.pos, rotationY: s.rotY });
/** the hero's head centre (exact, from his rig) */
export const heroHeadAt = (f: number): V3 => { const v = youHead(placed(hero5(f))); return [v.x, v.y, v.z]; };

// ---------------------------------------------------------------- ants
export type AntState = { pos: V3; rotY: number; speed: number; antennae: number; jaws?: number; sniff?: V3; frost: number };
/** ANT1 walks up beside him as the light drains and stands there, calm and cold (the thermal beat), then waits */
export const ANT1_SPOT = around(H0, 28, 1.45);
const ANT1_IN = around(H0, 70, 8);
/** the thermal ant: walks up beside him as the light drains and stands there, cold and calm, all night */
export function ant1(f: number): AntState {
  const u = ramp(f, B5.danger - 4, B5.because + 2), p = onG(lerp3(ANT1_IN, ANT1_SPOT, u));
  const az = angMix(azOf([ANT1_SPOT[0] - ANT1_IN[0], 0, ANT1_SPOT[2] - ANT1_IN[2]]), STAND_AZ - 6, ramp(f, B5.because - 8, B5.because + 10));
  const warm = ramp(f, B5.sunW - 6, B5.sunW + 8);
  return { pos: p, rotY: faceAz(az), speed: 6 * bump(f, B5.danger - 6, B5.danger + 2, B5.because - 8, B5.because + 2), antennae: f < S5.night ? 0.35 : 0.05 + 0.3 * warm, frost: frost(f) * (1 - 0.5 * warm) };
}
/** the dawn ants, frozen round the pile; [1] is the slow one from the north-east: it stops on "slow down", then (warmed by
 *  the sun) walks over and taps the sleeper's head with an antenna */
export const DAWN_ANTS: { p: V3; az: number }[] = [
  { p: around(HUG, 98, 3.3), az: 200 },
  { p: around(HUG, 58, 2.25), az: 205 },
  { p: around(HUG, 128, 4.6), az: 300 },
];
export const SLOW_TO = DAWN_ANTS[1].p;
const SLOW_FROM = around(SLOW_TO, 25, 5.0);
/** where the slow ant is before sunrise (the dawn camera follows it) */
export const slowAntAt = (f: number) => onG(lerp3(SLOW_FROM, SLOW_TO, ramp(f, B5.whileW - 16, B5.downW + 4)));
export function dawnAnts(f: number): AntState[] {
  const fr = frost(f), warm = ramp(f, B5.sunW - 6, B5.sunW + 8);
  return DAWN_ANTS.map((a, i) => {
    if (i !== 1) return { pos: a.p, rotY: faceAz(a.az), speed: 0, antennae: 0.03 + 0.2 * warm, frost: fr * (1 - 0.4 * warm) };
    const sd = ramp(f, B5.whileW - 16, B5.downW + 4);                     // an eased arrival = it slows down to a stop
    if (f < B5.sunW - 4) return { pos: onG(lerp3(SLOW_FROM, SLOW_TO, sd)), rotY: faceAz(a.az), speed: 4.2 * (1 - ramp(f, B5.slow - 8, B5.downW + 4)), antennae: 0.04 + 0.2 * warm, frost: fr * lerp(0.4, 1, sd) };
    const head = heroHeadAt(f);
    const tapTo = around([head[0], 0, head[2]], azOf([SLOW_TO[0] - head[0], 0, SLOW_TO[2] - head[2]]), 1.15);
    const go = ramp(f, B5.sunW - 4, B5.sunW + 14), azTo = azOf([head[0] - tapTo[0], 0, head[2] - tapTo[2]]);
    return {
      pos: onG(lerp3(SLOW_TO, tapTo, go)), rotY: faceAz(angMix(a.az, azTo, ramp(f, B5.sunW - 8, B5.sunW + 4))),
      speed: 2.4 * bump(f, B5.sunW - 4, B5.sunW + 2, B5.sunW + 10, B5.sunW + 16), antennae: 0.15 + 0.6 * warm, frost: fr * (1 - 0.6 * warm),
      sniff: f > B5.sunW + 8 ? head : undefined,
    };
  });
}

// ---------------------------------------------------------------- cameras
/** a camera spot around a ground centre: azimuth (deg) / distance / height above the ground there */
const camAt = (c: V3, az: number, d: number, h: number): V3 => { const p = around(c, az, d); return [p[0], Math.max(p[1] + 0.25, c[1] + h), p[2]]; };
const camOrbit = (c: V3, az0: number, az1: number, d0: number, d1: number, h0: number, h1: number, f0: number, f1: number) => (f: number): V3 => {
  const u = ramp(f, f0, f1);
  return camAt(c, lerp(az0, az1, u), lerp(d0, d1, u), lerp(h0, h1, u));
};
const CRAWL_SEE = onG(lerp3(CRAWL_FROM, CRAWL_TO, 0.6));
const A_ORB = [B5.start + 10, K5.turn1 + 6] as const;
/** one continuous move: in front of the mouth (3/4 front of the crawl), then orbiting with him through his front as he
 *  stands and turns his back to the sun, until the sun sits behind him */
const camA = (f: number): V3 => {
  const u = ramp(f, A_ORB[0], A_ORB[1]);
  const c = lerp3(CRAWL_SEE, H0, ramp(f, B5.start, K5.stand));
  const arc = Math.sin(Math.PI * u);
  return camAt(c, lerp(O_AZ + 36, STAND_AZ - 9 - 360, u), lerp(3.2, 3.3, u) + 0.6 * arc, lerp(1.7, 0.62, u) + 1.1 * arc);
};
export const CAM_A: CamKey[] = [
  { f: B5.start, pos: camA, look: (f) => up(add3(lerp3(CRAWL_SEE, H0, ramp(f, B5.start, K5.stand)), dirAz(STAND_AZ - 90), 0.25 * ramp(f, K5.rise, A_ORB[1])), lerp(0.35, 1.0, ramp(f, K5.rise, K5.stand + 6))), fov: (f) => lerp(42, 44, ramp(f, A_ORB[0], A_ORB[1])) },
  // the light drains: push in on his face as he hugs himself
  { f: B5.danger + 4, dur: 32, pos: camAt(H0, STAND_AZ - 6, 2.2, 1.05), look: up(H0, 1.28), fov: 40, push: 0.22 },
];
const TH_C = lerp3(H0, ANT1_SPOT, 0.45);
export const CAM_C: CamKey[] = [
  // thermal: from his front-left, the cold ant just beyond him on the right; creeps in and arcs a little
  { f: S5.thermal, pos: camOrbit(TH_C, 260, 268, 5.2, 4.4, 1.35, 1.1, S5.thermal, S5.night), look: (f) => up(lerp3(TH_C, H0, ramp(f, B5.lose, S5.night) * 0.35), 0.8), fov: 44 },
];
const WALK_MID = lerp3(H0, HUG, 0.5);
export const CAM_D: CamKey[] = [
  // "to stay warm": from the west, he looks round, spots the crumb (as big as him) and walks over to hug it
  { f: S5.night, pos: (f) => camAt(WALK_MID, 262, lerp(4.4, 4.0, ramp(f, S5.night, K5.walk1)), 1.05), look: (f) => up(lerp3(lerp3(H0, WALK_MID, 0.4), lerp3(HUG, C1, 0.4), ramp(f, K5.walk0, K5.walk1)), 1.0), fov: 42 },
  // he hugs it and bites its top: front-left, his face over the crumb
  { f: K5.walk1 - 2, dur: 32, pos: camAt(HUG, HUG_AZ - 30, 2.5, 1.1), look: up(lerp3(HUG, C1, 0.3), 1.3), fov: 44, push: 0.08 },
  // time-lapse: low and wide, looking up: the moon races up the sky behind him, he eats crumb after crumb, kneels
  { f: B5.every - 6, dur: 44, pos: camAt(HUG, HUG_AZ - 36, 3.6, 0.35), look: up(lerp3(HUG, C1, 0.3), 1.85), fov: 54 },
  // all night long: in on the yawn, he flops asleep on the crumb
  { f: B5.all + 2, dur: 32, pos: camAt(HUG, HUG_AZ - 28, 2.3, 0.75), look: up(lerp3(HUG, C1, 0.35), 0.95), fov: 44 },
];
const SLEEP_C = lerp3(HUG, C1, 0.4);
/** the sleeper's framing: in front-left of him (his face), the tapping ant on the left of the frame */
const F2_LOOK = up(add3(SLEEP_C, dirAz(DAWN_AZ + 180 + 100 - 90), 0.45), 0.72);
export const CAM_F: CamKey[] = [
  // dawn: wide and a little high on the sleeper and the frozen ants, the sky lightening behind them; the slow ant
  // comes in from the left and stops; the camera keeps creeping in
  { f: S5.dawn, pos: camAt(SLEEP_C, DAWN_AZ + 195, 6.6, 1.6), look: up(add3(SLEEP_C, dirAz(DAWN_AZ), 1.2), 0.7), fov: 46, push: 0.12 },
  // the sun is up and touches them: in on the sleeper, the ant walks over and taps him
  { f: B5.wait - 14, dur: 46, pos: camAt(SLEEP_C, DAWN_AZ + 200, 3.9, 0.75), look: F2_LOOK, fov: 44, push: 0.1 },
];
