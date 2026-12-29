// What If 19: dev root of the interrogation and the ending (agent M): shots c1..s6.
import React from "react";
import { Composition, registerRoot } from "remotion";
import { makeTouch, WI_TOUCH_FRAMES } from "./videos/touch/makeTouch";
import { shots_man } from "./videos/touch/shots_man";
const V = makeTouch(shots_man());
registerRoot(() => <Composition id="V" component={V} durationInFrames={WI_TOUCH_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ voice: false }} />);
