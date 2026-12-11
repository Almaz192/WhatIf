// What If 06 "No Spacesuit": agent C's shots (videos/06-no-spacesuit/BUILD_BRIEF.md) - blackout, ninety seconds, rescue.
// Everything is placed in agent A's world frame (world/space/layout.ts: the airlock along z at x = 4, the yellow rail at
// x = 5.36, the lab window at (5.95, 0.2, 2.1), +y = away from the Earth).
// Frames follow voice v2 (all splits derived from SEG / W in timeline.ts):
//  C8a  [SEG.s8, "everything")   "After about ten seconds, your brain runs out of oxygen."  close, 3/4 front: eyelids heavy, face slackens,
//                          the hand on the yellow rail loosens, slides along it and slips off.
//  C8b  ["everything", SEG.s9)   "Everything goes grey... and then dark."  wider: limp drift; grey, a vignette, full black just after "dark".
//  C9a  [SEG.s9, "and"+"if someone")  "But your heart keeps beating"  from black: calm face, eyes closed, brought up by the heartbeat.
//  C9b  [.., SEG.s11)      "...if someone pulls you in..."  from outside, tight on the lab window: the friend takes off his headphones, turns,
//                          sees you, pushes off; one pull-back reveals you limp.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { You } from "../../cast/You";
import type { PoseInput } from "../../cast/rig";
import { SEG, W, T } from "./timeline";
import { Body, V3, Xf, bodyMat, bodyMats, bodyDir, bodyPoint, ringPoint, exprSeq, keys, keys3, lerp, lerp3, ss, toBody, hash } from "./shotsC_kit";
import {
  SpaceBackdrop, SpaceSky, SPACE_GRADE, Station, railAt, WINDOW, WINCH_OUT, Airlock, AirlockLights, WINCH, WINCH_BUTTON, VENTS, PORTHOLE,
  LooseHeadphones, HERO, FRIEND, FRIEND_NO_HP, HERO_SEED, FRIEND_SEED, SafetyCord, AIR,
} from "./shotsC_world";
import { blackoutGrade, blackoutAt, wakeGrade } from "../../world/space/fxCgrade";

// splits (all derived from the voice, v2): C8a|C8b at "everything", C9a|C9b at "and (if someone)", C10a|C10b 32 frames in, C10b|C10c 5 frames before "air"
const B8 = T.at("everything#2"), B9 = W.someone - 4;
const BLK = blackoutAt(W.dark, B8);
const WAKEK = { f0: SEG.s9, beat0: W.heart, period: 19, f1: B9 };
/** a frame of the v1 C8a (1107..1210) mapped onto the v2 C8a [s8, B8) */
const m8 = (old: number) => SEG.s8 + ((old - 1107) * (B8 - SEG.s8)) / 103;
const sec = (f: number) => f / 30;

type BodyState = {
  xf: Xf; pose: PoseInput; look?: [number, number, number?]; expr?: ReturnType<typeof exprSeq>; spec?: typeof HERO;
  reachL?: { hand: V3; pole?: V3 }; reachR?: { hand: V3; pole?: V3 };
};
const argsOf = (s: BodyState, f: number) => ({ pose: s.pose, t: sec(f), look: s.look, reachL: s.reachL, reachR: s.reachR, spec: s.spec ?? HERO });
const limpStack = (w: number): PoseInput => ["float", { pose: "limpFloat", w }];

// ================================================================ the hero outside (C8a, C8b, C9a, C9b)
const P8: V3 = [5.95, -0.36, 3.3];                // pelvis while he holds the rail
const GRIP: V3 = railAt(0.2);                       // where the hand holds the yellow rail
const hero8a = (f: number): BodyState => {
  const t = sec(f), k = (f - SEG.s8) / (B8 - SEG.s8);
  const xf: Xf = { pos: [P8[0] + 0.03 * k, P8[1] + 0.012 * Math.sin(t * 1.1), P8[2]], rot: [lerp(2, 5, k), lerp(-36, -30, k), lerp(8, 12, k)] };
  const g: V3 = [GRIP[0], GRIP[1], P8[2] + 0.08];
  const r = keys3(f, [[m8(1107), g], [m8(1138), g], [m8(1160), [g[0], g[1], g[2] + 0.4]], [m8(1174), [g[0] + 0.1, g[1] - 0.1, g[2] + 0.47]], [m8(1209), [g[0] + 0.2, g[1] - 0.45, g[2] + 0.4]]]);
  const droop = ss(m8(1150), m8(1200), f);
  return {
    xf, pose: "float", reachR: { hand: toBody(xf, r), pole: [-0.5, 0.5, -0.4] },
    look: [lerp(14, 6, droop), lerp(2, -16, droop), lerp(0, 3, droop)],
    expr: exprSeq(f, [[SEG.s8, "worried"], [m8(1136), "groggy"], [m8(1182), "limp"]]),
  };
};
const hero8b = (f: number): BodyState => {
  const t = sec(f), k = (f - B8) / (SEG.s9 - B8);
  const xf: Xf = { pos: [lerp(P8[0] + 0.1, 6.35, k), lerp(-0.36, -0.2, k) + 0.02 * Math.sin(t * 0.7), lerp(P8[2], 3.4, k)], rot: [lerp(6, -14, k), lerp(-30, -8, k), lerp(10, 18, k)] };
  return { xf, pose: limpStack(ss(B8 - 20, B8 + 25, f)), look: [8, -12, 10], expr: { expr: "limp" } };
};
const hero9a = (f: number): BodyState => {
  const t = sec(f), k = (f - SEG.s9) / (B9 - SEG.s9);
  const xf: Xf = { pos: [lerp(6.35, 6.38, k), -0.2 + 0.01 * Math.sin(t), 3.4], rot: [-8, lerp(-18, -14, k), lerp(8, 6, k)] };
  return { xf, pose: "limpFloat", look: [6, 24, 6], expr: { expr: "limp" } };
};
/** C9b: floating limp beside the window, facing the camera (+z) with a slow drift */
const heroOut = (f: number): BodyState => {
  const t = sec(f), k = (f - B9) / (SEG.s11 - B9);
  const xf: Xf = { pos: [6.44 + 0.03 * k, -0.2 + 0.03 * Math.sin(t * 0.6), 3.0], rot: [-6 + 4 * Math.sin(t * 0.5), lerp(-8, -2, k), 8] };
  return { xf, pose: "limpFloat", look: [4, -6, 6], expr: { expr: "limp" } };
};

/** a cord from the hero's harness ring around the hatch rim to the winch exit (outside shots); never through the hull */
const HeroCord: React.FC<{ s: BodyState; f: number; slack: number; bend?: V3 }> = ({ s, f, slack, bend }) => (
  <SafetyCord from={ringPoint(s.xf, argsOf(s, f))} to={WINCH_OUT} via={[[5.2, -0.3, 6.0]]} slack={slack} bend={bend ?? [0.5, 0.3, 1]} t={sec(f)} />
);
const HeroBody: React.FC<{ s: BodyState; f: number }> = ({ s, f }) => (
  <Body xf={s.xf} spec={HERO} seed={HERO_SEED} pose={s.pose} t={sec(f)} look={s.look} reachL={s.reachL} reachR={s.reachR} {...(s.expr ?? { expr: "neutral" })} />
);

const OutsideScene: React.FC<{ s: BodyState; f: number; slack: number; target: V3 }> = ({ s, f, slack, target }) => (
  <>
    <SpaceBackdrop shadowTarget={target} shadowSize={6} />
    <Station hatch={1} interior />
    <HeroBody s={s} f={f} />
    <HeroCord s={s} f={f} slack={slack} />
  </>
);

// ================================================================ the friend in the lab (C9b)
const SM = W.someone;
const FR = { t0: SM + 1, off: SM + 10, turn0: SM + 13, turn1: SM + 31, push0: SM + 67 };
const FP: V3 = [WINDOW.center[0], -0.44, 0.8];     // pelvis: the head right behind the window, centred in the hole
const friend9b = (f: number): BodyState => {
  const t = sec(f), turn = ss(FR.turn0, FR.turn1, f), push = ss(FR.push0, FR.push0 + 12, f);
  const d = Math.max(0, f - FR.push0 - 6);
  const noHp = f >= FR.off;
  const xf: Xf = { pos: [FP[0] - 0.05 * d, FP[1] + 0.02 * Math.sin(t * 0.9), FP[2]], rot: [lerp(0, 18, push), lerp(88, 8, turn) + lerp(0, 80, push), 0] };
  const pose: PoseInput = "floatType";
  const up = ss(FR.t0, FR.t0 + 8, f) * (1 - ss(FR.off + 3, FR.off + 16, f));
  const base = { pose, t, spec: FRIEND };
  const earL = bodyPoint(xf, base, "head", [0.2, 0.2, 0.02]), earR = bodyPoint(xf, base, "head", [-0.2, 0.2, 0.02]);
  return {
    xf, pose, spec: noHp ? FRIEND_NO_HP : FRIEND,
    reachL: up > 0.01 ? { hand: toBody(xf, lerp3(bodyPoint(xf, base, "haL", [0, -0.08, 0]), earL, up)), pole: [0.7, 0.9, -0.2] } : undefined,
    reachR: up > 0.01 ? { hand: toBody(xf, lerp3(bodyPoint(xf, base, "haR", [0, -0.08, 0]), earR, up)), pole: [-0.7, 0.9, -0.2] } : undefined,
    expr: exprSeq(f, [[B9, "neutral"], [SM + 17, "curious"], [SM + 27, "shock"], [SM + 47, "scared"], [FR.push0 - 4, "determined"]]),
  };
};
/** the loose headphones: from the head at the moment they come off, lifted a little, then drifting off with a slow tumble */
const HeadphonesLoose: React.FC<{ f: number }> = ({ f }) => {
  if (f < FR.off) return null;
  const s = friend9b(FR.off - 1);
  const m0 = bodyMat(s.xf, argsOf({ ...s, spec: FRIEND }, FR.off - 1), "head");
  const dt = f - FR.off;
  const p = new THREE.Vector3().setFromMatrixPosition(m0), q = new THREE.Quaternion().setFromRotationMatrix(m0);
  p.add(new THREE.Vector3(-0.004 * dt, 0.12 * ss(0, 16, dt) + 0.002 * dt, -0.008 * dt));
  const e = new THREE.Euler().setFromQuaternion(q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.02 * dt, 0.014 * dt, 0.026 * dt))));
  return <LooseHeadphones position={[p.x, p.y, p.z]} rotation={[e.x, e.y, e.z]} />;
};
const ModuleWindowScene: React.FC<{ f: number }> = ({ f }) => {
  const fr = friend9b(f), ho = heroOut(f);
  return (
    <>
      <SpaceBackdrop shadowTarget={[6.2, 0.2, 2.5]} shadowSize={6} />
      <Station hatch={1} interior />
      <pointLight position={[WINDOW.center[0], 0.7, 0.6]} color="#f3f6ff" intensity={3.2} distance={4} decay={2} />
      <HeroBody s={ho} f={f} />
      <HeroCord s={ho} f={f} slack={0.55} />
      <Body xf={fr.xf} spec={fr.spec ?? FRIEND} seed={FRIEND_SEED} pose={fr.pose} t={sec(f)} look={fr.look} reachL={fr.reachL} reachR={fr.reachR} {...(fr.expr ?? { expr: "neutral" })} />
      <HeadphonesLoose f={f} />
    </>
  );
};

/** C9b camera: tight on the window, then ONE long exponential pull-back (constant zoom rate, eased ends) so the hull never races (<= ~10 px/frame) */
const C9B_A = { pos: [6.02, 0.2, 3.9] as V3, look: [6.02, 0.2, 0.9] as V3 }, C9B_B = { pos: [6.02, 0.2, 6.7] as V3, look: [6.02, 0.2, 3.0] as V3 };
const c9b = (f: number) => {
  const u = ss(W.someone + 20, SEG.s11, f), z0 = C9B_A.pos[2] - WINDOW.center[2], z1 = C9B_B.pos[2] - WINDOW.center[2];
  const z = WINDOW.center[2] + z0 * Math.exp(Math.log(z1 / z0) * u);
  return { pos: [lerp(C9B_A.pos[0], C9B_B.pos[0], u), lerp(C9B_A.pos[1], C9B_B.pos[1], u), z] as V3, look: lerp3(C9B_A.look, C9B_B.look, u) };
};

// ================================================================ shots
const head0 = (s: BodyState): V3 => bodyPoint(s.xf, argsOf(s, 0), "head", [0, 0.18, 0]);
const base = { look: "day" as const, ink: false, bloom: 0.5 };

export const shotsC = (): Shot[] => {
  const h8a = head0(hero8a(SEG.s8)), h9a = head0(hero9a(SEG.s9));
  return [
    {
      ...base, id: "C8a-slip", from: SEG.s8, to: B8, grade: SPACE_GRADE, fov: 40,
      cam: [{ f: SEG.s8, pos: [h8a[0] + 0.45, h8a[1] + 0.12, 6.0], look: [h8a[0] - 0.12, h8a[1] - 0.14, 3.3], push: 0.06 }],
      dof: { blur: 5, focus: h8a },
      scene: ({ f }) => <OutsideScene s={hero8a(f)} f={f} slack={0.5} target={h8a} />,
    },
    {
      ...base, id: "C8b-grey", from: B8, to: SEG.s9, fov: 40,
      grade: (f) => blackoutGrade(f, SPACE_GRADE, BLK),
      cam: [{ f: B8, pos: [6.5, 0.45, 8.5], look: [6.1, -0.15, 3.5] }, { f: B8, dur: SEG.s9 - B8, pos: [6.6, 0.4, 7.8], look: [6.2, -0.15, 3.5] }],
      dof: { blur: 3, focus: [6.2, -0.2, 3.4] },
      scene: ({ f }) => <OutsideScene s={hero8b(f)} f={f} slack={0.45} target={[6.2, -0.2, 3.4]} />,
    },
    {
      ...base, id: "C9a-heart", from: SEG.s9, to: B9, fov: 34,
      grade: (f) => wakeGrade(f, SPACE_GRADE, WAKEK),
      cam: [{ f: SEG.s9, pos: [h9a[0] + 0.45, h9a[1] + 0.08, 5.6], look: [h9a[0] - 0.05, h9a[1] - 0.12, 3.4], push: 0.05 }],
      dof: { blur: 5, focus: h9a },
      scene: ({ f }) => <OutsideScene s={hero9a(f)} f={f} slack={0.6} target={h9a} />,
    },
    {
      ...base, id: "C9b-window", from: B9, to: SEG.s11, grade: SPACE_GRADE, fov: 30,
      cam: [{ f: B9, pos: (f) => c9b(f).pos, look: (f) => c9b(f).look }],
      dof: { blur: 2, focus: [5.95, 0.2, 1.0] },
      scene: ({ f }) => <ModuleWindowScene f={f} />,
    },
  ];
};
