// What If 17 "Un-rob a Bank": dev root. V = the whole video, V3rd = every third frame. Stills: ENTRY=src/devUnrob.tsx B=unr T=unr node scripts/midStills.mjs out.jpg V 40 90
import React from "react";
import { Composition, Freeze, registerRoot, useCurrentFrame } from "remotion";
import { WiUnrob, WI_UNROB_FRAMES } from "./videos/unrob/WiUnrob";
const V3rd: React.FC = () => <Freeze frame={useCurrentFrame() * 3}><WiUnrob voice={false} /></Freeze>;
registerRoot(() => <>
  <Composition id="V" component={WiUnrob} durationInFrames={WI_UNROB_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ voice: false }} />
  <Composition id="V3rd" component={V3rd} durationInFrames={Math.floor(WI_UNROB_FRAMES / 3)} fps={10} width={1080} height={1920} />
</>);
