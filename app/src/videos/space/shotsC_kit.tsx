// What If 06 "No Spacesuit": agent C's helpers (shotsC*.tsx): maths, expression swaps on a blink, a floating body with
// any orientation (<Body>: pelvis at `pos`, Euler YXZ in degrees), zero-g poses, the safety cord, the headphones.
// The world pieces come from ONE place (shotsC_world.tsx), so switching from the stand-ins to agent A's world is one file.
import React from "react";
import * as THREE from "three";
import { You, YouProps, youMats, youPoint, HARNESS_LOCAL } from "../../cast/You";
import type { ExprName } from "../../cast/face";
import type { V3 } from "../../cast/rig";

export type { V3 };
export const D2R = Math.PI / 180;
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const hash = (a: number, b = 0, c = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); };
/** a value through keys [[frame, value]...] with smoothstep between keys */
export const keys = (f: number, k: [number, number][]) => {
  if (f <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (f < k[i][0]) return lerp(k[i - 1][1], k[i][1], ss(k[i - 1][0], k[i][0], f));
  return k[k.length - 1][1];
};
export const keys3 = (f: number, k: [number, V3][]): V3 => {
  if (f <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (f < k[i][0]) return lerp3(k[i - 1][1], k[i][1], ss(k[i - 1][0], k[i][0], f));
  return k[k.length - 1][1];
};

/** switch expressions only on a blink: the eyes are closed around each switch frame */
export const exprSeq = (f: number, seq: [number, ExprName][]): { expr: ExprName; blink?: number } => {
  let e = seq[0][1], blink: number | undefined;
  for (let i = 1; i < seq.length; i++) {
    const [at, x] = seq[i];
    if (f >= at) e = x;
    if (Math.abs(f - at) < 3) blink = 1 - Math.abs(f - at) / 3;
  }
  return { expr: e, blink };
};

// ---------------------------------------------------------------- a floating body
/** where a body is: its pelvis at `pos`, Euler YXZ (deg) */
export type Xf = { pos: V3; rot: V3; spin?: number };   // spin: roll about the body's own long axis (deg), applied first
const PELVIS_Y = 0.86;   // the You origin is at the soles: the pelvis is 0.86 m up
const groupQuat = (xf: Xf) => new THREE.Quaternion().setFromEuler(new THREE.Euler(xf.rot[0] * D2R, xf.rot[1] * D2R, xf.rot[2] * D2R, "YXZ"))
  .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (xf.spin ?? 0) * D2R));
const groupMat = (xf: Xf) => new THREE.Matrix4().compose(new THREE.Vector3(...xf.pos), groupQuat(xf), new THREE.Vector3(1, 1, 1));
type BodyArgs = Pick<YouProps, "pose" | "t" | "look" | "reachL" | "reachR" | "spec">;
/** world matrix of a bone of a floating body */
export const bodyMat = (xf: Xf, a: BodyArgs, bone: Parameters<typeof youPoint>[1]) => groupMat(xf).multiply(youMats({ ...a, position: [0, -PELVIS_Y, 0] })[bone]);
/** world matrices of all bones of a floating body */
export const bodyMats = (xf: Xf, a: BodyArgs): Record<string, THREE.Matrix4> => {
  const g = groupMat(xf), m = youMats({ ...a, position: [0, -PELVIS_Y, 0] });
  return Object.fromEntries(Object.entries(m).map(([k, v]) => [k, g.clone().multiply(v)]));
};
/** world point given in a bone's local space */
export const bodyPoint = (xf: Xf, a: BodyArgs, bone: Parameters<typeof youPoint>[1], local: V3 = [0, 0, 0]): V3 =>
  new THREE.Vector3(...local).applyMatrix4(bodyMat(xf, a, bone)).toArray() as V3;
/** a world point -> person space of the body (for IK goals: x = person's left, y up, z forward, origin at the soles) */
export const toBody = (xf: Xf, w: V3): V3 => {
  const p = new THREE.Vector3(...w).applyMatrix4(groupMat(xf).invert());
  return [p.x, p.y + PELVIS_Y, p.z];
};
/** a body-space direction (person space) -> world */
export const bodyDir = (xf: Xf, d: V3): V3 => new THREE.Vector3(...d).applyQuaternion(groupQuat(xf)).toArray() as V3;

export const Body: React.FC<YouProps & { xf: Xf }> = ({ xf, ...p }) => (
  <group position={xf.pos} rotation={[xf.rot[0] * D2R, xf.rot[1] * D2R, xf.rot[2] * D2R, "YXZ"]}>
    <group rotation={[0, (xf.spin ?? 0) * D2R, 0]}><You {...p} position={[0, -PELVIS_Y, 0]} rotationY={0} /></group>
  </group>
);

/** world point of the harness D-ring (left hip) of a floating body */
export const ringPoint = (xf: Xf, a: BodyArgs): V3 => bodyPoint(xf, a, "pelvis", HARNESS_LOCAL);
