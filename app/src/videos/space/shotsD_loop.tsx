// What If 06 "No Spacesuit": agent D's loop back to OUR airlock (D11d), "and the last thing he remembered... was his spit
// starting to bubble." Agent A's set (world/space/airlock.tsx READY, via <Station airlockInterior interior>), agent A's
// world frame (layout.ts). The first shot repeats the opening frame of the video (A1a: same camera, you at the same spot
// by the porthole), so the video loops: the air is back, the lamp is green, the friend is holding you.
//  D11d1 [S12, D2)   "...the last thing he remembered..."  A1a's framing: you float by the porthole, eyes closed, the friend
//                    (headphones off) holding your shoulder; your eyes open (groggy, on a blink), you look at him, then down.
//  D11d2 [D2, end)   "...was his spit starting to bubble."  close on your face: you stick out your tongue and touch its tip
//                    with a finger, eyes crossed down at it, and hold (the coordinator fades to black).
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import type { ExprName } from "../../cast/face";
import type { IK, PoseInput } from "../../cast/rig";
import { You, youPoint, youTongue, youHarness, youHead } from "../../cast/You";
import { HERO, HERO_SEED, FRIEND_NO_HP, FRIEND_SEED, SafetyCord } from "./cast";
import { AIR, WINCH } from "../../world/space/layout";
import { SpaceSky, SPACE_GRADE } from "../../world/space/backdrop";
import { Station } from "../../world/space/station";
import { AirlockLights } from "../../world/space/airlock";
import { ModuleLights } from "../../world/space/module";
import { W } from "./timeline";

type V3 = [number, number, number];
const D2R = Math.PI / 180;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const exprSeq = (f: number, seq: [number, ExprName][]) => {
  let i = 0; while (i + 1 < seq.length && f >= seq[i + 1][0]) i++;
  const near = seq.slice(1).find(([k]) => Math.abs(f - k) < 3);
  return { expr: seq[i][1], blink: near ? 1 - Math.abs(f - near[0]) / 3 : undefined };
};
const vec = (v: THREE.Vector3): V3 => [v.x, v.y, v.z];
/** world point -> person space of a body at `pos` turned `rotY` deg (scale 1) */
const toPerson = (w: V3 | THREE.Vector3, pos: V3, rotY: number): V3 => {
  const v = (w instanceof THREE.Vector3 ? w.clone() : new THREE.Vector3(...w)).sub(new THREE.Vector3(...pos));
  v.applyAxisAngle(new THREE.Vector3(0, 1, 0), -rotY * D2R);
  return [v.x, v.y, v.z];
};

// ================================================================ placement (A1a: IN_POS / IN_ROT in shotsA.tsx)
const HERO_POS: V3 = [AIR.x - 0.2, -0.97, 3.55];
const HERO_YAW = 42;
const FRIEND_POS: V3 = [AIR.x + 0.26, -0.93, 3.02];
const FRIEND_YAW = -12;
const D2 = W.spit2 - 8;                // 1878
const TOUCH = W.spit2 + 3;             // the fingertip reaches the tongue
const FINGER: V3 = [0, -0.11, 0.03];   // the mitten's tip in hand-bone space

type HeroState = { pose: PoseInput; t: number; pos: V3; look: [number, number, number?]; reachR?: IK; expr: ExprName; blink?: number };
function hero(f: number): HeroState {
  const t = f / 30;
  const wake = ss(W.last + 6, W.last + 30, f);
  const pose: PoseInput = [{ pose: "limpFloat", t }, { pose: "float", t, w: 0.3 + 0.7 * wake }];
  const pos: V3 = [HERO_POS[0] + 0.02 * Math.sin(t * 0.8), HERO_POS[1] + 0.02 * Math.sin(t * 0.6 + 1), HERO_POS[2]];
  // look: head hanging -> up at the friend (his right) -> down, thinking -> (D11d2) at the camera, eyes crossed at the tongue
  let look: [number, number, number?];
  if (f < D2) {
    const up = ss(W.last + 12, W.last + 26, f), down = ss(W.remembered, W.remembered + 12, f);
    look = [lerp(0, 42, up) * (1 - 0.6 * down), lerp(-24, 6, up) - 16 * down, 0];
  } else look = [6, -4, 0];
  const ex = exprSeq(f, [[0, "limp"], [W.last + 12, "groggy"], [D2 + 2, "tongue"]]);
  const st: HeroState = { pose, t, pos, look, ...ex };
  // D11d2: the right hand comes up and the fingertip touches the tongue tip
  const lift = ss(D2 + 3, TOUCH, f);
  if (lift > 0) {
    const placed = { spec: HERO, pose, t, position: pos, rotationY: HERO_YAW, look };
    const tip = youTongue(placed);
    // touch the tip from your right and a little below, so the tongue stays visible above the fingertip
    const right = new THREE.Vector3(-Math.cos(HERO_YAW * D2R), 0, Math.sin(HERO_YAW * D2R));
    // youTongue() sits ~5 cm below the painted tongue on this head (checked with a marker at 1900): lift it along the head's up
    const up = youPoint(placed, "head", [0, 1, 0]).sub(youPoint(placed, "head", [0, 0, 0])).normalize();
    const goal = tip.pos.clone().addScaledVector(up, 0.048).addScaledVector(tip.dir, 0.012).addScaledVector(right, 0.016);
    const rest = vec(youPoint(placed, "haR"));
    const rot: V3 = [-15, 0, 10];
    // solve the wrist so the fingertip lands on the goal (three corrections)
    let wrist = goal.clone().add(new THREE.Vector3(0, -0.1, 0.03));
    for (let i = 0; i < 3; i++) {
      const tipNow = youPoint({ ...placed, reachR: { hand: toPerson(wrist, pos, HERO_YAW), pole: [-0.9, -0.7, -0.1], rot } }, "haR", FINGER);
      wrist = wrist.add(goal.clone().sub(tipNow));
    }
    const w = lerp3(rest, vec(wrist), lift);
    st.reachR = { hand: toPerson(w, pos, HERO_YAW), pole: [-0.9, -0.7, -0.1], rot: [lerp(0, rot[0], lift), 0, lerp(0, rot[2], lift)] };
  }
  return st;
}
const Hero: React.FC<{ f: number }> = ({ f }) => {
  const h = hero(f);
  return <You spec={HERO} seed={HERO_SEED} pose={h.pose} t={h.t} position={h.pos} rotationY={HERO_YAW} look={h.look} expr={h.expr} blink={h.blink} reachR={h.reachR} />;
};
const Friend: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30, h = hero(f);
  const hp = { spec: HERO, pose: h.pose, t, position: h.pos, rotationY: HERO_YAW, look: h.look };
  // his right hand on your left shoulder, his left hand on your back
  const sh = youPoint(hp, "spine", [0.15, 0.3, -0.03]);
  const back = youPoint(hp, "spine", [0.02, 0.14, -0.14]);
  const reachR: IK = { hand: toPerson(sh, FRIEND_POS, FRIEND_YAW), pole: [-0.8, -0.3, -0.2], rot: [-30, 0, -30] };
  const reachL: IK = { hand: toPerson(back, FRIEND_POS, FRIEND_YAW), pole: [0.8, -0.3, -0.2], rot: [-30, 0, 30] };
  const ex = exprSeq(f, [[0, "worried"], [W.last + 22, "relieved"]]);
  const look: [number, number] = [lerp(-10, -18, ss(W.last + 12, W.last + 26, f)), -14];
  return <You spec={FRIEND_NO_HP} seed={FRIEND_SEED} pose={{ pose: "float", t: t + 1.7 }} t={t} position={[FRIEND_POS[0], FRIEND_POS[1] + 0.015 * Math.sin(t * 0.7), FRIEND_POS[2]]} rotationY={FRIEND_YAW} look={look} reachL={reachL} reachR={reachR} {...ex} />;
};

const Scene: React.FC<{ f: number }> = ({ f }) => {
  const h = hero(f);
  const harness = youHarness({ spec: HERO, pose: h.pose, t: h.t, position: h.pos, rotationY: HERO_YAW, look: h.look });
  return (
    <>
      <SpaceSky stars={0.6} />
      <AirlockLights lamp="green" pulse={1} />
      <ModuleLights intensity={0.8} />
      <Station hatch={0} airlockInterior interior lamp="green" />
      <Hero f={f} />
      <Friend f={f} />
      <SafetyCord from={[WINCH[0] + 0.12, WINCH[1] + 0.04, WINCH[2] + 0.12]} to={harness} slack={0.3} bend={[0.2, 1, 0]} t={f / 30} />
    </>
  );
};

const headAt = (f: number): V3 => { const h = hero(f); return vec(youHead({ spec: HERO, pose: h.pose, t: h.t, position: h.pos, rotationY: HERO_YAW, look: h.look })); };
/** the close camera of D11d2: in front of your face, a little to your left and above */
const CLOSE = (() => {
  const c = headAt(W.spit2 + 10), fwd = new THREE.Vector3(Math.sin(HERO_YAW * D2R), 0, Math.cos(HERO_YAW * D2R));
  const side = new THREE.Vector3(Math.cos(HERO_YAW * D2R), 0, -Math.sin(HERO_YAW * D2R));
  const at = new THREE.Vector3(...c).add(new THREE.Vector3(0, -0.1, 0));
  const p0 = at.clone().addScaledVector(fwd, 1.4).addScaledVector(side, 0.3).add(new THREE.Vector3(0, 0.06, 0));
  const p1 = at.clone().addScaledVector(fwd, 1.25).addScaledVector(side, 0.27).add(new THREE.Vector3(0, 0.05, 0));
  return { p0: vec(p0), p1: vec(p1), at: vec(at) };
})();

const shot = (o: Partial<Shot> & Pick<Shot, "id" | "from" | "to" | "cam">): Shot => ({ look: "day", grade: SPACE_GRADE, ink: false, bloom: 0.7, scene: ({ f }) => <Scene f={f} />, ...o });
export const D11d = (a: number, end: number): Shot[] => [
  shot({
    id: "D11d1-wake", from: a, to: D2, fov: 50,
    cam: [
      { f: a, pos: [AIR.x + 0.42, 0.28, 5.25], look: [AIR.x - 0.12, 0.38, 3.2] },
      { f: a, dur: D2 - a, pos: [AIR.x + 0.38, 0.27, 5.08], look: [AIR.x - 0.11, 0.37, 3.2] },
    ],
    dof: { blur: 6, focus: () => headAt(a + 20) },
  }),
  shot({
    id: "D11d2-tongue", from: D2, to: end, fov: 36,
    cam: [
      { f: D2, pos: CLOSE.p0, look: CLOSE.at },
      { f: D2, dur: end - D2, pos: CLOSE.p1, look: CLOSE.at },
    ],
    dof: { blur: 4, focus: CLOSE.at },
  }),
];
