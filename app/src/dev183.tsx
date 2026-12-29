// What If 18: dev root of one shot agent (shots_park only)
import React from "react";
import { Composition, registerRoot } from "remotion";
import { makeAnimals, WI_ANIMALS_FRAMES } from "./videos/animals/makeAnimals";
import { shots_park } from "./videos/animals/shots_park";
const V = makeAnimals(shots_park());
registerRoot(() => <Composition id="V" component={V} durationInFrames={WI_ANIMALS_FRAMES} fps={30} width={1080} height={1920} />);
