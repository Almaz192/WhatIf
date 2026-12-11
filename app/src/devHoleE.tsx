import { registerRoot } from "remotion";
import { makePreview } from "./devHole";
import { shotsE } from "./videos/blackhole/shotsE";
registerRoot(makePreview(shotsE));
