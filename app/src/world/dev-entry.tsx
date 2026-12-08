// World-only Remotion entry (stills / tests of WiWorld without evaluating the video compositions in Root.tsx):
//   npx remotion bundle src/world/dev-entry.tsx --out-dir <dir>  ->  composition "WiWorld"
import React from "react";
import { Composition, registerRoot } from "remotion";
import { WiWorld, WI_WORLD_FRAMES } from "./WiWorld";

const WorldRoot: React.FC = () => <Composition id="WiWorld" component={WiWorld} durationInFrames={WI_WORLD_FRAMES} fps={30} width={1080} height={1920} />;
registerRoot(WorldRoot);
