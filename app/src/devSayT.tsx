// What If 16: dev root of the set test only (does not import the shots, so it builds while agents edit them)
import React from "react";
import { Composition, registerRoot } from "remotion";
import { SayTest, SAY_TESTS } from "./videos/saytrue/test";
registerRoot(() => <Composition id="T" component={SayTest} durationInFrames={SAY_TESTS} fps={30} width={1080} height={1920} />);
