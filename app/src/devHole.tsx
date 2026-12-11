// What If 07 private preview roots: only ONE agent's shots, so a half-written file of another agent never breaks a still.
// Entry files devHoleA.tsx ... devHoleD.tsx. `cam` (input prop) replaces the camera of every shot (debug view).
import React from "react";
import { AbsoluteFill, Composition } from "remotion";
import { useThree } from "@react-three/fiber";
import { Shots, Shot } from "./engine/Stage";
import { useSceneState } from "./engine/assets";
import { TOTAL } from "./videos/blackhole/timeline";
type Cam = { pos: [number, number, number]; look: [number, number, number]; fov?: number };
const SceneReset: React.FC = () => {
  const scene = useThree((s) => s.scene);
  useSceneState(scene, "reset", () => ({ environment: null, environmentIntensity: 1, fog: null, background: null }));
  return null;
};
export const makePreview = (make: () => Shot[]) => {
  const P: React.FC<{ cam?: Cam }> = ({ cam }) => {
    const shots = make().map((s) => ({ ...s, ...(cam ? { cam: [{ f: s.from, cut: true, pos: cam.pos, look: cam.look, fov: cam.fov ?? 40 }] } : {}), scene: (c: Parameters<Shot["scene"]>[0]) => <><SceneReset />{s.scene(c)}</> })).sort((a, b) => a.from - b.from);
    return <AbsoluteFill style={{ background: "#000" }}><Shots shots={shots} /></AbsoluteFill>;
  };
  const Root: React.FC = () => <Composition id="Hole" component={P} durationInFrames={TOTAL} fps={30} width={1080} height={1920} />;
  return Root;
};
