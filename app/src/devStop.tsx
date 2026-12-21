// What If 15 "Stop Time": dev root. V = the whole video, V3rd = every third frame, T = acting test. Stills: ENTRY=src/devStop.tsx B=stop T=stop node scripts/midStills.mjs out.jpg V 40 90
import React from "react";
import { AbsoluteFill, Composition, Freeze, registerRoot, useCurrentFrame } from "remotion";
import { WiStop, WI_STOP_FRAMES } from "./videos/stoptime/WiStop";
import { StopTest, STOP_TESTS } from "./videos/stoptime/test";
const V3rd: React.FC = () => <Freeze frame={useCurrentFrame() * 3}><WiStop voice={false} /></Freeze>;
registerRoot(() => <>
  <Composition id="V" component={WiStop} durationInFrames={WI_STOP_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ voice: false }} />
  <Composition id="V3rd" component={V3rd} durationInFrames={Math.floor(WI_STOP_FRAMES / 3)} fps={10} width={1080} height={1920} />
  <Composition id="T" component={StopTest} durationInFrames={STOP_TESTS} fps={30} width={1080} height={1920} />
</>);
