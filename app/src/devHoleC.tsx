import { registerRoot } from "remotion";
import { makePreview } from "./devHole";
import { shotsC } from "./videos/blackhole/shotsC";
registerRoot(makePreview(shotsC));
