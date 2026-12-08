// What If 03 "Last Human": agent D (store + roads): segments s7 (supermarket, canned food), s9 (bike through
// abandoned cars), s10 (deer on the highway, grass in the cracks). The shots live in shotsD_store.tsx (s7),
// shotsD_road.tsx (s9) and shotsD_highway.tsx (s10); this file only joins them.
import type { Shot } from "../../engine/Stage";
import { shotsD7 } from "./shotsD_store";
import { shotsD9 } from "./shotsD_road";
import { shotsD10 } from "./shotsD_highway";

export const shotsD = (): Shot[] => [
  ...shotsD7(),
  ...shotsD9(),
  ...shotsD10(),
];
