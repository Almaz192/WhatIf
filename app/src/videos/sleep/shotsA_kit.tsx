// What If 05 "No Sleep" (agent A): helpers for the hook / ending shots - the hero on the couch with his cereal, the
// cartoon burglar (sneak, freeze, scramble, dive), expression helpers. Pure functions of the frame (render-safe).
import React from "react";
import * as THREE from "three";
import { You, youHand, youMouth } from "../../cast/You";
import type { PoseDef, PoseInput, IK } from "../../cast/rig";
import type { ExprName } from "../../cast/face";
import { Person } from "../../cast/people";
import { LR, CerealBowl, Spoon } from "../../world/sleep/parents";
import { Sack } from "../../world/sleep/burglar";
import { heroAt, HERO_SEED, burglarSpec, BURGLAR_SEED, castScale } from "./cast";

export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const D2R = Math.PI / 180;
/** switch expression on a blink closed at each key frame (never crossfade two different eye shapes) */
export const exprSeq = (f: number, seq: [number, ExprName][]): { expr: ExprName; blink?: number } => {
  let e = seq[0][1], blink: number | undefined;
  for (let i = 1; i < seq.length; i++) {
    const [at, x] = seq[i];
    if (f >= at) e = x;
    if (Math.abs(f - at) < 3) blink = 1 - Math.abs(f - at) / 3;
  }
  return { expr: e, blink };
};
/** person space -> world for a person at P facing yaw deg */
export const toWorld = (P: V3, yaw: number, p: V3): V3 => { const a = yaw * D2R; return [P[0] + p[0] * Math.cos(a) + p[2] * Math.sin(a), P[1] + p[1], P[2] - p[0] * Math.sin(a) + p[2] * Math.cos(a)]; };
export const toPerson = (P: V3, yaw: number, w: V3): V3 => { const a = yaw * D2R, x = w[0] - P[0], z = w[2] - P[2]; return [x * Math.cos(a) - z * Math.sin(a), w[1] - P[1], x * Math.sin(a) + z * Math.cos(a)]; };

// ================================================================ the hero on the couch
export const HERO0 = heroAt(0);
export const HP: V3 = LR.hero;
export const HYAW = 180;
/** where the bowl sits (person space, bottom centre) and the wrist that holds it from below */
const BOWL_P: V3 = [0.07, 0.86, 0.36];
const BOWL_WRIST: V3 = [0.13, 0.8, 0.31];
/** a relaxed late-night slouch on the couch: hips back, feet on the floor, the bowl held on the belly */
export function couchPose(): PoseDef {
  return {
    root: [0, LR.couch.seatTop - 0.73, -0.02], pelvis: [-14, 0, 0], spine: [10, 0, 0], neck: [10, 0, 0], head: [-2, 0, 0],
    hipL: [-76, 0, 9], hipR: [-76, 0, -9],
    ikFL: { ankle: [0.17, 0.08, 0.52], pole: [0.3, 1.0, 1.2], yaw: 12 }, ikFR: { ankle: [-0.17, 0.08, 0.5], pole: [-0.3, 1.0, 1.2], yaw: 12 },
    ikL: { hand: BOWL_WRIST, pole: [0.7, 0.2, -0.4], rot: [0, 0, 80] },
    ikR: { hand: [-0.06, 0.9, 0.36], pole: [-0.7, 0.2, -0.4] },
  };
}
/** the spoon's travel, 0 = in the bowl, 1 = in the mouth: one bite peaks at each frame of `bites` */
export const biteU = (f: number, bites: number[]) => Math.max(0, ...bites.map((p) => ss(p - 9, p - 1, f) * (1 - ss(p + 3, p + 12, f))));
/** chewing after each bite: the mouth alternates neutral / chew (same eyes) for ~22 frames; "munch" when the spoon is in */
export const chewExpr = (f: number, bites: number[], rest: ExprName = "neutral"): ExprName => {
  for (const p of bites) {
    if (f >= p - 3 && f < p + 3) return "munch";
    if (f >= p + 3 && f < p + 26) return Math.floor((f - p - 3) / 4) % 2 === 0 ? "chew" : rest;
  }
  return rest;
};

export type CouchHeroProps = {
  f: number; bites?: number[]; look?: [number, number, number?]; expr?: ExprName; blink?: number;
  wave?: number;                 // 0..1 the right hand comes up and waves (the spoon still in it)
  waveT?: number;                // seconds since the wave started (waggle)
  wavePos?: V3;                  // the wave's wrist goal (person space), default by the shoulder
  spec?: typeof HERO0; light?: { gain?: number; tint?: number };
};
/** the hero, his bowl and spoon. The spoon tip goes exactly to the mouth on a bite. */
/** the TV glow on his face: the cast takes the (cool, drifting) TV key colour strongly */
export const TV_FACE = { tint: 0.9, gain: 0.9 };
export const CouchHero: React.FC<CouchHeroProps> = ({ f, bites = [], look = [0, -4], expr, blink, wave = 0, waveT = 0, spec = HERO0, light = TV_FACE, wavePos }) => {
  const t = f / 30;
  const base = couchPose();
  const placed = { spec, pose: base, t, look, position: HP, rotationY: HYAW, scale: 1 };
  const mouthW = youMouth(placed).pos;
  const mouth = toPerson(HP, HYAW, [mouthW.x, mouthW.y, mouthW.z]);
  const u = biteU(f, bites);
  // spoon tip target: in the bowl -> at the lips; the wrist sits ~0.12 m behind the tip, toward the right / down
  const inBowl: V3 = [BOWL_P[0] - 0.01, BOWL_P[1] + 0.05, BOWL_P[2]];
  const tip = lerp3(inBowl, [mouth[0], mouth[1] - 0.005, mouth[2] + 0.005], ss(0, 1, u));
  const back: V3 = lerp3([-0.1, -0.03, -0.04], [-0.06, -0.09, 0.08], u);
  let wristR: V3 = [tip[0] + back[0], tip[1] + back[1], tip[2] + back[2]];
  // the wave: hand up by the shoulder, palm out, a small waggle
  if (wave > 0) {
    const w0 = wavePos ?? [-0.4, 1.44, 0.3];
    const wv: V3 = [w0[0] + 0.05 * Math.sin(waveT * 2 * Math.PI * 3.6), w0[1] + 0.01 * Math.cos(waveT * 2 * Math.PI * 3.6), w0[2]];
    wristR = lerp3(wristR, wv, wave);
  }
  const pose: PoseDef = { ...base, ikR: { hand: wristR, pole: [-0.8, 0.0, -0.3], rot: wave > 0.5 ? [0, 0, -10] : undefined } };
  const P2 = { ...placed, pose };
  const ex = expr ?? chewExpr(f, bites);
  // props in world space
  const bowlW = new THREE.Vector3(...toWorld(HP, HYAW, BOWL_P));
  const grip = youHand(P2, -1, [0, -0.07, 0.03]);
  const tipW = wave > 0.02
    ? youHand(P2, -1, [0, -0.2, 0.05])
    : new THREE.Vector3(...toWorld(HP, HYAW, tip));
  const dir = tipW.clone().sub(grip).normalize();
  const side = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0.2)).normalize();
  const nrm = new THREE.Vector3().crossVectors(side, dir).normalize();
  const spoonM = new THREE.Matrix4().makeBasis(side, dir, nrm).setPosition(grip);
  return (
    <>
      <You spec={spec} seed={HERO_SEED} pose={pose} t={t} position={HP} rotationY={HYAW} look={look} expr={ex} blink={blink} light={light} />
      <CerealBowl position={[bowlW.x, bowlW.y, bowlW.z]} full={0.7} />
      <Spoon matrix={spoonM} />
    </>
  );
};

// ================================================================ the burglar
export const BUR = burglarSpec;
export const BUR_SCALE = castScale(burglarSpec);
export type BurglarProps = {
  pose: PoseInput; t: number; position: V3; rotationY: number; look?: [number, number, number?];
  expr?: ExprName; blink?: number; reachL?: IK; reachR?: IK; sack?: "left" | "back" | "none"; sackSwing?: [number, number]; light?: { gain?: number; tint?: number };
};
/** the burglar with his EMPTY sack hanging from his left hand */
export const Burglar: React.FC<BurglarProps> = ({ pose, t, position, rotationY, look, expr = "wary", blink, reachL, reachR, sack = "left", sackSwing = [0, 0], light }) => {
  const P = { spec: BUR, pose, t, position, rotationY, scale: BUR_SCALE, look, reachL, reachR };
  const h = youHand(P, 1, [0, -0.08, 0.02]);
  return (
    <>
      <Person spec={BUR} seed={BURGLAR_SEED} pose={pose} t={t} position={position} rotationY={rotationY} look={look} expr={expr} blink={blink} reachL={reachL} reachR={reachR} light={light} />
      {sack === "left" ? <Sack position={[h.x, h.y, h.z]} swing={sackSwing} /> : null}
    </>
  );
};
