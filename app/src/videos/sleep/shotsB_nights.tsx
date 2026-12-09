// What If 05 "No Sleep", agent B: s3 the nights montage [SEG.s3, SEG.s4) "You get ripped. You learn guitar. You read every
// book, binge every show, and learn to cook every dish." Five quick shots, each ONE composition with one emotion, the young
// hero (focus -> pride), wall clocks at small hours. Hard cuts.
//  B3a [411, 447) the garage gym, front-on: hammer curls with big dumbbells; his arms visibly swell (<Pump>) and at "ripped"
//                 423 he holds the top of the curl, flexing, and smirks.                    clock 1:00
//  B3b [447, 481) his room: sitting on the edge of the bed, strumming an acoustic guitar (a strum every 8 frames); focus -> a
//                 grin.                                                                     "guitar" 453, clock 2:00
//  B3c [481, 517) the reading corner: in the armchair behind a paperback, a tower of finished books beside him grows
//                 taller ("book" 499); lamp, window, clock 3:00.
//  B3d [517, 547) the TV corner in profile: he flops onto the sofa with the remote ("binge" 517), the TV glows and drifts in
//                 colour, snack bowls and cans pile up on the coffee table; he laughs ("show" 535).
//  B3e [547, 598) the kitchen: he flips a pancake in a pan - a flame whoosh at "cook" 564 - then the island fills with
//                 finished dishes (pancakes, pasta, a roast, a cake; "dish" 584). Clock 3:50.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { dolly } from "../../engine/camera";
import { You, youMats } from "../../cast/You";
import type { PoseDef, PoseInput, IK, V3 } from "../../cast/rig";
import { DIM } from "../../cast/rig";
import type { ExprName } from "../../cast/face";
import { Garage, Bedroom, Living, Kitchen, LIV_INFO, KIT_INFO, BEDR_INFO } from "../../world/sleep/nights";
import { DumbbellBody, Guitar, BookTower, OpenBook, Salad, TV, SnackBowl, Can, Remote, Pan, FlyingPancake, Pancakes, Pasta, Roast, Cake, bookTop } from "../../world/sleep/nightsProps";
import { heroAt, HERO_SEED } from "./cast";
import { SEG, W } from "./timeline";
import { ss, lerp, lerp3, toP, chain, mat } from "./shotsBkit";

const A = SEG.s3, B = 447, C = 481, D = 517, E = 547, END = SEG.s4;
export const LIGHT = { gain: 1.0, tint: 0.45 };
const HERO = heroAt(0);
export const common = { look: "night" as const, ink: false, bloom: 0.7, grade: { from: "night" as const, to: "interior" as const, t: 0.5 } };
const D2R = Math.PI / 180;

/** a seated pose on a seat of height `seat` (feet planted on the floor in front, thighs level-ish) */
export const seated = (seat: number, lean = 6, o: Partial<PoseDef> = {}): PoseDef => ({
  root: [0, seat + 0.13 - DIM.pelvisY, 0], pelvis: [-4, 0, 0], spine: [lean, 0, 0], neck: [4, 0, 0], head: [2, 0, 0],
  ikFL: { ankle: [0.14, 0.08, 0.4], pole: [0.2, 0.6, 1.2], yaw: 6 }, ikFR: { ankle: [-0.14, 0.08, 0.38], pole: [-0.2, 0.6, 1.2], yaw: 6 }, ...o,
});
export const arm = (hand: V3, side: 1 | -1, pole?: V3, rot: V3 = [0, 0, 0]): IK => ({ hand, pole: pole ?? [side * 0.5, 0, -0.4], rot });

// ================================================================ B3a: curls -> drop -> double biceps
/** curl timing (absolute frames of the time base the shot runs in): start, curl period, arm growth, strain face, the drop,
 *  the double-biceps flex (in -> held), the smirk, the clock. Draft 1 (v1 time) = CURL_V1; draft 2 re-times it (shotsB2). */
export type CurlT = { a: number; period: number; grow0: number; grow1: number; strain: number; drop: number; flex0: number; flex1: number; smirk: number; clockH: number; clockM: number; proud?: number };
export const CURL_V1: CurlT = { a: A, period: 16, grow0: 417, grow1: 440, strain: A + 8, drop: 421, flex0: 422, flex1: 430, smirk: 428, clockH: 1, clockM: 0 };
const curlHand = (c: number, s: 1 | -1): IK => ({ hand: [s * lerp(0.2, 0.19, c), lerp(0.76, 1.13, c), lerp(0.04, 0.27, c)], pole: [s * 0.3, 0.2, -0.55], rot: [0, 0, 0] });
/** the double-biceps pose: upper arms out at shoulder height, fists up beside the head */
const flexHand = (s: 1 | -1): IK => ({ hand: [s * 0.41, 1.43, 0.05], pole: [s * 0.9, -0.1, -0.1], rot: [0, 0, s * 15] });
const heroCurl = (f: number, T: CurlT) => {
  const p = ((f - T.a) / T.period) * Math.PI * 2;
  const cL = 0.5 - 0.5 * Math.cos(p - 1.2), cR = 0.5 + 0.5 * Math.cos(p - 1.2);
  const u = ss(T.flex0, T.flex1, f);
  // the proud hold (draft 2): a second squeeze of the flex - fists a little higher, chest up
  const pr = T.proud !== undefined ? Math.sin(Math.PI * ss(T.proud, T.proud + 10, f)) : 0;
  const fh = (s: 1 | -1): IK => { const b = flexHand(s); return { ...b, hand: [b.hand[0] + s * 0.02 * pr, b.hand[1] + 0.03 * pr, b.hand[2]] }; };
  const mix = (a: IK, b: IK): IK => ({ hand: lerp3(a.hand, b.hand, u), pole: lerp3(a.pole!, b.pole!, u), rot: lerp3(a.rot!, b.rot!, u) });
  const k = ss(T.grow0, T.flex1, f) * 0.85 + 0.12 * pr;
  const e = chain(f, [[0, "determined"], [T.strain, "strain"], [T.smirk, "smirk"]]);
  return { reachL: mix(curlHand(cL, 1), fh(1)), reachR: mix(curlHand(cR, -1), fh(-1)), k, flex: u, pr, ...e };
};
export const CurlShot: React.FC<{ f: number; T?: CurlT }> = ({ f, T = CURL_V1 }) => {
  const h = heroCurl(f, T);
  const spec = { ...HERO, top: "tee" as const, muscle: ss(T.grow0, T.grow1, f) };
  const placed = (ff: number) => { const hh = heroCurl(ff, T); return { pose: [{ pose: "stand" }, { pose: { spine: [-4 * hh.pr, 0, 0] } as PoseDef, w: 1 }] as PoseInput, t: ff / 30, reachL: hh.reachL, reachR: hh.reachR, look: [0, 4 - 6 * hh.flex + 3 * hh.pr, 0] as [number, number, number], position: [0, 0, -1.15] as V3, rotationY: 0 }; };
  const pl = placed(f);
  // the dumbbells: in the hands until the drop, then they fall, clank on the floor and bounce once
  const held = f < T.drop;
  const m0 = youMats(placed(T.drop - 1)), m = youMats(pl);
  const fall = (s: 1 | -1) => {
    const hm = s > 0 ? m0.haL : m0.haR, o = new THREE.Vector3(0, -0.055, 0).applyMatrix4(hm);
    const t = (f - T.drop + 1) / 30, tl = Math.sqrt((2 * Math.max(0.01, o.y - 0.085)) / 9.8);
    let y = o.y - 0.5 * 9.8 * t * t;
    if (t > tl) { const tb = t - tl; y = 0.085 + Math.max(0, 0.9 * 1.0 * tb * 1.0 - 0.5 * 9.8 * tb * tb) * 0.35; }
    const drift = Math.min(1, t / tl);
    return [o.x + s * -0.1 * drift, Math.max(0.085, y), o.z + 0.1 * drift] as V3;
  };
  return (
    <>
      <Garage clockH={T.clockH} clockM={T.clockM} />
      <You spec={spec} {...pl} expr={h.expr} blink={h.blink} light={LIGHT} seed={HERO_SEED} />
      {([[m.haL, 1], [m.haR, -1]] as [THREE.Matrix4, 1 | -1][]).map(([hm, s]) => held
        ? <group key={s} matrixAutoUpdate={false} matrix={hm}><group position={[0, -0.055, 0.0]}><DumbbellBody /></group></group>
        : <group key={s} position={fall(s)} rotation={[0, s * 0.35, 0]}><DumbbellBody /></group>)}
    </>
  );
};

// ================================================================ B3b: guitar
const BED_SIT: V3 = [-0.55, 0, -1.83];
const GUITAR_AT: V3 = [BED_SIT[0] - 0.02, 0.84, BED_SIT[2] + 0.22];
const GUITAR_ROT: V3 = [0, 0, -1.2];
const guitarPt = (local: V3): V3 => {
  const m = mat(GUITAR_AT, GUITAR_ROT), v = new THREE.Vector3(...local).applyMatrix4(m);
  return [v.x, v.y, v.z];
};
const GRIN = 466;
const heroGuitar = (f: number) => {
  const strum = Math.sin(((f - B) / 8) * Math.PI * 2), swing = strum * 0.055;
  const neck = guitarPt([0.0, 0.34, 0.055]);
  const sound = guitarPt([0.0, -0.02, 0.1]);
  const lookDown = 1 - ss(GRIN - 6, GRIN + 6, f);
  const e = chain(f, [[0, "tense"], [GRIN, "smile"]]);
  const pose = seated(0.5, 8, { spine: [8 - 5 * (1 - lookDown), 0, 0] });
  const reachL: IK = { hand: toP([neck[0] + 0.01, neck[1], neck[2]], BED_SIT, 0), pole: [0.4, -0.1, -0.5], rot: [-60, 20, 0] };
  const reachR: IK = { hand: toP([sound[0] - 0.01, sound[1] + 0.03 + swing, sound[2]], BED_SIT, 0), pole: [-0.5, -0.1, -0.5], rot: [-70, -10, 0] };
  const lean = 5 * strum * 0;
  return { pose, reachL, reachR, look: [lerp(0, 8, 1 - lookDown) + lean, -26 * lookDown - 2, 0] as [number, number, number], ...e };
};
export const GuitarShot: React.FC<{ f: number }> = ({ f }) => {
  const h = heroGuitar(f);
  return (
    <>
      <Bedroom clockH={2} clockM={0} />
      <You spec={HERO} pose={h.pose} reachL={h.reachL} reachR={h.reachR} expr={h.expr} blink={h.blink} look={h.look} t={f / 30} position={BED_SIT} rotationY={0} light={LIGHT} seed={HERO_SEED} />
      <Guitar p={GUITAR_AT} rot={GUITAR_ROT} />
    </>
  );
};

// ================================================================ B3c: reading
const CHAIR = LIV_INFO.chair;
const READ_AT: V3 = [CHAIR[0] + 0.0, 0, CHAIR[2] + 0.02];
const BOOK_P: V3 = [READ_AT[0], 0.8, READ_AT[2] + 0.34];
const tower = (f: number) => 8 + 17 * ss(C + 5, C + 34, f);
const heroRead = (f: number) => {
  const pose = seated(0.5, 10, { head: [8, 0, 0], neck: [10, 0, 0] });
  const reachL: IK = { hand: toP([BOOK_P[0] + 0.26, BOOK_P[1] - 0.01, BOOK_P[2] + 0.0], READ_AT, 6), pole: [0.7, -0.2, -0.5], rot: [-80, 0, 20] };
  const reachR: IK = { hand: toP([BOOK_P[0] - 0.26, BOOK_P[1] - 0.01, BOOK_P[2] + 0.0], READ_AT, 6), pole: [-0.7, -0.2, -0.5], rot: [-80, 0, -20] };
  const e = chain(f, [[0, "curious"], [W.book + 4, "smirk"]]);
  const pageTurn = 0;
  return { pose, reachL, reachR, look: [0, -22 + 24 * ss(W.book + 2, W.book + 14, f) + pageTurn, 0] as [number, number, number], ...e };
};
const ReadShot: React.FC<{ f: number }> = ({ f }) => {
  const h = heroRead(f), n = tower(f);
  return (
    <>
      <Living clockH={3} clockM={0} tv={0} />
      <You spec={HERO} pose={h.pose} reachL={h.reachL} reachR={h.reachR} expr={h.expr} blink={h.blink} look={h.look} t={f / 30} position={READ_AT} rotationY={6} light={LIGHT} seed={HERO_SEED} />
      <OpenBook p={BOOK_P} rot={[0.22, 0, 0]} />
      <BookTower p={LIV_INFO.tower} count={n} />
      {void bookTop(n)}
    </>
  );
};

// ================================================================ B3d: binge
const SOFA = LIV_INFO.sofa, SOFA_YAW = (-Math.PI / 2 + 0.12) / D2R;
const SIT_AT: V3 = [SOFA[0] + 0.02, 0, SOFA[2] + 0.02];
const FLOP = { a: D + 1, b: D + 10 };
const TVQ = (f: number) => ({ level: 0.9 + 0.1 * Math.sin(f * 0.07), hue: f / 140 });
const heroBinge = (f: number) => {
  const u = ss(FLOP.a, FLOP.b, f);
  const bounce = f >= FLOP.b ? Math.sin((f - FLOP.b) * 0.7) * 0.012 * Math.exp(-(f - FLOP.b) / 6) : 0;
  const sit = seated(0.5, -8, { spine: [-8, 0, 0], head: [4, 0, 0] });
  const pose: PoseInput = [{ pose: "stand" }, { pose: sit, w: u }];
  // he starts a step in front of the seat and drops back into it
  const at: V3 = [lerp(SIT_AT[0] - 0.42, SIT_AT[0], ss(FLOP.a, FLOP.b - 2, f)), bounce, SIT_AT[2]];
  // facing -x (the TV): his right is -z. Remote in the right hand, pointing at the TV; the left hand rests on the thigh.
  const pt = ss(FLOP.b, FLOP.b + 6, f);
  const reachR: IK = { hand: [lerp(-0.1, -0.2, pt), lerp(0.95, 1.0, pt), 0.38], pole: [-0.5, 0, -0.4], rot: [-60, 0, 0] };
  const reachL: IK = { hand: [0.2, 0.7, 0.28], pole: [0.5, 0, -0.4], rot: [-60, 0, 0] };
  const e = chain(f, [[0, "curious"], [FLOP.b + 4, "smile"], [W.show + 2, "laugh"]]);
  const lk: [number, number, number] = [-8 * 0, 2 + 2 * Math.sin(f * 0.05), 0];
  return { pose, at, reachR: u > 0.5 ? reachR : undefined, reachL: u > 0.5 ? reachL : undefined, look: lk, ...e };
};
export const BingeShot: React.FC<{ f: number }> = ({ f }) => {
  const h = heroBinge(f), tv = TVQ(f);
  const placed = { pose: h.pose, t: f / 30, reachR: h.reachR, reachL: h.reachL, look: h.look, position: h.at, rotationY: SOFA_YAW };
  const m = youMats(placed);
  const T = LIV_INFO.table;
  const bowl = (i: number, a: number) => ss(a, a + 7, f);
  return (
    <>
      <Living clockH={3} clockM={0} tv={tv.level} tvColor={new THREE.Color().setHSL(0.58 + 0.12 * Math.sin(tv.hue * 6.28), 0.5, 0.7).getStyle()} />
      <TV p={LIV_INFO.tv} yaw={LIV_INFO.tvYaw} level={tv.level} hue={tv.hue} scroll={f * 0.0016} />
      <You spec={HERO} {...placed} expr={h.expr} blink={h.blink} light={LIGHT} seed={HERO_SEED} />
      {h.reachR ? <Remote m={m.haR} /> : null}
      <SnackBowl p={[T[0] - 0.22, 0.405, T[2] + 0.02]} pop={bowl(0, D + 12)} fill={1} />
      <SnackBowl p={[T[0] + 0.12, 0.405, T[2] - 0.08]} pop={bowl(1, D + 18)} fill={0.7} color="#d8a8a0" yaw={1} />
      <Can p={[T[0] + 0.3, 0.405, T[2] + 0.1]} pop={bowl(2, D + 15)} color="#d8433a" />
      <Can p={[T[0] - 0.05, 0.405, T[2] + 0.15]} pop={bowl(3, D + 23)} color="#2f6f8a" yaw={0.8} />
      <SnackBowl p={[T[0] - 0.4, 0.405, T[2] - 0.12]} pop={bowl(4, D + 26)} fill={0.4} color="#a8c0a0" yaw={2} />
    </>
  );
};

// ================================================================ B3e: kitchen
const KB = KIT_INFO.burner;
const COOK_AT: V3 = [0.08, 0, -2.1];
const FLIP = { up: 559, peak: 566, down: 572, whoosh: W.cook };
/** pan + hand goals in world space. The hand holds the handle end; the pan centre is 0.40 ahead of it along the pan axis. */
const panState = (f: number) => {
  const lift = ss(FLIP.up - 3, FLIP.up + 5, f) * (1 - ss(FLIP.peak, FLIP.down, f));
  const shake = ss(E, E + 10, f) * (1 - ss(FLIP.up - 4, FLIP.up, f)) * Math.sin(f * 0.8) * 0.012;
  const tilt = -0.55 * ss(FLIP.up - 2, FLIP.up + 5, f) * (1 - ss(FLIP.peak - 2, FLIP.peak + 4, f)) + 0.05 * ss(FLIP.peak + 4, FLIP.down + 4, f) * (1 - ss(FLIP.down + 4, FLIP.down + 10, f));
  const centre: V3 = [KB[0] + shake, KB[1] + 0.06 + 0.17 * lift, KB[2] + 0.0 - 0.05 * lift];
  const hand: V3 = [centre[0] - 0.01, centre[1] + 0.07 * Math.sin(-tilt * 0.9) + 0.0, centre[2] - 0.4 * Math.cos(tilt)];
  hand[1] += 0.4 * Math.sin(-tilt) * 0 ;
  return { lift, tilt, centre, hand };
};
const FLY = { a: FLIP.up + 5, b: FLIP.down - 1 };
const pancakeFly = (f: number, centre: V3): { p: V3; spin: number } | null => {
  if (f < FLY.a || f > FLY.b) return null;
  const u = (f - FLY.a) / (FLY.b - FLY.a);
  return { p: [centre[0], KB[1] + 0.12 + 0.62 * 4 * u * (1 - u), centre[2]], spin: u * Math.PI * 4 };
};
const heroCook = (f: number) => {
  const ps = panState(f);
  const reachR: IK = { hand: toP(ps.hand, COOK_AT, 0), pole: [-0.5, 0, -0.45], rot: [-85, 0, 0] };
  const sweep = ss(FLIP.down + 6, FLIP.down + 16, f);
  const reachL: IK = { hand: toP(lerp3([COOK_AT[0] + 0.3, 1.05, COOK_AT[2] + 0.1], [COOK_AT[0] + 0.5, 1.1, COOK_AT[2] + 0.3], sweep), COOK_AT, 0), pole: [0.5, 0, -0.4], rot: [-50, 0, 0] };
  const e = chain(f, [[0, "determined"], [FLIP.down + 8, "smirk"], [W.dish + 4, "smile"]]);
  const lean = 6 * ss(FLIP.up - 4, FLIP.up + 4, f) * (1 - ss(FLIP.down, FLIP.down + 8, f));
  return { pose: { spine: [6 + lean, 0, 0], neck: [4, 0, 0], hipL: [0, 0, 3], hipR: [0, 0, -3] } as PoseDef, reachR, reachL, look: [lerp(0, 12, sweep), -14 + 12 * ss(FLIP.down, FLIP.down + 10, f), 0] as [number, number, number], ps, ...e };
};
/** close = draft 2 (B6f): a lower, closer camera; the dishes cluster on the island right of the cooktop, the island front is lit */
export const CookShot: React.FC<{ f: number; close?: boolean }> = ({ f, close = false }) => {
  const h = heroCook(f), ps = h.ps;
  const fl = ss(FLIP.whoosh - 3, FLIP.whoosh + 3, f) * (1 - ss(FLIP.whoosh + 6, FLIP.whoosh + 17, f));
  const fp = pancakeFly(f, ps.centre);
  const top = KIT_INFO.island.top;
  const pop = (a: number) => ss(a, a + 7, f);
  const glowK = fl;
  return (
    <>
      <Kitchen clockH={3} clockM={50} glowK={glowK} front={close ? 1 : 0} />
      <You spec={HERO} pose={h.pose} reachL={h.reachL} reachR={h.reachR} expr={h.expr} blink={h.blink} look={h.look} t={f / 30} position={COOK_AT} rotationY={0} light={LIGHT} seed={HERO_SEED} />
      <Pan p={ps.centre} yaw={0} tilt={ps.tilt} flame={fl * 2.1} pancake={fp ? 0 : f > FLY.b ? 1 : 1} f={f} />
      {fp ? <FlyingPancake p={fp.p} spin={fp.spin} /> : null}
      {close ? <>
        <Pancakes p={[0.32, top, -0.96]} pop={pop(FLIP.down + 1)} />
        <Pasta p={[0.56, top, -0.98]} pop={pop(FLIP.down + 4)} />
        <group position={[0.74, 0, -1.4]} scale={0.8}><Roast p={[0, top / 0.8, 0]} pop={pop(FLIP.down + 7)} /></group>
        <Salad p={[0.76, top, -1.12]} pop={pop(FLIP.down + 10)} />
        <Cake p={[0.5, top, -1.36]} pop={pop(FLIP.down + 13)} />
      </> : <>
        <Pancakes p={[-0.2, top, -0.78]} pop={pop(FLIP.down + 1)} />
        <Pasta p={[0.08, top, -0.78]} pop={pop(FLIP.down + 4)} />
        <group position={[0.82, 0, 0]} scale={0.8}><Roast p={[0, top / 0.8, -1.58]} pop={pop(FLIP.down + 7)} /></group>
        <Salad p={[0.36, top, -0.78]} pop={pop(FLIP.down + 10)} />
        <Cake p={[0.64, top, -0.8]} pop={pop(FLIP.down + 13)} />
      </>}
    </>
  );
};

// ================================================================ the shots
export const shotsB3 = (): Shot[] => [
  {
    id: "B3a-curls", from: A, to: B, ...common, fov: 40,
    cam: [{ f: A, pos: dolly([0.05, 1.3, 1.7], [0.0, 1.32, 1.4], A - 6, B + 14), look: dolly([0.0, 1.2, -1.15], [0.0, 1.22, -1.15], A - 6, B + 14), fov: 40 }],
    dof: { blur: 4, focus: [0, 1.3, -1.15] },
    scene: ({ f }) => <CurlShot f={f} />,
  },
  {
    id: "B3b-guitar", from: B, to: C, ...common, fov: 42,
    cam: [{ f: B, pos: dolly([-0.3, 1.25, 1.6], [-0.4, 1.3, 1.3], B - 6, C + 14), look: dolly([-0.5, 1.1, -1.8], [-0.5, 1.12, -1.8], B - 6, C + 14), fov: 42 }],
    dof: { blur: 4, focus: [BED_SIT[0], 1.2, BED_SIT[2]] },
    scene: ({ f }) => <GuitarShot f={f} />,
  },
  {
    id: "B3c-read", from: C, to: D, ...common, fov: 48,
    cam: [{ f: C, pos: dolly([-0.8, 1.62, 2.1], [-0.82, 1.62, 1.85], C - 6, D + 14), look: dolly([-0.8, 1.05, -1.5], [-0.8, 1.07, -1.5], C - 6, D + 14), fov: 48 }],
    dof: { blur: 4, focus: [READ_AT[0], 1.25, READ_AT[2]] },
    scene: ({ f }) => <ReadShot f={f} />,
  },
  {
    id: "B3d-binge", from: D, to: E, ...common, fov: 48,
    cam: [{ f: D, pos: dolly([1.9, 1.5, 3.2], [1.93, 1.5, 3.0], D - 6, E + 14), look: dolly([1.85, 1.0, -1.4], [1.87, 1.0, -1.4], D - 6, E + 14), fov: 48 }],
    dof: { blur: 4, focus: [2.0, 1.1, -1.4] },
    scene: ({ f }) => <BingeShot f={f} />,
  },
  {
    id: "B3e-cook", from: E, to: END, ...common, fov: 58,
    cam: [{ f: E, pos: dolly([0.3, 1.52, 1.75], [0.32, 1.5, 1.55], E - 6, END + 14), look: dolly([0.3, 1.3, -1.5], [0.32, 1.3, -1.5], E - 6, END + 14), fov: 58 }],
    dof: { blur: 4, focus: [-0.1, 1.15, -1.8] },
    scene: ({ f }) => <CookShot f={f} />,
  },
];
void BEDR_INFO;
