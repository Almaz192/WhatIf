// What If 18: dev root of one shot agent (shots_cat only)
import React from "react";
import { Composition, registerRoot } from "remotion";
import { makeAnimals, WI_ANIMALS_FRAMES } from "./videos/animals/makeAnimals";
import { shots_cat } from "./videos/animals/shots_cat";
const V = makeAnimals(shots_cat());
registerRoot(() => <Composition id="V" component={V} durationInFrames={WI_ANIMALS_FRAMES} fps={30} width={1080} height={1920} />);
