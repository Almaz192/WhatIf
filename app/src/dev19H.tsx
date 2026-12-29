// What If 19: dev root of the home shots only (agent H).
import React from "react";
import { Composition, registerRoot } from "remotion";
import { makeTouch, WI_TOUCH_FRAMES } from "./videos/touch/makeTouch";
import { shots_home } from "./videos/touch/shots_home";
const Home = makeTouch(shots_home());
registerRoot(() => <Composition id="V" component={Home} durationInFrames={WI_TOUCH_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ voice: false }} />);
