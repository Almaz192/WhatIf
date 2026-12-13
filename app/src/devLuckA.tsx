// agent A's private preview root (What If 08 "Infinite Luck"): A's shots at their real frame numbers (s17 = the two
// split halves side by side, clipped like WiLuck does). Input prop `cam` = a static debug camera for every shot.
import React from "react";
import { AbsoluteFill, Composition, getInputProps, registerRoot, Sequence, useCurrentFrame } from "remotion";
import { useThree } from "@react-three/fiber";
import { Shots, Shot } from "./engine/Stage";
import { useSceneState } from "./engine/assets";
import { shotsA, split17Left, split17Right, replayPhone, extA, friends17 } from "./videos/luck/shotsA";
import { SEG, TOTAL } from "./videos/luck/timeline";
const Reset: React.FC = () => { const scene = useThree((s) => s.scene); useSceneState(scene, "reset", () => ({ environment: null, environmentIntensity: 1, fog: null, background: null })); return null; };
const dbg = (getInputProps() as { cam?: { pos: [number, number, number]; look: [number, number, number]; fov?: number } }).cam;
const prep = (s: Shot): Shot => ({ ...s, xfade: undefined, ...(dbg ? { cam: [{ f: 0, pos: dbg.pos, look: dbg.look, fov: dbg.fov ?? 40 }] } : {}), scene: (c: Parameters<Shot["scene"]>[0]) => <><Reset />{s.scene(c)}</> });
const SH: Shot[] = [...shotsA(), replayPhone(SEG.s13, SEG.s13 + 60)].map(prep).sort((a, b) => a.from - b.from);   // + a replayPhone preview at s13
const L = [prep(split17Left)], R = [prep(split17Right)];
/** draft 3: the ext window "car" previews at dev frames EXT_DEV + g (g = 0..89 local = old frame 996 + g) */
export const EXT_DEV = 1000;
const EXTC = (extA.car ?? []).map(prep);
const F17 = [prep(friends17)];
const A: React.FC = () => {
  const f = useCurrentFrame();
  const split = f >= SEG.s17 && f < SEG.s18 && getInputProps().split === true;
  const ext = f >= EXT_DEV && f < EXT_DEV + 90 && EXTC.length > 0;
  if (ext) return <AbsoluteFill style={{ background: "#000" }}><Sequence from={EXT_DEV} layout="none"><Shots shots={EXTC} /></Sequence></AbsoluteFill>;
  if (f >= SEG.s17 && f < SEG.s18 && !split) return <AbsoluteFill style={{ background: "#000" }}><Shots shots={F17} /></AbsoluteFill>;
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
