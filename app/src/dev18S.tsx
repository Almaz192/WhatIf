// What If 18: test views of the street and the jewelry store (agent S).
import React from "react";
import { AbsoluteFill, Composition, registerRoot } from "remotion";
import { Shots } from "./engine/Stage";
import { SceneReset } from "./videos/stoptime/WiStop";
import { Act, liveOn, Man, move, sh, STAND, V3 } from "./videos/saytrue/act";
import { COP, HERO } from "./videos/animals/cast";
import { PetDog } from "./cast/say/pets";
import { BENCH, STAGE, Street18 } from "./world/animals/street";
import { BUST, COP_AT, FISH, HERO_AT, JewelShop, KEY_FRONT } from "./world/animals/jewel";
const act = (p: V3, r: number, e: Act["expr"] = "neutral"): Act => ({ pose: liveOn(STAND, 20), position: p, rotationY: r, t: 100, look: [0, 0, 0], expr: e, blink: 0 });
const Crew: React.FC = () => (<><Man s={HERO} a={act(STAGE.hero.p, STAGE.hero.yaw)} /><PetDog position={STAGE.dog.p} rotationY={STAGE.dog.yaw} t={2} pose="sit" /><Man s={COP} a={act(STAGE.cop.p, STAGE.cop.yaw)} /></>);
type Cam = { pos: V3; at: V3; fov: number; s: () => React.ReactNode };
const st = (pos: V3, at: V3, fov: number, target: V3 = STAGE.center, size = 9, crew = true): Cam => ({ pos, at, fov, s: () => <><Street18 f={20} target={target} size={size} />{crew ? <Crew /> : null}</> });
/** stand-in of the bowl */
const Bowl: React.FC = () => <mesh position={[FISH[0], FISH[1] + 0.13, FISH[2]]}><sphereGeometry args={[0.15, 32, 20]} /><meshStandardMaterial color="#9fd8e8" transparent opacity={0.35} roughness={0.05} depthWrite={false} /></mesh>;
const jw = (pos: V3, at: V3, fov: number, k?: V3, crew = false): Cam => ({ pos, at, fov, s: () => <><JewelShop f={20} keyDir={k} /><Bowl />{crew ? <><Man s={HERO} a={{ ...act(HERO_AT.p, HERO_AT.yaw), pose: liveOn({ ...STAND, spine: [22, 0, 0], hipL: [-12, 0, 3], hipR: [-12, 0, -3] }, 20) }} /><Man s={COP} a={act(COP_AT.p, COP_AT.yaw)} /></> : null}</> });
const V: Cam[] = [
  st([-1.6, 0.9, -1.6], [-1.75, 1.25, -8], 58),                       // 0 the facade behind the stage
  st([2.4, 0.8, -6.1], [-3.2, 1.35, -7.2], 56),                       // 1 to the west, into the sun
  st([-6.2, 1.0, -6.6], [1.5, 1.3, -7.2], 54),                        // 2 to the east, the police car
  st([-2.4, 1.1, -8.7], [-0.6, 1.7, 6], 56),                          // 3 across the road: BOOKS
  st([-6.0, 1.1, -4.9], BENCH.seat, 50, BENCH.p, 6, false),           // 4 the bench
  st([-0.4, 1.7, 5.5], [0, 2.7, -9], 62, [0, 1, -8], 12),             // 5 the whole front
  st([9, 3.4, 3.2], [-9, 1.9, -7], 60, [-2, 1, -5], 14),              // 6 the wide view
  st([0.5, 1.2, 4.2], [0.6, 1.5, 9], 60, [0, 1, 8], 7, false),        // 7 BOOKS
  jw([0.55, 1.5, -9.75], [0, 1.25, -13], 58, KEY_FRONT),                // 8 the counter from the customer's side
  jw([0.62, 1.22, -13.75], [0.36, 1.3, -11.4], 56, undefined, true),    // 9 over the bowl to the hero, the street behind him
  jw([-0.1, 1.42, -11.75], BUST.chest, 40, KEY_FRONT),                  // 10 the bust, close
  jw([0.95, 1.3, -11.75], [0.12, 1.16, -12.75], 44, KEY_FRONT),         // 11 the bowl's place, the bust behind it
  jw([-2.9, 1.7, -14.2], [1.6, 1.15, -9.8], 62, undefined, true),       // 12 the whole shop to the door
];
/** hold = one view for all frames (timing, flicker) */
const Film: React.FC<{ hold?: number; cam?: { pos: V3; look: V3; fov?: number } }> = ({ cam, hold }) => <AbsoluteFill><Shots shots={(hold === undefined ? V : [V[hold]]).map((v, i) => sh("t" + i, i, hold === undefined ? i + 1 : 60, "golden", move(i, i + 1, cam?.pos ?? v.pos, cam?.pos ?? v.pos, cam?.look ?? v.at, cam?.look ?? v.at, cam?.fov ?? v.fov), () => <><SceneReset />{v.s()}</>))} /></AbsoluteFill>;
registerRoot(() => <Composition id="V" component={Film} durationInFrames={60} fps={30} width={1080} height={1920} />);
