// What If 06 "No Spacesuit": agent C's shots (videos/06-no-spacesuit/BUILD_BRIEF.md) - blackout, ninety seconds, rescue.
// Everything is placed in agent A's world frame (world/space/layout.ts: the airlock along z at x = 4, the yellow rail at
// x = 5.36, the lab window at (5.95, 0.2, 2.1), +y = away from the Earth).
//  C8a  [SEG.s8, 1210)   "After about ten seconds, your brain runs out of oxygen."  close, 3/4 front: the eyelids get heavy, the
//                        face slackens, the hand on the yellow rail loosens, slides along it and slips off.
//  C8b  [1210, SEG.s9)   "Everything goes grey... and then dark."  wider: you drift limp, the cord slack; the picture drains to
//                        grey, a vignette closes to full black at "dark" (1264); black until the cut.
//  C9a  [SEG.s9, 1340)   "But your heart keeps beating"  from black: your calm face, eyes closed, brought up by the heartbeat.
//  C9b  [1340, SEG.s10)  "...if someone pulls you in..."  from outside: you float limp in front of the lab window, behind the glass
//                        the friend takes off his headphones, turns, sees you, pushes off toward the airlock.
//  C10a [SEG.s10, 1496)  "Your friend pulls you back"  inside the airlock, toward the winch: the friend hits the button, the cord tightens.
//  C10b [1496, 1568)     "...by your safety cord, shuts the hatch"  toward the open outer hatch: your limp body slides in, the friend
//                        takes you, the hatch swings shut.
//  C10c [1568, SEG.s11)  "and the air rushes back in"  toward the inner hatch: the lamp is green, a white mist bursts from the vents,
//                        frost on the porthole; the friend holds you.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import type { PoseInput } from "../../cast/rig";
import { SEG, W } from "./timeline";
import { Body, V3, Xf, bodyMat, bodyPoint, ringPoint, exprSeq, keys, keys3, lerp, lerp3, ss, toBody } from "./shotsC_kit";
import {
  SpaceBackdrop, SpaceSky, SPACE_GRADE, Station, railAt, WINDOW, WINCH_OUT, Airlock, AirlockLights, WINCH, WINCH_BUTTON, VENTS, PORTHOLE,
  LooseHeadphones, HERO, FRIEND, FRIEND_NO_HP, HERO_SEED, FRIEND_SEED, SafetyCord, AIR,
} from "./shotsC_world";
import { blackoutGrade, wakeGrade } from "../../world/space/fxCgrade";
import { AirMist } from "../../world/space/fxCmist";
import { PortholeFrost } from "../../world/space/fxCfrost";
import { HatchDoor } from "../../world/space/fxCdoor";

const B8 = 1210, B9 = 1340, C10B = 1496, C10C = 1568;      // splits: C8a|C8b, C9a|C9b, C10a|C10b|C10c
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
  const r = keys3(f, [[1107, g], [1138, g], [1160, [g[0], g[1], g[2] + 0.4]], [1174, [g[0] + 0.1, g[1] - 0.1, g[2] + 0.47]], [1209, [g[0] + 0.2, g[1] - 0.45, g[2] + 0.4]]]);
  const droop = ss(1150, 1200, f);
  return {
    xf, pose: "float", reachR: { hand: toBody(xf, r), pole: [-0.5, 0.5, -0.4] },
    look: [lerp(14, 6, droop), lerp(2, -16, droop), lerp(0, 3, droop)],
    expr: exprSeq(f, [[1107, "worried"], [1136, "groggy"], [1182, "limp"]]),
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
  const t = sec(f), k = (f - B9) / (SEG.s10 - B9);
  const xf: Xf = { pos: [6.62 + 0.04 * k, -0.2 + 0.03 * Math.sin(t * 0.6), 3.0], rot: [-6 + 4 * Math.sin(t * 0.5), lerp(-8, -2, k), 8] };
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
const FR = { t0: 1346, off: 1355, turn0: 1358, turn1: 1376, push0: 1412 };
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
    expr: exprSeq(f, [[B9, "neutral"], [1362, "curious"], [1372, "shock"], [1392, "scared"], [FR.push0 - 4, "determined"]]),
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

// ================================================================ the airlock (C10)
const reel = (f: number) => keys(f, [[SEG.s10, 7.5], [C10B, 6.6], [1522, 5.6], [1566, 4.85]]);   // pelvis z of the limp body (m)
const heroPull = (f: number): BodyState => {
  const t = sec(f);
  if (f >= C10C) {   // C10c (the reverse angle): in the friend's arms near the inner hatch, facing the camera (+z), limp
    const xf: Xf = { pos: [4.32 + 0.015 * (f - C10C) / 44, -0.12 + 0.015 * Math.sin(t * 0.8), 3.6], rot: [-8, 6, 5] };
    return { xf, pose: "limpFloat", look: [-4, 10, 8], expr: { expr: "limp" } };
  }
  const z = reel(f), settle = ss(1540, 1566, f);
  const xf: Xf = { pos: [lerp(4.05, 4.0, settle), lerp(-0.04, -0.1, settle) + 0.02 * Math.sin(t * 0.8), z], rot: [lerp(-26, -10, settle), lerp(172, 186, settle), lerp(6, -4, settle)] };
  return { xf, pose: "limpFloat", look: [0, 4, 8], expr: { expr: "limp" } };
};
const friend10 = (f: number): BodyState => {
  const t = sec(f);
  const hold = ss(1526, 1560, f);
  const press = ss(SEG.s10 + 8, SEG.s10 + 18, f) * (1 - ss(SEG.s10 + 22, SEG.s10 + 32, f));
  const p0: V3 = [3.5, -0.1, 2.78], p1: V3 = [3.55, -0.12, 4.4];
  let pp = lerp3(p0, p1, hold), rot: V3 = [lerp(4, 6, hold), lerp(-60, 170, hold), lerp(-4, 3, hold)];
  if (f >= C10C) { pp = [4.84, -0.14, 3.25 + 0.01 * (f - C10C) / 44]; rot = [4, 4, 3]; }   // behind the hero, facing the camera
  const xf: Xf = { pos: [pp[0], pp[1] + 0.015 * Math.sin(t * 0.8), pp[2]], rot };
  const base = { pose: "float" as PoseInput, t, spec: FRIEND_NO_HP };
  const hero = heroPull(f);
  const ha = argsOf(hero, f);
  const shL = bodyPoint(hero.xf, ha, "spine", [0.2, 0.3, 0.05]), shR = bodyPoint(hero.xf, ha, "spine", [-0.2, 0.3, 0.05]);
  const chL = bodyPoint(hero.xf, ha, "spine", [0.16, 0.12, 0.1]), chR = bodyPoint(hero.xf, ha, "spine", [-0.16, 0.12, 0.1]);
  const rest = (b: "haL" | "haR") => bodyPoint(xf, base, b, [0, -0.08, 0]);
  const cradle = f >= C10C ? 1 : hold;
  const gL = f >= C10C ? chL : shL, gR = f >= C10C ? chR : shR;
  const pr = lerp3(rest("haR"), WINCH_BUTTON, press);
  return {
    xf, pose: "float", spec: FRIEND_NO_HP, look: [f >= C10C ? 0 : lerp(-8, 0, hold), 0, 0],
    reachR: press > 0.02 ? { hand: toBody(xf, pr), pole: [-0.9, 0.6, 0.3] } : cradle > 0.02 ? { hand: toBody(xf, lerp3(rest("haR"), gR, cradle)), pole: [-0.8, 0.2, 0.3] } : undefined,
    reachL: cradle > 0.02 ? { hand: toBody(xf, lerp3(rest("haL"), gL, cradle)), pole: [0.8, 0.2, 0.3] } : undefined,
    expr: exprSeq(f, [[SEG.s10, "worried"], [SEG.s10 + 14, "strain"], [1530, "determined"], [1578, "worried"], [1588, "relieved"]]),
  };
};
const hatchAt = (f: number) => (f < 1536 ? 1 : 1 - ss(1536, 1553, f) ** 1.4);
const lampAt = (f: number): "red" | "green" => (f >= 1566 ? "green" : "red");
const pulseAt = (f: number) => (f >= 1566 ? 1 : 0.6 + 0.4 * (0.5 + 0.5 * Math.sin(sec(f) * 7.5)));
const AirlockScene: React.FC<{ f: number }> = ({ f }) => {
  const hero = heroPull(f), fr = friend10(f);
  const ring = ringPoint(hero.xf, argsOf(hero, f));
  const outside = ring[2] > AIR.zOut + 0.1;
  const winchTurn = keys(f, [[SEG.s10 + 12, 0], [1566, -14]]);
  const slack = outside ? 0.02 : 0.28 * ss(1540, 1566, f);
  return (
    <>
      <SpaceSky />
      <AirlockLights lamp={lampAt(f)} pulse={pulseAt(f)} alarm={f < 1566 ? 0.45 : 0} />
      <HatchDoor open={hatchAt(f)} />
      <Airlock innerHatch={0} lamp={lampAt(f)} pulse={pulseAt(f)} thermos={false} winchTurn={winchTurn} />
      <HeroBody s={hero} f={f} />
      <SafetyCord from={[WINCH[0] + 0.12, WINCH[1] + 0.04, WINCH[2] + 0.12]} via={outside ? [WINCH_OUT] : []} to={ring} slack={slack} bend={[0.2, 1, 0]} t={sec(f)} />
      <Body xf={fr.xf} spec={FRIEND_NO_HP} seed={FRIEND_SEED} pose={fr.pose} t={sec(f)} look={fr.look} reachL={fr.reachL} reachR={fr.reachR} {...(fr.expr ?? { expr: "neutral" })} />
      <AirMist vents={VENTS.map((p, i) => ({ pos: p, dir: i === 0 ? [0.25, 0.3, -1] : [-1, 0.25, -0.5] }))} f={f} f0={W.airIn} haze={{ center: [AIR.x + 0.3, 0, 2.6], size: [2.0, 1.9, 1.0] }} hazeK={0.16} opacity={3} size={0.85} />
      <PortholeFrost position={[PORTHOLE.center[0] - 0.09 * 0.9, PORTHOLE.center[1] + 0.09 * 0.42, PORTHOLE.center[2]]} normal={[-PORTHOLE.normal[0], -PORTHOLE.normal[1], -PORTHOLE.normal[2]]} radius={PORTHOLE.r + 0.02} amount={0.85 * ss(W.airIn + 6, W.airIn + 50, f)} />
    </>
  );
};

// ================================================================ shots
const head0 = (s: BodyState): V3 => bodyPoint(s.xf, argsOf(s, 0), "head", [0, 0.18, 0]);
const base = { look: "day" as const, ink: false, bloom: 0.5 };

export const shotsC = (): Shot[] => {
  const h8a = head0(hero8a(SEG.s8)), h9a = head0(hero9a(SEG.s9));
  const inside = { look: "interior" as const, ink: false, bloom: 0.55 };
  return [
    {
      ...base, id: "C8a-slip", from: SEG.s8, to: B8, grade: SPACE_GRADE, fov: 40,
      cam: [{ f: SEG.s8, pos: [h8a[0] + 0.45, h8a[1] + 0.12, 6.0], look: [h8a[0] - 0.12, h8a[1] - 0.14, 3.3], push: 0.06 }],
      dof: { blur: 5, focus: h8a },
      scene: ({ f }) => <OutsideScene s={hero8a(f)} f={f} slack={0.5} target={h8a} />,
    },
    {
      ...base, id: "C8b-grey", from: B8, to: SEG.s9, fov: 40,
      grade: (f) => blackoutGrade(f, SPACE_GRADE),
      cam: [{ f: B8, pos: [6.5, 0.45, 8.5], look: [6.1, -0.15, 3.5] }, { f: B8, dur: SEG.s9 - B8, pos: [6.6, 0.4, 7.8], look: [6.2, -0.15, 3.5] }],
      dof: { blur: 3, focus: [6.2, -0.2, 3.4] },
      scene: ({ f }) => <OutsideScene s={hero8b(f)} f={f} slack={0.45} target={[6.2, -0.2, 3.4]} />,
    },
    {
      ...base, id: "C9a-heart", from: SEG.s9, to: B9, fov: 34,
      grade: (f) => wakeGrade(f, SPACE_GRADE),
      cam: [{ f: SEG.s9, pos: [h9a[0] + 0.45, h9a[1] + 0.08, 5.6], look: [h9a[0] - 0.05, h9a[1] - 0.12, 3.4], push: 0.05 }],
      dof: { blur: 5, focus: h9a },
      scene: ({ f }) => <OutsideScene s={hero9a(f)} f={f} slack={0.6} target={h9a} />,
    },
    {
      ...base, id: "C9b-window", from: B9, to: SEG.s10, grade: SPACE_GRADE, fov: 30,
      cam: [{ f: B9, pos: [5.95, 0.2, 3.9], look: [5.95, 0.2, 0.9] }, { f: 1392, dur: 73, pos: [6.35, 0.3, 7.6], look: [6.3, 0.2, 3.0] }],
      dof: { blur: 2, focus: [5.95, 0.2, 1.0] },
      scene: ({ f }) => <ModuleWindowScene f={f} />,
    },
    {
      ...inside, id: "C10a-button", from: SEG.s10, to: C10B, fov: 50,
      cam: [{ f: SEG.s10, pos: [4.35, 0.25, 5.05], look: [3.5, -0.15, 2.6], push: 0.04 }],
      dof: { blur: 3, focus: [3.5, -0.1, 2.8] },
      scene: ({ f }) => <AirlockScene f={f} />,
    },
    {
      ...inside, id: "C10b-pullin", from: C10B, to: C10C, fov: 48,
      cam: [{ f: C10B, pos: [4.05, 0.1, 2.4], look: [4.0, 0.0, 5.6] }],
      dof: { blur: 3, focus: [4.0, 0, 4.6] },
      scene: ({ f }) => <AirlockScene f={f} />,
    },
    {
      ...inside, id: "C10c-air", from: C10C, to: SEG.s11, fov: 56,
      cam: [{ f: C10C, pos: [3.8, 0.15, 5.4], look: [4.55, 0.0, 3.5] }, { f: C10C, dur: SEG.s11 - C10C, pos: [3.9, 0.15, 5.25], look: [4.6, 0.0, 3.5] }],
      dof: { blur: 3, focus: [4.5, 0.0, 3.5] },
      scene: ({ f }) => <AirlockScene f={f} />,
    },
  ];
};
