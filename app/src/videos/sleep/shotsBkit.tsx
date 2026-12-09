// What If 05 "No Sleep" (agent B): small helpers shared by shotsB_nights / shotsB_diner / shotsB_wedding.
import * as THREE from "three";
import type { V3 } from "../../cast/rig";
import type { ExprName } from "../../cast/face";

export const D2R = Math.PI / 180;
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
/** world point -> person space of a person standing at `pos`, turned `rotY` deg (and scaled by `k`) */
export const toP = (w: V3, pos: V3, rotY: number, k = 1): V3 => {
  const a = -rotY * D2R, x = w[0] - pos[0], z = w[2] - pos[2];
  return [(x * Math.cos(a) + z * Math.sin(a)) / k, (w[1] - pos[1]) / k, (-x * Math.sin(a) + z * Math.cos(a)) / k];
};
/** a person-space direction -> world (turned rotY deg) */
export const fromP = (p: V3, pos: V3, rotY: number, k = 1): V3 => {
  const a = rotY * D2R;
  return [pos[0] + (p[0] * Math.cos(a) + p[2] * Math.sin(a)) * k, pos[1] + p[1] * k, pos[2] + (-p[0] * Math.sin(a) + p[2] * Math.cos(a)) * k];
};
/** expression swap on a blink (the face never cross-fades) */
export const swap = (f: number, at: number, a: ExprName, b: ExprName): { expr: ExprName; blink?: number } =>
  ({ expr: f < at ? a : b, blink: Math.abs(f - at) < 3 ? 1 - Math.abs(f - at) / 3 : undefined });
/** several swaps in a row: [[from-frame, expr], ...] (the first is the start); the blink happens at each change */
export const chain = (f: number, keys: [number, ExprName][]): { expr: ExprName; blink?: number } => {
  let e = keys[0][1], blink: number | undefined;
  for (let i = 1; i < keys.length; i++) {
    if (f >= keys[i][0]) e = keys[i][1];
    const d = Math.abs(f - keys[i][0]);
    if (d < 3) blink = Math.max(blink ?? 0, 1 - d / 3);
  }
  return { expr: e, blink };
};
export const mat = (p: V3, rot: V3 = [0, 0, 0], s: V3 | number = 1) =>
  new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot, "YXZ")), typeof s === "number" ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s));
