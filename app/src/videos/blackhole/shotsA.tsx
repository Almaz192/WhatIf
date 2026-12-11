// What If 07 "Black Hole": agent A's opening, tiling [SEG.s1, SEG.s4); hard cuts. World: metres; the hole is far away (its size
// and distance are only angles for the camera), everything falls toward it.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { HeroSuit, HeroSuitProps } from "../../world/hole/suit";
import type { ExprName } from "../../cast/face";
import type { PoseDef } from "../../cast/rig";
import { Gargantua, GargantuaProps, GargLights, HOLE2_GRADE } from "../../world/hole/gargantua";
import { Asteroid, Asteroids, RockLayer } from "../../world/hole/asteroids";
import { Ship, ShipPlace, shipPoint, TETHER } from "../../world/hole/ship";
import { Beam, beamFall, Fibres, FLASH_LENS, Flashlight, Frayed, Glow, Rope, ropeTaut } from "../../world/hole/propsA";
import { arr, bodyBalls, BodyFrame, clamp, lazy, lerp, lerp3, poseTrack, simActor, simRope, spinTrack, ss, SUIT_AT, track, V3, vec } from "../../world/hole/motion";
import { SEG, W } from "./timeline";

const D2R = Math.PI / 180;
// ---------------------------------------------------------------- face
const swap = (f: number, at: number, a: ExprName, b: ExprName): { expr: ExprName; blink?: number } =>
  ({ expr: f < at ? a : b, blink: Math.abs(f - at) <= 1 ? 1 : Math.abs(f - at) === 2 ? 0.5 : undefined });
/** expressions change only on a closed blink (both eyes together); `hard` = a change between two faces with the same eyes, no blink */
const exprSeq = (f: number, seq: [number, ExprName, "hard"?][], blinks: number[] = []) => {
  for (let i = 1; i < seq.length; i++) if (!seq[i][2] && Math.abs(f - seq[i][0]) < 3) return swap(f, seq[i][0], seq[i - 1][1], seq[i][1]);
  let cur = seq[0][1];
  for (let i = 1; i < seq.length; i++) if (f >= seq[i][0]) cur = seq[i][1];
  const b = blinks.find((x) => Math.abs(f - x) < 3);
  return { expr: cur, blink: b === undefined ? 0 : Math.abs(f - b) <= 1 ? 1 : 0.5 };
};
// ---------------------------------------------------------------- the body on screen
const Body: React.FC<{ b: BodyFrame } & Omit<HeroSuitProps, "pose" | "t" | "look" | "reachL" | "reachR">> = ({ b, ...p }) => (
  <group position={b.P} quaternion={b.Q}><HeroSuit light={{ gain: 1.0, tint: 0.3 }} {...p} pose={b.pose} t={b.t} look={b.look} reachL={b.reachL} reachR={b.reachR} position={SUIT_AT} /></group>
);
const D_RING: V3 = [0.185, 0.0, 0.085];
/** world point at pixel (px, py) of 1080 x 1920, `z` metres in front of a camera at `pos` that looks along -z */
const FOCAL = (fov: number) => 960 / Math.tan((fov / 2) * D2R);
const px = (fov: number, x: number, y: number, z: number, pos: V3 = [0, 0, 0]): V3 => [pos[0] + ((x - 540) * z) / FOCAL(fov), pos[1] + ((960 - y) * z) / FOCAL(fov), pos[2] - z];
type CamFn = (f: number) => V3;
const camera = (from: number, pos: CamFn, look: CamFn, fov: number | ((f: number) => number), roll: number | ((f: number) => number) = 0) => [{ f: from, pos, look, fov, roll }];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** hand-placed rocks that pass near the body or the camera: path + constant tumble */
export type RockDef = { path: (f: number) => V3; seed: number; size: number; rotation: V3; spin: number };
const Rocks: React.FC<{ f: number; of: RockDef[] }> = ({ f, of }) => <>{of.map(({ path, ...p }, i) => <Asteroid key={i} detail="hero" {...p} position={path(f)} t={f / 30} />)}</>;

// ================================================================ A1: the rope snaps
const A1_END = W.black1 - 2, HIT = 15, SNAP = W.sucked;      // 44, 15, 17
const HOLE1: GargantuaProps = { at: [-4, 58, -300], r: 18, tilt: 9.5, roll: 25 };
const SHIP1: ShipPlace = { position: [2.66, 0.72, -3.6], rotation: [4, -108, 12] };
const YANK: PoseDef = {
  spine: [-8, -4, -4], neck: [-4, 2, 0], head: [-18, 12, 2], shL: [-50, 0, 60], elL: -30, shR: [4, 0, -24], elR: -50, haR: [10, 0, -10],
  hipL: [18, 0, 14], knL: 46, ftL: 24, hipR: [-34, 0, -10], knR: 62, ftR: 22,
};
const FLUNG: PoseDef = {
  spine: [14, 6, 4], neck: [4, 0, 0], head: [-6, 4, 0], shL: [-78, 0, 46], elL: -34, haL: [10, 0, 0], shR: [-64, 0, -58], elR: -40, haR: [10, 0, 0],
  hipL: [-58, 0, 16], knL: 58, ftL: 18, hipR: [-34, 0, -18], knR: 36, ftR: 24,
};
const BREAK = 0.64, B1 = () => shipPoint(TETHER, SHIP1);
export const a1 = lazy(() => {
  const rates = track([[-30, [0.3, 0.2, -0.3]], [-6, [-0.5, 0.3, 0.6]], [2, [0.7, 0.5, -1.1]], [8, [-0.6, -0.6, 0.9]], [15, [0.5, 0.3, -0.3]], [18, [-2.2, 1.4, 4.6]], [22, [-3.4, 1.9, 6.6]], [32, [-2.0, 1.2, 5.8]], [48, [-1.0, 0.8, 5.0]]]);
  const P = track([[-20, [-0.2, -0.505, -2.42]], [0, [-0.2, -0.5, -2.43]], [6, [-0.11, -0.53, -2.37]], [12, [-0.17, -0.51, -2.41]], [15, [-0.1, -0.535, -2.385]], [18, [0.0, -0.6, -2.5]], [22, [0.02, -0.5, -2.8]], [32, [0.05, -0.12, -3.7]], [44, [0.02, 0.38, -5.35]], [52, [-0.05, 0.7, -6.6]]]);
  return simActor({
    f0: 0, f1: A1_END, P, Q: spinTrack(12, [28, -26, -22], rates, -30, 60),
    pose: poseTrack([[-8, YANK], [-1, { ...YANK, hipL: [-30, 0, 12], knL: 66, hipR: [12, 0, -10], knR: 34 }], [6, YANK], [12, { ...YANK, hipL: [-26, 0, 12], knL: 60, hipR: [6, 0, -10], knR: 40 }], [17, YANK], [27, FLUNG], [40, { ...FLUNG, hipL: [-20, 0, 14], hipR: [-62, 0, -16], knL: 30, knR: 64, shL: [-96, 0, 40], shR: [-30, 0, -66] }]]),
    tone: (f) => 0.8 * (1 - ss(14, 18, f)), gaze: (f) => ({ p: lerp3([0.1, -0.3, 0.4], [0.2, 0.0, -0.5], ss(18, 30, f)), w: 0.75 * ss(15, 20, f) }),
    look: () => [0, -4, 0],
    L: {   // strains for the ship; after the snap it snatches at the flying rope and misses
      w: (f) => 1 - ss(27, 35, f), hz: 3.2, pole: [0.9, 0.9, 0.3], rot: [-20, 0, 20],
      to: (f, c) => vec(lerp3(add([0.46, -0.32, -1.3], [0.03 * Math.sin(f * 0.5), 0.02 * Math.sin(f * 0.37 + 1), 0]), add(c.P, [0.62, -0.1, 0.3]), ss(16, 22, f))),
    },
    R: { w: (f) => ss(18, 22, f) * (1 - ss(29, 37, f)), hz: 2.8, to: (_f, c) => vec(add(c.P, [0.35, -0.35, 0.45])) },
  });
});
const a1Ring = (f: number) => a1()(f).pt("pelvis", D_RING);
/** the stretched rope while it still holds: trembles; from the hit on the rock pushes it out of line */
export const a1Taut = (f: number) => {
  const A = a1Ring(f), B = B1(), n = 44, push = vec(a1RockDir).multiplyScalar(0.17 * clamp((f - HIT + 0.6) / 2) ** 0.8 * (f >= HIT ? 1 : 0));
  return Array.from({ length: n + 1 }, (_, i) => {
    const u = i / n, v = u < BREAK ? u / BREAK : (1 - u) / (1 - BREAK), tent = 1 - Math.sqrt((1 - v) ** 2 + 0.004) + 0.063, hum = 0.007 * ss(0, 12, f + 8) * Math.sin(Math.PI * 3 * u);
    return A.clone().lerp(B, u).addScaledVector(push, clamp(tent)).add(new THREE.Vector3(0.6, 1, 0).multiplyScalar(hum * Math.sin(f * 0.95)));
  });
};
const a1RockDir: V3 = arr(new THREE.Vector3(-0.171, 0.084, 1).normalize());
const a1Hit = lazy(() => a1Ring(HIT).lerp(B1(), BREAK));
const A1_ROCK = 0.22;
/** the rock: out of the depth between you and the ship, into the rope, then slowed and knocked down past the camera */
const a1Rock = lazy(() => {
  const c = arr(a1Hit().addScaledVector(vec(a1RockDir), -(A1_ROCK * 0.93 + 0.03)));
  const inn = (f: number): V3 => add(c, arr(vec(a1RockDir).multiplyScalar((f - HIT) * 0.42)));
  const p17 = add(c, arr(vec(a1RockDir).multiplyScalar(0.2)));
  const out = track([[17, p17], [21, add(p17, [0.13, -0.28, 0.03])], [32, add(p17, [0.36, -0.92, 0.1])], [44, add(p17, [0.58, -1.55, 0.18])]]);
  return (f: number): V3 => (f <= HIT ? inn(f) : f < 17 ? lerp3(c, p17, (f - HIT) / 2) : out(f));
});
export const a1Ropes = lazy(() => {
  const pts = a1Taut(SNAP), k = Math.round(BREAK * 44), side = vec(a1RockDir);
  const balls = lazy(() => Array.from({ length: A1_END - SNAP + 4 }, (_, i) => bodyBalls(a1()(SNAP + i))));
  const anchor = (f: number) => { const i = Math.floor(f); return a1Ring(i).lerp(a1Ring(i + 1), f - i); };
  return {
    mine: simRope({ f0: SNAP, f1: A1_END, start: pts.slice(0, k + 1), anchor, balls: (f) => balls()[clamp(f - SNAP, 0, balls().length - 1)], kick: (u) => side.clone().multiplyScalar(3.4 * u * u).add(new THREE.Vector3(0.4, 1.6 * u, 0).multiplyScalar(u)), wind: [-1, 1, -5] }),
    ship: simRope({ f0: SNAP, f1: A1_END, start: pts.slice(k).reverse(), anchor: () => B1(), kick: (u) => side.clone().multiplyScalar(2.6 * u * u).add(new THREE.Vector3(0.6 * u, -2.2 * u * u, 0)), wind: [-1, 1, -6] }),
  };
});
export const ROCKS1: RockDef[] = [
  { path: (f) => a1Rock()(f), seed: 7, size: A1_ROCK, rotation: [20, 40, 0], spin: 260 },
  { path: (g) => [-3.9 - 0.004 * g, -0.4 + 0.004 * g, -13 - 0.05 * g], seed: 4, size: 1.5, rotation: [10, 120, 30], spin: 9 },
  { path: (g) => [-1.25 - 0.006 * g, -1.55 + 0.01 * g, -2.7 - 0.05 * g], seed: 3, size: 0.2, rotation: [10, 40, 30], spin: 30 },
];
const A1Scene: React.FC<{ f: number }> = ({ f }) => {
  const b = a1()(f), t = f / 30, dir = B1().sub(a1Ring(SNAP)).normalize();
  const belt: RockLayer[] = [
    { n: 34, min: [-46, -18, -120], max: [40, 27, -20], size: [0.25, 3.2], pow: 2.1, detail: "mid", roll: 25, core: 0.35, flow: [-0.3, 0.4, -2.5], spin: 22, fade: 0.12 },
    { n: 190, min: [-170, -30, -330], max: [170, 60, -130], size: [0.7, 6], pow: 2.0, detail: "far", roll: 25, core: 0.6, flow: [-0.6, 0.6, -5], spin: 10, fade: 0.1 },
  ];
  const rope = f < SNAP ? <>
    <Rope pts={a1Taut(f)} />
    {f >= HIT - 1 ? [1, -1].map((s) => { const p = a1Taut(f), k = Math.round(BREAK * 44); return <Frayed key={s} pts={s > 0 ? p.slice(0, k + 2) : p.slice(k - 1).reverse()} k={0.8 * ss(HIT - 2, SNAP, f)} size={0.08} />; }) : null}
  </> : <><Rope pts={a1Ropes().mine(f)} /><Frayed pts={a1Ropes().mine(f)} size={0.085} /><Rope pts={a1Ropes().ship(f)} /><Frayed pts={a1Ropes().ship(f)} size={0.1} /><Fibres at={a1Hit().clone().addScaledVector(vec(a1RockDir), 0.17)} t={(f - SNAP) / 30} dir={dir} n={18} speed={3.4} /></>;
  return <>
    <Gargantua {...HOLE1} t={t} face={[0, 0, 0]} />
    <GargLights key_={[-0.66, 0.5, 0.42]} hole={[0.1, 0.22, -1]} target={[0, -0.4, -3.4]} shadowSize={4.5} />
    <Ship {...SHIP1} glow={0.7} cabin={0.03} />
    <Body b={b} rim={{ dir: [-0.15, 0.3, -1] }} {...exprSeq(f, [[0, "scream"]])} />
    {rope}
    <Rocks f={f} of={ROCKS1} />
    <Asteroids t={t} seed={5} layers={belt} keep={[[-0.2, -0.5, -2.5, 2.2], [-0.7, 0, -5, 2.4], [2.66, 1, -3.7, 3.6], [1.5, -3, -14, 4], [-1, 9, -50, 10], [-2, 25, -130, 24], [-3, 40, -205, 37], [-3, 50, -270, 45]]} />
  </>;
};
export const a1Cam = { pos: track([[0, [-0.16, 0.02, 0.1]], [16, [-0.02, 0, 0.0]], [44, [0.34, 0.1, -0.5]]]), look: track([[0, [-0.1, -0.1, -10]], [16, [0, 0, -10]], [44, [-0.05, 0.3, -10]]]) };

// ================================================================ A2: torn away
const HOLE2: GargantuaProps = { at: [0, 34, -225], r: 18, tilt: 8, roll: 22, spin: 0.3 };
const SUCK: PoseDef = {
  spine: [16, 0, 0], neck: [-4, 0, 0], head: [-10, 0, 0], shL: [-104, 0, 26], elL: -14, haL: [-20, 0, 0], shR: [-96, 0, -30], elR: -20, haR: [-20, 0, 0],
  hipL: [-84, 0, 16], knL: 34, ftL: 6, hipR: [-62, 0, -18], knR: 50, ftR: 10,
};
export const a2 = lazy(() => {
  const P = track([[30, [0.08, -0.6, -1.2]], [44, [0.02, -0.46, -1.85]], [54, [0.02, -0.2, -3.1]], [66, [-0.2, 0.18, -6.6]], [76, [-0.35, 0.55, -10.6]], [85, [-0.4, 0.95, -15]], [92, [-0.4, 1.3, -19]]]);
  const rates = track([[20, [1.5, 3, 6]], [44, [2, 2.6, 8.2]], [56, [2.4, 1.6, 9.4]], [70, [1.6, 0.6, 9.2]], [85, [1.0, 0.4, 8.4]], [100, [1, 0.4, 8]]]);
  return simActor({
    f0: A1_END, f1: SEG.s2, P, Q: spinTrack(47, [-4, 10, -14], rates, 10, 100),
    pose: poseTrack([[40, SUCK], [52, SUCK], [64, { ...SUCK, shL: [-70, 0, 66], shR: [-84, 0, -62], hipL: [-40, 0, 24], hipR: [-70, 0, -22], knL: 60, knR: 30 }], [78, { ...SUCK, shL: [-112, 0, 50], shR: [-60, 0, -74], hipL: [-74, 0, 22], hipR: [-34, 0, -26], knL: 28, knR: 62 }]]),
    gaze: () => ({ p: [0, 0, 1], w: 0.7 }),
    L: { w: (f) => 1 - ss(54, 62, f), hz: 2.6, to: (f, c) => vec(add(c.P, [0.62 - 0.12 * ss(46, 54, f), 0.28, 0.5])) },
    R: { w: (f) => ss(46, 50, f) * (1 - ss(58, 66, f)), hz: 2.4, to: (_f, c) => vec(add(c.P, [-0.62, 0.22, 0.5])) },
  });
});
export const a2Rope = lazy(() => {
  const g0 = A1_END - 14, ring = (f: number) => { const i = Math.floor(f); return a2()(i).pt("pelvis", D_RING).lerp(a2()(i + 1).pt("pelvis", D_RING), f - i); };
  const A = ring(g0), start = Array.from({ length: 21 }, (_, i) => A.clone().add(new THREE.Vector3(0.045 * i, -0.012 * i, 0.035 * i)));
  return simRope({ f0: g0, f1: SEG.s2, start, anchor: ring, balls: (f) => bodyBalls(a2()(f)), kick: (u) => new THREE.Vector3(6 * u * u, 3 * u, -4 * u), wind: [9, -5, 3], drag: 1.6 });
});
export const ROCKS2: RockDef[] = [
  { path: track([[44, [1.35, -1.5, -2.3]], [60, [1.2, -1.3, -4.2]], [85, [0.9, -0.6, -11]]]), seed: 3, size: 0.26, rotation: [0, 50, 20], spin: 70 },
  { path: track([[44, [-1.35, 0.6, -2.6]], [64, [-1.6, 0.6, -7]], [85, [-2.2, 1.0, -16]]]), seed: 8, size: 0.3, rotation: [30, 10, 0], spin: -50 },
];
const A2Scene: React.FC<{ f: number }> = ({ f }) => {
  const b = a2()(f), t = f / 30;
  const belt: RockLayer[] = [
    { n: 26, min: [-22, -26, -80], max: [22, 22, -8], size: [0.12, 1.1], pow: 2.0, detail: "mid", flow: [0, 1.4, -8], spin: 30, fade: 0.14 },
    { n: 200, min: [-110, -50, -260], max: [110, 60, -60], size: [0.4, 4], pow: 2.0, detail: "far", roll: 22, core: 0.5, flow: [0, 1, -9], spin: 14, fade: 0.1 },
  ];
  return <>
    <Gargantua {...HOLE2} t={t} face={[0, 0, 0]} />
    <GargLights key_={[-0.6, 0.5, 0.6]} hole={[0.05, 0.2, -1]} target={b.P} shadowSize={2.6} />
    <Body b={b} rim={{ dir: [-0.1, 0.35, -1] }} {...exprSeq(f, [[0, "scream"]])} />
    <Rope pts={a2Rope()(f)} /><Frayed pts={a2Rope()(f)} size={0.09} />
    <Rocks f={f} of={ROCKS2} />
    <Asteroids t={t} seed={11} layers={belt} keep={[[0, 0, -4, 3], [-0.2, 0.3, -9, 3], [-0.4, 1.2, -18, 3.4], [-0.4, 3, -30, 5], [-0.4, 8, -60, 9], [0, 18, -120, 18], [0, 30, -200, 30]]} />
  </>;
};
export const a2Cam = { pos: track([[44, [0.1, 0.0, 0.62]], [56, [0.08, 0.02, -0.1]], [68, [0.0, 0.1, -0.9]], [85, [-0.06, 0.16, -1.15]]]), look: track([[44, [0.0, 0.0, -40]], [85, [0, 1.2, -40]]]) };

// ================================================================ A3: the jetpack
const A3_END = W.power + 2;                                  // 136
const HOLE3: GargantuaProps = { at: [-46, 62, -300], r: 18, tilt: 9, roll: 25 };
const BUTTON: V3 = [-0.045, 0.145, 0.212];
const TUMBLING: PoseDef = {
  spine: [6, -8, 5], head: [-6, 4, 0], shL: [-62, 0, 62], elL: -32, haL: [10, 0, 0], shR: [-30, 0, -44], elR: -60, haR: [0, 0, 0],
  hipL: [-48, 0, 14], knL: 62, ftL: 18, hipR: [-10, 0, -12], knR: 40, ftR: 24,
};
const FIGHT: PoseDef = {      // the push from behind: chest out, arms thrown back
  spine: [-10, 4, -3], head: [8, 0, 0], shL: [26, 0, 58], elL: -26, haL: [20, 0, 0], shR: [34, 0, -50], elR: -34, haR: [20, 0, 0],
  hipL: [14, 0, 10], knL: 30, ftL: 26, hipR: [-6, 0, -10], knR: 54, ftR: 26,
};
const BRACED: PoseDef = {     // fists low and wide, leaning into it
  spine: [12, 0, 0], head: [-4, 0, 0], shL: [-8, 0, 40], elL: -54, haL: [-14, 0, 0], shR: [-2, 0, -42], elR: -58, haR: [-14, 0, 0],
  hipL: [8, 0, 8], knL: 26, ftL: 30, hipR: [16, 0, -8], knR: 34, ftR: 32,
};
const jet3 = (f: number) => 0.5 * ss(W.jetpack - 2, W.jetpack + 2, f) - 0.12 * ss(W.jetpack + 3, W.jetpack + 9, f) + 0.2 * ss(W.full - 5, W.full + 2, f) + 0.42 * ss(W.power - 9, W.power, f);
export const a3 = lazy(() => {
  const J = W.jetpack;                                       // 106
  const rates = track([[60, [0.9, 1.3, -3.6]], [85, [0.9, 1.2, -3.1]], [97, [0.6, 0.8, -2.2]], [J - 2, [0.5, 0.5, -1.4]], [J + 2, [2.6, -0.9, 1.9]], [J + 8, [0.6, -0.7, 1.9]], [J + 14, [-1.5, 0.5, -0.8]], [J + 21, [0.3, 0.3, -0.8]], [J + 28, [0.35, -0.1, 0.2]], [J + 38, [0, 0, 0]]]);
  return simActor({
    f0: SEG.s2, f1: A3_END, Q: spinTrack(W.power, [13, -17, 2], rates, 55, 150),
    P: track([[60, [0.3, -0.62, -2.5]], [85, [0.2, -0.6, -2.95]], [96, [0.12, -0.55, -3.12]], [J - 1, [0.06, -0.53, -3.22]], [J + 5, [0.03, -0.42, -3.0]], [J + 12, [0.04, -0.4, -2.74]], [J + 20, [0.12, -0.52, -2.64]], [A3_END, [0.2, -0.58, -2.56]], [146, [0.22, -0.58, -2.54]]]),
    pose: poseTrack([[84, TUMBLING], [96, { ...TUMBLING, hipL: [-20, 0, 14], hipR: [-44, 0, -12], knL: 40, knR: 66, shL: [-84, 0, 52] }], [J, { ...TUMBLING, shL: [-40, 0, 60] }], [J + 7, FIGHT], [J + 18, BRACED], [140, BRACED]]),
    tone: (f) => 0.15 + 0.65 * ss(J + 8, W.power, f),
    gaze: (f) => ({ p: lerp3([0, 0, 0.5], [0.1, 0.25, 0.5], ss(J, J + 14, f)), w: 0.78 * (1 - ss(85, 88, f) * (1 - ss(93, 98, f))) }),
    look: () => [-8, -20, 0],
    R: {  // up, slap on the button, rebound
      w: (f) => ss(78, 86, f) * (1 - ss(97, 105, f)), grip: (f) => ss(W.fire - 2, W.fire, f) * (1 - ss(W.fire + 3, W.fire + 5, f)), hz: 4.2, pole: [-0.9, 0.5, 0.2], rot: [-34, 0, 0],
      to: (f, c) => c.pt("spine", f < W.fire ? lerp3([-0.4, 0.22, 0.4], [-0.17, 0.135, 0.285], clamp((f - 87) / (W.fire - 87)) ** 2) : lerp3([-0.17, 0.135, 0.285], [-0.4, 0.12, 0.4], ss(W.fire + 3, W.fire + 9, f))),
    },
  });
});
const NOZ: V3 = [0.285, -0.15, -0.24];
/** long exhaust plumes under both thrusters (on top of the suit's own flames) */
const Plumes: React.FC<{ b: BodyFrame; j: number; t: number; len?: number }> = ({ b, j, t, len = 1 }) => j < 0.02 ? null : <>{[1, -1].map((k) => {
  const n: V3 = [NOZ[0] * k, NOZ[1], NOZ[2]], a = b.pt("spine", n), l = (0.45 + 0.95 * j * (1 + 0.04 * Math.sin(t * 13 + k))) * len, e = b.pt("spine", [n[0] + 0.03 * k, n[1] - l, n[2] - 0.1]);
  return <React.Fragment key={k}>
    <Beam pts={ropeTaut(a, e, 0, 0, 60)} head={1.1} width={0.3 + 0.16 * j} k={0.9 * Math.sqrt(j)} t={t * 3} end={0.05} tip={0} warm={[0.2, 0.42, 1]} />
    <Glow at={a} size={0.5 + 0.4 * j} k={0.4 * j} />
  </React.Fragment>;
})}</>;
export const ROCKS3: RockDef[] = [
  { path: track([[82, [0.62, -0.74, -1.55]], [108, [0.08, -0.68, -1.66]], [136, [-0.5, -0.56, -1.85]]]), seed: 3, size: 0.075, rotation: [0, 50, 20], spin: 120 },
  { path: track([[90, [0.62, 0.66, -1.75]], [114, [0.12, 0.7, -1.9]], [140, [-0.42, 0.7, -2.1]]]), seed: 9, size: 0.06, rotation: [40, 0, 20], spin: -150 },
  { path: track([[100, [-0.85, -0.95, -1.6]], [136, [-0.2, -0.9, -1.8]]]), seed: 5, size: 0.1, rotation: [10, 90, 0], spin: 90 },
];
const A3Scene: React.FC<{ f: number }> = ({ f }) => {
  const b = a3()(f), t = f / 30, j = jet3(f), lit = ss(W.fire - 0.5, W.fire + 1, f) * (1 - 0.75 * ss(W.fire + 8, W.fire + 20, f));
  const belt: RockLayer[] = [
    { n: 26, min: [-24, -22, -70], max: [20, 22, -9], size: [0.12, 1.2], pow: 2.0, detail: "mid", flow: [-0.6, 0.8, -5], spin: 26, fade: 0.14 },
    { n: 190, min: [-150, -70, -300], max: [130, 90, -70], size: [0.5, 5], pow: 2.0, detail: "far", roll: 25, core: 0.5, flow: [-1, 1, -8], spin: 12, fade: 0.1 },
  ];
  return <>
    <Gargantua {...HOLE3} t={t} face={[0, 0, 0]} />
    <GargLights key_={[-0.62, 0.5, 0.62]} hole={[-0.25, 0.25, -1]} target={[0, -0.3, -2.7]} shadowSize={2.2} />
    <Body b={b} jet={j} rim={{ dir: [-0.45, 0.35, -1] }} {...exprSeq(f, [[0, "scared"], [W.fire - 4, "panic", "hard"], [W.jetpack, "alarm", "hard"], [W.full - 8, "panic"]])} />
    <Plumes b={b} j={j} t={t} />
    <Glow at={b.pt("spine", BUTTON)} size={0.2} k={0.55 * lit} color={[1, 0.5, 0.18]} />
    <Rocks f={f} of={ROCKS3} />
    <Asteroids t={t} seed={21} layers={belt} keep={[[0, -0.3, -2.8, 3], [0, 0, -8, 4], [-3, 4, -24, 6], [-20, 26, -130, 26], [-42, 57, -280, 50]]} />
  </>;
};
export const a3Cam = { pos: track([[85, [-0.2, 0.06, 0.12]], [106, [-0.05, 0.0, -0.1]], [136, [0.22, -0.12, 0.16]]]), look: track([[85, [-0.4, -0.2, -10]], [106, [-0.3, -0.25, -10]], [136, [-0.05, -0.3, -10]]]) };

// ================================================================ A4: full power, and the mountain under you turns into a dot
const FOV4 = 52, F4 = FOCAL(FOV4), HOLE4: GargantuaProps = { at: [0, 59, -292], r: 18, tilt: 10, roll: 23 };
const PUSH: PoseDef = {
  spine: [-6, 0, 0], head: [-14, 0, 0], shL: [-112, 0, 58], elL: -16, haL: [-10, 0, 0], shR: [18, 0, -44], elR: -52, haR: [0, 0, 0],
  hipL: [16, 0, 8], knL: 20, ftL: 36, hipR: [24, 0, -10], knR: 34, ftR: 36,
};
const CLAW: PoseDef = { ...PUSH, spine: [6, 0, 0], shL: [-128, 0, 34], elL: -30, shR: [-118, 0, -36], elR: -36, hipL: [-18, 0, 12], knL: 44, hipR: [4, 0, -12], knR: 60 };
export const a4 = lazy(() => {
  const rates = track([[120, [0, 0.2, 0.5]], [136, [-0.2, 0.4, 0.9]], [146, [0.45, -0.5, -1.0]], [157, [-0.4, 0.5, 1.0]], [168, [0.2, -0.4, -0.9]], [178, [-0.3, 0.4, 0.5]], [188, [-1.0, 0.2, 0.9]], [198, [-0.5, -0.3, 0.7]], [212, [-0.4, -0.2, 0.2]]]);
  const bump = (f: number) => 0.03 * Math.sin(f * 0.43);
  const P = track([[110, [0.2, -0.42, -2.0]], [136, [0.06, -0.3, -2.3]], [150, [0.0, -0.25, -2.45]], [166, [-0.06, -0.2, -2.85]], [186, [-0.02, -0.06, -3.9]], [206, [0.08, 0.1, -5.6]], [216, [0.1, 0.15, -6.6]]]);
  return simActor({
    f0: A3_END, f1: SEG.s3, Q: spinTrack(150, [44, -10, 6], rates, 105, 220), P: (f) => { const p = P(f); return [p[0], p[1] + bump(f), p[2]]; },
    pose: poseTrack([[130, PUSH], [139, PUSH], [148, { ...PUSH, shL: [-92, 0, 66], elL: -44, shR: [-20, 0, -58], elR: -30, hipL: [-6, 0, 10], knL: 48 }], [157, { ...PUSH, shL: [-124, 0, 52], elL: -8, hipR: [0, 0, -10], knR: 62 }], [168, { ...PUSH, shL: [-96, 0, 64], elL: -40, shR: [-14, 0, -60], elR: -36, hipL: [-8, 0, 10], knL: 50 }], [178, PUSH], [188, CLAW], [195, { ...CLAW, shL: [-84, 0, 40], elL: -60, shR: [-136, 0, -30], elR: -14 }], [203, { ...CLAW, shL: [-138, 0, 26], elL: -12, shR: [-82, 0, -42], elR: -62 }], [212, CLAW]]),
    tone: (f) => 0.6 - 0.4 * ss(182, 190, f), gaze: () => ({ p: [0.05, 0.1, 1.2], w: 0.95 }),
  });
});
/** the mountain (60 m radius): its picture shrinks evenly from the ground under you to a dot in front of the black ball */
const A4_M = 60;
const mPath = track([[130, [700, 3520, 0]], [150, [640, 2750, 0]], [170, [480, 1880, 0]], [182, [300, 1290, 0]], [190, [215, 890, 0]], [196, [270, 640, 0]], [201, [350, 520, 0]], [206, [385, 480, 0]], [212, [400, 465, 0]]]);
const mountain = (f: number) => {
  const u = clamp((f - 130) / (201 - 130)), e = u < 0.9 ? u / 0.95 : 0.947 + 0.053 * (1 - (1 - (u - 0.9) / 0.1) ** 2), R = lerp(2230, 24, clamp(e));
  const [cx, cy] = mPath(f);
  let z = A4_M * Math.sqrt(1 + (F4 / R) ** 2), s = A4_M; if (z > 640) { s *= 640 / z; z = 640; }
  return { at: px(FOV4, cx, cy, z * Math.cos(Math.atan(Math.hypot(cx - 540, cy - 960) / F4)) ** 0, [0, 0, 0]), s };
};
export const ROCKS4: RockDef[] = [
  { path: track([[134, [-1.5, 0.95, -1.9]], [160, [-1.45, 0.95, -4.2]], [206, [-1.5, 1.6, -15]]]), seed: 3, size: 0.16, rotation: [0, 50, 20], spin: 80 },
  { path: track([[150, [1.5, 0.3, -2.2]], [176, [1.3, 0.35, -4.6]], [206, [1.2, 0.8, -12]]]), seed: 8, size: 0.2, rotation: [30, 10, 0], spin: -70 },
];
const A4Scene: React.FC<{ f: number }> = ({ f }) => {
  const b = a4()(f), t = f / 30, m = mountain(f);
  const belt: RockLayer[] = [
    { n: 30, min: [-20, -16, -85], max: [20, 20, -7], size: [0.12, 0.9], pow: 2.0, detail: "mid", flow: [0, 0.8, -9], spin: 30, fade: 0.14 },
    { n: 210, min: [-120, -60, -290], max: [120, 80, -70], size: [0.5, 4.5], pow: 2.0, detail: "far", roll: 22, core: 0.45, flow: [0, 1.5, -14], spin: 14, fade: 0.1 },
  ];
  return <>
    <Gargantua {...HOLE4} t={t} face={[0, 0, 0]} />
    <GargLights key_={[-0.7, 0.3, 0.6]} hole={[0.05, 0.3, -1]} holeI={5} target={m.at} shadowSize={Math.max(0.5, m.s * 1.25)} />
    <Asteroid seed={6} size={m.s} bump={1.0} position={m.at} rotation={[10 - 0.16 * (f - 136), 30, -14]} />
    <Body b={b} jet={1} rim={{ dir: [0.0, 0.4, -1] }} shadows={false} {...exprSeq(f, [[0, "panic"], [W.still + 2, "worried"], [W.backward, "scream"]], [148])} />
    <Plumes b={b} j={1} t={t} len={1.25} />
    <Rocks f={f} of={ROCKS4} />
    <Asteroids t={t} seed={31} layers={belt} keep={[[0, -0.2, -3, 3.4], [0, 0, -8, 4.5], [0, 2.4, -14, 4.5], [-1, 5, -28, 5], [-1.5, 11, -60, 8], [-6, 18, -100, 14], [-5, 26, -130, 22], [-5, 34, -180, 30], [-4, 45, -230, 40], [-3, 55, -285, 50]]} />
  </>;
};
export const a4Cam = { pos: track([[136, [0.16, -0.1, 0.0]], [170, [0.0, 0.0, -0.06]], [206, [-0.16, 0.12, 0.1]]]), look: track([[136, [0.1, -0.1, -10]], [170, [0, 0, -10]], [206, [-0.1, 0.12, -10]]]) };

// ================================================================ A5: the flashlight
const A5_END = W.light1 + 10, GRAB = W.fly + 4, ON = W.light1;       // 300, 264, 290
const HOLE5: GargantuaProps = { at: [-62, 56, -300], r: 16.5, tilt: 10, roll: 25 };
const HANG: PoseDef = {
  spine: [6, 0, 0], neck: [-2, 0, 0], head: [-4, 0, 0], shL: [-18, 0, 30], elL: -44, haL: [6, 0, 0], shR: [-26, 0, -36], elR: -56, haR: [6, 0, 0],
  hipL: [-30, 0, 9], knL: 48, ftL: 20, hipR: [-8, 0, -8], knR: 58, ftR: 24,
};
const FS = 1.45;
/** length (m) of the young beam at the cut: the end of A5, the start of A6 (equal lengths on screen: A6 looks more along it) */
const BEAM0 = 1.2, BEAM1 = 5;
const flashAt = (p: THREE.Vector3, aim: THREE.Vector3) => { const z = aim.clone().normalize(), x = new THREE.Vector3(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x); return new THREE.Matrix4().makeBasis(x, y, z).setPosition(p); };
const lensOf = (m: THREE.Matrix4) => vec([0, 0, FLASH_LENS[2] * FS]).applyMatrix4(m);
const beltFlash = (pelvis: THREE.Matrix4) => pelvis.clone().multiply(new THREE.Matrix4().compose(vec([0.085, -0.045, 0.178]), new THREE.Quaternion().setFromEuler(new THREE.Euler(90 * D2R, 0, 0)), new THREE.Vector3(1, 1, 1)));
const mixM = (a: THREE.Matrix4, b: THREE.Matrix4, k: number) => {
  const pa = new THREE.Vector3(), pb = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), s = new THREE.Vector3();
  a.decompose(pa, qa, s); b.decompose(pb, qb, s);
  return new THREE.Matrix4().compose(pa.lerp(pb, k), qa.slerp(qb, k), new THREE.Vector3(1, 1, 1));
};
/** the flashlight in the left fist, shining along `aim` */
const heldFlash = (b: BodyFrame, aim: THREE.Vector3) => flashAt(b.pt("haL", [0, -0.1, 0.045]).addScaledVector(aim.clone().normalize(), 0.07), aim);
export const a5 = lazy(() => {
  const rates = track([[180, [0.1, -0.35, 0.5]], [206, [0.2, -0.35, 0.6]], [222, [-0.25, 0.1, -0.2]], [236, [-0.1, 0.3, -0.7]], [250, [0.2, 0.5, -0.15]], [GRAB, [0.3, 0.2, 0.35]], [GRAB + 6, [-0.45, -0.5, 0.2]], [282, [-0.1, -0.1, -0.35]], [ON, [0, 0.05, -0.1]], [312, [0, 0, 0]]]);
  const P = track([[190, [0.38, -0.5, -2.62]], [206, [0.35, -0.52, -2.72]], [235, [0.27, -0.55, -2.86]], [GRAB, [0.22, -0.55, -2.8]], [GRAB + 7, [0.23, -0.5, -2.78]], [300, [0.15, -0.54, -2.86]], [312, [0.13, -0.54, -2.88]]]);
  return simActor({
    f0: SEG.s3, f1: A5_END, P, Q: spinTrack(250, [4, -14, 4], rates, 175, 320), pose: poseTrack([[200, HANG], [232, { ...HANG, hipL: [-14, 0, 9], hipR: [-30, 0, -8], knL: 62, knR: 40 }], [270, HANG], [300, { ...HANG, spine: [2, 0, 0], hipL: [-20, 0, 9], knL: 40 }]]),
    tone: () => 0.25,
    gaze: (f) => { const b = ss(233, 242, f), u = ss(GRAB + 8, GRAB + 20, f); return { p: lerp3(lerp3([-0.5, 0.45, -1.7], [-0.1, -0.62, -1.45], b), [-0.65, 0.34, -1.6], u), w: 0.9 }; },
    L: {
      w: (f) => ss(242, 254, f), grip: (f) => ss(258, 262, f) * (1 - ss(GRAB + 2, GRAB + 8, f)), hz: 3.0, pole: [1.0, 0.75, -0.3], rot: [-10, 0, 0],
      to: (f, c) => {
        const belt = vec([0.17, 0.09, 0.22]).applyMatrix4(c.bone("pelvis")), pull = vec([0.26, 0.2, 0.36]).applyMatrix4(c.bone("pelvis")), aim = vec(c.P).add(vec([-0.4, 0.4, 0.2]));
        aim.y -= 0.014 * (ss(ON - 4, ON - 1, f) - ss(ON, ON + 4, f));
        return belt.lerp(pull, ss(GRAB - 1, GRAB + 6, f)).lerp(aim, ss(GRAB + 4, ON - 8, f));
      },
    },
  });
});
export const ROCKS5: RockDef[] = [
  { path: track([[206, [1.15, -0.62, -1.9]], [240, [0.1, -0.78, -2.0]], [272, [-1.15, -0.66, -2.4]]]), seed: 3, size: 0.1, rotation: [0, 50, 20], spin: 70 },
  { path: track([[206, [0.4, 0.95, -3.6]], [250, [-0.7, 0.9, -4.6]], [300, [-2.2, 1.2, -7]]]), seed: 8, size: 0.17, rotation: [30, 10, 0], spin: -50 },
  { path: track([[246, [1.5, 0.62, -2.4]], [300, [0.55, 0.86, -3.7]]]), seed: 5, size: 0.12, rotation: [60, 10, 0], spin: 60 },
];
const A5Scene: React.FC<{ f: number }> = ({ f }) => {
  const b = a5()(f), t = f / 30, on = ss(ON - 1, ON + 2, f), aim = vec([-0.3, 0.3, -0.92]).normalize();
  const m = mixM(beltFlash(b.bone("pelvis")), heldFlash(b, aim), ss(GRAB - 2, GRAB + 12, f)), L = lensOf(m), far = L.clone().addScaledVector(aim, BEAM0);
  const belt: RockLayer[] = [
    { n: 34, min: [-24, -18, -70], max: [20, 18, -7], size: [0.1, 1.0], pow: 2.0, detail: "mid", flow: [-1.6, 0.7, -4], spin: 26, fade: 0.14 },
    { n: 220, min: [-170, -70, -320], max: [120, 100, -70], size: [0.5, 5], pow: 2.0, detail: "far", roll: 25, core: 0.5, flow: [-2.5, 1.4, -8], spin: 12, fade: 0.1 },
  ];
  return <>
    <Gargantua {...HOLE5} t={t} face={[0, 0, 0]} />
    <GargLights key_={[-0.66, 0.5, 0.56]} hole={[-0.4, 0.25, -1]} target={[0.3, -0.3, -2.9]} shadowSize={2} />
    <Body b={b} jet={0} rim={{ dir: [-0.7, 0.3, -1] }} {...exprSeq(f, [[0, "scared"], [236, "worried"], [ON + 2, "wonder"]], [222, 258, 278])} />
    <Flashlight matrix={m} on={on} />
    {on > 0 ? <Beam pts={ropeTaut(L, far, 0, 0, 120)} head={0.12 + 0.88 * clamp((f - ON) / (A5_END - ON))} px={[190, 160]} k={on * 0.9} t={t} end={2} soft={0.06} tip={0} /> : null}
    <Glow at={L} size={0.42} k={on * 0.5} />
    <Rocks f={f} of={ROCKS5} />
    <Asteroids t={t} seed={41} layers={belt} keep={[[0.3, -0.3, -2.9, 3], [0.6, -0.6, -8, 3.4], [1.5, -1, -20, 3], [-9, 8, -44, 8], [-28, 25, -134, 22], [-58, 52, -280, 46]]} />
  </>;
};
export const a5Cam = { pos: track([[206, [0.24, -0.1, 0.12]], [250, [0.06, -0.04, 0.0]], [300, [-0.14, 0.04, -0.12]]]), look: track([[206, [0.2, -0.12, -10]], [250, [0, 0, -10]], [300, [-0.2, 0.1, -10]]]) };

// ================================================================ A6: the beam bends and is swallowed
const A6_END = 385, FOV6 = 50, SWALLOW = 372;
const HOLE6: GargantuaProps = { at: [-9, 50, -300], r: 12, tilt: 9, roll: 24 };
export const a6 = lazy(() => {
  const rates = track([[280, [0, 0.3, -0.5]], [300, [0.1, 0.35, -0.5]], [316, [-0.2, -0.2, 0.55]], [332, [0.2, -0.35, 0.5]], [348, [-0.15, 0.25, -0.55]], [362, [0.15, 0.2, -0.3]], [373, [-0.9, 0.5, 0.6]], [382, [-0.2, 0.2, 0.5]], [390, [0, 0.1, 0.2]]]);
  const P = track([[280, [0.2, -0.8, -2.12]], [300, [0.23, -0.8, -2.16]], [340, [0.36, -0.75, -2.22]], [372, [0.38, -0.74, -2.2]], [390, [0.44, -0.7, -2.22]]]);
  return simActor({
    f0: A5_END, f1: A6_END, P, Q: spinTrack(330, [3, -15, 3], rates, 270, 400), pose: poseTrack([[290, HANG], [340, { ...HANG, spine: [10, 4, 2], hipL: [-18, 0, 9], knL: 60 }], [368, { ...HANG, spine: [14, 2, -2] }], [378, { ...HANG, spine: [-8, 0, 0] }], [385, { ...HANG, spine: [-6, 0, 0] }]]), tone: () => 0.3,
    gaze: (f) => ({ p: lerp3(lerp3([-0.35, 0.0, -1.1], [-0.45, 0.34, -1.1], ss(W.nothing1, W.nothing1 + 24, f)), [-0.4, 0.4, -0.95], ss(SWALLOW + 2, SWALLOW + 12, f)), w: 0.9 }),
    R: {  // the free hand comes up as the beam bends, then flies open
      w: (f) => ss(322, 340, f), hz: 2.2, pole: [-0.8, -0.7, 0.2], rot: [-30, 0, 0],
      to: (f, c) => vec(c.P).add(vec(lerp3(lerp3([-0.5, -0.02, 0.2], [-0.44, 0.17, 0.12], ss(326, 346, f)), [-0.58, 0.1, 0.1], ss(SWALLOW, SWALLOW + 6, f)))),
    },
    L: { w: () => 1, grip: () => 0.8, pole: [0.9, 0.6, -0.1], rot: [-10, 0, 0], to: (f, c) => vec(c.P).add(vec([-0.4, 0.43 - 0.05 * ss(SWALLOW + 4, SWALLOW + 14, f), 0.12 + 0.01 * Math.sin(f * 0.11)])) },
  });
});
const a6Beam = (b: BodyFrame) => {
  const C = vec(HOLE6.at!), R = 2.598 * HOLE6.r!, toCam = C.clone().negate().normalize(), right = new THREE.Vector3(0, 1, 0).cross(toCam).normalize(), up = toCam.clone().cross(right), eye = vec(a6Cam.pos(b.f));
  let m = heldFlash(b, vec([-0.2, 0.1, -1])), q = beamFall(lensOf(m), vec([0, 0, -1]), C, R, right, up, toCam, { eye });
  for (let i = 0; i < 2; i++) { m = heldFlash(b, q.aim); q = beamFall(lensOf(m), q.aim, C, R, right, up, toCam, { eye }); }
  return { m, ...q };
};
export const ROCKS6: RockDef[] = [
  { path: track([[300, [-0.42, -0.98, -1.9]], [340, [-0.85, -0.72, -3.2]], [385, [-1.6, -0.3, -6.4]]]), seed: 3, size: 0.12, rotation: [0, 50, 20], spin: 60 },
  { path: track([[300, [-1.0, 0.95, -2.9]], [385, [-1.9, 1.75, -5.6]]]), seed: 8, size: 0.18, rotation: [30, 10, 0], spin: -40 },
];
const A6Scene: React.FC<{ f: number }> = ({ f }) => {
  const b = a6()(f), t = f / 30, q = a6Beam(b), L = lensOf(q.m);
  const i0 = q.pts.findIndex((p) => p.distanceTo(L) >= BEAM1), p0 = q.param[Math.max(1, i0)];
  const head = p0 + (0.34 - p0) * clamp((f - A5_END) / 26) ** 1.15 + 0.30 * ss(318, 352, f) + 0.38 * ss(340, SWALLOW + 4, f);
  const belt: RockLayer[] = [
    { n: 34, min: [-26, -20, -80], max: [20, 22, -6], size: [0.1, 1.0], pow: 2.0, detail: "mid", flow: [-1.0, 1.2, -5], spin: 26, fade: 0.14 },
    { n: 230, min: [-130, -80, -320], max: [110, 110, -70], size: [0.5, 5], pow: 2.0, detail: "far", roll: 24, core: 0.5, flow: [-1.5, 2, -9], spin: 12, fade: 0.1 },
  ];
  return <>
    <Gargantua {...HOLE6} t={t} face={[0, 0, 0]} />
    <GargLights key_={[-0.7, 0.5, 0.5]} hole={[-0.3, 0.25, -1]} target={[0.4, -0.4, -2.2]} shadowSize={2} />
    <Body b={b} rim={{ dir: [-0.8, 0.35, -0.9] }} {...exprSeq(f, [[0, "wonder"], [W.nothing1 + 16, "worried"], [SWALLOW + 2, "shock"]], [350])} />
    <Flashlight matrix={q.m} on={1} />
    <Beam pts={q.pts} param={q.param} head={head} px={[210, 92]} t={t} end={0.9} />
    <Glow at={L} size={0.5} k={0.5} />
    <Rocks f={f} of={ROCKS6} />
    <Asteroids t={t} seed={53} layers={belt} keep={[[0.5, -0.5, -2.3, 2.6], [-0.4, 0.1, -4.5, 1.4], [-1, 0.8, -10, 2], [-2, 2, -22, 4], [-4, 7, -60, 9], [-10, 18, -140, 24], [-20, 36, -280, 52]]} />
  </>;
};
export const a6Cam = { pos: track([[300, [-0.1, -0.06, 0.1]], [342, [0.0, 0.0, 0.0]], [385, [0.1, 0.06, -0.1]]]), look: track([[300, [-0.15, -0.06, -10]], [342, [0, 0, -10]], [385, [0.1, 0.06, -10]]]) };

// ================================================================ A7: it goes dark
const DIE = W.looks - 6, GULP = W.black3 + 3;
export const a7 = lazy(() => {
  const rates = track([[370, [0, 0.1, 0.1]], [385, [0.05, 0.12, 0.14]], [DIE, [0.1, 0.25, -0.1]], [DIE + 10, [-0.15, 0.1, -0.2]], [GULP + 4, [0.1, -0.05, 0.1]], [440, [0, 0, 0.1]]]);
  return simActor({
    f0: A6_END, f1: SEG.s4, P: track([[370, [0.1, -0.83, -1.84]], [385, [0.1, -0.83, -1.86]], [DIE, [0.1, -0.81, -1.88]], [436, [0.11, -0.8, -1.8]], [446, [0.11, -0.8, -1.78]]]), Q: spinTrack(DIE, [3, -22, 3], rates, 360, 450),
    pose: poseTrack([[380, HANG], [436, HANG]]), tone: () => 0.4,
    gaze: (f) => ({ p: lerp3(lerp3([-0.75, 0.35, -1.1], [-0.4, -0.5, -0.9], ss(DIE - 1, DIE + 10, f)), [-0.25, 0.05, -0.2], ss(GULP - 12, GULP - 3, f)), w: 0.85 }),
    look: (f) => [-12, 4 - 9 * (ss(GULP, GULP + 4, f) - ss(GULP + 5, GULP + 11, f)), 0],
    L: { w: () => 1, grip: () => 0.7, pole: [0.7, -0.8, 0.2], rot: [-14, 0, 0], to: (f, c) => vec(c.P).add(vec([-0.27 + 0.05 * ss(DIE + 4, GULP, f), 0.5 - 0.06 * ss(DIE + 4, DIE + 16, f), 0.3])) },
  });
});
export const ROCKS7: RockDef[] = [
  { path: track([[385, [0.95, 0.5, -2.6]], [436, [0.2, 0.92, -3.6]]]), seed: 5, size: 0.1, rotation: [60, 10, 0], spin: 50 },
];
const A7Scene: React.FC<{ f: number }> = ({ f }) => {
  const b = a7()(f), t = f / 30, die = 1 - 0.55 * ss(DIE - 8, DIE - 3, f) - 0.45 * ss(DIE - 1, DIE + 2, f), aim = vec([-0.62, 0.62, -0.48]).normalize(), m = heldFlash(b, aim), L = lensOf(m), k = ss(380, 440, f);
  const at: V3 = lerp3([-27, 54, -300], [-16, 38, -212], k);
  const belt: RockLayer[] = [{ n: 26, min: [-24, -18, -80], max: [18, 24, -7], size: [0.1, 0.9], pow: 2.0, detail: "mid", flow: [-1, 1.2, -5], spin: 22, fade: 0.14 }, { n: 160, min: [-150, -60, -300], max: [110, 120, -70], size: [0.5, 5], pow: 2.0, detail: "far", roll: 24, core: 0.4, flow: [-1.5, 2, -8], spin: 10, fade: 0.1 }];
  return <>
    <Gargantua at={at} r={18} tilt={9} roll={24} t={t} face={[0, 0, 0]} />
    <GargLights key_={[-0.66, 0.45, 0.6]} hole={[-0.35, 0.3, -1]} target={[0.15, -0.3, -1.7]} shadowSize={1.6} />
    <Body b={b} rim={{ dir: [-0.7, 0.4, -0.9] }} {...exprSeq(f, [[0, "shock"], [DIE + 5, "worried"], [GULP - 2, "panic"]], [])} />
    <Flashlight matrix={m} on={die} />
    <Beam pts={ropeTaut(L, L.clone().addScaledVector(aim, 40), 0, 0, 120)} head={1} px={[230, 130]} k={0.9 * die} t={t} end={2} tip={0} />
    <Glow at={L} size={0.3} k={0.5 * die} />
    <Rocks f={f} of={ROCKS7} />
    <Asteroids t={t} seed={61} layers={belt} keep={[[0.2, -0.4, -1.8, 2.4], [0.5, -0.5, -7, 3], [-4, 5, -24, 5], [-24, 28, -134, 26], [-46, 56, -270, 52]]} />
  </>;
};
export const a7Cam = { pos: track([[385, [-0.06, -0.04, 0.1]], [436, [0.04, 0.0, -0.06]]]), look: track([[385, [-0.06, -0.06, -10]], [436, [0, 0, -10]]]) };

export const shotsA = (): Shot[] => {
  const base = { look: "day" as const, grade: HOLE2_GRADE, ink: false as const, bloom: 0.55 };
  const far = (b: BodyFrame) => -b.P[2];
  return [
    { ...base, id: "A1-snap", from: SEG.s1, to: A1_END, cam: camera(SEG.s1, a1Cam.pos, a1Cam.look, 60), scene: ({ f }) => <A1Scene f={f} /> },
    { ...base, id: "A2-torn", from: A1_END, to: SEG.s2, cam: camera(A1_END, a2Cam.pos, a2Cam.look, 60), scene: ({ f }) => <A2Scene f={f} /> },
    { ...base, id: "A3-jet", from: SEG.s2, to: A3_END, cam: camera(SEG.s2, a3Cam.pos, a3Cam.look, 45), dof: { blur: 3, focus: (f: number) => far(a3()(f)) }, scene: ({ f }) => <A3Scene f={f} /> },
    { ...base, id: "A4-mountain", from: A3_END, to: SEG.s3, cam: camera(A3_END, a4Cam.pos, a4Cam.look, FOV4), scene: ({ f }) => <A4Scene f={f} /> },
    { ...base, id: "A5-flashlight", from: SEG.s3, to: A5_END, cam: camera(SEG.s3, a5Cam.pos, a5Cam.look, 45), scene: ({ f }) => <A5Scene f={f} /> },
    { ...base, id: "A6-beam", from: A5_END, to: A6_END, cam: camera(A5_END, a6Cam.pos, a6Cam.look, FOV6), scene: ({ f }) => <A6Scene f={f} /> },
    { ...base, id: "A7-dark", from: A6_END, to: SEG.s4, cam: camera(A6_END, a7Cam.pos, a7Cam.look, 40), scene: ({ f }) => <A7Scene f={f} /> },
  ];
};
