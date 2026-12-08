// What If 03 "Last Human": agent A (home + hero). Segments s1 [0, 103), s6 [589, 662), s11 [1257, 1462).
// Location: his flat on the top floor of the corner house at the crossroad (world/last/home.tsx placed on the city's
// HOME_WINDOW, west front). Everything is authored in flat-local metres and mapped to the world with homeToWorld.
//   s1  A1-wake   [0, 44)     morning sun on the bed; eyes open on "woke" (15), he sits up (16-34), listens: silence,
//                             looks round at the window (puzzled). Camera 3/4 front at mattress height, slow glide.
//       A1-street [44, 74)    his view down from the window on "everyone": the empty street, stopped cars, one door
//                             open, nobody. Slow tilt down through the window frame.
//       A1-face   [74, 103)   outside the glass, front-on: he leans on the sill looking down, puzzled -> worried on
//                             "gone"; slow push-in on his face.
//   s6  A6-sink   [589, 627)  next morning, the kitchen: glass in hand, he lifts the tap lever; it coughs (624).
//       A6-tap    [627, 662)  at the window, the tap in the foreground: sputter (626-640), the last drop on "dry"
//                             (643), he jiggles the lever (649), nothing; worry.
//   s11 A11-wide  [1257, 1332) months later, night: a table for four under the lamp, he eats alone (beard, long hair);
//                             three empty chairs. Slow lateral glide.
//       A11-chair [1332, 1398) across the table behind the empty chair: he lowers the spoon and looks at the chair
//                             beside him on "loneliness", then across at the empty one (sad).
//       A11-face  [1398, 1462) slow push-in on his face: loneliness. No cigarettes anywhere.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { LookRig } from "../../engine/rig";
import { You, youMats } from "../../cast/You";
import type { PoseDef, PoseInput, IK } from "../../cast/rig";
import type { ExprName } from "../../cast/face";
import { City } from "../../world/last/city";
import { AbandonedCars } from "../../world/last/cityCars";
import { Sky, SKY, sunAt } from "../../world/last/sky";
import { HomeFlat, HOME, HOME_POS, HOME_ROT, homeToWorld as Wd, homeYaw } from "../../world/last/home";
import { Duvet, TapWater, Tumbler, Dinner, Spoon } from "../../world/last/homeProps";
import { MorningRig } from "./shotsB2";
import { heroAt } from "./hero";
import { SEG, W } from "./timeline";

type V3 = [number, number, number];
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
/** switch expression a -> b on a blink closed at frame `at` (never crossfade two different eye shapes) */
const swap = (f: number, at: number, a: ExprName, b: ExprName): { expr: ExprName; blink?: number } =>
  ({ expr: f < at ? a : b, blink: Math.abs(f - at) < 3 ? 1 - Math.abs(f - at) / 3 : undefined });

// ---------------------------------------------------------------- frames
const F = {
  a1b: 44, a1c: 74,
  a6b: 627, leverUp: 616, on: 622, sputter: 627, dry: W.dry, jiggle: 649,
  a11b: 1332, a11c: 1398,
};

// ---------------------------------------------------------------- the flat in the world + light
const SUN_MORNING = sunAt(165, 19);          // low sun from the west-south-west (his west windows get the sun)
const Flat: React.FC<React.ComponentProps<typeof HomeFlat>> = (p) => (
  <group position={HOME_POS} rotation={[0, HOME_ROT, 0]}><HomeFlat {...p} /></group>
);
const Abandoned: React.FC = () => <AbandonedCars dust={0.05} />;
const DayRig: React.FC<{ target: V3; size?: number }> = ({ target, size = 9 }) => (
  <LookRig look="golden" background={false} sunWorld={SUN_MORNING} target={target} shadowSize={size} keyColor="#ffe6c4" keyI={3.4} sky="#d8e4f2" ground="#a89480" fillI={0.55} fog={["#e6dccb", 120, 1400]} />
);
const MORNING = { ...SKY.morning, sunDir: SUN_MORNING };

// ---------------------------------------------------------------- poses
/** in bed, u 0 = lying on his back (head on the pillow, hands on the duvet) .. 1 = sitting up, hands on his lap.
 *  The person faces the foot of the bed; the pelvis tilts back (pelvis x = -a) and the hips flex so the legs stay flat. */
const bedPose = (u: number, push: number): PoseDef => {
  const a = 90 * (1 - u);
  const handLie: V3 = [0.09, 0.79, -0.2], handPush: V3 = [0.28, 0.58, -0.12], handLap: V3 = [0.12, 0.68, 0.26];
  const h = (s: number): V3 => { const p = lerp3(lerp3(handLie, handLap, u), handPush, push); return [s * p[0], p[1], p[2]]; };
  return {
    root: [0, lerp(-0.21, -0.2, u), 0], pelvis: [-a, 0, 0],
    spine: [lerp(12, 7, u), 0, 0], neck: [lerp(22, 3, u), 0, 0], head: [lerp(12, -3, u), 0, 0],
    hipL: [-(90 - a) - 1, 0, 1], hipR: [-(90 - a) - 1, 0, -1], knL: lerp(2, 7, u), knR: lerp(2, 5, u), ftL: 35, ftR: 35,
    ikL: { hand: h(1), pole: [0.6, 0.6, -0.4], rot: [lerp(-80, -30, u), 0, 0] },
    ikR: { hand: h(-1), pole: [-0.6, 0.6, -0.4], rot: [lerp(-80, -30, u), 0, 0] },
  };
};
/** at the window, leaning on the sill with both hands, looking down */
const SILL: PoseDef = {
  pelvis: [4, 0, 0], spine: [7, 0, 0], neck: [4, 0, 0], head: [6, 0, 0], hipL: [-3, 0, 3], hipR: [-3, 0, -3], knL: 6, knR: 6, ftL: -3, ftR: -3,
  ikL: { hand: [0.27, 0.9, 0.36], pole: [0.8, 0.6, -0.3], rot: [-80, 0, 10] },
  ikR: { hand: [-0.27, 0.9, 0.36], pole: [-0.8, 0.6, -0.3], rot: [-80, 0, -10] },
};
/** at the window, a little back from it, looking out and down: one hand at the chest, uneasy */
const PEEK: PoseDef = { pelvis: [2, 0, 0], spine: [6, 0, 0], neck: [4, 0, 0], head: [4, 0, 0], hipL: [-2, 0, 3], hipR: [-2, 0, -3], knL: 4, knR: 6, ftL: -2, ftR: -2,
  shL: [6, 0, 7], elL: -20, shR: [32, 0, -6], elR: -95 };
/** at the sink: leaning a little over the counter */
const SINK: PoseDef = { pelvis: [4, 0, 0], spine: [9, 0, 0], neck: [4, 0, 0], head: [6, 0, 0], hipL: [-2, 0, 3], hipR: [-2, 0, -3], knL: 5, knR: 5, ftL: -3, ftR: -3, shL: [3, 0, 8], shR: [3, 0, -8], elL: -10, elR: -10 };
/** sitting on a dining chair: thighs level, feet on the floor (leg IK), a slight slouch */
const SIT: PoseDef = {
  root: [0, -0.27, 0], pelvis: [-4, 0, 0], spine: [14, 0, 0], neck: [8, 0, 0], head: [4, 0, 0],
  hipL: [-88, 0, 6], hipR: [-88, 0, -6],
  ikFL: { ankle: [0.13, 0.08, 0.44], pole: [0.2, 1.0, 1.2], yaw: 6 }, ikFR: { ankle: [-0.13, 0.08, 0.42], pole: [-0.2, 1.0, 1.2], yaw: 6 },
};

// ---------------------------------------------------------------- s1: the bedroom
const BED_HIP: V3 = [0.95, 0, (HOME.bed.z0 + HOME.bed.z1) / 2];
const sitU = (f: number) => ss(W.woke + 1, W.woke + 19, f);
const bedProps = (f: number) => {
  const u = sitU(f), push = Math.sin(Math.PI * clamp01((f - W.woke) / 20)) * 0.9;
  const look: [number, number] = [lerp(18, 0, u) - 55 * ss(31, 41, f), -4 * u + 6 * ss(30, 40, f)];
  return { pose: [{ pose: bedPose(u, push) }] as PoseInput, position: Wd(BED_HIP), rotationY: homeYaw(90), look, t: f / 30 };
};
function shotsS1(): Shot[] {
  // A1-wake: from the foot of the bed, front-on; he lies, opens his eyes on "woke", sits up toward us, then listens
  // and turns his head to the window (screen left), puzzled by the silence
  const a1: Shot = {
    id: "A1-wake", from: SEG.s1, to: F.a1b, look: "golden", ink: false, bloom: 0.45,
    cam: [
      { f: 0, pos: Wd([2.95, 1.42, -1.74]), look: Wd([0.5, 0.8, -1.93]), fov: 40 },
      { f: 0, dur: 46, pos: Wd([2.72, 1.38, -1.8]), look: Wd([0.85, 1.1, -1.92]), fov: 40 },
    ],
    dof: { blur: 7, focus: (f) => Wd([0.3 + 0.6 * sitU(f), 0.72 + 0.7 * sitU(f), -1.91]) },
    scene: ({ f }) => {
      const p = bedProps(f);
      const blink = f < W.woke ? 1 : f < W.woke + 3 ? 1 - (f - W.woke) / 3 : undefined;
      const u = sitU(f);
      return (
        <>
          <DayRig target={Wd([1.2, 0.6, -1.6])} />
          <Sky state={MORNING} />
          <City day={1} hideHome near={0.05} />
          <Flat mode="day" view="none" />
          <group position={HOME_POS} rotation={[0, HOME_ROT, 0]}>
            <Duvet fold={lerp(BED_HIP[0] - 0.42, BED_HIP[0] - 0.02, u)} hip={BED_HIP[0]} torso={1 - u} />
          </group>
          <You spec={heroAt(0)} {...p} expr={f < W.woke ? "neutral" : "curious"} blink={blink} />
        </>
      );
    },
  };
  // A1-street: his view down through the right pane: the street below his window (the sedan, the hatchback with its
  // door open) and the crossroad beyond (a car left in the middle, the bus). Nobody. Light = agent B's morning.
  const eye0: V3 = [2.3, 1.63, 0.2], eye1: V3 = [2.3, 1.63, 0.2];
  const a2: Shot = {
    id: "A1-street", from: F.a1b, to: F.a1c, look: "golden", ink: false, bloom: 0.4,
    cam: [
      { f: F.a1b, cut: true, pos: Wd(eye0), look: [-0.2, 0, -3.2], fov: 44 },
      { f: F.a1b, dur: 56, pos: Wd(eye1), look: [-0.8, 0, -6.8], fov: 40 },
    ],
    dof: { blur: 3, focus: [0, 0, -6] },
    scene: () => (
      <>
        <MorningRig target={[2, 0, 10]} shadow={60} />
        <Sky state={SKY.morning} />
        <City day={1} hideHome near={0.03} />
        <Flat mode="day" view="none" hdri={false} />
        <Abandoned />
      </>
    ),
  };
  // A1-face: inside, from his left, beside the window: he leans on the sill and stares down, puzzled -> worried on
  // "gone"; the unmade bed behind him. Slow push-in.
  const stand: V3 = [2.3, 0, -0.5];
  const face: V3 = [2.22, 1.55, -0.4];
  const a3: Shot = {
    id: "A1-face", from: F.a1c, to: SEG.s2, look: "golden", ink: false, bloom: 0.4,
    cam: [
      { f: F.a1c, cut: true, pos: Wd([0.5, 1.46, -0.64]), look: Wd([2.3, 1.26, -0.32]), fov: 44 },
      { f: F.a1c, dur: 60, pos: Wd([0.72, 1.46, -0.6]), look: Wd([2.3, 1.27, -0.32]), fov: 42 },
    ],
    dof: { blur: 9, focus: Wd(face) },
    scene: ({ f }) => (
      <>
        <DayRig target={Wd([2.0, 1.0, -0.8])} />
        <Sky state={MORNING} />
        <City day={1} hideHome near={0.05} />
        <Flat mode="day" view="none" />
        <group position={HOME_POS} rotation={[0, HOME_ROT, 0]}><Duvet fold={BED_HIP[0] - 0.02} hip={BED_HIP[0]} torso={0} /></group>
        <You spec={heroAt(0)} pose={PEEK} t={f / 30} position={Wd(stand)} rotationY={homeYaw(-60)}
          look={[-8 + 3 * Math.sin((f - F.a1c) / 14), -12 - 5 * ss(W.gone - 6, W.gone + 4, f)]}
          {...swap(f, W.gone - 2, "curious", "sad")} />
      </>
    ),
  };
  return [a1, a2, a3];
}

// ---------------------------------------------------------------- s6: the kitchen tap
const SINK_AT: V3 = [8.1, 0, -0.86];
const LEVER_PIVOT: V3 = [HOME.tapLever[0] - 0.03, HOME.counter.y + 0.12, HOME.tapLever[2]];
const leverUp = (f: number) => 0.85 * ss(F.leverUp, F.on, f) - 0.25 * Math.max(0, Math.sin(((f - F.jiggle) / 8) * Math.PI)) * (f > F.jiggle && f < F.jiggle + 16 ? 1 : 0);
/** the lever tip (local) for an opening angle */
const leverTip = (k: number): V3 => [LEVER_PIVOT[0] - 0.09 * Math.cos(k * 0.7), LEVER_PIVOT[1] + 0.09 * Math.sin(k * 0.7) + 0.01, LEVER_PIVOT[2] - 0.035];
const GLASS_AT: V3 = [HOME.spout[0] + 0.01, HOME.counter.y + 0.05, HOME.spout[2]];
/** local point -> the sink person's space (he faces +z local, so person axes = local axes around his feet) */
const SINK_YAW = 20;            // turned a little toward the window corner (the A6-sink camera)
const toSink = (p: V3): V3 => {
  const a = (SINK_YAW * Math.PI) / 180, x = p[0] - SINK_AT[0], z = p[2] - SINK_AT[2];
  return [x * Math.cos(a) - z * Math.sin(a), p[1], x * Math.sin(a) + z * Math.cos(a)];
};
const sinkProps = (f: number) => {
  const reach = ss(F.leverUp - 10, F.leverUp - 2, f);
  const tip = leverTip(leverUp(f));
  const rest: V3 = [-0.2, 0.92, 0.22];
  const reachR: IK = { hand: lerp3(rest, toSink([tip[0] + 0.01, tip[1] + 0.035, tip[2] - 0.03]), reach), pole: [-0.8, 0.4, -0.3], rot: [-60, 30, 0] };
  const reachL: IK = { hand: toSink([GLASS_AT[0] + 0.06, GLASS_AT[1] + 0.05, GLASS_AT[2] - 0.035]), pole: [0.8, 0.3, -0.3], rot: [-10, -80, 0] };
  return { pose: SINK as PoseInput, t: f / 30, position: Wd(SINK_AT), rotationY: homeYaw(SINK_YAW), reachR, reachL };
};
let _lm: THREE.MeshStandardMaterial | null = null;
const leverMat = () => (_lm ??= new THREE.MeshStandardMaterial({ color: "#dfe3e6", roughness: 0.12, metalness: 1 }));
const Lever: React.FC<{ k: number }> = ({ k }) => (
  <group position={LEVER_PIVOT} rotation={[0, 0, -k * 0.7]}>
    <mesh position={[-0.045, 0, -0.0]} material={leverMat()}><boxGeometry args={[0.09, 0.014, 0.022]} /></mesh>
    <mesh position={[0, 0, 0]} material={leverMat()}><sphereGeometry args={[0.02, 12, 10]} /></mesh>
  </group>
);
const glassFill = (f: number) => 0.05 + 0.25 * ss(F.on + 2, F.sputter + 8, f);
const Kitchen: React.FC<{ f: number }> = ({ f }) => (
  <>
    <DayRig target={Wd([7.6, 1.0, -1.0])} />
    <Sky state={MORNING} />
    <City day={1} hideHome near={0.03} />
    <Flat mode="day" view="none" />
    <group position={HOME_POS} rotation={[0, HOME_ROT, 0]}>
      <Lever k={leverUp(f)} />
      <TapWater f={f} times={{ on: F.on, sputter: F.sputter, dry: F.dry }} floorY={GLASS_AT[1] + 0.012 + glassFill(f) * 0.09} />
      <Tumbler position={GLASS_AT} fill={glassFill(f)} />
    </group>
  </>
);
function shotsS6(): Shot[] {
  const a1: Shot = {
    id: "A6-sink", from: SEG.s6, to: F.a6b, xfade: 12, look: "golden", ink: false, bloom: 0.45,
    cam: [
      { f: SEG.s6, pos: Wd([9.0, 1.3, -0.2]), look: Wd([8.2, 1.3, -0.5]), fov: 62 },
      { f: SEG.s6, dur: 64, pos: Wd([8.92, 1.31, -0.27]), look: Wd([8.18, 1.31, -0.52]), fov: 59 },
    ],
    dof: { blur: 7, focus: Wd([8.1, 1.4, -0.7]) },
    scene: ({ f }) => (
      <>
        <Kitchen f={f} />
        <You spec={heroAt(0)} {...sinkProps(f)} look={[0, -18 + 10 * ss(F.on - 4, F.on + 2, f)]} {...swap(f, F.on + 3, "neutral", "curious")} />
      </>
    ),
  };
  const a2: Shot = {
    id: "A6-tap", from: F.a6b, to: SEG.s6b, look: "golden", ink: false, bloom: 0.45,
    cam: [
      { f: F.a6b, cut: true, pos: Wd([8.3, 1.16, -0.02]), look: Wd([8.07, 1.26, -0.62]), fov: 62 },
      { f: F.a6b, dur: 56, pos: Wd([8.28, 1.17, -0.07]), look: Wd([8.07, 1.28, -0.64]), fov: 58 },
    ],
    dof: { blur: 10, focus: (f) => (f < F.dry + 3 ? Wd(HOME.spout) : Wd([8.1, 1.52, -0.82])) },
    scene: ({ f }) => (
      <>
        <Kitchen f={f} />
        <You spec={heroAt(0)} {...sinkProps(f)} look={[0, f < F.dry ? -12 : -6]} {...swap(f, F.dry - 2, "curious", "sad")} />
      </>
    ),
  };
  return [a1, a2];
}

// ---------------------------------------------------------------- s11: dinner alone
const SEAT = HOME.chairs[0];
const DIN_AT: V3 = [SEAT[0], 0, SEAT[1] + 0.06];          // he sits a little back from the table, facing -z (the room)
const PLATE: V3 = [SEAT[0], HOME.table.h, SEAT[1] - 0.38];
/** local -> his person space (he faces local -z: person x = -local x, person z = -local z) */
const toDin = (p: V3): V3 => [-(p[0] - DIN_AT[0]), p[1], -(p[2] - DIN_AT[2])];
/** one spoonful: 0 dip in the plate, 0.5 at the mouth, 1 back over the plate */
const bite = (u: number) => Math.sin(Math.PI * clamp01(u));
const dinnerProps = (f: number, stop: number) => {
  // bites at 1262-1292 and 1298-1328, a slower half one that stops on "loneliness"
  const b1 = bite((f - 1262) / 30), b2 = bite((f - 1298) / 30), b3 = 0.35 * bite((f - stop + 14) / 28) * (f < stop ? 1 : 0);
  const k = Math.max(b1, b2, b3) * (f < stop + 4 ? 1 : 0);
  const down = ss(stop, stop + 14, f);
  const plateP = toDin([PLATE[0] + 0.03, PLATE[1] + 0.09, PLATE[2] + 0.04]);
  const mouthP: V3 = [-0.03, 1.07, 0.28];
  const restP = toDin([PLATE[0] + 0.12, PLATE[1] + 0.06, PLATE[2] + 0.14]);
  const hand = lerp3(lerp3(plateP, mouthP, k), restP, down);
  const reachR: IK = { hand, pole: [-0.9, 0.2, -0.2], rot: [lerp(-35, -95, k), 25, -10] };
  const reachL: IK = { hand: toDin([PLATE[0] - 0.24, PLATE[1] + 0.03, PLATE[2] + 0.12]), pole: [0.9, 0.2, -0.2], rot: [-80, 0, 20] };
  return { pose: [{ pose: SIT }] as PoseInput, t: f / 30, position: Wd(DIN_AT), rotationY: homeYaw(180), reachR, reachL, full: k > 0.2 && k < 0.98 && (f - 1262) % 30 < 15 ? 1 : 0 };
};
const SpoonInHand: React.FC<{ p: ReturnType<typeof dinnerProps> }> = ({ p }) => {
  const m = youMats({ pose: p.pose, t: p.t, position: p.position, rotationY: p.rotationY, reachR: p.reachR, reachL: p.reachL });
  return <Spoon matrix={m.haR} full={p.full} />;
};
/** the hero's toon key from the pendant lamp (world direction from his head toward the bulb) */
const keyFrom = (l: V3): V3 => { const h: V3 = [4.55, 1.2, -0.9], d: V3 = [l[0] - h[0], l[1] - h[1], l[2] - h[2]]; const w = [-d[2], d[1], d[0]]; const n = Math.hypot(...w); return [w[0] / n, w[1] / n, w[2] / n]; };
const NIGHT_KEY: V3 = keyFrom(HOME.lamp);
const FACE_KEY: V3 = keyFrom([4.5, 1.5, -1.95]);
const DiningNight: React.FC<{ keyDir?: V3 }> = ({ keyDir = NIGHT_KEY }) => (
  <>
    <LookRig look="interior" background={false} sunWorld={keyDir} target={Wd([4.9, 0.8, -1.4])} shadowSize={4} keyColor="#ffcf96" keyI={0.12}
      sky="#2a3450" ground="#3a2a20" fillI={0.12} />
    <Sky state={SKY.night} />
    <City day={0} lights={0} lamps={0} home={0} hideHome signals={0} near={0.03} />
    <Flat mode="night" months view="none" />
    <group position={HOME_POS} rotation={[0, HOME_ROT, 0]}><Dinner seat={0} eaten={0.45} /></group>
  </>
);
const HERO_NIGHT = { gain: 0.86, tint: 0.55 };
function shotsS11(): Shot[] {
  const look = (f: number): [number, number] => {
    const side = ss(1340, 1350, f) * (1 - ss(1372, 1382, f)), across = ss(1374, 1386, f);
    return [-62 * side + 6 * across, -12 + 6 * side + 4 * across];
  };
  const expr = (f: number) => swap(f, 1316, "neutral", "sad");
  const a1: Shot = {
    id: "A11-wide", from: SEG.s11, to: F.a11b, xfade: 12, look: "interior", ink: false, bloom: 0.55, grade: "night",
    cam: [
      { f: SEG.s11, pos: Wd([3.55, 2.3, -3.05]), look: Wd([4.62, 0.86, -1.12]), fov: 54 },
      { f: SEG.s11, dur: 90, pos: Wd([3.78, 2.2, -3.15]), look: Wd([4.64, 0.9, -1.1]), fov: 52 },
    ],
    dof: { blur: 7, focus: Wd([4.55, 1.15, -0.9]) },
    scene: ({ f }) => {
      const p = dinnerProps(f, 1500);
      return (
        <>
          <DiningNight />
          <You spec={heroAt(2)} {...p} look={[0, -16]} {...expr(f)} light={HERO_NIGHT} />
          <SpoonInHand p={p} />
        </>
      );
    },
  };
  const a2: Shot = {
    id: "A11-chair", from: F.a11b, to: F.a11c, look: "interior", ink: false, bloom: 0.55, grade: "night",
    cam: [
      { f: F.a11b, cut: true, pos: Wd([4.92, 1.36, -3.3]), look: Wd([4.9, 1.0, -0.9]), fov: 46 },
      { f: F.a11b, dur: 80, pos: Wd([4.86, 1.32, -3.05]), look: Wd([4.88, 1.02, -0.9]), fov: 44 },
    ],
    dof: { blur: 8, focus: Wd([4.6, 1.15, -0.95]) },
    scene: ({ f }) => {
      const p = dinnerProps(f, W.loneliness - 6);
      return (
        <>
          <DiningNight />
          <You spec={heroAt(2)} {...p} look={look(f)} {...expr(f)} light={HERO_NIGHT} />
          <SpoonInHand p={p} />
        </>
      );
    },
  };
  const a3: Shot = {
    id: "A11-face", from: F.a11c, to: SEG.s12, look: "interior", ink: false, bloom: 0.55, grade: "night",
    cam: [
      { f: F.a11c, cut: true, pos: Wd([3.93, 1.34, -2.2]), look: Wd([4.55, 1.04, -0.9]), fov: 42 },
      { f: F.a11c, dur: 70, pos: Wd([4.03, 1.33, -2.02]), look: Wd([4.55, 1.0, -0.9]), fov: 40 },
    ],
    dof: { blur: 12, focus: Wd([4.55, 1.22, -0.92]) },
    scene: ({ f }) => {
      const p = dinnerProps(f, 0);
      return (
        <>
          <DiningNight keyDir={FACE_KEY} />
          <You spec={heroAt(2)} {...p} look={[8 + 3 * Math.sin((f - F.a11c) / 20), -6]} expr="sad" light={HERO_NIGHT} />
          <SpoonInHand p={p} />
        </>
      );
    },
  };
  return [a1, a2, a3];
}

export const shotsA = (): Shot[] => [...shotsS1(), ...shotsS6(), ...shotsS11()];
