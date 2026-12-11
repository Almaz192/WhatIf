// What If 06 "No Spacesuit": agent A's shots (videos/06-no-spacesuit/BUILD_BRIEF.md), tiling [SEG.s1, SEG.s4) = s1, s2, s3, sE, sL; hard cuts.
//  A1a [s1, hatchOpen)   inside the airlock: you float by the porthole looking out at the Earth (curious); at "space" the
//                        red lamp starts to pulse, you turn, uneasy; through the inner hatch's window the friend, back to you.
//  A1b [hatchOpen, s2)   outside, from the side: the outer hatch bursts open, the air blows out in a white frost cloud with
//                        a pen, a sticky note and the thermos, you tumble out, grab the yellow rail, the cord pays out.
//  A2  [s2, s3)          THE scale shot: close on your face (panic), one smooth pull-back until you are a tiny coral figure
//                        beside the huge station and its solar wings, the curve of the Earth below, black space above.
//  A3a [s3, A3_SPLIT)    close: holding the rail, cheeks puffed (holding the breath); at "expand" the chest swells, alarm at "tear".
//  A3b [A3_SPLIT, sE)    you blow it all out: a breath that freezes into a slow drifting cloud of glittering ice crystals.
//  E1  [sE, E_SPLIT)     drifted out from the hatch, black sky + Earth: your ears pop (hands to ears, two comic rings), the
//                        belly gurgles and bulges, you look down, alarmed.
//  E2  [E_SPLIT, sL)     wider, side-ish 3/4: a tiny frozen burp puff from the mouth and one from behind; embarrassed.
//  L   [sL, s4)          one slow push-in: the chest becomes an X-ray card (world/space/xray.tsx): lungs, heart, vessels;
//                        air chevrons flow in, flip at "backwards"; at "pull" red oxygen dots leave the vessels, run up the
//                        windpipe and out of the mouth into space as red glints; the blood turns bluish, the face goes pale.
import React from "react";
import * as THREE from "three";
import { getInputProps } from "remotion";
import type { Shot } from "../../engine/Stage";
import { You, youHarness, youMouth, youHead, youPoint, type YouSpec } from "../../cast/You";
import type { ExprName } from "../../cast/face";
import type { PoseInput, IK } from "../../cast/rig";
import { SpaceBackdrop, SpaceSky, SPACE_GRADE } from "../../world/space/backdrop";
import { Station } from "../../world/space/station";
import { AirlockLights, Pen, StickyNote, Thermos } from "../../world/space/airlock";
import { AIR, HATCH, PORTHOLE, RAIL, WINCH } from "../../world/space/layout";
import { Particles, burstParticles, breathParticles, type Particle } from "../../world/space/fxA";
import { XRayChest, beatAt, o2Glints } from "../../world/space/xray";
import { HERO, HERO_SEED, SafetyCord, keyToward } from "./cast";
import { SEG, W } from "./timeline";

type V3 = [number, number, number];
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const D2R = Math.PI / 180;
/** switch expression a -> b on a blink closed at frame `at` (never crossfade two different eye shapes) */
const swap = (f: number, at: number, a: ExprName, b: ExprName): { expr: ExprName; blink?: number } =>
  ({ expr: f < at ? a : b, blink: Math.abs(f - at) <= 1 ? 1 : Math.abs(f - at) === 2 ? 0.5 : undefined });   // 5 frames, 3 closed
/** several swaps in a row: [[frame, expr], ...] (the first entry's frame is ignored) */
const exprSeq = (f: number, seq: [number, ExprName][]) => {
  for (let i = 1; i < seq.length; i++) if (Math.abs(f - seq[i][0]) < 3) return swap(f, seq[i][0], seq[i - 1][1], seq[i][1]);
  let cur = seq[0][1];
  for (let i = 1; i < seq.length; i++) if (f >= seq[i][0]) cur = seq[i][1];
  // natural blinks (both eyes) every ~2.8 s, skipped right next to an expression change
  const d = (f + 31) % 83, near = seq.some(([at], i) => i > 0 && Math.abs(f - at) < 8);
  return { expr: cur, blink: !near && d < 5 ? [0.5, 1, 1, 1, 0.5][d] : undefined };
};
const mixHex = (a: string, b: string, k: number) => {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const c = (sh: number) => Math.round(((pa >> sh) & 255) * (1 - k) + ((pb >> sh) & 255) * k);
  return `#${((c(16) << 16) | (c(8) << 8) | c(0)).toString(16).padStart(6, "0")}`;
};
/** world point -> person space of a <You position rotationY> */
const toPerson = (w: V3, pos: V3, rotY: number): V3 => {
  const v = new THREE.Vector3(w[0] - pos[0], w[1] - pos[1], w[2] - pos[2]).applyAxisAngle(new THREE.Vector3(0, 1, 0), -rotY * D2R);
  return [v.x, v.y, v.z];
};
/** QA only: --props='{"noFx":true}' hides the frost cloud (to check the hero against the hatch rim) */
const NOFX = !!(getInputProps() as { noFx?: boolean }).noFx;
const A1_SPLIT = W.hatchOpen;
const A1_END = SEG.sM;   // v3: the myths follow the blow-out
/** A1a camera: out in front of the porthole, swung `beta` deg below its normal (around the airlock axis), `d` m away;
 *  the look point is lifted `lift` m (screen-up), so the porthole sits low in the frame and black space fills the top */
const PH_VIEW = (d: number, beta: number, lift: number, side = 0) => {
  const n = new THREE.Vector3(...PORTHOLE.normal).normalize().applyAxisAngle(new THREE.Vector3(0, 0, 1), -beta * D2R);
  const u = new THREE.Vector3(-n.y, n.x, 0);   // screen-up (perpendicular to the view, in the xy plane)
  const c = new THREE.Vector3(...PORTHOLE.center);
  const pos = c.clone().addScaledVector(n, d).add(new THREE.Vector3(0, 0, side));
  const look = c.clone().addScaledVector(u, lift).add(new THREE.Vector3(0, 0, side * 0.2));
  return { pos: [pos.x, pos.y, pos.z] as V3, look: [look.x, look.y, look.z] as V3 };
};
const A1A_SUN: V3 = [-0.35, 0.55, -0.76];   // sun from behind / above: the hull here is in shade (earthshine only), rim-lit edge          // 64
const A3_SPLIT = W.breatheOut - 13;

// ================================================================ the hero holding the rail (A1b end, A2, A3)
/** where you hang on: beside the airlock, near the hatch end, facing out (+z) a little toward +x, right hand on the rail */
const HOLD_POS: V3 = [5.86, -1.15, 5.02];
const HOLD_ROT = 5;
const RAIL_GRIP: V3 = [RAIL.b[0] + 0.02, RAIL.b[1] + 0.03, RAIL.b[2] - 0.38];
const holdReachR = (pos: V3, rot: number): IK => ({ hand: toPerson(RAIL_GRIP, pos, rot), pole: [-0.9, 0.6, -0.4], rot: [-60, 0, -80] });
/** the cord: from the harness D-ring, out over the hatch rim, into the airlock to the winch */
const cordFrom = (harness: THREE.Vector3, t: number, slack: number, out = 1) => (
  <SafetyCord from={harness} via={[[HATCH.cordExit[0] + 0.05 + 0.3 * out, HATCH.cordExit[1] - 0.05 * out, HATCH.cordExit[2] + 0.08 + 0.27 * out], HATCH.cordExit, [AIR.x + 0.25, -0.5, AIR.zOut - 0.4]]} to={[WINCH[0] + 0.12, WINCH[1] + 0.05, WINCH[2]]} slack={slack} bend={[0.25, -0.35, 1]} t={t} />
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
      {cordFrom(h, props.t, 0.32)}
    </>
  );
};

// ================================================================ A1a: inside the airlock
/** you float inside, bent over to the porthole (it is low on the +x wall, tilted to the Earth): pelvis IN_PELVIS, facing
 *  +x, body tilted far forward, head tipped back up to look out; at "space" the red lamp blinks, you pull back from the
 *  glass, alarmed, and turn your head toward the outer hatch. Seen from OUTSIDE, through the porthole. */
const IN_PELVIS: V3 = [PORTHOLE.center[0] - 0.76, PORTHOLE.center[1] + 0.0, PORTHOLE.center[2] + 0.02];
const pulseAt = (f: number) => (f < W.space ? 0 : 0.5 + 0.5 * Math.cos(((f - W.space) / 30) * Math.PI * 2 * 1.4 + Math.PI));
const inside = (f: number) => {
  const t = f / 30;
  const back = ss(W.space + 2, W.space + 16, f), turn = ss(W.spacesuit - 8, W.spacesuit + 4, f);
  const lean = lerp(66, 56, back) * D2R, rot = (90 - 6 * turn) * D2R;
  const P: V3 = [IN_PELVIS[0] - 0.07 * back + 0.015 * Math.sin(t * 0.8), IN_PELVIS[1] + 0.015 * Math.sin(t * 0.6 + 1), IN_PELVIS[2] + 0.02 * Math.sin(t * 0.5 + 2)];
  const eul = new THREE.Euler(lean, rot, 0.03 * Math.sin(t * 0.7), "YXZ");
  const look: [number, number, number] = [lerp(6, -38, turn), lerp(30, 26, back) - 4 * turn, lerp(-3, 4, turn)];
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
  // a curve that leaves the airlock straight along +z through the middle of the hatch, then bends toward the rail
  const u = ss(OUT0 + 2, OUT0 + 34, f), v = ss(OUT0 + 26, OUT0 + 52, f);
  const a: V3 = [AIR.x, -0.12, AIR.zEnd - 0.75], c: V3 = [AIR.x + 0.05, -0.1, AIR.zEnd + 0.9], b: V3 = [AIR.x + 1.35, -0.12, AIR.zEnd + 0.98];
  const k0 = (1 - u) * (1 - u), k1 = 2 * u * (1 - u), k2 = u * u;
  const fly: V3 = [a[0] * k0 + c[0] * k1 + b[0] * k2, a[1] * k0 + c[1] * k1 + b[1] * k2, a[2] * k0 + c[2] * k1 + b[2] * k2];
  const hold: V3 = [HOLD_POS[0], HOLD_POS[1] + 0.86, HOLD_POS[2]];
  return lerp3(fly, hold, v);
};
const outRot = (f: number): V3 => {
  // blown out HEAD FIRST (body along +z, so it fits the 1.1 m hatch), then tumbling upright onto the rail
  const u = ss(OUT0 + 18, OUT0 + 34, f), v = ss(OUT0 + 30, OUT0 + 56, f);
  return [lerp(lerp(80, 35, u), 0, v) * D2R, lerp(lerp(0, 30, u), HOLD_ROT, v) * D2R, lerp(lerp(0, -30, u), 0, v) * D2R];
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
      {cordFrom(h, t, lerp(0.12, 0.32, ss(OUT0 + 20, OUT0 + 60, f)), ss(OUT0 + 6, OUT0 + 30, f))}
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
      <Thermos position={fly([2.9, -2.1, 2.0], 0.5, 0.0)} rotation={[0.4 + t * 1.6, t * 0.6, 0.9 + t * 0.9]} />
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
const A2_D0 = 1.35, A2_D1 = 62, A2_TAN = Math.tan(22 * D2R);
/** constant-ratio dolly (the apparent speed stays even across the whole shot), softened only in the first / last frames */
// dolly progress retimed from the QA speed measurement so the on-screen speed stays even (~9 px/frame) across the shot
const A2_E = [0, 0.0543, 0.1225, 0.203, 0.2837, 0.3615, 0.4289, 0.4878, 0.5455, 0.5954, 0.6403, 0.6871, 0.735, 0.7898, 0.8583, 0.9269, 1];
const a2u = (f: number) => {
  const x = clamp01((f - A2.a) / (A2.b - A2.a - 1)) * (A2_E.length - 1), i = Math.min(A2_E.length - 2, Math.floor(x)), t = x - i;
  const p0 = A2_E[Math.max(0, i - 1)], p1 = A2_E[i], p2 = A2_E[i + 1], p3 = A2_E[Math.min(A2_E.length - 1, i + 2)];
  const m1 = (p2 - p0) / (i > 0 ? 2 : 1), m2 = (p3 - p1) / (i + 2 < A2_E.length ? 2 : 1);
  return (2 * t ** 3 - 3 * t * t + 1) * p1 + (t ** 3 - 2 * t * t + t) * m1 + (-2 * t ** 3 + 3 * t * t) * p2 + (t ** 3 - t * t) * m2;
};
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

// ================================================================ sE / sL: drifted out from the hatch, black sky + Earth
const E_SPLIT = W.wayOut - 7;          // 531: wider for "both ways"
const FREE_POS: V3 = [5.0, -0.95, 7.0];
type FreeOpts = { f: number; rot: number; look?: [number, number, number?]; ears?: number; belly?: number; hands?: number; spec?: YouSpec };
const freeBase = (f: number, rot: number, look?: [number, number, number?]) => {
  const t = f / 30;
  const pos: V3 = [FREE_POS[0] + 0.03 * Math.sin(t * 0.6), FREE_POS[1] + 0.03 * Math.sin(t * 0.5 + 1), FREE_POS[2] + 0.02 * Math.sin(t * 0.4 + 2)];
  return { pose: "float" as PoseInput, t, position: pos, rotationY: rot + 2 * Math.sin(t * 0.35), look };
};
/** the free-floating hero with optional hands on the ears (ears 0..1) or on the belly (hands 0..1) */
const freeProps = (o: FreeOpts) => {
  const b = freeBase(o.f, o.rot, o.look);
  const p0 = { ...b, position: [0, 0, 0] as V3, rotationY: 0 };
  const layers: PoseInput = [{ pose: "float", t: b.t }];
  const ear = (sd: 1 | -1) => { const v = youPoint(p0, "head", [sd * 0.2, 0.17, -0.01]); return [v.x + sd * 0.05, v.y - 0.075, v.z - 0.01] as V3; };
  const bel = (sd: 1 | -1) => { const v = youPoint(p0, "pelvis", [sd * 0.075, 0.13, 0.15]); return [v.x + sd * 0.02, v.y - 0.02, v.z + 0.06] as V3; };
  if ((o.ears ?? 0) > 0.001) layers.push({ pose: { ikL: { hand: ear(1), pole: [0.7, 1.1, -0.3] }, ikR: { hand: ear(-1), pole: [-0.7, 1.1, -0.3] } }, w: o.ears, mask: "arms" });
  if ((o.hands ?? 0) > 0.001) layers.push({ pose: { ikL: { hand: bel(1), pole: [0.6, 0.9, -0.4] }, ikR: { hand: bel(-1), pole: [-0.6, 0.9, -0.4] } }, w: o.hands, mask: "arms" });
  return { ...b, pose: layers };
};
const FreeHero: React.FC<FreeOpts & { expr: { expr: ExprName; blink?: number }; children?: React.ReactNode }> = (o) => {
  const p = freeProps(o);
  return (
    <>
      <You spec={o.spec ?? HERO} seed={HERO_SEED} {...p} {...o.expr} belly={o.belly} />
      {cordFrom(youHarness(p), p.t, 0.5)}
    </>
  );
};
const freeHead = (f: number, rot: number) => { const h = youHead(freeBase(f, rot)); return [h.x, h.y, h.z] as V3; };
const freeChest = (f: number, rot: number) => { const h = youPoint(freeBase(f, rot), "spine", [0, 0.12, 0]); return [h.x, h.y, h.z] as V3; };
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const E1_ROT = (f: number) => lerp(-58, -50, ss(SEG.sE, E_SPLIT, f));
const E2_ROT = (f: number) => lerp(-42, -36, ss(E_SPLIT, SEG.sL, f));
const L_ROT = -62;
/** comic "pop" rings at both ears: expand and fade in ~10 frames */
const popRings = (f: number, at: number, p: ReturnType<typeof freeProps>): Particle[] => {
  const age = (f - at + 2) / 16;   // grows over 16 frames: fades in over 4, out over the rest
  if (age <= 0 || age >= 1) return [];
  return ([1, -1] as const).map((sd) => { const v = youPoint(p, "head", [sd * 0.24, 0.18, 0]); return { p: [v.x, v.y, v.z] as V3, s: 0.07 + 0.2 * age, a: ss(0, 0.25, age) * (1 - ss(0.45, 1, age)), c: [1, 0.97, 0.85] as V3 }; });
};
const paleSpec = (k: number): YouSpec => { const q = Math.round(k * 8) / 8; return q <= 0 ? HERO : { ...HERO, skin: mixHex(HERO.skin, "#cfd6d8", 0.5 * q) }; };

// ================================================================ the shots
const spaceShot = (o: Partial<Shot> & Pick<Shot, "id" | "from" | "to" | "cam" | "scene">): Shot => ({ look: "day", grade: SPACE_GRADE, ink: false, bloom: 0.7, fov: 40, ...o });

export const shotsA = (): Shot[] => [
  // ---------------- A1a through the porthole (from outside)
  spaceShot({
    id: "A1a-porthole", from: SEG.s1, to: A1_SPLIT, fov: 18,
    cam: [
      { f: SEG.s1, ...PH_VIEW(6.4, 21, 0.68, 0.2) },
      { f: SEG.s1, dur: A1_SPLIT - SEG.s1, ...PH_VIEW(5.9, 21, 0.63, 0.18) },
    ],
    dof: { blur: 3, focus: (f: number) => inHead(f) },
    scene: ({ f }) => (
      <>
        <AirlockLights lamp="red" pulse={pulseAt(f)} alarm={f >= W.space ? 1 : 0} intensity={0.5} />
        <SpaceBackdrop stars={1} lights={{ shadows: false, sunDir: A1A_SUN, earthI: 0.55 }} />
        <Station hatch={0} airlockInterior lamp="red" pulse={pulseAt(f)} />
        <HeroInside f={f} />
      </>
    ),
  }),
  // ---------------- A1b out of the hatch (side view)
  spaceShot({
    id: "A1b-blowout", from: A1_SPLIT, to: A1_END, fov: 46,
    cam: [
      { f: A1_SPLIT, pos: [AIR.x + 3.1, 1.0, 12.4], look: [AIR.x + 1.0, -0.3, 5.4] },
      { f: A1_SPLIT, dur: A1_END - A1_SPLIT, pos: [AIR.x + 3.0, 0.9, 12.0], look: [AIR.x + 1.05, -0.3, 5.4] },
    ],
    dof: { blur: 2, focus: [AIR.x + 1.3, 0, 5.6] },
    scene: ({ f }) => {
      const tb = (f - A1_SPLIT) / 30;
      const hatch = ss(A1_SPLIT - 3, A1_SPLIT + 6, f) * 0.94 + 0.06 * ss(A1_SPLIT + 6, A1_SPLIT + 20, f);
      return (
        <>
          <SpaceBackdrop shadowTarget={[AIR.x + 1, 0, 5.5]} shadowSize={5} />
          <Station hatch={hatch} lamp="red" thermos={false} />
          <HeroOut f={f} />
          <Debris f={f} />
          {NOFX ? null : <Particles items={burstParticles([AIR.x, 0, AIR.zEnd - 0.1], [0.25, 0.05, 1], tb, 80)} />}
        </>
      );
    },
  }),
    // ---------------- v3 myths: STUB [SEG.sM, SEG.s2)
  spaceShot({ id: "M-stub", from: SEG.sM, to: SEG.s2, cam: [{ f: SEG.sM, pos: [0, 0, 10], look: [0, 0, 0] }], scene: () => <SpaceBackdrop /> }),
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
          <Station hatch={0.94} lamp="red" thermos={false} />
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
          <Station hatch={0.94} lamp="red" thermos={false} />
          <HeroHold f={f} expr={expr} cheeks={cheeks} chest={chest} look={[-8, -4 - 8 * ss(W.expand, W.expand + 14, f), 0]} />
        </>
      );
    },
  }),
  // ---------------- A3b blowing out
  spaceShot({
    id: "A3b-blow", from: A3_SPLIT, to: SEG.sE, fov: 40,
    cam: [
      { f: A3_SPLIT, pos: headOff([1.12, -0.52, 0.74]), look: headOff([-0.03, 0.1, 0.05]) },
      { f: A3_SPLIT, dur: SEG.sE - A3_SPLIT, pos: headOff([1.18, -0.55, 0.8]), look: headOff([-0.04, 0.12, 0.06]) },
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
          <Station hatch={0.94} lamp="red" thermos={false} />
          <HeroHold f={f} expr={expr} cheeks={cheeks} chest={chest} look={look} />
          <Particles items={br.puff} order={6} />
          <Particles items={br.ice} kind="spark" order={7} />
        </>
      );
    },
  }),
  // ---------------- E1 ears pop, belly gurgles
  spaceShot({
    id: "E1-ears", from: SEG.sE, to: E_SPLIT, fov: 35,
    cam: [
      { f: SEG.sE, pos: add(freeHead(SEG.sE, -58), [-1.75, 0.3, 0.34]), look: add(freeHead(SEG.sE, -58), [0, -0.24, 0]) },
      { f: SEG.sE, dur: E_SPLIT - SEG.sE, pos: add(freeHead(SEG.sE, -58), [-1.58, 0.28, 0.31]), look: add(freeHead(SEG.sE, -58), [0, -0.26, 0]) },
    ],
    dof: { blur: 4, focus: (f: number) => freeHead(f, E1_ROT(f)) },
    scene: ({ f }) => {
      const rot = E1_ROT(f), t = f / 30;
      const ears = ss(SEG.sE - 12, W.pop + 4, f) * (1 - ss(W.belly + 14, W.belly + 18, f));   // slow, no 2-3 frame arm swings
      const hands = ss(W.belly - 18, W.belly + 12, f);   // straight from the ears to the belly (overrides the ears layer)
      const belly = ss(W.belly - 2, W.belly + 12, f) * (0.75 + 0.25 * Math.sin(t * 7) * Math.sin(t * 2.3));
      const look: [number, number, number] = [6, lerp(-2, -30, ss(W.belly, W.belly + 10, f)), 0];
      const expr = exprSeq(f, [[SEG.sE, "scared"], [W.pop, "braceShut"], [W.pop + 16, "alarm"], [W.belly + 3, "scared"], [W.forces + 2, "panic"]]);
      const p = freeProps({ f, rot, look, ears });
      const head = freeHead(f, rot), cam = add(freeHead(SEG.sE, -58), [-1.65, 0.3, 0.32]);
      return (
        <>
          <SpaceBackdrop shadowTarget={head} shadowSize={3} lights={{ sunDir: keyToward(cam, head, 0.65) }} />
          <FreeHero f={f} rot={rot} look={look} ears={ears} hands={hands} belly={belly} expr={expr} />
          <Particles items={popRings(f, W.pop, p)} kind="ring" order={8} />
        </>
      );
    },
  }),
  // ---------------- E2 both ways
  spaceShot({
    id: "E2-both", from: E_SPLIT, to: SEG.sL, fov: 35,
    cam: [
      { f: E_SPLIT, pos: add(FREE_POS, [-3.15, 1.5, 0.3]), look: add(FREE_POS, [0, 0.92, 0.02]) },
      { f: E_SPLIT, dur: SEG.sL - E_SPLIT, pos: add(FREE_POS, [-2.95, 1.48, 0.28]), look: add(FREE_POS, [0, 0.92, 0.02]) },
    ],
    dof: { blur: 2, focus: add(FREE_POS, [0, 1.0, 0]) },
    scene: ({ f }) => {
      const rot = E2_ROT(f);
      const hands = 1 - ss(W.both - 2, W.both + 16, f);
      const belly = 1 - ss(W.ways, W.ways + 10, f);
      const look: [number, number, number] = [lerp(-4, 22, ss(W.ways + 2, W.ways + 14, f)), lerp(-24, -6, ss(W.both, W.both + 10, f)), 0];
      const expr = exprSeq(f, [[E_SPLIT, "panic"], [W.both, "alarm"], [W.ways + 3, "embarrassed"]]);
      const p = freeProps({ f, rot, look, hands });
      const m = youMouth(p);
      const burp = breathParticles([m.pos.x, m.pos.y, m.pos.z], [m.dir.x, m.dir.y + 0.15, m.dir.z], (f - W.both - 1) / 30, 0.22, 0.32);
      const bo = youPoint(p, "pelvis", [0, -0.05, -0.17]), bd = youPoint(p, "pelvis", [0, -0.2, -0.6]).sub(bo).normalize();
      const fart = breathParticles([bo.x, bo.y, bo.z], [bd.x, bd.y, bd.z], (f - W.ways - 1) / 30, 0.22, 0.32);
      const head = freeHead(f, rot), cam = add(FREE_POS, [-3.05, 1.5, 0.3]);
      return (
        <>
          <SpaceBackdrop shadowTarget={add(FREE_POS, [0, 0.9, 0])} shadowSize={3} lights={{ sunDir: keyToward(cam, head, 0.65) }} />
          <FreeHero f={f} rot={rot} look={look} hands={hands} belly={belly} expr={expr} />
          <Particles items={[...burp.puff, ...fart.puff]} order={6} />
          <Particles items={[...burp.ice, ...fart.ice]} kind="spark" order={7} />
        </>
      );
    },
  }),
  // ---------------- L: X-ray chest - flow flips at "backwards", oxygen pulled out from "pull" (one slow push-in)
  spaceShot({
    id: "L-xray", from: SEG.sL, to: SEG.s4, fov: 38,
    cam: [
      { f: SEG.sL, pos: add(freeChest(SEG.sL, L_ROT), [-1.9, 0.3, 0.36]), look: add(freeChest(SEG.sL, L_ROT), [0, 0.2, 0.02]) },
      { f: SEG.sL, dur: SEG.s4 - SEG.sL, pos: add(freeChest(SEG.sL, L_ROT), [-1.42, 0.26, 0.48]), look: add(freeChest(SEG.sL, L_ROT), [0, 0.27, 0.09]) },
    ],
    dof: { blur: 3, focus: (f: number) => freeChest(f, L_ROT) },
    scene: ({ f }) => {
      const t = f / 30;
      const pale = ss(W.pull + 4, W.blood + 10, f);
      const flip = ss(W.backwards, W.backwards + 12, f), pull = ss(W.pull - 6, W.pull + 8, f);
      const look: [number, number, number] = [lerp(lerp(4, -8, flip), -6, pull), lerp(lerp(-6, -22, flip), 4, pull), 0];
      const expr = exprSeq(f, [[SEG.sL, "scared"], [W.backwards, "alarm"], [W.backwards + 22, "scared"], [W.pull, "panic"], [W.blood, "scared"]]);
      const p = freeProps({ f, rot: L_ROT, look });
      const m = youMouth(p);
      const flow = lerp(1, -1, ss(W.backwards - 2, W.backwards + 4, f));
      const cam = add(freeChest(SEG.sL, L_ROT), [-1.6, 0.28, 0.42]);
      return (
        <>
          <SpaceBackdrop shadowTarget={freeChest(f, L_ROT)} shadowSize={3} lights={{ sunDir: keyToward(cam, freeChest(f, L_ROT), 0.65) }} />
          <FreeHero f={f} rot={L_ROT} look={look} expr={expr} spec={paleSpec(pale)} />
          <XRayChest placed={p} reveal={ss(SEG.sL + 3, SEG.sL + 20, f)} flow={flow} o2={ss(W.pull, W.pull + 16, f)} blue={0.85 * ss(W.pull + 6, SEG.s4, f)}
            beat={beatAt(t, 84 + 20 * ss(W.pull, SEG.s4, f))} breath={lerp(0.5 + 0.35 * Math.sin(t * 2.2), 0.2, ss(W.backwards, W.backwards + 30, f))} t={t} />
          <Particles items={o2Glints(m.pos, new THREE.Vector3(0.1, 0.5, 1), t, ss(W.pull + 8, W.pull + 24, f))} kind="spark" order={7} />
        </>
      );
    },
  }),
];
/** frames of agent A's key sound events */
export const A_EVENTS = { alarmOn: W.space, hatchOpen: W.hatchOpen, grabRail: W.hatchOpen + 30, holdBreath: W.hold, chestSwell: W.expand, tear: W.tear, blowOut: W.breatheOut - 2, earPop: W.pop, bellyGurgle: W.belly, burp: W.both + 1, fart: W.ways + 1, flowFlip: W.backwards, o2Out: W.pull };
