// What If 06 "No Spacesuit": agent D's loop back to OUR airlock (D11d), "and the last thing he remembered... was his spit
// starting to bubble." It ends where the video starts (A1a in shotsA.tsx): seen from OUTSIDE through the porthole, you
// inside, bent over to the glass. Agent A's set and world frame (layout.ts); A1a's camera rule is copied here (PH_VIEW).
//  D11d1 [S12, D2)   "...the last thing he remembered..."  A1a's opening frame (the porthole low, black space above), a slow
//                    push: you hang limp at the glass, the friend's face beside yours; your eyes open (groggy, on a blink).
//  D11d2 [D2, end)   "...was his spit starting to bubble."  close, through the porthole: your tongue comes out (a 3D toon
//                    tongue, world/space/tongueD.tsx), eyes crossed down at it, a fingertip touches its tip from the side,
//                    tiny spit bubbles fizz on it (agent B's TongueBubbles); hold (the coordinator's fade ends it).
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import type { ExprName } from "../../cast/face";
import type { IK, PoseInput } from "../../cast/rig";
import { You, youPoint, youHead } from "../../cast/You";
import { HERO, HERO_SEED, FRIEND_NO_HP, FRIEND_SEED } from "./cast";
import { PORTHOLE } from "../../world/space/layout";
import { SpaceBackdrop, SPACE_GRADE } from "../../world/space/backdrop";
import { Station } from "../../world/space/station";
import { AirlockLights } from "../../world/space/airlock";
import { TongueBubbles } from "../../world/space/fxBkit";
import { Tongue3D, tongueTip, tongueTop } from "../../world/space/tongueD";
import { W } from "./timeline";

type V3 = [number, number, number];
const D2R = Math.PI / 180;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const vec = (v: THREE.Vector3): V3 => [v.x, v.y, v.z];
const exprSeq = (f: number, seq: [number, ExprName][]) => {
  let i = 0; while (i + 1 < seq.length && f >= seq[i + 1][0]) i++;
  const near = seq.slice(1).find(([k]) => Math.abs(f - k) < 3);
  return { expr: seq[i][1], blink: near ? 1 - Math.abs(f - near[0]) / 3 : undefined };
};

// ================================================================ A1a's camera rule (shotsA.tsx PH_VIEW) and light
const PH_C = new THREE.Vector3(...PORTHOLE.center);
const phN = (beta: number) => new THREE.Vector3(...PORTHOLE.normal).normalize().applyAxisAngle(new THREE.Vector3(0, 0, 1), -beta * D2R);
const PH_VIEW = (d: number, beta: number, lift: number, side = 0) => {
  const n = phN(beta), u = new THREE.Vector3(-n.y, n.x, 0);
  const pos = PH_C.clone().addScaledVector(n, d).add(new THREE.Vector3(0, 0, side));
  const look = PH_C.clone().addScaledVector(u, lift).add(new THREE.Vector3(0, 0, side * 0.2));
  return { pos: vec(pos), look: vec(look) };
};
const A1A_SUN: V3 = [-0.35, 0.55, -0.76];

// ================================================================ you at the porthole (A1a's posture: bent over to the glass)
const BASE: V3 = [0, -0.86, 0];                         // the <You> inside its group: pelvis at the group origin
const IN_PELVIS: V3 = [PORTHOLE.center[0] - 0.76, PORTHOLE.center[1] + 0.0, PORTHOLE.center[2] + 0.02];   // = shotsA IN_PELVIS
const D2 = W.spit2 - 8;                                  // 2428
const WAKE = W.last + 12;                                // eyes open (on a blink)
const OUT0 = D2 + 3, OUT1 = D2 + 12;                     // the tongue comes out
const TOUCH0 = W.spit2 - 1, TOUCH1 = W.spit2 + 8;        // the finger comes up and touches the tip
type Hero = { P: V3; eul: THREE.Euler; props: { spec: typeof HERO; pose: PoseInput; t: number; position: V3; rotationY: number; look: [number, number, number]; reachR?: IK }; expr: ExprName; blink?: number; out: number };
function hero(f: number): Hero {
  const t = f / 30;
  const awake = ss(WAKE, WAKE + 14, f);
  const lean = lerp(66, 64, awake) * D2R;
  const P: V3 = [IN_PELVIS[0] + 0.012 * Math.sin(t * 0.8), IN_PELVIS[1] + 0.012 * Math.sin(t * 0.6 + 1), IN_PELVIS[2] + 0.015 * Math.sin(t * 0.5 + 2)];
  const eul = new THREE.Euler(lean, 90 * D2R, 0.03 * Math.sin(t * 0.7), "YXZ");
  const pose: PoseInput = [{ pose: "limpFloat", t }, { pose: "float", t, w: 0.6 + 0.4 * awake }];
  // head: hanging (limp) -> up at the glass (awake) -> a little down, at the tongue (D11d2)
  const look: [number, number, number] = f < D2 ? [lerp(0, 4, awake), lerp(24, 30, awake), lerp(0, -2, awake)] : [2, 32, 0];
  const ex = exprSeq(f, [[0, "limp"], [WAKE, "groggy"], [OUT0 - 1, "tongue"]]);
  const out = ss(OUT0, OUT1, f);
  const props: Hero["props"] = { spec: HERO, pose, t, position: BASE, rotationY: 0, look };
  const lift = ss(TOUCH0, TOUCH1, f);
  if (lift > 0) {
    // the fingertip touches the tongue tip from your right side (it never plugs the mouth)
    const tip = tongueTip(props, 1);
    const right = youPoint(props, "head", [-1, 0, 0]).sub(youPoint(props, "head", [0, 0, 0])).normalize();
    const down = youPoint(props, "head", [0, -1, 0]).sub(youPoint(props, "head", [0, 0, 0])).normalize();
    const goal = tip.clone().addScaledVector(right, 0.024).addScaledVector(down, -0.012);
    const rot: V3 = [-10, 0, 55];
    const FINGER: V3 = [0, -0.1, 0.02];
    const toP = (w: THREE.Vector3): V3 => [w.x - BASE[0], w.y - BASE[1], w.z - BASE[2]];
    let wrist = goal.clone().addScaledVector(right, 0.09).addScaledVector(down, 0.03);
    for (let i = 0; i < 4; i++) {
      const tipNow = youPoint({ ...props, reachR: { hand: toP(wrist), pole: [-0.9, -0.9, 0.4], rot } }, "haR", FINGER);
      wrist = wrist.add(goal.clone().sub(tipNow));
    }
    const rest = youPoint(props, "haR");
    props.reachR = { hand: toP(new THREE.Vector3(...lerp3(vec(rest), vec(wrist), lift))), pole: [-0.9, -0.9, 0.4], rot: [lerp(0, rot[0], lift), 0, lerp(0, rot[2], lift)] };
  }
  return { P, eul, props, ...ex, out };
}
/** group-local (the <You>'s parent) -> world */
const toWorld = (h: Hero, p: THREE.Vector3) => p.clone().applyEuler(h.eul).add(new THREE.Vector3(...h.P));
const heroHead = (f: number) => { const h = hero(f); return toWorld(h, youHead(h.props)); };

const HeroAtPorthole: React.FC<{ f: number }> = ({ f }) => {
  const h = hero(f);
  const top = h.out > 0.5 ? tongueTop(h.props, h.out) : null;
  return (
    <>
      <group position={h.P} rotation={h.eul}>
        <You seed={HERO_SEED} {...h.props} expr={h.expr} blink={h.blink} />
        <Tongue3D placed={h.props} out={h.out} />
      </group>
      {top ? (
        <TongueBubbles f={f} f0={W.spit2 + 2} f1={W.bubble + 6} anchor={vec(toWorld(h, top.pos))} out={vec(top.normal.clone().applyEuler(h.eul))}
          up={vec(top.axis.clone().applyEuler(h.eul))} spread={[0.01, 0.014]} size={1.6} max={12} seed={6} />
      ) : null}
    </>
  );
};

// ================================================================ the friend: his face beside yours at the glass
const FRIEND_EUL = new THREE.Euler(38 * D2R, 104 * D2R, 0, "YXZ");
const friendAt = (f: number) => {
  const t = f / 30;
  const n = phN(0);
  const want = heroHead(Math.min(f, D2 - 1)).addScaledVector(n, -0.3).add(new THREE.Vector3(0, 0.1, 0.24));
  const props = { spec: FRIEND_NO_HP, pose: { pose: "float" as const, t: t + 1.7 }, t, position: BASE, rotationY: 0, look: [-14, 26, 0] as [number, number, number] };
  const P = want.clone().sub(youHead(props).applyEuler(FRIEND_EUL));
  // his right hand on your near shoulder
  const h = hero(f);
  const sh = toWorld(h, youPoint(h.props, "spine", [0.15, 0.3, 0.02]));
  const loc = sh.clone().sub(P).applyEuler(new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromEuler(FRIEND_EUL).invert()));
  const reachR: IK = { hand: [loc.x - BASE[0], loc.y - BASE[1], loc.z - BASE[2]], pole: [-0.8, -0.2, -0.2], rot: [-30, 0, -20] };
  return { P: vec(P), props: { ...props, reachR }, ...exprSeq(f, [[0, "worried"], [WAKE + 8, "smile"]]) };
};
const FriendAtPorthole: React.FC<{ f: number }> = ({ f }) => {
  const fr = friendAt(f);
  return (
    <group position={fr.P} rotation={FRIEND_EUL}>
      <You seed={FRIEND_SEED} {...fr.props} expr={fr.expr} blink={fr.blink} />
    </group>
  );
};

const Scene: React.FC<{ f: number }> = ({ f }) => (
  <>
    <AirlockLights lamp="green" pulse={1} intensity={1.1} />
    <SpaceBackdrop stars={1} lights={{ shadows: false, sunDir: A1A_SUN, earthI: 1.4 }} />
    <Station hatch={0} airlockInterior lamp="green" />
    <HeroAtPorthole f={f} />
    <FriendAtPorthole f={f} />
  </>
);

/** D11d2: close on your face through the glass, from straight out of the porthole (a few degrees below its normal) */
const CLOSE = (() => {
  const h = heroHead(W.spit2 + 12), n = phN(6), u = new THREE.Vector3(-n.y, n.x, 0);
  const at = h.clone().addScaledVector(u, -0.06);
  return { p0: vec(at.clone().addScaledVector(n, 1.8)), p1: vec(at.clone().addScaledVector(n, 1.7)), at: vec(at) };
})();

const shot = (o: Partial<Shot> & Pick<Shot, "id" | "from" | "to" | "cam">): Shot => ({ look: "day", grade: SPACE_GRADE, ink: false, bloom: 0.7, scene: ({ f }) => <Scene f={f} />, ...o });
export const D11d = (a: number, end: number): Shot[] => [
  shot({
    id: "D11d1-wake", from: a, to: D2, fov: 18,
    cam: [
      { f: a, ...PH_VIEW(6.4, 21, 0.68, 0.2) },              // = A1a's first frame (shotsA.tsx)
      { f: a, dur: D2 - a, ...PH_VIEW(6.05, 21, 0.645, 0.19) },
    ],
    dof: { blur: 3, focus: () => vec(heroHead(a + 20)) },
  }),
  shot({
    id: "D11d2-tongue", from: D2, to: end, fov: 28,
    cam: [
      { f: D2, pos: CLOSE.p0, look: CLOSE.at },
      { f: D2, dur: end - D2, pos: CLOSE.p1, look: CLOSE.at },
    ],
    dof: { blur: 3, focus: CLOSE.at },
  }),
];
