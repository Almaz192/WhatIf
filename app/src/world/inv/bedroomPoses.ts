// What If 02 "Invisible" draft 2 (agent W): the hero's poses in his bed (bedroom.tsx), pure math for rig.ts. The person
// origin sits on the FLOOR under his pelvis (HERO_BED); the caller turns him (rotationY) and moves him for the
// spring out of bed. One PoseDef from a few 0..1 controls, so every in-between is continuous:
//   up       lying back on the pillow (asleep) -> sitting up straight, legs stay flat on the mattress (a curl midway)
//   stretch  arms straight overhead, back arched, head tipped back (the yawn)
//   hands    hands up in front of the face, palms toward him (looking at them)
//   cheer    hands spread wide at shoulder height (the big grin)
//   lap      hands back down on the duvet over the lap
//   fling    both hands throw the duvet off toward the foot end
//   swing    legs from straight on the mattress to bent over the edge, feet on the floor (hands push on the mattress)
//   rise     from sitting on the edge up onto the feet, arms flying up
// Arms are IK goals in CHEST space (they ride on the spine as it curls / arches); legs are leg IK goals (person space).
import type { PoseDef, IK, V3 } from "../../cast/rig";
import { DIM } from "../../cast/rig";
import { BR } from "./bedroomLayout";

export type BedState = { up: number; stretch: number; hands: number; cheer: number; lap: number; fling: number; swing: number; rise: number; t: number };
export const BED0: BedState = { up: 0, stretch: 0, hands: 0, cheer: 0, lap: 0, fling: 0, swing: 0, rise: 0, t: 0 };

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const mix3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const D2R = Math.PI / 180;

const MT = BR.bed.top;
/** pelvis origin heights over the mattress: lying on the back / sitting on the seat */
export const ROOT_LIE = MT + 0.118 - DIM.pelvisY;
export const ROOT_SIT = MT + 0.13 - DIM.pelvisY;

/** one arm's goal path: chest-space wrist goals of the states, mixed in order; `arc` swings the wrist out sideways
 *  in the middle of a move (so it never cuts through the head or the chest) */
type ArmKey = { hand: V3; pole: V3; rot: V3 };
const side = (k: ArmKey, s: 1 | -1): ArmKey => ({ hand: [s * k.hand[0], k.hand[1], k.hand[2]], pole: [s * k.pole[0], k.pole[1], k.pole[2]], rot: [k.rot[0], s * k.rot[1], s * k.rot[2]] });
const A = {
  /** asleep: left hand on the chest (on top of the duvet), right arm up on the pillow beside the head */
  sleepL: { hand: [0.02, 0.25, 0.19], pole: [0.6, -0.1, 0.25], rot: [0, 0, 0] } as ArmKey,
  sleepR: { hand: [-0.31, 0.6, -0.04], pole: [-0.75, 0.35, -0.25], rot: [0, 0, 30] } as ArmKey,
  /** propping up on the mattress beside the hips while sitting up */
  prop: { hand: [0.27, -0.04, 0.06], pole: [0.6, 0.3, -0.5], rot: [0, 0, 0] } as ArmKey,
  stretch: { hand: [0.13, 0.9, 0.0], pole: [0.7, 0.4, -0.3], rot: [0, 0, -8] } as ArmKey,
  look: { hand: [0.12, 0.44, 0.33], pole: [0.75, 0.15, -0.3], rot: [-10, -75, 0] } as ArmKey,
  cheer: { hand: [0.35, 0.42, 0.24], pole: [0.85, 0.2, -0.3], rot: [-20, -60, 10] } as ArmKey,
  lap: { hand: [0.17, 0.15, 0.33], pole: [0.7, 0.1, -0.2], rot: [-60, 0, 0] } as ArmKey,
  fling: { hand: [0.22, 0.26, 0.5], pole: [0.75, 0.0, -0.2], rot: [-80, 0, 0] } as ArmKey,
  push: { hand: [0.26, -0.1, 0.02], pole: [0.6, 0.4, -0.5], rot: [0, 0, 0] } as ArmKey,
  yes: { hand: [0.28, 0.8, 0.14], pole: [0.8, 0.3, -0.2], rot: [-20, 0, 0] } as ArmKey,
};
function arm(s: BedState, sd: 1 | -1): IK {
  let k = sd > 0 ? A.sleepL : A.sleepR;
  const go = (to: ArmKey, w: number, arc = 0) => {
    if (w <= 0) return;
    const t = side(to, sd), m = mix3(k.hand, t.hand, w);
    m[0] += sd * arc * Math.sin(Math.PI * clamp01(w));
    k = { hand: m, pole: mix3(k.pole, t.pole, w), rot: mix3(k.rot, t.rot, w) };
  };
  const wUp = clamp01(s.up);
  go(A.prop, ss(0, 0.45, wUp) * (1 - s.stretch), 0.06);
  go(A.stretch, s.stretch, 0.12);
  go(A.look, s.hands, 0.18);
  go(A.cheer, s.cheer, 0.05);
  go(A.lap, s.lap, 0.04);
  go(A.fling, s.fling, 0.02);
  go(A.push, s.swing * (1 - s.rise), 0.05);
  go(A.yes, s.rise, 0.12);
  // the hands are given in the person's own side convention already (side() mirrors x for the right arm)
  return { hand: k.hand, pole: k.pole, rot: k.rot, space: "chest" };
}

/** the hip joint of a side in person space for a pelvis pitch p (deg) and root height ry */
const hipAt = (sd: 1 | -1, p: number, ry: number, rz: number): V3 => {
  const a = p * D2R;
  return [sd * DIM.hipX, DIM.pelvisY + ry + DIM.hipY * Math.cos(a), rz + DIM.hipY * Math.sin(a)];
};
/** where the ankles go when he sits on the edge (person space: feet flat on the floor in front of the bed) */
const EDGE_ANKLE = (sd: 1 | -1): V3 => [sd * 0.13, DIM.ankle, 0.44];

export function bedPose(s: BedState): PoseDef {
  const u = clamp01(s.up), curl = Math.sin(Math.PI * u);
  const a = ss(0, 0.5, s.rise), b = ss(0.2, 1, s.rise);
  const pelvis = lerp(-86, -6, u) + 22 * a - 24 * b - 4 * s.fling;
  const spine = lerp(5, 8, u) + 16 * curl - 12 * s.stretch + 6 * s.fling + 8 * s.swing * (1 - s.rise) + 6 * a - 16 * b;
  const neck = lerp(24, 4, u) + 6 * curl - 8 * s.stretch + 10 * s.hands - 3 * s.cheer;
  const head = lerp(12, -2, u) - 16 * s.stretch + 14 * s.hands - 4 * s.cheer - 6 * a;
  const ry = lerp(ROOT_LIE, ROOT_SIT, u) + (0.0 - ROOT_SIT) * b + 0.05 * Math.sin(Math.PI * ss(0.55, 1, s.rise));
  const rz = 0.36 * a;
  // legs: straight along the mattress (toes up, falling out a little) -> bent over the edge -> standing on the feet
  const legs = (sd: 1 | -1) => {
    const h = hipAt(sd, pelvis, ry, rz);
    const flat: V3 = [h[0] + sd * 0.012, h[1] - 0.012, h[2] + 0.725];
    const g = mix3(flat, EDGE_ANKLE(sd), s.swing);
    return { ankle: g, pole: [sd * 0.22, h[1] + lerp(1.2, 0.4, s.swing), h[2] + lerp(0.5, 1.4, s.swing)] as V3, toe: lerp(-72, 0, ss(0.2, 0.8, s.swing)), yaw: lerp(16, 6, s.swing) };
  };
  return {
    root: [0, ry, rz], pelvis: [pelvis, 0, 0], spine: [spine, 0, 0], neck: [neck, 0, 0], head: [head, 0, 0],
    ikFL: legs(1), ikFR: legs(-1), ikL: arm(s, 1), ikR: arm(s, -1),
  };
}
