// What If 18: test sheet of the dog (agent D). bash scripts/an18Stills.sh D out.jpg <frame> ... : each frame is one set-up of V below
import React from "react";
import { AbsoluteFill, Composition, registerRoot } from "remotion";
import { LookRig } from "./engine";
import { Shots } from "./engine/Stage";
import { SceneReset } from "./videos/stoptime/WiStop";
import { move, sh, V3 } from "./videos/midnight/act";
import { Gem, Leash, Scruff, ScruffProps } from "./cast/animals/dog";
type Cam = [V3, V3, number];
const FULL: Cam = [[0.75, 0.55, 2.1], [0, 0.37, 0.02], 30], FRONT: Cam = [[0, 0.52, 2.2], [0, 0.37, 0], 30], SIDE: Cam = [[2.4, 0.5, 0.1], [0, 0.36, 0.08], 34], HEAD: Cam = [[0.16, 0.64, 1.15], [0, 0.61, 0.06], 28], H34: Cam = [[0.72, 0.68, 0.95], [0, 0.6, 0.07], 28], CHEST: Cam = [[0.35, 0.5, 0.85], [0.03, 0.44, 0.05], 26];
const d = (p: Partial<ScruffProps>) => <Scruff t={2.2} blink={0} {...p} />;
const V: [Cam, () => React.ReactNode][] = [
  [FRONT, () => d({})], [FULL, () => d({ mood: "honest" })], [SIDE, () => d({})], [FULL, () => d({ pose: "point", mood: "sure", mouth: 0.6 })],                                                   // 0-3
  [FULL, () => d({ pose: "stand", mood: "happy" })], [SIDE, () => d({ pose: "walk", phase: 0.2 })], [SIDE, () => d({ pose: "sneak", phase: 0.1, mood: "sly" })], [FULL, () => d({ pose: "sneak", phase: 0.35, mood: "sly" })],   // 4-7
  [HEAD, () => d({})], [HEAD, () => d({ mouth: 0.5 })], [HEAD, () => d({ mouth: 1 })], [H34, () => d({ mouth: 1, mood: "sure" })],                                                              // 8-11
  [HEAD, () => d({ mood: "honest" })], [HEAD, () => d({ mood: "sly" })], [HEAD, () => d({ mood: "sure" })], [HEAD, () => d({ mood: "worried" })], [HEAD, () => d({ mood: "guilty" })], [HEAD, () => d({ mood: "happy" })],   // 12-17
  [CHEST, () => d({ glint: 0 })], [CHEST, () => d({ glint: 0.5 })], [CHEST, () => d({ glint: 1 })], [FULL, () => d({ glint: 1, mood: "honest" })],                                             // 18-21
  [FULL, () => d({ inMouth: true, mood: "honest" })], [FULL, () => d({ pose: "stand", leash: [-0.55, 0.95, 0.5] })], [[[0.3, 1.0, 1.5], [0, 0, 0], 60], () => <Leash rotationY={35} />], [[[0.02, 0.1, 0.5], [0, 0.05, 0], 22], () => <><Gem position={[-0.05, 0.05, 0]} /><Gem position={[0.03, 0.05, 0]} rotation={[-20, 25, 0]} seed={2} star={1} glow={2.5} /></>],   // 22-25
  [HEAD, () => d({ blink: 1 })], [H34, () => d({ look: [40, 10] })], [FRONT, () => d({ pose: "sneak", phase: 0.6 })], [[[-1.2, 0.8, -1.8], [0, 0.35, 0], 30], () => d({})], [CHEST, () => d({ pose: "stand", glint: 1, position: [0, 0.04, -0.22] })], [FULL, () => d({ pose: "walk", phase: 0.55, tail: 2 })],   // 26-31
];
const Room: React.FC = () => (<><SceneReset /><LookRig look="golden" az={125} el={40} keyColor="#ffe0b4" keyI={2.6} fillI={0.7} bg="#c98f5c" fog={undefined} target={[0, 0.3, 0]} shadowSize={2} />
  <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[30, 30]} /><meshStandardMaterial color="#b98258" roughness={1} /></mesh></>);
const Test: React.FC = () => <AbsoluteFill><Shots shots={V.map(([[p, l, f]], i) => sh("d" + i, i, i + 1, "golden", move(i, i + 1, p, p, l, l, f), () => <><Room />{V[i][1]()}</>))} /></AbsoluteFill>;
registerRoot(() => <Composition id="V" component={Test} durationInFrames={V.length} fps={30} width={1080} height={1920} />);
