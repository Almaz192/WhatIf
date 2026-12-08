// What If 03 "Last Human", agent D, s7 [712, 881): "In a week, every fridge in town is rotting, so you live on canned
// food. It lasts for years." The store of video 02 by day with the power off (world/last/store_set.tsx), daylight only
// through the front glass, the fridges warm and open (world/last/store_props.tsx).
//  D7a [712, 756) the dim store from the front corner, sun patches on the floor, the open fridge doors; he stands at a
//                 fridge (glide in).                                                       "every fridge" 740-759
//  D7b [756, 801) close at the open fridge: mould, flies; he leans in, recoils, covers his nose (wince).   "rotting" 781
//  D7c [801, 841) the canned-food shelf: he takes a can and drops it into a full cart.       "canned food" 820
//  D7d [841, 881) he sits on the floor between the shelves eating from a can, stacks of cans around; pull back.
//                                                                                          "It lasts for years" 851-883
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { LookRig } from "../../engine/rig";
import { HDRI } from "../../engine/assets";
import { dolly, glide, tween } from "../../engine/camera";
import { You, youHand, youMats, youMouth } from "../../cast/You";
import type { PoseDef, PoseInput } from "../../cast/rig";
import type { ExprName } from "../../cast/face";
import { StoreDay, CAN_SHELF } from "../../world/last/store_set";
import { Cans, Cart, CART, cartLoad, canMatrix, canShelf, canStack, CanItem, FridgeRot, DOOR_OPEN, FRIDGE, Motes, Spoon } from "../../world/last/store_props";
import { Fly, SlidingDoors } from "../../world/inv/storeProps";
import { Car } from "../../world/last/cars";
import { memo } from "../../world/util";
import { heroAt } from "./hero";
import { SEG, W } from "./timeline";

type V3 = [number, number, number];
const D2R = Math.PI / 180;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** world point -> person space of a hero at pos, rotY (deg) */
const toP = (w: V3, pos: V3, rotY: number): V3 => {
  const a = -rotY * D2R, x = w[0] - pos[0], z = w[2] - pos[2];
  return [x * Math.cos(a) + z * Math.sin(a), w[1] - pos[1], -x * Math.sin(a) + z * Math.cos(a)];
};
const HERO = heroAt(0);

export const S7 = { a: SEG.s7, b: 756, c: 801, d: 841, end: SEG.s8 };

// ---------------------------------------------------------------- light: the sun through the front glass only
const SUN: V3 = [-0.5, 0.4, 1];
const StoreLights: React.FC<{ target: V3; shadow?: number }> = ({ target, shadow = 9 }) => (
  <>
    <LookRig look="interior" keyColor="#ffe6c4" keyI={3.8} sky="#c4cbd2" ground="#8a7458" fillI={1.05} bg="#dfe8ee" envI={0.3}
      sunWorld={SUN} target={target} shadowSize={shadow} />
    <HDRI path="inv/store/small_empty_room_1_1k.hdr" intensity={0.3} rotation={40} />
    {/* bounce off the sunlit floor behind the glass (the only light inside) */}
    <pointLight position={[0.5, 0.6, 3.4]} color="#ffe2c0" intensity={3.2} distance={9} decay={2} />
    <pointLight position={[3.2, 0.4, 3.6]} color="#ffe2c0" intensity={2.2} distance={6} decay={2} />
  </>
);

// ---------------------------------------------------------------- the canned-food layout
const canRun = (): CanItem[] => memo("last:s7:canrun", () =>
  CAN_SHELF.levels.flatMap((y, i) => canShelf("z", CAN_SHELF.z[0], CAN_SHELF.z[1], CAN_SHELF.c, CAN_SHELF.face, y + 0.002, CAN_SHELF.depth, 40 + i, i === 2 ? 0.35 : 0.12)));
/** the stacks of cans round his seat on the floor (D7d) */
const seatStacks = (): CanItem[] => memo("last:s7:stacks", () => [
  ...canStack([-0.55, 0, 2.25], 0.3, 4, 4, 4, 3, true), ...canStack([-0.75, 0, 0.82], -0.2, 3, 5, 3, 7, true),
  ...canStack([-1.35, 0, 1.75], 0.6, 3, 3, 5, 11), ...canStack([-0.25, 0, 0.72], 0.1, 2, 3, 2, 13),
  ...canStack([-1.15, 0, 2.6], -0.4, 4, 3, 3, 17, true), ...canStack([0.0, 0, 2.55], 0.2, 2, 2, 6, 19),
  // empties on the floor next to him
  { m: canMatrix([-0.42, 0.0375, 1.28], 0.4, [Math.PI / 2, 0]), label: 2 }, { m: canMatrix([-0.5, 0, 1.92], 1.2), label: 0 },
]);
const LOAD = (): CanItem[] => memo("last:s7:load", () => cartLoad(78, 5));

// ---------------------------------------------------------------- poses
const LOOK_IN: PoseDef = { pelvis: [5, 0, 0], spine: [12, 0, 0], neck: [8, 0, 0], head: [6, 0, 0], hipL: [-2, 0, 3], hipR: [2, 0, -3], knL: 4, knR: 2,
  ikL: { hand: [0.34, 1.32, 0.3], pole: [0.8, 0.6, -0.4], rot: [-10, -20, -60] }, shR: [6, 0, -10], elR: -14 };
const RECOIL: PoseDef = { root: [0, 0, -0.07], pelvis: [-5, -6, 0], spine: [-10, -6, -3], neck: [-4, -4, 0], head: [-8, -10, -9],
  hipL: [6, 0, 4], hipR: [-8, 0, -3], knL: 8, knR: 3, ftL: -4,
  ikR: { hand: [-0.0, 0.47, 0.21], pole: [-0.5, -0.1, 0.25], space: "chest", rot: [-42, 42, 0] },
  shL: [-28, 0, 20], elL: -62, haL: [0, -30, 0] };
/** seated on the floor, back to the shelf, knees up, the can in the left hand at the chest */
const SIT: PoseDef = {
  root: [0, -0.74, -0.12], pelvis: [-22, 0, 0], spine: [18, 0, 0], neck: [6, 0, 0], head: [-4, 0, 0],
  ikFL: { ankle: [0.2, 0.08, 0.36], pole: [0.4, 1.4, 0.5], yaw: 14 }, ikFR: { ankle: [-0.16, 0.08, 0.42], pole: [-0.4, 1.4, 0.5], yaw: 10 },
  ikL: { hand: [0.05, 0.47, 0.33], pole: [0.7, 0.2, 0.0], rot: [-70, -30, 0] },
};

// ---------------------------------------------------------------- shared scene parts
const Outside: React.FC = () => (
  <>
    {/* a dusty car left at the kerb across the window (week 1: a film of dust) */}
    <Car kind="sedan" color="#4a6a82" position={[-2.8, -0.2, 11.2]} yaw={Math.PI / 2 + 0.06} dust={0.35} leaves={0.15} seed={4} />
    <Car kind="van" color="#d9d7cf" position={[4.5, -0.2, 12.0]} yaw={-Math.PI / 2} dust={0.3} seed={6} />
  </>
);
type Box4 = [number, number, number, number];
type Pull = [number, number, number, number, number];
const StoreScene: React.FC<{ target: V3; doors?: number[]; children?: React.ReactNode; t: number; shadow?: number; motes?: boolean; clear?: Box4; pull?: Pull }> = ({ target, doors, children, t, shadow, motes = true, clear, pull }) => (
  <>
    <StoreLights target={target} shadow={shadow} />
    <StoreDay />
    <SlidingDoors open={0} />
    <FridgeRot doors={doors} clear={clear} pull={pull} />
    {/* warm bounce from the sunlit floor */}
    <pointLight position={[3.5, 0.3, 1.9]} color="#ffd9b0" intensity={0.9} distance={3} decay={2} />
    <Cans items={canRun()} />
    <Outside />
    {motes ? <Motes box={[[-3.8, 0.2, 1.2], [3.6, 2.4, 4.9]]} t={t} n={420} /> : null}
    {children}
  </>
);

// ---------------------------------------------------------------- D7a / D7b: at the fridge
const HF: V3 = [3.3, 0, 1.52], HF_ROT = 90;
const fridgeHero = (f: number) => {
  const rec = ss(W.rotting - 4, W.rotting + 5, f);
  const lean = ss(S7.b, S7.b + 18, f) * (1 - rec);
  const pose: PoseInput = [{ pose: "stand" }, { pose: LOOK_IN, w: 0.35 + 0.65 * lean }, { pose: RECOIL, w: rec }];
  const expr: ExprName | [ExprName, ExprName, number] = f < W.rotting - 2 ? "curious" : "determined";
  return { pose, expr, look: [0, -6 * lean, 0] as [number, number, number], rec };
};
const FLIES: { c: V3; r: number; seed: number }[] = [
  { c: [4.15, 0.8, 1.4], r: 0.14, seed: 1 }, { c: [4.05, 1.12, 1.75], r: 0.16, seed: 2 }, { c: [4.1, 0.64, 1.3], r: 0.1, seed: 3 },
  { c: [3.95, 1.45, 1.5], r: 0.2, seed: 4 }, { c: [4.05, 1.0, 1.25], r: 0.12, seed: 5 }, { c: [4.2, 0.42, 1.6], r: 0.1, seed: 6 },
  { c: [4.2, 0.82, 2.6], r: 0.15, seed: 7 }, { c: [4.15, 1.18, 0.4], r: 0.16, seed: 8 }, { c: [4.2, 0.62, -0.6], r: 0.12, seed: 9 },
];
const Flies: React.FC<{ t: number; near?: V3 }> = ({ t, near }) => (
  <>
    {FLIES.map((fl, i) => <Fly key={i} center={fl.c} t={t} r={fl.r} seed={fl.seed} />)}
    {near ? [0, 1].map((k) => <Fly key={`n${k}`} center={[near[0] + 0.12 * k, near[1] + 0.05, near[2] - 0.1 * k]} t={t * 1.1} r={0.12 + 0.05 * k} seed={11 + k} />) : null}
  </>
);
const FridgeScene: React.FC<{ f: number; doors?: number[]; shadow?: number; clear?: Box4; pull?: Pull }> = ({ f, doors, shadow, clear, pull }) => {
  const t = f / 30, h = fridgeHero(f);
  return (
    <StoreScene target={[3.2, 0.8, 1.0]} doors={doors} t={t} shadow={shadow} clear={clear} pull={pull}>
      <You spec={HERO} pose={h.pose} t={t} expr={h.expr} look={h.look} position={HF} rotationY={HF_ROT} seed={3} />
      <Flies t={t} near={h.rec > 0.3 ? [3.55, 1.62, 1.6] : undefined} />
      <Cart position={[1.75, 0, 3.75]} yaw={0.9} cans={LOAD().slice(0, 18)} />
    </StoreScene>
  );
};

// ---------------------------------------------------------------- D7c: the cans
const HC: V3 = [1.42, 0, 0.32], HC_ROT = -90, CARTC: V3 = [1.66, 0, 1.3];      // faces the shelf; the camera looks down the aisle from the shelf side (profile -> 3/4 front as he turns to the cart)
const GRAB: V3[] = [[1.12, 0.93, 0.18], [1.12, 0.93, 0.44]];       // cans taken off the 3rd shelf (world)
const DROP: V3 = [1.6, 1.04, 1.0];
const canHero = (f: number) => {
  const k1 = ss(S7.c + 4, S7.c + 14, f), rel = W.canned - 2, back = ss(rel + 4, rel + 16, f);
  const hand: V3 = [0, 1, 2].map((i) => GRAB[0][i] + (DROP[i] - GRAB[0][i]) * k1 + (GRAB[1][i] - DROP[i]) * back) as V3;
  const turn = k1 * (1 - back);
  const pose: PoseInput = [{ pose: "stand" },
    { pose: { pelvis: [2, 6 + 12 * turn, 0], spine: [10 - 4 * turn, 8 + 22 * turn, 0], neck: [4, 10 * turn, 0], hipL: [-2, 0, 4], hipR: [2, 0, -4], knL: 4, knR: 4, shR: [4, 0, -10], elR: -16 } as PoseDef }];
  return { pose, reachL: { hand: toP(hand, HC, HC_ROT), pole: [0.8, 0.3, -0.5] as V3, rot: [-60, -30, 0] as V3 }, hand, release: rel, look: [6 + 22 * turn, -14 + 6 * turn, 0] as [number, number, number] };
};
const CanScene: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30, h = canHero(f);
  const p = { pose: h.pose, t, reachL: h.reachL, look: h.look, position: HC, rotationY: HC_ROT };
  // the can in his hand until the release, then it drops into the cart
  const hp = youHand(p, 1, [0, -0.1, 0.03]);
  let can: THREE.Matrix4 | null = null;
  if (f < h.release) can = canMatrix([hp.x, hp.y - 0.05, hp.z], 0.7, [0.2, 0.1]);
  else {
    const dt = (f - h.release) / 30, y0 = hp.y, top = CART.floor + 0.32;
    const rp = memo(`last:s7:rel`, () => youHand({ ...p, ...canHero(h.release), t: h.release / 30, position: HC, rotationY: HC_ROT }, 1, [0, -0.1, 0.03]));
    const y = Math.max(top, rp.y - 0.05 - 0.5 * 9.8 * dt * dt);
    can = canMatrix([rp.x, y, rp.z], 0.7 + dt * 3, [0.2 + Math.min(1.2, dt * 5), 0.1]);
    void y0;
  }
  // a second can grabbed from the shelf after the drop
  const take = f > W.canned + 12;
  return (
    <StoreScene target={[1.3, 0.8, 0.8]} t={t} shadow={6}>
      <You spec={HERO} {...p} expr="determined" seed={3} />
      <Cart position={CARTC} yaw={0} cans={LOAD()} />
      {can ? <Cans items={[{ m: can, label: 1 }]} /> : null}
      {take ? <Cans items={[{ m: canMatrix([hp.x, hp.y - 0.05, hp.z], 0.3), label: 3 }]} /> : null}
      <Flies t={t} />
    </StoreScene>
  );
};

// ---------------------------------------------------------------- D7d: eating on the floor
const HS: V3 = [-0.04, 0, 1.56], HS_ROT = -90;
const sitHero = (f: number) => {
  const t = f / 30, ph = ((f - S7.d + 6) / 42) % 1;              // one spoonful every 1.4 s
  const up = ss(0.1, 0.38, ph) * (1 - ss(0.6, 0.85, ph));
  return { t, up, chew: ph > 0.45 && ph < 0.95 };
};
const SitScene: React.FC<{ f: number }> = ({ f }) => {
  const s = sitHero(f), t = s.t;
  const base = { pose: SIT as PoseInput, t, position: HS, rotationY: HS_ROT };
  // the can: in the left hand; the spoon: from the can up to the mouth
  const can = youHand(base, 1, [0, -0.09, 0.02]);
  const mouth = youMouth(base).pos;
  const canP: V3 = [can.x, can.y - 0.02, can.z];
  const spoonAt: V3 = [canP[0] + (mouth.x - canP[0]) * s.up, canP[1] + 0.12 + (mouth.y - 0.06 - canP[1] - 0.12) * s.up, canP[2] + (mouth.z - canP[2]) * s.up];
  const reachR = { hand: toP([spoonAt[0] - 0.02, spoonAt[1] - 0.03, spoonAt[2] + 0.1], HS, HS_ROT), pole: [-0.7, -0.3, 0.0] as V3, rot: [-90 - 40 * s.up, 30, 0] as V3 };
  const p = { ...base, reachR, look: [0, -10 + 14 * s.up, 0] as [number, number, number] };
  const mats = youMats(p);
  const hm = new THREE.Matrix4().copy(mats.haR).multiply(new THREE.Matrix4().compose(new THREE.Vector3(0, -0.07, 0.02), new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.2, 0, 0)), new THREE.Vector3(1, 1, 1)));
  const expr: ExprName | [ExprName, ExprName, number] = s.chew ? "relieved" : "neutral";
  return (
    <StoreScene target={[-0.4, 0.5, 1.6]} t={t} shadow={6}>
      <You spec={HERO} {...p} expr={expr} seed={3} />
      <Cans items={[{ m: canMatrix(canP, 0.4), label: 2 }]} />
      <Spoon m={hm} />
      <Cans items={seatStacks()} />
      <Cart position={[-1.35, 0, 0.42]} yaw={-0.9} cans={LOAD().slice(0, 50)} />
      <Flies t={t} />
    </StoreScene>
  );
};

// ---------------------------------------------------------------- the shots
export function shotsD7(): Shot[] {
  const { a, b, c, d, end } = S7;
  const grade = { from: "interior" as const, to: "golden" as const, t: 0.35 };
  return [
    {
      id: "D7a-store", from: a, to: b, xfade: 12, look: "interior", grade, ink: false, bloom: 0.6, fov: 50,
      cam: [{ f: a, pos: dolly([3.22, 1.74, 4.78], [3.26, 1.66, 4.3], a - 12, b + 6), look: dolly([3.62, 1.0, -1.8], [3.6, 1.06, -1.2], a - 12, b + 6), fov: 50 }],
      dof: { blur: 5, focus: [HF[0], 1.4, HF[2]] },
      scene: ({ f }) => <FridgeScene f={f} />,
    },
    {
      id: "D7b-rot", from: b, to: c, look: "interior", grade, ink: false, bloom: 0.5, fov: 46,
      cam: [{ f: b, pos: dolly([4.52, 1.6, 1.6], [4.46, 1.63, 1.55], b, c), look: dolly([3.35, 1.45, 1.5], [3.3, 1.49, 1.5], b, c), fov: 48 }],
      dof: { blur: 11, focus: [HF[0], 1.55, HF[2]] },
      scene: ({ f }) => <FridgeScene f={f} shadow={6} clear={[4.24, 4.7, 1.3, 1.86]} pull={[1.17, 1.88, 1.3, 1.42, -0.3]} doors={DOOR_OPEN.map((x, i) => (i === 6 ? 96 : x))} />,
    },
    {
      id: "D7c-cans", from: c, to: d, look: "interior", grade, ink: false, bloom: 0.5, fov: 46,
      cam: [{ f: c, pos: dolly([1.13, 1.5, 3.0], [1.17, 1.42, 2.62], c, d), look: dolly([1.46, 1.08, 0.45], [1.47, 1.1, 0.55], c, d), fov: 46 }],
      dof: { blur: 9, focus: [1.42, 1.35, 0.4] },
      scene: ({ f }) => <CanScene f={f} />,
    },
    {
      id: "D7d-eat", from: d, to: end, look: "interior", grade, ink: false, bloom: 0.55, fov: 46,
      cam: [{ f: d, pos: dolly([-1.12, 0.82, 2.05], [-1.95, 1.3, 2.7], d, end + 4), look: dolly([-0.12, 0.62, 1.5], [-0.32, 0.55, 1.48], d, end + 4), fov: 46 }],
      dof: { blur: (f) => 9 - 3 * glide((f - d) / (end - d)), focus: [HS[0] - 0.1, 0.7, HS[2]] },
      scene: ({ f }) => <SitScene f={f} />,
    },
  ];
}
void tween; void FRIDGE;
