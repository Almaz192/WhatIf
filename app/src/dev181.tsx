// What If 18: dev root of one shot agent (shots_street only)
import React from "react";
import { Composition, registerRoot } from "remotion";
import { makeAnimals, WI_ANIMALS_FRAMES } from "./videos/animals/makeAnimals";
import { shots_street } from "./videos/animals/shots_street";
const V = makeAnimals(shots_street());
registerRoot(() => <Composition id="V" component={V} durationInFrames={WI_ANIMALS_FRAMES} fps={30} width={1080} height={1920} />);
