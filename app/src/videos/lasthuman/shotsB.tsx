// What If 03 "Last Human": agent B (city + sky): s2 (empty crossroad), s4b (city goes dark -> Milky Way),
// s8 (solar panels -> the only lit window), s12 (finale: light on, pull back to one window under the Milky Way).
import type { Shot } from "../../engine/Stage";
import { shotsB2 } from "./shotsB2";
import { shotsB4 } from "./shotsB4";
import { shotsB8 } from "./shotsB8";
import { shotsB12 } from "./shotsB12";

export const shotsB = (): Shot[] => [
  ...shotsB2(),
  ...shotsB4(),
  ...shotsB8(),
  ...shotsB12(),
];
