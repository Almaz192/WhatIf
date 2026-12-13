// What If 08 "Infinite Luck" (agent B): small helpers shared by agent B's scenes (math, expressions, a seated pose for the
// ~15-year-old kids, a sweat drop, a finish for "who is where"). Render-safe: everything is a pure function of the frame.
import React, { useMemo } from "react";
import * as THREE from "three";
import { DIM } from "../../cast/rig";
import type { IK, PoseDef, V3 } from "../../cast/rig";
import type { ExprName } from "../../cast/face";
import type { YouProps } from "../../cast/You";
import { mixHex } from "../../cast/toon";
import { Kid, kidPlaced, Backpack, BACKPACK, FRIEND, mute } from "../../videos/luck/cast";

export type { V3 };
export const D2R = Math.PI / 180;
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** smoother ease (zero acceleration at both ends) */
export const gl5 = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * t * (t * (6 * t - 15) + 10); };
/** a move with soft ends and an even middle (peak speed only 1.33 x the mean) */
export const even = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a)), k = 0.25, v = 1 / (1 - k), I = (u: number) => v * k * (u * u * u - (u * u * u * u) / 2);
  return t < k ? I(t / k) : t > 1 - k ? 1 - I((1 - t) / k) : (v * k) / 2 + v * (t - k);
};
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
/** a value from keys [[frame, value], ...]: eased (gl5 by default) between neighbouring keys, held outside */
export const key1 = (f: number, keys: [number, number][], e: (a: number, b: number, x: number) => number = gl5) => {
  if (f <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) { const [b, vb] = keys[i], [a, va] = keys[i - 1]; if (f < b) return lerp(va, vb, e(a, b, f)); }
  return keys[keys.length - 1][1];
};
/** a point from keys [[frame, V3], ...] (eased per segment) */
export const key3 = (f: number, keys: [number, V3][], e: (a: number, b: number, x: number) => number = gl5): V3 =>
  [0, 1, 2].map((i) => key1(f, keys.map(([k, v]) => [k, v[i]] as [number, number]), e)) as V3;
/** a matrix at `pos` whose local +z points at `target` and local +y leans toward `up` (props held toward a face) */
export const aimMat = (pos: V3, target: V3, up: V3 = [0, 1, 0], s = 1) => {
  const z = new THREE.Vector3(target[0] - pos[0], target[1] - pos[1], target[2] - pos[2]).normalize();
  const u = new THREE.Vector3(...up), x = new THREE.Vector3().crossVectors(u, z).normalize(), y = new THREE.Vector3().crossVectors(z, x).normalize();
  return new THREE.Matrix4().makeBasis(x.multiplyScalar(s), y.multiplyScalar(s), z.multiplyScalar(s)).setPosition(pos[0], pos[1], pos[2]);
};
/** blend two placement matrices (position lerp, rotation slerp; scale from a) */
export const mixMat = (a: THREE.Matrix4, b: THREE.Matrix4, t: number) => {
  if (t <= 0) return a.clone(); if (t >= 1) return b.clone();
  const pa = new THREE.Vector3(), qa = new THREE.Quaternion(), sa = new THREE.Vector3(), pb = new THREE.Vector3(), qb = new THREE.Quaternion(), sb = new THREE.Vector3();
  a.decompose(pa, qa, sa); b.decompose(pb, qb, sb);
  return new THREE.Matrix4().compose(pa.lerp(pb, t), qa.slerp(qb, t), sa.lerp(sb, t));
};
/** a point given in a matrix's local space -> world */
export const ptIn = (m: THREE.Matrix4, p: V3): V3 => { const v = new THREE.Vector3(...p).applyMatrix4(m); return [v.x, v.y, v.z]; };
/** world point -> person space of a person standing at `pos`, turned `rotY` deg, scaled by `k` */
export const toP = (w: V3, pos: V3, rotY: number, k = 1): V3 => {
  const a = -rotY * D2R, x = w[0] - pos[0], z = w[2] - pos[2];
  return [(x * Math.cos(a) + z * Math.sin(a)) / k, (w[1] - pos[1]) / k, (-x * Math.sin(a) + z * Math.cos(a)) / k];
};
/** a world IK goal -> person space (hand / pole given in world metres) */
export const ikW = (hand: V3, pole: V3, pos: V3, rotY: number, k: number, rot: V3 = [0, 0, 0]): IK => ({ hand: toP(hand, pos, rotY, k), pole: toP(pole, pos, rotY, k), rot });
export const fromP = (p: V3, pos: V3, rotY: number, k = 1): V3 => {
  const a = rotY * D2R;
  return [pos[0] + (p[0] * Math.cos(a) + p[2] * Math.sin(a)) * k, pos[1] + p[1] * k, pos[2] + (-p[0] * Math.sin(a) + p[2] * Math.cos(a)) * k];
};
/** expression switches, each on a blink (both eyes), plus extra plain blinks (4-5 frames); `blink` is always set (no random blinks) */
export const exprs = (f: number, list: [number, ExprName][], blinks: number[] = []): { expr: ExprName; blink: number } => {
  let e = list[0][1], b = 0;
  for (let i = 1; i < list.length; i++) { const [at, x] = list[i]; if (f >= at) e = x; if (Math.abs(f - at) < 2.5) b = Math.max(b, 1 - Math.abs(f - at) / 2.5); }
  for (const c of blinks) { const d = Math.abs(f - c); if (d < 2.5) b = Math.max(b, 1 - d / 2.5); }
  return { expr: e, blink: b };
};
/** a regular blink every `every` frames (offset `ph`), for background people: list of frames in [a, b) */
export const blinkList = (a: number, b: number, every = 70, ph = 0) => { const o: number[] = []; for (let f = a + ph; f < b; f += every) o.push(f); return o; };

/** a seated pose for a person of scale `k` on a seat of height `seat` (world metres): the pelvis lands on the seat, feet planted */
export const seatedK = (seat: number, k: number, lean = 6, o: Partial<PoseDef> = {}): PoseDef => ({
  root: [0, seat / k + 0.13 - DIM.pelvisY, 0], pelvis: [-4, 0, 0], spine: [lean, 0, 0], neck: [4, 0, 0], head: [2, 0, 0],
  ikFL: { ankle: [0.14, 0.08, 0.4], pole: [0.2, 0.6, 1.2], yaw: 6 }, ikFR: { ankle: [-0.14, 0.08, 0.38], pole: [-0.2, 0.6, 1.2], yaw: 6 }, ...o,
});

// ---------------------------------------------------------------- a sweat drop (a teardrop that runs down a point)
let _drop: THREE.BufferGeometry | null = null;
const dropGeo = () => {
  if (_drop) return _drop;
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI; pts.push(new THREE.Vector2(Math.sin(a) * 0.5 * (1 - 0.0), -Math.cos(a) * 0.5)); }
  // teardrop: sphere body + a pointed top
  const prof: THREE.Vector2[] = [];
  for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI; const r = Math.sin(a) * 0.5, y = -Math.cos(a) * 0.5; prof.push(new THREE.Vector2(r * (y > 0 ? 1 - 0.8 * (y / 0.5) ** 2 : 1), y - (y > 0 ? 0 : 0))); }
  _drop = new THREE.LatheGeometry(prof, 14);
  return _drop;
};
export const SweatDrop: React.FC<{ at: V3; size?: number; alpha?: number }> = ({ at, size = 0.026, alpha = 1 }) => {
  const m = useMemo(() => new THREE.MeshStandardMaterial({ color: "#d6efff", roughness: 0.15, metalness: 0.0, transparent: true, opacity: 0.9, emissive: "#8fc8ff", emissiveIntensity: 0.25 }), []);
  m.opacity = 0.9 * alpha;
  if (alpha <= 0.01) return null;
  return <mesh geometry={dropGeo()} material={m} position={at} scale={[size, size * 1.5, size]} />;
};

/** matrix for a prop placed in the world */
export const mat4 = (p: V3, rot: V3 = [0, 0, 0], s: V3 | number = 1) =>
  new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot, "YXZ")), typeof s === "number" ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s));

/** the friend in a background shot: the same grey hoodie and small orange backpack, colours pulled a bit toward grey (`k`), so he reads as a
 *  soft shape beside the hero (the shot's DOF does the rest). The backpack is drawn here (worn on his back) unless `backpack` is false. */
export const MUTE_K = 0.28;
export const FriendKid: React.FC<Omit<YouProps, "seed" | "spec"> & { expr?: ExprName; blink?: number; k?: number; backpack?: boolean }> = ({ k = MUTE_K, backpack = true, expr, blink, ...p }) => {
  const spec = mute(FRIEND, k), placed = kidPlaced("friend", { ...p, spec });
  return (
    <>
      <Kid who="friend" {...p} spec={spec} expr={expr} blink={blink} backpack={false} />
      {backpack ? <Backpack at={placed} color={mixHex(BACKPACK.orange, "#7d776f", k * 0.8)} /> : null}
    </>
  );
};
