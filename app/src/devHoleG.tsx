import React from "react";
import { Composition, registerRoot } from "remotion";
import { WiHoleG, WI_HOLE_G_FRAMES } from "./videos/blackhole/devGarg";
const Root: React.FC = () => <Composition id="WiHoleG" component={WiHoleG} durationInFrames={WI_HOLE_G_FRAMES} fps={30} width={1080} height={1920} />;
registerRoot(Root);
