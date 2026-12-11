// What If 07 v2: style stills of the three-dimensional hole (dev composition "WiHoleG"; entry devHoleG.tsx).
//   frame 0-29 raw sky test (inputProps g = <Gargantua> overrides, cam = camera), 30-59 G1, 60-89 G2, 90-119 G3, 120-149 G4
import React from "react";
import { AbsoluteFill } from "remotion";
import { Shots } from "../../engine/Stage";
import type { Shot } from "../../engine/Stage";
import { Gargantua, GargantuaProps, GargLights, FarStar, HOLE2_GRADE } from "../../world/hole/gargantua";
import { Asteroid, Asteroids, RockLayer } from "../../world/hole/asteroids";
import { HeroSuit, HERO07, HeroSuitProps } from "../../world/hole/suit";
import { Ship, ShipPlace, shipPoint, TETHER } from "../../world/hole/ship";
import { Rope, ropeTaut } from "../../world/hole/propsA";
import { youMats } from "../../cast/You";
import type { PoseDef } from "../../cast/rig";
import * as THREE from "three";

type V3 = [number, number, number];
type Cam = { pos?: V3; look?: V3; fov?: number; shift?: V3 };
export type GargDevProps = { g?: GargantuaProps; cam?: Cam; rock?: boolean; o?: Record<string, unknown>; l?: Record<string, unknown>; blur?: number };
const add = (a: V3, b?: V3): V3 => (b ? [a[0] + b[0], a[1] + b[1], a[2] + b[2]] : a);
const camOf = (f: number, p: GargDevProps, fov: number) => [{ f, pos: add(p.cam?.pos ?? [0, 0, 0], p.cam?.shift), look: add(p.cam?.look ?? [0, 0, -10], p.cam?.shift), fov: p.cam?.fov ?? fov }];
const base = { look: "day" as const, grade: HOLE2_GRADE, ink: false as const, bloom: 0.55 };
const D2R = Math.PI / 180;
const vec = (p: V3) => new THREE.Vector3(...p);
// a body turned round its pelvis (as in shotsA)
type BodyArgs = { P: V3; rot: V3 };
const SUIT_AT: V3 = [0, -0.86, 0];
const bodyM = ({ P, rot }: BodyArgs) => new THREE.Matrix4().compose(vec(P), new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0] * D2R, rot[1] * D2R, rot[2] * D2R, "YXZ")), new THREE.Vector3(1, 1, 1));
const toPerson = (w: V3, b: BodyArgs): V3 => { const v = vec(w).applyMatrix4(bodyM(b).invert()); return [v.x, v.y + 0.86, v.z]; };
const bodyPt = (b: BodyArgs, s: HeroSuitProps, k: "pelvis" | "spine", l: V3) => vec(l).applyMatrix4(youMats({ ...s, spec: HERO07, position: SUIT_AT })[k]).applyMatrix4(bodyM(b));
const Body: React.FC<BodyArgs & { suit: HeroSuitProps }> = ({ P, rot, suit }) => <group position={P} rotation={[rot[0] * D2R, rot[1] * D2R, rot[2] * D2R, "YXZ"]}><HeroSuit {...suit} position={SUIT_AT} /></group>;

// ---------------------------------------------------------------- G1: the hook
const YANK: PoseDef = {
  pelvis: [0, 0, 0], spine: [-8, -4, -4], neck: [-4, 2, 0], head: [-22, 16, 2],
  shL: [-50, 0, 60], elL: -30, shR: [4, 0, -24], elR: -50, haR: [10, 0, -10],
  hipL: [18, 0, 14], knL: 46, ftL: 24, hipR: [-34, 0, -10], knR: 62, ftR: 22,
};
const G1: React.FC<{ f: number; p: GargDevProps }> = ({ f, p }) => {
  const t = f / 30, o = (p.o ?? {}) as Record<string, V3>;
  const b: BodyArgs = { P: o.P ?? [-0.15, -0.52, -2.4], rot: o.rot ?? [28, -26, -22] };
  const suit: HeroSuitProps = {
    pose: { ...YANK, ...((p.o?.pose as PoseDef) ?? {}) }, light: { gain: 1.0, tint: 0.3 }, t, expr: "scream", look: o.look ?? [0, -4, 0],
    reachL: { hand: toPerson(o.hand ?? [0.46, -0.32, -1.3], b), pole: [0.9, 0.9, 0.3], rot: o.handRot ?? [-20, 0, 20] },
  };
  const ship: ShipPlace = { position: o.ship ?? [2.66, 0.72, -3.6], rotation: o.shipRot ?? [4, -108, 12] };
  const A = bodyPt(b, suit, "pelvis", [0.185, 0.0, 0.085]), B = shipPoint(TETHER, ship);
  const belt: RockLayer[] = [
    { n: 7, min: [-5, -5, -15], max: [5, 5, -7], size: [0.07, 0.3], detail: "mid", shadow: true },
    { n: 34, min: [-46, -18, -120], max: [40, 27, -20], size: [0.25, 3.2], pow: 2.1, detail: "mid", roll: 25, core: 0.35 },
    { n: 190, min: [-170, -30, -330], max: [170, 60, -130], size: [0.7, 6], pow: 2.0, detail: "far", roll: 25, core: 0.6 },
  ];
  return <>
    <Gargantua at={[-4, 58, -300]} r={18} t={t} tilt={9.5} roll={25} {...p.g} />
    <GargLights key_={o.key ?? [-0.66, 0.5, 0.42]} hole={[0.1, 0.22, -1]} target={[0, -0.4, -3.2]} shadowSize={4.5} {...p.l} />
    <Ship {...ship} glow={0.7} cabin={0.03} />
    <Body {...b} suit={suit} />
    <Rope pts={ropeTaut(A, B)} />
    <Asteroids t={t} seed={5} layers={belt} keep={[[-0.2, -0.5, -2.5, 1.7], [ship.position![0], 1, -3.7, 3.6], [-1, 9, -50, 10], [-2, 25, -130, 24], [-3, 40, -205, 37], [-3, 50, -270, 45], [0, 0, -1, 3]]} />
    <Asteroid seed={3} size={0.16} position={o.rockA ?? [-0.63, -0.92, -1.75]} rotation={[20, 40, 0]} />
    <Asteroid seed={4} size={1.5} position={o.rockB ?? [-3.9, -0.4, -13]} rotation={[10, 120, 30]} />
  </>;
};

// ---------------------------------------------------------------- G2: scale. A 450 m rock, you 60 m away, the hole behind everything
const G2: React.FC<{ f: number; p: GargDevProps }> = ({ f, p }) => {
  const t = f / 30, o = (p.o ?? {}) as Record<string, V3>;
  const b: BodyArgs = { P: o.P ?? [1.0, 4.5, -45], rot: o.rot ?? [8, -24, 16] };
  const dust: RockLayer[] = [
    { n: 26, min: [-46, -50, -190], max: [46, 30, -75], size: [0.3, 2.6], pow: 2.0, detail: "mid" },
    { n: 260, min: [-330, -420, -900], max: [330, 330, -260], size: [1.0, 14], pow: 2.2, detail: "mid", roll: 22, core: 0.5 },
  ];
  return <>
    <Gargantua at={[60, 560, -4000]} r={330} t={t} tilt={10} roll={22} outer={14} {...p.g} />
    <GargLights key_={o.key ?? [-0.75, 0.42, 0.3]} hole={[0.1, 0.35, -1]} holeI={5} target={[-40, -200, -560]} shadowSize={330} {...p.l} />
    <Asteroid seed={6} size={230} bump={1.0} position={o.rock ?? [-60, -225, -560]} rotation={o.rockRot ?? [10, 30, -14]} />
    <Body {...b} suit={{ pose: "float", t: t + 1, expr: "shock", look: [10, 6, 0], shadows: false }} />
    <Asteroids t={t} seed={9} layers={dust} keep={[[b.P[0], b.P[1], b.P[2], 6], [-60, -225, -560, 260], [2.5, 9, -110, 14], [8, 60, -420, 130]]} />
  </>;
};
// ---------------------------------------------------------------- G3: low over the disk
const G3: React.FC<{ f: number; p: GargDevProps }> = ({ f, p }) => <>
  <Gargantua at={[0, 7, -135]} r={10} t={f / 30} tilt={3.6} roll={-7} outer={24} spin={0.15} density={8} heat={5.5} {...p.g} />
</>;
// ---------------------------------------------------------------- G4: the hole and a Sun (the ball you see is 17 Suns wide)
const G4: React.FC<{ f: number; p: GargDevProps }> = ({ f, p }) => {
  const r = 10, ball = 2.598 * r;
  return <>
    <Gargantua at={[1, 26, -310]} r={r} t={f / 30} tilt={11} roll={24} outer={7.2} heat={2.8} band={0.9} bandAxis={[-0.25, -0.65, 0.24]} {...p.g} />
    <FarStar at={[-31, -52, -310]} r={ball / 17} glow={8} />
  </>;
};
const shots = (p: GargDevProps): Shot[] => [
  { ...base, id: "G0", from: 0, to: 30, cam: [{ f: 0, pos: p.cam?.pos ?? [0, 0, 0], look: p.cam?.look ?? [0, 0, -10], fov: p.cam?.fov ?? 40 }],
    scene: ({ f }) => <><Gargantua at={[0, 0, -400]} r={10} t={f / 30} {...p.g} />{p.rock ? <><GargLights target={[0, 0, -6]} /><Asteroid seed={1} size={1} position={[0, 0, -6]} /><Asteroid seed={2} size={0.4} position={[-1, 1.6, -5]} detail="mid" /></> : null}</> },
  { ...base, id: "G1", from: 30, to: 60, cam: camOf(30, p, 60), dof: { blur: p.blur ?? 0.9, focus: 2.5 },
    scene: ({ f }) => <G1 f={f - 30} p={p} /> },
  { ...base, id: "G2", from: 60, to: 90, cam: camOf(60, p, 45), scene: ({ f }) => <G2 f={f - 60} p={p} /> },
  { ...base, id: "G3", from: 90, to: 120, cam: camOf(90, p, 52), scene: ({ f }) => <G3 f={f - 90} p={p} /> },
  { ...base, id: "G4", from: 120, to: 150, cam: camOf(120, p, 40), scene: ({ f }) => <G4 f={f - 120} p={p} /> },
];
export const WiHoleG: React.FC<GargDevProps> = (p) => <AbsoluteFill style={{ background: "#000" }}><Shots shots={shots(p)} /></AbsoluteFill>;
export const WI_HOLE_G_FRAMES = 150;
