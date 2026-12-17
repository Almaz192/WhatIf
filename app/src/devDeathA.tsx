// What If 10 agent A's private preview root: only A's shots at their real frame numbers; composition id "Death".
// `cam` (input prop) replaces the camera of every shot (debug view).
import React from "react";
import { AbsoluteFill, Composition, registerRoot } from "remotion";
import { useThree } from "@react-three/fiber";
import { Shots, Shot } from "./engine/Stage";
import { useSceneState } from "./engine/assets";
import { shotsA } from "./videos/death/shotsA";
type Cam = { pos: [number, number, number]; look: [number, number, number]; fov?: number };
const SceneReset: React.FC = () => {
  const scene = useThree((s) => s.scene);
  useSceneState(scene, "reset", () => ({ environment: null, environmentIntensity: 1, fog: null, background: null }));
  return null;
};
const P: React.FC<{ cam?: Cam }> = ({ cam }) => (
  <AbsoluteFill style={{ background: "#000" }}><Shots shots={shotsA().map((s) => ({ ...s, ...(cam ? { cam: [{ f: s.from, cut: true, pos: cam.pos, look: cam.look, fov: cam.fov ?? 40 }] } : {}), xfade: undefined, scene: (c: Parameters<Shot["scene"]>[0]) => <><SceneReset />{s.scene(c)}</> })).sort((a, b) => a.from - b.from)} /></AbsoluteFill>
);
const Root: React.FC = () => <Composition id="Death" component={P} durationInFrames={2196} fps={30} width={1080} height={1920} />;
registerRoot(Root);
