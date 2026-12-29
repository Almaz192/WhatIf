// What If 19: dev root of the table shots only (agent T).
import React from "react";
import { Composition, registerRoot } from "remotion";
import { makeTouch, WI_TOUCH_FRAMES } from "./videos/touch/makeTouch";
import { shots_table } from "./videos/touch/shots_table";
const Table = makeTouch(shots_table());
registerRoot(() => <Composition id="V" component={Table} durationInFrames={WI_TOUCH_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ voice: false }} />);
