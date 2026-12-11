import { registerRoot } from "remotion";
import { makePreview } from "./devHole";
import { shotsA } from "./videos/blackhole/shotsA";
registerRoot(makePreview(shotsA));
