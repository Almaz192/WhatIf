// Agent E's private preview root (What If 05): only the old-age shots (frames SEG.s12 .. SEG.s14), same size / frame numbers
// as WiSleep, so stills can be rendered without the other agents' work in progress. `cam` (input prop) replaces the camera
// of every shot (debug views). Not used by the final video.
import React from "react";
import { AbsoluteFill, registerRoot, Composition } from "remotion";
import { Shots } from "./engine/Stage";
import { shotsE } from "./videos/sleep/shotsE";
import { SEG } from "./videos/sleep/timeline";

type Cam = { pos: [number, number, number]; look: [number, number, number]; fov?: number };
const E: React.FC<{ cam?: Cam }> = ({ cam }) => {
  const shots = shotsE().map((s) => (cam ? { ...s, cam: [{ f: s.from, cut: true, pos: cam.pos, look: cam.look, fov: cam.fov ?? 40 }] } : s));
  return <AbsoluteFill style={{ background: "#000" }}><Shots shots={shots} /></AbsoluteFill>;
};
const Root: React.FC = () => <Composition id="SleepE" component={E} durationInFrames={SEG.s14} fps={30} width={1080} height={1920} />;
registerRoot(Root);
