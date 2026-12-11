// agent A's private preview root (What If 07): only the opening, the same frame numbers; `titles` draws the opening titles' zone.
import React from "react";
import { AbsoluteFill, Composition, registerRoot } from "remotion";
import { useThree } from "@react-three/fiber";
import { Shots, Shot } from "./engine/Stage";
import { useSceneState } from "./engine/assets";
import { shotsA } from "./videos/blackhole/shotsA";
import { SEG } from "./videos/blackhole/timeline";
const Reset: React.FC = () => { const scene = useThree((s) => s.scene); useSceneState(scene, "reset", () => ({ environment: null, environmentIntensity: 1, fog: null, background: null })); return null; };
const SH: Shot[] = shotsA().map((s) => ({ ...s, scene: (c: Parameters<Shot["scene"]>[0]) => <><Reset />{s.scene(c)}</> }));
const A: React.FC = () => <AbsoluteFill style={{ background: "#000" }}><Shots shots={SH} /></AbsoluteFill>;
const Root: React.FC = () => <Composition id="Hole" component={A} durationInFrames={SEG.s4} fps={30} width={1080} height={1920} />;
registerRoot(Root);
