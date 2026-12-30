// What If 20: dev root of the shots_table only.
import React from "react";
import { Composition, registerRoot } from "remotion";
import { makeCopy, WI_COPY_FRAMES } from "./videos/copy/makeCopy";
import { shots_table } from "./videos/copy/shots_table";
const Part = makeCopy(shots_table());
registerRoot(() => <Composition id="V" component={Part} durationInFrames={WI_COPY_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ voice: false }} />);
