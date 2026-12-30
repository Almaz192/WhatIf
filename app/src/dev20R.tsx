// What If 20: dev root of the shots_rob only.
import React from "react";
import { Composition, registerRoot } from "remotion";
import { makeCopy, WI_COPY_FRAMES } from "./videos/copy/makeCopy";
import { shots_rob } from "./videos/copy/shots_rob";
const Part = makeCopy(shots_rob());
registerRoot(() => <Composition id="V" component={Part} durationInFrames={WI_COPY_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ voice: false }} />);
