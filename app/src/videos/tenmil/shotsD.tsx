// What If 04 "Ten Million": agent D (passport + airport): segments s4 (new passport, the shave, the move to a small town),
// s9 (airport passport control: the face scan turns red, the officer asks him to step aside) and s11b (the arrest, side
// view, "oh no"). The shots live in shotsD_s4.tsx (s4) and shotsD_airport.tsx (s9, s11b); this file only joins them.
import type { Shot } from "../../engine/Stage";
import { shotsD4 } from "./shotsD_s4";
import { shotsD9, shotsD11 } from "./shotsD_airport";

export const shotsD = (): Shot[] => [
  ...shotsD4(),
  ...shotsD9(),
  ...shotsD11(),
];
