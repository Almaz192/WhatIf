// What If 14: the whole video (V), every third frame for a quick look at the motion (V3rd).
import React from "react";
import { Composition, Freeze, registerRoot, useCurrentFrame } from "remotion";
import { WiRewind } from "./videos/rewind/WiRewind";
import { TOTAL } from "./videos/rewind/timeline";
const V3rd: React.FC = () => <Freeze frame={useCurrentFrame() * 3}><WiRewind voice={false} /></Freeze>;
registerRoot(() => <><Composition id="V" component={WiRewind} durationInFrames={TOTAL} fps={30} width={1080} height={1920} defaultProps={{}} /><Composition id="V3rd" component={V3rd} durationInFrames={TOTAL / 3} fps={10} width={1080} height={1920} /></>);
