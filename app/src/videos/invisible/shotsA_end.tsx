// What If 02 "Invisible", segment 5 finale [SEG.finale, SEG.end): owned by agent A. The girlfriend's cosy apartment
// in the evening (world/inv/apartment.tsx). Front-on cameras, one slow glide each, hard cut to black at W.outEnd.
//   F1-door   [finale, 1556)  "Finally, you sneak into your girlfriend's apartment"  (dissolve in) the front door
//                             opens "by itself", he tiptoes in from the warm hallway with a mischievous grin.
//   F2-sofa   [1556, 1624)    "to surprise her. She's on the phone, whispering."  she sits perched on the sofa, phone at
//                             her cheek, the other hand cupped at her mouth; he tiptoes round the sofa's end; on
//                             "phone" she glances back at the door - straight through him - he freezes (uh-oh), then
//                             grins again.
//   F3-her    [1624, hell)    "Don't worry..."  her MCU from beside his head: a sly smirk into the phone, then on
//                             "he'll" her eyes come up to him - right through him.
//   F4-him    [hell, outEnd)  "he'll never find out."  from her eyeline onto his face, slow push in; the grin slides
//                             off (grin -> blank -> heartbreak), the shoulders sink.
//   F5-black  [outEnd, TOTAL) hard cut to black.
import React from "react";
import * as THREE from "three";
import { AbsoluteFill } from "remotion";
import type { Shot } from "../../engine/Stage";
import { LookRig } from "../../engine/rig";
import { You, youMats } from "../../cast/You";
import { Person } from "../../cast/people";
import type { PoseDef, IK } from "../../cast/rig";
import type { ExprName } from "../../cast/face";
import { Apartment, APT } from "../../world/inv/apartment";
import { SEG, W, TOTAL } from "./timeline";
import { GIRL, Phone, handMatrix, V3 } from "./shotsA_crowd";

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const TAU = Math.PI * 2;
const E = { f2: 1556, f3: 1624, f4: W.hell };

// ---------------------------------------------------------------- poses
/** cartoon tiptoe: on the balls of the feet, knees bent, slow high steps, arms up in front like paws; t in s */
const SNEAK_P = 1.5;
export const SNEAK_SPEED = 0.62;
const sneak = (t: number): PoseDef => {
  const p = (TAU * t) / SNEAK_P, s = Math.sin(p), c = Math.cos(p);
  const hl = -20 * s - 12, hr = 20 * s - 12;
  const kl = 26 + 44 * Math.max(0, c) ** 1.5, kr = 26 + 44 * Math.max(0, -c) ** 1.5;
  return {
    ground: true, pelvis: [12, 6 * s, 0], spine: [14, -5 * s, 0], neck: [-8, 0, 0], head: [-14, 3 * s, 0],
    hipL: [hl, 0, 5], knL: kl, ftL: -(hl + kl) + 30, hipR: [hr, 0, -5], knR: kr, ftR: -(hr + kr) + 30,
    shL: [-38 + 6 * s, 0, 24], elL: -105, haL: [50, 0, 0], shR: [-38 - 6 * s, 0, -24], elR: -105, haR: [50, 0, 0],
  };
};
/** frozen mid-tiptoe (she looks this way): weight on one foot, the other knee up, shoulders hunched */
const FREEZE: PoseDef = {
  ground: true, pelvis: [10, 0, 0], spine: [8, 0, 0], neck: [6, 0, 0], head: [-4, 0, 0],
  hipL: [-34, 0, 6], knL: 70, ftL: 6, hipR: [-6, 0, -5], knR: 22, ftR: 14,
  shL: [-30, 0, 34], elL: -95, haL: [40, 0, 0], shR: [-30, 0, -34], elR: -95, haR: [40, 0, 0],
};
/** standing in front of her, hands half up ("surprise!" about to happen), then sinking */
const SURPRISE: PoseDef = {
  spine: [6, 0, 0], neck: [6, 0, 0], head: [8, 0, 0],
  ikL: { hand: [0.28, 1.05, 0.28], pole: [0.8, 0.6, -0.3], rot: [-30, -50, 0] },
  ikR: { hand: [-0.28, 1.05, 0.28], pole: [-0.8, 0.6, -0.3], rot: [-30, 50, 0] },
};
const SINK: PoseDef = { spine: [10, 0, 0], neck: [10, 0, 0], head: [6, 0, -4], shL: [4, 0, 6], elL: -14, shR: [4, 0, -6], elR: -14 };
// ---------------------------------------------------------------- the girlfriend
/** perched on the front of the (low) sofa, hunched a little over the call, toes on the floor; `glance` twists her
 *  back toward the door, `lift` straightens her up to look at him (the head turns by the `look` prop) */
const GIRL_POS: V3 = [0.15, 0, -0.87], GIRL_Y = -12;
const sitBase = (glance: number, lift: number): PoseDef => ({
  root: [0, -0.31, 0], pelvis: [0, -8 * glance, 0], spine: [12 - 7 * lift, -16 * glance - 12 * lift, 0], neck: [4 - 2 * lift, 0, 0], head: [2, 0, 0],
  ikFL: { ankle: [0.12, 0.115, 0.4], pole: [0.2, 0.9, 1.5], yaw: 6, toe: 12 },
  ikFR: { ankle: [-0.1, 0.115, 0.37], pole: [-0.2, 0.9, 1.5], yaw: 4, toe: 12 },
});
/** a hand placed relative to the HEAD (head bone space, unscaled): palm centre, palm-frame x / y axes, elbow pole
 *  (chest space). Solved per frame, so the phone stays at her cheek and the cupped hand at her mouth while she turns */
type HeadHold = { palm: V3; x: V3; y: V3; pole: V3 };
/** right hand: the phone at her right cheek (top at the ear, bottom at the corner of the mouth), palm on its back */
const PHONE_HOLD: HeadHold = { palm: [-0.193, 0.083, 0.115], x: [0.92, 0.1, -0.35], y: [0.17, -0.69, 0.7], pole: [-0.5, -0.1, 0.1] };
/** left hand: cupped at the left corner of her mouth, shielding the whisper */
const CUP_HOLD: HeadHold = { palm: [0.085, 0.09, 0.21], x: [0.75, 0, 0.66], y: [0, -0.95, -0.3], pole: [0.4, -0.2, 0.3] };
/** ...slid down to the jaw when she looks up at him (the smile shows) */
const JAW_HOLD: HeadHold = { palm: [0.17, -0.04, 0.1], x: [1, 0, 0.25], y: [0, -1, -0.15], pole: [0.4, -0.3, 0.1] };
const mix3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const mixHold = (a: HeadHold, b: HeadHold, t: number): HeadHold => ({ palm: mix3(a.palm, b.palm, t), x: mix3(a.x, b.x, t), y: mix3(a.y, b.y, t), pole: mix3(a.pole, b.pole, t) });
/** the phone in the right hand (hand space): screen against the cheek, along the fingers */
const PHONE_IN_HAND: [V3, V3] = [[0.029, -0.1, 0.006], [Math.PI, Math.PI / 2, 0]];
const PALM = new THREE.Vector3(0, -0.05, 0.006);
type RigP = { pose: PoseDef; t: number; look: [number, number, number] };
function headHeld(p: RigP, R: HeadHold, L: HeadHold): PoseDef {
  const at = (pose: PoseDef) => youMats({ pose, t: p.t, look: p.look });
  const M = at(p.pose), head = M.head, chestInv = M.spine.clone().invert(), hq = new THREE.Quaternion().setFromRotationMatrix(head);
  const goal = (h: HeadHold): { ik: IK; q: THREE.Quaternion } => {
    const x = new THREE.Vector3(...h.x).normalize(), y = new THREE.Vector3(...h.y);
    y.addScaledVector(x, -y.dot(x)).normalize();
    const q = hq.clone().multiply(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3().crossVectors(x, y))));
    const wrist = new THREE.Vector3(...h.palm).applyMatrix4(head).sub(PALM.clone().applyQuaternion(q)).applyMatrix4(chestInv);
    return { ik: { hand: [wrist.x, wrist.y, wrist.z], pole: h.pole, space: "chest" }, q };
  };
  const gR = goal(R), gL = goal(L);
  const M0 = at({ ...p.pose, ikR: gR.ik, ikL: gL.ik });
  const rot = (ha: THREE.Matrix4, q: THREE.Quaternion): V3 => {
    const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromRotationMatrix(ha).invert().multiply(q), "XYZ");
    return [(e.x * 180) / Math.PI, (e.y * 180) / Math.PI, (e.z * 180) / Math.PI];
  };
  return { ...p.pose, ikR: { ...gR.ik, rot: rot(M0.haR, gR.q) }, ikL: { ...gL.ik, rot: rot(M0.haL, gL.q) } };
}
/** the girl's placement this frame (glance / lift 0..1, look [yaw, pitch, roll]) */
export function girlPlaced(f: number, glance: number, lift: number, look: [number, number, number]) {
  const t = f / 30 + 4;
  const pose = headHeld({ pose: sitBase(glance, lift), t, look }, PHONE_HOLD, mixHold(CUP_HOLD, JAW_HOLD, ss(0.2, 0.9, lift)));
  return { pose, t, look, position: GIRL_POS, rotationY: GIRL_Y, scale: GIRL.height ?? 1 };
}

// ---------------------------------------------------------------- his path: hallway -> door -> round the sofa's left end
const PATH: V3[] = [[-1.6, 0, -3.8], [-1.6, 0, -2.75], [-1.25, 0, -1.7], [-1.12, 0, -0.75]];
const plen = PATH.slice(1).map((p, i) => Math.hypot(p[0] - PATH[i][0], p[2] - PATH[i][2]));
const PL = plen.reduce((a, b) => a + b, 0);
const pathAt = (d: number): { pos: V3; head: number } => {
  let r = Math.min(Math.max(d, 0), PL - 1e-6);
  for (let i = 0; i < plen.length; i++) {
    if (r <= plen[i]) {
      const a = PATH[i], b = PATH[i + 1], u = r / plen[i];
      return { pos: [lerp(a[0], b[0], u), 0, lerp(a[2], b[2], u)], head: (Math.atan2(b[0] - a[0], b[2] - a[2]) * 180) / Math.PI };
    }
    r -= plen[i];
  }
  return { pos: PATH[PATH.length - 1], head: 0 };
};
/** the glance: she looks back at the door (through him) and he freezes */
const G0 = W.phone - 7, G1 = G0 + 20;
const frozen = (f: number) => ss(G0 - 2, G0 + 4, f) * (1 - ss(G1 - 4, G1 + 2, f));
/** distance walked (tiptoe time stops while frozen) */
const T0 = 1494;
const walkT = (f: number) => {
  let tt = 0;
  for (let k = T0; k < f; k++) tt += (1 - frozen(k)) / 30;
  return tt;
};
const hero = (f: number) => {
  const tt = walkT(f), d = tt * SNEAK_SPEED;
  const p = pathAt(d);
  return { ...p, t: tt, d };
};

// ---------------------------------------------------------------- people
const Girl: React.FC<{ f: number; glance?: number; lift?: number; expr?: ExprName; look0?: [number, number, number] }> = ({ f, glance = 0, lift = 0, expr = "curious", look0 = [0, 0, 0] }) => {
  const t = f / 30;
  const bob = Math.sin(t * 5.2) * 1.5 * (1 - lift);         // the little nods of a whispered call
  const k = 1 - lift;
  const look: [number, number, number] = [look0[0] * k - 70 * glance - 30 * lift, look0[1] * k + 2 * glance + 20 * lift + bob, look0[2] * k - 4 * lift];
  const p = girlPlaced(f, glance, lift, look);
  return (
    <>
      <Person spec={GIRL} pose={p.pose} t={p.t} position={p.position} rotationY={p.rotationY} look={look} expr={expr} seed={21} />
      <Phone matrix={handMatrix(p, -1, ...PHONE_IN_HAND)} screen="#9fd0ff" />
    </>
  );
};

// ---------------------------------------------------------------- shots
export function shotsAFinale(): Shot[] {
  const rig = (f: number) => <LookRig look="interior" background={false} sunWorld={APT.key} target={[0, 0, -1]} shadowSize={5} keyI={2.1} keyColor="#ffd6a0" shadows />;
  const doorOpen = (f: number) => ss(1490, 1512, f);
  const f1: Shot = {
    id: "F1-door", from: SEG.finale, to: E.f2, look: "interior", ink: false, bloom: 0.6, xfade: 12,
    cam: [
      { f: SEG.finale, pos: [-1.18, 1.32, -0.55], look: [-1.58, 1.2, -3.1], fov: 40 },
      { f: SEG.finale, dur: 80, pos: [-1.32, 1.36, -1.0], look: [-1.6, 1.22, -3.1], fov: 40 },
    ],
    dof: { blur: 9, focus: (f) => { const h = hero(f).pos; return [h[0], 1.3, h[2]]; } },
    scene: ({ f }) => {
      const h = hero(f);
      return (
        <>
          {rig(f)}
          <Apartment door={doorOpen(f)} />
          <You pose={sneak} t={h.t} expr="laugh" position={h.pos} rotationY={h.head} look={[0, 6]} invisible={1} />
          <Girl f={f} />
        </>
      );
    },
  };
  const f2: Shot = {
    id: "F2-sofa", from: E.f2, to: E.f3, look: "interior", ink: false, bloom: 0.6,
    cam: [
      { f: E.f2, cut: true, pos: [1.4, 1.22, 2.0], look: [-0.27, 1.02, -1.08], fov: 42 },
      { f: E.f2, dur: 72, pos: [1.5, 1.25, 1.2], look: [-0.41, 1.04, -1.11], fov: 42 },
    ],
    dof: { blur: 8, focus: (f) => { const h = hero(f).pos; return [lerp(GIRL_POS[0], h[0], 0.45), 1.1, lerp(GIRL_POS[2], h[2], 0.45)]; } },
    scene: ({ f }) => {
      const h = hero(f), fz = frozen(f);
      const glance = ss(G0, G0 + 7, f) * (1 - ss(G1 - 6, G1, f));
      const expr: ExprName | [ExprName, ExprName, number] = ["laugh", "scared", clamp01((fz - 0.35) / 0.3)];   // ~1-frame swap
      return (
        <>
          {rig(f)}
          <Apartment door={1} />
          <You pose={[{ pose: sneak, t: h.t }, { pose: FREEZE, w: fz }]} t={f / 30} expr={expr} position={h.pos} rotationY={h.head + 18} look={[fz * 10, 2]} invisible={1} />
          <Girl f={f} glance={glance} />
        </>
      );
    },
  };
  // F3: her MCU at her eye level, from his right (his raised hands stay out of frame): a sly little smile into the cupped phone ("Don't worry..."), then her eyes come
  // up to him - straight through him - on "he'll"
  const HIM: V3 = [-0.72, 0, -0.22], HIM_Y = 121;
  const lift = (f: number) => ss(W.hell - 14, W.hell - 2, f);
  const f3: Shot = {
    id: "F3-her", from: E.f3, to: E.f4, look: "interior", ink: false, bloom: 0.6,
    cam: [
      { f: E.f3, cut: true, pos: [-0.28, 1.16, 0.22], look: [0.12, 1.05, -0.72], fov: 46 },
      { f: E.f3, dur: 50, pos: [-0.22, 1.15, 0.12], look: [0.12, 1.06, -0.72], fov: 46 },
    ],
    dof: { blur: 10, focus: [0.09, 1.08, -0.6] },
    scene: ({ f }) => (
      <>
        {rig(f)}
        <Apartment door={1} />
        <You pose={SURPRISE} t={f / 30} expr="laugh" position={HIM} rotationY={HIM_Y} invisible={1} />
        <Girl f={f} lift={lift(f)} look0={[8, 8, 0]} />
      </>
    ),
  };
  // F4: from her eyeline onto his face, slow push in: she looks right through him, the grin slides off
  const f4: Shot = {
    id: "F4-him", from: E.f4, to: W.outEnd, look: "interior", ink: false, bloom: 0.6,
    cam: [
      { f: E.f4, cut: true, pos: [0.67, 1.32, -0.6], look: [-0.72, 1.41, -0.22], fov: 48 },
      { f: E.f4, dur: 45, pos: [0.38, 1.35, -0.52], look: [-0.72, 1.42, -0.22], fov: 48 },
    ],
    dof: { blur: 12, focus: [-0.64, 1.46, -0.27] },
    scene: ({ f }) => {
      // the grin slides off in two beats (grin -> blank -> heartbreak), 2-frame swaps so no double features
      const slide = ss(W.never + 2, W.out + 2, f);
      const expr: [ExprName, ExprName, number] = f < W.never + 11 ? ["laugh", "neutral", ss(W.never + 5, W.never + 7, f)] : ["neutral", "sad", ss(W.never + 15, W.never + 17, f)];
      return (
        <>
          {rig(f)}
          <Apartment door={1} />
          <You pose={[SURPRISE, { pose: SINK, w: slide }]} t={f / 30} expr={expr} position={HIM} rotationY={HIM_Y} look={[0, -6 * slide]} invisible={1} />
          <Girl f={f} lift={1} />
        </>
      );
    },
  };
  const f5: Shot = {
    id: "F5-black", from: W.outEnd, to: TOTAL, look: "interior", ink: false, bloom: 0,
    cam: [{ f: W.outEnd, pos: [0, 1, 5], look: [0, 1, 0] }],
    scene: () => <LookRig look="interior" bg="#000000" />,
    overlay: () => <AbsoluteFill style={{ background: "#000" }} />,
  };
  return [f1, f2, f3, f4, f5];
}
