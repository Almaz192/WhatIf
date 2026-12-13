// What If 08 agent B's private preview root: only B's shots (s3-s5, s10-s14) at their real (old, v1) frame numbers; composition id "Luck".
// Draft 3: B's ext windows (timeline.ts EXT, extB in shotsB.tsx, local frames) play at DEV_EXT[id] + local frame
// (aplus 2000.., case 2200.., bus 2400.., photos 2600..).
// `cam` (input prop) replaces the camera of every shot (debug view).
import React from "react";
import { AbsoluteFill, Composition, registerRoot, Sequence, useCurrentFrame } from "remotion";
import { useThree } from "@react-three/fiber";
import { Shots, Shot } from "./engine/Stage";
import { useSceneState } from "./engine/assets";
import { shotsB, extB } from "./videos/luck/shotsB";
type Cam = { pos: [number, number, number]; look: [number, number, number]; fov?: number };
const DEV_EXT: Record<string, number> = { aplus: 2000, case: 2200, bus: 2400, photos: 2600 };
const SceneReset: React.FC = () => {
  const scene = useThree((s) => s.scene);
  useSceneState(scene, "reset", () => ({ environment: null, environmentIntensity: 1, fog: null, background: null }));
  return null;
};
const prep = (list: Shot[], cam?: Cam) => list.map((s) => ({ ...s, ...(cam ? { cam: [{ f: s.from, cut: true, pos: cam.pos, look: cam.look, fov: cam.fov ?? 40 }] } : {}), xfade: undefined, scene: (c: Parameters<Shot["scene"]>[0]) => <><SceneReset />{s.scene(c)}</> })).sort((a, b) => a.from - b.from);
const P: React.FC<{ cam?: Cam }> = ({ cam }) => {
  const F = useCurrentFrame();
  if (F < 2000) return <AbsoluteFill style={{ background: "#000" }}><Shots shots={prep(shotsB(), cam)} /></AbsoluteFill>;
  const id = Object.keys(DEV_EXT).filter((k) => F >= DEV_EXT[k]).pop()!;
  const list = (extB as Record<string, Shot[] | undefined>)[id] ?? [];
  if (!list.length) return <AbsoluteFill style={{ background: "#000" }} />;
  return <AbsoluteFill style={{ background: "#000" }}><Sequence from={DEV_EXT[id]} layout="none"><Shots shots={prep(list, cam)} /></Sequence></AbsoluteFill>;
};
const Root: React.FC = () => <Composition id="Luck" component={P} durationInFrames={2700} fps={30} width={1080} height={1920} />;
registerRoot(Root);
