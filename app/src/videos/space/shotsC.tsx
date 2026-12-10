// What If 06 "No Spacesuit": agent C's shots (videos/06-no-spacesuit/BUILD_BRIEF.md) - blackout, ninety seconds, rescue.
// Everything is placed in agent A's world frame (world/space/layout.ts: the airlock along z at x = 4, the yellow rail at
// x = 5.36, the lab window at (5.95, 0.2, 2.1), +y = away from the Earth).
// Frames follow voice v2 (all splits derived from SEG / W in timeline.ts):
//  sB   [SEG.sB, SEG.s6)   "But your blood doesn't boil, because your heart keeps it squeezed."  X-ray glass hero below the station: a heart
//                          pumping, artery + vein down the arm, calm red blood, vapour bubbles fizz on the SKIN only; hard squeeze + a pressure
//                          ring along the vessels on "squeezed" (fxCblood.tsx, stand-in until agent A's xray.tsx).
//  C8a  [SEG.s8, "everything")   "After about ten seconds, your brain runs out of oxygen."  close, 3/4 front: eyelids heavy, face slackens,
//                          the hand on the yellow rail loosens, slides along it and slips off.
//  C8b  ["everything", SEG.s9)   "Everything goes grey... and then dark."  wider: limp drift; grey, a vignette, full black just after "dark".
//  C9a  [SEG.s9, "and"+"if someone")  "But your heart keeps beating"  from black: calm face, eyes closed, brought up by the heartbeat.
//  C9b  [.., SEG.s10)      "...if someone pulls you in..."  from outside, tight on the lab window: the friend takes off his headphones, turns,
//                          sees you, pushes off; one pull-back reveals you limp.
//  C10a [SEG.s10, +32)     "Your friend reels you in"  airlock toward the winch: the friend hits the button, the cord tightens.
//  C10b [.., W.airIn-5)    "by your safety cord, shuts the hatch"  toward the open outer hatch: you slide in, the friend takes you, the hatch shuts.
//  C10c [W.airIn-5, SEG.s11)  "and the air rushes back"  toward the inner hatch: lamp green, a thin mist, frost on the porthole, the friend holds you.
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
import { AirMist } from "../../world/space/fxCmist";
import { PortholeFrost } from "../../world/space/fxCfrost";
import { HatchDoor } from "../../world/space/fxCdoor";
import { Vessels, PressureRing, SkinBubbles, SkinSpot } from "../../world/space/fxCblood";
import { XRayChest, beatAt } from "../../world/space/xray";
import { heartbeat } from "../../world/space/fxCgrade";

// splits (all derived from the voice, v2): C8a|C8b at "everything", C9a|C9b at "and (if someone)", C10a|C10b 32 frames in, C10b|C10c 5 frames before "air"
const B8 = T.at("everything#2"), B9 = W.someone - 4, C10B = SEG.s10 + 32, C10C = W.airIn - 5;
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
  const t = sec(f), k = (f - B9) / (SEG.s10 - B9);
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

// ================================================================ the airlock (C10)
const reel = (f: number) => keys(f, [[SEG.s10, 7.5], [C10B, 6.6], [C10B + 26, 5.6], [C10C - 2, 4.85]]);   // pelvis z of the limp body (m)
const heroPull = (f: number): BodyState => {
  const t = sec(f);
  if (f >= C10C) {   // C10c (the reverse angle): in the friend's arms near the inner hatch, facing the camera (+z), limp
    const xf: Xf = { pos: [4.32 + 0.015 * (f - C10C) / 44, -0.12 + 0.015 * Math.sin(t * 0.8), 3.6], rot: [-8, 6, 5] };
    return { xf, pose: "limpFloat", look: [-4, 10, 8], expr: { expr: "limp" } };
  }
  const z = reel(f), settle = ss(C10B + 44, C10C - 2, f);
  const xf: Xf = { pos: [lerp(4.05, 4.0, settle), lerp(-0.04, -0.1, settle) + 0.02 * Math.sin(t * 0.8), z], rot: [lerp(-26, -10, settle), lerp(172, 186, settle), lerp(6, -4, settle)] };
  return { xf, pose: "limpFloat", look: [0, 4, 8], expr: { expr: "limp" } };
};
const friend10 = (f: number): BodyState => {
  const t = sec(f);
  const hold = ss(C10B + 30, C10C - 8, f);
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
    expr: exprSeq(f, [[SEG.s10, "worried"], [SEG.s10 + 14, "strain"], [C10B + 34, "determined"], [C10C + 10, "worried"], [C10C + 20, "relieved"]]),
  };
};
const hatchAt = (f: number) => (f < W.shuts + 2 ? 1 : 1 - ss(W.shuts + 2, W.hatch + 5, f) ** 1.4);
const lampAt = (f: number): "red" | "green" => (f >= C10C ? "green" : "red");
const pulseAt = (f: number) => (f >= C10C ? 1 : 0.6 + 0.4 * (0.5 + 0.5 * Math.sin(sec(f) * 7.5)));
const AirlockScene: React.FC<{ f: number }> = ({ f }) => {
  const hero = heroPull(f), fr = friend10(f);
  const ring = ringPoint(hero.xf, argsOf(hero, f));
  const outside = ring[2] > AIR.zOut + 0.1;
  const winchTurn = keys(f, [[SEG.s10 + 12, 0], [C10C - 2, -14]]);
  const slack = outside ? 0.02 : 0.28 * ss(C10B + 44, C10C - 2, f);
  return (
    <>
      <SpaceSky />
      <AirlockLights lamp={lampAt(f)} pulse={pulseAt(f)} alarm={f < C10C ? 0.45 : 0} />
      <HatchDoor open={hatchAt(f)} />
      <Airlock innerHatch={0} lamp={lampAt(f)} pulse={pulseAt(f)} thermos={false} winchTurn={winchTurn} />
      <HeroBody s={hero} f={f} />
      <SafetyCord from={[WINCH[0] + 0.12, WINCH[1] + 0.04, WINCH[2] + 0.12]} via={outside ? [WINCH_OUT] : []} to={ring} slack={slack} bend={[0.2, 1, 0]} t={sec(f)} />
      <Body xf={fr.xf} spec={FRIEND_NO_HP} seed={FRIEND_SEED} pose={fr.pose} t={sec(f)} look={fr.look} reachL={fr.reachL} reachR={fr.reachR} {...(fr.expr ?? { expr: "neutral" })} />
      <AirMist vents={VENTS.map((p, i) => ({ pos: p, dir: i === 0 ? [0.55, 0.25, -0.8] : [-0.7, 0.3, 0.7] }))} f={f} f0={W.airIn} haze={{ center: [AIR.x + 0.3, 0, 4.2], size: [2.4, 2.2, 1.2] }} hazeK={0.2 * ss(W.airIn, W.airIn + 14, f) * (1 - ss(W.airIn + 18, W.airIn + 39, f))} opacity={0.9} size={1.1} tint="#e4ecf7" edge={[0.55, 0.9]} />
      <PortholeFrost position={[PORTHOLE.center[0] - 0.09 * 0.9, PORTHOLE.center[1] + 0.09 * 0.42, PORTHOLE.center[2]]} normal={[-PORTHOLE.normal[0], -PORTHOLE.normal[1], -PORTHOLE.normal[2]]} radius={PORTHOLE.r + 0.02} amount={0.85 * ss(W.airIn + 6, W.airIn + 50, f)} />
    </>
  );
};


// ================================================================ sB: "But your blood doesn't boil, because your heart keeps it squeezed."
// The hero floats below the station (Earth under him), his body drawn as X-ray glass (cast/invisible.ts): the heart in the
// chest pumps, an artery and a vein run down the left arm, the blood stays smooth calm red; small vapour bubbles fizz on the
// SKIN outside (never in the vessels); on "squeezed" the heart contracts hard and a pressure ring runs down the vessels.
const SQ = W.squeezed, SB0 = SEG.sB, SB_BEAT0 = SB0 + 10, SB_PERIOD = 27;
const PB: V3 = [6.0, -3.4, 3.6];
const heroB = (f: number): BodyState => {
  const t = sec(f), k = (f - SB0) / (SEG.s6 - SB0);
  const xf: Xf = { pos: [PB[0] + 0.03 * k, PB[1] + 0.02 * Math.sin(t * 0.8), PB[2]], rot: [3 + 2 * Math.sin(t * 0.6), -28 + 5 * k, 6] };
  const left = bodyDir(xf, [1, 0, 0]);
  const sh = bodyPoint(xf, { pose: "float", t, spec: HERO }, "shL", [0, 0, 0]);
  const hand: V3 = [sh[0] + 0.5 * left[0] + 0.12 * Math.sin(t * 0.9) * 0 , sh[1] - 0.04 + 0.03 * Math.sin(t * 0.7), sh[2] + 0.5 * left[2] + 0.2];
  return {
    xf, pose: "float", reachL: { hand: toBody(xf, hand), pole: [0.4, 0.2, -0.6] }, look: [-10, 2, 0],
    expr: exprSeq(f, [[SB0, "curious"], [W.doesnt + 6, "wonder"], [W.heart1 - 4, "curious"], [SQ - 2, "smile"]]),
  };
};
const BloodScene: React.FC<{ f: number }> = ({ f }) => {
  const s = heroB(f), t = sec(f), a = argsOf(s, f);
  const M = bodyMats(s.xf, a);
  const at = (bone: string, l: V3): V3 => new THREE.Vector3(...l).applyMatrix4(M[bone]).toArray() as V3;
  // heartbeat: lub-dub every SB_PERIOD frames; a hard squeeze on the word "squeezed" that then stays a little tight
  const beat = heartbeat(f, SB_BEAT0, SB_PERIOD) * (f < SQ - 6 ? 1 : 0.2);
  const hard = ss(SQ - 2, SQ + 3, f) * (1 - ss(SQ + 12, SQ + 26, f));
  const squeeze = Math.min(1, 0.4 * beat + 1.0 * hard + 0.18 * ss(SQ + 20, SQ + 30, f));
  const lastBeat = f < SQ - 2 ? SB_BEAT0 + SB_PERIOD * Math.floor(Math.max(0, f - SB_BEAT0) / SB_PERIOD) : SQ - 2;
  const age = f - lastBeat, strong = f >= SQ - 2;
  const ring = f < SB_BEAT0 ? -1 : age / (strong ? 26 : 30) * 1.15 - 0.08;
  const ringAmp = f < SB_BEAT0 ? 0 : (strong ? 1 : 0.32) * (1 - ss(0.6, 1.1, ring));
  const heartM = M.spine.clone().multiply(new THREE.Matrix4().makeTranslation(0.025, 0.16, 0.135));
  const spine = (l: V3) => at("spine", l), off = 0.02;
  const path = (d: number): V3[] => [spine([0.05 + d, 0.2, 0.135]), spine([0.12 + d, 0.28, 0.12]), at("shL", [d, -0.01, 0]), at("shL", [d, -0.13, 0]), at("elL", [d, 0, 0]), at("elL", [d, -0.12, 0]), at("haL", [d, -0.04, 0]), at("haL", [d, -0.1, 0])];
  const spots: SkinSpot[] = [
    ...Array.from({ length: 10 }, () => ({ bone: "elL", y: [-0.04, -0.2] as [number, number], r: 0.047 })),
    ...Array.from({ length: 8 }, () => ({ bone: "shL", y: [-0.03, -0.2] as [number, number], r: 0.058 })),
    ...Array.from({ length: 6 }, () => ({ bone: "haL", y: [-0.02, -0.09] as [number, number], r: 0.04 })),
    ...Array.from({ length: 10 }, (_, i) => ({ bone: "spine", y: [0.06, 0.3] as [number, number], r: 0.115, a: [Math.PI * 0.2, Math.PI * 0.8] as [number, number] })),
  ];
  return (
    <>
      <SpaceBackdrop shadowTarget={PB} shadowSize={5} />
      <group position={s.xf.pos} rotation={[s.xf.rot[0] * Math.PI / 180, s.xf.rot[1] * Math.PI / 180, s.xf.rot[2] * Math.PI / 180, "YXZ"]}>
        <You spec={HERO} seed={HERO_SEED} pose={s.pose} t={t} look={s.look} reachL={s.reachL} position={[0, -0.86, 0]} {...(s.expr ?? { expr: "neutral" })} />
        <XRayChest placed={{ pose: s.pose, t, look: s.look, reachL: s.reachL, position: [0, -0.86, 0] }} reveal={ss(SB0, SB0 + 14, f)} beat={Math.max(0.55 * beat, hard, 0.35 * ss(SQ + 18, SQ + 30, f))} t={t} />
      </group>
      <Vessels paths={[path(-off), path(off)]} colors={["#ff3342", "#5b7cf0"]} t={t} ring={ring} ringAmp={ringAmp} />
      <PressureRing mat={heartM} p={strong ? age / 24 : age / 30} a={strong ? 1 : 0.28} />
      <SkinBubbles spots={spots} mats={M} f={f} fadeIn={ss(SB0 + 4, SB0 + 30, f)} />
    </>
  );
};


/** C9b camera: tight on the window, then ONE long exponential pull-back (constant zoom rate, eased ends) so the hull never races (<= ~10 px/frame) */
const C9B_A = { pos: [6.02, 0.2, 3.9] as V3, look: [6.02, 0.2, 0.9] as V3 }, C9B_B = { pos: [6.02, 0.2, 6.7] as V3, look: [6.02, 0.2, 3.0] as V3 };
const c9b = (f: number) => {
  const u = ss(W.someone + 20, SEG.s10, f), z0 = C9B_A.pos[2] - WINDOW.center[2], z1 = C9B_B.pos[2] - WINDOW.center[2];
  const z = WINDOW.center[2] + z0 * Math.exp(Math.log(z1 / z0) * u);
  return { pos: [lerp(C9B_A.pos[0], C9B_B.pos[0], u), lerp(C9B_A.pos[1], C9B_B.pos[1], u), z] as V3, look: lerp3(C9B_A.look, C9B_B.look, u) };
};

// ================================================================ shots
const head0 = (s: BodyState): V3 => bodyPoint(s.xf, argsOf(s, 0), "head", [0, 0.18, 0]);
const base = { look: "day" as const, ink: false, bloom: 0.5 };

export const shotsC = (): Shot[] => {
  const h8a = head0(hero8a(SEG.s8)), h9a = head0(hero9a(SEG.s9));
  const inside = { look: "interior" as const, ink: false, bloom: 0.55 };
  return [
    {
      ...base, id: "sB-blood", from: SEG.sB, to: SEG.s6, grade: SPACE_GRADE, fov: 34,
      cam: [{ f: SEG.sB, pos: [6.18, -2.35, 6.8], look: [6.14, -3.0, 3.7] }, { f: SEG.sB, dur: SEG.s6 - SEG.sB, pos: [6.16, -2.35, 6.35], look: [6.13, -3.0, 3.7] }],
      dof: { blur: 3, focus: [6.0, -3.1, 3.6] },
      scene: ({ f }) => <BloodScene f={f} />,
    },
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
      ...base, id: "C9b-window", from: B9, to: SEG.s10, grade: SPACE_GRADE, fov: 30,
      cam: [{ f: B9, pos: (f) => c9b(f).pos, look: (f) => c9b(f).look }],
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
