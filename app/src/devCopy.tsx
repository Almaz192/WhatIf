// What If 20 "Copy Yourself": dev root. V = the whole video, V3rd = every third frame (motion check).
import React from "react";
import { Composition, Freeze, registerRoot, useCurrentFrame } from "remotion";
import { WiCopy, WI_COPY_FRAMES } from "./videos/copy/WiCopy";
const V3rd: React.FC = () => <Freeze frame={useCurrentFrame() * 3}><WiCopy voice={false} /></Freeze>;
registerRoot(() => <>
  <Composition id="V" component={WiCopy} durationInFrames={WI_COPY_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ voice: false }} />
  <Composition id="V3rd" component={V3rd} durationInFrames={Math.floor(WI_COPY_FRAMES / 3)} fps={10} width={1080} height={1920} />
</>);
