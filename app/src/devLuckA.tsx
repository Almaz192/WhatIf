// agent A's private preview root (What If 08 "Infinite Luck"): A's shots at their real frame numbers (s17 = the two
// split halves side by side, clipped like WiLuck does). Input prop `cam` = a static debug camera for every shot.
import React from "react";
import { AbsoluteFill, Composition, getInputProps, registerRoot, useCurrentFrame } from "remotion";
import { useThree } from "@react-three/fiber";
import { Shots, Shot } from "./engine/Stage";
import { useSceneState } from "./engine/assets";
import { shotsA, split17Left, split17Right, replayPhone } from "./videos/luck/shotsA";
import { SEG, TOTAL } from "./videos/luck/timeline";
const Reset: React.FC = () => { const scene = useThree((s) => s.scene); useSceneState(scene, "reset", () => ({ environment: null, environmentIntensity: 1, fog: null, background: null })); return null; };
const dbg = (getInputProps() as { cam?: { pos: [number, number, number]; look: [number, number, number]; fov?: number } }).cam;
const prep = (s: Shot): Shot => ({ ...s, xfade: undefined, ...(dbg ? { cam: [{ f: 0, pos: dbg.pos, look: dbg.look, fov: dbg.fov ?? 40 }] } : {}), scene: (c: Parameters<Shot["scene"]>[0]) => <><Reset />{s.scene(c)}</> });
const SH: Shot[] = [...shotsA(), replayPhone(SEG.s13, SEG.s13 + 60)].map(prep).sort((a, b) => a.from - b.from);   // + a replayPhone preview at s13
const L = [prep(split17Left)], R = [prep(split17Right)];
const A: React.FC = () => {
  const f = useCurrentFrame();
  const split = f >= SEG.s17 && f < SEG.s18;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {!split ? <Shots shots={SH} /> : (
        <>
          <AbsoluteFill style={{ clipPath: "inset(0 50% 0 0)" }}><Shots shots={L} /></AbsoluteFill>
          <AbsoluteFill style={{ clipPath: "inset(0 0 0 50%)" }}><Shots shots={R} /></AbsoluteFill>
          <div style={{ position: "absolute", left: 536, top: 0, width: 8, height: 1920, background: "#fff" }} />
        </>
      )}
    </AbsoluteFill>
  );
};
const Root: React.FC = () => <Composition id="Luck" component={A} durationInFrames={TOTAL} fps={30} width={1080} height={1920} />;
registerRoot(Root);
