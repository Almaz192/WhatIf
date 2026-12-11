// "You" rig: a 16-bone skeleton (pure math: FK, two-bone arm IK, pose library, layered blending), adapted from the
// Glitch History cast3d rig to an adult 1.76 m figure with a big (2D-style) head. Nothing here touches the scene, so a
// camera or an effect can ask where a hand, the mouth or the head is on any frame (render-safety).
// Person space: origin on the ground between the feet, +y up, +z = the way the person faces, +x = the person's LEFT.
// Angles are degrees. Rest pose = arms and legs hanging straight down.
//   pelvis/spine/neck/head [x, y, z] (order YXZ): x+ bends / nods forward, y+ turns to the person's left, z+ leans right.
//   shoulders/hips [x, y, z] (order XZY): x- swings the limb forward, z+ swings the LEFT limb out (z- for the right),
//   y twists it. elbows: negative bends the forearm forward. knees: positive bends the shin back. ankles: + toes down.
import * as THREE from "three";

export type V3 = [number, number, number];
export const BONES = ["pelvis", "spine", "neck", "head", "shL", "elL", "haL", "shR", "elR", "haR", "hipL", "knL", "ftL", "hipR", "knR", "ftR"] as const;
export type Bone = (typeof BONES)[number];

/** body dimensions in metres: 1.73 m to the top of the hair, head ~1/4.3 of the height (the retro sheet's big heads,
 *  toned down for a 3D figure seen from behind) */
export const DIM = {
  pelvisY: 0.86, hipX: 0.085, hipY: -0.05, thigh: 0.37, shin: 0.36, ankle: 0.08,
  spineY: 0.05, neckY: 0.36, headY: 0.05, headC: 0.18,
  headR: [0.165, 0.2, 0.172] as V3,       // head half-sizes (x, y, z) of the rounded-block head
  shX: 0.168, shY: 0.31, upper: 0.25, fore: 0.23, hand: 0.09,
};
/** person height (top of the hair) in metres */
export const YOU_HEIGHT = 1.73;
/** cycles: one full cycle (two steps) per `period` s, moving forward at `speed` m/s */
export const WALK = { period: 1.0, speed: 1.22 };
export const RUN = { period: 0.66, speed: 3.1 };
export const JOG = { period: 0.78, speed: 2.2 };
/** climb(u): the ledge top is at this height / distance in front, in the person space of u = 0 */
export const CLIMB = { ledgeY: 1.42, ledgeZ: 0.32 };

const ORDER: Record<Bone, THREE.EulerOrder> = {
  pelvis: "YXZ", spine: "YXZ", neck: "YXZ", head: "YXZ",
  shL: "XZY", elL: "XYZ", haL: "XYZ", shR: "XZY", elR: "XYZ", haR: "XYZ",
  hipL: "XZY", knL: "XYZ", ftL: "XYZ", hipR: "XZY", knR: "XYZ", ftR: "XYZ",
};

/** arm IK goal: wrist position (person space unless space = "chest"), elbow pole, hand rotation [x,y,z] deg */
export type IK = { hand: V3; pole?: V3; space?: "root" | "chest"; rot?: V3 };
/** a pose: joint angles (deg; hinges as one number), a pelvis offset `root` (m), optional arm IK goals, and
 *  `ground`: shift the pose vertically so its lowest contact point (soles, knees, seat, hands) touches y = 0 */
/** leg IK goal: ankle position (person space), knee pole (person space, default: in front of the knee), foot pitch
 *  `toe` (deg, + = toes down) and `yaw` (deg, + = toes turned out); the sole is otherwise kept level */
export type LegIK = { ankle: V3; pole?: V3; toe?: number; yaw?: number };
/** a pose: joint angles (deg; hinges as one number), a pelvis offset `root` (m), optional arm / leg IK goals, and
 *  `ground`: shift the pose vertically so its lowest contact point touches y = 0 (with leg IK: the lowest NON-foot
 *  contact - seat, knees, hands - and then the feet are re-planted on their ankle goals) */
export type PoseDef = Partial<Record<Bone, V3 | number>> & { root?: V3; ikL?: IK; ikR?: IK; ikFL?: LegIK; ikFR?: LegIK; ground?: boolean };
export type PoseFn = (t: number) => PoseDef;

export type Rig = { q: Record<Bone, THREE.Quaternion>; root: THREE.Vector3 };
export type Mats = Record<Bone, THREE.Matrix4>;

const D2R = Math.PI / 180;
const _e = new THREE.Euler();
const qFrom = (b: Bone, v: V3 | number | undefined, out = new THREE.Quaternion()) => {
  if (v === undefined) return out.identity();
  const a = typeof v === "number" ? ([v, 0, 0] as V3) : v;
  return out.setFromEuler(_e.set(a[0] * D2R, a[1] * D2R, a[2] * D2R, ORDER[b]));
};
export const emptyRig = (): Rig => ({ q: Object.fromEntries(BONES.map((b) => [b, new THREE.Quaternion()])) as Record<Bone, THREE.Quaternion>, root: new THREE.Vector3() });
export const cloneRig = (r: Rig): Rig => ({ q: Object.fromEntries(BONES.map((b) => [b, r.q[b].clone()])) as Record<Bone, THREE.Quaternion>, root: r.root.clone() });

// ---------------------------------------------------------------- forward kinematics
const _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
const local = (x: number, y: number, z: number, q: THREE.Quaternion) => new THREE.Matrix4().compose(_p.set(x, y, z), q, _s);
/** bone matrices in person space */
export function fk(r: Rig): Mats {
  const d = DIM, q = r.q;
  const pelvis = local(r.root.x, d.pelvisY + r.root.y, r.root.z, q.pelvis);
  const spine = pelvis.clone().multiply(local(0, d.spineY, 0, q.spine));
  const neck = spine.clone().multiply(local(0, d.neckY, 0, q.neck));
  const head = neck.clone().multiply(local(0, d.headY, 0, q.head));
  const arm = (s: number, sh: Bone, el: Bone, ha: Bone) => {
    const S = spine.clone().multiply(local(s * d.shX, d.shY, 0, q[sh]));
    const E = S.clone().multiply(local(0, -d.upper, 0, q[el]));
    const H = E.clone().multiply(local(0, -d.fore, 0, q[ha]));
    return [S, E, H];
  };
  const leg = (s: number, hip: Bone, kn: Bone, ft: Bone) => {
    const Hh = pelvis.clone().multiply(local(s * d.hipX, d.hipY, 0, q[hip]));
    const K = Hh.clone().multiply(local(0, -d.thigh, 0, q[kn]));
    const F = K.clone().multiply(local(0, -d.shin, 0, q[ft]));
    return [Hh, K, F];
  };
  const [shL, elL, haL] = arm(1, "shL", "elL", "haL");
  const [shR, elR, haR] = arm(-1, "shR", "elR", "haR");
  const [hipL, knL, ftL] = leg(1, "hipL", "knL", "ftL");
  const [hipR, knR, ftR] = leg(-1, "hipR", "knR", "ftR");
  return { pelvis, spine, neck, head, shL, elL, haL, shR, elR, haR, hipL, knL, ftL, hipR, knR, ftR };
}
export const bonePoint = (m: Mats, b: Bone, p: V3): THREE.Vector3 => new THREE.Vector3(...p).applyMatrix4(m[b]);

/** contact points used by `ground` poses: soles (heel, toe), knee caps, seat, hands */
const CONTACTS: [Bone, V3][] = [
  ["ftL", [0, -DIM.ankle, -0.05]], ["ftL", [0, -DIM.ankle, 0.17]], ["ftR", [0, -DIM.ankle, -0.05]], ["ftR", [0, -DIM.ankle, 0.17]],
  ["knL", [0, 0, 0.06]], ["knR", [0, 0, 0.06]], ["knL", [0, -0.12, 0.05]], ["knR", [0, -0.12, 0.05]],
  ["pelvis", [0, -0.13, -0.04]], ["pelvis", [0.08, -0.12, -0.06]], ["pelvis", [-0.08, -0.12, -0.06]],
  ["haL", [0, -0.09, 0.0]], ["haR", [0, -0.09, 0.0]], ["spine", [0, 0.2, 0.13]], ["spine", [0, 0.3, 0.12]],
];
export function lowestPoint(r: Rig, feet = true) {
  const m = fk(r);
  let lo = Infinity;
  for (const [b, p] of CONTACTS) if (feet || (b !== "ftL" && b !== "ftR")) lo = Math.min(lo, bonePoint(m, b, p).y);
  return lo;
}
/** contact heights of a rig (sheets / tests): soles, knees, seat, hands */
export function contacts(r: Rig) {
  const m = fk(r), y = (b: Bone, p: V3) => +bonePoint(m, b, p).y.toFixed(3);
  return {
    heelL: y("ftL", [0, -DIM.ankle, -0.05]), toeL: y("ftL", [0, -DIM.ankle, 0.17]), heelR: y("ftR", [0, -DIM.ankle, -0.05]), toeR: y("ftR", [0, -DIM.ankle, 0.17]),
    kneeL: y("knL", [0, 0, 0.06]), kneeR: y("knR", [0, 0, 0.06]), seat: y("pelvis", [0, -0.13, -0.04]),
    handL: y("haL", [0, -0.09, 0]), handR: y("haR", [0, -0.09, 0]),
  };
}

// ---------------------------------------------------------------- leg IK
/** solve one leg (side +1 = left) so the ankle reaches `ik.ankle`: the knee bends toward the pole, the foot sole is
 *  set level in person space (plus toe pitch / yaw); writes q.hip*, q.kn*, q.ft* */
export function solveLeg(r: Rig, side: 1 | -1, ik: LegIK) {
  const d = DIM;
  const pelvis = local(r.root.x, d.pelvisY + r.root.y, r.root.z, r.q.pelvis);
  const inv = pelvis.clone().invert();
  const T = new THREE.Vector3(...ik.ankle).applyMatrix4(inv);
  const S = new THREE.Vector3(side * d.hipX, d.hipY, 0);
  const P = ik.pole ? new THREE.Vector3(...ik.pole).applyMatrix4(inv) : S.clone().add(new THREE.Vector3(side * 0.12, -0.2, 1));
  const a = d.thigh, b = d.shin;
  const dv = _v().subVectors(T, S);
  const dist = THREE.MathUtils.clamp(dv.length(), Math.abs(a - b) + 0.02, a + b - 0.002);
  const dir = dv.normalize();
  const A = Math.acos(THREE.MathUtils.clamp((a * a + dist * dist - b * b) / (2 * a * dist), -1, 1));
  let n = _v().crossVectors(dir, _v().subVectors(P, S));
  if (n.lengthSq() < 1e-8) n = new THREE.Vector3(1, 0, 0);
  n.normalize();
  const u = dir.clone().multiplyScalar(Math.cos(A)).add(_v().crossVectors(n, dir).multiplyScalar(Math.sin(A))).normalize();
  const E = S.clone().addScaledVector(u, a);
  const f = _v().subVectors(S.clone().addScaledVector(dir, dist), E).normalize();
  const yAx = u.clone().negate();
  let zAx = f.clone().addScaledVector(u, -f.dot(u)).negate();   // the shin swings to -z of the thigh frame
  if (zAx.lengthSq() < 1e-6) zAx = new THREE.Vector3(0, 0, 1).addScaledVector(yAx, -yAx.z);
  zAx.normalize();
  const xAx = _v().crossVectors(yAx, zAx).normalize();
  const hip = side > 0 ? "hipL" : "hipR", kn = side > 0 ? "knL" : "knR", ft = side > 0 ? "ftL" : "ftR";
  r.q[hip].setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAx, yAx, zAx));
  r.q[kn].setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.acos(THREE.MathUtils.clamp(u.dot(f), -1, 1)));
  const want = new THREE.Quaternion().setFromEuler(_e.set((ik.toe ?? 0) * D2R, side * (ik.yaw ?? 0) * D2R, 0, "YXZ"));
  const knW = r.q.pelvis.clone().multiply(r.q[hip]).multiply(r.q[kn]);
  r.q[ft].copy(knW.invert().multiply(want));
}

// ---------------------------------------------------------------- arm IK
const _v = () => new THREE.Vector3();
/** solve one arm (side +1 = left, -1 = right) so the wrist reaches `hand` */
export function solveArm(r: Rig, side: 1 | -1, ik: IK) {
  const d = DIM;
  const pelvis = local(r.root.x, d.pelvisY + r.root.y, r.root.z, r.q.pelvis);
  const spine = pelvis.multiply(local(0, d.spineY, 0, r.q.spine));
  const inv = spine.clone().invert();
  const T = new THREE.Vector3(...ik.hand);
  if (ik.space !== "chest") T.applyMatrix4(inv);
  const S = new THREE.Vector3(side * d.shX, d.shY, 0);
  const P = ik.pole ? new THREE.Vector3(...ik.pole) : new THREE.Vector3(side * 0.55, 0.0, -0.3);
  if (ik.pole && ik.space !== "chest") P.applyMatrix4(inv);
  const a = d.upper, b = d.fore;
  const dv = _v().subVectors(T, S);
  const dist = THREE.MathUtils.clamp(dv.length(), Math.abs(a - b) + 0.02, a + b - 0.002);
  const dir = dv.normalize();
  const cosA = THREE.MathUtils.clamp((a * a + dist * dist - b * b) / (2 * a * dist), -1, 1);
  const A = Math.acos(cosA);
  const toPole = _v().subVectors(P, S);
  let n = _v().crossVectors(dir, toPole);
  if (n.lengthSq() < 1e-8) n = _v().crossVectors(dir, new THREE.Vector3(0, 0, -1));
  if (n.lengthSq() < 1e-8) n = new THREE.Vector3(1, 0, 0);
  n.normalize();
  const u = dir.clone().multiplyScalar(Math.cos(A)).add(_v().crossVectors(n, dir).multiplyScalar(Math.sin(A))).normalize();
  const E = S.clone().addScaledVector(u, a);
  const Tw = S.clone().addScaledVector(dir, dist);
  const f = _v().subVectors(Tw, E).normalize();
  const yAx = u.clone().negate();
  let zAx = f.clone().addScaledVector(u, -f.dot(u));
  if (zAx.lengthSq() < 1e-6) zAx = _v().crossVectors(n, u);
  zAx.normalize();
  const xAx = _v().crossVectors(yAx, zAx).normalize();
  const m = new THREE.Matrix4().makeBasis(xAx, yAx, zAx);
  const sh = side > 0 ? "shL" : "shR", el = side > 0 ? "elL" : "elR", ha = side > 0 ? "haL" : "haR";
  r.q[sh].setFromRotationMatrix(m);
  const flex = Math.acos(THREE.MathUtils.clamp(u.dot(f), -1, 1));
  r.q[el].setFromAxisAngle(new THREE.Vector3(1, 0, 0), -flex);
  qFrom(ha, ik.rot, r.q[ha]);
}

// ---------------------------------------------------------------- resolving / blending
export function resolvePose(def: PoseDef): Rig {
  const r = emptyRig();
  for (const b of BONES) qFrom(b, def[b], r.q[b]);
  if (def.root) r.root.set(...def.root);
  const legs = () => { if (def.ikFL) solveLeg(r, 1, def.ikFL); if (def.ikFR) solveLeg(r, -1, def.ikFR); };
  legs();
  if (def.ikL) solveArm(r, 1, def.ikL);
  if (def.ikR) solveArm(r, -1, def.ikR);
  if (def.ground) {
    // IK hand goals are given relative to the un-grounded body: they move down / up with it; feet stay planted
    const dy = -lowestPoint(r, !(def.ikFL || def.ikFR));
    r.root.y += dy;
    legs();
    const sh = (ik: IK): IK => ({ ...ik, hand: [ik.hand[0], ik.hand[1] + dy, ik.hand[2]], pole: ik.pole ? [ik.pole[0], ik.pole[1] + dy, ik.pole[2]] : undefined });
    if (def.ikL && def.ikL.space !== "chest") solveArm(r, 1, sh(def.ikL));
    if (def.ikR && def.ikR.space !== "chest") solveArm(r, -1, sh(def.ikR));
  }
  return r;
}

export type Mask = "all" | "upper" | "arms" | "armL" | "armR" | "legs" | "head" | "trunk";
const MASKS: Record<Mask, Bone[]> = {
  all: [...BONES],
  upper: ["spine", "neck", "head", "shL", "elL", "haL", "shR", "elR", "haR"],
  arms: ["shL", "elL", "haL", "shR", "elR", "haR"],
  armL: ["shL", "elL", "haL"],
  armR: ["shR", "elR", "haR"],
  legs: ["pelvis", "hipL", "knL", "ftL", "hipR", "knR", "ftR"],
  head: ["neck", "head"],
  trunk: ["pelvis", "spine", "neck", "head"],
};
/** in-place: rig a moves toward rig b by w on the masked bones (the root follows when the pelvis is in the mask) */
export function blendInto(a: Rig, b: Rig, w: number, mask: Mask = "all") {
  if (w <= 0) return a;
  const k = Math.min(1, w);
  for (const bone of MASKS[mask]) a.q[bone].slerp(b.q[bone], k);
  if (MASKS[mask].includes("pelvis")) a.root.lerp(b.root, k);
  return a;
}
/** multiply an extra local rotation (deg) onto a bone */
export function addRot(r: Rig, b: Bone, deg: V3) {
  if (!deg[0] && !deg[1] && !deg[2]) return;
  r.q[b].multiply(qFrom(b, deg));
}

// ---------------------------------------------------------------- the pose library
const S = Math.sin, C = Math.cos, TAU = Math.PI * 2;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const sstep = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mixN = (a: number, b: number, t: number) => a + (b - a) * t;
const mixV = (a: V3, b: V3, t: number): V3 => [mixN(a[0], b[0], t), mixN(a[1], b[1], t), mixN(a[2], b[2], t)];
const arm0 = { shL: [3, 0, 8] as V3, shR: [3, 0, -8] as V3, elL: -10, elR: -10 };

/** crouch on the feet (also the end of climb): feet planted flat by leg IK, arms around the knees */
const CROUCH: PoseDef = {
  root: [0, -0.43, -0.1], pelvis: [24, 0, 0], spine: [22, 0, 0], neck: [-8, 0, 0], head: [-26, 0, 0],
  ikFL: { ankle: [0.13, 0.08, 0.06], pole: [0.35, 0.6, 1.2], yaw: 8 }, ikFR: { ankle: [-0.12, 0.08, 0.04], pole: [-0.35, 0.6, 1.2], yaw: 8 },
  ikL: { hand: [0.07, 0.3, 0.33], pole: [0.6, 0.6, 0.2], rot: [0, -20, 0] },
  ikR: { hand: [-0.07, 0.29, 0.34], pole: [-0.6, 0.6, 0.2], rot: [0, 20, 0] },
};
/** kneeling base (drinking): both knees on the ground, insteps flat behind, upright hips */
const KNEEL: PoseDef = {
  root: [0, -0.39, 0.0], pelvis: [8, 0, 0], spine: [14, 0, 0], neck: [6, 0, 0], head: [-4, 0, 0],
  ikFL: { ankle: [0.1, 0.03, -0.3], pole: [0.15, 0.0, 1.0], toe: 150 }, ikFR: { ankle: [-0.1, 0.03, -0.3], pole: [-0.15, 0.0, 1.0], toe: 150 },
  shL: [4, 0, 10], elL: -12, shR: [4, 0, -10], elR: -12,
};
/** where the right hand touches the dew drop in "drink" (person space); put the drop surface here */
export const DRINK = { touch: [-0.1, 0.42, 0.46] as V3 };
/** the water blob the right hand carries during drink(u): size 0..1 and the shake-off spray 0..1 */
export const drinkWater = (u: number) => ({ size: sstep(0.18, 0.3, u) * (1 - sstep(0.62, 0.74, u) * 0.55) * (1 - sstep(0.76, 0.9, u)), spray: sstep(0.74, 1, u) });

export const POSES = {
  /** relaxed standing */
  stand: { ...arm0, hipL: [0, 0, 2.5], hipR: [0, 0, -2.5], spine: [1, 0, 0], head: [-1, 0, 0] },
  /** walk cycle; t in seconds (WALK.period per cycle) */
  walk: (t: number) => {
    const p = (TAU * t) / WALK.period;
    const hl = -23 * S(p), hr = 23 * S(p);
    const kl = 5 + 44 * Math.max(0, C(p)) ** 1.6, kr = 5 + 44 * Math.max(0, -C(p)) ** 1.6;
    return {
      root: [0, -0.016 + 0.014 * C(2 * p), 0],
      pelvis: [2, 6 * S(p), 2 * C(2 * p)],
      spine: [4, -8 * S(p), 0], neck: [0, 3 * S(p), 0], head: [-3, 2 * S(p), 0],
      hipL: [hl, 0, 2], knL: kl, ftL: -0.55 * (hl + kl) + 5,
      hipR: [hr, 0, -2], knR: kr, ftR: -0.55 * (hr + kr) + 5,
      shL: [22 * S(p), 0, 8], elL: -18 - 12 * Math.max(0, -S(p)),
      shR: [-22 * S(p), 0, -8], elR: -18 - 12 * Math.max(0, S(p)),
    } as PoseDef;
  },
  /** run cycle; t in seconds (RUN.period per cycle): forward lean, bent arms pumping, a flight phase */
  run: (t: number) => {
    const p = (TAU * t) / RUN.period;
    const hl = -40 * S(p) - 10, hr = 40 * S(p) - 10;
    const kl = 18 + 92 * Math.max(0, C(p)) ** 1.4 + 22 * Math.max(0, -C(p)) ** 2;
    const kr = 18 + 92 * Math.max(0, -C(p)) ** 1.4 + 22 * Math.max(0, C(p)) ** 2;
    return {
      root: [0, -0.07 + 0.045 * Math.abs(S(p)) ** 0.7, 0],
      pelvis: [8, 9 * S(p), 0], spine: [9, -14 * S(p), 0], neck: [-2, 6 * S(p), 0], head: [-10, 2 * S(p), 0],
      hipL: [hl, 0, 3], knL: kl, ftL: -0.45 * (hl + kl) + 12,
      hipR: [hr, 0, -3], knR: kr, ftR: -0.45 * (hr + kr) + 12,
      shL: [44 * S(p) - 6, 0, 12], elL: -88 + 14 * S(p), haL: [0, 0, 8],
      shR: [-44 * S(p) - 6, 0, -12], elR: -88 - 14 * S(p), haR: [0, 0, -8],
    } as PoseDef;
  },
  /** looking up at something huge: leaning back, head tipped back, arms hanging a little behind */
  lookUp: {
    spine: [-3, 0, 0], neck: [-18, 0, 0], head: [-26, 0, 0], pelvis: [-6, 0, 0],
    shL: [10, 0, 10], shR: [10, 0, -10], elL: -8, elR: -8, hipL: [3, 0, 3], hipR: [3, 0, -3], knL: 4, knR: 4, ftL: -3, ftR: -3,
  },
  /** waving both arms above the head and shouting up; t in seconds (~2.2 waves per second) */
  waveShout: (t: number) => {
    const w = S(TAU * 2.2 * t), w2 = S(TAU * 2.2 * t + 0.9);
    return {
      root: [0, 0.01 * Math.abs(w), 0],
      spine: [-4, 0, 2 * w], neck: [-12, 0, 0], head: [-20, 0, -3 * w], pelvis: [-6, 0, 0],
      hipL: [0, 0, 5], hipR: [0, 0, -5],
      ikL: { hand: [0.4 + 0.09 * w, 1.66, 0.1], pole: [0.9, 1.1, -0.2], rot: [0, 0, -10 + 25 * w2] },
      ikR: { hand: [-0.4 + 0.09 * w, 1.66, 0.1], pole: [-0.9, 1.1, -0.2], rot: [0, 0, 10 + 25 * w2] },
    } as PoseDef;
  },
  /** startled step back: weight on the back foot, leaning away, hands up in front */
  stepBack: {
    root: [0, -0.03, -0.1], pelvis: [-9, 7, 0], spine: [-5, 3, 0], neck: [-2, 0, 0], head: [6, -4, 0],
    hipL: [-14, 0, 4], knL: 12, ftL: 6, hipR: [16, 0, -6], knR: 20, ftR: -4,
    ikL: { hand: [0.15, 1.15, 0.25], pole: [0.7, 0.8, -0.3], rot: [-60, 0, 10] },
    ikR: { hand: [-0.13, 1.1, 0.27], pole: [-0.7, 0.8, -0.3], rot: [-60, 0, -10] },
  },
  /** leaning over an edge to peek down: bent at the hips, head down, arms back for balance */
  leanOver: {
    root: [0, -0.02, -0.09], pelvis: [34, 0, 0], spine: [20, 0, 0], neck: [12, 0, 0], head: [10, 0, 0],
    hipL: [-30, 0, 4], knL: 14, ftL: -4, hipR: [-30, 0, -4], knR: 14, ftR: -4,
    shL: [40, 0, 22], elL: -14, shR: [40, 0, -22], elR: -14,
  },
  /** kneeling at a water drop, face forward into it, hands kept well away (out behind) */
  kneelDrink: {
    ...KNEEL, pelvis: [24, 0, 0], spine: [30, 0, 0], neck: [14, 0, 0], head: [-6, 0, 0], root: [0, -0.41, -0.04],
    shL: [62, 0, 26], elL: -8, haL: [-20, 0, 0], shR: [62, 0, -26], elR: -8, haR: [-20, 0, 0],
  },
  /** kneeling and drinking from a dew drop, u = 0..1 progress (NOT seconds): reach and touch the drop (0-0.25), a
   *  blob of water sticks to the hand and comes away (0.25-0.4), sip from it (0.4-0.72), shake it off (0.74-1).
   *  The drop surface goes at DRINK.touch; the blob / spray come from drinkWater(u) (automatic for pose "drink") */
  drink: (u: number) => {
    const reach = sstep(0.04, 0.22, u) * (1 - sstep(0.26, 0.4, u));
    const sip = sstep(0.36, 0.5, u) * (1 - sstep(0.68, 0.78, u));
    const shake = sstep(0.74, 0.8, u);
    const sw = shake * Math.sin(TAU * 20 * u);
    const lean = 14 * reach + 6 * sip;
    const rest: V3 = [-0.17, 0.66, 0.16], touch: V3 = [DRINK.touch[0], DRINK.touch[1] + 0.06, DRINK.touch[2] - 0.05];
    const sipP: V3 = [-0.03, 1.02, 0.31], shakeP: V3 = [-0.34, 0.98, 0.42];
    let hand = mixV(rest, touch, reach);
    hand = mixV(hand, sipP, sip);
    hand = mixV(hand, [shakeP[0], shakeP[1] + 0.04 * sw, shakeP[2]], shake * (1 - sip));
    return {
      ...KNEEL, spine: [14 + lean, 0, 0], neck: [6 + 4 * reach - 2 * sip, 0, 0], head: [-4 + 8 * reach + 12 * sip, -6 * shake, 0],
      shL: [4, 0, 10], elL: -14,
      ikR: { hand, pole: [-0.7, 0.4, -0.2], rot: [mixN(-40, -110, sip) + 30 * shake, 0, -25 * sw] },
    } as PoseDef;
  },
  /** crouching low on the feet, arms around the knees */
  crouch: CROUCH,
  /** head-first dive / slide into a crack: body flat, arms stretched ahead (the caller moves the person) */
  dive: {
    root: [0, -0.62, -0.25], pelvis: [80, 0, 0], spine: [4, 0, 0], neck: [-14, 0, 0], head: [-20, 0, 0],
    hipL: [-4, 0, 6], knL: 22, ftL: 40, hipR: [4, 0, -6], knR: 34, ftR: 40,
    shL: [-168, 0, 14], elL: -6, shR: [-168, 0, -14], elR: -6,
  },
  /** sitting on the ground hugging the knees (pair with the shiver prop for the cold): seat and feet on the ground */
  sitHug: {
    ground: true, root: [0, -0.78, -0.16], pelvis: [-14, 0, 0], spine: [34, 0, 0], neck: [-4, 0, 0], head: [-12, 0, 0],
    ikFL: { ankle: [0.11, 0.08, 0.28], pole: [0.25, 1.4, 0.4], yaw: 4 }, ikFR: { ankle: [-0.11, 0.08, 0.27], pole: [-0.25, 1.4, 0.4], yaw: 4 },
    ikL: { hand: [-0.04, 0.3, 0.24], pole: [0.6, 0.5, 0.3], rot: [0, 30, 0] },
    ikR: { hand: [0.04, 0.28, 0.23], pole: [-0.6, 0.5, 0.3], rot: [0, -30, 0] },
  },
  /** hiding under a stone: a tight low crouch, head ducked to the knees, hands clasped over the head */
  hide: {
    root: [0, -0.55, -0.12], pelvis: [30, 0, 0], spine: [38, 0, 0], neck: [22, 0, 0], head: [14, 0, 0],
    ikFL: { ankle: [0.13, 0.08, 0.02], pole: [0.4, 0.5, 1.2], yaw: 10 }, ikFR: { ankle: [-0.13, 0.08, 0.0], pole: [-0.4, 0.5, 1.2], yaw: 10 },
    ikL: { hand: [0.05, 0.66, 0.02], pole: [0.6, 0.4, 0.3], space: "chest", rot: [-30, 0, -40] },
    ikR: { hand: [-0.05, 0.67, 0.0], pole: [-0.6, 0.4, 0.3], space: "chest", rot: [-30, 0, 40] },
  },
  /** low fast scramble, t in seconds: bent forward, short quick steps, arms flailing */
  scramble: (t: number) => {
    const p = (TAU * t) / 0.5;
    const hl = -38 * S(p) - 18, hr = 38 * S(p) - 18;
    const kl = 35 + 80 * Math.max(0, C(p)) ** 1.3 + 15 * Math.max(0, -C(p)), kr = 35 + 80 * Math.max(0, -C(p)) ** 1.3 + 15 * Math.max(0, C(p));
    return {
      root: [0, -0.13 + 0.03 * Math.abs(S(p)), 0],
      pelvis: [22, 8 * S(p), 0], spine: [16, -10 * S(p), 0], neck: [-12, 0, 0], head: [-22, 4 * S(p), 0],
      hipL: [hl, 0, 4], knL: kl, ftL: -0.45 * (hl + kl) + 14, hipR: [hr, 0, -4], knR: kr, ftR: -0.45 * (hr + kr) + 14,
      shL: [60 * S(p) - 30, 0, 30 + 10 * C(p)], elL: -50 + 20 * S(p), shR: [-60 * S(p) - 30, 0, -30 - 10 * C(p)], elR: -50 - 20 * S(p),
    } as PoseDef;
  },
  /** easy jog, t in seconds (JOG.period per cycle) - the jogger in the background */
  jog: (t: number) => {
    const p = (TAU * t) / JOG.period;
    const hl = -28 * S(p) - 6, hr = 28 * S(p) - 6;
    const kl = 14 + 70 * Math.max(0, C(p)) ** 1.4 + 14 * Math.max(0, -C(p)) ** 2, kr = 14 + 70 * Math.max(0, -C(p)) ** 1.4 + 14 * Math.max(0, C(p)) ** 2;
    return {
      root: [0, -0.04 + 0.03 * Math.abs(S(p)) ** 0.7, 0],
      pelvis: [5, 7 * S(p), 0], spine: [5, -10 * S(p), 0], neck: [0, 5 * S(p), 0], head: [-5, 2 * S(p), 0],
      hipL: [hl, 0, 2], knL: kl, ftL: -0.45 * (hl + kl) + 10, hipR: [hr, 0, -2], knR: kr, ftR: -0.45 * (hr + kr) + 10,
      shL: [30 * S(p), 0, 10], elL: -92 + 10 * S(p), shR: [-30 * S(p), 0, -10], elR: -92 - 10 * S(p),
    } as PoseDef;
  },
  // ---- quick reactions (read from the front, 3/4 and the side)
  /** "oh no": hands to the cheeks, knees knocked in, head tilted */
  ohNo: {
    pelvis: [2, 0, 0], spine: [6, 0, 0], neck: [4, 0, 0], head: [6, 0, 8], hipL: [-3, 0, -1], hipR: [-3, 0, 1], knL: 9, knR: 9, ftL: -4, ftR: -4,
    ikL: { hand: [0.14, 0.5, 0.14], pole: [0.35, 0.0, 0.35], space: "chest", rot: [-20, -60, -15] },
    ikR: { hand: [-0.14, 0.5, 0.14], pole: [-0.35, 0.0, 0.35], space: "chest", rot: [-20, 60, 15] },
  },
  /** gasp: a jolt back, shoulders up, one hand to the mouth, the other to the chest */
  gasp: {
    root: [0, 0, -0.04], pelvis: [-5, 0, 0], spine: [-9, 4, 0], neck: [-4, 0, 0], head: [-6, 6, 0], hipL: [-6, 0, 3], hipR: [8, 0, -3], knL: 6, knR: 10,
    ikL: { hand: [0.06, 0.16, 0.2], pole: [0.5, -0.2, 0.2], space: "chest", rot: [-10, -50, 0] },
    ikR: { hand: [-0.02, 0.44, 0.22], pole: [-0.5, 0.0, 0.2], space: "chest", rot: [-40, 40, 0] },
  },
  /** flinch / duck: knees give, head down and away, forearms up over the head */
  flinch: {
    root: [0, -0.2, -0.05], pelvis: [18, -8, 0], spine: [24, -10, 0], neck: [14, -12, 0], head: [10, -18, 6],
    ikFL: { ankle: [0.15, 0.08, 0.06], yaw: 8 }, ikFR: { ankle: [-0.15, 0.08, -0.04], yaw: 8 },
    ikL: { hand: [0.12, 0.72, 0.22], pole: [0.8, 0.3, 0.1], space: "chest", rot: [-60, 0, 30] },
    ikR: { hand: [-0.1, 0.74, 0.2], pole: [-0.8, 0.3, 0.1], space: "chest", rot: [-60, 0, -30] },
  },
  /** amazed: looking up at something huge, arms drifting out, palms open */
  amazed: {
    pelvis: [-5, 0, 0], spine: [-6, 0, 0], neck: [-18, 0, 0], head: [-26, 0, 0], hipL: [2, 0, 4], hipR: [2, 0, -4], knL: 4, knR: 4, ftL: -3, ftR: -3,
    shL: [-22, 0, 32], elL: -28, haL: [0, 40, 0], shR: [-22, 0, -32], elR: -28, haR: [0, -40, 0],
  },
  /** laugh, t in seconds: leaning back, a hand on the belly, shoulders bouncing */
  laugh: (t: number) => {
    const b = S(TAU * 4.2 * t);
    return {
      root: [0, 0.006 * Math.abs(b), 0], pelvis: [-4, 0, 0], spine: [-10 + 3 * b, 6, 0], neck: [-6, 0, 0], head: [-14 + 4 * b, 0, 4],
      hipL: [0, 0, 3], hipR: [0, 0, -3], knL: 4, knR: 4,
      ikL: { hand: [0.06, -0.02, 0.2], pole: [0.6, -0.2, 0.2], space: "chest", rot: [0, -60, 0] },
      shR: [-12 + 6 * b, 0, -24], elR: -40,
    } as PoseDef;
  },
  /** determined: wide stance, leaning in, fists ready at the waist */
  determined: {
    pelvis: [4, 0, 0], spine: [8, 0, 0], neck: [-2, 0, 0], head: [-6, 0, 0], hipL: [-4, 0, 7], hipR: [4, 0, -7], knL: 10, knR: 8, ftL: -4, ftR: -2,
    ikL: { hand: [0.2, 0.92, 0.2], pole: [0.7, 0.9, -0.4], rot: [-40, 0, 10] },
    ikR: { hand: [-0.2, 0.92, 0.2], pole: [-0.7, 0.9, -0.4], rot: [-40, 0, -10] },
  },
  /** standing in the cold, arms wrapped round the body, knees together (pair with shiver) */
  hugSelf: {
    pelvis: [3, 0, 0], spine: [10, 0, 0], neck: [8, 0, 0], head: [4, 0, 0], hipL: [-2, 0, -1], hipR: [-2, 0, 1], knL: 8, knR: 8, ftL: -3, ftR: -3,
    ikL: { hand: [-0.13, 0.2, 0.12], pole: [0.5, -0.3, 0.4], space: "chest", rot: [0, 70, 0] },
    ikR: { hand: [0.14, 0.24, 0.13], pole: [-0.5, -0.3, 0.4], space: "chest", rot: [0, -70, 0] },
  },
  /** climbing out of a crack, u = 0..1 progress (NOT seconds): u 0 hangs from the ledge (top at CLIMB.ledgeY,
   *  CLIMB.ledgeZ in front, person space), 0.5 pulled up with a knee coming over, 1 = crouching on the ledge
   *  (exactly the "crouch" pose with root (0, ledgeY, ledgeZ + 0.12), so it hands over to crouch / stand there) */
  climb: (u: number) => {
    const L: V3 = [0, CLIMB.ledgeY, CLIMB.ledgeZ];
    const up = mixN(0, 0.55, sstep(0, 0.5, u)) + mixN(0, 0.55, sstep(0.5, 0.85, u));
    const fw = mixN(0, 0.12, sstep(0.35, 0.85, u));
    const hang: PoseDef = {
      root: [0, up, fw], spine: [mixN(-2, 26, sstep(0.3, 0.8, u)), 0, 0], neck: [-8, 0, 0], head: [mixN(-22, -10, u), 0, 0],
      hipL: [mixN(-8, -112, sstep(0.3, 0.75, u)), 0, 6], knL: mixN(18, 120, sstep(0.3, 0.75, u)), ftL: mixN(20, -20, u),
      hipR: [mixN(6, -30, sstep(0.5, 0.9, u)), 0, -5], knR: mixN(30, 60, sstep(0.4, 0.9, u)), ftR: 25,
      ikL: { hand: [0.21, L[1] - up + 0.04, L[2] - fw + 0.06], pole: [0.8, 0.9, -0.4], rot: [mixN(-80, -10, u), 0, 0] },
      ikR: { hand: [-0.21, L[1] - up + 0.04, L[2] - fw + 0.06], pole: [-0.8, 0.9, -0.4], rot: [mixN(-80, -10, u), 0, 0] },
    };
    if (u < 0.8) return hang;
    // the last 20 %: blend the angles into the crouch on the ledge (root and hands handled by the blend in climbRig)
    return { ...hang, __crouchW: sstep(0.8, 1, u) } as PoseDef;
  },
  // ---- What If 06 "No Spacesuit": zero-g poses (nothing hangs or stands; no `ground`). t in seconds: slow drift only.
  //      Place them anywhere with position / rotationY; the pelvis is at y 0.86 + root as usual.
  /** floating relaxed: limbs slightly bent and spread, a slow drift of the arms and legs */
  float: (t: number) => {
    const a = S(TAU * 0.13 * t), b = S(TAU * 0.11 * t + 1.7);
    return {
      pelvis: [4, 0, 0], spine: [6 + 2 * a, 0, 0], neck: [-2, 0, 0], head: [-4, 0, 0],
      shL: [-14 + 6 * a, 0, 34 + 5 * b], elL: -34 - 6 * b, haL: [10, 0, 6], shR: [-10 - 5 * b, 0, -36 - 5 * a], elR: -38 + 6 * a, haR: [10, 0, -6],
      hipL: [-24 + 5 * b, 0, 7], knL: 38 + 6 * a, ftL: 18, hipR: [-14 - 5 * a, 0, -6], knR: 52 - 6 * b, ftR: 22,
    } as PoseDef;
  },
  /** tumbling out of control: arms windmilling and legs kicking, slowish (rotate the whole body yourself) */
  tumble: (t: number) => {
    const p = TAU * 0.9 * t;
    return {
      pelvis: [8, 0, 6 * S(p)], spine: [10 + 6 * S(p * 0.7), 6 * C(p), 0], neck: [-6, 0, 0], head: [-10, 8 * S(p * 0.8), 0],
      shL: [-70 + 55 * S(p), 0, 55 + 20 * C(p)], elL: -40 - 20 * C(p), shR: [-60 - 55 * S(p + 1.1), 0, -55 - 20 * C(p + 0.5)], elR: -45 + 20 * S(p),
      hipL: [-40 + 30 * S(p + 0.6), 0, 12], knL: 50 + 30 * C(p), ftL: 20, hipR: [-20 - 30 * S(p + 0.6), 0, -12], knR: 40 - 25 * C(p + 0.4), ftR: 25,
    } as PoseDef;
  },
  /** holding a rail in front with both hands (override the wrists with reachL / reachR to put them exactly on the rail) */
  grabRail: (t: number) => {
    const a = S(TAU * 0.12 * t);
    return {
      pelvis: [10, 0, 0], spine: [8, 0, 0], neck: [-6, 0, 0], head: [-8, 0, 0],
      hipL: [-26 + 4 * a, 0, 8], knL: 46, ftL: 20, hipR: [-14 - 4 * a, 0, -7], knR: 62, ftR: 24,
      ikL: { hand: [0.2, 1.28, 0.42], pole: [0.8, 0.9, -0.3], rot: [-70, 0, 20] },
      ikR: { hand: [-0.2, 1.3, 0.42], pole: [-0.8, 0.9, -0.3], rot: [-70, 0, -20] },
    } as PoseDef;
  },
  /** waving both arms above the head (and shouting), legs floating; t in seconds (~2 waves per second) */
  waveBoth: (t: number) => {
    const w = S(TAU * 2.0 * t), w2 = S(TAU * 2.0 * t + 0.9);
    return {
      spine: [-2, 0, 2 * w], neck: [-6, 0, 0], head: [-8, 0, -3 * w], pelvis: [2, 0, 0],
      hipL: [-22, 0, 8], knL: 40, ftL: 18, hipR: [-12, 0, -8], knR: 55, ftR: 20,
      ikL: { hand: [0.42 + 0.1 * w, 1.66, 0.16], pole: [0.9, 1.1, -0.2], rot: [0, 0, -10 + 25 * w2] },
      ikR: { hand: [-0.42 + 0.1 * w, 1.66, 0.16], pole: [-0.9, 1.1, -0.2], rot: [0, 0, 10 + 25 * w2] },
    } as PoseDef;
  },
  /** pounding a window in front with the right palm (glass plane at person z = POUND.glassZ), the left palm flat on
   *  the glass; t in seconds (~1.6 hits per second). POUND.hit(t) = 1 on the frame the palm lands */
  pound: (t: number) => {
    const ph = (t * 1.6) % 1, back = ph < 0.55 ? sstep(0, 0.55, ph) : 1 - sstep(0.55, 0.7, ph);
    return {
      pelvis: [8, 0, 0], spine: [10, 0, 0], neck: [-4, 0, 0], head: [-4, 0, 0],
      hipL: [-20, 0, 7], knL: 44, ftL: 20, hipR: [-12, 0, -7], knR: 58, ftR: 22,
      ikL: { hand: [0.2, 1.36, POUND.glassZ - 0.05], pole: [0.9, 1.0, -0.4], rot: [-150, 0, 70] },
      ikR: { hand: [-0.2, 1.42 + 0.05 * back, POUND.glassZ - 0.05 - 0.2 * back], pole: [-0.9, 1.0, -0.4], rot: [-150, 0, -70] },
    } as PoseDef;
  },
  /** unconscious, drifting: arms float up and forward to shoulder height, knees and hips bent (the zero-g rest pose) */
  limpFloat: (t: number) => {
    const a = S(TAU * 0.08 * t), b = S(TAU * 0.07 * t + 2.1);
    return {
      pelvis: [10, 0, 0], spine: [12 + 2 * a, 0, 0], neck: [10, 0, 0], head: [14 + 3 * b, 0, 6],
      shL: [-58 + 6 * a, 0, 38], elL: -52 + 5 * b, haL: [24, 0, 10], shR: [-54 + 6 * b, 0, -40], elR: -56 + 5 * a, haR: [24, 0, -10],
      hipL: [-44 + 4 * b, 0, 8], knL: 62, ftL: 26, hipR: [-38 + 4 * a, 0, -8], knR: 70, ftR: 28,
    } as PoseDef;
  },
  /** pushing off a wall: body stretched, arms reaching ahead (over the head), legs straight behind */
  pushOff: {
    pelvis: [4, 0, 0], spine: [2, 0, 0], neck: [-14, 0, 0], head: [-16, 0, 0],
    shL: [-160, 0, 16], elL: -12, shR: [-160, 0, -16], elR: -12,
    hipL: [10, 0, 4], knL: 14, ftL: 40, hipR: [4, 0, -4], knR: 22, ftR: 40,
  },
  /** bracing for a blow: shoulders hunched up, fists tight under the chin, knees pulled up */
  brace: {
    pelvis: [16, 0, 0], spine: [18, 0, 0], neck: [10, 0, 0], head: [4, 0, 0],
    hipL: [-60, 0, 6], knL: 85, ftL: 20, hipR: [-55, 0, -6], knR: 90, ftR: 20,
    ikL: { hand: [0.09, 0.42, 0.2], pole: [0.6, -0.2, 0.1], space: "chest", rot: [-40, -30, 0] },
    ikR: { hand: [-0.09, 0.42, 0.2], pole: [-0.6, -0.2, 0.1], space: "chest", rot: [-40, 30, 0] },
  },
  /** hugging yourself while floating (bracing for the cold) */
  hugFloat: {
    pelvis: [8, 0, 0], spine: [12, 0, 0], neck: [8, 0, 0], head: [2, 0, 0],
    hipL: [-34, 0, 6], knL: 60, ftL: 20, hipR: [-28, 0, -6], knR: 66, ftR: 22,
    ikL: { hand: [-0.13, 0.2, 0.12], pole: [0.5, -0.3, 0.4], space: "chest", rot: [0, 70, 0] },
    ikR: { hand: [0.14, 0.24, 0.13], pole: [-0.5, -0.3, 0.4], space: "chest", rot: [0, -70, 0] },
  },
  /** floating "seated" at a laptop (the friend): hips and knees bent as if on an invisible stool, hands on the keys;
   *  t in seconds (small typing / head-nod motion to music) */
  floatType: (t: number) => {
    const nod = S(TAU * 1.9 * t), k = S(TAU * 5.3 * t);
    return {
      pelvis: [-4, 0, 0], spine: [12, 0, 0], neck: [6 + 4 * Math.max(0, nod), 0, 0], head: [6 + 6 * Math.max(0, nod), 0, 0],
      hipL: [-72, 0, 8], knL: 84, ftL: 22, hipR: [-66, 0, -8], knR: 92, ftR: 24,
      ikL: { hand: [0.14, 1.02 + 0.01 * k, 0.44], pole: [0.8, 0.6, -0.3], rot: [-80, 0, 0] },
      ikR: { hand: [-0.14, 1.02 - 0.01 * k, 0.44], pole: [-0.8, 0.6, -0.3], rot: [-80, 0, 0] },
    } as PoseDef;
  },
} satisfies Record<string, PoseDef | PoseFn>;
/** What If 06 "pound": the glass plane in person space, and 1 at the moment the right palm lands (t in seconds) */
export const POUND = { glassZ: 0.62, hit: (t: number) => { const ph = (t * 1.6) % 1; return ph >= 0.66 && ph < 0.66 + 1.6 / 30 ? 1 : 0; } };
export type PoseName = keyof typeof POSES;
export const POSE_NAMES = Object.keys(POSES) as PoseName[];

const cache = new Map<string, Rig>();
/** the rig of a named pose at time t (static poses are solved once). For `climb`, t is the progress u (0..1). */
export function poseRig(p: PoseName | PoseDef | PoseFn, t = 0): Rig {
  if (p === "climb") return climbRig(t);
  if (typeof p === "string") {
    const def = POSES[p] as PoseDef | PoseFn;
    if (!def) throw new Error(`cast: unknown pose ${p}`);
    if (typeof def === "function") return resolvePose(def(t));
    let r = cache.get(p);
    if (!r) { r = resolvePose(def); cache.set(p, r); }
    return cloneRig(r);
  }
  return resolvePose(typeof p === "function" ? p(t) : p);
}
function climbRig(u: number): Rig {
  const def = POSES.climb(u) as PoseDef & { __crouchW?: number };
  const r = resolvePose(def);
  const w = def.__crouchW ?? 0;
  if (w > 0) {
    const c = poseRig("crouch");
    c.root.add(new THREE.Vector3(0, CLIMB.ledgeY, CLIMB.ledgeZ + 0.12));
    blendInto(r, c, w, "all");
  }
  return r;
}

/** a layer of a pose stack: a pose, its weight (default 1), which bones it drives (default all), its own time */
export type PoseLayer = PoseName | PoseDef | PoseFn | { pose: PoseName | PoseDef | PoseFn; w?: number; mask?: Mask; t?: number };
export type PoseInput = PoseLayer | PoseLayer[];
const defOf = (p: PoseName | PoseDef | PoseFn, t: number): PoseDef => {
  if (p === "climb") return {};
  const d: PoseDef | PoseFn = typeof p === "string" ? (POSES[p] as PoseDef | PoseFn) : p;
  return typeof d === "function" ? d(t) : d;
};
const _w = new THREE.Vector3(), _g = new THREE.Vector3();
/** blend a pose stack: the first layer is the base, each later one overrides its mask by its weight. A partial layer
 *  whose arm is posed by IK moves the WRIST along a straight line toward its goal (no swinging out). */
export function stackRig(input: PoseInput, t: number): Rig {
  const layers = Array.isArray(input) ? input : [input];
  let out: Rig | null = null;
  for (const L of layers) {
    const o = typeof L === "object" && "pose" in L ? L : { pose: L as PoseName | PoseDef | PoseFn };
    const lt = o.t ?? t;
    const r = poseRig(o.pose, lt);
    const w = Math.max(0, o.w ?? 1), mask = o.mask ?? "all";
    if (!out) {
      if (w >= 1 && mask === "all") { out = r; continue; }
      out = poseRig("stand", t);
    }
    if (w <= 0) continue;
    const def = w < 1 ? defOf(o.pose, lt) : null;
    const arms = def ? ([[1, def.ikL], [-1, def.ikR]] as [1 | -1, IK | undefined][]).filter(([s, ik]) => ik && ik.space !== "chest" && !def.ground && MASKS[mask].includes(s > 0 ? "shL" : "shR")) : [];
    const before = arms.length ? fk(out) : null;
    blendInto(out, r, w, mask);
    for (const [s, ik] of arms) {
      _w.setFromMatrixPosition(before![s > 0 ? "haL" : "haR"]);
      _g.set(...ik!.hand);
      const rot = ik!.rot ? (ik!.rot.map((v) => v * w) as V3) : undefined;
      solveArm(out, s, { hand: _w.lerp(_g, w).toArray() as V3, pole: ik!.pole, rot });
    }
  }
  return out ?? poseRig("stand", t);
}
export { mixV };

// ---------------------------------------------------------------- What If 07 "Black Hole": rubber "noodle" legs (off unless given)
/** a leg's centreline in PERSON space, u = 0 (the hip, given) .. 1 (the ankle) */
export type NoodlePath = (u: number, hip: THREE.Vector3) => THREE.Vector3;
/** both legs drawn as one continuous tube each. k: 0 = exactly the posed leg (hip - knee - ankle, the knee rounded),
 *  1 = the given paths. thin = tube radius factor in the middle (1 = the normal leg; < 1 = pulled thin, the hip and the
 *  ankle stay thick). bands = suit rings along the leg (u along its length). footL / footR = extra boot rotation (deg) */
export type Noodle = { L: NoodlePath; R: NoodlePath; k?: number; thin?: number; footL?: V3; footR?: V3; bands?: { u: number; color: string; w?: number }[] };
export type NoodleLeg = { p: THREE.Vector3[]; x: THREE.Vector3[]; y: THREE.Vector3[]; z: THREE.Vector3[]; r: number[]; len: number };
export const NOODLE_SEG = 96;
const legR = (u: number) => (u < 0.5 ? 0.083 + (0.069 - 0.083) * (u / 0.5) : 0.069 - 0.003 * ((u - 0.5) / 0.5));
/** the sampled leg (evenly spaced along its length; the tube ends 35 mm above the ankle, inside the boot's cuff) */
export function noodleLeg(m: Mats, side: 1 | -1, n: Noodle): NoodleLeg & { end: THREE.Vector3 } {
  const at = (b: Bone) => new THREE.Vector3().setFromMatrixPosition(m[b]);
  const H = at(side > 0 ? "hipL" : "hipR"), K = at(side > 0 ? "knL" : "knR"), A = at(side > 0 ? "ftL" : "ftR");
  const k = clampU(n.k ?? 1), path = side > 0 ? n.L : n.R, F = 400, fine: THREE.Vector3[] = [];
  const bone = (u: number) => {           // hip - knee - ankle with a rounded knee
    const q = 0.13, U = u * 2;            // q: half of the rounded part, in half-leg units
    if (U < 1 - q) return H.clone().lerp(K, U);
    if (U > 1 + q) return K.clone().lerp(A, U - 1);
    const a = H.clone().lerp(K, 1 - q), b = K.clone().lerp(A, q), t = (U - 1 + q) / (2 * q);
    return a.multiplyScalar((1 - t) * (1 - t)).addScaledVector(K, 2 * t * (1 - t)).addScaledVector(b, t * t);
  };
  for (let i = 0; i <= F; i++) { const u = i / F, p = k < 1 ? bone(u) : new THREE.Vector3(); if (k > 0) { const w = path(u, H); if (k < 1) p.lerp(w, k); else p.copy(w); } fine.push(p); }
  const L = [0];
  for (let i = 1; i <= F; i++) L.push(L[i - 1] + fine[i].distanceTo(fine[i - 1]));
  const len = L[F], stop = Math.max(0.05, len - 0.035), out: NoodleLeg = { p: [], x: [], y: [], z: [], r: [], len };
  let j = 0;
  for (let i = 0; i <= NOODLE_SEG; i++) {
    const s = (stop * i) / NOODLE_SEG;
    while (j < F - 1 && L[j + 1] < s) j++;
    out.p.push(fine[j].clone().lerp(fine[j + 1], (s - L[j]) / Math.max(1e-9, L[j + 1] - L[j])));
    const u = i / NOODLE_SEG, th = n.thin ?? 1, e = Math.min(1, Math.min(u / 0.22, (1 - u) / 0.1)), mid = e * e * (3 - 2 * e);
    out.r.push(legR(u) * (1 + (th - 1) * mid));
  }
  const z = new THREE.Vector3(0, 0, 1).transformDirection(m[side > 0 ? "hipL" : "hipR"]);
  for (let i = 0; i <= NOODLE_SEG; i++) {  // a frame without twist: z carried along the curve
    const a = out.p[Math.max(0, i - 1)], b = out.p[Math.min(NOODLE_SEG, i + 1)], y = a.clone().sub(b).normalize();
    z.addScaledVector(y, -z.dot(y));
    if (z.lengthSq() < 1e-8) z.set(y.y, -y.x, 0.001);
    z.normalize();
    out.y.push(y); out.z.push(z.clone()); out.x.push(new THREE.Vector3().crossVectors(y, z));
  }
  return { ...out, end: fine[F].clone() };
}
const clampU = (x: number) => Math.min(1, Math.max(0, x));
/** the frame of the leg at u (0 hip .. 1 ankle) as a matrix; sc scales the section (a ring keeps hugging the tube) */
export function noodleAt(g: NoodleLeg, u: number, r0 = 0): THREE.Matrix4 {
  const i = Math.round(clampU(u) * NOODLE_SEG), s = r0 > 0 ? g.r[i] / r0 : 1;
  return new THREE.Matrix4().makeBasis(g.x[i].clone().multiplyScalar(s), g.y[i].clone(), g.z[i].clone().multiplyScalar(s)).setPosition(g.p[i]);
}
/** replace the knee and foot matrices by the noodle's (knee rings and boots follow it); without a noodle: untouched */
export function withNoodle(m: Mats, n?: Noodle): Mats {
  if (!n) return m;
  const out = { ...m };
  for (const s of [1, -1] as const) {
    const g = noodleLeg(m, s, n), ft = s > 0 ? "ftL" : "ftR", q0 = new THREE.Quaternion().setFromRotationMatrix(m[ft]);
    const q1 = new THREE.Quaternion().setFromRotationMatrix(noodleAt(g, 1)).multiply(qFrom(ft, s > 0 ? n.footL : n.footR));
    out[s > 0 ? "knL" : "knR"] = noodleAt(g, 0.5, 0.069);
    out[ft] = new THREE.Matrix4().compose(g.end, q0.slerp(q1, clampU(n.k ?? 1)), new THREE.Vector3(1, 1, 1));
  }
  return out;
}
/** write the tube (two round end caps, squarish section) into `g`, creating its buffers on the first call */
export function noodleGeo(g: THREE.BufferGeometry, leg: NoodleLeg) {
  const R = 24, C = 5, rows = NOODLE_SEG + 1 + 2 * C, nv = rows * R + 2;
  if (!g.attributes.position) {
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(nv * 3), 3));
    g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(nv * 3), 3));
    g.setAttribute("hullN", new THREE.BufferAttribute(new Float32Array(nv * 3), 3));
    const ix: number[] = [], id = (i: number, j: number) => i * R + (j % R);
    for (let i = 0; i < rows - 1; i++) for (let j = 0; j < R; j++) ix.push(id(i, j), id(i, j + 1), id(i + 1, j + 1), id(i, j), id(i + 1, j + 1), id(i + 1, j));
    for (let j = 0; j < R; j++) ix.push(rows * R, id(0, j + 1), id(0, j), rows * R + 1, id(rows - 1, j), id(rows - 1, j + 1));
    g.setIndex(ix);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e3);
  }
  const P = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3(), N = NOODLE_SEG, n = 2.5;
  for (let i = 0; i < rows; i++) {
    const top = i < C, bot = i > N + C, k = top ? 0 : bot ? N : i - C;
    const a = top ? ((C - i) / (C + 1)) * Math.PI / 2 : bot ? ((i - N - C) / (C + 1)) * Math.PI / 2 : 0;
    const r = leg.r[k] * Math.cos(a), dy = leg.r[k] * 0.6 * Math.sin(a) * (top ? 1 : -1);
    for (let j = 0; j < R; j++) {
      const f = (j / R) * Math.PI * 2, c = Math.cos(f), s = Math.sin(f), q = r / Math.pow(Math.abs(c) ** n + Math.abs(s) ** n, 1 / n);
      v.copy(leg.p[k]).addScaledVector(leg.y[k], dy).addScaledVector(leg.x[k], c * q).addScaledVector(leg.z[k], s * q);
      P.setXYZ(i * R + j, v.x, v.y, v.z);
    }
  }
  v.copy(leg.p[0]).addScaledVector(leg.y[0], leg.r[0] * 0.6); P.setXYZ(rows * R, v.x, v.y, v.z);
  v.copy(leg.p[N]).addScaledVector(leg.y[N], -leg.r[N] * 0.6); P.setXYZ(rows * R + 1, v.x, v.y, v.z);
  P.needsUpdate = true;
  g.computeVertexNormals();
  (g.attributes.hullN as THREE.BufferAttribute).copy(g.attributes.normal as THREE.BufferAttribute).needsUpdate = true;
  return g;
}
