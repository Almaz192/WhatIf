// What If 17: dev root of the home shots only (agent H).
import React from "react";
import { Composition, registerRoot } from "remotion";
import { makeUnrob, WI_UNROB_FRAMES } from "./videos/unrob/makeUnrob";
import { shots_home } from "./videos/unrob/shots_home";
const Home = makeUnrob(shots_home());
registerRoot(() => <Composition id="V" component={Home} durationInFrames={WI_UNROB_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ voice: false }} />);
