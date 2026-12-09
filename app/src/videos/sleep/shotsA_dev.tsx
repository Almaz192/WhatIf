// Agent A dev entry (What If 05): the cast sheet without Root.tsx.
//   npx remotion bundle src/videos/sleep/shotsA_dev.tsx --out-dir $STUDIO_TMP/whatif05-A-dev  ->  composition "SleepACast"
// Frames: 0 hero ages (full body), 1 wife looks, 2 daughter / baby / bunny / burglar / parents, 3 hero heads, 4 wife /
// daughter / burglar heads, 5 the baby crying close, 6 hero 3 / wife 3 heads close.
import React from "react";
import { Composition, registerRoot } from "remotion";
import { Shots } from "../../engine/Stage";
import type { Shot } from "../../engine/Stage";
import { LookRig } from "../../engine/rig";
import { You } from "../../cast/You";
import { Person } from "../../cast/people";
import type { YouSpec } from "../../cast/You";
import type { ExprName } from "../../cast/face";
import type { PoseInput } from "../../cast/rig";
import { heroAt, wifeAt, daughterAt, burglarSpec, PARENTS, HERO_SEED, WIFE_SEED, DAUGHTER_SEED, BURGLAR_SEED } from "./cast";
import { Baby, Bunny } from "../../world/sleep/baby";

type V3 = [number, number, number];
type Entry = { spec: YouSpec; seed: number; expr?: ExprName; pose?: PoseInput };
const FLEX: PoseInput = { ikL: { hand: [0.3, 1.5, 0.12], pole: [1.0, 1.1, -0.2] }, ikR: { hand: [-0.3, 1.5, 0.12], pole: [-1.0, 1.1, -0.2] } };
const Floor: React.FC = () => (
  <>
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[40, 40]} /><meshStandardMaterial color="#c9bfae" /></mesh>
    <mesh position={[0, 3, -2]} receiveShadow><planeGeometry args={[40, 8]} /><meshStandardMaterial color="#e6dcc8" /></mesh>
  </>
);
const row = (list: Entry[], gap: number, headOnly = false, y = 0) => list.map((e, i) => {
  const x = headOnly ? ((i % 2) - 0.5) * 0.46 : (i - (list.length - 1) / 2) * gap;
  y = headOnly ? 1.42 - Math.floor(i / 2) * 0.44 : y;
  return headOnly
    ? <You key={i} spec={e.spec} headOnly position={[x, y, 0]} scale={1} seed={e.seed} expr={e.expr ?? "neutral"} blink={0} look={[12, 0, 0]} />
    : <Person key={i} spec={e.spec} pose={e.pose} position={[x, 0, 0]} rotationY={14} seed={e.seed} expr={e.expr ?? "neutral"} blink={0} />;
});
const shot = (i: number, cam: { pos: V3; look: V3; fov: number }, body: React.ReactNode): Shot => ({
  id: `cast${i}`, from: i, to: i + 1, look: "interior", ink: false,
  cam: [{ f: i, cut: true, ...cam }],
  scene: () => (<><LookRig look="interior" target={[0, 1, 0]} shadowSize={6} /><Floor />{body}</>),
});
const H = [heroAt(0), heroAt(1), heroAt(1, { wedding: true }), heroAt(2), heroAt(3)];
const SHOTS: Shot[] = [
  shot(0, { pos: [0, 1.0, 8.6], look: [0, 0.9, 0], fov: 40 }, row(H.map((spec) => ({ spec, seed: HERO_SEED })), 0.68)),
  shot(1, { pos: [0, 1.0, 8.6], look: [0, 0.9, 0], fov: 40 }, row([wifeAt(0), wifeAt(0, { wedding: true }), wifeAt(1), wifeAt(1, { sweater: true }), wifeAt(3)].map((spec) => ({ spec, seed: WIFE_SEED })), 0.68)),
  shot(2, { pos: [0, 1.0, 8.6], look: [0, 0.9, 0], fov: 40 }, <>
    {row([{ spec: daughterAt(1), seed: DAUGHTER_SEED }, { spec: burglarSpec, seed: BURGLAR_SEED }, { spec: PARENTS.mom, seed: 5 }, { spec: PARENTS.dad, seed: 13 }, { spec: heroAt(0), seed: HERO_SEED }], 0.68)}
    <Bunny position={[-1.0, 0.25, 0.9]} scale={1.5} />
    <Baby position={[0.9, 0.3, 1.1]} rotation={[0.6, -0.3, 0]} cry={1} t={0.2} />
  </>),
  shot(3, { pos: [0, 0.98, 3.3], look: [0, 0.98, 0], fov: 30 }, row(H.map((spec) => ({ spec, seed: HERO_SEED })), 0.52, true, 1.0)),
  shot(4, { pos: [0, 0.98, 3.3], look: [0, 0.98, 0], fov: 30 }, row([{ spec: wifeAt(0), seed: WIFE_SEED, expr: "smile" }, { spec: wifeAt(3), seed: WIFE_SEED, expr: "tender" }, { spec: daughterAt(1), seed: DAUGHTER_SEED, expr: "smile" }, { spec: burglarSpec, seed: BURGLAR_SEED, expr: "gasp" }, { spec: heroAt(0), seed: HERO_SEED, expr: "eyebrow" }], 0.52, true, 1.0)),
  shot(5, { pos: [0.1, 1.95, -0.95], look: [0, 1.0, 0.1], fov: 30 }, <>
    <Baby position={[-0.17, 0.95, 0]} rotation={[0, 0, 0]} cry={1} t={0.3} />
    <Baby position={[0.2, 1.05, 0.1]} rotation={[-0.9, 0, 0]} cry={0} t={0.3} />
  </>),
  shot(6, { pos: [0, 1.2, 3.0], look: [0, 1.2, 0], fov: 30 }, row([{ spec: heroAt(0), seed: HERO_SEED, expr: "deadpan" }, { spec: heroAt(3), seed: HERO_SEED, expr: "wistful" }, { spec: wifeAt(3, { cardigan: false }), seed: WIFE_SEED, expr: "asleep" }, { spec: PARENTS.dad, seed: 13, expr: "snore" }], 0.5, true, 1.0)),
  // 7: muscle 0 / 0.5 / 1 (sweat), muscle 1 (tee), close on the chests: hero 1, wedding (tie), hero 3, wife 3
  shot(7, { pos: [0, 1.2, 6.2], look: [0, 1.1, 0], fov: 40 }, row([
    { spec: { ...heroAt(0), top: "tee", top2: "#fdf7ea" }, seed: HERO_SEED, pose: FLEX }, { spec: { ...heroAt(0), top: "tee", top2: "#fdf7ea", muscle: 1 }, seed: HERO_SEED, pose: FLEX },
    { spec: { ...heroAt(0), muscle: 1 }, seed: HERO_SEED, pose: FLEX }], 0.72)),
  shot(8, { pos: [0, 1.25, 4.2], look: [0, 1.1, 0], fov: 40 }, row([
    { spec: heroAt(1), seed: HERO_SEED }, { spec: heroAt(1, { wedding: true }), seed: HERO_SEED }, { spec: heroAt(3), seed: HERO_SEED }, { spec: wifeAt(3), seed: WIFE_SEED }], 0.62)),
];
const Cast: React.FC = () => <Shots shots={SHOTS} />;
const DevRoot: React.FC = () => <Composition id="SleepACast" component={Cast} durationInFrames={SHOTS.length} fps={30} width={1080} height={1920} />;
registerRoot(DevRoot);
