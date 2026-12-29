// What If 18: dev root of the whole video (stills, preview, final render)
import React from "react";
import { Composition, registerRoot } from "remotion";
import { WiAnimals, WI_ANIMALS_FRAMES } from "./videos/animals/WiAnimals";
registerRoot(() => <Composition id="V" component={WiAnimals} durationInFrames={WI_ANIMALS_FRAMES} fps={30} width={1080} height={1920} />);
