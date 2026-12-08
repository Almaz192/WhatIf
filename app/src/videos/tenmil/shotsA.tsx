// What If 04 "Ten Million": agent A's shots (videos/04-ten-million/BUILD_BRIEF.md). Segments s1 [0, 150), s8 [1155, 1272).
// s1 lives in the city of world/last (read-only) on a morning: the south sidewalk of the east-west street (z = 0), the
// hero waits at the curb with a coffee, facing north across the street. The s8 shots are in shotsA8.tsx.
//   A1-bump [0, 40)    side view from the west, low on the sidewalk: the armored truck drives east past him, its rear
//                      wheels slam into a pothole (f0), the rear doors burst open, four cash bags slide out, tumble and
//                      skid into the gutter at his feet (landing 17-24, "found" 15); he flinches, then gasps.
//   A1-grab [40, 90)   front-on from the street, the bags in the foreground: he stares, looks right (the truck is gone),
//                      left (nobody), drops his coffee (70), steps to the curb edge, squats and grips two bags (80),
//                      lifts them (86) - cut on the lift.
//   A1-run  [90, 150)  front-on tracking (the camera backs down the east sidewalk of the north-south street ahead of
//                      him): he runs toward us loaded with the four bags (two on his back, two in his hands); behind
//                      him patrol cars brake into the crossroad with red-blue lights (first in view by "cop" 95, second
//                      from 110); he glances back, panicked (112-130).
// Sound cues: bump 0, doors bang 3, bags thud 17/19/21/24, coffee drop 74 (splash 78), grunt 86, sirens from 90, tyre
// screech car 1 ~100-114, car 2 ~118-130, footsteps 90-150.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { You, youMats, youHand } from "../../cast/You";
import { POSES } from "../../cast/rig";
import type { PoseDef, PoseInput } from "../../cast/rig";
import type { ExprName } from "../../cast/face";
import { City } from "../../world/last/city";
import { Car } from "../../world/last/cars";
import { Sky } from "../../world/last/sky";
import { CashBag, BAG, bagTop, bagGrip } from "../../world/ten/money";
import { ArmoredTruck, TRUCK } from "../../world/ten/truck";
import { StreetRig, MORNING, Pothole, PoliceCar, CoffeeCup, CoffeeSpill, Hydrant } from "../../world/ten/street";
import { shotsA8 } from "./shotsA8";
import { heroAt } from "./hero";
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
const exprSeq = (f: number, seq: [number, ExprName][]): { expr: ExprName; blink?: number } => {
  let e = seq[0][1], blink: number | undefined;
  for (let i = 1; i < seq.length; i++) {
    const [at, x] = seq[i];
    if (f >= at) e = x;
    if (Math.abs(f - at) < 3) blink = 1 - Math.abs(f - at) / 3;
  }
  return { expr: e, blink };
};

// ================================================================ s1 layout (city frame)
const F = { grab: 40, run: 90, drop: 70, squat: 76, grip: 82, lift: 85 };
const SIDEWALK = 0.15;
const HERO0: V3 = [21.15, SIDEWALK, 6.6];          // waiting at the curb (the curb face is at z = 6)
const HERO1: V3 = [21.15, SIDEWALK, 6.22];         // at the curb edge to grab the bags
const HERO_YAW = 180;                               // facing north, across the street
const TZ = 4.0;                                     // truck centre line (eastbound lane, close to the curb)
const TV = 8.0;                                     // truck speed m/s
const TX0 = 20.4;                                   // truck centre x at frame 0
const truckX = (f: number) => TX0 + (TV * f) / 30;
const POTHOLE: V3 = [TX0 - 1.75 + 0.05, 0, TZ + 0.82];   // under the right rear wheels at frame 0
/** truck body motion after the rear wheels drop into the pothole at frame 0 */
const bump = (f: number) => {
  const u = f + 1.5;
  if (u <= 0) return { pitch: 0, lift: 0, rollZ: 0 };
  const k = Math.exp(-u / 6.5), w = Math.sin(u * 0.85);
  return { pitch: 0.03 * k * -w, lift: 0.04 * k * -w + 0.015 * k, rollZ: 0.022 * k * w };
};
/** rear doors: they burst open on the jolt and swing wide, flapping */
const doorAt = (f: number, d: number) => clamp01(ss(1 + d, 6 + d, f) * (0.86 + 0.1 * Math.sin((f - 6 - d) * 0.45) * Math.exp(-Math.max(0, f - 6 - d) / 12)));
/** truck local (x, y, z) -> world (it drives toward +x: yaw 90 deg) */
const truckW = (f: number, p: V3): V3 => [truckX(f) + p[2], p[1], TZ - p[0]];

// ---------------------------------------------------------------- the four bags
type BagPath = { inTruck: V3; te: number; R: V3; yaw1: number; tumble: number; seed: number };
const SLIDE = 6.0;   // m/s backward relative to the truck as they slide out
const BAGS: BagPath[] = [
  { inTruck: [-0.42, TRUCK.floorY, TRUCK.rearZ + 0.36], te: 2, R: [20.7, 0, 5.6], yaw1: 0.12, tumble: 0, seed: 1 },
  { inTruck: [0.4, TRUCK.floorY, TRUCK.rearZ + 0.36], te: 3, R: [21.62, 0, 5.62], yaw1: -0.14, tumble: 1, seed: 2 },
  { inTruck: [-0.38, TRUCK.floorY + BAG.H + 0.005, TRUCK.rearZ + 0.4], te: 3.5, R: [19.85, 0, 5.52], yaw1: 0.2, tumble: 1, seed: 3 },
  { inTruck: [0.3, TRUCK.floorY, TRUCK.rearZ + 0.98], te: 5, R: [22.5, 0, 5.45], yaw1: -0.3, tumble: 0, seed: 4 },
];
/** a bag's world placement at frame f: in the truck, sliding out, falling (tumbling), landing, skidding to rest */
function bagAt(b: BagPath, f: number): { pos: V3; rot: V3; landed: number } {
  const yaw0 = Math.PI / 2;
  const tExit = b.te + ((b.inTruck[2] - TRUCK.rearZ + BAG.D / 2 + 0.04) / SLIDE) * 30;   // its centre leaves the sill
  if (f <= tExit) {
    // it accelerates out of the box so its centre leaves the sill exactly at tExit
    const u = Math.max(0, f - b.te) / 30, k = (tExit - b.te) / 30, run = b.inTruck[2] - TRUCK.rearZ + BAG.D / 2 + 0.04;
    const z = f < b.te ? b.inTruck[2] : b.inTruck[2] - run * (u / k) ** 1.6;
    return { pos: truckW(f, [b.inTruck[0], b.inTruck[1] + bump(f).lift, z]), rot: [0, yaw0, 0], landed: 0 };
  }
  const E = truckW(tExit, [b.inTruck[0], b.inTruck[1] + bump(tExit).lift, TRUCK.rearZ - BAG.D / 2 - 0.04]);
  const T = Math.sqrt((2 * E[1]) / 9.8) * 30, tl = tExit + T;
  const L: V3 = [b.R[0] - 0.55, 0, b.R[2] - 0.22];
  const tumble = (t: number) => b.tumble * 2 * Math.PI * ss(tExit, tl + 2, t);
  if (f < tl) {
    const u = (f - tExit) / T, s = (f - tExit) / 30;
    return { pos: [lerp(E[0], L[0], u), Math.max(0, E[1] - 4.9 * s * s), lerp(E[2], L[2], u)], rot: [tumble(f), lerp(yaw0, (yaw0 + b.yaw1) / 2, u), 0], landed: 0 };
  }
  const v = (f - tl) / 8, k = 1 - (1 - clamp01(v)) ** 2;
  const hop = f - tl < 5 ? 0.05 * Math.sin((Math.PI * (f - tl)) / 5) : 0;
  return { pos: [lerp(L[0], b.R[0], k), hop, lerp(L[2], b.R[2], k)], rot: [tumble(f), lerp((yaw0 + b.yaw1) / 2, b.yaw1, k), 0], landed: 1 };
}
/** a bag placed by its centre (pos is the bottom centre at rest; the tumble rotates about the middle) */
const FlyingBag: React.FC<{ b: BagPath; f: number; fill?: number; carry?: number }> = ({ b, f, carry = 0 }) => {
  const s = bagAt(b, f);
  const c = bagTop(1) / 2;
  return (
    <group position={[s.pos[0], s.pos[1] + c, s.pos[2]]} rotation={[0, s.rot[1], 0]}>
      <group rotation={[s.rot[0], 0, 0]}><CashBag position={[0, -c, 0]} seed={b.seed} carry={carry} /></group>
    </group>
  );
};

// ---------------------------------------------------------------- hero poses
/** person space -> world for a person at P facing yaw deg */
const toWorld = (P: V3, yaw: number, p: V3): V3 => { const a = yaw * D2R; return [P[0] + p[0] * Math.cos(a) + p[2] * Math.sin(a), P[1] + p[1], P[2] - p[0] * Math.sin(a) + p[2] * Math.cos(a)]; };
const toPerson = (P: V3, yaw: number, w: V3): V3 => { const a = yaw * D2R, x = w[0] - P[0], z = w[2] - P[2]; return [x * Math.cos(a) - z * Math.sin(a), w[1] - P[1], x * Math.sin(a) + z * Math.cos(a)]; };
/** holding the cup at the chest (right hand) */
const CUP_HAND: V3 = [-0.13, 1.08, 0.24];
/** squat to grab: u 0 standing .. 1 down, feet planted, back bent forward */
const squat = (u: number): PoseDef => ({
  root: [0, -0.44 * u, -0.06 * u], pelvis: [38 * u, 0, 0], spine: [26 * u, 0, 0], neck: [-14 * u, 0, 0], head: [-16 * u, 0, 0],
  ikFL: { ankle: [0.14, 0.08, 0.02], pole: [0.4, 0.7, 1.2], yaw: 8 }, ikFR: { ankle: [-0.14, 0.08, 0.0], pole: [-0.4, 0.7, 1.2], yaw: 8 },
  shL: [3, 0, 8], shR: [3, 0, -8], elL: -10, elR: -10,
});

// ================================================================ the street (shared by the s1 shots)
const PARKED: { kind: "sedan" | "hatch" | "van"; p: V3; yaw: number; color: string }[] = [
  { kind: "sedan", p: [33.5, 0, -4.7], yaw: -Math.PI / 2, color: "#4a6a82" },
  { kind: "van", p: [26.5, 0, -4.8], yaw: -Math.PI / 2, color: "#d9d7cf" },
  { kind: "hatch", p: [14.0, 0, -4.7], yaw: -Math.PI / 2, color: "#6e2a26" },
  { kind: "sedan", p: [-14.5, 0, 4.7], yaw: Math.PI / 2, color: "#8c9298" },
  { kind: "hatch", p: [4.7, 0, 22.0], yaw: Math.PI, color: "#3c4a3a" },
  { kind: "sedan", p: [-4.7, 0, 24.5], yaw: 0, color: "#c4b48a" },
];
const Street: React.FC<{ f: number; furniture?: boolean }> = ({ f, furniture = true }) => (
  <>
    <Sky state={MORNING} />
    <City day={1} f={f} signals={0} furniture={furniture} />
    <Pothole position={POTHOLE} size={[1.15, 0.8]} rotY={0.2} />
    <Hydrant position={[9.2, SIDEWALK, 16.0]} rotY={1.2} />
    {PARKED.map((c, i) => <Car key={i} kind={c.kind} color={c.color} position={c.p} yaw={c.yaw} seed={i + 3} />)}
  </>
);

// ================================================================ A1-bump
function shotBump(): Shot {
  const lookAt = (f: number): [number, number] => {
    // follows the truck going by (to his right = negative yaw), then down at the bags
    const truck = -35 - 20 * ss(0, 20, f);
    const down = ss(8, 28, f);
    return [lerp(truck, -8, down), lerp(-4, -30, down)];
  };
  return {
    id: "A1-bump", from: SEG.s1, to: F.grab, look: "golden", ink: false, bloom: 0.45,
    // v5 (flicker pass 2026-12-07): the push is a lens zoom from a camera that barely creeps (a dolly this low made the
    // road race past), a little further from the truck's flank; no kicks (a kick flips the image every frame)
    cam: [
      { f: 0, pos: [15.95, 1.1, 6.0], look: [21.0, 1.07, 6.22], fov: 43 },
      { f: 0, dur: 60, pos: [16.15, 1.08, 6.0], look: [21.05, 1.05, 6.25], fov: 38 },
    ],
    dof: { blur: 4, focus: [21.1, 1.2, 6.2] },
    scene: ({ f }) => {
      const flinch = ss(0, 5, f) * (1 - ss(6, 18, f));     // v5: the flinch and the step back a little slower
      const back = ss(12, 22, f);
      const pose: PoseInput = ["stand", { pose: "flinch", w: flinch * 0.35, mask: "trunk" }, { pose: "stepBack", w: back * 0.55, mask: "legs" }, { pose: "gasp", w: back * 0.6, mask: "armL" }];
      const P = lerp3(HERO0, [HERO0[0], HERO0[1], HERO0[2] + 0.06], back);
      const props = { pose, t: f / 30, position: P, rotationY: HERO_YAW, reachR: { hand: lerp3(CUP_HAND, [-0.16, 1.0, 0.2], back), pole: [-0.8, 0.4, -0.3] as V3, rot: [-10, 0, 0] as V3 } };
      const cup = youHand(props, -1, [0, -0.07, 0.05]);
      const b = bump(f);
      return (
        <>
          <StreetRig target={[20, 0, 5.5]} />
          <Street f={f} />
          <ArmoredTruck position={[truckX(f), 0, TZ]} yaw={Math.PI / 2} doors={[doorAt(f, 0), doorAt(f, 0.6)]} roll={truckX(f)} pitch={b.pitch} lift={b.lift} rollZ={b.rollZ} />
          {BAGS.map((g, i) => <FlyingBag key={i} b={g} f={f} />)}
          <You spec={heroAt(0)} {...props} look={lookAt(f)} {...exprSeq(f, [[0, "tense"], [3, "scared"], [17, "gasp"]])} />
          <CoffeeCup position={[cup.x, cup.y - 0.065, cup.z]} />
        </>
      );
    },
  };
}

// ================================================================ A1-grab
const restBag = (i: number) => bagAt(BAGS[i], 200);
function grabState(f: number) {
  const step = ss(F.drop + 2, F.squat, f);
  const P = lerp3(HERO0, HERO1, step);
  const sq = ss(F.squat - 2, F.grip, f) * (1 - 0.55 * ss(F.lift, F.lift + 8, f));
  const lift = ss(F.lift, F.lift + 8, f);
  // hands: the cup at the chest until the drop, then down to the two front bags' handles, then up with them
  const grip = (i: number): V3 => {
    const r = restBag(i), g = bagGrip(1);
    return [r.pos[0], r.pos[1] + lerp(bagTop(1) + 0.02, g[1], lift) + 0.18 * lift, r.pos[2] + 0.06 * lift];
  };
  const gL = toPerson(P, HERO_YAW, grip(0)), gR = toPerson(P, HERO_YAW, grip(1));
  const reach = ss(F.squat, F.grip, f);
  const restL: V3 = [0.2, 0.86, 0.06], restR: V3 = f < F.drop ? CUP_HAND : [-0.2, 0.86, 0.06];
  const handL = lerp3(restL, gL, reach), handR = lerp3(f < F.drop ? CUP_HAND : lerp3(CUP_HAND, restR, ss(F.drop, F.drop + 5, f)), gR, reach);
  const pose: PoseInput = [{ pose: squat(sq) }, { pose: "walk", w: Math.sin(Math.PI * step) * 0.6, mask: "legs", t: f / 30 }];
  const props = {
    pose, t: f / 30, position: P, rotationY: HERO_YAW,
    reachL: { hand: handL, pole: [0.9, 0.5, -0.4] as V3, rot: [-70 * reach, 0, 0] as V3 },
    reachR: { hand: handR, pole: [-0.9, 0.5, -0.4] as V3, rot: [-70 * reach, 0, 0] as V3 },
  };
  return { props, P, lift, reach };
}
function shotGrab(): Shot {
  const look = (f: number): [number, number] => {
    const right = ss(48, 54, f) * (1 - ss(58, 63, f)), left = ss(59, 64, f) * (1 - ss(67, 72, f));
    const down = 1 - Math.max(right, left);
    const grab = ss(74, 80, f);
    return [-70 * right + 70 * left, lerp(-30 * down + 2 * (1 - down), 6, grab)];
  };
  return {
    id: "A1-grab", from: F.grab, to: F.run, look: "golden", ink: false, bloom: 0.45,
    cam: [
      { f: F.grab, cut: true, pos: [20.95, 2.15, 1.2], look: [21.15, 0.5, 6.2], fov: 46 },
      { f: F.grab, dur: 56, pos: [21.05, 2.1, 1.45], look: [21.15, 0.48, 6.2], fov: 45 },
    ],
    dof: { blur: 6, focus: [21.15, 1.3, 6.3] },
    scene: ({ f }) => {
      const s = grabState(f);
      const cupW = youHand(s.props, -1, [0, -0.07, 0.05]);
      // the dropped cup: falls from the hand (70) to the sidewalk, tips over (74), spills
      const fall = clamp01((f - F.drop) / 5);
      const drop0: V3 = [21.0, 1.0, 6.4];
      const cupPos: V3 = f < F.drop ? [cupW.x, cupW.y - 0.065, cupW.z] : [lerp(drop0[0], 20.9, fall), Math.max(SIDEWALK, drop0[1] - 4.9 * ((f - F.drop) / 30) ** 2 * 1), lerp(drop0[2], 6.5, fall)];
      const tip = ss(F.drop + 4, F.drop + 7, f) * 1.45;
      return (
        <>
          <StreetRig target={[21, 0, 6]} />
          <Street f={f} />
          <ArmoredTruck position={[truckX(f), 0, TZ]} yaw={Math.PI / 2} doors={[doorAt(f, 0), doorAt(f, 0.6)]} roll={truckX(f)} />
          {[2, 3].map((i) => <FlyingBag key={i} b={BAGS[i]} f={200} />)}
          {[0, 1].map((i) => {
            const r = restBag(i);
            const g = bagGrip(1);
            const hw = youHand(s.props, i === 0 ? 1 : -1, [0, -0.07, 0.03]);
            const up = s.lift;
            const pos: V3 = up > 0 ? [lerp(r.pos[0], hw.x, up), lerp(0, hw.y - g[1], up), lerp(r.pos[2], hw.z, up)] : r.pos;
            return <CashBag key={i} position={pos} rotation={[0, lerp(r.rot[1], 0, up), 0]} seed={BAGS[i].seed} carry={Math.max(s.reach * 0.4, up)} />;
          })}
          <You spec={heroAt(0)} {...s.props} look={look(f)} {...exprSeq(f, [[F.grab, "gasp"], [47, "wonder"], [58, "wary"], [68, "tense"], [F.grip, "strain"]])} />
          {f < F.drop + 40 ? <CoffeeCup position={cupPos} rotation={[0, 0, -tip]} /> : null}
          <CoffeeSpill position={[20.78, SIDEWALK, 6.48]} grow={ss(F.drop + 6, F.drop + 14, f)} />
        </>
      );
    },
  };
}

// ================================================================ A1-run (round the corner, police behind)
/** his path: from the south sidewalk of z = 0 round the corner (8.7, 8.7) south along the east sidewalk of x = 0 */
const RUN_PATH = new THREE.CatmullRomCurve3([[9.7, SIDEWALK, 8.7], [8.8, SIDEWALK, 9.4], [8.38, SIDEWALK, 10.7], [8.22, SIDEWALK, 12.6], [8.2, SIDEWALK, 16.0]].map((p) => new THREE.Vector3(...p)));
const RUN_L = RUN_PATH.getLength();
const runS = (f: number) => clamp01(((f - F.run) * (2.6 / 30)) / RUN_L);
/** the heavy run: the jog cycle's legs and trunk (arms come from the hand IK), leaning forward under the load */
const carryPose = (t: number): PoseDef => {
  const j = (POSES.jog as (t: number) => PoseDef)(t), b = Math.sin((2 * Math.PI * t) / 0.78);
  const { shL: _a, shR: _b, elL: _c, elR: _d, ...legs } = j;
  return { ...legs, spine: [12, -5 * b, 0], neck: [-6, 3 * b, 0], head: [-6, 0, 0] };
};
const BACK_BAG = (side: 1 | -1) => new THREE.Matrix4().compose(
  new THREE.Vector3(side * 0.168, -0.2, -0.13),
  new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -Math.PI / 2, Math.PI / 2, "YXZ")),
  new THREE.Vector3(1, 1, 1));
/** patrol cars braking into the crossroad behind him: lane z, light-bar phase */
const POLICE = [
  { f0: 78, x0: 0.0, x1: 8.6, T: 32, z: 3.0, phase: 0 },     // brakes into the crossroad behind him (in view from 92)
  { f0: 104, x0: 24.0, x1: 11.2, T: 28, z: -3.0, phase: 5 },  // the second one from the east, stops at the far corner
];
/** braking car: x0 -> x1 over T frames, decelerating to a stop (then parked, lights still on) */
const policeX = (c: (typeof POLICE)[number], f: number) => { const u = clamp01((f - c.f0) / c.T); return lerp(c.x0, c.x1, 1 - (1 - u) ** 2); };
const runP = (f: number) => RUN_PATH.getPointAt(runS(f));
const runCam = (f: number): V3 => { const p = runP(f); return [p.x - 0.25, 1.42, p.z + lerp(4.4, 3.4, ss(F.run, SEG.s2, f))]; };
const runLook = (f: number): V3 => { const p = runP(f); return [p.x - 0.35, 1.02, p.z - 1.0]; };
function shotRun(): Shot {
  return {
    id: "A1-run", from: F.run, to: SEG.s2, look: "golden", ink: false, bloom: 0.55,
    cam: [
      // a front-on tracking shot: the camera backs down the sidewalk ahead of him, closing in a little
      { f: F.run, cut: true, pos: runCam, look: runLook, fov: 48 },
    ],
    dof: { blur: 5, focus: (f) => { const p = RUN_PATH.getPointAt(runS(f)); return [p.x, 1.3, p.z] as V3; } },
    scene: ({ f }) => {
      const s = runS(f), p = RUN_PATH.getPointAt(s), tg = RUN_PATH.getTangentAt(s);
      const yaw = Math.atan2(tg.x, tg.z) / D2R;
      const t = f / 30;
      const bob = Math.sin((2 * Math.PI * t) / 0.39) * 0.02;
      const props = {
        pose: [{ pose: carryPose }] as PoseInput, t, position: [p.x, p.y, p.z] as V3, rotationY: yaw,
        reachL: { hand: [0.38, 0.8 + bob, 0.1] as V3, pole: [0.9, 0.6, -0.3] as V3, rot: [-10, 0, 8] as V3 },
        reachR: { hand: [-0.38, 0.8 - bob, 0.1] as V3, pole: [-0.9, 0.6, -0.3] as V3, rot: [-10, 0, -8] as V3 },
      };
      const back = ss(112, 118, f) * (1 - ss(128, 134, f));
      const M = youMats(props);
      const g = bagGrip(1);
      const hands = ([1, -1] as const).map((sd) => youHand(props, sd, [0, -0.07, 0.03]));
      return (
        <>
          <StreetRig target={[8, 0, 10]} />
          <Street f={f} furniture={false} />
          {POLICE.map((c, i) => {
            if (f < c.f0) return null;
            return <PoliceCar key={i} position={[policeX(c, f), 0, c.z]} yaw={c.x1 > c.x0 ? Math.PI / 2 : -Math.PI / 2} f={f} phase={c.phase} />;
          })}
          <You spec={heroAt(0)} {...props} look={[70 * back, 4 - 10 * back]} {...exprSeq(f, [[F.run, "tense"], [103, "scared"]])} />
          {([1, -1] as const).map((sd) => <CashBag key={`b${sd}`} matrix={M.spine.clone().multiply(BACK_BAG(sd))} seed={sd > 0 ? 3 : 4} />)}
          {hands.map((h, i) => <CashBag key={`h${i}`} position={[h.x, h.y - g[1] + 0.02, h.z]} rotation={[0, yaw * D2R - Math.PI / 2, 0]} carry={1} seed={i + 1} />)}
        </>
      );
    },
  };
}

export const shotsA = (): Shot[] => [shotBump(), shotGrab(), shotRun(), ...shotsA8()];
