// What If 18: agent C's test views of <Madame> and the food (not in the video).  bash scripts/an18Stills.sh C out.jpg 0 1 2
import React from "react";
import { AbsoluteFill, Composition, registerRoot } from "remotion";
import { Shots, type Shot } from "./engine/Stage";
import { LookRig, NOINK } from "./engine";
import { SceneReset } from "./videos/stoptime/WiStop";
import { Madame, CAT_PTS, type MadameProps } from "./cast/animals/cat";
import { CatBowl, KibbleBag, Kibble, FancyTin, bagMouth } from "./cast/animals/food";
import { place } from "./cast/say/cat";
type V3 = [number, number, number];
void NOINK;
const Room: React.FC<{ at: V3; size?: number }> = ({ at, size = 0.8 }) => (<>
  <LookRig look="interior" background sunWorld={[0.62, 0.72, 0.75]} target={at} shadowSize={size} keyColor="#ffd9a4" keyI={2.4} sky="#ffe9d0" ground="#8a6a54" fillI={0.7} bg="#8d6a4e" envI={0.4} />
  <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[6, 6]} /><meshStandardMaterial color="#a9764a" roughness={0.8} /></mesh>
  <mesh position={[0, 1.5, -0.9]} receiveShadow><planeGeometry args={[6, 3]} /><meshStandardMaterial color="#6f8f86" roughness={0.9} /></mesh>
</>);
type Vw = { pos: V3; at: V3; fov: number; s: () => React.ReactNode };
const cat = (p: Partial<MadameProps>, pos: V3, at: V3, fov: number): Vw => ({ pos, at, fov, s: () => <><Room at={at} /><Madame t={1} blink={0} {...p} /></> });
const food = (n: () => React.ReactNode, pos: V3, at: V3, fov: number): Vw => ({ pos, at, fov, s: () => <><Room at={at} size={0.4} />{n()}</> });
const E = CAT_PTS.sit.eyes, face = (p: Partial<MadameProps>): Vw => cat(p, [0, E[1] - 0.005, 0.86], [0, E[1] - 0.012, 0], 21);
const V: Vw[] = [
  cat({}, [0, 0.34, 1.5], [0, 0.21, 0], 27), cat({}, [0.95, 0.4, 1.15], [0, 0.21, 0], 27), cat({}, [1.5, 0.3, 0.02], [0, 0.21, 0], 27), cat({}, [-0.9, 0.45, -0.75], [0, 0.21, 0], 30),
  /* 4 */ face({}), face({ mouth: 0.5 }), face({ mouth: 1 }), face({ lids: 0.55, gaze: [32, 0], mood: "knowing", mouth: 0.4 }),
  /* 8 */ face({ mood: "sharp", lids: 0.35 }), face({ mood: "pleased", lids: 0.5 }), face({ lids: 0 }), face({ blink: 1 }),
  /* 12 */ cat({ pose: "loaf" }, [0.75, 0.42, 1.25], [0, 0.13, 0.03], 27), cat({ pose: "eat" }, [0.85, 0.4, 1.15], [0, 0.13, 0.06], 27), cat({ pose: "eat", dip: 0 }, [0.85, 0.4, 1.15], [0, 0.15, 0.06], 27), cat({ pose: "loaf" }, [0, 0.3, 1.5], [0, 0.13, 0.03], 27),
  /* 16 */ cat({ tail: 2, t: 1.2, mood: "sharp" }, [0.75, 0.6, 1.4], [0, 0.18, 0], 32), face({ lick: 0.3 }), face({ lick: 0.5, mood: "pleased" }), face({ lick: 0.72 }),
  /* 20 */ cat({}, [0, 0.32, 0.95], [0, 0.27, 0], 27), cat({ gaze: [-32, 4], lids: 0.5 }, [0.5, 0.36, 0.9], [0, 0.26, 0], 25),
  /* 22 */ food(() => <CatBowl kind="dry" />, [0.05, 0.22, 0.36], [0, 0.025, 0], 30), food(() => <CatBowl kind="good" />, [0.05, 0.22, 0.36], [0, 0.025, 0], 30), food(() => <CatBowl kind="dry" level={0.15} />, [0.05, 0.22, 0.36], [0, 0.025, 0], 30), food(() => <CatBowl kind="good" level={0.4} />, [0.05, 0.22, 0.36], [0, 0.025, 0], 30),
  /* 26 */ food(() => <KibbleBag />, [0.12, 0.3, 0.85], [0, 0.15, 0], 28), food(() => { const m = place([-0.2, 0.22, 0], 0); return <><KibbleBag matrix={m} tilt={118} /><Kibble from={bagMouth(m, 118)} to={[0, 0.03, 0]} t={1.2} /><CatBowl level={0.6} /></>; }, [0.1, 0.35, 1.2], [-0.05, 0.2, 0], 32),
  /* 28 */ food(() => <FancyTin />, [0.03, 0.17, 0.24], [0, 0.012, 0], 26), food(() => <FancyTin open={1} />, [0.03, 0.12, 0.2], [0, 0.02, 0], 34),
  /* 30 */ { pos: [0.75, 0.4, 1.1], at: [0, 0.12, 0.08], fov: 27, s: () => <><Room at={[0, 0.1, 0]} /><Madame t={1} blink={0} pose="eat" chew={1} mood="pleased" /><CatBowl kind="good" level={0.8} position={CAT_PTS.eat.bowl} /></> },
  { pos: [1.35, 0.3, 0.3], at: [0, 0.12, 0.08], fov: 27, s: () => <><Room at={[0, 0.1, 0]} /><Madame t={1} blink={0} pose="eat" chew={1} mood="pleased" /><CatBowl kind="good" level={0.8} position={CAT_PTS.eat.bowl} /></> },
  { pos: [0.1, 0.3, 1.4], at: [0, 0.13, 0.08], fov: 27, s: () => <><Room at={[0, 0.1, 0]} /><Madame t={1} blink={0} pose="sit" look={[0, -25]} /><CatBowl kind="dry" position={CAT_PTS.sit.bowl} /></> },
  /* 33 */ cat({ lids: 0.5, mood: "knowing", gaze: [24, 0], look: [-14, 0], mouth: 0.5 }, [0.02, 0.3, 0.95], [0, 0.285, 0], 25),
];
const P: React.FC<{ cam?: { pos: V3; look: V3; fov?: number } }> = ({ cam }) => <AbsoluteFill style={{ background: "#000" }}><Shots shots={V.map((v, i) => ({ id: "p" + i, from: i, to: i + 1, look: "interior", ink: false, bloom: 0.4, cam: [{ f: i, cut: true, pos: cam?.pos ?? v.pos, look: cam?.look ?? v.at, fov: cam?.fov ?? v.fov }], scene: () => <><SceneReset />{v.s()}</> } as Shot))} /></AbsoluteFill>;
registerRoot(() => <Composition id="V" component={P as React.FC} durationInFrames={V.length} fps={30} width={1080} height={1920} />);
