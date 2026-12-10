// What If 06 "No Spacesuit": agent A's shots (videos/06-no-spacesuit/BUILD_BRIEF.md), tiling [SEG.s1, SEG.s4), hard cuts.
//  A1a [s1, hatchOpen)   inside the airlock: you float by the porthole looking out at the Earth (curious); at "space" the
//                        red lamp starts to pulse, you turn, uneasy; through the inner hatch's window the friend, back to you.
//  A1b [hatchOpen, s2)   outside, from the side: the outer hatch bursts open, the air blows out in a white frost cloud with
//                        a pen, a sticky note and the thermos, you tumble out, grab the yellow rail, the cord pays out.
//  A2  [s2, s3)          THE scale shot: close on your face (panic), one smooth pull-back until you are a tiny coral figure
//                        beside the huge station and its solar wings, the curve of the Earth below, black space above.
//  A3a [s3, A3_SPLIT)    close: holding the rail, cheeks puffed (holding the breath); at "expand" the chest swells, alarm at "tear".
//  A3b [A3_SPLIT, s4)    you blow it all out: a breath that freezes into a slow drifting cloud of glittering ice crystals.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { You, youHarness, youMouth, youHead } from "../../cast/You";
import type { ExprName } from "../../cast/face";
import type { PoseInput, IK } from "../../cast/rig";
import { SpaceBackdrop, SpaceSky, SPACE_GRADE } from "../../world/space/backdrop";
import { Station } from "../../world/space/station";
import { AirlockLights, Pen, StickyNote, Thermos } from "../../world/space/airlock";
import { AIR, HATCH, PORTHOLE, RAIL, WINCH } from "../../world/space/layout";
import { Particles, burstParticles, breathParticles } from "../../world/space/fxA";
import { HERO, HERO_SEED, SafetyCord } from "./cast";
import { SEG, W } from "./timeline";

type V3 = [number, number, number];
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const D2R = Math.PI / 180;
/** switch expression a -> b on a blink closed at frame `at` (never crossfade two different eye shapes) */
const swap = (f: number, at: number, a: ExprName, b: ExprName): { expr: ExprName; blink?: number } =>
  ({ expr: f < at ? a : b, blink: Math.abs(f - at) < 3 ? 1 - Math.abs(f - at) / 3 : undefined });
/** several swaps in a row: [[frame, expr], ...] (the first entry's frame is ignored) */
const exprSeq = (f: number, seq: [number, ExprName][]) => {
  for (let i = 1; i < seq.length; i++) if (Math.abs(f - seq[i][0]) < 3) return swap(f, seq[i][0], seq[i - 1][1], seq[i][1]);
  let cur = seq[0][1];
  for (let i = 1; i < seq.length; i++) if (f >= seq[i][0]) cur = seq[i][1];
  return { expr: cur };
};
/** world point -> person space of a <You position rotationY> */
const toPerson = (w: V3, pos: V3, rotY: number): V3 => {
  const v = new THREE.Vector3(w[0] - pos[0], w[1] - pos[1], w[2] - pos[2]).applyAxisAngle(new THREE.Vector3(0, 1, 0), -rotY * D2R);
  return [v.x, v.y, v.z];
};
const A1_SPLIT = W.hatchOpen;
/** a point in front of the porthole, d m out along its normal (+ a small lift / side offset) */
const PH_CAM = (d: number, up: number, side = 0.06): V3 => {
  const n = new THREE.Vector3(...PORTHOLE.normal).normalize();
  return [PORTHOLE.center[0] + n.x * d, PORTHOLE.center[1] + n.y * d + up, PORTHOLE.center[2] + n.z * d + side];
};          // 64
const A3_SPLIT = W.breatheOut - 13;    // 382

// ================================================================ the hero holding the rail (A1b end, A2, A3)
/** where you hang on: beside the airlock, near the hatch end, facing out (+z) a little toward +x, right hand on the rail */
const HOLD_POS: V3 = [5.86, -1.15, 5.02];
const HOLD_ROT = 5;
const RAIL_GRIP: V3 = [RAIL.b[0] + 0.02, RAIL.b[1] + 0.03, RAIL.b[2] - 0.38];
const holdReachR = (pos: V3, rot: number): IK => ({ hand: toPerson(RAIL_GRIP, pos, rot), pole: [-0.9, 0.6, -0.4], rot: [-60, 0, -80] });
/** the cord: from the harness D-ring, out over the hatch rim, into the airlock to the winch */
const cordFrom = (harness: THREE.Vector3, t: number, slack: number, out = 1) => (
  <SafetyCord from={harness} via={[[HATCH.cordExit[0] + 0.05 + 0.3 * out, HATCH.cordExit[1] - 0.05 * out, HATCH.cordExit[2] + 0.08 + 0.27 * out], HATCH.cordExit, [AIR.x + 0.25, -0.5, AIR.zOut - 0.4]]} to={[WINCH[0] + 0.12, WINCH[1] + 0.05, WINCH[2]]} slack={slack} bend={[0.2, -1, 0.4]} t={t} />
);

type HoldOpts = { f: number; expr: { expr: ExprName; blink?: number }; cheeks?: number; chest?: number; look?: [number, number, number?]; sway?: number };
const holdProps = (f: number, look?: [number, number, number?], sway = 1) => {
  const t = f / 30;
  const pos: V3 = [HOLD_POS[0] + 0.02 * sway * Math.sin(t * 0.7), HOLD_POS[1] + 0.025 * sway * Math.sin(t * 0.55 + 1), HOLD_POS[2] + 0.02 * sway * Math.sin(t * 0.45 + 2)];
  const rot = HOLD_ROT + 2 * sway * Math.sin(t * 0.4);
  return { pose: "float" as PoseInput, t, position: pos, rotationY: rot, reachR: holdReachR(pos, rot), look };
};
const HeroHold: React.FC<HoldOpts> = ({ f, expr, cheeks, chest, look, sway = 1 }) => {
  const props = holdProps(f, look, sway);
  const h = youHarness(props);
  return (
    <>
      <You spec={HERO} seed={HERO_SEED} {...props} {...expr} cheeks={cheeks} chest={chest} />
      {cordFrom(h, props.t, 0.55)}
    </>
  );
};

// ================================================================ A1a: inside the airlock
/** you float inside, bent over to the porthole (it is low on the +x wall, tilted to the Earth): pelvis IN_PELVIS, facing
 *  +x, body tilted far forward, head tipped back up to look out; at "space" the red lamp blinks, you pull back from the
 *  glass, alarmed, and turn your head toward the outer hatch. Seen from OUTSIDE, through the porthole. */
const IN_PELVIS: V3 = [PORTHOLE.center[0] - 0.86, PORTHOLE.center[1] - 0.06, PORTHOLE.center[2] + 0.02];
const pulseAt = (f: number) => (f < W.space ? 0 : 0.5 + 0.5 * Math.cos(((f - W.space) / 30) * Math.PI * 2 * 1.4 + Math.PI));
const inside = (f: number) => {
  const t = f / 30;
  const back = ss(W.space + 2, W.space + 16, f), turn = ss(W.spacesuit - 8, W.spacesuit + 4, f);
  const lean = lerp(66, 56, back) * D2R, rot = (90 - 6 * turn) * D2R;
  const P: V3 = [IN_PELVIS[0] - 0.07 * back + 0.015 * Math.sin(t * 0.8), IN_PELVIS[1] + 0.015 * Math.sin(t * 0.6 + 1), IN_PELVIS[2] + 0.02 * Math.sin(t * 0.5 + 2)];
  const eul = new THREE.Euler(lean, rot, 0.03 * Math.sin(t * 0.7), "YXZ");
  const look: [number, number, number] = [lerp(6, -38, turn), lerp(40, 34, back) - 4 * turn, lerp(-3, 4, turn)];
  const props = { pose: "float" as PoseInput, t, position: [0, -0.86, 0] as V3, rotationY: 0, look };
  return { P, eul, props };
};
const inHead = (f: number): V3 => {
  const { P, eul, props } = inside(f);
  const h = youHead(props).applyEuler(eul).add(new THREE.Vector3(...P));
  return [h.x, h.y, h.z];
};
const HeroInside: React.FC<{ f: number }> = ({ f }) => {
  const { P, eul, props } = inside(f);
  const expr = exprSeq(f, [[0, "wonder"], [W.space + 6, "scared"], [W.spacesuit - 4, "alarm"]]);
  return (
    <group position={P} rotation={eul}>
      <You spec={HERO} seed={HERO_SEED} {...props} {...expr} />
    </group>
  );
};
// ================================================================ A1b: out of the hatch
const OUT0 = A1_SPLIT;
/** pelvis path out of the hatch: inside -> out through the hatch (+z) drifting +x -> caught by the rail -> settles */
const outPelvis = (f: number): V3 => {
  const u = ss(OUT0 + 2, OUT0 + 34, f), v = ss(OUT0 + 26, OUT0 + 52, f);
  const a: V3 = [AIR.x + 0.05, -0.2, AIR.zEnd - 0.7], b: V3 = [AIR.x + 1.25, -0.1, AIR.zEnd + 0.55];
  const hold: V3 = [HOLD_POS[0], HOLD_POS[1] + 0.86, HOLD_POS[2]];
  return lerp3(lerp3(a, b, u), hold, v);
};
const outRot = (f: number): V3 => {
  const u = ss(OUT0 + 2, OUT0 + 30, f), v = ss(OUT0 + 28, OUT0 + 56, f);
  // tumbling: pitch forward / roll while flying, then back upright on the rail
  return [lerp(lerp(0, 38, u), 0, v) * D2R, lerp(lerp(-10, 30, u), HOLD_ROT, v) * D2R, lerp(lerp(0, -32, u), 0, v) * D2R];
};
const HeroOut: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const P = outPelvis(f), R = outRot(f);
  const grab = ss(OUT0 + 26, OUT0 + 36, f);
  const eul = new THREE.Euler(R[0], R[1], R[2], "YXZ");
  const G = new THREE.Matrix4().compose(new THREE.Vector3(...P), new THREE.Quaternion().setFromEuler(eul), new THREE.Vector3(1, 1, 1));
  const inv = G.clone().invert();
  const local = (w: V3): V3 => { const v = new THREE.Vector3(...w).applyMatrix4(inv); return [v.x, v.y + 0.86, v.z]; };
  const reach = local(RAIL_GRIP);
  const pose: PoseInput = [{ pose: "tumble", t }, { pose: "float", w: ss(OUT0 + 30, OUT0 + 56, f), t }];
  const props = { pose, t, position: [0, -0.86, 0] as V3, rotationY: 0 };
  const reachR: IK | undefined = grab > 0 ? { hand: lerp3([-0.5, 1.4, 0.3], reach, grab), pole: [-0.9, 0.6, -0.4], rot: [-60, 0, -80] } : undefined;
  const h = youHarness({ ...props, reachR }).applyMatrix4(G);
  const expr = exprSeq(f, [[OUT0, "alarm"], [OUT0 + 12, "scream"], [OUT0 + 40, "panic"]]);
  return (
    <>
      <group position={P} rotation={eul}>
        <You spec={HERO} seed={HERO_SEED} {...props} reachR={reachR} look={[0, -6]} {...expr} />
      </group>
      {cordFrom(h, t, lerp(0.12, 0.55, ss(OUT0 + 20, OUT0 + 60, f)), ss(OUT0 + 6, OUT0 + 30, f))}
    </>
  );
};
/** the things the air throws out with you: a pen, a sticky note, the thermos (smooth flights, slow spins) */
const Debris: React.FC<{ f: number }> = ({ f }) => {
  const t = Math.max(0, (f - OUT0) / 30);
  const fly = (v: V3, k: number, delay: number): V3 => { const tt = Math.max(0, t - delay), d = (1 - Math.exp(-k * tt)) / k; return [AIR.x + v[0] * d, v[1] * d, AIR.zEnd - 0.3 + v[2] * d]; };
  return (
    <>
      <Pen position={fly([1.7, 2.3, 2.6], 0.6, 0.05)} rotation={[t * 5.2, t * 2.1, 0.4 + t * 3.3]} />
      <StickyNote position={fly([-0.7, 2.1, 2.3], 0.8, 0.0)} rotation={[t * 2.4, 0.6 + t * 3.0, t * 1.2]} curl={0.35 + 0.15 * Math.sin(t * 4)} />
      <Thermos position={fly([2.3, -1.3, 1.9], 0.5, 0.12)} rotation={[0.4 + t * 1.6, t * 0.6, 0.9 + t * 0.9]} />
    </>
  );
};

// ================================================================ A2: the scale shot (one continuous pull-back)
const A2 = { a: SEG.s2, b: SEG.s3 };
const HEAD_HOLD = youHead({ pose: "float", t: 0, position: HOLD_POS, rotationY: HOLD_ROT });
/** one straight pull-back along a FIXED view direction (the Earth and the stars do not slide at all), with a sideways
 *  drift that grows with the distance, so you end at the left third, a little below the middle */
const A2_F = new THREE.Vector3(-0.45, -0.15, -0.88).normalize();         // from your front-left (+x), a little above, toward the station
const A2_R = new THREE.Vector3().crossVectors(A2_F, new THREE.Vector3(0, 1, 0)).normalize();
const A2_U = new THREE.Vector3().crossVectors(A2_R, A2_F).normalize();
const A2_D0 = 1.0, A2_D1 = 62, A2_TAN = Math.tan(22 * D2R);
/** accelerate, then glide (smootherstep on a slightly skewed time) */
const a2u = (f: number) => { const u = clamp01((f - A2.a - 3) / (A2.b - A2.a - 6)); const x = u ** 0.9; return x * x * x * (x * (6 * x - 15) + 10); };
const a2cam = (f: number) => {
  const e = a2u(f);
  const dist = A2_D0 * Math.exp(Math.log(A2_D1 / A2_D0) * e);
  const k = ss(0.25, 1, e);
  const sx = 0.12 * k * dist * A2_TAN * (9 / 16), sy = 0.12 * k * dist * A2_TAN;
  const h = new THREE.Vector3(HEAD_HOLD.x, HEAD_HOLD.y + 0.02, HEAD_HOLD.z);
  const pos = h.clone().addScaledVector(A2_F, -dist).addScaledVector(A2_R, sx).addScaledVector(A2_U, sy);
  const look = pos.clone().addScaledVector(A2_F, dist);
  return { pos: [pos.x, pos.y, pos.z] as V3, look: [look.x, look.y, look.z] as V3, focus: [h.x, h.y, h.z] as V3 };
};
/** A3: the same side as A2's start (your front-right), framed on the face; A3b swings more to the side for the breath */
const headOff = (o: V3): V3 => [HEAD_HOLD.x + o[0], HEAD_HOLD.y + o[1], HEAD_HOLD.z + o[2]];

// ================================================================ the shots
const spaceShot = (o: Partial<Shot> & Pick<Shot, "id" | "from" | "to" | "cam" | "scene">): Shot => ({ look: "day", grade: SPACE_GRADE, ink: false, bloom: 0.7, fov: 40, ...o });

export const shotsA = (): Shot[] => [
  // ---------------- A1a through the porthole (from outside)
  spaceShot({
    id: "A1a-porthole", from: SEG.s1, to: A1_SPLIT, fov: 40,
    cam: [
      { f: SEG.s1, pos: PH_CAM(2.4, -0.22, 0.1), look: PH_CAM(0, 0.3, 0.04) },
      { f: SEG.s1, dur: A1_SPLIT - SEG.s1, pos: PH_CAM(2.05, -0.18, 0.08), look: PH_CAM(0, 0.26, 0.03) },
    ],
    dof: { blur: 4, focus: (f: number) => inHead(f) },
    scene: ({ f }) => (
      <>
        <SpaceBackdrop shadowTarget={PORTHOLE.center} shadowSize={4} />
        <AirlockLights lamp="red" pulse={pulseAt(f)} alarm={f >= W.space ? 1 : 0} intensity={0.9} />
        <Station hatch={0} airlockInterior lamp="red" pulse={pulseAt(f)} />
        <HeroInside f={f} />
      </>
    ),
  }),
  // ---------------- A1b out of the hatch (side view)
  spaceShot({
    id: "A1b-blowout", from: A1_SPLIT, to: SEG.s2, fov: 46,
    cam: [
      { f: A1_SPLIT, pos: [AIR.x + 3.1, 1.0, 12.4], look: [AIR.x + 1.0, -0.3, 5.4] },
      { f: A1_SPLIT, dur: SEG.s2 - A1_SPLIT, pos: [AIR.x + 3.0, 0.9, 12.0], look: [AIR.x + 1.05, -0.3, 5.4] },
    ],
    dof: { blur: 2, focus: [AIR.x + 1.3, 0, 5.6] },
    scene: ({ f }) => {
      const tb = (f - A1_SPLIT) / 30;
      const hatch = ss(A1_SPLIT - 3, A1_SPLIT + 6, f) * 0.94 + 0.06 * ss(A1_SPLIT + 6, A1_SPLIT + 20, f);
      return (
        <>
          <SpaceBackdrop shadowTarget={[AIR.x + 1, 0, 5.5]} shadowSize={5} />
          <Station hatch={hatch} lamp="red" />
          <HeroOut f={f} />
          <Debris f={f} />
          <Particles items={burstParticles([AIR.x, 0, AIR.zEnd - 0.1], [0.25, 0.05, 1], tb, 80)} />
        </>
      );
    },
  }),
  // ---------------- A2 the scale shot
  spaceShot({
    id: "A2-scale", from: A2.a, to: A2.b, fov: 44,
    cam: [{ f: A2.a, pos: (f: number) => a2cam(f).pos, look: (f: number) => a2cam(f).look }],
    dof: { blur: (f: number) => 9 * (1 - ss(A2.a, A2.a + 45, f)), focus: (f: number) => a2cam(f).focus },
    scene: ({ f }) => {
      const expr = exprSeq(f, [[A2.a, "panic"], [W.noAir + 2, "alarm"], [W.fifteen + 4, "panic"]]);
      const look: [number, number, number] = [-18 + 24 * ss(A2.a + 10, A2.a + 50, f) - 10 * ss(W.fifteen, W.fifteen + 20, f), -6 - 12 * ss(W.noAir, W.noAir + 20, f), 0];
      const close = f < A2.a + 50;
      return (
        <>
          <SpaceBackdrop shadowTarget={close ? [HOLD_POS[0], 0, HOLD_POS[2]] : [8, 2, 0]} shadowSize={close ? 5 : 50} />
          <Station hatch={0.94} lamp="red" />
          <HeroHold f={f} expr={expr} look={look} />
        </>
      );
    },
  }),
  // ---------------- A3a holding the breath
  spaceShot({
    id: "A3a-hold", from: SEG.s3, to: A3_SPLIT, fov: 38,
    cam: [
      { f: SEG.s3, pos: headOff([-0.62, 0.12, 1.22]), look: headOff([0, -0.13, 0]) },
      { f: SEG.s3, dur: A3_SPLIT - SEG.s3, pos: headOff([-0.55, 0.1, 1.05]), look: headOff([0, -0.12, 0]) },
    ],
    dof: { blur: 10, focus: [HEAD_HOLD.x, HEAD_HOLD.y, HEAD_HOLD.z] },
    scene: ({ f }) => {
      const cheeks = ss(W.hold - 2, W.hold + 8, f) * (1 + 0.15 * ss(W.expand, W.expand + 20, f));
      const chest = ss(W.expand, W.expand + 18, f);
      const expr = exprSeq(f, [[SEG.s3, "panic"], [W.hold + 1, "holdPanic"], [W.tear, "holdStrain"]]);
      return (
        <>
          <SpaceBackdrop shadowTarget={[HOLD_POS[0], 0, HOLD_POS[2]]} shadowSize={4} />
          <Station hatch={0.94} lamp="red" />
          <HeroHold f={f} expr={expr} cheeks={cheeks} chest={chest} look={[-8, -4 - 8 * ss(W.expand, W.expand + 14, f), 0]} />
        </>
      );
    },
  }),
  // ---------------- A3b blowing out
  spaceShot({
    id: "A3b-blow", from: A3_SPLIT, to: SEG.s4, fov: 40,
    cam: [
      { f: A3_SPLIT, pos: headOff([1.12, -0.52, 0.74]), look: headOff([-0.03, 0.1, 0.05]) },
      { f: A3_SPLIT, dur: SEG.s4 - A3_SPLIT, pos: headOff([1.18, -0.55, 0.8]), look: headOff([-0.04, 0.12, 0.06]) },
    ],
    dof: { blur: 8, focus: [HEAD_HOLD.x, HEAD_HOLD.y, HEAD_HOLD.z + 0.2] },
    scene: ({ f }) => {
      const t0 = W.breatheOut - 2;
      const cheeks = 1.1 * (1 - ss(t0, t0 + 8, f));
      const chest = 1 - ss(t0, t0 + 24, f);
      const expr = exprSeq(f, [[A3_SPLIT, "holdStrain"], [t0 - 1, "blowOut"], [W.everything + 8, "panic"]]);
      const look: [number, number, number] = [24, 2 + 18 * ss(W.breatheOut - 12, W.breatheOut - 2, f), 0];
      const m = youMouth(holdProps(f, look));
      const br = breathParticles([m.pos.x, m.pos.y, m.pos.z], [m.dir.x, m.dir.y + 0.22, m.dir.z], (f - t0) / 30, 1.0);
      return (
        <>
          <SpaceBackdrop shadowTarget={[HOLD_POS[0], 0, HOLD_POS[2]]} shadowSize={4} />
          <Station hatch={0.94} lamp="red" />
          <HeroHold f={f} expr={expr} cheeks={cheeks} chest={chest} look={look} />
          <Particles items={br.puff} order={6} />
          <Particles items={br.ice} kind="spark" order={7} />
        </>
      );
    },
  }),
];
/** frames of agent A's key sound events */
export const A_EVENTS = { alarmOn: W.space, hatchOpen: W.hatchOpen, grabRail: W.hatchOpen + 30, holdBreath: W.hold, chestSwell: W.expand, tear: W.tear, blowOut: W.breatheOut - 2 };
