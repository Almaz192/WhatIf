// What If 16: dev root. V = the whole video, V3rd = every third frame, T = models and set test. Stills: ENTRY=src/devSay.tsx B=say T=say node scripts/midStills.mjs out.jpg V 40 90
import React from "react";
import { Composition, Freeze, registerRoot, useCurrentFrame } from "remotion";
import { WiSay, WI_SAY_FRAMES } from "./videos/saytrue/WiSay";
const V3rd: React.FC = () => <Freeze frame={useCurrentFrame() * 3}><WiSay voice={false} /></Freeze>;
registerRoot(() => <>
  <Composition id="V" component={WiSay} durationInFrames={WI_SAY_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ voice: false }} />
  <Composition id="V3rd" component={V3rd} durationInFrames={Math.floor(WI_SAY_FRAMES / 3)} fps={10} width={1080} height={1920} />
</>);
