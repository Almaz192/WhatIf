// What If 08 agent B's private preview root: only B's shots (s3-s5, s10-s14) at their real frame numbers; composition id "Luck".
// `cam` (input prop) replaces the camera of every shot (debug view).
import React from "react";
import { AbsoluteFill, Composition, registerRoot } from "remotion";
import { useThree } from "@react-three/fiber";
import { Shots, Shot } from "./engine/Stage";
import { useSceneState } from "./engine/assets";
import { shotsB } from "./videos/luck/shotsB";
import { SEG } from "./videos/luck/timeline";
type Cam = { pos: [number, number, number]; look: [number, number, number]; fov?: number };
const SceneReset: React.FC = () => {
  const scene = useThree((s) => s.scene);
  useSceneState(scene, "reset", () => ({ environment: null, environmentIntensity: 1, fog: null, background: null }));
  return null;
};
const P: React.FC<{ cam?: Cam }> = ({ cam }) => {
  const shots = shotsB().map((s) => ({ ...s, ...(cam ? { cam: [{ f: s.from, cut: true, pos: cam.pos, look: cam.look, fov: cam.fov ?? 40 }] } : {}), xfade: undefined, scene: (c: Parameters<Shot["scene"]>[0]) => <><SceneReset />{s.scene(c)}</> })).sort((a, b) => a.from - b.from);
  return <AbsoluteFill style={{ background: "#000" }}><Shots shots={shots} /></AbsoluteFill>;
};
const Root: React.FC = () => <Composition id="Luck" component={P} durationInFrames={SEG.s15} fps={30} width={1080} height={1920} />;
registerRoot(Root);
