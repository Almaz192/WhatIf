// What If 14 "Rewind Your Life": shared acting helpers (a copy of the generic part of midnight/act.tsx + playing a scene backwards). Owner: the video chat; agents import, never edit.
import { getInputProps } from "remotion";
import React from "react";
import * as THREE from "three";
import type { Shot, ShotCtx } from "../../engine/Stage";
import type { PoseDef } from "../../cast/rig";
import type { YouSpec } from "../../cast/You";
import { HAND, handPose, mixPose } from "../../world/usb/handC";
import { Act, Actor, exprs, liveOn, placed } from "../../world/death/actB";
import { V3, clamp01, even01, lerp, lerp3, ss } from "../../world/usb/kitB";
import { D2R, mtx } from "../../world/vault/props";
import { FH, Grounded, Handed, handM, withHands } from "../../world/vault/extras";
import { CUT } from "./timeline";
export { CUT, W, TOTAL, T } from "./timeline";
export { D2R, HAND, handPose, mixPose, exprs, liveOn, lerp, lerp3, ss, clamp01, mtx, placed, withHands, handM };
export type { Act, FH, V3, PoseDef, Shot, ShotCtx };
export const TAU = Math.PI * 2, S = Math.sin;
export type Ex = NonNullable<Act["expr"]>;
export type CutKey = Exclude<keyof typeof CUT, "end">;
const KEYS = Object.keys(CUT) as (keyof typeof CUT)[];
export const endOf = (k: CutKey) => CUT[KEYS[KEYS.indexOf(k) + 1]];
export const u01 = (f: number, a: number, b: number) => even01(clamp01((f - a) / (b - a)));
/** one smooth camera move over the shot */
export const move = (from: number, to: number, a: V3, b: V3, la: V3, lb: V3, f0: number, f1 = f0) => [{ f: from, cut: true, pos: (f: number) => lerp3(a, b, u01(f, from, to)), look: (f: number) => lerp3(la, lb, u01(f, from, to)), fov: (f: number) => lerp(f0, f1, u01(f, from, to)) }] as Shot["cam"];
/** a camera that does not move */
export const still = (from: number, pos: V3, look: V3, fov: number) => [{ f: from, cut: true, pos: () => pos, look: () => look, fov: () => fov }] as Shot["cam"];
export const yawTo = (a: V3, b: V3) => Math.atan2(b[0] - a[0], b[2] - a[2]) / D2R;
export const toW = (a: { position: V3; rotationY: number }, p: V3, k = 1): V3 => { const r = a.rotationY * D2R; return [a.position[0] + (p[0] * Math.cos(r) + p[2] * Math.sin(r)) * k, a.position[1] + p[1] * k, a.position[2] + (-p[0] * Math.sin(r) + p[2] * Math.cos(r)) * k]; };
export const dirW = (a: { rotationY: number }, p: V3): V3 => toW({ position: [0, 0, 0], rotationY: a.rotationY }, p);
const SUB = () => (getInputProps() as { post?: { camSub?: number } }).post?.camSub ?? 0;
const sub = <T,>(v: T, d: number): T => (typeof v === "function" ? (((f: number) => (v as unknown as (f: number) => unknown)(f + d)) as unknown as T) : v);
const subCam = (c: Shot["cam"]): Shot["cam"] => { const d = SUB(); return d ? c.map((k) => ({ ...k, pos: sub(k.pos, d), look: sub(k.look, d), fov: sub(k.fov, d) })) : c; };
/** a shot named after its cut: sh("s3", look, camera, scene) runs from CUT.s3 to the next cut */
export const sh = (k: CutKey, look: Shot["look"], cam: Shot["cam"], scene: (c: ShotCtx) => React.ReactNode, o: Partial<Shot> = {}): Shot => ({ id: k, from: CUT[k], to: endOf(k), cam: subCam(cam), look, ink: false, bloom: 0.45, scene: scene as Shot["scene"], ...o });

/** SCENE TIME for a shot that is rewound: runs forward from `from`, freezes for 2 frames at `turn`, then runs back `speed` times faster and stops at `floor` (default `from`).
 *  Draw the whole scene (people, props, blinks) as a function of this number and the picture really goes backwards. The camera keeps using f. */
export const rewT = (f: number, from: number, turn: number, speed = 1.8, floor = from) => { if (f < turn) return f; const u = Math.max(0, f - turn - 2), ease = u < 5 ? (u * u) / 10 : u - 2.5; return Math.max(floor, turn - speed * ease); };

// ---------------------------------------------------------------- people
export const P: React.FC<{ s: YouSpec; a: Act; hands?: FH[]; seed?: number; ground?: number | null }> = ({ s, a, hands, seed = 8, ground = 0 }) => {
  const b = hands?.length ? withHands(s, a, hands) : a, gy = ground ?? 0;
  return (<>{hands?.length ? <Handed s={s} a={a} hands={hands} seed={seed} /> : <Actor s={s} a={a} gain={1} tint={0.25} seed={seed} />}{ground === null ? null : <group position={[0, gy, 0]}><Grounded s={s} a={gy ? { ...b, position: [b.position[0], b.position[1] - gy, b.position[2]] } : b} /></group>}</>);
};
/** seconds for `t` of an Act: breathing and automatic blinks */
export const tt = (f: number) => 100 + f / 30;
/** the world point that a camera shows at (nx, ny) of the frame (0..1 from the top left), `d` metres in front of it */
export const scr = (pos: V3, look: V3, fov: number, nx: number, ny: number, d: number): V3 => { const p = new THREE.Vector3(...pos), z = new THREE.Vector3(...look).sub(p).normalize(), x = new THREE.Vector3().crossVectors(z, new THREE.Vector3(0, 1, 0)).normalize(), y = new THREE.Vector3().crossVectors(x, z), h = 2 * d * Math.tan((fov * D2R) / 2); return p.addScaledVector(z, d).addScaledVector(x, (nx - 0.5) * h * 0.5625).addScaledVector(y, (0.5 - ny) * h).toArray() as V3; };
/** a close-up of a person at `a`: camera straight in front, d metres off, at height y above his ground */
export const cu = (a: Pick<Act, "position" | "rotationY">, d = 1.28, y = 1.31, fov = 43) => { const q = { position: a.position, rotationY: a.rotationY }, pos = toW(q, [0, y, d]), look = toW(q, [0, y, 0]); return { pos, look, fov, at: (nx: number, ny: number, body = 0.45) => scr(pos, look, fov, nx, ny, d - body), cam: (from: number, to: number, back = 0.1) => move(from, to, toW(q, [0, y, d + back]), pos, look, look, fov) }; };
/** a free real hand (fingers): wrist, finger direction and palm in person space (k = the person's height factor) */
export const hnd = (a: Act, side: 1 | -1, wrist: V3, dir: V3, palm: V3, pose: FH["pose"], o: { k?: number; pole?: V3; s?: number } = {}): FH => ({ side, wrist: toW(a, wrist, o.k ?? 1), dir: dirW(a, dir), palm: dirW(a, palm), pose, pole: o.pole ?? [side * 0.9, 0.3, -0.2], s: o.s ?? 1.2 });
export const FIST = handPose({ index: [0, 84, 96], middle: [0, 84, 96], ring: [0, 84, 96], pinky: [0, 84, 96], thumb: [0.07, 0.04, 0.0] });
export const POINT = handPose({ index: [3, 2, 5], middle: [0, 84, 96], ring: [-3, 86, 96], pinky: [-7, 88, 96], thumb: [0.078, 0.04, 0.0] });
export const SPLAY = handPose({ index: [12, 4, 8], middle: [3, 4, 8], ring: [-7, 5, 10], pinky: [-16, 8, 12], thumb: [0.075, 0.02, 0.085] });

// ---------------------------------------------------------------- poses
export const STAND: PoseDef = { hipL: [0, 0, 3], hipR: [0, 0, -3], spine: [1, 0, 0], shL: [2, 0, 8], elL: -16, shR: [2, 0, -8], elR: -16 };
export const runPose = (t: number, per = 0.6): PoseDef => { const p = (TAU * t) / per, s = S(p), c = Math.cos(p); return { root: [0, -0.07 + 0.045 * Math.abs(s) ** 0.7, 0], pelvis: [10, 7 * s, 0], spine: [12, -7 * s, 0], neck: [-4, 0, 0], head: [-14, 0, 0], hipL: [-40 * s - 10, 0, 3], knL: 18 + 92 * Math.max(0, c) ** 1.4 + 22 * Math.max(0, -c) ** 2, ftL: 4, hipR: [40 * s - 10, 0, -3], knR: 18 + 92 * Math.max(0, -c) ** 1.4 + 22 * Math.max(0, c) ** 2, ftR: 4, shL: [42 * s, 0, 10], elL: -82, shR: [-42 * s, 0, -10], elR: -82 }; };
/** hop: height and pose, legs tucked, arms up */
export const hop = (f: number, per = 17, h = 0.2) => { const t = (((f % per) + per) % per) / per, j = 4 * t * (1 - t), crouch = Math.max(0, 1 - Math.min(t, 1 - t) * 8); return { y: h * j, pose: { ground: true, pelvis: [2, 0, 0], hipL: [-8 - 18 * crouch - 14 * j, 0, 6], hipR: [-8 - 18 * crouch - 4 * j, 0, -6], knL: 10 + 34 * crouch + 36 * j, knR: 10 + 34 * crouch + 14 * j, ftL: -6, ftR: -6, spine: [-6, 0, 4 * S(f / 5)], head: [-8, 0, 0], shL: [-10, 0, 150 + 10 * S(f / 3)], elL: -22, shR: [-10, 0, -150 - 10 * S(f / 3)], elR: -22 } as PoseDef }; };
/** a mouth that speaks the words [from, to): open on each syllable, no blinks */
export const says = (f: number, rest: Ex, beats: [number, number][]): { expr: Ex } => ({ expr: beats.some(([a, b]) => f >= a && f < b) ? "talk" : rest });
