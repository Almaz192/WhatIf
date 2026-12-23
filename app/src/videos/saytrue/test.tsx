// What If 16: test views of the set and the animals (not in the video). ENTRY=src/devSayT.tsx B=sayT T=sayT node scripts/midStills.mjs out.jpg T 0 1 2
import React from "react";
import { AbsoluteFill } from "remotion";
import { Shots } from "../../engine/Stage";
import type { LookName } from "../../engine/looks";
import { SceneReset } from "../stoptime/WiStop";
import { CarCabin, CAR16, carToWorld, Home16, HomeWindowOutside, WallCarFrame } from "../../world/say/home";
import { Horse } from "../../cast/say/horse";
import { Cat, PET_COLORS, PetDog, PetUmbrella, umbOnFloor } from "../../cast/say/pets";
import { Act, Hero, liveOn, Man, move, sh, STAND, V3 } from "./act";
import { MOM } from "./cast";
void CarCabin; void WallCarFrame; void CAR16;
const act = (p: V3, r: number, e: Act["expr"], look: [number, number] = [0, 0], pose = STAND): Act => ({ pose: liveOn(pose, 20), position: p, rotationY: r, t: 100, look: [...look, 0], expr: e, blink: 0 });
const Crew: React.FC = () => (<>
  <Horse position={[-2.3, 0, -1.45]} t={3} look={[12, 0]} hoofUp={1} fork={1} napkin />
  <Cat position={[-0.25, 0.46, -1.75]} t={2} pose="sit" /><PetDog position={[0.55, 0.46, -1.75]} t={2.5} pose="sit" /><Cat position={[1.0, 0, -0.9]} rotationY={-30} t={1} pose="stand" color={PET_COLORS.cats[1].color} />
  <PetUmbrella matrix={umbOnFloor([-0.9, 0, -0.9], 30)} /><PetUmbrella matrix={umbOnFloor([0.6, 0, -0.5], 200)} color="#3c78c8" />
</>);
const V: { look: LookName; pos: V3; at: V3; fov: number; s: () => React.ReactNode }[] = [
  { look: "bank", pos: [0.5, 1.5, 0.35], at: [3.2, 1.35, 0.45], fov: 52, s: () => <><Home16 f={20} target={[2.6, 1.2, 0.5]} size={3.4} /><Hero a={act([2.5, 0, 1.2], 195, "tired", [25, -14])} /></> },
  { look: "bank", pos: [2.0, 1.5, -0.75], at: [2.62, 1.38, 0.9], fov: 44, s: () => <><Home16 f={20} target={[2.6, 1.2, 0.5]} size={3.4} /><Hero a={act([2.5, 0, 1.0], 170, "neutral", [20, 0])} /></> },
  { look: "bank", pos: [5.1, 1.5, 0.75], at: [2.35, 1.45, 0.5], fov: 34, s: () => <><HomeWindowOutside w={90} /><Hero a={act([2.35, 0, 0.5], 90, "tired")} /></> },
  { look: "bank", pos: [-0.3, 1.9, 5.0], at: [-0.65, 2.1, -2], fov: 60, s: () => <><Home16 f={20} target={[-0.4, 1.4, -1]} size={6} car={1} hazard={1} fall={1} /><Crew /><Hero a={act([0.1, 0, 1.8], 20, "panic")} /><Man s={MOM} a={act([1.9, 0, -1.7], -20, "shock")} /></> },
  { look: "bank", pos: [-1.35, 1.6, 1.5], at: [-2.3, 1.35, -1.2], fov: 46, s: () => <><Home16 f={20} target={[-2.2, 1.2, -1]} size={3.6} /><Crew /></> },
  { look: "bank", pos: [0.4, 1.5, 0.8], at: [2.4, 1.2, -3.4], fov: 46, s: () => <><Home16 f={20} target={[2, 1.2, -2]} size={3.6} door={1} /><Man s={MOM} a={act([2.4, 0, -2.6], -30, "shock")} /></> },
  { look: "bank", pos: carToWorld([3.1, 1.5, 0.9]), at: carToWorld([0.3, 1.1, 0.35]), fov: 44, s: () => <Home16 f={20} target={[-0.4, 2.8, -2.4]} size={4} car={1} hazard={1} rail={false} /> },
  { look: "bank", pos: [0.1, 0.95, 0.2], at: [0.15, 0.75, -1.8], fov: 40, s: () => <><Home16 f={20} target={[0.2, 0.8, -1.6]} size={2.6} car={1} /><Crew /></> },
];
export const SAY_TESTS = V.length;
export const SayTest: React.FC = () => <AbsoluteFill><Shots shots={V.map((v, i) => sh("t" + i, i, i + 1, v.look, move(i, i + 1, v.pos, v.pos, v.at, v.at, v.fov), () => <><SceneReset />{v.s()}</>))} /></AbsoluteFill>;
