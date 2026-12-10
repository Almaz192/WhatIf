// What If 06 "No Spacesuit": agent B's shots (BUILD_BRIEF.md): [SEG.s4, SEG.s8), hard cuts only.
//  B4a  [433, 494)  "You don't explode like in the movies"  eyes squeezed shut, braced for the bang... peek: nothing; check yourself
//  B4b  [494, 574)  "but your skin starts to puff up like a balloon"  close on the hands in front of you: the backs of the hands puff up, face behind
//  B5a  [574, 663)  "Then your spit starts bubbling, like it's boiling"  extreme close-up: tongue out, bubbles fizz on it, cross-eyed disgust
//  B5b  [663, 742)  "because with no air pressing on it, water boils..."  a ball of water drifts into frame and at "water boils" starts boiling
//  B5c  [742, 788)  "...even at body temperature."  it froths into vapour; you look at it, touch your own forehead
//  B6a  [788, 891)  "And you don't freeze..."  medium, Earth behind: arms round yourself, no frost, a warm halo (the heat stays in), puzzled at your bare arms
//  B6b  [891, 934)  "It works like a thermos."  the thermos tumbles past, you catch it, look at it, then at yourself
//  B7a  [934, 1004) "You wave at the window and shout for help"  from inside the module: the friend nods to music, you wave outside the window
//  B7b  [1004, 1056) "but nobody hears a thing..."  outside, from the side: you pound the glass, shouting
//  B7c  [1056, 1107) "...because sound can't travel without air."  from inside, close at the glass: your face at the pane, the friend's head nodding in the foreground
import React from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { You, YouProps, YouSpec, youPoint, youHand } from "../../cast/You";
import type { PoseDef, PoseInput } from "../../cast/rig";
import { POUND } from "../../cast/rig";
import type { ExprName } from "../../cast/face";
import { SEG, T, W } from "./timeline";
import { HERO, HERO_SEED, FRIEND, FRIEND_SEED, X } from "./shotsBcast";
import { TongueBubbles, WaterBall, WarmAura, ToonKey, ss, V3 } from "../../world/space/fxBkit";
import { SpaceBackdrop, SUN_DIR, SPACE_GRADE } from "../../world/space/backdrop";
import { Thermos } from "../../world/space/airlock";
import { Station, WINDOW } from "../../world/space/station";
import { ModuleLights } from "../../world/space/module";

const D2R = Math.PI / 180;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
/** several expression switches in a row, each on a blink: [[frame, expr], ...] (first entry = the start expression) */
const exprs = (f: number, list: [number, ExprName][]): { expr: ExprName; blink?: number } => {
  let e = list[0][1], blink: number | undefined;
  for (let i = 1; i < list.length; i++) {
    const [at, x] = list[i];
    if (f >= at) e = x;
    if (Math.abs(f - at) < 3) blink = Math.max(blink ?? 0, 1 - Math.abs(f - at) / 3);
  }
  return { expr: e, blink };
};

// ---------------------------------------------------------------- the beats (frames)
const S4 = SEG.s4, S5 = SEG.s5, S6 = SEG.s6, S7 = SEG.s7, S8 = SEG.s8;
const B4B = T.at("but#1"), B5B = T.at("because#2"), B5C = W.body - 15, B6B = W.thermos - 24, B7B = T.at("but#2"), B7C = B7B + 52;

// ---------------------------------------------------------------- poses
/** both hands held out in front of you, fingers up, palms toward your face (the camera sees the backs of the hands) */
const HANDS: PoseDef = {
  pelvis: [4, 0, 0], spine: [8, 0, 0], neck: [10, 0, 0], head: [0, 0, 0],
  hipL: [-24, 0, 7], knL: 40, ftL: 18, hipR: [-14, 0, -6], knR: 52, ftR: 20,
  ikL: { hand: [0.1, 1.24, 0.4], pole: [0.8, 0.9, 0.0], rot: [-100, 90, 0] },
  ikR: { hand: [-0.1, 1.24, 0.4], pole: [-0.8, 0.9, 0.0], rot: [-100, -90, 0] },
};
/** bracing for a bang: curled up, fists tight in front of the chest (below the face), head tucked */
const BRACE: PoseDef = {
  pelvis: [16, 0, 0], spine: [18, 0, 0], neck: [6, 0, 0], head: [0, 0, 0],
  hipL: [-60, 0, 6], knL: 85, ftL: 20, hipR: [-55, 0, -6], knR: 90, ftR: 20,
  ikL: { hand: [0.1, 0.26, 0.24], pole: [0.7, -0.2, 0.1], space: "chest", rot: [-40, -30, 0] },
  ikR: { hand: [-0.1, 0.26, 0.24], pole: [-0.7, -0.2, 0.1], space: "chest", rot: [-40, 30, 0] },
};
/** one hand flat on the forehead (checking for a fever) */
const FOREHEAD: PoseDef = { ikR: { hand: [-0.02, 1.7, 0.27], pole: [-0.7, 1.3, -0.1], rot: [-95, 0, -10] } };

// ---------------------------------------------------------------- the body in zero-g
const PELVIS = 0.86;
type BodyProps = Omit<YouProps, "spec" | "position" | "rotationY"> & { at: V3; rot?: V3; spec?: YouSpec };
const groupMatrix = (at: V3, rot: V3) => new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0] * D2R, rot[1] * D2R, rot[2] * D2R, "YXZ")), new THREE.Vector3(1, 1, 1));
/** You, pivoting about the pelvis (at = world position of the pelvis; rot = [pitch, yaw, roll] degrees, yaw first) */
const Body: React.FC<BodyProps> = ({ at, rot = [0, 0, 0], spec = HERO, seed = HERO_SEED, ...p }) => (
  <group position={at} rotation={new THREE.Euler(rot[0] * D2R, rot[1] * D2R, rot[2] * D2R, "YXZ")}>
    <You {...p} spec={spec} seed={seed} position={[0, -PELVIS, 0]} />
  </group>
);
/** a slow drift: position + velocity (m / frame), plus a hint of bob (<= 1 cm) */
const drift = (p0: V3, v: V3, f: number, f0: number): V3 => [p0[0] + v[0] * (f - f0), p0[1] + v[1] * (f - f0) + 0.006 * Math.sin(f * 0.05), p0[2] + v[2] * (f - f0)];

// ---------------------------------------------------------------- the common space stage (agent A's backdrop: black sky, Earth, sun)
const SUN: V3 = SUN_DIR;
/** the sky's additive layers (atmosphere, stars, sun) are `transparent`, so three draws them AFTER the opaque hero and, with
 *  depthTest off, the atmosphere glow lands on the hero's body at the horizon. Opaque (still additive) = drawn first. */
const SkyFix: React.FC = () => {
  const { scene } = useThree();
  const fix = () => scene.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.Material | undefined;
    if (m && o.renderOrder <= -27 && o.renderOrder >= -30 && m.transparent) m.transparent = false;
  });
  fix();
  useFrame(fix, -1);
  return null;
};
const Space: React.FC<{ at: V3; shadow?: number; children?: React.ReactNode }> = ({ at, shadow = 3, children }) => (
  <>
    <SpaceBackdrop shadowTarget={at} shadowSize={shadow} />
    <SkyFix />
    {children}
  </>
);

// ================================================================ B4a: braced for the bang
const B4a = ({ f }: { f: number }) => {
  const lf = f - S4, t = f / 30;
  const at = drift([0, 1.0, 0], [0, 0.0004, 0], f, S4);
  const check = ss(S4 + 33, S4 + 52, f);
  const pose: PoseInput = [BRACE, { pose: HANDS, w: check }];
  const expr = exprs(f, [[0, X.braceShut], [S4 + 34, X.peek], [S4 + 48, X.check]]);
  return (
    <Space at={at}>
      <Body at={at} rot={[0 - lf * 0.03, -14, 5]} pose={pose} t={t} {...expr} shiver={(1 - check) * 0.5} look={f < S4 + 34 ? [0, 14] : [0, -4]} />
    </Space>
  );
};

// ================================================================ B4b: the hands puff up
const B4b = ({ f }: { f: number }) => {
  const t = f / 30;
  const at = drift([0, 1.0, 0], [0, 0.0003, 0], f, B4B);
  const swell = ss(W.skin - 4, W.balloon + 6, f);
  const expr = exprs(f, [[0, X.check], [W.skin + 8, X.alarm], [W.puff + 12, X.panic]]);
  return (
    <Space at={at}>
      <Body at={at} rot={[-4, 8, 2]} pose={HANDS} t={t} {...expr} look={[0, 4]} swell={swell} />
    </Space>
  );
};

// ================================================================ B5a: the spit fizzes
const B5A_ROT: V3 = [4, 12, 2], B5A_LOOK: [number, number] = [-4, -6];
const B5a = ({ f }: { f: number }) => {
  const t = f / 30;
  const at = drift([0, 1.0, 0], [0, 0.0002, 0], f, S5);
  const placed = { pose: "float" as PoseInput, t, look: B5A_LOOK, position: [0, -PELVIS, 0] as V3 };
  const g = groupMatrix(at, B5A_ROT);
  const c = youPoint(placed, "head", [0.006, 0.046, 0.168]).applyMatrix4(g);                     // the visible tongue (head space -> world)
  const out = youPoint(placed, "head", [0.006, 0.046, 0.368]).applyMatrix4(g).sub(c).normalize();
  const up = youPoint(placed, "head", [0.006, 0.146, 0.168]).applyMatrix4(g).sub(c).normalize();
  return (
    <Space at={at}>
      <Body at={at} rot={B5A_ROT} pose="float" t={t} {...exprs(f, [[0, X.tongue]])} look={B5A_LOOK} />
      <TongueBubbles f={f} f0={S5} f1={W.boiling} anchor={c.toArray() as V3} out={out.toArray() as V3} up={up.toArray() as V3} spread={[0.03, 0.018]} size={4.2} max={14} sun={SUN} />
    </Space>
  );
};

// ================================================================ B5b / B5c: the water ball
const BALL_R = 0.12;
const ballAt = (f: number): V3 => {
  const u = ss(B5B, B5C + 20, f);
  return [lerp(0.64, 0.44, u) + 0.004 * Math.sin(f * 0.07), 1.5 + 0.012 * Math.sin(f * 0.05), lerp(0.42, 0.5, u)];
};
const BOIL: [number, number] = [W.water + 2, W.temperature + 22];
const B5b = ({ f }: { f: number }) => {
  const t = f / 30;
  const at = drift([0, 1.0, 0], [0, 0.0002, 0], f, B5B);
  const b = ballAt(f);
  const yaw = Math.atan2(b[0], b[2]) / D2R;
  return (
    <Space at={at}>
      <Body at={at} rot={[4, 6, 2]} pose="float" t={t} {...exprs(f, [[0, X.puzzled], [W.water - 6, X.alarm]])} look={[yaw * 0.55, -2]} />
      <WaterBall f={f} center={b} r={BALL_R} boil={BOIL} sun={SUN} />
    </Space>
  );
};
const B5c = ({ f }: { f: number }) => {
  const t = f / 30;
  const at = drift([0, 1.0, 0], [0, 0.0002, 0], f, B5C);
  const touch = ss(W.body - 12, W.body + 2, f) * (1 - ss(W.temperature + 14, W.temperature + 26, f));
  const pose: PoseInput = ["float", { pose: FOREHEAD, w: touch, mask: "armR" }];
  const b = ballAt(f);
  return (
    <Space at={at}>
      <Body at={at} rot={[4, 6, 2]} pose={pose} t={t} {...exprs(f, [[0, X.alarm], [W.body + 6, X.check]])} look={[16, 0]} />
      <WaterBall f={f} center={b} r={BALL_R} boil={BOIL} sun={SUN} />
    </Space>
  );
};

// ================================================================ B6a: the cold that never comes
/** arms off the body, elbows bent, palms up: "what?" (after the hug lets go) */
const SHRUG: PoseDef = {
  pelvis: [4, 0, 0], spine: [6, 0, 0], neck: [4, 0, 0], head: [0, 0, 0],
  hipL: [-26, 0, 7], knL: 44, ftL: 18, hipR: [-16, 0, -6], knR: 56, ftR: 20,
  shL: [-78, 0, 16], elL: -34, haL: [0, 0, 0], shR: [-78, 0, -16], elR: -34, haR: [0, 0, 0],
};
const B6a = ({ f }: { f: number }) => {
  const t = f / 30;
  const at = drift([0, 1.0, 0], [0.0002, 0.0001, 0], f, S6);
  const cold = 1 - ss(W.freeze + 30, W.freeze + 52, f);
  const hug = ss(S6 - 2, S6 + 12, f) * (1 - ss(W.empty + 6, W.empty + 22, f));
  const shrug = ss(W.heat - 4, W.heat + 14, f);
  const pose: PoseInput = ["float", { pose: SHRUG, w: shrug }, { pose: "hugFloat", w: hug }];
  const expr = exprs(f, [[0, X.braceShut], [W.freeze + 26, X.peek], [W.heat + 8, X.puzzled]]);
  const look: [number, number] = f < W.empty ? [0, -4] : [0, -18 * ss(W.heat, W.heat + 14, f)];
  return (
    <Space at={at}>
      <WarmAura f={f} center={[at[0] - 0.1, at[1] + 0.35, at[2] - 0.4]} size={1.5} fIn={W.heat - 6} strength={0.5} />
      <Body at={at} rot={[4, 26, 3]} pose={pose} t={t} {...expr} look={look} shiver={0.55 * cold * hug} />
    </Space>
  );
};

// ================================================================ B6b: the thermos
const thermosPath = (f: number): V3 => {
  const u = ss(B6B, W.thermos + 2, f);
  const p = lerp3([0.95, 1.18, 1.0], [0.05, 1.2, 0.62], u);
  return [p[0], p[1] + 0.02 * Math.sin(f * 0.07) * (1 - u), p[2]];
};
const B6b = ({ f }: { f: number }) => {
  const t = f / 30;
  const at = drift([0, 1.0, 0], [0, 0, 0], f, B6B);
  const ROT: V3 = [4, 14, 3];
  const catchU = ss(W.thermos - 10, W.thermos + 2, f);
  const tp = thermosPath(f);
  const CATCH: PoseDef = { ikR: { hand: [tp[0] - at[0], tp[1] - (at[1] - PELVIS), tp[2] - at[2]], pole: [-0.7, 0.9, 0.1], rot: [-70, 0, 0] } };
  const pose: PoseInput = ["float", { pose: CATCH, w: catchU, mask: "armR" }];
  const look: [number, number] = [lerp(22, 0, ss(B6B, W.thermos, f)), lerp(-4, -20, ss(W.thermos + 4, W.thermos + 14, f))];
  const g = groupMatrix(at, ROT);
  const placed = { pose, t, look, position: [0, -PELVIS, 0] as V3 };
  // after the catch the flask rides with the right hand
  const hand = youHand(placed, -1, [0, -0.1, 0.03]).applyMatrix4(g).toArray() as V3;
  const pos = lerp3(tp, hand, ss(0.5, 1, catchU));
  const spin = (1 - catchU) * f;
  return (
    <Space at={at}>
      <Body at={at} rot={ROT} pose={pose} t={t} {...exprs(f, [[0, X.peek], [W.thermos + 8, X.puzzled]])} look={look} />
      <Thermos position={pos} rotation={[spin * 0.03 + 0.4, spin * 0.02, 1.1 + 0.2 * catchU]} />
    </Space>
  );
};

// ================================================================ B7: the window (agent A's lab: a round porthole r 0.3 in the +z wall of the module)
const GLASS_Z = WINDOW.center[2] - 0.06;                         // the pane
const OUT_AT: V3 = [WINDOW.center[0], -0.3, GLASS_Z + POUND.glassZ + 0.04];   // the hero's pelvis when he pounds: palms on the pane (he faces -z: rotation 180)
/** the world of the window shots: the station outside, the lab inside (cabin lights when the camera is inside) */
const WindowWorld: React.FC<{ inside: boolean; toon: V3; target: V3; children?: React.ReactNode }> = ({ inside, toon, target, children }) => (
  <>
    <ToonKey dir={toon} />
    <SpaceBackdrop shadowTarget={target} shadowSize={5} />
    <SkyFix />
    <Station interior lamps={false} detail={false} />
    {inside ? <ModuleLights intensity={1} /> : null}
    {children}
  </>
);
const FRIEND_AT: V3 = [6.2, -0.62, 0.55];           // pelvis of the friend, floating at "his laptop" facing the camera (-z), back to the window
const Friend: React.FC<{ f: number; at?: V3 }> = ({ f, at = FRIEND_AT }) => (
  <Body at={at} rot={[0, 180, 0]} pose="floatType" t={f / 30} spec={FRIEND} seed={FRIEND_SEED} expr={X.calm} />
);
const B7a = ({ f }: { f: number }) => {
  const t = f / 30;
  const at = drift([WINDOW.center[0], -0.38, GLASS_Z + 1.7], [0, 0.0001, 0.0006], f, S7);
  return (
    <WindowWorld inside toon={[0.2, 0.5, -0.85]} target={[WINDOW.center[0], 0.2, 1.0]}>
      <Body at={at} rot={[0, 180, 0]} pose="waveBoth" t={t} {...exprs(f, [[0, X.scream]])} />
      <Friend f={f} />
    </WindowWorld>
  );
};
const B7b = ({ f }: { f: number }) => {
  const t = (f - B7B) / 30;
  const at = drift(OUT_AT, [0, 0.00008, 0], f, B7B);
  return (
    <WindowWorld inside={false} toon={[0.8, 0.4, -0.2]} target={[WINDOW.center[0], 0.1, GLASS_Z + 0.5]}>
      <Body at={at} rot={[0, 180, 0]} pose="pound" t={t} {...exprs(f, [[0, X.pound]])} look={[-62, 4]} />
    </WindowWorld>
  );
};
const B7c = ({ f }: { f: number }) => {
  const t = (f - B7B) / 30;
  const at = drift(OUT_AT, [0, 0.00008, 0], f, B7B);
  return (
    <WindowWorld inside toon={[0.2, 0.5, -0.85]} target={[WINDOW.center[0], 0.2, 1.0]}>
      <Body at={at} rot={[0, 180, 0]} pose="pound" t={t} {...exprs(f, [[0, X.pound]])} />
      <Friend f={f} at={[6.2, -0.5, 0.5]} />
    </WindowWorld>
  );
};

// ================================================================ the shots
type CamKeys = Shot["cam"];
/** a slow push: key 0 frames the shot, key 1 glides (smootherstep) to the end framing over the whole shot */
const slow = (a: number, b: number, p0: V3, l0: V3, p1: V3, l1: V3, fov0 = 36, fov1 = fov0): CamKeys => [
  { f: a, pos: p0, look: l0, fov: fov0 },
  { f: a, dur: b - a, pos: p1, look: l1, fov: fov1 },
];
const base = { look: "day" as const, grade: SPACE_GRADE, ink: false, bloom: 0.12 };

export const shotsB = (): Shot[] => [
  {
    ...base, id: "B4a-brace", from: S4, to: B4B,
    cam: slow(S4, B4B, [0.95, 1.5, 2.9], [0, 1.15, 0], [0.55, 1.45, 2.2], [0, 1.22, 0], 38),
    dof: { blur: 5, focus: [0, 1.4, 0] },
    scene: ({ f }) => <B4a f={f} />,
  },
  {
    ...base, id: "B4b-hands", from: B4B, to: S5,
    cam: slow(B4B, S5, [0.35, 1.6, 1.95], [0, 1.38, 0.25], [0.2, 1.54, 1.8], [0, 1.34, 0.3], 38),
    dof: { blur: 6, focus: [0, 1.22, 0.46] },
    scene: ({ f }) => <B4b f={f} />,
  },
  {
    ...base, id: "B5a-tongue", from: S5, to: B5B,
    cam: slow(S5, B5B, [0.55, 1.57, 1.9], [0, 1.4, 0.05], [0.32, 1.5, 1.45], [0, 1.4, 0.1], 34),
    dof: { blur: 6, focus: [0, 1.4, 0.2] },
    scene: ({ f }) => <B5a f={f} />,
  },
  {
    ...base, id: "B5b-water", from: B5B, to: B5C,
    cam: slow(B5B, B5C, [0.75, 1.6, 2.4], [0.28, 1.45, 0.2], [0.6, 1.58, 2.1], [0.26, 1.45, 0.25], 40),
    dof: { blur: 6, focus: [0.3, 1.45, 0.5] },
    scene: ({ f }) => <B5b f={f} />,
  },
  {
    ...base, id: "B5c-forehead", from: B5C, to: S6,
    cam: slow(B5C, S6, [0.6, 1.64, 2.0], [0.22, 1.52, 0.3], [0.5, 1.62, 1.8], [0.2, 1.52, 0.3], 38),
    dof: { blur: 6, focus: [0, 1.55, 0.25] },
    scene: ({ f }) => <B5c f={f} />,
  },
  {
    ...base, id: "B6a-nofrost", from: S6, to: B6B,
    cam: slow(S6, B6B, [1.3, 1.65, 2.2], [0, 1.2, 0], [1.0, 1.62, 2.1], [0, 1.22, 0], 40),
    dof: { blur: 4, focus: [0, 1.2, 0] },
    scene: ({ f }) => <B6a f={f} />,
  },
  {
    ...base, id: "B6b-thermos", from: B6B, to: S7,
    cam: slow(B6B, S7, [1.5, 1.62, 2.1], [0.3, 1.3, 0.3], [1.2, 1.6, 1.95], [0.25, 1.3, 0.3], 40),
    dof: { blur: 4, focus: [0.2, 1.3, 0.4] },
    scene: ({ f }) => <B6b f={f} />,
  },
  {
    ...base, id: "B7a-inside", from: S7, to: B7B,
    cam: slow(S7, B7B, [5.88, 0.3, -1.0], [5.95, 0.12, 2.6], [5.88, 0.26, -0.65], [5.95, 0.12, 2.6], 52),
    dof: { blur: 4, focus: [5.95, 0.15, 3.0] },
    scene: ({ f }) => <B7a f={f} />,
  },
  {
    ...base, id: "B7b-pound", from: B7B, to: B7C,
    cam: slow(B7B, B7C, [8.8, 0.5, 3.3], [5.9, 0.15, 2.35], [8.2, 0.45, 3.1], [5.9, 0.15, 2.35], 32),
    dof: { blur: 4, focus: [6.0, 0.2, 2.6] },
    scene: ({ f }) => <B7b f={f} />,
  },
  {
    ...base, id: "B7c-glass", from: B7C, to: S8,
    cam: slow(B7C, S8, [5.7, 0.25, -0.5], [5.95, 0.22, 2.6], [5.8, 0.24, -0.1], [5.95, 0.22, 2.6], 28),
    dof: { blur: 6, focus: [5.95, 0.3, 2.6] },
    scene: ({ f }) => <B7c f={f} />,
  },
];
