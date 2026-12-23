// What If 16: dev root of the shots in videos/saytrue/shots_mom.tsx only (builds while other agents edit their files). bash scripts/sayStills.sh 5 out.jpg <frame> ...
import React from "react";
import { Composition, registerRoot } from "remotion";
import { makeSay, WI_SAY_FRAMES } from "./videos/saytrue/makeSay";
import { shotsMom } from "./videos/saytrue/shots_mom";
const Say = makeSay(shotsMom());
registerRoot(() => <Composition id="V" component={Say} durationInFrames={WI_SAY_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ voice: false }} />);
