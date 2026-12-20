// What If 12 "Million by Midnight": shared acting helpers: cuts, the camera move, the people, the card in a hand, poses.
import { getInputProps } from "remotion";
import React from "react";
import * as THREE from "three";
import type { Shot, ShotCtx } from "../../engine/Stage";
import type { PoseDef } from "../../cast/rig";
import { You, youMats, YouSpec } from "../../cast/You";
import { HAND, HandC, HideHands, handPose, mixPose } from "../../world/usb/handC";
import { Act, Actor, exprs, liveOn, placed } from "../../world/death/actB";
import { V3, clamp01, even01, lerp, lerp3, ss } from "../../world/usb/kitB";
import { D2R, mtx } from "../../world/vault/props";
import { FH, Grounded, Handed, handM, withHands } from "../../world/vault/extras";
import { faceTo, GoldWatchB, holdCard, onWrist } from "../../world/midnight/kit";
import { Hat } from "../../world/midnight/loot";
import { GLOVE, HERO, STRANGER } from "./cast";
import { W } from "./timeline";
export { D2R, HAND, handPose, mixPose, exprs, liveOn, lerp, lerp3, ss, clamp01, mtx, faceTo, holdCard };
export type { Act, FH, V3, PoseDef };
export const TAU = Math.PI * 2, S = Math.sin;
export type Ex = NonNullable<Act["expr"]>;
/** shot starts; a shot runs to the next start */
export const CUT = { s1a: 0, s1b: 66, s2a: 95, s2b: 127, s3a: 185, s3b: 245, s4a: 304, s4b: 345, s4c: 403, s5a: 433, s5b: 479, s6: 529, s7a: 590, s7b: 635, s8: 710, s9a: 773, s9b: 814, s9c: 844, s10a: 878, s10b: 914, s11: 952, s12: 1027, s13: 1070, s14: 1171, s15a: 1238, s15b: 1273, s16a: 1319, s16b: 1349, s17: 1383, s18a: 1421, s18b: 1478, s19: 1538, s20: 1598, s21: 1654, s22: 1720, end: 1800 };
export const u01 = (f: number, a: number, b: number) => even01(clamp01((f - a) / (b - a)));
/** one smooth move over the shot */
export const move = (from: number, to: number, a: V3, b: V3, la: V3, lb: V3, f0: number, f1 = f0) => [{ f: from, cut: true, pos: (f: number) => lerp3(a, b, u01(f, from, to)), look: (f: number) => lerp3(la, lb, u01(f, from, to)), fov: (f: number) => lerp(f0, f1, u01(f, from, to)) }] as Shot["cam"];
export const yawTo = (a: V3, b: V3) => Math.atan2(b[0] - a[0], b[2] - a[2]) / D2R;
export const toW = (a: { position: V3; rotationY: number }, p: V3, k = 1): V3 => { const r = a.rotationY * D2R; return [a.position[0] + (p[0] * Math.cos(r) + p[2] * Math.sin(r)) * k, a.position[1] + p[1] * k, a.position[2] + (-p[0] * Math.sin(r) + p[2] * Math.cos(r)) * k]; };
export const dirW = (a: { rotationY: number }, p: V3): V3 => toW({ position: [0, 0, 0], rotationY: a.rotationY }, p);
const SUB = () => (getInputProps() as { post?: { camSub?: number } }).post?.camSub ?? 0;
const sub = <T,>(v: T, d: number): T => (typeof v === "function" ? (((f: number) => (v as unknown as (f: number) => unknown)(f + d)) as unknown as T) : v);
const subCam = (c: Shot["cam"]): Shot["cam"] => { const d = SUB(); return d ? c.map((k) => ({ ...k, pos: sub(k.pos, d), look: sub(k.look, d), fov: sub(k.fov, d) })) : c; };
export const sh = (id: string, from: number, to: number, look: Shot["look"], cam: Shot["cam"], scene: (c: ShotCtx) => React.ReactNode, o: Partial<Shot> = {}): Shot => ({ id, from, to, cam: subCam(cam), look, ink: false, bloom: 0.45, scene: scene as Shot["scene"], ...o });

// ---------------------------------------------------------------- people
export const tt = (f: number) => 100 + f / 30;
export const P: React.FC<{ s: YouSpec; a: Act; hands?: FH[]; seed?: number; ground?: number }> = ({ s, a, hands, seed = 8, ground }) => {
  const b = hands?.length ? withHands(s, a, hands) : a, gy = ground ?? 0;
  return (<>{hands?.length ? <Handed s={s} a={a} hands={hands} seed={seed} /> : <Actor s={s} a={a} gain={1} tint={0.25} seed={seed} />}<group position={[0, gy, 0]}><Grounded s={s} a={gy ? { ...b, position: [b.position[0], b.position[1] - gy, b.position[2]] } : b} /></group></>);
};
/** the hero; `watch` = the gold watch on his left wrist, its dial toward this world direction */
export const Hero: React.FC<{ a: Act; hands?: FH[]; watch?: V3; wt?: number; ground?: number }> = ({ a, hands, watch, wt = 11.96, ground }) => (<><P s={HERO} a={a} hands={hands} ground={ground} />{watch ? <GoldWatchB matrix={onWrist(HERO, a, hands ?? [], watch)} t={wt} /> : null}</>);

/** Handed (world/vault/extras) with the colour of the gloves */
const GloveHanded: React.FC<{ s: YouSpec; a: Act; hands: FH[]; seed?: number; skin: string }> = ({ s, a: a0, hands, seed = 8, skin }) => {
  const a = withHands(s, a0, hands), M = youMats(placed(s, a));
  return (<><HideHands key={a.t} left={hands.some((h) => h.side > 0)} right={hands.some((h) => h.side < 0)}><You {...placed(s, a)} expr={a.expr} blink={a.blink} seed={seed} light={{ gain: 1, tint: 0.25 }} /></HideHands>
    {hands.map((h, i) => { const m = handM(h), e = new THREE.Vector3().setFromMatrixPosition(M[h.side > 0 ? "elL" : "elR"]), f = e.applyMatrix4(m.clone().invert()).normalize(); return <HandC key={i} matrix={m} pose={h.pose} skin={skin} side={h.side} fore={[f.x, f.y, f.z]} gain={1} tint={0.3} res={0.0015} />; })}</>);
};
export const Stranger: React.FC<{ a: Act; hands: FH[] }> = ({ a, hands }) => (<><GloveHanded s={STRANGER} a={a} hands={hands} seed={5} skin={GLOVE} /><Hat s={STRANGER} a={withHands(STRANGER, a, hands)} /><Grounded s={STRANGER} a={withHands(STRANGER, a, hands)} /></>);
/** the card in a person's right hand at a local point, its front toward `eye` */
export const cardAt = (a: Act, p: V3, eye: V3, o: { roll?: number; tip?: number; along?: number; k?: number; pole?: V3 } = {}) => { const m = faceTo(toW(a, p, o.k ?? 1), eye, o.roll ?? 0, o.tip ?? 0); return { m, h: holdCard(m, { along: o.along ?? -0.045, pole: o.pole }) }; };
/** the world point that a camera shows at (nx, ny) of the frame (0..1 from the top left), `d` metres in front of it */
export const scr = (pos: V3, look: V3, fov: number, nx: number, ny: number, d: number): V3 => { const p = new THREE.Vector3(...pos), z = new THREE.Vector3(...look).sub(p).normalize(), x = new THREE.Vector3().crossVectors(z, new THREE.Vector3(0, 1, 0)).normalize(), y = new THREE.Vector3().crossVectors(x, z), h = 2 * d * Math.tan((fov * D2R) / 2); return p.addScaledVector(z, d).addScaledVector(x, (nx - 0.5) * h * 0.5625).addScaledVector(y, (0.5 - ny) * h).toArray() as V3; };
/** a close-up of a person at `a`: camera straight in front, d metres off, at height y above his ground; the card low in the frame, above the captions */
export const cu = (a: Pick<Act, "position" | "rotationY">, d = 1.28, y = 1.31, fov = 43) => { const q = { position: a.position, rotationY: a.rotationY }, pos = toW(q, [0, y, d]), look = toW(q, [0, y, 0]); return { pos, look, fov, at: (nx: number, ny: number, body = 0.45) => scr(pos, look, fov, nx, ny, d - body), cam: (from: number, to: number, back = 0.1) => move(from, to, toW(q, [0, y, d + back]), pos, look, look, fov) }; };
/** the card at a world point, its front toward `eye`, in the right hand */
export const cardW = (p: V3, eye: V3, o: { roll?: number; tip?: number; along?: number; pole?: V3 } = {}) => { const m = faceTo(p, eye, o.roll ?? 0, o.tip ?? 0); return { m, h: holdCard(m, { along: o.along ?? -0.045, pole: o.pole }) }; };
/** a free real hand: wrist, finger direction and palm in person space */
export const hnd = (a: Act, side: 1 | -1, wrist: V3, dir: V3, palm: V3, pose: FH["pose"], o: { k?: number; pole?: V3; s?: number } = {}): FH => ({ side, wrist: toW(a, wrist, o.k ?? 1), dir: dirW(a, dir), palm: dirW(a, palm), pose, pole: o.pole ?? [side * 0.9, 0.3, -0.2], s: o.s ?? 1.2 });
export const FIST = handPose({ index: [0, 84, 96], middle: [0, 84, 96], ring: [0, 84, 96], pinky: [0, 84, 96], thumb: [0.07, 0.04, 0.0] });
export const POINT = handPose({ index: [3, 2, 5], middle: [0, 84, 96], ring: [-3, 86, 96], pinky: [-7, 88, 96], thumb: [0.078, 0.04, 0.0] });
export const SPLAY = handPose({ index: [12, 4, 8], middle: [3, 4, 8], ring: [-7, 5, 10], pinky: [-16, 8, 12], thumb: [0.075, 0.02, 0.085] });

// ---------------------------------------------------------------- poses
export const STAND: PoseDef = { hipL: [0, 0, 3], hipR: [0, 0, -3], spine: [1, 0, 0], shL: [2, 0, 8], elL: -16, shR: [2, 0, -8], elR: -16 };
export const runPose = (t: number): PoseDef => { const p = (TAU * t) / 0.6, s = S(p), c = Math.cos(p); return { root: [0, -0.07 + 0.045 * Math.abs(s) ** 0.7, 0], pelvis: [10, 7 * s, 0], spine: [12, -7 * s, 0], neck: [-4, 0, 0], head: [-14, 0, 0], hipL: [-40 * s - 10, 0, 3], knL: 18 + 92 * Math.max(0, c) ** 1.4 + 22 * Math.max(0, -c) ** 2, ftL: 4, hipR: [40 * s - 10, 0, -3], knR: 18 + 92 * Math.max(0, -c) ** 1.4 + 22 * Math.max(0, c) ** 2, ftR: 4, shL: [42 * s, 0, 10], elL: -82, shR: [-42 * s, 0, -10], elR: -82 }; };
/** hop: 0..1 phase -> height k, legs tucked */
export const hop = (f: number, per = 17, h = 0.2) => { const t = (((f % per) + per) % per) / per, j = 4 * t * (1 - t), crouch = Math.max(0, 1 - Math.min(t, 1 - t) * 8); return { y: h * j, pose: { ground: true, pelvis: [2, 0, 0], hipL: [-8 - 18 * crouch - 14 * j, 0, 6], hipR: [-8 - 18 * crouch - 4 * j, 0, -6], knL: 10 + 34 * crouch + 36 * j, knR: 10 + 34 * crouch + 14 * j, ftL: -6, ftR: -6, spine: [-6, 0, 4 * S(f / 5)], head: [-8, 0, 0], shL: [-10, 0, 150 + 10 * S(f / 3)], elL: -22, shR: [-10, 0, -150 - 10 * S(f / 3)], elR: -22 } as PoseDef }; };

// ---------------------------------------------------------------- what the card shows
const roll = (f: number, a: number, b: number, v0: number, v1: number) => (f < a ? v0 : f >= b ? v1 : Math.min(Math.max(v0, v1), Math.round((v0 + (v1 - v0) * even01((f - a) / (b - a))) / 10) * 10 + ((Math.floor(f / 2) * 7) % 10)));
export const balance = (f: number) => {
  if (f >= CUT.s2a && f < CUT.s2b) return 0.01;
  if (f < CUT.s5b) return 1000000;
  if (f < CUT.s6) return roll(f, W.three + 4, W.gone + 4, 1000000, 700000);
  if (f < CUT.s10b) return roll(f, W.twoH, W.more + 6, 700000, 500000);
  if (f < W.zero) return 1.07;
  if (f < W.zero + 8) return Math.max(0, 1.07 - 0.14 * (f - W.zero + 1));
  if (f < CUT.end - 18) return 0;
  return Math.min(1000000, roll(f, CUT.end - 18, CUT.end - 5, 0, 1000000));
};
/** a mouth that speaks the words [from, to): open on each syllable, no blinks */
export const says = (f: number, rest: Ex, beats: [number, number][]): { expr: Ex } => ({ expr: beats.some(([a, b]) => f >= a && f < b) ? "talk" : rest });
/** seconds on the LED clock in the last ten seconds: 50 .. 59, midnight only after the card is empty */
export const ledAt = (f: number) => { if (f < W.ten - 4) return "11:59:49"; if (f > W.zero + 8) return "12:00:00"; return `11:59:${Math.min(59, 50 + Math.max(0, Math.floor((f - W.seconds) / 31)))}`; };
