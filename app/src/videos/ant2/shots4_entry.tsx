// Segment-4-only Remotion entry (stills / test renders of WiAnt2-4 without evaluating the other segments in Root.tsx):
//   npx remotion bundle src/videos/ant2/shots4_entry.tsx --out-dir <dir>  ->  composition "WiAnt2-4"
import React from "react";
import { Composition, registerRoot } from "remotion";
import { WiAnt2_4, WI_ANT2_4_FRAMES } from "./shots4";

const Root4: React.FC = () => <Composition id="WiAnt2-4" component={WiAnt2_4} durationInFrames={WI_ANT2_4_FRAMES} fps={30} width={1080} height={1920} />;
registerRoot(Root4);
