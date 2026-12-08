// What If 02 "Invisible", segment 1 hook [SEG.hook, SEG.arena): owned by agent A. Location: the arena's main gate at
// golden hour (world/inv/stadiumGate.tsx); people from shotsA_crowd.tsx. Front-on / side cameras, one slow glide each.
//   A1-hands  [0, 50)    "What if you were invisible?"  front MCU on the plaza: he studies his hands; on "invisible"
//                        the glass sweeps out from the hands over him (wonder), then he looks up with a big grin.
//                        Fans walk past behind him to the glowing gate.
//   A2-ticket [50, 75)   "No tickets,"   the ticket checker scans a fan's phone; he waves his hand right in the
//                        checker's face, grinning at us - the checker looks through him at the phone.
//   A3-door   [75, 97)   "no locks,"     inside the service corridor, facing the STAFF ONLY door: it swings open
//                        at a light push of his fingertips (the evening plaza behind him), he grins.
//   A4-walk   [97, 141)  "and nobody can stop you."  he struts down the corridor toward the arena light, the camera
//                        glides from in front of him to his side; a steward walks past without a glance.
import React from "react";
import type { Shot } from "../../engine/Stage";
import { LookRig } from "../../engine/rig";
import { You } from "../../cast/You";
import { Person } from "../../cast/people";
import type { PoseDef, PoseInput, IK } from "../../cast/rig";
import { WALK } from "../../cast/rig";
import type { ExprName } from "../../cast/face";
import { StadiumGate, GATE, DOOR_HINGE } from "../../world/inv/stadiumGate";
import { SEG, W } from "./timeline";
import { WalkerP, Walker, Stander, FANS, CHECKER, STEWARD, Phone, Scanner, handMatrix, V3 } from "./shotsA_crowd";

const D2R = Math.PI / 180;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
/** a world point in a person's space (for arm IK goals) */
export const toLocal = (pos: V3, rotY: number, w: V3): V3 => {
  const a = rotY * D2R, dx = w[0] - pos[0], dz = w[2] - pos[2];
  return [dx * Math.cos(a) - dz * Math.sin(a), w[1] - pos[1], dx * Math.sin(a) + dz * Math.cos(a)];
};
const S1 = { a2: 50, a3: 75, a4: 97 };

// ---------------------------------------------------------------- poses
/** both hands up in front of the chest, palms toward his face, head bowed to look at them */
const LOOK_HANDS: PoseDef = {
  spine: [5, 0, 0], neck: [12, 0, 0], head: [20, 0, 0],
  ikL: { hand: [0.14, 1.08, 0.3], pole: [0.7, 0.5, -0.3], rot: [-10, -75, 0] },
  ikR: { hand: [-0.14, 1.08, 0.3], pole: [-0.7, 0.5, -0.3], rot: [-10, 75, 0] },
};
/** head up to us with a grin, hands spread a little wider (look at me!) */
const HANDS_UP: PoseDef = {
  spine: [-3, 0, 0], neck: [-4, 0, 0], head: [-6, 0, 4],
  ikL: { hand: [0.3, 1.0, 0.3], pole: [0.8, 0.5, -0.3], rot: [-20, -60, 10] },
  ikR: { hand: [-0.3, 1.0, 0.3], pole: [-0.8, 0.5, -0.3], rot: [-20, 60, -10] },
};

// ---------------------------------------------------------------- the people around the gate
const FAN_WALK: Walker[] = [
  { spec: 0, from: [-9.5, 0, -8.2], heading: 96, phase: 0.1 }, { spec: 1, from: [-6.5, 0, -6.6], heading: 92, phase: 0.55 },
  { spec: 2, from: [8.0, 0, -9.0], heading: -96, phase: 0.3 }, { spec: 3, from: [5.2, 0, -6.4], heading: -90, phase: 0.8, speed: 0.9 },
  { spec: 4, from: [-2.4, 0, -14.0], heading: 180, phase: 0.2 }, { spec: 5, from: [10.5, 0, -7.4], heading: -94, phase: 0.6, speed: 1.1 },
  { spec: 7, from: [1.2, 0, -15.5], heading: 172, phase: 0.45, speed: 0.95 }, { spec: 6, from: [-13, 0, -9.5], heading: 98, phase: 0.75 },
];
const QUEUE: { spec: number; pos: V3; rotY: number }[] = [
  { spec: 3, pos: [-3.0, 0, -9.3], rotY: 176 }, { spec: 5, pos: [-2.9, 0, -8.4], rotY: 182 }, { spec: 1, pos: [-0.6, 0, -9.4], rotY: 170 },
];

/** fans passing behind him outside the service door (A3) */
const DOOR_WALK: Walker[] = [
  { spec: 4, from: [13.2, 0, -8.6], heading: -92, phase: 0.2, f0: 75 }, { spec: 0, from: [5.6, 0, -6.9], heading: 88, phase: 0.6, f0: 75 },
  { spec: 2, from: [12.6, 0, -5.4], heading: -90, phase: 0.4, f0: 75, speed: 1.1 }, { spec: 6, from: [3.8, 0, -4.2], heading: 92, phase: 0.1, f0: 75 },
];
/** the hero's glass sweep: from the hands on "invisible" */
const inv1 = (f: number) => ss(W.invisible, W.invisible + 26, f);

// ---------------------------------------------------------------- shots
export function shotsAHook(): Shot[] {
  const H1: V3 = [-0.9, 0, -4.0];
  const a1: Shot = {
    id: "A1-hands", from: SEG.hook, to: S1.a2, look: "golden", ink: false, bloom: 0.55,
    cam: [
      { f: 0, pos: [-0.35, 1.22, -1.55], look: [-0.92, 1.32, -4.0], fov: 38 },
      { f: 0, dur: 62, pos: [-0.78, 1.3, -2.2], look: [-0.9, 1.36, -4.0], fov: 38 },
    ],
    dof: { blur: 11, focus: [-0.9, 1.35, -4.0] },
    scene: ({ f }) => {
      const up = ss(36, 47, f);
      const pose: PoseInput = [LOOK_HANDS, { pose: HANDS_UP, w: up }];
      const expr: ExprName | [ExprName, ExprName, number] = f < W.invisible ? "curious" : f < 36 ? ["curious", "wonder", ss(W.invisible, W.invisible + 2, f)] : ["wonder", "laugh", ss(39, 41, f)];
      return (
        <>
          <LookRig look="golden" background={false} sunWorld={GATE.sun} target={[0, 0, -6]} shadowSize={16} keyI={2.6} />
          <StadiumGate f={f} rotors={[0, f * 0.05, 0, 1 + f * 0.04]} />
          <You pose={pose} t={f / 30} expr={expr} position={H1} rotationY={6} invisible={inv1(f)} />
          {FAN_WALK.map((w, i) => <WalkerP key={i} w={w} f={f} />)}
          {QUEUE.map((q, i) => <Stander key={i} spec={FANS[q.spec]} pos={q.pos} rotY={q.rotY} f={f} seed={i * 3 + 1} />)}
          <Stander spec={CHECKER} pos={[2.3, 0, -9.85]} rotY={0} f={f} seed={5} />
        </>
      );
    },
  };

  // A2: the ticket checker
  const C: V3 = [2.3, 0, -9.85], F: V3 = [1.5, 0, -9.42], HH: V3 = [2.78, 0, -9.38], HY = -22;
  const a2: Shot = {
    id: "A2-ticket", from: S1.a2, to: S1.a3, look: "golden", ink: false, bloom: 0.55,
    cam: [
      { f: S1.a2, cut: true, pos: [1.78, 1.5, -7.0], look: [2.5, 1.42, -9.6], fov: 42 },
      { f: S1.a2, dur: 70, pos: [2.2, 1.5, -6.85], look: [2.55, 1.42, -9.6], fov: 42 },
    ],
    dof: { blur: 11, focus: [2.6, 1.5, -9.45] },
    scene: ({ f }) => {
      const t = f / 30;
      const wave = Math.sin((f - S1.a2) * 0.55);
      const handW: V3 = [C[0] + 0.04 + 0.12 * wave, 1.56 + 0.02 * Math.cos((f - S1.a2) * 0.55), C[2] + 0.3];
      const reach = ss(S1.a2, S1.a2 + 5, f);
      const heroR: IK = { hand: lerp3([-0.25, 0.9, 0.15], toLocal(HH, HY, handW), reach), pole: [-0.7, 0.9, -0.2], rot: [-10, 70, 20 * wave] };
      // the fan holds a phone up to the scanner; the checker aims the scanner at it and stares at the screen
      const fanR: IK = { hand: toLocal(F, 118, [2.02, 1.2, -9.5]), pole: [-0.6, 0.6, -0.3], rot: [-80, 0, 0] };
      const chkR: IK = { hand: toLocal(C, -8, [2.14, 1.12, -9.6]), pole: [-0.6, 0.6, -0.4], rot: [-60, 0, 0] };
      const fanP = { pose: "stand" as const, t: t + 2, position: F, rotationY: 118, reachR: fanR, look: [-6, -18] as [number, number], scale: FANS[6].height ?? 1 };
      const chkP = { pose: "stand" as const, t: t + 5, position: C, rotationY: -8, look: [-30, -20] as [number, number], reachR: chkR, scale: CHECKER.height ?? 1 };
      return (
        <>
          <LookRig look="golden" background={false} sunWorld={GATE.sun} target={[2, 0, -9]} shadowSize={12} keyI={2.6} />
          <StadiumGate f={f} rotors={[0, f * 0.05, 0, 1 + f * 0.04]} />
          <You pose={[{ pose: "stand" }, { pose: { spine: [3, -8, -5], neck: [0, 4, 0] }, w: 1, mask: "trunk" }]} t={t} expr="laugh" position={HH} rotationY={HY} look={[26, 2, 4]} reachR={heroR} invisible={1} />
          <Stander spec={FANS[6]} pos={F} rotY={118} f={f} seed={2} look={fanP.look} reachR={fanR} />
          <Phone matrix={handMatrix(fanP, -1, [0, -0.09, 0.03], [-0.3, 0, 0])} screen="#bfe6ff" />
          <Stander spec={CHECKER} pos={C} rotY={-8} f={f} seed={5} look={chkP.look} reachR={chkR} />
          <Scanner matrix={handMatrix(chkP, -1, [0, -0.06, 0.03], [-1.3, 0, 0])} beam={Math.sin(f * 0.9) > -0.2 ? 1 : 0} />
          {FAN_WALK.slice(4).map((w, i) => <WalkerP key={i} w={w} f={f} />)}
          <Stander spec={FANS[3]} pos={[0.2, 0, -8.2]} rotY={170} f={f} seed={7} look={[10, 0]} />
        </>
      );
    },
  };

  // A3: the STAFF ONLY door from inside the corridor - it swings open (toward us) at a light push, he grins
  const HD: V3 = [9.25, 0, -11.15];
  const doorOpen = (f: number) => ss(W.locks - 1, W.locks + 13, f);
  const a3: Shot = {
    id: "A3-door", from: S1.a3, to: S1.a4, look: "golden", ink: false, bloom: 0.6,
    cam: [
      { f: S1.a3, cut: true, pos: [9.65, 1.42, -15.2], look: [9.15, 1.3, -11.5], fov: 40 },
      { f: S1.a3, dur: 60, pos: [9.35, 1.45, -14.6], look: [9.2, 1.32, -11.5], fov: 40 },
    ],
    dof: { blur: 9, focus: (f) => (f < W.locks + 6 ? 3.6 : 3.4) },
    scene: ({ f }) => {
      const op = doorOpen(f);
      // fingertip push on the plate (world: the plate swings with the leaf), then the arm follows and drops
      const ang = op * 1.75, px = DOOR_HINGE[0] + Math.cos(ang) * 0.89, pz = DOOR_HINGE[2] - Math.sin(ang) * 0.89;
      const touch: V3 = [px, 1.12, pz + 0.09];
      const k = ss(S1.a3 + 2, W.locks - 1, f) * (1 - ss(W.locks + 7, W.locks + 16, f));
      const heroL: IK = { hand: lerp3([0.25, 0.92, 0.2], toLocal(HD, 180 + 8, touch), k), pole: [0.8, 0.8, -0.2], rot: [-80, 0, 0] };
      const step = ss(W.locks + 8, S1.a4 + 4, f);
      const pos: V3 = [HD[0], 0, HD[2] - 0.55 * step];
      return (
        <>
          <LookRig look="golden" background={false} sunWorld={GATE.sun} target={[9, 0, -10]} shadowSize={12} keyI={2.6} />
          <StadiumGate f={f} door={op} />
          <You pose={step > 0.01 ? [{ pose: "stand" }, { pose: "walk", w: step * 0.6, mask: "legs" }] : "stand"} t={f / 30} expr={f < W.locks + 2 ? ["curious", "laugh", ss(S1.a3, W.locks, f)] : "laugh"} position={pos} rotationY={180 + 8} look={[0, -3, 0]} reachL={heroL} invisible={1} />
          {DOOR_WALK.map((w, i) => <WalkerP key={i} w={w} f={f} />)}
        </>
      );
    },
  };

  // A4: down the service corridor toward the arena glow; the camera glides from his front to his side
  const H4 = (f: number): V3 => [9.45, 0, -12.6 - ((f - S1.a4) / 30) * WALK.speed * 0.95];
  const a4: Shot = {
    id: "A4-walk", from: S1.a4, to: SEG.arena, look: "interior", ink: false, bloom: 0.6,
    cam: [
      { f: S1.a4, cut: true, pos: (f) => { const h = H4(f); return [h[0] - 0.75, 1.45, h[2] - 2.7]; }, look: (f) => { const h = H4(f); return [h[0], 1.25, h[2] - 0.1]; }, fov: 44 },
      { f: S1.a4 + 2, dur: 56, pos: (f) => { const h = H4(f); return [h[0] - 1.85, 1.42, h[2] - 1.15]; }, look: (f) => { const h = H4(f); return [h[0], 1.25, h[2] - 0.25]; }, fov: 46 },
    ],
    dof: { blur: 10, focus: (f) => { const h = H4(f); return [h[0], 1.4, h[2]]; } },
    scene: ({ f }) => {
      const t = f / 30, h = H4(f);
      return (
        <>
          <LookRig look="interior" background={false} sunWorld={[0.2, 1, 0.35]} target={[9.2, 0, -16]} shadowSize={10} keyI={2.0} keyColor="#f2f7ff" />
          <StadiumGate f={f} door={1} />
          <You pose={[{ pose: "walk" }, { pose: { spine: [-4, 0, 0], neck: [-3, 0, 0] }, w: 1, mask: "trunk" }]} t={t * 0.95} expr={f < W.nobody + 6 ? ["laugh", "determined", ss(W.nobody + 4, W.nobody + 6, f)] : "determined"} position={h} rotationY={180} look={[8, 2]} invisible={1} />
          <Steward f={f} />
        </>
      );
    },
  };
  return [a1, a2, a3, a4];
}

/** the steward walking up the corridor toward the door (past the hero, on his right), eyes on his phone */
const Steward: React.FC<{ f: number }> = ({ f }) => {
  const t = (f - S1.a4) / 30;
  const p = {
    pose: "walk" as const, t: t * 0.9 + 0.3, position: [10.45, 0, -14.2 + t * WALK.speed * 0.9] as V3, rotationY: 0, look: [0, -20] as [number, number],
    reachR: { hand: [-0.12, 1.05, 0.3] as V3, pole: [-0.7, 0.6, -0.3] as V3, rot: [-70, 0, 0] as V3 },
  };
  return (
    <>
      <Person spec={STEWARD} {...p} expr="neutral" seed={9} />
      <Phone matrix={handMatrix({ ...p, scale: STEWARD.height ?? 1 }, -1, [0, -0.09, 0.03], [-0.5, 0, 0])} />
    </>
  );
};
