// What If 17: dev root of the bank shots only (coordinator).
import React from "react";
import { Composition, registerRoot } from "remotion";
import { makeUnrob } from "./videos/unrob/makeUnrob";
import { shots_night } from "./videos/unrob/shots_night";
import { shots_vault } from "./videos/unrob/shots_vault";
import { shots_fight } from "./videos/unrob/shots_fight";
import { shots_end } from "./videos/unrob/shots_end";
const Film = makeUnrob([...shots_night(), ...shots_vault(), ...shots_fight(), ...shots_end()]);
registerRoot(() => <Composition id="V" component={Film} durationInFrames={2012} fps={30} width={1080} height={1920} defaultProps={{ voice: false }} />);
