// What If 18: test views of the fish bowl and the pigeon (agent F; not in the video)
import React from "react";
import { AbsoluteFill, Composition, registerRoot } from "remotion";
import * as THREE from "three";
import { Shots } from "./engine/Stage";
import { LookRig } from "./engine";
import { SceneReset } from "./videos/stoptime/WiStop";
import { move, sh, V3 } from "./videos/midnight/act";
import { FishBowl, FishBowlProps } from "./cast/animals/fish";
import { BreadBag, BreadSlice, CrumbFall, Crumbs, Pigeon, PigeonProps } from "./cast/animals/pigeon";
import { mul, Rx, Ry, T } from "./cast/say/cat";
const std = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.85 });
const wood = std("#9a6a42"), wall = std("#7f9a94"), dark = std("#4a6a72"), shelf = std("#b98a5a");
const Set: React.FC<{ s?: number }> = ({ s = 1 }) => (<>
  <LookRig look="interior" az={140} el={38} keyI={2.4} fillI={0.7} target={[0, 0.15, 0]} shadowSize={1.2 * s} />
  <mesh position={[0, -0.03, 0]} material={wood} receiveShadow castShadow><boxGeometry args={[2.4, 0.06, 1.2]} /></mesh>
  <mesh position={[0, 0.5, -1.2]} material={wall} receiveShadow><boxGeometry args={[5, 4, 0.1]} /></mesh>
  <mesh position={[-0.45, 0.5, -1.05]} material={dark} castShadow><boxGeometry args={[0.35, 0.9, 0.12]} /></mesh>
  <mesh position={[0.5, 0.42, -1.0]} material={shelf} castShadow><boxGeometry args={[0.7, 0.05, 0.25]} /></mesh>
</>);
const fish = (p: Partial<FishBowlProps>) => () => <><Set /><FishBowl t={1} {...p} /></>;
const near: [V3, V3, number] = [[0, 0.2, 0.95], [0, 0.14, 0], 26], face: [V3, V3, number] = [[0, 0.17, 0.62], [0, 0.145, 0.05], 22];
const VIEWS: { c: [V3, V3, number]; s: () => React.ReactNode }[] = [
  { c: near, s: fish({}) }, { c: near, s: fish({ lap: 0.12 }) }, { c: near, s: fish({ lap: 0.27 }) }, { c: near, s: fish({ lap: 0.5 }) }, { c: near, s: fish({ lap: 0.73 }) }, { c: near, s: fish({ lap: 0.9 }) },                            // 0-5 the round
  { c: face, s: fish({ mood: "excited" }) }, { c: face, s: fish({ mood: "excited", mouth: 0.5 }) }, { c: face, s: fish({ mood: "excited", mouth: 1 }) },                                                                                         // 6-8 mouths
  { c: face, s: fish({ mood: "blank" }) }, { c: face, s: fish({ mood: "happy" }) }, { c: face, s: fish({ mood: "thinking" }) }, { c: face, s: fish({ mood: "blank", mouth: 0.6 }) }, { c: face, s: fish({ mood: "happy", mouth: 1, look: [30, 5] }) },  // 9-13 moods
  { c: [[0.55, 0.3, 0.75], [0, 0.13, 0], 26], s: fish({ lap: 0 }) }, { c: [[0, 0.45, 2.2], [0, 0.2, 0], 34], s: fish({ mouth: 0.8 }) }, { c: [[0.2, 0.75, 0.7], [0, 0.12, 0], 28], s: fish({ lap: 0.3 }) }, { c: near, s: fish({ blink: 1 }) },          // 14-17 3/4, wide, from above, blink
];
const bird = (p: Partial<PigeonProps>) => () => <><Set /><Pigeon t={1} {...p} /></>;
const pn: [V3, V3, number] = [[0, 0.24, 1.25], [0, 0.18, 0], 24], p34: [V3, V3, number] = [[0.75, 0.3, 1.0], [0, 0.17, 0.02], 24], ps: [V3, V3, number] = [[1.25, 0.24, 0.02], [0, 0.17, 0.02], 25], pf: [V3, V3, number] = [[0.12, 0.31, 0.62], [0, 0.29, 0.05], 20];
VIEWS.push(
  { c: pn, s: bird({}) }, { c: p34, s: bird({}) }, { c: ps, s: bird({}) }, { c: pn, s: bird({ full: 1 }) }, { c: p34, s: bird({ full: 1, mood: "smug" }) }, { c: ps, s: bird({ full: 1 }) },                                               // 18-23
  { c: pf, s: bird({}) }, { c: pf, s: bird({ mouth: 0.5 }) }, { c: pf, s: bird({ mouth: 1 }) }, { c: pf, s: bird({ mood: "smug" }) }, { c: pf, s: bird({ mood: "blank" }) }, { c: pf, s: bird({ mood: "blank", look: [35, 8], mouth: 0.6 }) },  // 24-29 faces
  { c: p34, s: bird({ wing: 1, mouth: 0.7 }) }, { c: [[0, 0.26, 1.7], [0, 0.18, 0], 24], s: bird({ shrug: 1, mood: "blank", mouth: 0.4 }) }, { c: [[1.4, 0.24, 0.1], [0, 0.14, 0.08], 25], s: bird({ peck: 1 }) }, { c: [[1.4, 0.24, 0.1], [0, 0.14, 0.08], 25], s: bird({ peck: 0.5 }) }, { c: [[0, 0.26, 1.7], [0, 0.18, 0], 24], s: bird({ wing: 1, mouth: 1 }) }, { c: ps, s: bird({ bob: 1 }) }, { c: pn, s: bird({ wing: 0.5 }) }, { c: pn, s: bird({ shrug: 0.5, full: 1 }) },  // 30-37 acts
  { c: [[0.25, 0.35, 1.1], [0, 0.1, 0], 36], s: () => <><Set /><BreadBag matrix={T(-0.14, 0, 0)} /><BreadBag matrix={mul(T(0.13, 0, -0.03), Ry(-20))} empty={1} /><Crumbs position={[0, 0, 0.16]} /></> },                                            // 38 bags
  { c: [[0, 0.25, 0.8], [0, 0.1, 0], 28], s: () => <><Set />{[0, 1, 2, 3].map((b) => <BreadSlice key={b} bite={b} matrix={mul(T(-0.06 + 0.12 * (b % 2), 0.17 - 0.11 * Math.floor(b / 2), 0), Rx(-6))} />)}<CrumbFall from={[0, 0.2, 0.1]} t={0.4} /></> },  // 39 slices
  { c: [[0.6, 0.6, 2.6], [0, 0.2, 0], 30], s: () => <><Set /><Pigeon t={1} position={[-0.25, 0, 0.2]} rotationY={25} mouth={0.8} wing={1} /><FishBowl t={1} position={[0.25, 0, 0]} mouth={0.7} /></> },                                             // 40 phone size
  { c: [[-0.7, 0.35, -1.0], [0, 0.17, 0], 24], s: bird({}) },                                                                                                                                                                      // 41 from behind
);
const D = VIEWS.length;
const V: React.FC = () => <AbsoluteFill><Shots shots={VIEWS.map((v, i) => sh("v" + i, i, i + 1, "interior", move(i, i + 1, v.c[0], v.c[0], v.c[1], v.c[1], v.c[2]), () => <><SceneReset />{v.s()}</>))} /></AbsoluteFill>;
registerRoot(() => <Composition id="V" component={V} durationInFrames={D} fps={30} width={1080} height={1920} />);
