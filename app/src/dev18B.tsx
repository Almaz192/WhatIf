// What If 18: agent B's test views (not in the video): bash scripts/an18Stills.sh B out.jpg 0 1 2 ...
import React from "react";
import { AbsoluteFill, Composition, registerRoot } from "remotion";
import { Shots } from "./engine/Stage";
import type { LookName } from "./engine/looks";
import { SceneReset } from "./videos/stoptime/WiStop";
import { Act, liveOn, Man, move, sh, STAND, V3 } from "./videos/saytrue/act";
import { HERO } from "./videos/animals/cast";
import { Cat, PetDog } from "./cast/say/pets";
import { BookShop, BOWL, CAT, DOG, HERO_AT, Leash, PawPrints } from "./world/animals/shop";
void BOWL;
const act = (p: V3, r: number, e: Act["expr"], look: [number, number] = [0, 0]): Act => ({ pose: liveOn(STAND, 20), position: p, rotationY: r, t: 100, look: [...look, 0], expr: e, blink: 0 });
const Cast: React.FC<{ dog?: boolean; hero?: boolean }> = ({ dog = true, hero = true }) => <>{hero ? <Man s={HERO} a={act(HERO_AT, 176, "neutral", [0, 16])} /> : null}<Cat position={CAT} rotationY={0} t={2} pose="sit" color="#8b8790" patch="#54505c" />{dog ? <PetDog position={DOG} rotationY={165} t={2.5} pose="sit" /> : null}</>;
type View = { pos: V3; at: V3; fov: number; look?: LookName; dof?: number; focus?: V3; s: () => React.ReactNode };
const V: View[] = [
  { pos: [0.12, 1.86, -4.2], at: [-0.12, 0.98, 0], fov: 45, dof: 6, focus: [0.2, 1.45, -1.72], s: () => <><BookShop f={10} target={[-0.2, 1, -0.8]} size={3.2} beams={0.4} /><Cast /></> },                                    // 1 past the cat to the hero, the dog and the door
  { pos: [0.02, 1.42, -1.62], at: [0.3, 1.27, -2.66], fov: 40, dof: 9, focus: CAT, s: () => <><BookShop f={10} target={[0.2, 1.2, -2.2]} size={2} /><Cast hero={false} /></> },                                   // 2 the cat, the evening street behind her
  { pos: [0.05, 0.92, -1.95], at: [-0.42, 0.24, 1.0], fov: 58, s: () => <><BookShop f={10} target={[-0.4, 0.6, 0.8]} size={2.8} sun="door" door={0.45} bell={0.3} /><Leash /><PawPrints /></> },                    // 3 the empty floor
  { pos: [0.5, 1.45, -8.3], at: [0.12, 1.75, -2.6], fov: 44, s: () => <><BookShop f={10} target={[0, 1.2, -2.6]} size={4} /><Cat position={CAT} rotationY={170} t={2} pose="sit" color="#8b8790" patch="#54505c" /></> },                                                   // 4 from the street
  { pos: [-1.5, 1.6, -0.2], at: [-0.95, 1.45, 2.2], fov: 50, s: () => <><BookShop f={40} target={[-0.4, 0.8, 1.2]} size={2.8} sun="door" door={0.85} bell={-1} /><PawPrints /></> },                                      // 5 the door wide open, the bell at the end of its swing
  { pos: [1.5, 1.7, -2.0], at: [-1.0, 1.0, 1.4], fov: 66, s: () => <><BookShop f={10} target={[0, 1, 0]} size={3.4} /><Cast /></> },                                                                                // 5 the whole room to the door
  { pos: [-0.9, 1.75, 2.0], at: [0.35, 1.15, -2.0], fov: 62, s: () => <><BookShop f={10} target={[0, 1, 0]} size={3.4} /><Cast /></> },                                                                             // 6 the whole room to the window
];
const N = V.length;                                                          // frames N..N+19 = view 1 with a moving camera: only to time a frame
const Root: React.FC = () => <AbsoluteFill><Shots shots={[...V, V[0]].map((v, i) => sh("b" + i, i, i < N ? i + 1 : N + 20, v.look ?? "interior", move(i, i < N ? i + 1 : N + 20, v.pos, i < N ? v.pos : [v.pos[0], v.pos[1], v.pos[2] + 0.2], v.at, v.at, v.fov), () => <><SceneReset />{v.s()}</>, v.dof ? { dof: { blur: v.dof, focus: v.focus ? () => v.focus! : undefined } } : {}))} /></AbsoluteFill>;
registerRoot(() => <Composition id="V" component={Root} durationInFrames={N + 20} fps={30} width={1080} height={1920} />);
