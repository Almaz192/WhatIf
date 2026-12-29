// What If 18: dev root of one shot agent (shots_end only)
import React from "react";
import { Composition, registerRoot } from "remotion";
import { makeAnimals, WI_ANIMALS_FRAMES } from "./videos/animals/makeAnimals";
import { shots_end } from "./videos/animals/shots_end";
const V = makeAnimals(shots_end());
registerRoot(() => <Composition id="V" component={V} durationInFrames={WI_ANIMALS_FRAMES} fps={30} width={1080} height={1920} />);
