import { registerRoot } from "remotion";
import { makePreview } from "./devHole";
import { shotsB } from "./videos/blackhole/shotsB";
registerRoot(makePreview(shotsB));
