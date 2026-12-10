// Agent A's own test entry (not part of the video): renders only shotsA (frames [0, SEG.s4)) so A can make stills
// while the other agents' files are mid-edit. Bundle with: npx remotion bundle src/videos/space/shotsA_dev.tsx ...
import React from "react";
import { AbsoluteFill, Composition, registerRoot } from "remotion";
import { useThree } from "@react-three/fiber";
import { Shots, Shot } from "../../engine/Stage";
import { useSceneState } from "../../engine/assets";
import { shotsA } from "./shotsA";
import { SEG } from "./timeline";

const SceneReset: React.FC = () => {
  const scene = useThree((s) => s.scene);
  useSceneState(scene, "reset", () => ({ environment: null, environmentIntensity: 1, fog: null, background: null }));
  return null;
};
const SHOTS: Shot[] = shotsA().map((s) => ({ ...s, scene: (c: Parameters<Shot["scene"]>[0]) => <><SceneReset />{s.scene(c)}</> }));
const DevA: React.FC = () => <AbsoluteFill style={{ background: "#000" }}><Shots shots={SHOTS} /></AbsoluteFill>;
const Root: React.FC = () => <Composition id="WiSpaceA" component={DevA} durationInFrames={SEG.s4} fps={30} width={1080} height={1920} />;
registerRoot(Root);
