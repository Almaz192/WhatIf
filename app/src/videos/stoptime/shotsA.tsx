// What If 15, agent A: shots 1-3, 7, 9-19, 28-31.
import type { Shot } from "../../engine/Stage";
import { shotsDay } from "./shotsA_day";
import { shotsRain } from "./shotsA_rain";
import { shotsSave } from "./shotsA_save";
export const shotsA = (): Shot[] => [...shotsDay(), ...shotsSave(), ...shotsRain()];
