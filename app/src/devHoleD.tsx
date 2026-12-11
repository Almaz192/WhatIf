import { registerRoot } from "remotion";
import { makePreview } from "./devHole";
import { shotsD } from "./videos/blackhole/shotsD";
registerRoot(makePreview(shotsD));
