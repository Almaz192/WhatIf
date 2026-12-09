// What If 05 "No Sleep" (agent E): the old couple's poses (pure math for rig.ts / <You>), and the one trick that makes
// two hands really HOLD each other: `holdArm` solves an arm so the hand's block lands exactly on a world point with its
// palm and fingers turned the way we want (the wrist goal and the hand rotation come from the solved elbow, so nothing
// is left to a guess and the hands never pass through each other).
//   lying   the wife on her back on the pillow, quilt to her chest (person origin on the mattress top, under her pelvis)
//   sitting the husband in the bedside chair (person origin on the floor under the pelvis), spine twisted toward the bed
//   window  the husband in the armchair at the window, elbow on the arm, chin on his hand, looking out
import * as THREE from "three";
import type { PoseDef, IK, V3 } from "../../cast/rig";
import { DIM, fk } from "../../cast/rig";
import { youRig, youMats } from "../../cast/You";
import type { YouProps } from "../../cast/You";
import { OLD } from "./oldRoom";

export type PP = Pick<YouProps, "spec" | "pose" | "t" | "look" | "reachL" | "reachR" | "position" | "rotationY" | "scale" | "breathe">;
const D2R = Math.PI / 180;
const Y = new THREE.Vector3(0, 1, 0);

/** the hand block's centre in the hand bone (You.tsx: the palm box) */
export const HAND_C: V3 = [0, -0.05, 0.006];
export const HAND_HALF = { thick: 0.024, len: 0.046, wide: 0.039 };

/** person space of a world point (rotationY about y, scale k) */
export function toPerson(p: Pick<PP, "position" | "rotationY" | "scale">, w: V3): V3 {
  const [px, py, pz] = p.position ?? [0, 0, 0], a = -(p.rotationY ?? 0) * D2R, k = p.scale ?? 1;
  const dx = (w[0] - px) / k, dy = (w[1] - py) / k, dz = (w[2] - pz) / k;
  return [Math.cos(a) * dx + Math.sin(a) * dz, dy, -Math.sin(a) * dx + Math.cos(a) * dz];
}
export function toWorld(p: Pick<PP, "position" | "rotationY" | "scale">, l: V3): V3 {
  const [px, py, pz] = p.position ?? [0, 0, 0], a = (p.rotationY ?? 0) * D2R, k = p.scale ?? 1;
  return [px + k * (Math.cos(a) * l[0] + Math.sin(a) * l[2]), py + k * l[1], pz + k * (-Math.sin(a) * l[0] + Math.cos(a) * l[2])];
}

/** world centre of a hand's palm block at the given pose */
export function handCenter(p: PP, side: 1 | -1): THREE.Vector3 {
  return new THREE.Vector3(...HAND_C).applyMatrix4(youMats(p)[side > 0 ? "haL" : "haR"]);
}

/**
 * IK goal for one arm: the palm block's centre at the world point `center`, fingers pointing along `fd`, the palm's
 * normal (the way the palm faces) `pn`, elbow toward `pole` (person space). `base` is the person (without this arm's reach).
 */
export function holdArm(base: PP, side: 1 | -1, center: V3, fd: V3, pn: V3, pole: V3): IK {
  const fdv = new THREE.Vector3(...fd).normalize();
  const pnv = new THREE.Vector3(...pn); pnv.addScaledVector(fdv, -pnv.dot(fdv)).normalize();
  const xl = pnv.clone().multiplyScalar(-side), yl = fdv.clone().negate(), zl = new THREE.Vector3().crossVectors(xl, yl).normalize();
  const Qw = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xl, yl, zl));
  const Qr = new THREE.Quaternion().setFromAxisAngle(Y, (base.rotationY ?? 0) * D2R);
  const Qp = Qr.clone().invert().multiply(Qw);                                   // hand orientation in person space
  const cP = new THREE.Vector3(...toPerson(base, center));
  const wrist = cP.clone().sub(new THREE.Vector3(...HAND_C).applyQuaternion(Qp));
  const ik: IK = { hand: wrist.toArray() as V3, pole, rot: [0, 0, 0] };
  const rig = youRig({ ...base, ...(side > 0 ? { reachL: ik } : { reachR: ik }) });
  const E = fk(rig)[side > 0 ? "elL" : "elR"];
  const Eq = new THREE.Quaternion().setFromRotationMatrix(E);
  const q = Eq.invert().multiply(Qp);
  const e = new THREE.Euler().setFromQuaternion(q, "XYZ");
  return { hand: ik.hand, pole, rot: [e.x / D2R, e.y / D2R, e.z / D2R] };
}

// ---------------------------------------------------------------- the wife in bed
const MT = OLD.bed.top;
/** where her pelvis lies (person origin on the mattress top) */
export const WIFE_AT: V3 = [0.3, MT, -1.3];
const mix3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** lying on her back, head on the pillow, legs straight under the quilt (bedroomPoses.ts, origin moved to the mattress top) */
export function lyingPose(): PoseDef {
  const pelvis = -86, a = pelvis * D2R, ry = 0.118 - DIM.pelvisY;
  const legs = (sd: 1 | -1) => {
    const h: V3 = [sd * DIM.hipX, DIM.pelvisY + ry + DIM.hipY * Math.cos(a), DIM.hipY * Math.sin(a)];
    return { ankle: [h[0] + sd * 0.012, h[1] - 0.012, h[2] + 0.725] as V3, pole: [sd * 0.22, h[1] + 1.2, h[2] + 0.5] as V3, toe: -72, yaw: 16 };
  };
  return {
    root: [0, ry, 0], pelvis: [pelvis, 0, 0], spine: [5, 0, 0], neck: [24, 0, 0], head: [12, 0, 0],
    ikFL: legs(1), ikFR: legs(-1),
    // the resting right hand (the arm away from him): on the quilt over her stomach; the left arm is placed by holdArm
    ikR: { hand: [-0.06, 0.2, 0.2], pole: [-0.75, 0.2, 0.2], rot: [-30, 40, 0], space: "chest" },
    ikL: { hand: [0.2, 0.2, 0.22], pole: [0.75, 0.2, 0.2], rot: [-30, -40, 0], space: "chest" },
  };
}

// ---------------------------------------------------------------- the husband in the bedside chair
/** the chair is turned 45 degrees toward the foot of the bed; he faces the same way and twists toward her */
export const HE_AT: V3 = [OLD.chair.x - 0.02, 0, OLD.chair.z + 0.0];
export const HE_YAW = -45;
/** sitting on a chair: thighs level, feet flat (leg IK), a slouch and a twist toward the bed (`tw` 0..1) */
export function sitPose(tw = 1, lean = 1): PoseDef {
  return {
    root: [0, -0.27, 0], pelvis: [-4, -14 * tw, 0], spine: [6 + 8 * lean, -28 * tw, 0], neck: [4 + 2 * lean, -14 * tw, 0], head: [2, -8 * tw, 0],
    hipL: [-88, 0, 6], hipR: [-88, 0, -6],
    ikFL: { ankle: [0.14, 0.08, 0.44], pole: [0.2, 1.0, 1.2], yaw: 6 }, ikFR: { ankle: [-0.14, 0.08, 0.42], pole: [-0.2, 1.0, 1.2], yaw: 6 },
  };
}

// ---------------------------------------------------------------- the husband in the armchair at the window
export const AR_AT: V3 = [OLD.arm.x + 0.02, 0, OLD.arm.z];
export const AR_YAW = -80;
export function windowPose(): PoseDef {
  return {
    root: [0, -0.27, 0.02], pelvis: [-6, 0, 0], spine: [5, 0, 0], neck: [2, 0, 0], head: [-2, 0, 0],
    hipL: [-88, 0, 7], hipR: [-88, 0, -7],
    ikFL: { ankle: [0.15, 0.08, 0.42], pole: [0.2, 1.0, 1.2], yaw: 8 }, ikFR: { ankle: [-0.15, 0.08, 0.4], pole: [-0.2, 1.0, 1.2], yaw: 8 },
  };
}
void mix3;
