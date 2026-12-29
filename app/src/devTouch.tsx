// What If 19 "Read by Touch": dev root. V = the whole video, V3rd = every third frame (motion check).
import React from "react";
import { Composition, Freeze, registerRoot, useCurrentFrame } from "remotion";
import { WiTouch, WI_TOUCH_FRAMES } from "./videos/touch/WiTouch";
const V3rd: React.FC = () => <Freeze frame={useCurrentFrame() * 3}><WiTouch voice={false} /></Freeze>;
registerRoot(() => <>
  <Composition id="V" component={WiTouch} durationInFrames={WI_TOUCH_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ voice: false }} />
  <Composition id="V3rd" component={V3rd} durationInFrames={Math.floor(WI_TOUCH_FRAMES / 3)} fps={10} width={1080} height={1920} />
</>);
