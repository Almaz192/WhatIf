// What If 16 "Everything You Said Came True", agent 1: the window. Shots 1, 2, 3 and 35.
// THE LOOP: shots 1 and 35 are one scene, <WindowScene tau>, tau = wt(f): 35 runs tau -120..0, 1 runs 0..76. The camera, the pose, the blinks, the rain and the umbrella read tau and nothing else.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { NOINK } from "../../engine/ink";
import { PetUmbrella } from "../../cast/say/pets";
import { Home16, HomeWindowOutside } from "../../world/say/home";
import { canvasTex } from "../../world/death/kitB";
import { memo, rng } from "../../world/util";
import { Act, clamp01, FH, FIST, HAND, handPose, Hero, hnd, lerp, lerp3, mixPose, PoseDef, S, say, scr, sh, ss, STAND, V3 } from "./act";
import { beats, CUT, TOTAL, W, wt } from "./timeline";

const LOOK = "bank" as const;
const AT: V3 = [2.5, 0, 0.55];                              // he stands here in all four shots
/** a slow blink: closed from a to b, `k` frames to close and to open */
const lids = (f: number, a: number, b: number, k: number) => { const v = Math.min(clamp01((f - (a - k)) / k), clamp01((b + k - f) / k)); return v >= 1 ? 1 : v > 0.25 ? 0.5 : 0; };
/** with white eyeballs the lidded faces never close all the way (cast/face.ts): the shut eye is the sleeping face */
const shut = (e: { expr?: Act["expr"] }, b: number): Pick<Act, "expr" | "blink"> => (b >= 1 ? { expr: "asleep", blink: 0 } : { ...e, blink: b });
const blinks = (f: number, l: [number, number, number][]) => l.reduce((m, [a, b, k]) => Math.max(m, lids(f, a, b, k)), 0);

// ================================================================ the bored pose
/** a loose fist: the cheek rests on it */
const CHEEK = handPose({ index: [4, 62, 70], middle: [0, 66, 74], ring: [-3, 70, 78], pinky: [-6, 72, 80], thumb: [0.066, 0.03, 0.03] });
type Bored = { t: number; /** where the whole head points, degrees from his chest */ yaw: number; look: [number, number]; head?: V3; up?: number; rot?: number; /** how far forward on the cheek the fist sits, how much higher, how much farther out */ fz?: number; fy?: number; fx?: number };
/** his cheek is propped on his left fist, the elbow stands on the other hand. t = seconds, `up` 0..1 = the head comes off the fist */
const bored = ({ t, yaw, look, head = [0, 0, 0], up = 0, rot = 0, fz = 0.03, fy = 0, fx = 0 }: Bored, face: Pick<Act, "expr" | "blink">): { a: Act; hands: FH[] } => {
  const b = S(t * 1.7), q = 1 - up, Y = yaw * (Math.PI / 180), cs = Math.cos(Y), sn = S(Y), R = (x: number, y: number, z: number): V3 => [x * cs + z * sn, y, z * cs - x * sn];
  // the fist goes with the cheek: a place on the head, turned with it
  const w = R(0.188 + fx + 0.03 * up, 1.19 + fy + 0.004 * b - 0.05 * up, fz + 0.03 * up);
  const pose: PoseDef = { ...STAND, pelvis: [0, 0, 2.2], spine: [5 * q + 0.7 * b, 0, 1.5], neck: [2 * q, 0, 0], head: [head[0] + 3 * q, yaw - 0.67 * look[0] + head[1], head[2] - 9 * q], hipL: [0, 0, 1], hipR: [-3, 0, -6], knR: 8 };
  const a: Act = { pose, t: 100 + t, position: AT, rotationY: rot, look: [look[0], look[1]], ...face }, y = 0.004 * b;
  return { a, hands: [
    hnd(a, 1, [w[0], w[1], w[2] + 0.02], R(-0.12, 1, -0.1), R(-0.9, 0.15, -0.35), CHEEK, { pole: [0.55, -0.9, 0.35] }),
    hnd(a, -1, [0.02, 0.965 + y, 0.215], [1, 0.05, -0.1], [0, 0.55, -0.85], mixPose(HAND.relaxed, FIST, 0.25), { pole: [-0.9, -0.3, 0.1] }),
  ] };
};

// ================================================================ the loop: shots 1 and 35
const CP0: V3 = [0.43, 1.86, 2.03], CP1: V3 = [0.62, 1.84, 1.9], CL0: V3 = [2.93, 1.15, 0.63], CL1: V3 = [2.95, 1.16, 0.62], FV = 50;
/** one slow move over the whole loop, tau -120..76 */
const k01 = (tau: number) => (tau + 120) / 196;
export const loopCam = { pos: (tau: number): V3 => lerp3(CP0, CP1, k01(tau)), look: (tau: number): V3 => lerp3(CL0, CL1, k01(tau)) };
const camOf = (from: number): Shot["cam"] => [{ f: from, cut: true, pos: (f: number) => loopCam.pos(from === 0 ? f : f - TOTAL), look: (f: number) => loopCam.look(from === 0 ? f : f - TOTAL), fov: FV }];
/** the umbrella: a gust carries it out from behind his head (tau -12..4), then it sinks slowly beside his face, rocking like a leaf */
const UD = 4.2, UP = (nx: number, ny: number): V3 => scr(loopCam.pos(0), loopCam.look(0), FV, nx, ny, UD);
const UMB_FROM = -13;
export const loopUmb = (tau: number): THREE.Matrix4 => {
  const g = 1 - Math.exp(-(tau - UMB_FROM) / 9), n = 8 * Math.log(1 + Math.exp(tau / 8)), sw = S(tau / 11.5 + 0.4);
  const p = UP(lerp(0.36, 0.68, g) + 0.0009 * n + 0.028 * sw, 0.332 + 0.0034 * n + 0.012 * Math.cos(tau / 5.75 + 0.8));
  return new THREE.Matrix4().makeTranslation(...p).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.2, tau * 0.012, -0.2 * sw - 0.1 * (1 - g), "XYZ"))).multiply(new THREE.Matrix4().makeScale(0.72, 0.72, 0.72)).multiply(new THREE.Matrix4().makeTranslation(0, -0.2, 0));
};
/** everything about him at window time tau */
export const loopHero = (tau: number) => {
  const down = ss(-16, -2, tau);                             // the look leaves the street and drops to the sill
  const talk = tau < 0 ? say(tau + TOTAL, "tired", beats(W.wow2, W.end), "groggy") : { expr: "tired" as const };
  return bored({ t: tau / 30, fy: -0.045 * down, fz: 0.03 - 0.02 * down, yaw: lerp(-22, -33, down), look: [lerp(20, 12, down), lerp(0, -15, down)], head: [lerp(-2, 1, down) + 0.8 * S(tau / 21), 0, 0.8 * S(tau / 33)] }, shut(talk, blinks(tau, [[-101, -96, 4], [-13, -10, 3], [44, 49, 4]])));
};
const hoofTex = () => canvasTex("v16hoof2", 256, 256, (g) => {   // the same muddy print as on the rug (world/say/home.tsx), one step nearer to the window
  g.clearRect(0, 0, 256, 256); const q = g.createRadialGradient(128, 128, 20, 128, 128, 124); q.addColorStop(0, "rgba(74,48,28,.34)"); q.addColorStop(0.7, "rgba(74,48,28,.2)"); q.addColorStop(1, "rgba(74,48,28,0)"); g.fillStyle = q; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "rgba(66,40,22,.93)"; g.lineWidth = 34; g.lineCap = "round"; g.beginPath(); g.moveTo(84, 202); g.bezierCurveTo(36, 130, 58, 44, 128, 44); g.bezierCurveTo(198, 44, 220, 130, 172, 202); g.stroke(); g.fillStyle = "rgba(58,34,18,.8)"; g.beginPath(); g.moveTo(128, 116); g.lineTo(150, 190); g.lineTo(106, 190); g.fill();
  const r = rng(9); for (let i = 0; i < 22; i++) { g.fillStyle = `rgba(66,40,22,${0.4 + 0.5 * r()})`; g.beginPath(); g.arc(20 + r() * 216, 14 + r() * 228, 1.5 + 4 * r(), 0, 7); g.fill(); }
});
const Hoof2: React.FC = () => <mesh position={[2.7, 0.0105, 0.98]} rotation={[-Math.PI / 2, 0, -0.9]} layers={NOINK} receiveShadow material={memo("v16:hoof2", () => new THREE.MeshStandardMaterial({ map: hoofTex(), transparent: true, depthWrite: false, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }))}><planeGeometry args={[0.2, 0.21]} /></mesh>;
const WindowScene: React.FC<{ tau: number }> = ({ tau }) => {
  const h = loopHero(tau);
  return (<><Home16 f={tau} w={tau} target={[2.7, 1.1, 0.6]} size={3} front /><Hoof2 /><Hero a={h.a} hands={h.hands} />{tau > UMB_FROM ? <PetUmbrella matrix={loopUmb(tau)} color="#e2503c" shadows={false} /> : null}</>);
};
const loopShot = (id: string, from: number, to: number) => sh(id, from, to, LOOK, camOf(from), ({ f }) => <WindowScene tau={wt(f)} />, { dof: { blur: 0.6, focus: [2.6, 1.5, 0.55] } });

// ================================================================ shot 2: from the street
const FACE: V3 = [2.52, 1.5, 0.57], P2A: V3 = [4.75, 1.56, 1.32], P2B: V3 = [4.5, 1.55, 1.25], L2A: V3 = [2.6, 1.4, 0.5], L2B: V3 = [2.6, 1.41, 0.5], F2 = 38;
const B2: [number, number] = [W.know + 14, W.know + 30];     // the slow blink; the umbrella crosses his face line inside it
const s2 = sh("s2-outside", CUT.s2, CUT.s3, LOOK, [{ f: CUT.s2, cut: true, pos: (f) => lerp3(P2A, P2B, (f - CUT.s2) / (CUT.s3 - CUT.s2)), look: (f) => lerp3(L2A, L2B, (f - CUT.s2) / (CUT.s3 - CUT.s2)), fov: F2 }], ({ f }) => {
  const h = bored({ t: f / 30, yaw: 2, look: [12, -5], head: [0.8 * S(f / 21), 0, 0], rot: 38, fz: 0.1, fy: 0.055, fx: -0.03 }, shut({ expr: "tired" }, lids(f, B2[0], B2[1], 6)));
  const m = (B2[0] + B2[1]) / 2, n = f - m, sw = S(n / 9.5), p = scr(P2A, L2A, F2, 0.81 + 0.03 * sw - 0.0004 * n, 0.43 + 0.0098 * n, 1.25);
  const M = new THREE.Matrix4().makeTranslation(...p).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.22, f * 0.02, 0.2 * sw))).multiply(new THREE.Matrix4().makeScale(0.18, 0.18, 0.18)).multiply(new THREE.Matrix4().makeTranslation(0, -0.2, 0));
  return (<><HomeWindowOutside w={f} face={FACE} /><Hero a={h.a} hands={h.hands} /><PetUmbrella matrix={M} color="#e2503c" shadows={false} /></>);
}, { dof: { blur: 0.8, focus: [2.7, 1.5, 0.6] } });

// ================================================================ shot 3: "Wow... it's raining cats and dogs"
const MEOW = 224;
const s3 = sh("s3-wow", CUT.s3, CUT.s4, LOOK, [{ f: CUT.s3, cut: true, pos: (f) => lerp3([1.72, 1.52, 1.72], [1.8, 1.5, 1.62], (f - CUT.s3) / (CUT.s4 - CUT.s3)), look: (f) => lerp3([2.62, 1.41, 0.55], [2.46, 1.47, 0.55], ss(MEOW - 60, CUT.s4 + 20, f)), fov: 44 }], ({ f }) => {
  const u = ss(MEOW + 1, CUT.s4 + 3, f), e = f < MEOW + 2 ? say(f, "tired", beats(W.wow1, W.dogs1 + 14), "groggy") : { expr: "wonder" as const };
  const h = bored({ t: f / 30, yaw: lerp(-3, 6, u), look: [16, lerp(-3, 22, u)], head: [lerp(0, -9, u) + 0.8 * S(f / 21), 0, 0], up: u * 0.8, rot: 0, fz: 0.06 }, shut(e, blinks(f, [[170, 172, 3], [MEOW + 1, MEOW + 3, 2]])));
  return (<><Home16 f={f} target={[2.6, 1.2, 0.5]} size={2.6} front /><Hero a={h.a} hands={h.hands} /></>);
}, { dof: { blur: 1.6, focus: [2.5, 1.48, 0.7] } });

export const shotsWindow = (): Shot[] => [loopShot("s1-hook", CUT.s1, CUT.s2), s2, s3, loopShot("s35-loop", CUT.s35, CUT.end)];
