// What If 18: s34 she takes a bite, s35 she takes her time (the dog leaves behind his back), s36 she looks at you, s37 the question, s38 you turn around, s39 the dog is gone. Hard end.
import React from "react";
import type { Shot } from "../../engine/Stage";
import { CAT_PTS, Madame, type MadameProps } from "../../cast/animals/cat";
import { Gem, Leash, Scruff, STRIDE } from "../../cast/animals/dog";
import { bellSwing, BookShop, GAP, PawPrints } from "../../world/animals/shop";
import { handPose } from "../../world/usb/handC";
import { Act, clamp01, exprs, FH, FIST, HAND, Hero, hnd, lerp, lerp3, liveOn, mixPose, move, PoseDef, S, sh, ss, STAND, toW, tt, u01, V3 } from "./act";
import { BOWL_AT, Bowl4, CAT_AT, handsOnSill, Shop4, suitor } from "./shots_cat";
import { CUT, jaw, W } from "./timeline";

const LOOK = "interior" as const;
/** 0..1..0: a bump that rises from a, holds, and is over at d */
const bump = (f: number, a: number, b: number, c: number, d: number) => ss(a, b, f) * (1 - ss(c, d, f));

// ---------------------------------------------------------------- the dropped leash and the way to the door: the same in 34, 35 and 39
const LEASH_AT: V3 = [-0.36, 0.002, 0.84], LEASH_YAW = 14;
const Dropped: React.FC = () => <Leash position={LEASH_AT} rotationY={LEASH_YAW} />;
/** she eats across the window as in 33 (agent 4's staging: the bowl on the book), turned a touch more to us; the bowl stays where it was */
const EAT_YAW = -94, EAT: V3 = (() => { const o = toW({ position: [0, 0, 0], rotationY: EAT_YAW }, CAT_PTS.eat.bowl); return [BOWL_AT[0] - o[0], CAT_AT[1], BOWL_AT[2] - o[2]]; })();

// ---------------------------------------------------------------- the hero's cheek on his fist (the pose of What If 16, shot 1)
const CHEEK = handPose({ index: [4, 62, 70], middle: [0, 66, 74], ring: [-3, 70, 78], pinky: [-6, 72, 80], thumb: [0.066, 0.03, 0.03] });
const propped = (f: number, position: V3, rotationY: number, yaw: number, look: [number, number], face: Pick<Act, "expr" | "blink">): { a: Act; hands: FH[] } => {
  const t = f / 30, b = S(t * 1.7), Y = (yaw * Math.PI) / 180, cs = Math.cos(Y), sn = S(Y), R = (x: number, y: number, z: number): V3 => [x * cs + z * sn, y, z * cs - x * sn], w = R(-0.188, 1.19 + 0.004 * b, 0.03);
  const pose: PoseDef = { ...STAND, pelvis: [0, 0, -2.2], spine: [5 + 0.7 * b, 0, -1.5], neck: [2, 0, 0], head: [3, yaw - 0.67 * look[0], 9], hipR: [0, 0, -1], hipL: [-3, 0, 6], knL: 8 };
  const a: Act = { pose, t: tt(f), position, rotationY, look, ...face };
  return { a, hands: [hnd(a, -1, [w[0], w[1], w[2] + 0.02], R(0.12, 1, -0.1), R(0.9, 0.15, -0.35), CHEEK, { pole: [-0.55, -0.9, 0.35] }), hnd(a, 1, [-0.02, 0.965 + 0.004 * b, 0.215], [-1, 0.05, -0.1], [0, 0.55, -0.85], mixPose(HAND.relaxed, FIST, 0.25), { pole: [0.9, -0.3, 0.1] })] };
};

// ================================================================ s34: she takes a bite; far behind him the dog backs away on bent legs, his eyes on them
const s34 = sh("34-bite", CUT.s34, CUT.s35, LOOK, move(CUT.s34, CUT.s35, [0.06, 1.74, -3.86], [0.05, 1.72, -3.76], [0.07, 1.08, -1.9], [0.07, 1.08, -1.9], 46, 46),
  ({ f }) => { const bite = ss(CUT.s34 - 6, W.bite, f) * (1 - 0.75 * ss(W.bite + 9, W.bite + 20, f)), u = (f - CUT.s34) / (CUT.s35 - CUT.s34), d = 0.62 * u;
    const a = suitor(f, { at: [0.26, 0, -1.8], lean: 0.42, look: [6, -8], head: [0, 0, 5] }, exprs(f, [[0, "curious"], [W.bite + 6, "smile"]]));
    return (<><Shop4 f={f} target={[0, 1, -0.9]} size={3} beams={0.3} /><Hero a={a} hands={handsOnSill(0.26)} /><Dropped />
      <Scruff t={tt(f)} pose="sneak" position={[lerp(-0.5, -0.4, u), 0, 1.12 + d]} rotationY={183} phase={-d / STRIDE.sneak} look={[-10, 14]} mood="guilty" tail={0} />
      <Madame position={EAT} rotationY={EAT_YAW} t={tt(f)} pose="eat" dip={bite} look={[-12, 0]} chew={ss(W.bite + 8, W.bite + 14, f)} mood="pleased" lids={0.5} blink={0} tail={1} /><Bowl4 kind="good" level={0.92} /></>); }, { dof: { blur: 7, focus: () => [0.25, 1.4, -2.1] } });

// ================================================================ s35: she takes her time. He waits; behind his shoulder the dog slips out
const doorSlip = (f: number) => 0.3 + 0.22 * ss(1626, 1640, f);
const BELL = 1629;
const OUT: [V3, V3, V3] = [[-0.02, 0, 1.72], [-0.36, 0, 2.3], [-0.6, -0.035, 3.05]];
const dogOut = (f: number) => { const u = 0.1 * u01(f, CUT.s35, 1626) + 0.78 * Math.pow(clamp01((f - 1626) / 27), 1.35), q = (k: number): V3 => lerp3(lerp3(OUT[0], OUT[1], k), lerp3(OUT[1], OUT[2], k), k), p = q(u), n = q(u + 0.01); return { position: p, rotationY: (Math.atan2(n[0] - p[0], n[2] - p[2]) * 180) / Math.PI, phase: (u * 1.47) / STRIDE.sneak }; };
const s35 = sh("35-her-time", CUT.s35, CUT.s36, LOOK, move(CUT.s35, CUT.s36, [-0.15, 1.57, -3.76], [-0.15, 1.57, -3.66], [0.01, 1.255, -1.8], [0.01, 1.25, -1.8], 41, 41),
  ({ f }) => { const sigh = ss(W.time, W.time + 12, f), h = propped(f, [0.15, 0, -1.78], 184, 0, [-3, -12 + 3 * sigh], exprs(f, [[0, "tired"], [W.takes2 + 4, "tired"], [W.timeEnd + 8, "deadpan"]]));
    return (<><Shop4 f={f} target={[0, 1, -0.4]} size={3.2} beams={0.3} door={doorSlip(f)} bell={0.7 * bellSwing(f, BELL)} /><Hero a={h.a} hands={h.hands} /><Dropped />
      <Scruff t={tt(f)} pose="sneak" {...dogOut(f)} look={[24 * (1 - ss(1618, 1626, f)), 4]} mood="sly" tail={0} />
      <Madame position={EAT} rotationY={EAT_YAW} t={CUT.s35 / 30 + (f - CUT.s35) / 45} pose="eat" look={[-22, 4]} dip={0} chew={1} mood="pleased" lids={lerp(0.7, 0.95, sigh)} blink={0} tail={1} /><Bowl4 kind="good" level={0.7} /></>); }, { dof: { blur: 7, focus: () => [0.2, 1.4, -1.95] } });

// ================================================================ s36, s37: the cat, straight at you
/** her body stays turned to the bowl, only the head comes round to you */
const BODY = -42, FACING = 47, SITS = { position: CAT_AT, rotationY: BODY, pose: "sit" as const };
const EYES: V3 = [CAT_AT[0] - 0.028, CAT_AT[1] + CAT_PTS.sit.eyes[1], CAT_AT[2] + 0.1];
const Queen: React.FC<{ f: number } & Partial<MadameProps>> = ({ f, ...p }) => (<><Shop4 f={f} target={[0.1, 1.25, -2.5]} size={1.6} beams={0} />
  <pointLight position={[EYES[0] - 0.45, EYES[1] + 0.35, EYES[2] + 0.8]} color="#ffd9a8" intensity={0.85} distance={2.2} decay={1.6} /><Madame {...SITS} t={tt(f)} {...p} /></>);
const s36 = sh("36-looks", CUT.s36, CUT.s37, LOOK, move(CUT.s36, CUT.s37, [EYES[0] - 0.1, EYES[1] + 0.02, EYES[2] + 0.95], [EYES[0] - 0.07, EYES[1] + 0.015, EYES[2] + 0.86], [EYES[0], EYES[1] - 0.035, EYES[2]], [EYES[0], EYES[1] - 0.03, EYES[2]], 25, 25),
  ({ f }) => { const up = ss(W.looks3 - 14, W.looks3 + 14, f), lick = clamp01((f - CUT.s36 + 5) / 17);
    return <Queen f={f} look={[lerp(-4, FACING, up), lerp(-24, 2, up)]} gaze={[lerp(0, -5, up), 0]} lids={lerp(0.9, 0.42, up)} blink={0} pupil={lerp(0.6, 0.3, up)} mood={["pleased", "sharp", 0.45 * up]} lick={lick} tail={0} />; }, { dof: { blur: 9, focus: () => EYES } });
const s37 = sh("37-who-told-you", CUT.s37, CUT.s38, LOOK, move(CUT.s37, CUT.s38, [EYES[0] + 0.035, EYES[1] - 0.015, EYES[2] + 0.72], [EYES[0] + 0.02, EYES[1] - 0.01, EYES[2] + 0.61], [EYES[0] + 0.004, EYES[1] - 0.022, EYES[2]], [EYES[0] + 0.008, EYES[1] - 0.018, EYES[2]], 25, 25),
  ({ f }) => { const m = jaw(f, W.who4, CUT.s38), away = ss(W.mailman5 - 2, W.mailman5 + 7, f);
    return <Queen f={f} look={[FACING + 1.5 * S(f / 13), 2 - 3 * m]} gaze={[-5 - 34 * away, 3 * away]} lids={lerp(0.42, 0.5, away)} blink={0} pupil={0.3} mood={["sharp", "knowing", Math.max(0.55, away)]} mouth={m } tail={0} />; }, { dof: { blur: 10, focus: () => EYES } });

// ================================================================ s38: it dawns on him; he turns his head to the door (slowly)
const TURN_AT: V3 = [0.2, 0, -1.72];
const s38 = sh("38-turn", CUT.s38, CUT.s39, LOOK, move(CUT.s38, CUT.s39, [-0.3, 1.47, -2.9], [-0.25, 1.47, -2.79], [0.17, 1.4, -1.72], [0.19, 1.41, -1.72], 38, 37),
  ({ f }) => { const t0 = CUT.s38 + 14, k = ss(t0, t0 + 32, f), eyes = ss(t0 - 3, t0 + 6, f);
    const a: Act = { pose: liveOn({ ...STAND, spine: [2, 8 * k, 0], neck: [0, 12 * k, 0], head: [0, 14 * k, 0], ground: true }, f, 0.4), t: tt(f), position: TURN_AT, rotationY: 200, look: [-4 + 16 * eyes + 6 * k, 0], ...exprs(f, [[0, "smile"], [CUT.s38 + 8, "panic"]]) };
    return (<><BookShop f={f} target={[0.2, 1.3, -1.7]} size={1.8} beams={0} /><Hero a={a} /></>); }, { dof: { blur: 9, focus: () => [TURN_AT[0], 1.45, TURN_AT[2] - 0.1] } });

// ================================================================ s39: nobody. The leash, the prints, the door still moving
const doorEnd = (f: number) => 0.45 + 0.075 * Math.exp(-(f - CUT.s39) / 26) * Math.cos((f - CUT.s39) / 8.5);
const s39 = sh("39-gone", CUT.s39, CUT.end, LOOK, move(CUT.s39, CUT.end, [0.02, 1.0, -1.35], [-0.04, 0.92, -1.05], [-0.42, 0.17, 1.5], [-0.43, 0.06, 1.5], 57, 56),
  ({ f }) => { const g = bump(f, W.gone - 2, W.gone + 4, W.gone + 7, W.gone + 20);
    return (<><BookShop f={f} target={[-0.4, 0.6, 1.0]} size={2.6} sun="door" door={doorEnd(f)} bell={0.5 * bellSwing(f, CUT.s39 - 14)} /><Dropped /><PawPrints from={[-0.52, 0, 1.2]} to={GAP} n={7} bend={-0.1} size={0.15} />
      <Gem position={[GAP[0] + 0.02, 0.03, GAP[2] - 0.3]} rotation={[-35, 20, 0]} size={0.05} glow={0.8 + 2 * g} star={3 * g} /></>); });

export const shots_end = (): Shot[] => [s34, s35, s36, s37, s38, s39];
