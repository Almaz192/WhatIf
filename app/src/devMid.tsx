// What If 12: look-dev of the places (P) and the whole video (V) for stills and renders.
import React from "react";
import { AbsoluteFill, Composition, Freeze, registerRoot, useCurrentFrame } from "remotion";
import { useThree } from "@react-three/fiber";
import { Shots, Shot } from "./engine/Stage";
import { useSceneState } from "./engine/assets";
import { DayTown, NightTown, Showroom, WatchShop, StoreOutside, Checkout, CandyRack, Hall } from "./world/midnight/places";
import { Supercar } from "./world/ten/showroom";
import { WiMidnight, WI_MIDNIGHT_FRAMES } from "./videos/midnight/WiMidnight";
const SceneReset: React.FC = () => { const scene = useThree((s) => s.scene); useSceneState(scene, "reset", () => ({ environment: null, environmentIntensity: 1, fog: null, background: null })); return null; };
type V3 = [number, number, number]; type Cam = { pos: V3; look: V3; fov?: number };
const S = [
  () => <NightTown target={[0, 1, -6]} t={0} />,
  () => <DayTown target={[0, 1, -6]} t={10} />,
  () => <Showroom><Supercar position={[8, 0.12, -13.06]} yaw={0.6} color="#c4151b" /></Showroom>,
  () => <WatchShop />,
  () => <StoreOutside open={0} />,
  () => <><Checkout time="11:59:50" /><CandyRack hot={1} /></>,
  () => <Hall time="11:58" />,
  () => <Checkout time="11:59" out />,
];
const LK: Shot["look"][] = ["night", "day", "day", "interior", "night", "interior", "interior", "interior"];
const P: React.FC<{ cam?: Cam }> = ({ cam }) => <AbsoluteFill style={{ background: "#000" }}><Shots shots={S.map((s, i) => ({ id: "p" + i, from: i, to: i + 1, look: LK[i], ink: false, bloom: 0.5, cam: [{ f: i, cut: true, pos: cam?.pos ?? [0, 1.5, 3], look: cam?.look ?? [0, 1, 0], fov: cam?.fov ?? 45 }], scene: () => <><SceneReset />{s()}</> } as Shot))} /></AbsoluteFill>;
/** every third frame: a quick look at the motion */
const V3rd: React.FC = () => <Freeze frame={useCurrentFrame() * 3}><WiMidnight voice={false} /></Freeze>;
registerRoot(() => <><Composition id="V3rd" component={V3rd} durationInFrames={WI_MIDNIGHT_FRAMES} fps={10} width={1080} height={1920} /><Composition id="V" component={WiMidnight} durationInFrames={WI_MIDNIGHT_FRAMES} fps={30} width={1080} height={1920} defaultProps={{}} /><Composition id="P" component={P} durationInFrames={S.length} fps={30} width={1080} height={1920} /></>);
